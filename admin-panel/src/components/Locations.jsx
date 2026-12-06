import React, { useEffect, useMemo, useState } from 'react';
import api from '../api.js';
import { countryName, regionName, groupLocations } from '../lib/locations.js';

const number = new Intl.NumberFormat('es-GT');
export default function Locations() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [level, setLevel] = useState('region');
  const [country, setCountry] = useState('');
  const [region, setRegion] = useState('');
  const [search, setSearch] = useState('');
  const [order, setOrder] = useState('desc');
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api('/admin/ubicaciones').then(data => { if (active) setRows(data); })
      .catch(() => { if (active) setError('No se pudieron cargar las ubicaciones. Intentá de nuevo.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [retry]);
  const countries = useMemo(() => [...new Map(rows.map(r => [JSON.stringify([r.pais]), countryName(r.pais)])).entries()]
    .sort((a, b) => a[1].localeCompare(b[1], 'es')), [rows]);
  const regions = useMemo(() => [...new Map(rows.filter(r => !country || JSON.stringify([r.pais]) === country)
    .map(r => [JSON.stringify([r.pais, r.region]), `${regionName(r.pais, r.region)} · ${countryName(r.pais)}`])).entries()]
    .sort((a, b) => a[1].localeCompare(b[1], 'es')), [rows, country]);
  const result = useMemo(() => groupLocations(rows, { level, country, region, search, order }), [rows, level, country, region, search, order]);
  const total = result.reduce((sum, r) => sum + r.cantidad, 0);
  const max = Math.max(1, ...result.map(r => r.cantidad));
  function reset() { setCountry(''); setRegion(''); setSearch(''); setOrder('desc'); }
  return (
    <section className="ap-panel ap-panel-full ap-locations" aria-labelledby="locations-title">
      <div className="ap-locations-heading">
        <div><h3 id="locations-title">Ubicaciones de visitantes</h3><p>Todo el histórico · Ubicación de la primera visita</p></div>
        {!loading && !error && <span className="ap-locations-total">{number.format(total)} visitantes en el resultado</span>}
      </div>
      <div className="ap-location-controls">
        <label>Agrupar por<select value={level} onChange={e => setLevel(e.target.value)}>
          <option value="pais">País</option><option value="region">Región / departamento</option><option value="municipio">Municipio / ciudad</option>
        </select></label>
        <label>País<select value={country} onChange={e => { setCountry(e.target.value); setRegion(''); }}>
          <option value="">Todos los países</option>{countries.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
        </select></label>
        <label>Región<select value={region} onChange={e => setRegion(e.target.value)}>
          <option value="">Todas las regiones</option>{regions.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
        </select></label>
        <label>Ordenar visitantes<select value={order} onChange={e => setOrder(e.target.value)}>
          <option value="desc">De mayor a menor</option><option value="asc">De menor a mayor</option>
        </select></label>
        <label className="ap-location-search">Buscar ubicación<input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Nombre o código de ubicación" /></label>
        <button type="button" className="ap-btn-small" onClick={reset}>Limpiar filtros</button>
      </div>
      <p className="ap-location-note">Ubicación aproximada por IP. Municipio / ciudad muestra la localidad estimada, no un municipio verificado. Los registros anteriores y las ubicaciones no detectadas aparecen como “Sin dato”. Este bloque usa todo el histórico, independientemente de los filtros generales del dashboard.</p>
      {loading ? <p role="status" className="ap-empty">Cargando ubicaciones…</p> : error ? <div role="alert"><p>{error}</p><button type="button" className="ap-btn-small" onClick={() => setRetry(n => n + 1)}>Reintentar</button></div> : <>
        <p className="ap-location-summary" role="status">{number.format(result.length)} ubicaciones · {number.format(total)} visitantes</p>
        {result.length === 0 ? <p className="ap-empty">{rows.length ? 'No hay ubicaciones que coincidan con la búsqueda o los filtros.' : 'Todavía no hay visitantes registrados.'}</p> :
          <div className="ap-location-scroll" tabIndex={0} role="region" aria-label="Tabla de ubicaciones con desplazamiento">
            <table className="ap-table">
              <thead><tr><th scope="col">País</th>{level !== 'pais' && <th scope="col">Región / departamento</th>}{level === 'municipio' && <th scope="col">Municipio / ciudad</th>}<th scope="col" aria-sort={order === 'desc' ? 'descending' : 'ascending'}>Visitantes</th><th scope="col">% del resultado</th></tr></thead>
              <tbody>{result.map(r => <tr key={r.key}>
                <td>{countryName(r.pais)}{r.pais && <small>{r.pais}</small>}</td>
                {level !== 'pais' && <td>{regionName(r.pais, r.region)}{r.region && regionName(r.pais, r.region) !== r.region && <small>{r.region}</small>}</td>}
                {level === 'municipio' && <td>{r.municipio || 'Sin dato'}</td>}
                <td className="ap-location-count"><strong>{number.format(r.cantidad)}</strong><span className="ap-location-bar" aria-hidden="true"><span style={{ width: `${r.cantidad / max * 100}%` }} /></span></td>
                <td>{total ? (r.cantidad / total * 100).toLocaleString('es-GT', { maximumFractionDigits: 1 }) : 0}%</td>
              </tr>)}</tbody>
            </table>
          </div>}
      </>}
    </section>
  );
}
