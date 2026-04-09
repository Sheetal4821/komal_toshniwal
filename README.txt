KT — Premium Quartz Surfaces
==============================

HOW TO RUN (recommended)
------------------------
The site now uses a small Node.js API and SQLite database.

1. Install Node.js 18+ from https://nodejs.org
2. In this folder, run:
     npm install
     npm start
3. Open http://localhost:3000 in your browser

Double-clicking index.html alone will NOT load gallery/blog/FAQ data — those are served from /api.
To work offline without a server, you would need to revert to an older static-only version.


FOLDER STRUCTURE
----------------
├── package.json
├── server/
│   ├── index.js       ← Express API + static files
│   ├── db.js          ← SQLite schema + seed
│   └── seed-data.js   ← Initial designs, blog posts, FAQs
├── data/              ← Created on first run: kt-site.db
├── index.html
├── css/style.css
├── js/main.js         ← Frontend; calls /api
├── images/            ← Optional file-based images
└── .env.example       ← Copy to .env and set JWT_SECRET, passwords


HOW TO ADD YOUR PHOTOS
-----------------------
1. Copy images into images/ OR upload via Admin → Designs / Blog (stored as data URLs in the DB)
2. For file paths: add a design in admin and paste a path like images/your-photo.jpg in the
   image field is not supported in the current admin UI — use upload or edit the database.


ADMIN PANEL
-----------
1. Run npm start and open http://localhost:3000
2. Footer → Admin Login
3. Default login: username admin / password quartz2026

SECURITY FOR PRODUCTION
------------------------
Before hosting publicly:
• Copy .env.example to .env
• Set NODE_ENV=production
• Set JWT_SECRET to a long random string
• Set ADMIN_USERNAME and ADMIN_PASSWORD to strong values
• Never commit .env or data/*.db to public git
• Use a persistent disk and set DB_PATH to that disk path
• Verify health endpoint after deploy: /api/health


HOSTING
--------
Deploy the whole project to any Node host (Railway, Render, VPS, etc.):
• Run: npm install && npm start
• Set PORT and environment variables on the platform
• Persist /var/data and set DB_PATH=/var/data/kt-site.db


CUSTOMISE
---------
• Business copy → index.html
• Hero / owner image → index.html (hero section)
• Brand colors → css/style.css :root { --accent: ... }


Built with ♥ for KT Quartz
