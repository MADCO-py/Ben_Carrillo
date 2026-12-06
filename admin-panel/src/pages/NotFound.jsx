import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div style={{ textAlign: 'center', padding: '60px 20px' }}>
      <h2 style={{ fontSize: '3rem', marginBottom: 8 }}>404</h2>
      <p className="ap-mono" style={{ fontSize: '0.85rem', opacity: 0.7, marginBottom: 20 }}>
        Esa pantalla no existe en el panel.
      </p>
      <Link to="/admin/" className="ap-btn-small">‹ Volver al Dashboard</Link>
    </div>
  );
}
