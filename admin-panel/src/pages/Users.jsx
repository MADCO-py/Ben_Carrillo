import React, { useEffect, useState } from 'react';
import api from '../api.js';
import { useConfirm } from '../ConfirmContext.jsx';

const inputSm = { width: '100%', padding: '8px 10px', border: '1px solid #000', fontSize: '0.8rem' };

function NuevoUsuario({ onCreado }) {
  const [abierto, setAbierto] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState('staff');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  async function crear() {
    setError('');
    if (!username.trim() || password.length < 8) {
      setError('Usuario y una contraseña de al menos 8 caracteres.');
      return;
    }
    setGuardando(true);
    try {
      await api('/auth/users', { method: 'POST', body: JSON.stringify({ username: username.trim(), password, rol }) });
      setUsername(''); setPassword(''); setRol('staff'); setAbierto(false);
      onCreado();
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  }

  if (!abierto) {
    return <button className="ap-btn-small" onClick={() => setAbierto(true)}>+ Agregar usuario</button>;
  }

  return (
    <div style={{ marginTop: 14, padding: 14, border: '1px dashed #000', maxWidth: 380 }}>
      <div className="ap-field" style={{ margin: '0 0 10px' }}>
        <label>Usuario (correo o nombre)</label>
        <input style={inputSm} value={username} onChange={(e) => setUsername(e.target.value)} placeholder="alguien@ejemplo.com" />
      </div>
      <div className="ap-field" style={{ margin: '0 0 10px' }}>
        <label>Contraseña temporal</label>
        <input style={inputSm} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="que la cambie él/ella después" />
      </div>
      <div className="ap-field" style={{ margin: '0 0 10px' }}>
        <label>Rol</label>
        <select style={inputSm} value={rol} onChange={(e) => setRol(e.target.value)}>
          <option value="staff">Staff (todo menos gestionar usuarios)</option>
          <option value="admin">Admin (también puede gestionar usuarios)</option>
        </select>
      </div>
      {error && <p className="ap-error" style={{ fontSize: '0.72rem' }}>{error}</p>}
      <button className="ap-btn-small" onClick={crear} disabled={guardando}>{guardando ? 'Creando...' : 'Crear usuario'}</button>{' '}
      <button className="ap-btn-small" style={{ background: 'var(--paper)' }} onClick={() => setAbierto(false)}>Cancelar</button>
    </div>
  );
}

function FilaUsuario({ user, propioUsername, onCambio }) {
  const confirm = useConfirm();
  const [nuevaPass, setNuevaPass] = useState('');
  const [mostrarReset, setMostrarReset] = useState(false);
  const [msg, setMsg] = useState('');

  async function resetear() {
    if (nuevaPass.length < 8) { setMsg('Mínimo 8 caracteres.'); return; }
    await api('/auth/users/' + encodeURIComponent(user.username) + '/reset-password', {
      method: 'POST', body: JSON.stringify({ newPassword: nuevaPass }),
    });
    setMsg('Contraseña reseteada ✓');
    setNuevaPass('');
    setTimeout(() => { setMsg(''); setMostrarReset(false); }, 2000);
  }

  async function borrar() {
    const ok = await confirm({
      title: '¿Borrar este usuario?',
      message: `"${user.username}" va a perder el acceso al panel para siempre. Esto no se puede deshacer.`,
      confirmLabel: 'Sí, borrar',
    });
    if (!ok) return;
    await api('/auth/users/' + encodeURIComponent(user.username), { method: 'DELETE' });
    onCambio();
  }

  return (
    <tr>
      <td>{user.username}{user.username === propioUsername ? ' (vos)' : ''}</td>
      <td className="ap-mono" style={{ textTransform: 'uppercase', fontSize: '0.68rem' }}>{user.rol}</td>
      <td className="ap-mono" style={{ fontSize: '0.7rem' }}>{new Date(user.created_at).toLocaleDateString('es-GT')}</td>
      <td>
        {!mostrarReset ? (
          <button className="ap-btn-small" onClick={() => setMostrarReset(true)}>Resetear contraseña</button>
        ) : (
          <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
            <input style={{ ...inputSm, width: 140 }} value={nuevaPass} onChange={(e) => setNuevaPass(e.target.value)} placeholder="contraseña nueva" />
            <button className="ap-btn-small" onClick={resetear}>Guardar</button>
          </span>
        )}
        {user.username !== propioUsername && (
          <button className="ap-btn-small" style={{ background: 'var(--red)', color: 'var(--paper)', marginLeft: 6 }} onClick={borrar}>Borrar</button>
        )}
        {msg && <div className="ap-mono" style={{ fontSize: '0.65rem', marginTop: 4 }}>{msg}</div>}
      </td>
    </tr>
  );
}

export default function Users({ propioUsername }) {
  const [usuarios, setUsuarios] = useState([]);

  function cargar() {
    api('/auth/users').then(setUsuarios).catch(() => {});
  }
  useEffect(cargar, []);

  return (
    <div>
      <h2 style={{ marginBottom: 20 }}>Usuarios</h2>
      <p className="ap-mono" style={{ fontSize: '0.75rem', opacity: 0.7, marginBottom: 20, maxWidth: 640 }}>
        Solo los usuarios con rol "Admin" ven esta página. Un admin puede crear cuentas nuevas, resetear la contraseña de cualquiera (sin necesitar saber la anterior — nunca se guarda en texto plano) y borrar cuentas.
      </p>
      <div className="ap-panel">
        {usuarios.length === 0 ? <p className="ap-empty">Cargando...</p> : (
          <table className="ap-table">
            <thead><tr><th>Usuario</th><th>Rol</th><th>Creado</th><th></th></tr></thead>
            <tbody>
              {usuarios.map((u) => <FilaUsuario key={u.username} user={u} propioUsername={propioUsername} onCambio={cargar} />)}
            </tbody>
          </table>
        )}
        <div style={{ marginTop: 14 }}>
          <NuevoUsuario onCreado={cargar} />
        </div>
      </div>
    </div>
  );
}
