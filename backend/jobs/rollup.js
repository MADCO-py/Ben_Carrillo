// Corre una vez al día (ver server.js, con node-cron). Lo que pasa acá:
//
// 1. Todo evento "crudo" de más de 90 días se resume en
//    eventos_agregados_dia (cuántos, suma y promedio de "valor" por
//    día+tipo+detalle) — así el panel puede seguir mostrando tendencias
//    viejas sin tener que releer millones de filas sueltas.
// 2. Una vez resumido, el detalle crudo de esos eventos viejos se borra.
//
// Es seguro correrlo todos los días: solo toca eventos que ya pasaron los
// 90 días y que no se hayan resumido antes (por eso el ON CONFLICT).
const pool = require('../db/pool');

async function rollup() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: resumen } = await client.query(`
      SELECT date_trunc('day', creado_en)::date AS dia, tipo, COALESCE(detalle,'') AS detalle,
             COUNT(*) AS cantidad, COALESCE(SUM(valor),0) AS valor_suma, COALESCE(AVG(valor),0) AS valor_prom
      FROM eventos
      WHERE creado_en < now() - interval '90 days'
      GROUP BY dia, tipo, detalle
    `);

    for (const fila of resumen) {
      await client.query(
        `INSERT INTO eventos_agregados_dia (dia, tipo, detalle, cantidad, valor_suma, valor_prom)
         VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT (dia, tipo, detalle) DO UPDATE SET
           cantidad = eventos_agregados_dia.cantidad + EXCLUDED.cantidad,
           valor_suma = eventos_agregados_dia.valor_suma + EXCLUDED.valor_suma,
           valor_prom = (eventos_agregados_dia.valor_suma + EXCLUDED.valor_suma) / (eventos_agregados_dia.cantidad + EXCLUDED.cantidad)`,
        [fila.dia, fila.tipo, fila.detalle, fila.cantidad, fila.valor_suma, fila.valor_prom]
      );
    }

    const { rowCount } = await client.query(`DELETE FROM eventos WHERE creado_en < now() - interval '90 days'`);

    await client.query('COMMIT');
    console.log(`[rollup] ${resumen.length} grupos agregados, ${rowCount} eventos crudos purgados.`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[rollup] error:', err);
  } finally {
    client.release();
  }
}

if (require.main === module) {
  require('dotenv').config();
  rollup().then(() => pool.end());
}

module.exports = { rollup };
