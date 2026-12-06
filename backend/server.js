require('dotenv').config();
require('express-async-errors'); // los errores de rutas async llegan al manejador de abajo
const path = require('path');
const express = require('express');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const cron = require('node-cron');

const pool = require('./db/pool');
const { migrate } = require('./db/migrate');
const { seed } = require('./db/seed');
const { rollup } = require('./jobs/rollup');
const geoMiddleware = require('./middleware/geo');

const app = express();
const PORT = process.env.PORT || 3000;
const SITE_DIR = path.join(__dirname, '..');                       // el sitio vive en la raíz del repo (también sirve en GitHub Pages)
const ADMIN_PANEL_DIR = path.join(__dirname, '..', 'admin-panel', 'dist');

// Dominio oficial. Todo lo que llegue por www. se manda al dominio sin www,
// para que Google vea UNA sola versión del sitio.
const SITE_URL = (process.env.SITE_URL || 'https://bencarrillo.com').replace(/\/+$/, '');
const HOST_OFICIAL = new URL(SITE_URL).hostname;

app.set('trust proxy', 1); // Railway está detrás de un proxy
app.disable('x-powered-by');

app.use((req, res, next) => {
  const host = (req.get('host') || '').toLowerCase().split(':')[0];
  if (host === 'www.' + HOST_OFICIAL) return res.redirect(301, SITE_URL + req.originalUrl);
  next();
});

app.use(compression({ level: 4 }));
app.use(express.json({ limit: '256kb' }));
app.use(express.text({ type: 'text/plain', limit: '256kb' })); // navigator.sendBeacon a veces llega como texto
app.use((req, res, next) => {
  if (typeof req.body === 'string') { try { req.body = JSON.parse(req.body); } catch (e) { req.body = {}; } }
  next();
});
app.use(cookieParser());
app.use(session({
  store: new pgSession({ pool, tableName: 'session' }),
  secret: process.env.SESSION_SECRET || 'cambiar-este-secreto-en-produccion',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 1000 * 60 * 60 * 12 },
}));
app.use(geoMiddleware);

// ---- API ----
app.use('/api/auth', require('./routes/auth'));
app.use('/api/track', require('./routes/track'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/subscribers', require('./routes/subscribers'));
app.use('/api', require('./routes/content'));
app.use('/api', (req, res) => res.status(404).json({ error: 'No existe.' }));

// ---- Panel de admin (React ya compilado) ----
app.use('/admin', express.static(ADMIN_PANEL_DIR));
app.get('/admin*', (req, res) => res.sendFile(path.join(ADMIN_PANEL_DIR, 'index.html')));

// ---- Sitio público ----
// Solo se sirven las carpetas del sitio (nunca backend/, .git, .env, etc.).
const estatico = (rel, opts = {}) => express.static(path.join(SITE_DIR, rel), { index: ['index.html'], ...opts });
app.get(['/index.html', '/shop/index.html', '/wikipedia/index.html', '/privacidad/index.html'], (req, res) => res.redirect(301, req.path.replace(/index\.html$/, '')));
['css', 'js', 'assets', 'content', 'shop', 'wikipedia', 'privacidad'].forEach((dir) => {
  app.use('/' + dir, estatico(dir, { maxAge: dir === 'assets' ? '7d' : 0 }));
});
['robots.txt', 'sitemap.xml'].forEach((f) => app.get('/' + f, (req, res) => res.sendFile(path.join(SITE_DIR, f))));
app.get('/', (req, res) => {
  res.set('Cache-Control', 'no-cache');
  res.sendFile(path.join(SITE_DIR, 'index.html'));
});

// cualquier otra cosa: 404 de verdad (para que Google no indexe páginas fantasma)
app.use((req, res) => res.status(404).sendFile(path.join(SITE_DIR, '404.html')));

// errores inesperados
app.use((err, req, res, next) => {
  console.error('[server]', err);
  if (res.headersSent) return next(err);
  res.status(500).json({ error: 'Algo falló en el servidor.' });
});

async function start() {
  await migrate(pool);
  await seed();
  cron.schedule('0 4 * * *', () => rollup().catch((err) => console.error('[cron] rollup falló:', err)));
  app.listen(PORT, () => {
    console.log(`[server] Ben Carrillo escuchando en el puerto ${PORT}`);
    console.log(`[server] sitio:  http://localhost:${PORT}`);
    console.log(`[server] panel:  http://localhost:${PORT}/admin`);
  });
}

start().catch((err) => {
  console.error('[server] no pudo arrancar:', err);
  process.exit(1);
});
