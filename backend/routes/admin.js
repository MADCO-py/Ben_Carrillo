// Datos del dashboard del panel (todo con login).
const express = require('express');
const pool = require('../db/pool');
const requireAuth = require('../middleware/requireAuth');
const { generarWorkbook } = require('../lib/excel');

const router = express.Router();
router.use(requireAuth);

const TZ = 'America/Guatemala';

// filtro opcional por origen / dispositivo (alias e = eventos, v = visitantes)
function filtroSegmento(req, params) {
  const c = [];
  if (req.query.referrer) { params.push(req.query.referrer); c.push(`v.referrer = $${params.length}`); }
  if (req.query.dispositivo) { params.push(req.query.dispositivo); c.push(`v.dispositivo = $${params.length}`); }
  return c.length ? ' AND ' + c.join(' AND ') : '';
}
const dias = (req) => Math.min(parseInt(req.query.dias, 10) || 30, 180);

// cuenta visitantes distintos con cierto tipo/detalle de evento
async function contarVisitantes(req, where, extra = []) {
  const params = [...extra];
  const f = filtroSegmento(req, params);
  const { rows } = await pool.query(
    `SELECT COUNT(DISTINCT e.visitante_id)::int c FROM eventos e JOIN visitantes v ON v.id = e.visitante_id WHERE ${where}${f}`, params);
  return rows[0].c;
}
async function agrupar(req, where, campo = 'e.detalle', extra = [], limite = 50) {
  const params = [...extra];
  const f = filtroSegmento(req, params);
  const { rows } = await pool.query(
    `SELECT ${campo} AS clave, COUNT(*)::int AS cantidad, COUNT(DISTINCT e.visitante_id)::int AS personas
     FROM eventos e JOIN visitantes v ON v.id = e.visitante_id WHERE ${where}${f}
     GROUP BY 1 ORDER BY cantidad DESC LIMIT ${limite}`, params);
  return rows;
}

// -------- tarjetas --------
router.get('/overview', async (req, res) => {
  const pH = [], pS = [], pM = [];
  const [hoy, semana, mes, activos, pico] = await Promise.all([
    pool.query(`SELECT COUNT(DISTINCT e.visitante_id)::int c FROM eventos e JOIN visitantes v ON v.id=e.visitante_id WHERE e.tipo='pageview' AND e.creado_en >= (date_trunc('day', now() AT TIME ZONE '${TZ}') AT TIME ZONE '${TZ}')${filtroSegmento(req, pH)}`, pH),
    pool.query(`SELECT COUNT(DISTINCT e.visitante_id)::int c FROM eventos e JOIN visitantes v ON v.id=e.visitante_id WHERE e.tipo='pageview' AND e.creado_en >= now() - interval '7 days'${filtroSegmento(req, pS)}`, pS),
    pool.query(`SELECT COUNT(DISTINCT e.visitante_id)::int c FROM eventos e JOIN visitantes v ON v.id=e.visitante_id WHERE e.tipo='pageview' AND e.creado_en >= now() - interval '30 days'${filtroSegmento(req, pM)}`, pM),
    pool.query(`SELECT COUNT(*)::int c FROM visitantes WHERE ultima_visita >= now() - interval '60 seconds'`),
    pool.query(`SELECT valor FROM metricas WHERE clave='pico_historico'`),
  ]);
  const activosAhora = activos.rows[0].c;
  const picoActual = pico.rows[0] ? Number(pico.rows[0].valor) : 0;
  if (!req.query.referrer && !req.query.dispositivo && activosAhora > picoActual) {
    await pool.query(`INSERT INTO metricas (clave, valor) VALUES ('pico_historico', $1)
      ON CONFLICT (clave) DO UPDATE SET valor = $1, actualizado_en = now()`, [activosAhora]);
  }
  const suscriptores = await pool.query('SELECT COUNT(*)::int c FROM suscriptores');
  res.json({
    visitasHoy: hoy.rows[0].c, visitasSemana: semana.rows[0].c, visitasMes: mes.rows[0].c,
    activosAhora, picoHistorico: Math.max(activosAhora, picoActual), suscriptores: suscriptores.rows[0].c,
  });
});

// -------- visitas por día --------
router.get('/visitas-por-dia', async (req, res) => {
  const params = [dias(req)];
  const f = filtroSegmento(req, params);
  const { rows } = await pool.query(
    `SELECT to_char(date_trunc('day', e.creado_en AT TIME ZONE '${TZ}'), 'YYYY-MM-DD') AS dia, COUNT(DISTINCT e.visitante_id)::int AS visitas
     FROM eventos e JOIN visitantes v ON v.id=e.visitante_id
     WHERE e.tipo='pageview' AND e.creado_en >= now() - interval '1 day' * $1${f}
     GROUP BY 1 ORDER BY 1`, params);
  res.json(rows);
});

