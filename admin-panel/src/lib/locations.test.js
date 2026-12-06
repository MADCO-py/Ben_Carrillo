import test from 'node:test';
import assert from 'node:assert/strict';
import { groupLocations } from './locations.js';
const rows = [
  { pais: 'GT', region: 'GU', municipio: 'Guatemala', cantidad: 10 },
  { pais: 'GT', region: 'GU', municipio: null, cantidad: 4 },
  { pais: 'GT', region: 'PE', municipio: 'San José', cantidad: 2 },
  { pais: 'CR', region: 'SJ', municipio: 'San José', cantidad: 3 },
  { pais: null, region: null, municipio: null, cantidad: 1 },
];
test('agrupar conserva el total y ordena numéricamente', () => {
  for (const level of ['pais', 'region', 'municipio']) {
    const result = groupLocations(rows, { level });
    assert.equal(result.reduce((n, r) => n + r.cantidad, 0), 20);
    assert.ok(result.every((r, i) => !i || result[i - 1].cantidad >= r.cantidad));
  }
  assert.equal(groupLocations(rows, { level: 'pais' })[0].cantidad, 16);
  assert.equal(groupLocations(rows)[0].cantidad, 14);
});
test('ciudades homónimas y datos desconocidos permanecen separados', () => {
  const result = groupLocations(rows, { level: 'municipio', search: 'san jose' });
  assert.equal(result.length, 2);
  assert.deepEqual(result.map(r => r.cantidad), [3, 2]);
  assert.equal(groupLocations(rows, { level: 'municipio', search: 'sin dato' }).length, 2);
});
test('filtrar país y región antes de agrupar, buscar nombres y códigos', () => {
  assert.equal(groupLocations(rows, { country: '["GT"]', level: 'pais' })[0].cantidad, 16);
  assert.equal(groupLocations(rows, { region: '["GT","GU"]', level: 'pais' })[0].cantidad, 14);
  assert.equal(groupLocations(rows, { search: 'peten' })[0].region, 'PE');
  assert.equal(groupLocations(rows, { search: 'CR' })[0].pais, 'CR');
  assert.equal(groupLocations(rows, { search: 'inexistente' }).length, 0);
});
test('orden ascendente y ausencia de límite de 20 filas', () => {
  assert.equal(groupLocations(rows, { order: 'asc' })[0].cantidad, 1);
  const many = Array.from({length: 45}, (_, i) => ({pais: 'GT', region: String(i), cantidad: 1}));
  assert.equal(groupLocations(many).length, 45);
  assert.deepEqual(groupLocations([]), []);
});
