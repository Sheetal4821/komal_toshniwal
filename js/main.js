// ═══════════════════════════════════════════════
// DATA (synced from API)
// ═══════════════════════════════════════════════
let galleryData = [];
let blogPublic = [];
let blogAdminList = [];
let faqData = [];
let quoteRequests = [];
let editingBlogId = null;
let editingFaqId = null;
let currentGalleryFilter = 'all';
let galleryLightboxItems = [];
let galleryLightboxIndex = -1;

const testimonials = [
  { init: 'AR', name: 'Arjun Rathore', loc: 'London, UK', quote: "Komal's expertise in composite stone is unmatched. His advisory transformed our commercial project completely — the results were extraordinary." },
  { init: 'SM', name: 'Sophia Martin', loc: 'Dubai, UAE', quote: "Working with Komal was a game changer. His 25 years of knowledge showed in every recommendation. The surfaces are absolutely stunning." },
  { init: 'RK', name: 'Rohit Kapoor', loc: 'Delhi, India', quote: 'From consultation to final installation, Komal guided us perfectly. His global experience brings a truly world-class perspective to every project.' },
  { init: 'EL', name: 'Elena Laurent', loc: 'Paris, France', quote: 'Komal has an extraordinary eye for stone design. We engaged him for advisory on our boutique hotel project — the outcome exceeded all expectations.' },
  { init: 'NK', name: 'Nishant Khatri', loc: 'Mumbai, India', quote: "As an architect, I rely on Komal's expert advice for all my stone specifications. His knowledge of quartz and composite materials is second to none." },
  { init: 'PW', name: 'Paul Williams', loc: 'Manchester, UK', quote: "Having known Komal since his early days in the UK, I have watched him build a truly global stone design legacy. Exceptional talent and passion." },
];

function escapeHtml(s) {
  if (s == null || s === '') return '';
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

function escapeAttr(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;');
}

function getToken() {
  return sessionStorage.getItem('kt_admin_token');
}

async function adminFetch(url, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(url, { ...options, headers });
  if (r.status === 401) {
    sessionStorage.removeItem('kt_admin_token');
    document.getElementById('admin-panel')?.classList.remove('show');
    showToast('Session expired. Please log in again.');
    throw new Error('Unauthorized');
  }
  if (!r.ok) {
    let msg = r.statusText;
    try {
      const j = await r.json();
      if (j.error) msg = j.error;
    } catch (_) {}
    throw new Error(msg);
  }
  if (r.status === 204) return null;
  const ct = r.headers.get('content-type');
  if (ct && ct.includes('application/json')) return r.json();
  return null;
}

async function loadPublicData() {
  try {
    const [designs, blog, faqs] = await Promise.all([
      fetch('/api/designs').then((r) => {
        if (!r.ok) throw new Error('designs');
        return r.json();
      }),
      fetch('/api/blog').then((r) => {
        if (!r.ok) throw new Error('blog');
        return r.json();
      }),
      fetch('/api/faqs').then((r) => {
        if (!r.ok) throw new Error('faqs');
        return r.json();
      }),
    ]);
    galleryData = designs;
    blogPublic = blog;
    faqData = faqs;
    renderGallery(currentGalleryFilter);
    renderBlog();
    renderFaq();
  } catch (e) {
    console.error(e);
    showToast('Could not load data. Run npm start and open http://localhost:3000');
  }
}

async function refreshAdminTables() {
  if (!getToken()) return;
  try {
    const [blogs, designs, faqs, quotes] = await Promise.all([
      adminFetch('/api/admin/blog'),
      fetch('/api/designs').then((r) => r.json()),
      adminFetch('/api/admin/faqs'),
      adminFetch('/api/admin/quotes'),
    ]);
    blogAdminList = blogs;
    galleryData = designs;
    faqData = faqs;
    quoteRequests = quotes;
    renderBlogsTable();
    renderDesignsTable();
    renderFaqTable();
    renderQuotesTable();
    renderGallery(currentGalleryFilter);
  } catch (e) {
    if (e.message !== 'Unauthorized') console.error(e);
  }
}

// ═══════════════════════════════════════════════
// IMAGE UPLOAD HANDLER
// ═══════════════════════════════════════════════
function handleImageUpload(input, dataId, previewId, zoneId) {
  const file = input.files[0];
  if (!file) return;

  if (file.size > 5 * 1024 * 1024) {
    showToast('Image too large — max 5MB please.');
    input.value = '';
    return;
  }

  const reader = new FileReader();
  reader.onload = function (e) {
    const base64 = e.target.result;
    if (dataId === 'bf-img-data') {
      setBlogImageFromValue(base64);
      return;
    }
    document.getElementById(dataId).value = base64;
    const preview = document.getElementById(previewId);
    preview.src = base64;
    preview.style.display = 'block';
    const zone = document.getElementById(zoneId);
    zone.classList.add('has-image');

    if (!zone.querySelector('.upload-change-btn')) {
      const btn = document.createElement('button');
      btn.className = 'upload-change-btn';
      btn.type = 'button';
      btn.innerHTML =
        '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/></svg> Change Image';
      btn.onclick = function (ev) {
        ev.stopPropagation();
        input.value = '';
        input.click();
      };
      zone.appendChild(btn);
    }
  };
  reader.readAsDataURL(file);
}

function resetUploadZone(zoneId, dataId, previewId, fileId) {
  document.getElementById(dataId).value = '';
  const preview = document.getElementById(previewId);
  if (preview) {
    preview.src = '';
    preview.style.display = 'none';
  }
  const zone = document.getElementById(zoneId);
  if (zone) {
    zone.classList.remove('has-image');
    const btn = zone.querySelector('.upload-change-btn');
    if (btn) btn.remove();
  }
  const fileInput = document.getElementById(fileId);
  if (fileInput) fileInput.value = '';
}

function initUploadDragDrop(zoneId, fileId) {
  const zone = document.getElementById(zoneId);
  if (!zone) return;
  zone.addEventListener('dragover', (e) => {
    e.preventDefault();
    zone.classList.add('dragover');
  });
  zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (!file || !file.type.startsWith('image/')) return;
    const input = document.getElementById(fileId);
    const dt = new DataTransfer();
    dt.items.add(file);
    input.files = dt.files;
    input.dispatchEvent(new Event('change'));
  });
}