// -------- nuevos vs recurrentes --------
router.get('/nuevos-vs-recurrentes', async (req, res) => {
  const params = [dias(req)];
  const f = filtroSegmento(req, params);
  const { rows } = await pool.query(
    `SELECT to_char(date_trunc('day', e.creado_en AT TIME ZONE '${TZ}'), 'YYYY-MM-DD') AS dia,
            COUNT(DISTINCT e.visitante_id) FILTER (WHERE date_trunc('day', v.primera_visita AT TIME ZONE '${TZ}') = date_trunc('day', e.creado_en AT TIME ZONE '${TZ}'))::int AS nuevos,
            COUNT(DISTINCT e.visitante_id) FILTER (WHERE date_trunc('day', v.primera_visita AT TIME ZONE '${TZ}') < date_trunc('day', e.creado_en AT TIME ZONE '${TZ}'))::int AS recurrentes
     FROM eventos e JOIN visitantes v ON v.id=e.visitante_id
     WHERE e.tipo='pageview' AND e.creado_en >= now() - interval '1 day' * $1${f}
     GROUP BY 1 ORDER BY 1`, params);
  res.json(rows);
});

// -------- mapa de calor día × hora --------
router.get('/heatmap-horas', async (req, res) => {
  const params = [];
  const f = filtroSegmento(req, params);
  const { rows } = await pool.query(
    `SELECT EXTRACT(DOW FROM e.creado_en AT TIME ZONE '${TZ}')::int AS dow, EXTRACT(HOUR FROM e.creado_en AT TIME ZONE '${TZ}')::int AS hora, COUNT(*)::int AS cantidad
     FROM eventos e JOIN visitantes v ON v.id=e.visitante_id
     WHERE e.tipo='pageview' AND e.creado_en >= now() - interval '90 days'${f}
     GROUP BY 1, 2`, params);
  res.json(rows);
});

// -------- tiempo promedio por sección (home, ventanas, Mikipedia, tienda) --------
router.get('/tiempo-por-seccion', async (req, res) => {
  const params = [];
  const f = filtroSegmento(req, params);
  const { rows } = await pool.query(
    `SELECT e.detalle AS seccion, ROUND(AVG(e.valor))::int AS segundos_promedio, COUNT(*)::int AS muestras
     FROM eventos e JOIN visitantes v ON v.id=e.visitante_id
     WHERE e.tipo='seccion_tiempo' AND e.valor IS NOT NULL${f}
     GROUP BY 1 ORDER BY 2 DESC LIMIT 25`, params);
  res.json(rows);
});

// -------- elementos más clickeados --------
router.get('/clicks-top', async (req, res) => {
  res.json((await agrupar(req, `e.tipo='click'`, 'e.detalle', [], 20)).map((r) => ({ detalle: r.clave, cantidad: r.cantidad })));
});

// -------- embudo de la tienda: vio → agregó → empezó a pagar → compró --------
router.get('/embudo-tienda', async (req, res) => {
  const [vio, agrego, checkout, compro] = await Promise.all([
    contarVisitantes(req, `e.tipo='seccion_vista' AND e.detalle='tienda'`),
    contarVisitantes(req, `e.tipo='tienda_agregar'`),
    contarVisitantes(req, `e.tipo='checkout_inicio'`),
    contarVisitantes(req, `e.tipo='compra'`),
  ]);
  const params = [];
  const f = filtroSegmento(req, params);
  const total = await pool.query(`SELECT COALESCE(SUM(e.valor),0)::numeric t, COUNT(*)::int n FROM eventos e JOIN visitantes v ON v.id=e.visitante_id WHERE e.tipo='compra'${f}`, params);
  res.json({ vio, agrego, checkout, compro, ventas: Number(total.rows[0].t), pedidos: total.rows[0].n });
});

// -------- productos más agregados a la bolsa --------
router.get('/productos-top', async (req, res) => {
  res.json((await agrupar(req, `e.tipo='tienda_agregar'`)).map((r) => ({ producto: r.clave, cantidad: r.cantidad })));
});

// -------- el bus de TOUR: cuántos llegaron a cada clic --------
router.get('/embudo-tour', async (req, res) => {
  const params = [];
  const f = filtroSegmento(req, params);
  const { rows } = await pool.query(
    `SELECT e.detalle AS paso, COUNT(DISTINCT e.visitante_id)::int AS cantidad
     FROM eventos e JOIN visitantes v ON v.id=e.visitante_id WHERE e.tipo='tour_paso'${f} GROUP BY 1 ORDER BY 1`, params);
  res.json(rows);
});

// -------- idiomas elegidos --------
router.get('/idiomas', async (req, res) => {
  res.json((await agrupar(req, `e.tipo='idioma'`)).map((r) => ({ idioma: r.clave, cantidad: r.personas })));
});

