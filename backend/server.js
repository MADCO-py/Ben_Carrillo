require('dotenv').config();
require('express-async-errors'); // los errores de rutas async llegan al manejador de abajo
const fs = require('fs');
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

// Dominio oficial (con www: GoDaddy no deja apuntar el dominio "pelado" a Railway,
// así que bencarrillo.com se reenvía desde GoDaddy a www.bencarrillo.com).
// Google ve UNA sola versión del sitio.
const SITE_URL = (process.env.SITE_URL || 'https://www.bencarrillo.com').replace(/\/+$/, '');
const HOST_OFICIAL = new URL(SITE_URL).hostname;

// Dominio aparte para la tienda (opcional), ej. https://www.shopbencarrillo.com
// Si está puesto: ese dominio muestra la tienda en la raíz y bencarrillo.com/shop/ manda allá.
// Es el MISMO servidor y la MISMA base de datos: el panel de bencarrillo.com/admin controla las dos.
const SHOP_URL = (process.env.SHOP_URL || '').trim().replace(/\/+$/, '');
const HOST_TIENDA = SHOP_URL ? new URL(SHOP_URL).hostname : null;
const hostDe = (req) => (req.get('host') || '').toLowerCase().split(':')[0];
const esTienda = (req) => Boolean(HOST_TIENDA) && hostDe(req) === HOST_TIENDA;

app.set('trust proxy', 1); // Railway está detrás de un proxy
app.disable('x-powered-by');

app.use((req, res, next) => {
  // la versión con/sin www que NO es la oficial manda a la oficial (hoy la oficial es con www)
  const host = hostDe(req);
  const pareja = (h) => (h.startsWith('www.') ? h.slice(4) : 'www.' + h);
  if (host === pareja(HOST_OFICIAL)) return res.redirect(301, SITE_URL + req.originalUrl);
  if (HOST_TIENDA && host === pareja(HOST_TIENDA)) return res.redirect(301, SHOP_URL + req.originalUrl);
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

// ---- Dominio de la tienda ----
const leer = (rel) => fs.readFileSync(path.join(SITE_DIR, rel), 'utf8');
function paginaTienda(res) {
  // la misma shop/index.html, ajustada para vivir en la raíz de su propio dominio
  const html = leer('shop/index.html')
    .split('https://www.bencarrillo.com/shop/').join(SHOP_URL + '/')
    .replace('class="xbtn" href="../"', `class="xbtn" href="${SITE_URL}/"`)
    .split('"../').join('"/');
  res.set('Cache-Control', 'no-cache').type('html').send(html);
}
app.use((req, res, next) => {
  if (!HOST_TIENDA) return next();
  const rutaShop = req.path === '/shop' || req.path.startsWith('/shop/');
  if (!esTienda(req)) {
    // bencarrillo.com/shop/... → el dominio de la tienda (el #prenda se conserva solo)
    if (rutaShop) return res.redirect(301, SHOP_URL + (req.originalUrl.replace(/^\/shop\/?/, '/')));
    return next();
  }
  // en el dominio de la tienda: el panel y las demás páginas viven en el dominio principal
  if (/^\/(admin|wikipedia|privacidad)(\/|$)/.test(req.path)) return res.redirect(302, SITE_URL + req.originalUrl);
  if (rutaShop) return res.redirect(301, req.originalUrl.replace(/^\/shop\/?/, '/'));
  if (req.path === '/' || req.path === '/index.html') return paginaTienda(res);
  if (req.path === '/robots.txt') {
    return res.type('text').send(`User-agent: *\nAllow: /\nAllow: /api/content/\nAllow: /api/files/\nDisallow: /api/\n\nSitemap: ${SHOP_URL}/sitemap.xml\n`);
  }
  if (req.path === '/sitemap.xml') {
    return res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${SHOP_URL}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>\n</urlset>\n`);
  }
  next();
});
// archivos de la tienda (shop.css, shop.js, products.json) en la raíz del dominio de la tienda
const estaticoTienda = express.static(path.join(SITE_DIR, 'shop'), { index: false });
app.use((req, res, next) => (esTienda(req) ? estaticoTienda(req, res, next) : next()));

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
app.get('/robots.txt', (req, res) => res.sendFile(path.join(SITE_DIR, 'robots.txt')));
app.get('/sitemap.xml', (req, res) => {
  if (!HOST_TIENDA) return res.sendFile(path.join(SITE_DIR, 'sitemap.xml'));
  // la tienda tiene su propio sitemap en su dominio: aquí se quita
  res.type('application/xml').send(leer('sitemap.xml').replace(/\s*<url>\s*<loc>[^<]*\/shop\/<\/loc>[\s\S]*?<\/url>/, ''));
});
app.get('/', (req, res) => {
  res.set('Cache-Control', 'no-cache');
  if (!HOST_TIENDA) return res.sendFile(path.join(SITE_DIR, 'index.html'));
  // el botón MERCH va directo al dominio de la tienda
  res.type('html').send(leer('index.html').replace('href="shop/"', `href="${SHOP_URL}/"`));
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
    if (HOST_TIENDA) console.log(`[server] tienda: ${SHOP_URL} (mismo servidor y mismo panel)`);
  });
}

start().catch((err) => {
  console.error('[server] no pudo arrancar:', err);
  process.exit(1);
});
