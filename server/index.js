require('dotenv').config();
const path = require('path');
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const { db, rowToDesign, rowToBlog, rowToFaq, rowToQuote } = require('./db');

const app = express();
const PORT = parseInt(process.env.PORT, 10) || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-change-JWT_SECRET-in-production';
const ROOT = path.join(__dirname, '..');
const indexHtml = path.join(ROOT, 'index.html');
const IS_PROD = process.env.NODE_ENV === 'production';

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);
app.use(compression());
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: false, limit: '15mb' }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts, please try again later.' },
});

app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);

function sanitizeText(value, max = 3000) {
  const s = String(value ?? '').trim();
  return s.length > max ? s.slice(0, max) : s;
}

function isValidEmail(email) {
  if (!email) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function authMiddleware(req, res, next) {
  const h = req.headers.authorization;
  if (!h || !h.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  try {
    req.admin = jwt.verify(h.slice(7), JWT_SECRET);
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// ── Public ─────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/designs', (req, res) => {
  try {
    const rows = db
      .prepare(
        'SELECT * FROM designs ORDER BY sort_order ASC, id DESC'
      )
      .all();
    res.json(rows.map(rowToDesign));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/blog', (req, res) => {
  try {
    const rows = db
      .prepare(
        `SELECT * FROM blog_posts WHERE status = 'Published' ORDER BY id DESC`
      )
      .all();
    res.json(rows.map(rowToBlog));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/faqs', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM faqs ORDER BY sort_order ASC, id ASC').all();
    res.json(rows.map(rowToFaq));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/quotes', (req, res) => {
  try {
    const { name, phone, email, category, budget, details } = req.body || {};
    const n = sanitizeText(name, 120);
    const p = sanitizeText(phone, 40);
    const em = sanitizeText(email, 200);
    if (!n || !p) {
      return res.status(400).json({ error: 'Name and phone are required' });
    }
    if (!isValidEmail(em)) {
      return res.status(400).json({ error: 'Invalid email address' });
    }
    const info = db
      .prepare(
        `INSERT INTO quote_requests (name, phone, email, category, budget, details, status)
         VALUES (?, ?, ?, ?, ?, ?, 'New')`
      )
      .run(
        n,
        p,
        em,
        sanitizeText(category, 120),
        sanitizeText(budget, 120),
        sanitizeText(details, 4000)
      );
    res.status(201).json({ id: info.lastInsertRowid, ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const { username, password } = req.body || {};
    const u = sanitizeText(username, 120);
    if (!u || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }
    const user = db.prepare('SELECT * FROM admin_users WHERE username = ?').get(u);
    if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const token = jwt.sign(
      { sub: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.json({ token, username: user.username });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/admin/me', authMiddleware, (req, res) => {
  res.json({ ok: true, username: req.admin.username });
});

// ── Admin: designs ───────────────────────────────
app.post('/api/admin/designs', authMiddleware, (req, res) => {
  try {
    const { name, cat, desc, description, img, h } = req.body || {};
    const title = sanitizeText(name, 180);
    if (!title) return res.status(400).json({ error: 'Name required' });
    const c = sanitizeText(cat || 'kitchen', 30);
    const des = sanitizeText(desc ?? description ?? '', 300) || c;
    const imgVal = sanitizeText(img ?? '', 3_000_000);
    const height = Number.isFinite(Number(h)) ? Math.min(400, Math.max(80, Number(h))) : 160;
    const maxSort = db.prepare('SELECT COALESCE(MAX(sort_order), -1) AS m FROM designs').get().m;
    const info = db
      .prepare(
        `INSERT INTO designs (name, cat, description, img, h, sort_order) VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(title, c, des, imgVal, height, maxSort + 1);
    const row = db.prepare('SELECT * FROM designs WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json(rowToDesign(row));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/admin/designs/:id', authMiddleware, (req, res) => {
  try {
    const id = Number(req.params.id, 10);
    db.prepare('DELETE FROM designs WHERE id = ?').run(id);
    res.status(204).end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

// ── Admin: blog ──────────────────────────────────
app.get('/api/admin/blog', authMiddleware, (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM blog_posts ORDER BY id DESC').all();
    res.json(rows.map(rowToBlog));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/admin/blog', authMiddleware, (req, res) => {
  try {
    const { title, cat, excerpt, img, status } = req.body || {};
    const t = sanitizeText(title, 220);
    if (!t) return res.status(400).json({ error: 'Title required' });
    const st = status === 'Draft' ? 'Draft' : 'Published';
    const date_display = new Date().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    const info = db
      .prepare(
        `INSERT INTO blog_posts (title, cat, excerpt, img, status, date_display) VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(
        t,
        sanitizeText(cat, 120),
        sanitizeText(excerpt, 1200),
        sanitizeText(img ?? '', 3_000_000),
        st,
        date_display
      );
    const row = db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json(rowToBlog(row));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/admin/blog/:id', authMiddleware, (req, res) => {
  try {
    const id = Number(req.params.id, 10);
    const { title, cat, excerpt, img, status } = req.body || {};
    const t = sanitizeText(title, 220);
    if (!t) return res.status(400).json({ error: 'Title required' });
    const st = status === 'Draft' ? 'Draft' : 'Published';
    const existing = db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Not found' });
    db.prepare(
      `UPDATE blog_posts SET title = ?, cat = ?, excerpt = ?, img = ?, status = ? WHERE id = ?`
    ).run(
      t,
      sanitizeText(cat, 120),
      sanitizeText(excerpt, 1200),
      sanitizeText(img ?? '', 3_000_000),
      st,
      id
    );
    const row = db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(id);
    res.json(rowToBlog(row));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/admin/blog/:id', authMiddleware, (req, res) => {
  try {
    const id = Number(req.params.id, 10);
    db.prepare('DELETE FROM blog_posts WHERE id = ?').run(id);
    res.status(204).end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

// ── Admin: FAQs ──────────────────────────────────
app.get('/api/admin/faqs', authMiddleware, (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM faqs ORDER BY sort_order ASC, id ASC').all();
    res.json(rows.map(rowToFaq));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/admin/faqs', authMiddleware, (req, res) => {
  try {
    const { q, a } = req.body || {};
    const qq = sanitizeText(q, 400);
    const aa = sanitizeText(a, 6000);
    if (!qq || !aa) return res.status(400).json({ error: 'Question and answer required' });
    const maxSort = db.prepare('SELECT COALESCE(MAX(sort_order), -1) AS m FROM faqs').get().m;
    const info = db.prepare('INSERT INTO faqs (q, a, sort_order) VALUES (?, ?, ?)').run(qq, aa, maxSort + 1);
    const row = db.prepare('SELECT * FROM faqs WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json(rowToFaq(row));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/admin/faqs/:id', authMiddleware, (req, res) => {
  try {
    const id = Number(req.params.id, 10);
    const { q, a } = req.body || {};
    const qq = sanitizeText(q, 400);
    const aa = sanitizeText(a, 6000);
    if (!qq || !aa) return res.status(400).json({ error: 'Question and answer required' });
    const existing = db.prepare('SELECT * FROM faqs WHERE id = ?').get(id);
    if (!existing) return res.status(404).json({ error: 'Not found' });
    db.prepare('UPDATE faqs SET q = ?, a = ? WHERE id = ?').run(qq, aa, id);
    const row = db.prepare('SELECT * FROM faqs WHERE id = ?').get(id);
    res.json(rowToFaq(row));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/admin/faqs/:id', authMiddleware, (req, res) => {
  try {
    const id = Number(req.params.id, 10);
    db.prepare('DELETE FROM faqs WHERE id = ?').run(id);
    res.status(204).end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

// ── Admin: quotes ────────────────────────────────
app.get('/api/admin/quotes', authMiddleware, (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM quote_requests ORDER BY id DESC').all();
    res.json(rows.map(rowToQuote));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error' });
  }
});

app.use(express.static(ROOT));

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(indexHtml, (err) => {
    if (err) next(err);
  });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Unexpected server error' });
});

app.listen(PORT, () => {
  console.log(`KT site + API at http://localhost:${PORT}`);
  if (IS_PROD && (!process.env.JWT_SECRET || JWT_SECRET === 'dev-only-change-JWT_SECRET-in-production')) {
    console.error('FATAL: JWT_SECRET must be set in production.');
    process.exit(1);
  }
  if (!process.env.JWT_SECRET || JWT_SECRET === 'dev-only-change-JWT_SECRET-in-production') {
    console.warn('Warning: set JWT_SECRET in .env for production.');
  }
});
