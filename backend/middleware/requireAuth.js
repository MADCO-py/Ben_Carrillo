// Protege las rutas /api/admin/*: si no hay sesión activa, corta con 401.
// El login vive en routes/auth.js y usa express-session (guardado en
// PostgreSQL vía connect-pg-simple) — un solo admin, sin roles ni permisos.
function requireAuth(req, res, next) {
  if (req.session && req.session.isAdmin) return next();
  return res.status(401).json({ error: 'No autenticado.' });
}

module.exports = requireAuth;