// ═══════════════════════════════════════════════
// SMOOTH SCROLL + ACTIVE NAV
// ═══════════════════════════════════════════════
function smoothScrollTo(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h'), 10) || 68;
  const top = el.getBoundingClientRect().top + window.scrollY - navH;
  window.scrollTo({ top, behavior: 'smooth' });
}

document.addEventListener('click', function (e) {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const id = a.getAttribute('href').slice(1);
  if (!id) return;
  const target = document.getElementById(id);
  if (!target) return;
  e.preventDefault();
  smoothScrollTo(id);
});

(function () {
  const navLinks = document.querySelectorAll('.nav-links a[data-section]');
  function setActive(sectionId) {
    navLinks.forEach(function (a) {
      const match = a.dataset.section === sectionId || (sectionId === 'footer' && a.dataset.section === 'contact');
      a.classList.toggle('nav-active', match);
    });
  }
  const obs = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    },
    { rootMargin: '-35% 0px -55% 0px', threshold: 0 }
  );
  document.addEventListener('DOMContentLoaded', function () {
    ['hero', 'gallery', 'testimonials', 'blog', 'faq', 'footer'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) obs.observe(el);
    });
  });
})();

window.addEventListener('scroll', () => {
  document.getElementById('main-nav').classList.toggle('scrolled', window.scrollY > 40);
});

function toggleMobileMenu() {
  const m = document.getElementById('mobile-menu');
  const h = document.getElementById('hamburger');
  const open = m.classList.toggle('open');
  h.classList.toggle('open', open);
  h.setAttribute('aria-expanded', open);
  document.body.style.overflow = open ? 'hidden' : '';
}
function closeMobileMenu() {
  document.getElementById('mobile-menu').classList.remove('open');
  document.getElementById('hamburger').classList.remove('open');
  document.getElementById('hamburger').setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
}

document.addEventListener('click', (e) => {
  const menu = document.getElementById('mobile-menu');
  const ham = document.getElementById('hamburger');
  if (menu.classList.contains('open') && !menu.contains(e.target) && !ham.contains(e.target)) {
    closeMobileMenu();
  }
});

