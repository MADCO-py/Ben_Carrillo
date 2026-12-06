import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api.js';

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) });
      onLogin(data.username, data.rol);
      navigate('/admin/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ap-login-wrap">
      <div className="ap-login-center">
        <form className="ap-login-card" onSubmit={handleSubmit}>
          <img src="/assets/images/home/ben-carrillo-letras.webp" alt="BEN CARRILLO" className="ap-login-logo" />
          <p>Panel privado — solo equipo</p>
          <div className="ap-field">
            <label htmlFor="username">Usuario</label>
            <input id="username" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
          </div>
          <div className="ap-field">
            <label htmlFor="password">Contraseña</label>
            <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          </div>
          {error && <p className="ap-error">{error}</p>}
          <button className="ap-btn" type="submit" disabled={loading}>{loading ? 'Entrando...' : 'Entrar'}</button>
          <a href="/" className="ap-mono" style={{ display: 'block', textAlign: 'center', marginTop: 14, fontSize: '0.72rem', color: 'var(--ink)', opacity: 0.6 }}>‹ Volver al sitio</a>
        </form>
        <p className="ap-guard-caption">Si sos baddie te queremos mucho, pero el backstage termina acá.</p>
      </div>
    </div>
  );
}