// -------- explosión del sitio (Discord a la esquina) --------
router.get('/explosiones', async (req, res) => {
  const pT = [];
  const fT = filtroSegmento(req, pT).replace(/^ AND /, ' WHERE ');
  const [personas, veces, restauradas, total] = await Promise.all([
    contarVisitantes(req, `e.tipo='explosion'`),
    agrupar(req, `e.tipo='explosion'`, `'todas'`).then((r) => (r[0] ? r[0].cantidad : 0)),
    agrupar(req, `e.tipo='explosion_restaurada'`).then((r) => r.map((x) => ({ como: x.clave, cantidad: x.cantidad }))),
    pool.query(`SELECT COUNT(*)::int c FROM visitantes v${fT}`, pT).then((r) => r.rows[0].c),
  ]);
  res.json({ personas, veces, restauradas, totalVisitantes: total });
});

// -------- canción demo: reproducciones y cuánto escuchan --------
router.get('/demo', async (req, res) => {
  const pP = [];
  const fP = filtroSegmento(req, pP);
  const [plays, personas, progreso] = await Promise.all([
    pool.query(`SELECT COUNT(*)::int c FROM eventos e JOIN visitantes v ON v.id=e.visitante_id WHERE e.tipo='demo_play'${fP}`, pP).then((r) => r.rows[0].c),
    contarVisitantes(req, `e.tipo='demo_play'`),
    (async () => {
      const p = [];
      const f = filtroSegmento(req, p);
      const { rows } = await pool.query(`SELECT ROUND(AVG(e.valor))::int prom, COUNT(*) FILTER (WHERE e.valor >= 95)::int completas FROM eventos e JOIN visitantes v ON v.id=e.visitante_id WHERE e.tipo='demo_progreso'${f}`, p);
      return rows[0];
    })(),
  ]);
  res.json({ plays, personas, promedioEscuchado: progreso.prom || 0, completas: progreso.completas || 0 });
});

// -------- plataforma de música más clickeada --------
router.get('/plataformas-musica', async (req, res) => {
  res.json((await agrupar(req, `e.tipo='click' AND e.detalle LIKE 'musica-%'`)).map((r) => ({ plataforma: r.clave, cantidad: r.cantidad })));
});

// -------- suscripciones y ventas por día --------
router.get('/serie', async (req, res) => {
  const tipo = req.query.tipo === 'compra' ? 'compra' : 'suscripcion';
  const params = [dias(req), tipo];
  const f = filtroSegmento(req, params);
  const { rows } = await pool.query(
    `SELECT to_char(date_trunc('day', e.creado_en AT TIME ZONE '${TZ}'), 'YYYY-MM-DD') AS dia, COUNT(*)::int AS cantidad, COALESCE(SUM(e.valor),0)::float AS valor
     FROM eventos e JOIN visitantes v ON v.id=e.visitante_id
     WHERE e.tipo=$2 AND e.creado_en >= now() - interval '1 day' * $1${f}
     GROUP BY 1 ORDER BY 1`, params);
  res.json(rows);
});