// ═══════════════════════════════════════════════
// GALLERY
// ═══════════════════════════════════════════════
function renderGallery(filter) {
  if (filter != null) currentGalleryFilter = filter;
  const f = currentGalleryFilter;
  const items = f === 'all' ? galleryData : galleryData.filter((d) => d.cat === f);
  galleryLightboxItems = items.filter((d) => d.img);
  document.getElementById('gallery-grid').innerHTML =
    items
      .map(
        (item, idx) => `
    <div class="gallery-item" data-cat="${escapeAttr(item.cat)}" ${item.img ? `data-lightbox-index="${idx}"` : ''}>
      <div class="g-img" style="min-height:${item.h || 160}px;${
          item.img ? `background:url('${escapeAttr(item.img)}') center/cover no-repeat` : 'background:var(--stone-dark)'
        }">
        ${item.img ? '' : escapeHtml(item.name)}
      </div>
      <div class="g-overlay">
        <div class="g-name">${escapeHtml(item.name)}</div>
        <div class="g-tag">${escapeHtml(item.desc)}</div>
      </div>
    </div>
  `
      )
      .join('') ||
    '<p style="color:var(--ink-muted);padding:20px 0;grid-column:1/-1">No designs in this category yet.</p>';
}

document.getElementById('filter-bar').addEventListener('click', (e) => {
  if (!e.target.classList.contains('filter-pill')) return;
  document.querySelectorAll('.filter-pill').forEach((p) => p.classList.remove('active'));
  e.target.classList.add('active');
  renderGallery(e.target.dataset.filter);
});

document.getElementById('gallery-grid').addEventListener('click', (e) => {
  const itemEl = e.target.closest('.gallery-item[data-lightbox-index]');
  if (!itemEl) return;
  const idx = parseInt(itemEl.getAttribute('data-lightbox-index'), 10);
  if (!Number.isFinite(idx)) return;
  openGalleryLightboxByFilteredIndex(idx);
});

function getCurrentFilteredItems() {
  return currentGalleryFilter === 'all'
    ? galleryData
    : galleryData.filter((d) => d.cat === currentGalleryFilter);
}

