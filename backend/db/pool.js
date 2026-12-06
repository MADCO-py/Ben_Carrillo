const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // el default de la librería es 10 conexiones a la vez — le damos más
  // margen para que un pico de tráfico real (varios cientos de personas
  // a la vez) no tenga que hacer fila para hablar con la base de datos
  max: 20,
});

pool.on('error', (err) => {
  console.error('[db] error inesperado en el pool de conexiones:', err);
});

module.exports = pool;
