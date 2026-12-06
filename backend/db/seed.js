// Se corre al arrancar (server.js lo llama después de migrate). Es seguro
// correrlo cada vez: nunca pisa datos que ya existan.
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const pool = require('./pool');

const SITE_DIR = path.join(__dirname, '..', '..');

function leerJson(rel, porDefecto) {
  try { return JSON.parse(fs.readFileSync(path.join(SITE_DIR, rel), 'utf8')); }
  catch (e) { return porDefecto; }
}

async function seed() {
  // ---- usuario del panel ----
  // ADMIN_USER (por ejemplo tu correo) y ADMIN_DEFAULT_PASSWORD vienen de las
  // variables de entorno. Si el usuario ya existe, NO se toca su contraseña.
  // Primer usuario del panel. La contraseña temporal se cambia desde Configuración
  // (ADMIN_USER / ADMIN_DEFAULT_PASSWORD en Railway la reemplazan si se ponen).
  // Si el usuario ya existe, NO se toca su contraseña.
  const usuario = (process.env.ADMIN_USER || 'madcarranzaosorio@gmail.com').trim();
  const pass = process.env.ADMIN_DEFAULT_PASSWORD || '12345';
  const hash = await bcrypt.hash(pass, 10);
  await pool.query(
    `INSERT INTO admin_users (username, password_hash, rol) VALUES ($1, $2, 'admin') ON CONFLICT (username) DO NOTHING`,
    [usuario, hash]
  );

  // ---- tienda: los productos de shop/products.json, solo la primera vez ----
  const tienda = leerJson('shop/products.json', { settings: {}, products: [] });
  const { rows } = await pool.query('SELECT COUNT(*)::int c FROM merch_productos');
  if (rows[0].c === 0) {
    let orden = 1;
    for (const p of tienda.products || []) {
      // las rutas de products.json son relativas a /shop/ ("../assets/..."): se guardan absolutas
      const imagen = (p.images && p.images[0] || '').replace(/^\.\.\//, '/');
      await pool.query(
        `INSERT INTO merch_productos (codigo, nombre, precio, imagen, tallas, info, orden)
         VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (codigo) DO NOTHING`,
        [p.code, p.name, p.price || 0, imagen || null, JSON.stringify(Object.entries(p.sizes || {}).map(([talla, stock]) => ({ talla, stock }))), JSON.stringify(p.info || []), orden++]
      );
    }
  }

  // ---- ajustes de la tienda (PayPal, envío) ----
  const s = tienda.settings || {};
  const ajustesTienda = {
    paypalClientId: s.paypalClientId || '',
    currency: s.currency || 'USD',
    shipping: s.shipping ?? 8,
    freeShippingFrom: s.freeShippingFrom ?? 150,
    shipsTo: s.shipsTo || 'United States only',
  };
  await pool.query(`INSERT INTO ajustes (clave, valor) VALUES ('tienda', $1) ON CONFLICT (clave) DO NOTHING`, [JSON.stringify(ajustesTienda)]);

  // ---- canción demo ----
  const demo = leerJson('content/demo.json', { title: 'NEW SONG', src: 'assets/audio/demo.mp3' });
  await pool.query(
    `INSERT INTO ajustes (clave, valor) VALUES ('demo', $1) ON CONFLICT (clave) DO NOTHING`,
    [JSON.stringify({ title: demo.title || 'NEW SONG', src: demo.src ? '/' + demo.src.replace(/^\//, '') : '' })]
  );

  console.log(`[seed] listo — usuario del panel: ${usuario} (si es la primera vez, cambiá la contraseña desde Configuración)`);
}

if (require.main === module) {
  seed().then(() => pool.end()).catch((err) => { console.error('[seed] error:', err); process.exit(1); });
}

module.exports = { seed };