// -------- dispositivo / navegador / origen / ubicaciones --------
router.get('/dispositivos', async (req, res) => {
  const { rows } = await pool.query(`SELECT dispositivo, COUNT(*)::int AS cantidad FROM visitantes GROUP BY 1 ORDER BY 2 DESC`);
  res.json(rows);
});
router.get('/navegadores', async (req, res) => {
  const { rows } = await pool.query(`SELECT navegador, COUNT(*)::int AS cantidad FROM visitantes GROUP BY 1 ORDER BY 2 DESC`);
  res.json(rows);
});
router.get('/referrers', async (req, res) => {
  const { rows } = await pool.query(`SELECT referrer, COUNT(*)::int AS cantidad FROM visitantes GROUP BY 1 ORDER BY 2 DESC LIMIT 15`);
  res.json(rows);
});
router.get('/ubicaciones', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT NULLIF(geo_country,'') AS pais, NULLIF(geo_region,'') AS region, NULLIF(geo_city,'') AS municipio, COUNT(*)::int AS cantidad
     FROM visitantes GROUP BY 1, 2, 3 ORDER BY cantidad DESC, pais NULLS LAST, region NULLS LAST, municipio NULLS LAST`);
  res.json(rows);
});
router.get('/origenes', async (req, res) => {
  const params = [dias(req)];
  const f = filtroSegmento(req, params);
  const { rows } = await pool.query(
    `SELECT COALESCE(NULLIF(e.detalle,''),'sin dato') AS origen, COUNT(*)::int AS visitas, COUNT(DISTINCT e.visitante_id)::int AS personas
     FROM eventos e JOIN visitantes v ON v.id=e.visitante_id
     WHERE e.tipo='pageview' AND e.creado_en >= now() - interval '1 day' * $1${f}
     GROUP BY 1 ORDER BY 2 DESC LIMIT 20`, params);
  res.json(rows);
});

// -------- exportar a Excel --------
router.get('/export/suscriptores.xlsx', async (req, res) => {
  // ?pais=GT → solo ese país (el de ubicación/IP o, si no hay, el del teléfono); ?pais=- → sin país
  const pais = String(req.query.pais || '');
  const filtro = pais === '-' ? `WHERE COALESCE(geo_country, pais_tel) IS NULL`
    : /^[A-Z]{2}$/.test(pais) ? `WHERE COALESCE(geo_country, pais_tel) = $1` : '';
  const { rows } = await pool.query(
    `SELECT email, telefono, pais_tel, ubicacion, geo_country, idioma, origen, creado_en FROM suscriptores ${filtro} ORDER BY creado_en DESC`,
    filtro.includes('$1') ? [pais] : []);
  const buffer = await generarWorkbook([{
    nombre: 'Mailing list',
    columnas: [
      { header: 'Correo', key: 'email', width: 32 },
      { header: 'Teléfono', key: 'telefono', width: 18 },
      { header: 'País del teléfono', key: 'pais_tel', width: 10 },
      { header: 'Ubicación (escrita)', key: 'ubicacion', width: 26 },
      { header: 'País (por IP)', key: 'geo_country', width: 10 },
      { header: 'Idioma', key: 'idioma', width: 10 },
      { header: 'Origen', key: 'origen', width: 14 },
      { header: 'Fecha', key: 'creado_en', width: 22 },
    ],
    filas: rows,
  }]);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  const sufijo = /^[A-Z]{2}$/.test(pais) ? '-' + pais : pais === '-' ? '-sin-pais' : '';
  res.setHeader('Content-Disposition', `attachment; filename="mailing-list-ben-carrillo${sufijo}.xlsx"`);
  res.send(buffer);
});

router.get('/export/resumen.xlsx', async (req, res) => {
  const q = (sql) => pool.query(sql).then((r) => r.rows);
  const [visitas, secciones, clicks, idiomas, paises, origenes] = await Promise.all([
    q(`SELECT to_char(date_trunc('day', creado_en AT TIME ZONE '${TZ}'), 'YYYY-MM-DD') AS dia, COUNT(DISTINCT visitante_id)::int AS visitas FROM eventos WHERE tipo='pageview' GROUP BY 1 ORDER BY 1`),
    q(`SELECT detalle AS seccion, ROUND(AVG(valor))::int AS segundos_promedio FROM eventos WHERE tipo='seccion_tiempo' GROUP BY 1 ORDER BY 2 DESC`),
    q(`SELECT detalle, COUNT(*)::int AS cantidad FROM eventos WHERE tipo='click' GROUP BY 1 ORDER BY 2 DESC LIMIT 40`),
    q(`SELECT detalle AS idioma, COUNT(DISTINCT visitante_id)::int AS personas FROM eventos WHERE tipo='idioma' GROUP BY 1 ORDER BY 2 DESC`),
    q(`SELECT COALESCE(geo_country,'Desconocido') AS pais, COUNT(*)::int AS cantidad FROM visitantes GROUP BY 1 ORDER BY 2 DESC`),
    q(`SELECT COALESCE(NULLIF(detalle,''),'sin dato') AS origen, COUNT(*)::int AS visitas FROM eventos WHERE tipo='pageview' GROUP BY 1 ORDER BY 2 DESC`),
  ]);
  const buffer = await generarWorkbook([
    { nombre: 'Visitas por día', columnas: [{ header: 'Día', key: 'dia', width: 14 }, { header: 'Visitas', key: 'visitas', width: 12 }], filas: visitas },
    { nombre: 'Tiempo por sección', columnas: [{ header: 'Sección', key: 'seccion', width: 22 }, { header: 'Seg. promedio', key: 'segundos_promedio', width: 16 }], filas: secciones },
    { nombre: 'Clicks', columnas: [{ header: 'Elemento', key: 'detalle', width: 28 }, { header: 'Cantidad', key: 'cantidad', width: 12 }], filas: clicks },
    { nombre: 'Idiomas', columnas: [{ header: 'Idioma', key: 'idioma', width: 16 }, { header: 'Personas', key: 'personas', width: 12 }], filas: idiomas },
    { nombre: 'Países', columnas: [{ header: 'País', key: 'pais', width: 16 }, { header: 'Visitantes', key: 'cantidad', width: 12 }], filas: paises },
    { nombre: 'Origen', columnas: [{ header: 'Origen', key: 'origen', width: 22 }, { header: 'Visitas', key: 'visitas', width: 12 }], filas: origenes },
  ]);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="resumen-ben-carrillo.xlsx"');
  res.send(buffer);
});

module.exports = router;