function openGalleryLightboxByFilteredIndex(filteredIndex) {
  const filtered = getCurrentFilteredItems();
  const selected = filtered[filteredIndex];
  if (!selected || !selected.img) return;
  galleryLightboxItems = filtered.filter((d) => d.img);
  galleryLightboxIndex = galleryLightboxItems.findIndex((d) => d.id === selected.id);
  if (galleryLightboxIndex < 0) galleryLightboxIndex = 0;
  renderGalleryLightbox();
  document.getElementById('gallery-lightbox').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function renderGalleryLightbox() {
  if (!galleryLightboxItems.length || galleryLightboxIndex < 0) return;
  const item = galleryLightboxItems[galleryLightboxIndex];
  const img = document.getElementById('glb-image');
  const title = document.getElementById('glb-title');
  const meta = document.getElementById('glb-meta');
  img.src = item.img;
  img.alt = item.name ? `${item.name} full view` : 'Design image preview';
  title.textContent = item.name || 'Design';
  const parts = [];
  if (item.desc) parts.push(item.desc);
  parts.push(`${galleryLightboxIndex + 1} / ${galleryLightboxItems.length}`);
  meta.textContent = parts.join(' • ');
}

function galleryNext(evt) {
  if (evt) evt.stopPropagation();
  if (!galleryLightboxItems.length) return;
  galleryLightboxIndex = (galleryLightboxIndex + 1) % galleryLightboxItems.length;
  renderGalleryLightbox();
}

function galleryPrev(evt) {
  if (evt) evt.stopPropagation();
  if (!galleryLightboxItems.length) return;
  galleryLightboxIndex =
    (galleryLightboxIndex - 1 + galleryLightboxItems.length) % galleryLightboxItems.length;
  renderGalleryLightbox();
}

function closeGalleryLightbox(evt) {
  if (evt) evt.stopPropagation();
  const lb = document.getElementById('gallery-lightbox');
  if (!lb) return;
  lb.classList.remove('open');
  document.body.style.overflow = '';
}

// ═══════════════════════════════════════════════
// TESTIMONIALS
// ═══════════════════════════════════════════════
function renderTestimonials() {
  const track = document.getElementById('testimonials-track');
  if (!track) return;
  const html = testimonials
    .map(
      (t) => `
    <div class="testimonial-card">
      <div class="t-stars">${'<span class="t-star">★</span>'.repeat(5)}</div>
      <div class="t-quote">"${escapeHtml(t.quote)}"</div>
      <div class="t-author">
        <div class="t-avatar">${escapeHtml(t.init)}</div>
        <div><div class="t-name">${escapeHtml(t.name)}</div><div class="t-location">${escapeHtml(t.loc)}</div></div>
      </div>
    </div>
  `
    )
    .join('');
  track.innerHTML = html + html;
}

// ═══════════════════════════════════════════════
// BLOG (public cards)
// ═══════════════════════════════════════════════
function renderBlog() {
  const grid = document.getElementById('blog-grid');
  if (!grid) return;
  grid.innerHTML = blogPublic.length
    ? blogPublic
        .map(
          (b) => `
    <article class="blog-card">
      <div class="blog-card-img">${
        b.img ? `<img src="${escapeAttr(b.img)}" alt="">` : ''
      }</div>
      <div class="blog-card-body">
        <div class="blog-cat">${escapeHtml(b.cat)}</div>
        <h3 class="blog-title">${escapeHtml(b.title)}</h3>
        <p class="blog-excerpt">${escapeHtml(b.excerpt)}</p>
        <div class="blog-meta"><span>${escapeHtml(b.date)}</span></div>
      </div>
    </article>
  `
        )
        .join('')
    : '<p style="grid-column:1/-1;color:var(--ink-muted);padding:20px 0;text-align:center">No published posts yet.</p>';
}

// ═══════════════════════════════════════════════
// FAQ
// ═══════════════════════════════════════════════
function renderFaq() {
  document.getElementById('faq-list').innerHTML = faqData
    .map(
      (f, i) => `
    <div class="faq-item${i === 0 ? ' open' : ''}">
      <div class="faq-question" onclick="toggleFaq(this)">
        <span>${escapeHtml(f.q)}</span><div class="faq-icon">+</div>
      </div>
      <div class="faq-answer">${f.a}</div>
    </div>
  `
    )
    .join('');
}
function toggleFaq(el) {
  el.parentElement.classList.toggle('open');
}

// ═══════════════════════════════════════════════
// QUOTE MODAL
// ═══════════════════════════════════════════════
function openQuoteModal(evt) {
  if (evt) {
    evt.preventDefault();
    evt.stopPropagation();
  }
  document.getElementById('quote-modal').classList.add('open');
  document.getElementById('modal-form-content').style.display = 'block';
  document.getElementById('modal-success').style.display = 'none';
  document.body.style.overflow = 'hidden';
  return false;
}
function closeQuoteModal() {
  document.getElementById('quote-modal').classList.remove('open');
  document.body.style.overflow = '';
}
function closeQuoteModalOutside(e) {
  if (e.target === document.getElementById('quote-modal')) closeQuoteModal();
}

async function submitQuote() {
  const name = document.getElementById('q-name').value.trim();
  const phone = document.getElementById('q-phone').value.trim();
  if (!name || !phone) {
    showToast('Please enter your name and phone number.');
    return;
  }
  try {
    const r = await fetch('/api/quotes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        phone,
        email: document.getElementById('q-email').value.trim(),
        category: document.getElementById('q-category').value,
        budget: document.getElementById('q-budget').value,
        details: document.getElementById('q-details').value.trim(),
      }),
    });
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      showToast(j.error || 'Could not submit. Try again.');
      return;
    }
    document.getElementById('modal-form-content').style.display = 'none';
    document.getElementById('modal-success').style.display = 'block';
    ['q-name', 'q-phone', 'q-email', 'q-details'].forEach((id) => {
      document.getElementById(id).value = '';
    });
    if (getToken()) refreshAdminTables();
  } catch (e) {
    console.error(e);
    showToast('Network error. Is the server running?');
  }
}

// ═══════════════════════════════════════════════
// ADMIN AUTH
// ═══════════════════════════════════════════════
function showAdminLogin() {
  document.getElementById('admin-login').classList.add('show');
}
function hideAdminLogin() {
  document.getElementById('admin-login').classList.remove('show');
}

