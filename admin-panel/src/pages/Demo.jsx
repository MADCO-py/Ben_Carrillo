import React, { useEffect, useState } from 'react';
import api from '../api.js';
import subir from '../lib/subir.js';
import { useConfirm } from '../ConfirmContext.jsx';

export default function Demo() {
  const confirm = useConfirm();
  const [demo, setDemo] = useState(null);
  const [titulo, setTitulo] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [subiendo, setSubiendo] = useState(false);

  useEffect(() => { api('/admin/content/demo').then((d) => { setDemo(d); setTitulo(d.title); }).catch((e) => setError(e.message)); }, []);

  async function guardarTitulo(e) {
    e.preventDefault();
    setError('');
    try { const d = await api('/admin/content/demo', { method: 'PUT', body: JSON.stringify({ title: titulo }) }); setDemo(d); setMsg('Nombre guardado ✓'); }
    catch (err) { setError(err.message); }
  }
  async function audio(e) {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    setError(''); setMsg(''); setSubiendo(true);
    try { setDemo(await subir('/admin/content/demo/audio', f)); setMsg('Canción subida ✓ — ya suena en la página.'); }
    catch (err) { setError(err.message); } finally { setSubiendo(false); }
  }
  async function quitar() {
    const ok = await confirm({ title: '¿Quitar la canción?', message: 'El reproductor de la página va a decir COMING SOON hasta que subás otra.', confirmLabel: 'Sí, quitar' });
    if (!ok) return;
    setDemo(await api('/admin/content/demo/audio', { method: 'DELETE' }));
    setMsg('Canción quitada.');
  }

  if (!demo) return <div><h2 style={{ marginBottom: 20 }}>Canción demo</h2>{error ? <p className="ap-error">{error}</p> : <p className="ap-empty">Cargando…</p>}</div>;
  const subida = demo.src && demo.src.startsWith('/api/files/');

  return (
    <div>
      <h2 style={{ marginBottom: 8 }}>Canción demo</h2>
      <p className="ap-mono" style={{ fontSize: '0.72rem', opacity: 0.7, marginBottom: 20, maxWidth: 720 }}>
        Es la canción que suena en el reproductor debajo de BEN CARRILLO. Al subir una nueva reemplaza a la anterior al instante. Si el nombre es "NEW SONG", se traduce solo según el idioma de la página.
      </p>
      <div className="ap-grid">
        <div className="ap-panel">
          <h3>Archivo de audio</h3>
          {demo.src ? (
            <>
              <audio controls src={demo.src} style={{ width: '100%', marginBottom: 12 }} preload="metadata" />
              <p className="ap-mono" style={{ fontSize: '0.7rem', opacity: 0.7, marginBottom: 12 }}>{subida ? 'Subida desde el panel.' : 'Archivo del sitio: ' + demo.src}</p>
            </>
          ) : <p className="ap-empty">No hay canción: la página dice COMING SOON.</p>}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <label className="ap-btn-small" style={{ cursor: 'pointer' }}>
              {subiendo ? 'Subiendo… (no cierres esta página)' : demo.src ? 'Subir otra canción' : 'Subir canción'}
              <input type="file" accept="audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/wav,audio/ogg,.mp3,.m4a,.wav,.ogg" onChange={audio} hidden disabled={subiendo} />
            </label>
            {demo.src && <button className="ap-btn-small" style={{ background: 'var(--paper)' }} onClick={quitar}>Quitar canción</button>}
          </div>
          <p className="ap-mono" style={{ fontSize: '0.65rem', opacity: 0.6, marginTop: 10 }}>MP3, M4A, WAV u OGG · máx. 30 MB (recomendado: MP3 de 192 kbps).</p>
        </div>
        <div className="ap-panel">
          <h3>Nombre en el reproductor</h3>
          <form onSubmit={guardarTitulo}>
            <div className="ap-field">
              <label>Título</label>
              <input value={titulo} onChange={(e) => { setTitulo(e.target.value); setMsg(''); }} maxLength={60} />
            </div>
            <button className="ap-btn" type="submit">Guardar nombre</button>
          </form>
        </div>
      </div>
      {msg && <p className="ap-mono" style={{ fontSize: '0.78rem' }}>{msg}</p>}
      {error && <p className="ap-error">{error}</p>}
    </div>
  );
}
