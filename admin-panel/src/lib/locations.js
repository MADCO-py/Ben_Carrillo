const countries = new Intl.DisplayNames(['es'], { type: 'region' });
const guatemalaRegions = {
  AV: 'Alta Verapaz', BV: 'Baja Verapaz', CM: 'Chimaltenango', CQ: 'Chiquimula',
  PR: 'El Progreso', ES: 'Escuintla', GU: 'Guatemala', HU: 'Huehuetenango',
  IZ: 'Izabal', JA: 'Jalapa', JU: 'Jutiapa', PE: 'Petén', QZ: 'Quetzaltenango',
  QC: 'Quiché', RE: 'Retalhuleu', SA: 'Sacatepéquez', SM: 'San Marcos',
  SR: 'Santa Rosa', SO: 'Sololá', SU: 'Suchitepéquez', TO: 'Totonicapán', ZA: 'Zacapa',
};
export const normalize = (value) => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export function countryName(code) {
  if (!code) return 'Sin dato';
  return /^[A-Z]{2}$/.test(code) ? countries.of(code) || code : code;
}
export function regionName(country, region) {
  return (country === 'GT' && guatemalaRegions[region]) || region || 'Sin dato';
}

// Las claves compuestas mantienen separadas las regiones/ciudades homónimas.
// Se filtra antes de agrupar para permitir explorar un país o región concretos.
export function groupLocations(rows, { level = 'region', country = '', region = '', search = '', order = 'desc' } = {}) {
  const grouped = new Map();
  for (const row of rows) {
    if (country && JSON.stringify([row.pais]) !== country) continue;
    if (region && JSON.stringify([row.pais, row.region]) !== region) continue;
    const parts = level === 'pais' ? [row.pais] : level === 'region' ? [row.pais, row.region] : [row.pais, row.region, row.municipio];
    const key = JSON.stringify(parts);
    const current = grouped.get(key) || { key, pais: row.pais, region: level === 'pais' ? null : row.region, municipio: level === 'municipio' ? row.municipio : null, cantidad: 0 };
    current.cantidad += Number(row.cantidad);
    grouped.set(key, current);
  }
  const query = normalize(search);
  return [...grouped.values()].filter(row => normalize([
    countryName(row.pais), row.pais,
    ...(level !== 'pais' ? [regionName(row.pais, row.region), row.region] : []),
    ...(level === 'municipio' ? [row.municipio || 'Sin dato'] : []),
  ].join(' ')).includes(query)).sort((a, b) => {
    const delta = a.cantidad - b.cantidad;
    return (order === 'asc' ? delta : -delta) || a.key.localeCompare(b.key, 'es');
  });
}
