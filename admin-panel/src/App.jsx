import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, NavLink } from 'react-router-dom';
import api from './api.js';
import { ConfirmProvider } from './ConfirmContext.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import MailingList from './pages/MailingList.jsx';
import Merch from './pages/Merch.jsx';
import Demo from './pages/Demo.jsx';
import Settings from './pages/Settings.jsx';
import Users from './pages/Users.jsx';
import NotFound from './pages/NotFound.jsx';

const link = ({ isActive }) => 'ap-nav-link' + (isActive ? ' active' : '');

function Shell({ username, rol, onLogout, children }) {
  return (
    <div className="ap-shell">
      <aside className="ap-sidebar">
        <h1 style={{ margin: 0 }}><a href="/" className="ap-sidebar-logo" title="Ver la página"><img src="/assets/images/home/ben-carrillo-letras.webp" alt="BEN CARRILLO" /></a></h1>
        <NavLink to="/admin/" end className={link}>Dashboard</NavLink>
        <NavLink to="/admin/mailing-list" className={link}>Mailing list</NavLink>
        <NavLink to="/admin/merch" className={link}>Merch (carrito)</NavLink>
        <NavLink to="/admin/cancion" className={link}>Canción demo</NavLink>
        {rol === 'admin' && <NavLink to="/admin/usuarios" className={link}>Usuarios</NavLink>}
        <NavLink to="/admin/settings" className={link}>Configuración</NavLink>
      </aside>
      <main className="ap-main">
        <div className="ap-topbar">
          <span className="ap-mono" style={{ fontSize: '0.75rem', opacity: 0.7 }}>Sesión: {username}</span>
          <button className="ap-logout" onClick={onLogout}>Cerrar sesión</button>
        </div>
        {children}
      </main>
    </div>
  );
}

export default function App() {
  const [auth, setAuth] = useState({ loading: true, authenticated: false, username: null, rol: null });

  useEffect(() => {
    api('/auth/me').then((d) => setAuth({ loading: false, ...d })).catch(() => setAuth({ loading: false, authenticated: false }));
  }, []);

  const handleLogin = (username, rol) => setAuth({ loading: false, authenticated: true, username, rol });
  const handleLogout = () => api('/auth/logout', { method: 'POST' }).finally(() => setAuth({ loading: false, authenticated: false, username: null, rol: null }));

  if (auth.loading) {
    return (
      <div className="ap-loading-wrap">
        <div className="ap-loading-star">★</div>
        <p className="ap-mono">Cargando...</p>
      </div>
    );
  }

  return (
    <ConfirmProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/admin/login" element={auth.authenticated ? <Navigate to="/admin/" /> : <Login onLogin={handleLogin} />} />
          <Route
            path="/admin/*"
            element={auth.authenticated ? (
              <Shell username={auth.username} rol={auth.rol} onLogout={handleLogout}>
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/mailing-list" element={<MailingList />} />
                  <Route path="/merch" element={<Merch />} />
                  <Route path="/cancion" element={<Demo />} />
                  {auth.rol === 'admin' && <Route path="/usuarios" element={<Users propioUsername={auth.username} />} />}
                  <Route path="/settings" element={<Settings />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Shell>
            ) : <Navigate to="/admin/login" />}
          />
        </Routes>
      </BrowserRouter>
    </ConfirmProvider>
  );
}
