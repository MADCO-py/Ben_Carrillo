// Contenido editable desde el panel: tienda (productos + PayPal/envío),
// canción demo, y archivos subidos (fotos / audio guardados en PostgreSQL).
const express = require('express');
const crypto = require('crypto');
const multer = require('multer');
const pool = require('../db/pool');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();

const MB = 1024 * 1024;
const TIPOS_IMAGEN = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const TIPOS_AUDIO = new Set(['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/wav', 'audio/x-wav', 'audio/wave', 'audio/ogg', 'audio/webm']);
const subirImagen = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * MB, files: 1 } });
const subirAudio = multer({ storage: multer.memoryStorage(), limits: { fileSize: 30 * MB, files: 1 } });

async function leerAjuste(clave, porDefecto) {
  const { rows } = await pool.query('SELECT valor FROM ajustes WHERE clave = $1', [clave]);
  return rows[0] ? rows[0].valor : porDefecto;
}
async function guardarAjuste(clave, valor) {
  await pool.query(
    `INSERT INTO ajustes (clave, valor) VALUES ($1,$2) ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor`,
    [clave, JSON.stringify(valor)]
  );
}
async function guardarArchivo(file) {
  const id = crypto.randomUUID();
  await pool.query('INSERT INTO archivos (id, nombre, mime, bytes, tamano) VALUES ($1,$2,$3,$4,$5)',
    [id, (file.originalname || '').slice(0, 120), file.mimetype, file.buffer, file.size]);
  return '/api/files/' + id;
}
async function borrarArchivoSiEsNuestro(url) {
  const m = /^\/api\/files\/([0-9a-f-]{36})$/.exec(url || '');
  if (m) await pool.query('DELETE FROM archivos WHERE id = $1', [m[1]]).catch(() => {});
}

// [{talla, stock}] → {S: 5, M: 8} respetando el orden (lo que espera shop.js)
function tallasAObjeto(t) {
  if (Array.isArray(t)) return Object.fromEntries(t.map((x) => [x.talla, x.stock]));
  return t || {};
}

// ================= PÚBLICO =================

// la tienda (mismo formato que shop/products.json, para que shop.js no cambie)
router.get('/content/shop', async (req, res) => {
  try {
    const [settings, { rows }] = await Promise.all([
      leerAjuste('tienda', {}),
      pool.query('SELECT * FROM merch_productos WHERE activo ORDER BY orden, id'),
    ]);
    res.set('Cache-Control', 'no-store');
    res.json({
      settings,
      products: rows.map((p) => ({
        code: p.codigo, name: p.nombre, price: Number(p.precio),
        images: p.imagen ? [p.imagen] : [], sizes: tallasAObjeto(p.tallas), info: p.info || [],
      })),
    });
  } catch (err) {
    console.error('[content] tienda:', err);
    res.status(500).json({ error: 'No se pudo cargar la tienda.' });
  }
});

// la canción demo de la home (mismo formato que content/demo.json)
router.get('/content/demo', async (req, res) => {
  try {
    const demo = await leerAjuste('demo', { title: 'NEW SONG', src: '' });
    res.set('Cache-Control', 'no-store');
    res.json({ title: demo.title || 'NEW SONG', src: demo.src || '' });
  } catch (err) {
    res.status(500).json({ error: 'No se pudo cargar la canción.' });
  }
});

// archivos subidos (con soporte de "Range" para poder adelantar el audio)
router.get('/files/:id', async (req, res) => {
  if (!/^[0-9a-f-]{36}$/.test(req.params.id)) return res.status(404).end();
  try {
    const { rows } = await pool.query('SELECT mime, bytes FROM archivos WHERE id = $1', [req.params.id]);
    if (!rows[0]) return res.status(404).end();
    const { mime, bytes } = rows[0];
    res.set('Content-Type', mime);
    res.set('Accept-Ranges', 'bytes');
    res.set('Cache-Control', 'public, max-age=31536000, immutable'); // cada archivo nuevo tiene un id nuevo
    const rango = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (rango) {
      let inicio = rango[1] === '' ? bytes.length - Number(rango[2]) : Number(rango[1]);
      let fin = rango[1] !== '' && rango[2] !== '' ? Number(rango[2]) : bytes.length - 1;
      inicio = Math.max(0, inicio); fin = Math.min(fin, bytes.length - 1);
      if (inicio > fin) { res.set('Content-Range', `bytes */${bytes.length}`); return res.status(416).end(); }
      res.status(206).set('Content-Range', `bytes ${inicio}-${fin}/${bytes.length}`);
      return res.end(bytes.subarray(inicio, fin + 1));
    }
    res.end(bytes);
  } catch (err) {
    console.error('[content] archivo:', err);
    res.status(500).end();
  }
});

// ================= PANEL (con login) =================
const admin = express.Router();
admin.use(requireAuth);

// ---- productos ----
admin.get('/productos', async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM merch_productos ORDER BY orden, id');
  res.json(rows);
});

