// Mailing list: el formulario de la home guarda aquí cada suscripción.
const express = require('express');
const rateLimit = require('express-rate-limit');
const pool = require('../db/pool');
const multer = require('multer');
const requireAuth = require('../middleware/requireAuth');
const { contactosDesdeCSV } = require('../lib/importar');

const subirCSV = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1 } });

const router = express.Router();

// 5 por IP cada hora: suficiente para una persona, frena a los bots
const subscribeLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 5, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Demasiados intentos. Probá más tarde.' } });

const recortar = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '') || null;

router.post('/', subscribeLimiter, async (req, res) => {
  const { email, location, phone, phoneCountry, lang, origin, website, visitanteId } = req.body || {};
  // honeypot: un campo escondido que solo llenan los bots → "ok" sin guardar nada
  if (website) return res.json({ ok: true });

  const limpio = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(limpio) || limpio.length > 200) {
    return res.status(400).json({ error: 'Correo inválido.' });
  }
  // los tres campos son obligatorios
  const lugar = recortar(location, 120);
  if (!lugar || lugar.length < 2) return res.status(400).json({ error: 'Falta la ubicación.' });
  const tel = recortar(phone, 24);
  if (!tel || !/^\+[1-9]\d{6,14}$/.test(tel)) return res.status(400).json({ error: 'Teléfono inválido.' });

  try {
    await pool.query(
      `INSERT INTO suscriptores (email, ubicacion, telefono, pais_tel, idioma, origen, geo_country)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       ON CONFLICT (email) DO UPDATE SET
         ubicacion = COALESCE(EXCLUDED.ubicacion, suscriptores.ubicacion),
         telefono  = COALESCE(EXCLUDED.telefono, suscriptores.telefono),
         pais_tel  = COALESCE(EXCLUDED.pais_tel, suscriptores.pais_tel)`,
      [limpio, lugar, tel, recortar(phoneCountry, 2), recortar(lang, 12), recortar(origin, 40), (req.geo && req.geo.country) || null]
    );
    // también queda como evento, para la gráfica de suscripciones por día del dashboard
    if (typeof visitanteId === 'string' && visitanteId.length <= 64) {
      await pool.query(
        `INSERT INTO eventos (visitante_id, tipo, detalle)
         SELECT $1, 'suscripcion', $2 WHERE EXISTS (SELECT 1 FROM visitantes WHERE id = $1)`,
        [visitanteId, recortar(origin, 40) || '']
      ).catch(() => {});
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('[subscribers] error guardando:', err);
    res.status(500).json({ error: 'No se pudo guardar.' });
  }
});

// panel: lista completa
router.get('/admin/list', requireAuth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT id, email, ubicacion, telefono, pais_tel, idioma, origen, geo_country, creado_en
     FROM suscriptores ORDER BY creado_en DESC`
  );
  res.json(rows);
});

router.delete('/admin/:id', requireAuth, async (req, res) => {
  await pool.query('DELETE FROM suscriptores WHERE id = $1', [Number(req.params.id) || 0]);
  res.json({ ok: true });
});

// panel: importar una lista de otra plataforma (CSV).
// Si el correo ya existe, no se pisa nada: solo se completan los datos que falten.
router.post('/admin/import', requireAuth, subirCSV.single('archivo'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Subí un archivo .csv.' });
  const r = contactosDesdeCSV(req.file.buffer.toString('utf8'));
  if (r.error) return res.status(400).json({ error: r.error });

  const cliente = await pool.connect();
  let nuevos = 0;
  try {
    await cliente.query('BEGIN');
    for (const c of r.contactos) {
      const { rows } = await cliente.query(
        `INSERT INTO suscriptores (email, ubicacion, telefono, pais_tel, origen, geo_country, creado_en)
         VALUES ($1,$2,$3,$4,$5,$6,COALESCE($7, now()))
         ON CONFLICT (email) DO UPDATE SET
           ubicacion   = COALESCE(suscriptores.ubicacion, EXCLUDED.ubicacion),
           pais_tel    = CASE WHEN suscriptores.telefono IS NULL THEN EXCLUDED.pais_tel ELSE suscriptores.pais_tel END,
           telefono    = COALESCE(suscriptores.telefono, EXCLUDED.telefono),
           geo_country = COALESCE(suscriptores.geo_country, EXCLUDED.geo_country),
           creado_en   = LEAST(suscriptores.creado_en, EXCLUDED.creado_en)
         RETURNING (xmax = 0) AS nuevo`,
        [c.email, c.ubicacion, c.telefono, c.pais_tel, c.origen, c.geo_country, c.creado_en]
      );
      if (rows[0] && rows[0].nuevo) nuevos++;
    }
    await cliente.query('COMMIT');
  } catch (err) {
    await cliente.query('ROLLBACK').catch(() => {});
    console.error('[subscribers] importar:', err);
    return res.status(500).json({ error: 'No se pudo importar. No se guardó nada.' });
  } finally {
    cliente.release();
  }
  res.json({ ...r.resumen, nuevos, yaEstaban: r.contactos.length - nuevos });
});

// errores de multer (archivo muy grande)
router.use((err, req, res, next) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'El archivo es muy grande (máx. 10 MB).' });
  next(err);
});

module.exports = router;