async function doLogin() {
  const u = document.getElementById('login-user').value.trim();
  const p = document.getElementById('login-pass').value;
  const err = document.getElementById('login-err');
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: u, password: p }),
    });
    if (!res.ok) {
      err.textContent = 'Incorrect username or password. Please try again.';
      err.classList.add('show');
      document.getElementById('login-pass').value = '';
      document.getElementById('login-pass').focus();
      const box = document.querySelector('.login-box');
      box.style.animation = 'shake .35s ease';
      setTimeout(() => (box.style.animation = ''), 400);
      return;
    }
    const data = await res.json();
    sessionStorage.setItem('kt_admin_token', data.token);
    hideAdminLogin();
    document.getElementById('admin-panel').classList.add('show');
    err.textContent = '';
    err.classList.remove('show');
    document.getElementById('login-user').value = '';
    document.getElementById('login-pass').value = '';
    await refreshAdminTables();
    await loadPublicData();
  } catch (e) {
    console.error(e);
    err.textContent = 'Could not reach server. Run npm start and use http://localhost:3000';
    err.classList.add('show');
  }
}

function adminLogout() {
  sessionStorage.removeItem('kt_admin_token');
  document.getElementById('admin-panel').classList.remove('show');
}
function hideAdminPanel() {
  document.getElementById('admin-panel').classList.remove('show');
}