function validarProducto(b) {
  const codigo = String(b.codigo || '').trim().toUpperCase().slice(0, 20);
  const nombre = String(b.nombre || '').trim().slice(0, 80);
  if (!codigo || !nombre) return { error: 'Falta el código o el nombre.' };
  const precio = Number(b.precio);
  if (!Number.isFinite(precio) || precio < 0) return { error: 'Precio inválido.' };
  // tallas en orden: [{ talla: 'S', stock: 5 }, ...]
  const vistas = new Set();
  const tallas = (Array.isArray(b.tallas) ? b.tallas : []).map((t) => ({
    talla: String(t && t.talla || '').trim().toUpperCase().slice(0, 12),
    stock: Math.max(0, Math.floor(Number(t && t.stock) || 0)),
  })).filter((t) => t.talla && !vistas.has(t.talla) && vistas.add(t.talla)).slice(0, 12);
  if (!tallas.length) return { error: 'Agregá al menos una talla.' };
  const info = (Array.isArray(b.info) ? b.info : []).map((l) => String(l).trim().slice(0, 120)).filter(Boolean).slice(0, 10);
  return { codigo, nombre, precio, tallas, info, imagen: b.imagen ? String(b.imagen).slice(0, 300) : null, activo: b.activo !== false, orden: Math.floor(Number(b.orden) || 0) };
}

admin.post('/productos', async (req, res) => {
  const p = validarProducto(req.body || {});
  if (p.error) return res.status(400).json(p);
  try {
    const { rows } = await pool.query(
      `INSERT INTO merch_productos (codigo, nombre, precio, imagen, tallas, info, activo, orden)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [p.codigo, p.nombre, p.precio, p.imagen, JSON.stringify(p.tallas), JSON.stringify(p.info), p.activo, p.orden]
    );
    res.json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Ya existe un producto con ese código.' });
    throw err;
  }
});

admin.put('/productos/:id', async (req, res) => {
  const p = validarProducto(req.body || {});
  if (p.error) return res.status(400).json(p);
  const id = Number(req.params.id) || 0;
  try {
    const antes = await pool.query('SELECT imagen FROM merch_productos WHERE id = $1', [id]);
    if (!antes.rows[0]) return res.status(404).json({ error: 'No existe ese producto.' });
    const { rows } = await pool.query(
      `UPDATE merch_productos SET codigo=$1, nombre=$2, precio=$3, imagen=$4, tallas=$5, info=$6, activo=$7, orden=$8
       WHERE id=$9 RETURNING *`,
      [p.codigo, p.nombre, p.precio, p.imagen, JSON.stringify(p.tallas), JSON.stringify(p.info), p.activo, p.orden, id]
    );
    if (antes.rows[0].imagen !== p.imagen) await borrarArchivoSiEsNuestro(antes.rows[0].imagen);
    res.json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Ya existe un producto con ese código.' });
    throw err;
  }
});

admin.delete('/productos/:id', async (req, res) => {
  const { rows } = await pool.query('DELETE FROM merch_productos WHERE id = $1 RETURNING imagen', [Number(req.params.id) || 0]);
  if (rows[0]) await borrarArchivoSiEsNuestro(rows[0].imagen);
  res.json({ ok: true });
});

admin.post('/imagen', subirImagen.single('archivo'), async (req, res) => {
  if (!req.file || !TIPOS_IMAGEN.has(req.file.mimetype)) return res.status(400).json({ error: 'Subí una imagen PNG, JPG, WebP o GIF (máx. 8 MB).' });
  res.json({ url: await guardarArchivo(req.file) });
});

// ---- ajustes de la tienda (PayPal, envío) ----
admin.get('/tienda', async (req, res) => res.json(await leerAjuste('tienda', {})));
admin.put('/tienda', async (req, res) => {
  const b = req.body || {};
  const num = (v, d) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : d);
  const tienda = {
    paypalClientId: String(b.paypalClientId || '').trim().slice(0, 200),
    currency: /^[A-Z]{3}$/.test(String(b.currency || '').toUpperCase()) ? String(b.currency).toUpperCase() : 'USD',
    shipping: num(b.shipping, 0),
    freeShippingFrom: num(b.freeShippingFrom, 0),
    shipsTo: String(b.shipsTo || '').trim().slice(0, 80),
  };
  await guardarAjuste('tienda', tienda);
  res.json(tienda);
});

// ---- canción demo ----
admin.get('/demo', async (req, res) => res.json(await leerAjuste('demo', { title: 'NEW SONG', src: '' })));
admin.put('/demo', async (req, res) => {
  const actual = await leerAjuste('demo', { title: 'NEW SONG', src: '' });
  const titulo = String((req.body && req.body.title) || '').trim().slice(0, 60) || 'NEW SONG';
  const demo = { ...actual, title: titulo };
  await guardarAjuste('demo', demo);
  res.json(demo);
});
admin.post('/demo/audio', subirAudio.single('archivo'), async (req, res) => {
  if (!req.file || !TIPOS_AUDIO.has(req.file.mimetype)) return res.status(400).json({ error: 'Subí un audio MP3, M4A, WAV u OGG (máx. 30 MB).' });
  const actual = await leerAjuste('demo', { title: 'NEW SONG', src: '' });
  const src = await guardarArchivo(req.file);
  await guardarAjuste('demo', { ...actual, src });
  await borrarArchivoSiEsNuestro(actual.src);
  res.json({ ...actual, src });
});
admin.delete('/demo/audio', async (req, res) => {
  const actual = await leerAjuste('demo', { title: 'NEW SONG', src: '' });
  await borrarArchivoSiEsNuestro(actual.src);
  await guardarAjuste('demo', { ...actual, src: '' });
  res.json({ ...actual, src: '' });
});

router.use('/admin/content', admin);

// errores de multer (archivo muy grande) → mensaje claro
router.use((err, req, res, next) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'El archivo es muy grande.' });
  console.error('[content]', err);
  res.status(500).json({ error: 'Algo falló en el servidor.' });
});

module.exports = router;
