// Todas las rutas del panel son relativas ("/api/...") porque el mismo
// backend Express sirve tanto el sitio, el panel compilado, y la API — no
// hay CORS ni un dominio distinto de por medio.
async function api(path, options = {}) {
  const res = await fetch('/api' + path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || 'Error de red (' + res.status + ')');
  }
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) return res.json();
  return res;
}

export default api;