// ═══════════════════════════════════════════════
// ADMIN NAV
// ═══════════════════════════════════════════════
function switchAdminSection(id, el) {
  document.querySelectorAll('.admin-section').forEach((s) => s.classList.remove('active'));
  document.querySelectorAll('.admin-nav-item').forEach((n) => n.classList.remove('active'));
  document.getElementById('section-' + id).classList.add('active');
  el.classList.add('active');
}
function switchAdminSectionMob(id, el) {
  document.querySelectorAll('.admin-section').forEach((s) => s.classList.remove('active'));
  document.querySelectorAll('.admin-mob-btn').forEach((b) => b.classList.remove('active'));
  document.getElementById('section-' + id).classList.add('active');
  el.classList.add('active');
}
function toggleAdminForm(id) {
  const f = document.getElementById(id);
  f.classList.toggle('open');
  if (!f.classList.contains('open')) resetForms();
}
function resetForms() {
  ['bf-title', 'bf-excerpt', 'bf-img-url', 'df-name', 'df-desc', 'faq-q-input', 'faq-a-input'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  resetUploadZone('bf-upload-zone', 'bf-img-data', 'bf-img-preview', 'bf-img-file');
  resetUploadZone('df-upload-zone', 'df-img-data', 'df-img-preview', 'df-img-file');
  editingBlogId = null;
  editingFaqId = null;
  const bt = document.getElementById('blog-form-title');
  if (bt) bt.textContent = 'Add New Blog Post';
  const ft = document.getElementById('faq-form-title');
  if (ft) ft.textContent = 'Add New FAQ';
}

// ═══════════════════════════════════════════════
// BLOG CRUD
// ═══════════════════════════════════════════════
async function saveBlog() {
  const title = document.getElementById('bf-title').value.trim();
  if (!title) {
    showToast('Please enter a title.');
    return;
  }
  const imgData = document.getElementById('bf-img-data').value;
  const payload = {
    title,
    cat: document.getElementById('bf-cat').value,
    excerpt: document.getElementById('bf-excerpt').value,
    img: imgData,
    status: document.getElementById('bf-status').value,
  };
  try {
    if (editingBlogId) {
      await adminFetch('/api/admin/blog/' + editingBlogId, { method: 'PUT', body: JSON.stringify(payload) });
      showToast('Blog post updated!');
    } else {
      await adminFetch('/api/admin/blog', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Blog post saved!');
    }
    toggleAdminForm('blog-form');
    await refreshAdminTables();
    await loadPublicData();
  } catch (e) {
    showToast(e.message || 'Save failed');
  }
}

function setBlogImageFromValue(img) {
  const dataEl = document.getElementById('bf-img-data');
  const urlEl = document.getElementById('bf-img-url');
  const preview = document.getElementById('bf-img-preview');
  const zone = document.getElementById('bf-upload-zone');
  const fileInput = document.getElementById('bf-img-file');
  dataEl.value = img || '';
  if (urlEl && urlEl.value !== (img || '')) urlEl.value = img || '';
  if (img) {
    preview.src = img;
    preview.style.display = 'block';
    zone.classList.add('has-image');
  } else {
    preview.src = '';
    preview.style.display = 'none';
    zone.classList.remove('has-image');
    const btn = zone.querySelector('.upload-change-btn');
    if (btn) btn.remove();
  }
  if (fileInput) fileInput.value = '';
}

function editBlog(id) {
  const b = blogAdminList.find((x) => x.id === id);
  if (!b) return;
  editingBlogId = id;
  document.getElementById('bf-title').value = b.title;
  document.getElementById('bf-cat').value = b.cat;
  document.getElementById('bf-excerpt').value = b.excerpt;
  document.getElementById('bf-status').value = b.status;
  resetUploadZone('bf-upload-zone', 'bf-img-data', 'bf-img-preview', 'bf-img-file');
  setBlogImageFromValue(b.img || '');
  document.getElementById('blog-form-title').textContent = 'Edit Blog Post';
  document.getElementById('blog-form').classList.add('open');
}

async function deleteBlog(id) {
  if (!confirm('Delete this blog post?')) return;
  try {
    await adminFetch('/api/admin/blog/' + id, { method: 'DELETE' });
    showToast('Blog post deleted.');
    await refreshAdminTables();
    await loadPublicData();
  } catch (e) {
    showToast(e.message || 'Delete failed');
  }
}

function renderBlogsTable() {
  const pub = blogAdminList.filter((b) => b.status === 'Published').length;
  document.getElementById('stat-pub').textContent = pub;
  document.getElementById('stat-draft').textContent = blogAdminList.length - pub;
  document.getElementById('stat-total').textContent = blogAdminList.length;
  document.getElementById('blogs-table-body').innerHTML = blogAdminList.length
    ? blogAdminList
        .map(
          (b) =>
            `<tr><td><strong>${escapeHtml(b.title)}</strong></td><td>${escapeHtml(b.cat)}</td><td>${escapeHtml(b.date)}</td><td><span class="badge badge-${b.status === 'Published' ? 'pub' : 'draft'}">${escapeHtml(b.status)}</span></td><td><div class="tbl-actions"><button class="tbl-btn" onclick="editBlog(${b.id})">Edit</button><button class="tbl-btn del" onclick="deleteBlog(${b.id})">Delete</button></div></td></tr>`
        )
        .join('')
    : '<tr><td colspan="5" class="empty-state">No blog posts yet.</td></tr>';
}

// ═══════════════════════════════════════════════
// DESIGNS CRUD
// ═══════════════════════════════════════════════
async function saveDesign() {
  const name = document.getElementById('df-name').value.trim();
  if (!name) {
    showToast('Please enter a design name.');
    return;
  }
  const img = document.getElementById('df-img-data').value;
  const heights = [120, 140, 160, 180, 200];
  const h = heights[Math.floor(Math.random() * heights.length)];
  try {
    await adminFetch('/api/admin/designs', {
      method: 'POST',
      body: JSON.stringify({
        name,
        cat: document.getElementById('df-cat').value,
        desc: document.getElementById('df-desc').value || document.getElementById('df-cat').value,
        img,
        h,
      }),
    });
    toggleAdminForm('design-form');
    await refreshAdminTables();
    await loadPublicData();
    showToast('Design added!');
  } catch (e) {
    showToast(e.message || 'Save failed');
  }
}

async function deleteDesign(id) {
  if (!confirm('Delete this design?')) return;
  try {
    await adminFetch('/api/admin/designs/' + id, { method: 'DELETE' });
    await refreshAdminTables();
    await loadPublicData();
    showToast('Design deleted.');
  } catch (e) {
    showToast(e.message || 'Delete failed');
  }
}

function renderDesignsTable() {
  document.getElementById('designs-table-body').innerHTML = galleryData.length
    ? galleryData
        .map(
          (d) =>
            `<tr><td><strong>${escapeHtml(d.name)}</strong></td><td style="text-transform:capitalize">${escapeHtml(d.cat)}</td><td>—</td><td><div class="tbl-actions"><button class="tbl-btn del" onclick="deleteDesign(${d.id})">Delete</button></div></td></tr>`
        )
        .join('')
    : '<tr><td colspan="4" class="empty-state"><div class="empty-state-icon">🖼️</div><p>No designs added yet</p></td></tr>';
}

// ═══════════════════════════════════════════════
// FAQ CRUD
// ═══════════════════════════════════════════════
async function saveFaq() {
  const q = document.getElementById('faq-q-input').value.trim();
  const a = document.getElementById('faq-a-input').value.trim();
  if (!q || !a) {
    showToast('Please fill in both fields.');
    return;
  }
  try {
    if (editingFaqId) {
      await adminFetch('/api/admin/faqs/' + editingFaqId, { method: 'PUT', body: JSON.stringify({ q, a }) });
      showToast('FAQ updated!');
    } else {
      await adminFetch('/api/admin/faqs', { method: 'POST', body: JSON.stringify({ q, a }) });
      showToast('FAQ added!');
    }
    toggleAdminForm('faq-admin-form');
    await refreshAdminTables();
    await loadPublicData();
  } catch (e) {
    showToast(e.message || 'Save failed');
  }
}

function editFaq(id) {
  const f = faqData.find((x) => x.id === id);
  if (!f) return;
  editingFaqId = id;
  document.getElementById('faq-q-input').value = f.q;
  document.getElementById('faq-a-input').value = f.a;
  document.getElementById('faq-form-title').textContent = 'Edit FAQ';
  document.getElementById('faq-admin-form').classList.add('open');
}

async function deleteFaq(id) {
  if (!confirm('Delete this FAQ?')) return;
  try {
    await adminFetch('/api/admin/faqs/' + id, { method: 'DELETE' });
    await refreshAdminTables();
    await loadPublicData();
    showToast('FAQ deleted.');
  } catch (e) {
    showToast(e.message || 'Delete failed');
  }
}

function renderFaqTable() {
  document.getElementById('faq-table-body').innerHTML = faqData.length
    ? faqData
        .map(
          (f) =>
            `<tr><td>${escapeHtml(f.q)}</td><td><div class="tbl-actions"><button class="tbl-btn" onclick="editFaq(${f.id})">Edit</button><button class="tbl-btn del" onclick="deleteFaq(${f.id})">Delete</button></div></td></tr>`
        )
        .join('')
    : '<tr><td colspan="2" class="empty-state"><div class="empty-state-icon">❓</div><p>No FAQs added yet</p></td></tr>';
}

// ═══════════════════════════════════════════════
// QUOTES TABLE
// ═══════════════════════════════════════════════
function renderQuotesTable() {
  document.getElementById('quotes-table-body').innerHTML = quoteRequests.length
    ? quoteRequests
        .map(
          (q) =>
            `<tr><td><strong>${escapeHtml(q.name)}</strong><br><span style="font-size:11.5px;color:var(--ink-muted)">${escapeHtml(q.email)}</span></td><td>${escapeHtml(q.phone)}</td><td>${escapeHtml(q.category || '—')}</td><td>${escapeHtml(q.budget || '—')}</td><td>${escapeHtml(q.date)}</td><td><span class="badge badge-new">${escapeHtml(q.status)}</span></td></tr>`
        )
        .join('')
    : '<tr><td colspan="6" class="empty-state">No quote requests yet.</td></tr>';
}

// ═══════════════════════════════════════════════
// TOAST
// ═══════════════════════════════════════════════
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}

// ═══════════════════════════════════════════════
// INIT
// ═══════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  loadPublicData();
  renderTestimonials();
  renderQuotesTable();
  initUploadDragDrop('bf-upload-zone', 'bf-img-file');
  initUploadDragDrop('df-upload-zone', 'df-img-file');
});

document.addEventListener('keydown', (e) => {
  const lbOpen = document.getElementById('gallery-lightbox')?.classList.contains('open');
  if (lbOpen) {
    if (e.key === 'Escape') closeGalleryLightbox();
    if (e.key === 'ArrowRight') galleryNext();
    if (e.key === 'ArrowLeft') galleryPrev();
    return;
  }
  if (e.key === 'Escape') closeMobileMenu();
});
