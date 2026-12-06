// Además de estar logueado (requireAuth), esto exige que el usuario tenga
// rol 'admin'. Se usa nada más para
// las rutas de gestionar usuarios (ver/crear/resetear contraseñas ajenas);
// todo lo demás del panel (dashboard, contenido, etc.) sigue abierto a
// cualquier usuario logueado, sea admin o staff.
function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin && req.session.rol === 'admin') return next();
  return res.status(403).json({ error: 'Necesitás ser administrador para esto.' });
}

module.exports = requireAdmin;
