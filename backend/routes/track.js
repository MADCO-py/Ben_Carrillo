// Ruta PÚBLICA que llama el sitio (js/analytics.js) en cada visita, clic, etc.
// No se guarda la IP ni datos personales: solo el id anónimo del navegador.
const express = require('express');
const rateLimit = require('express-rate-limit');
const pool = require('../db/pool');

const router = express.Router();

const TIPOS_VALIDOS = new Set([
  'pageview', 'seccion_vista', 'seccion_tiempo', 'click',
  'idioma', 'tour_paso', 'explosion', 'explosion_restaurada',
  'demo_play', 'demo_progreso',
  'tienda_agregar', 'checkout_inicio', 'compra',
]);

const trackLimiter = rateLimit({ windowMs: 60 * 1000, max: 120, standardHeaders: true, legacyHeaders: false });

function detectarDispositivo(ua) {
  ua = (ua || '').toLowerCase();
  if (/ipad|tablet/.test(ua)) return 'tablet';
  if (/mobile|iphone|android/.test(ua)) return 'mobile';
  return 'desktop';
}

function detectarNavegador(ua) {
  ua = ua || '';
  if (/edg\//i.test(ua)) return 'Edge';
  if (/chrome\//i.test(ua)) return 'Chrome';
  if (/firefox\//i.test(ua)) return 'Firefox';
  if (/safari\//i.test(ua)) return 'Safari';
  return 'Otro';
}

function referrerADominio(referrer) {
  if (!referrer) return 'directo';
  try { return new URL(referrer).hostname.replace(/^www\./, '') || 'directo'; }
  catch (e) { return 'directo'; }
}

async function upsertVisitante(req, visitanteId) {
  const ua = req.headers['user-agent'];
  const geo = req.geo || {};
  const utmSource = typeof req.body.utmSource === 'string' ? req.body.utmSource.slice(0, 40) : null;
  const utmCampaign = typeof req.body.utmCampaign === 'string' ? req.body.utmCampaign.slice(0, 40) : null;
  await pool.query(
    `INSERT INTO visitantes (id, geo_country, geo_region, geo_city, dispositivo, navegador, referrer, utm_source, utm_campaign)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
     ON CONFLICT (id) DO UPDATE SET ultima_visita = now()`,
    [visitanteId, geo.country, geo.region, geo.city, detectarDispositivo(ua), detectarNavegador(ua),
     referrerADominio(req.body.referrer), utmSource, utmCampaign]
  );
}

// uno o varios eventos por POST (el sitio los junta y manda cada pocos segundos)
router.post('/', trackLimiter, async (req, res) => {
  const { visitanteId, eventos } = req.body || {};
  if (!visitanteId || typeof visitanteId !== 'string' || visitanteId.length > 64) {
    return res.status(400).json({ error: 'visitanteId inválido.' });
  }
  // un arreglo vacío es válido: es el "latido" que solo mantiene a la persona como activa
  if (!Array.isArray(eventos) || eventos.length > 50) {
    return res.status(400).json({ error: 'eventos inválido.' });
  }
  try {
    await upsertVisitante(req, visitanteId);
    const values = [];
    const placeholders = [];
    eventos.forEach((ev) => {
      if (!ev || !TIPOS_VALIDOS.has(ev.tipo)) return;
      const b = values.length;
      placeholders.push(`($${b + 1},$${b + 2},$${b + 3},$${b + 4})`);
      values.push(visitanteId, ev.tipo, String(ev.detalle ?? '').slice(0, 200), Number.isFinite(ev.valor) ? ev.valor : null);
    });
    if (placeholders.length) {
      await pool.query(`INSERT INTO eventos (visitante_id, tipo, detalle, valor) VALUES ${placeholders.join(',')}`, values);
    }
    res.status(204).end();
  } catch (err) {
    console.error('[track] error guardando eventos:', err);
    res.status(500).json({ error: 'No se pudo registrar.' });
  }
});

module.exports = router;
