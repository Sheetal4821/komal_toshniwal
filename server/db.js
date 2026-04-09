const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const seedData = require('./seed-data');

const dbPath = path.resolve(
  process.env.DB_PATH || path.join(__dirname, '..', 'data', 'kt-site.db')
);
const dir = path.dirname(dbPath);
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS designs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      cat TEXT NOT NULL,
      description TEXT,
      img TEXT,
      h INTEGER DEFAULT 160,
      sort_order INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS blog_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      cat TEXT,
      excerpt TEXT,
      img TEXT,
      status TEXT DEFAULT 'Draft',
      date_display TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS faqs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      q TEXT NOT NULL,
      a TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS quote_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT,
      category TEXT,
      budget TEXT,
      details TEXT,
      status TEXT DEFAULT 'New',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

function rowToDesign(r) {
  return {
    id: r.id,
    name: r.name,
    cat: r.cat,
    desc: r.description ?? '',
    img: r.img ?? '',
    h: r.h ?? 160,
  };
}

function rowToBlog(r) {
  return {
    id: r.id,
    title: r.title,
    cat: r.cat ?? '',
    excerpt: r.excerpt ?? '',
    img: r.img ?? '',
    date: r.date_display ?? '',
    status: r.status ?? 'Draft',
  };
}

function rowToFaq(r) {
  return { id: r.id, q: r.q, a: r.a };
}

function rowToQuote(r) {
  const d = r.created_at ? new Date(r.created_at) : new Date();
  return {
    id: r.id,
    name: r.name,
    phone: r.phone,
    email: r.email ?? '',
    category: r.category ?? '',
    budget: r.budget ?? '',
    details: r.details ?? '',
    date: d.toLocaleDateString('en-IN'),
    status: r.status ?? 'New',
  };
}

function seedIfEmpty() {
  const n = db.prepare('SELECT COUNT(*) AS c FROM designs').get().c;
  if (n > 0) return;

  const insD = db.prepare(
    `INSERT INTO designs (name, cat, description, img, h, sort_order) VALUES (@name, @cat, @description, @img, @h, @sort_order)`
  );
  const tx = db.transaction(() => {
    seedData.designs.forEach((row) => insD.run(row));
  });
  tx();

  const insB = db.prepare(
    `INSERT INTO blog_posts (title, cat, excerpt, img, date_display, status) VALUES (@title, @cat, @excerpt, @img, @date_display, @status)`
  );
  const txB = db.transaction(() => {
    seedData.blogs.forEach((row) => insB.run(row));
  });
  txB();
}

/** Replace FAQ rows when seed faqSeedVersion is newer than DB (so content updates ship to existing DBs). */
function applyCanonicalFaqs() {
  const version = Number(seedData.faqSeedVersion) || 1;
  db.exec(`
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
  const row = db.prepare(`SELECT value FROM meta WHERE key = 'faq_seed_version'`).get();
  const current = row ? parseInt(row.value, 10) : 0;
  if (current >= version) return;

  db.prepare('DELETE FROM faqs').run();
  const ins = db.prepare(`INSERT INTO faqs (q, a, sort_order) VALUES (?, ?, ?)`);
  const tx = db.transaction(() => {
    seedData.faqs.forEach((f, i) => ins.run(f.q, f.a, i));
  });
  tx();
  db.prepare(
    `INSERT INTO meta (key, value) VALUES ('faq_seed_version', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).run(String(version));
}

/** Replace design rows when seed designSeedVersion is newer than DB. */
function applyCanonicalDesigns() {
  const version = Number(seedData.designSeedVersion) || 1;
  db.exec(`
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
  const row = db.prepare(`SELECT value FROM meta WHERE key = 'design_seed_version'`).get();
  const current = row ? parseInt(row.value, 10) : 0;
  const stats = db
    .prepare(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN COALESCE(TRIM(img), '') = '' THEN 1 ELSE 0 END) AS empty_img
       FROM designs`
    )
    .get();
  const allImagesMissing = Number(stats.total) > 0 && Number(stats.empty_img) === Number(stats.total);
  if (current >= version && !allImagesMissing) return;

  db.prepare('DELETE FROM designs').run();
  const ins = db.prepare(
    `INSERT INTO designs (name, cat, description, img, h, sort_order) VALUES (?, ?, ?, ?, ?, ?)`
  );
  const tx = db.transaction(() => {
    seedData.designs.forEach((d, i) =>
      ins.run(d.name, d.cat, d.description ?? '', d.img ?? '', d.h ?? 160, d.sort_order ?? i)
    );
  });
  tx();
  db.prepare(
    `INSERT INTO meta (key, value) VALUES ('design_seed_version', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).run(String(version));
}

/** Replace blog rows when seed blogSeedVersion is newer than DB. */
function applyCanonicalBlogs() {
  const version = Number(seedData.blogSeedVersion) || 1;
  db.exec(`
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
  const row = db.prepare(`SELECT value FROM meta WHERE key = 'blog_seed_version'`).get();
  const current = row ? parseInt(row.value, 10) : 0;
  const stats = db
    .prepare(
      `SELECT COUNT(*) AS total,
              SUM(CASE WHEN COALESCE(TRIM(img), '') = '' THEN 1 ELSE 0 END) AS empty_img
       FROM blog_posts
       WHERE status = 'Published'`
    )
    .get();
  const publishedImagesMissing =
    Number(stats.total) > 0 && Number(stats.empty_img) === Number(stats.total);
  if (current >= version && !publishedImagesMissing) return;

  db.prepare('DELETE FROM blog_posts').run();
  const ins = db.prepare(
    `INSERT INTO blog_posts (title, cat, excerpt, img, date_display, status) VALUES (?, ?, ?, ?, ?, ?)`
  );
  const tx = db.transaction(() => {
    seedData.blogs.forEach((b) =>
      ins.run(
        b.title,
        b.cat ?? '',
        b.excerpt ?? '',
        b.img ?? '',
        b.date_display ?? '',
        b.status ?? 'Draft'
      )
    );
  });
  tx();
  db.prepare(
    `INSERT INTO meta (key, value) VALUES ('blog_seed_version', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).run(String(version));
}

function ensureAdminUser() {
  const c = db.prepare('SELECT COUNT(*) AS c FROM admin_users').get().c;
  if (c > 0) return;
  const username = process.env.ADMIN_USERNAME || 'admin';
  const password = process.env.ADMIN_PASSWORD || 'quartz2026';
  const password_hash = bcrypt.hashSync(password, 10);
  db.prepare('INSERT INTO admin_users (username, password_hash) VALUES (?, ?)').run(
    username,
    password_hash
  );
}

initSchema();
seedIfEmpty();
applyCanonicalDesigns();
applyCanonicalBlogs();
applyCanonicalFaqs();
ensureAdminUser();

module.exports = {
  db,
  rowToDesign,
  rowToBlog,
  rowToFaq,
  rowToQuote,
};
