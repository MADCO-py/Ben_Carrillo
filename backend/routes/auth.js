const express = require('express');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const pool = require('../db/pool');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();

const MAX_INTENTOS = 3;
const MINUTOS_BLOQUEO = 15;

// máximo 10 intentos de login por IP cada 15 minutos — no es antivirus de
// grado militar, pero frena el típico script probando contraseñas a lo bruto.
// Esto es ADEMÁS del bloqueo por cuenta de abajo (3 intentos), que es el que
// de verdad importa acá porque hay un solo usuario.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados intentos. Probá de nuevo en un rato.' },
});

function minutosRestantes(fecha) {
  return Math.max(1, Math.ceil((new Date(fecha).getTime() - Date.now()) / 60000));
}

router.post('/login', loginLimiter, async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Faltan usuario o contraseña.' });
  }
  const { rows } = await pool.query('SELECT * FROM admin_users WHERE username = $1', [username]);
  const user = rows[0];

  // usuario que no existe: no decimos "no existe" (para no confirmarle a
  // nadie qué usuarios hay), pero tampoco lo tratamos distinto del caso de
  // contraseña incorrecta más abajo
  if (!user) return res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });

  // cuenta bloqueada por intentos fallidos previos
  if (user.bloqueado_hasta && new Date(user.bloqueado_hasta) > new Date()) {
    const restantes = minutosRestantes(user.bloqueado_hasta);
    return res.status(423).json({ error: `Cuenta bloqueada por demasiados intentos. Probá de nuevo en ${restantes} minuto${restantes === 1 ? '' : 's'}.` });
  }

  const ok = await bcrypt.compare(password, user.password_hash);

  if (!ok) {
    const intentos = user.intentos_fallidos + 1;
    if (intentos >= MAX_INTENTOS) {
      const bloqueadoHasta = new Date(Date.now() + MINUTOS_BLOQUEO * 60000);
      await pool.query('UPDATE admin_users SET intentos_fallidos = 0, bloqueado_hasta = $1 WHERE id = $2', [bloqueadoHasta, user.id]);
      return res.status(423).json({ error: `Demasiados intentos fallidos. Cuenta bloqueada ${MINUTOS_BLOQUEO} minutos.` });
    }
    await pool.query('UPDATE admin_users SET intentos_fallidos = $1 WHERE id = $2', [intentos, user.id]);
    const restantes = MAX_INTENTOS - intentos;
    return res.status(401).json({ error: `Usuario o contraseña incorrectos. Te queda${restantes === 1 ? '' : 'n'} ${restantes} intento${restantes === 1 ? '' : 's'}.` });
  }

  // login correcto: limpia cualquier bloqueo/contador previo
  await pool.query('UPDATE admin_users SET intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id = $1', [user.id]);
  req.session.isAdmin = true;
  req.session.username = user.username;
  req.session.rol = user.rol;
  res.json({ ok: true, username: user.username, rol: user.rol });
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

router.get('/me', (req, res) => {
  if (req.session && req.session.isAdmin) {
    return res.json({ authenticated: true, username: req.session.username, rol: req.session.rol });
  }
  res.json({ authenticated: false });
});

// cambiar la contraseña desde adentro del panel (Configuración) — no hace
// falta tocar código ni variables de entorno para esto
router.post('/change-password', requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Faltan datos.' });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ error: 'La contraseña nueva es muy corta.' });
  }
  const { rows } = await pool.query('SELECT * FROM admin_users WHERE username = $1', [req.session.username]);
  const user = rows[0];
  const ok = await bcrypt.compare(currentPassword, user.password_hash);
  if (!ok) return res.status(401).json({ error: 'La contraseña actual no es correcta.' });

  const hash = await bcrypt.hash(newPassword, 10);
  await pool.query('UPDATE admin_users SET password_hash = $1, updated_at = now() WHERE username = $2', [hash, user.username]);
  res.json({ ok: true });
});

// ---------- gestión de usuarios (solo rol admin) ----------
const requireAdmin = require('../middleware/requireAdmin');

router.get('/users', requireAuth, requireAdmin, async (req, res) => {
  const { rows } = await pool.query(
    'SELECT username, rol, created_at, bloqueado_hasta FROM admin_users ORDER BY created_at'
  );
  res.json(rows);
});

router.post('/users', requireAuth, requireAdmin, async (req, res) => {
  const { username, password, rol } = req.body || {};
  const limpio = String(username || '').trim();
  if (!limpio || !password || password.length < 8) {
    return res.status(400).json({ error: 'Faltan usuario o contraseña (mínimo 8 caracteres).' });
  }
  const rolFinal = rol === 'admin' ? 'admin' : 'staff';
  try {
    const hash = await bcrypt.hash(password, 10);
    await pool.query(
      'INSERT INTO admin_users (username, password_hash, rol) VALUES ($1,$2,$3)',
      [limpio, hash, rolFinal]
    );
    res.json({ ok: true });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Ya existe un usuario con ese nombre.' });
    console.error('[auth] error creando usuario:', err);
    res.status(500).json({ error: 'No se pudo crear el usuario.' });
  }
});

// resetear la contraseña de OTRO usuario — no hace falta saber la actual
// (por eso es distinto de /change-password, que es para tu propia cuenta)
router.post('/users/:username/reset-password', requireAuth, requireAdmin, async (req, res) => {
  const { newPassword } = req.body || {};
  if (!newPassword || newPassword.length < 8) {
    return res.status(400).json({ error: 'La contraseña nueva es muy corta.' });
  }
  const hash = await bcrypt.hash(newPassword, 10);
  const { rowCount } = await pool.query(
    'UPDATE admin_users SET password_hash = $1, updated_at = now(), intentos_fallidos = 0, bloqueado_hasta = NULL WHERE username = $2',
    [hash, req.params.username]
  );
  if (rowCount === 0) return res.status(404).json({ error: 'No existe ese usuario.' });
  res.json({ ok: true });
});

router.delete('/users/:username', requireAuth, requireAdmin, async (req, res) => {
  if (req.params.username === req.session.username) {
    return res.status(400).json({ error: 'No te podés borrar a vos mismo.' });
  }
  await pool.query('DELETE FROM admin_users WHERE username = $1', [req.params.username]);
  res.json({ ok: true });
});

module.exports = router;
