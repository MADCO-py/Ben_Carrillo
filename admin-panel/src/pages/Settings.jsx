import React, { useState } from 'react';
import api from '../api.js';

export default function Settings() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [msgTipo, setMsgTipo] = useState('ok');

  async function handleChangePassword(e) {
    e.preventDefault();
    setMsg('');
    try {
      await api('/auth/change-password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) });
      setMsg('Contraseña actualizada.'); setMsgTipo('ok');
      setCurrentPassword(''); setNewPassword('');
    } catch (err) { setMsg(err.message); setMsgTipo('error'); }
  }

  return (
    <div>
      <h2 style={{ marginBottom: 20 }}>Configuración</h2>
      <div className="ap-grid">
        <div className="ap-panel">
          <h3>Cambiar contraseña</h3>
          <form onSubmit={handleChangePassword}>
            <div className="ap-field">
              <label>Contraseña actual</label>
              <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
            </div>
            <div className="ap-field">
              <label>Contraseña nueva</label>
              <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={8} />
            </div>
            {msg && <p className={msgTipo === 'error' ? 'ap-error' : 'ap-mono'} style={{ fontSize: '0.75rem' }}>{msg}</p>}
            <button className="ap-btn" type="submit">Actualizar contraseña</button>
          </form>
        </div>
        <div className="ap-panel">
          <h3>Exportar a Excel</h3>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <a className="ap-btn-small" href="/api/admin/export/suscriptores.xlsx">↓ Mailing list (.xlsx)</a>
            <a className="ap-btn-small" href="/api/admin/export/resumen.xlsx">↓ Resumen de analíticas (.xlsx)</a>
          </div>
          <p className="ap-mono" style={{ fontSize: '0.7rem', opacity: 0.7, marginTop: 14, lineHeight: 1.6 }}>
            Las analíticas son anónimas: cada visitante es un ID al azar guardado en su navegador. La IP solo se usa para estimar país/región y no se guarda.
          </p>
        </div>
      </div>
    </div>
  );
}
