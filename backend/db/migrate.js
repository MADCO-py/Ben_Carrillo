// Corre schema.sql contra la base configurada en DATABASE_URL.
// Se ejecuta solo al arrancar el contenedor (ver server.js) — es segura de
// correr más de una vez porque todo el schema usa IF NOT EXISTS.
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

async function migrate(pool) {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(sql);
  console.log('[db] esquema aplicado correctamente');
}

if (require.main === module) {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  migrate(pool)
    .then(() => pool.end())
    .catch((err) => {
      console.error('[db] error aplicando el esquema:', err);
      process.exit(1);
    });
}

module.exports = { migrate };
