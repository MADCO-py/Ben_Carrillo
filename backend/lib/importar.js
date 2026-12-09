// Importar contactos de otra plataforma (CSV) a la mailing list.
// Entiende el formato de la lista anterior (email, phone_number, city, region,
// country, platform, "date_added (MM/DD/YYYY)") y también columnas en español.
const { parsePhoneNumberFromString, getCountries } = require('libphonenumber-js');

// CSV simple pero correcto: comillas, comas y saltos de línea dentro de comillas, BOM, CRLF
function leerCSV(texto) {
  const t = String(texto).replace(/^﻿/, '');
  const sep = (t.split('\n')[0].match(/;/g) || []).length > (t.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  const filas = [];
  let fila = [], campo = '', comillas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (comillas) {
      if (c === '"' && t[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') comillas = false;
      else campo += c;
    } else if (c === '"') comillas = true;
    else if (c === sep) { fila.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      fila.push(campo); campo = '';
      if (fila.some((v) => v.trim())) filas.push(fila);
      fila = [];
    } else campo += c;
  }
  fila.push(campo);
  if (fila.some((v) => v.trim())) filas.push(fila);
  return filas;
}

// nombre de país en inglés o español → código ISO (United States → US, Guatemala → GT)
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const PAISES = (() => {
  const m = new Map();
  const nombres = ['en', 'es'].map((l) => new Intl.DisplayNames([l], { type: 'region' }));
  for (const cc of getCountries()) {
    m.set(norm(cc), cc);
    for (const n of nombres) { const x = n.of(cc); if (x) m.set(norm(x), cc); }
  }
  [['usa', 'US'], ['united states of america', 'US'], ['eeuu', 'US'], ['ee. uu.', 'US'], ['uk', 'GB']].forEach(([k, v]) => m.set(k, v));
  return m;
})();
const codigoPais = (nombre) => PAISES.get(norm(nombre)) || null;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// fecha "MM/DD/YYYY" (o YYYY-MM-DD) → Date; si no se entiende, null
function leerFecha(v) {
  const s = String(v || '').trim();
  let m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (m) return new Date(`${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}T12:00:00-06:00`);
  m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (m) return new Date(`${m[1]}-${m[2]}-${m[3]}T12:00:00-06:00`);
  return null;
}

// teléfono como venga ("702-470-7962", "(+502) 5555-1234"...) → { telefono, pais }
function leerTelefono(v, paisDefecto) {
  const crudo = String(v || '').trim();
  if (!crudo) return { telefono: null, pais: null, raro: false };
  const limpio = crudo.replace(/^\(?\+\s*/, '+').replace(/[()]/g, '').replace(/\s*\+\s*/g, ' ');
  for (const intento of [limpio, limpio.startsWith('+') ? null : '+' + limpio.replace(/\D/g, '')]) {
    if (!intento) continue;
    const n = parsePhoneNumberFromString(intento, paisDefecto || 'US');
    if (n && n.isValid()) return { telefono: n.number, pais: n.country || paisDefecto || null, raro: false };
  }
  // no se pudo validar: se guarda tal cual (solo dígitos y +) para no perderlo
  const soloDigitos = crudo.replace(/[^\d+]/g, '').slice(0, 24);
  return { telefono: soloDigitos || null, pais: paisDefecto || null, raro: true };
}

// texto del CSV → { contactos: [...], resumen }
function contactosDesdeCSV(texto) {
  const filas = leerCSV(texto);
  if (filas.length < 2) return { error: 'El archivo está vacío o no es un CSV.' };
  const cab = filas[0].map(norm);
  const col = (...nombres) => cab.findIndex((c) => nombres.some((n) => c === n || c.startsWith(n)));
  const i = {
    email: col('email', 'correo', 'e-mail'),
    tel: col('phone_number', 'phone', 'telefono', 'celular'),
    ciudad: col('city', 'ciudad'),
    region: col('region', 'state', 'departamento', 'estado'),
    pais: col('country', 'pais'),
    ubicacion: col('ubicacion', 'location'),
    origen: col('platform', 'origen'),
    fecha: col('date_added', 'fecha', 'created'),
  };
  if (i.email < 0) return { error: 'No encontré una columna "email" en el archivo.' };
  const v = (fila, k) => (i[k] >= 0 ? String(fila[i[k]] || '').trim() : '');

  const porEmail = new Map();
  let invalidos = 0, raros = 0;
  for (const fila of filas.slice(1)) {
    const email = v(fila, 'email').toLowerCase();
    if (!EMAIL.test(email) || email.length > 200) { invalidos++; continue; }
    const pais = codigoPais(v(fila, 'pais'));
    const tel = leerTelefono(v(fila, 'tel'), pais);
    const ubicacion = (v(fila, 'ubicacion') || [v(fila, 'ciudad'), v(fila, 'region'), v(fila, 'pais')].filter(Boolean).join(', ')).slice(0, 120) || null;
    const plataforma = v(fila, 'origen');
    const c = {
      email,
      ubicacion,
      telefono: tel.telefono,
      pais_tel: tel.telefono ? tel.pais : null,
      geo_country: pais,
      origen: ('lista anterior' + (plataforma ? ' · ' + plataforma : '')).slice(0, 40),
      creado_en: leerFecha(v(fila, 'fecha')),
      raro: tel.raro,
    };
    const antes = porEmail.get(email);
    if (!antes) { porEmail.set(email, c); continue; }
    // el mismo correo repetido: se juntan los datos (lo que falte se completa)
    for (const k of ['ubicacion', 'telefono', 'pais_tel', 'geo_country']) if (!antes[k] && c[k]) antes[k] = c[k];
    if (c.creado_en && (!antes.creado_en || c.creado_en < antes.creado_en)) antes.creado_en = c.creado_en;
    antes.raro = antes.raro && c.raro;
  }
  const contactos = [...porEmail.values()];
  raros = contactos.filter((c) => c.telefono && c.raro).length;
  return {
    contactos,
    resumen: {
      filas: filas.length - 1,
      correosUnicos: contactos.length,
      correosInvalidos: invalidos,
      conTelefono: contactos.filter((c) => c.telefono).length,
      telefonosSinValidar: raros,
    },
  };
}

module.exports = { contactosDesdeCSV, leerCSV, leerTelefono, codigoPais };
