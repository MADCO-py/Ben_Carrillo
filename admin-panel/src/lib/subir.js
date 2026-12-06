// Sube un archivo al backend (multipart) y devuelve el JSON de respuesta.
export default async function subir(ruta, archivo) {
  const fd = new FormData();
  fd.append('archivo', archivo);
  const res = await fetch('/api' + ruta, { method: 'POST', credentials: 'include', body: fd });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || 'No se pudo subir (' + res.status + ').');
  return body;
}
