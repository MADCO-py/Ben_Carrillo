import React, { useEffect, useMemo, useState } from 'react';
import api from '../api.js';
import { useConfirm } from '../ConfirmContext.jsx';
import { countryName } from '../lib/locations.js';
import subir from '../lib/subir.js';

const bandera = (cc) => (cc ? <img src={`https://flagcdn.com/w40/${cc.toLowerCase()}.png`} alt="" width="18" height="13" style={{ verticalAlign: 'middle', marginRight: 6, outline: '1px solid rgba(0,0,0,.15)' }} /> : null);

export default function MailingList() {
  const confirm = useConfirm();
  const [filas, setFilas] = useState(null);
  const [buscar, setBuscar] = useState('');
  const [pais, setPais] = useState(''); // '' = todos, 'GT', 'US'... , '-' = sin país
  const [error, setError] = useState('');
  const [importando, setImportando] = useState(false);
  const [aviso, setAviso] = useState('');

  const cargar = () => api('/subscribers/admin/list').then(setFilas).catch((e) => setError(e.message));
  useEffect(() => { cargar(); }, []);

  // país de cada persona: el de su ubicación / IP; si no hay, el de su teléfono
  const paisDe = (f) => f.geo_country || f.pais_tel || '-';

  // opciones del filtro: los países que hay en la lista, de más a menos personas
  const paises = useMemo(() => {
    const cuenta = new Map();
    (filas || []).forEach((f) => cuenta.set(paisDe(f), (cuenta.get(paisDe(f)) || 0) + 1));
    return [...cuenta.entries()].sort((a, b) => (a[0] === '-') - (b[0] === '-') || b[1] - a[1]);
  }, [filas]);

  const delPais = useMemo(() => (filas ? (pais ? filas.filter((f) => paisDe(f) === pais) : filas) : []), [filas, pais]);

  const visibles = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    if (!q) return delPais;
    return delPais.filter((f) => [f.email, f.telefono, f.ubicacion, f.origen, countryName(f.pais_tel), countryName(f.geo_country)].join(' ').toLowerCase().includes(q));
  }, [delPais, buscar]);

  async function borrar(f) {
    const ok = await confirm({ title: '¿Quitar de la lista?', message: `${f.email} ya no va a estar en la mailing list. No se puede deshacer.`, confirmLabel: 'Sí, quitar' });
    if (!ok) return;
    await api('/subscribers/admin/' + f.id, { method: 'DELETE' });
    cargar();
  }

  // importar una lista de otra plataforma (CSV): los correos que ya están no se pisan
  async function importar(e) {
    const archivo = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!archivo) return;
    const ok = await confirm({
      title: '¿Importar contactos?',
      message: `Se van a agregar los correos de "${archivo.name}" a la mailing list. Los que ya están no se borran ni se cambian; solo se completan los datos que les falten.`,
      confirmLabel: 'Sí, importar',
    });
    if (!ok) return;
    setImportando(true); setAviso(''); setError('');
    try {
      const r = await subir('/subscribers/admin/import', archivo);
      setAviso(`Listo: ${r.nuevos} contactos nuevos, ${r.yaEstaban} ya estaban (de ${r.filas} filas). ${r.conTelefono} con teléfono` +
        (r.telefonosSinValidar ? `, ${r.telefonosSinValidar} con un número que no se pudo validar (quedó tal cual)` : '') +
        (r.correosInvalidos ? `. ${r.correosInvalidos} filas sin un correo válido se saltaron` : '') + '.');
      cargar();
    } catch (err) {
      setError(err.message);
    } finally {
      setImportando(false);
    }
  }

  const conTel = delPais.filter((f) => f.telefono).length;
  const nombrePais = (cc) => (cc === '-' ? 'Sin país' : countryName(cc));

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 20 }}>
        <h2>Mailing list</h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <label className="ap-btn-small" style={{ cursor: importando ? 'wait' : 'pointer', opacity: importando ? 0.6 : 1 }}>
            {importando ? 'Importando…' : '↑ Importar CSV'}
            <input type="file" accept=".csv,text/csv" onChange={importar} disabled={importando} hidden />
          </label>
          <a className="ap-btn-small" href={'/api/admin/export/suscriptores.xlsx' + (pais ? '?pais=' + encodeURIComponent(pais) : '')}>↓ Descargar Excel{pais ? ' (' + nombrePais(pais) + ')' : ''} (.xlsx)</a>
        </div>
      </div>

      <div className="ap-cards-row">
        <div className="ap-card"><div className="ap-card-label">Personas en la lista{pais ? ' · ' + nombrePais(pais) : ''}</div><div className="ap-card-value">{filas ? delPais.length : '—'}</div></div>
        <div className="ap-card"><div className="ap-card-label">Dejaron su teléfono</div><div className="ap-card-value">{filas ? conTel : '—'}</div></div>
        <div className="ap-card"><div className="ap-card-label">Esta semana</div><div className="ap-card-value">{filas ? delPais.filter((f) => Date.now() - new Date(f.creado_en) < 7 * 864e5).length : '—'}</div></div>
      </div>

      <div className="ap-panel">
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 14 }}>
          <select className="ap-input" aria-label="Filtrar por país" value={pais} onChange={(e) => setPais(e.target.value)} style={{ flex: '0 1 240px', width: 'auto' }}>
            <option value="">Todos los países ({filas ? filas.length : 0})</option>
            {paises.map(([cc, n]) => <option key={cc} value={cc}>{nombrePais(cc)} ({n})</option>)}
          </select>
          <input className="ap-input" type="search" placeholder="Buscar correo, teléfono, ciudad…" value={buscar} onChange={(e) => setBuscar(e.target.value)} style={{ flex: '1 1 260px' }} />
          <span className="ap-mono" style={{ fontSize: '0.72rem', opacity: 0.7 }}>{visibles.length} resultado{visibles.length === 1 ? '' : 's'}</span>
        </div>
        {error && <p className="ap-error">{error}</p>}
        {aviso && <p className="ap-mono" style={{ fontSize: '0.8rem', margin: '0 0 12px' }}>{aviso}</p>}
        {!filas ? <p className="ap-empty">Cargando…</p> : !visibles.length ? <p className="ap-empty">{filas.length ? 'Nada coincide con la búsqueda.' : 'Todavía nadie se ha suscrito.'}</p> : (
          <div className="ap-location-scroll" style={{ maxHeight: 560 }}>
            <table className="ap-table">
              <thead><tr><th>Correo</th><th>Teléfono</th><th>Ubicación</th><th>País (IP)</th><th>Idioma</th><th>Origen</th><th>Fecha</th><th></th></tr></thead>
              <tbody>
                {visibles.map((f) => (
                  <tr key={f.id}>
                    <td><a href={'mailto:' + f.email} style={{ color: 'var(--ink)' }}>{f.email}</a></td>
                    <td style={{ whiteSpace: 'nowrap' }}>{f.telefono ? <>{bandera(f.pais_tel)}<a href={'tel:' + f.telefono} style={{ color: 'var(--ink)' }}>{f.telefono}</a></> : '—'}</td>
                    <td>{f.ubicacion || '—'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{bandera(f.geo_country)}{f.geo_country ? countryName(f.geo_country) : '—'}</td>
                    <td>{f.idioma || '—'}</td>
                    <td>{f.origen || '—'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{new Date(f.creado_en).toLocaleString('es-GT')}</td>
                    <td><button className="ap-btn-small" style={{ background: 'var(--paper)' }} onClick={() => borrar(f)}>Quitar</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
