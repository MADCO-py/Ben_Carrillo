// ANALÍTICAS — manda eventos anónimos al backend (/api/track). No guarda nombre,
// correo ni IP: solo un id al azar que vive en el localStorage del navegador.
// Si el backend no está (por ejemplo en GitHub Pages) el sitio funciona igual.
(function () {
  var VISITOR_KEY = 'bc-visitor-id';
  var visitanteId;
  try {
    visitanteId = localStorage.getItem(VISITOR_KEY);
    if (!visitanteId) {
      visitanteId = crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
      localStorage.setItem(VISITOR_KEY, visitanteId);
    }
  } catch (e) { visitanteId = 'anon-' + Math.random().toString(16).slice(2); }

  // ---- de dónde vino ESTA visita (instagram, google, ?src=...) ----
  var ORIGEN_KEY = 'bc-origen';
  var parametros = new URLSearchParams(location.search);
  function limpiar(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40); }
  var origenLink = limpiar(parametros.get('src') || parametros.get('utm_source'));
  var campana = limpiar(parametros.get('utm_campaign'));

  function porReferrer() {
    if (!document.referrer) return '';
    var host;
    try { host = new URL(document.referrer).hostname.replace(/^www\./, '').toLowerCase(); } catch (e) { return ''; }
    if (!host || host === location.hostname.replace(/^www\./, '')) return '';
    if (host.indexOf('instagram') !== -1) return 'instagram';
    if (host.indexOf('whatsapp') !== -1 || host === 'wa.me') return 'whatsapp';
    if (host.indexOf('facebook') !== -1 || host === 'fb.com' || host.indexOf('messenger') !== -1) return 'facebook';
    if (host.indexOf('tiktok') !== -1) return 'tiktok';
    if (host === 't.co' || host === 'x.com' || host.indexOf('twitter') !== -1) return 'x';
    if (host.indexOf('youtube') !== -1 || host === 'youtu.be') return 'youtube';
    if (host.indexOf('spotify') !== -1) return 'spotify';
    if (host.indexOf('discord') !== -1) return 'discord';
    if (host.indexOf('linktr.ee') !== -1 || host.indexOf('ffm.to') !== -1) return 'linktree';
    if (/(^|\.)google\./.test(host)) return 'google';
    if (host.indexOf('bing.') !== -1) return 'bing';
    return host;
  }
  function porApp() {
    var ua = navigator.userAgent || '';
    if (/Instagram/i.test(ua)) return 'instagram';
    if (/FBAN|FBAV|FB_IAB|FBIOS/.test(ua)) return 'facebook';
    if (/musical_ly|BytedanceWebview|TikTok/i.test(ua)) return 'tiktok';
    if (/Snapchat/i.test(ua)) return 'snapchat';
    return '';
  }
  var guardado = '';
  try { guardado = sessionStorage.getItem(ORIGEN_KEY) || ''; } catch (e) {}
  var origen = origenLink || guardado || porReferrer() || porApp() || 'directo';
  try { sessionStorage.setItem(ORIGEN_KEY, origen); } catch (e) {}
  if (origenLink || campana) {   // se limpia ?src= de la barra para que no se comparta
    ['src', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(function (p) { parametros.delete(p); });
    var resto = parametros.toString();
    try { history.replaceState(history.state, '', location.pathname + (resto ? '?' + resto : '') + location.hash); } catch (e) {}
  }

  // ---- cola de eventos ----
  var cola = [];
  function encolar(tipo, detalle, valor) { cola.push({ tipo: tipo, detalle: detalle == null ? '' : String(detalle), valor: valor }); }
  // la primera vez se prueba si hay servidor; si no hay (GitHub Pages), no se vuelve a intentar
  var estado = 'probar'; // probar | esperando | ok | off
  function enviar(soloLatido) {
    if (estado === 'off' || estado === 'esperando') return;
    if (!cola.length && !soloLatido) return;
    var body = JSON.stringify({
      visitanteId: visitanteId, referrer: document.referrer || '',
      utmSource: origenLink || undefined, utmCampaign: campana || undefined,
      eventos: cola.splice(0, cola.length),
    });
    try {
      if (estado === 'probar') {
        estado = 'esperando';
        fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true })
          .then(function (r) { estado = r.ok ? 'ok' : 'off'; if (estado === 'ok') enviar(); })
          .catch(function () { estado = 'off'; });
      } else if (navigator.sendBeacon) navigator.sendBeacon('/api/track', new Blob([body], { type: 'application/json' }));
      else fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true }).catch(function () {});
    } catch (e) {}
  }
  setInterval(function () { enviar(true); }, 30000);   // latido: "sigue aquí"
  setInterval(enviar, 5000);

  // ---- tiempo en cada parte del sitio (página, ventanas, slides) ----
  var abiertas = {};
  function abrir(id) {
    if (!id || abiertas[id]) return;
    abiertas[id] = Date.now();
    encolar('seccion_vista', id);
  }
  function cerrar(id) {
    if (!abiertas[id]) return;
    var s = (Date.now() - abiertas[id]) / 1000;
    delete abiertas[id];
    if (s > 1) encolar('seccion_tiempo', id, Math.round(Math.min(s, 3600)));
  }
  function cerrarTodo() { Object.keys(abiertas).forEach(cerrar); }
  // la pestaña oculta no cuenta como tiempo en el sitio
  var pausadas = [];
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { pausadas = Object.keys(abiertas); cerrarTodo(); enviar(); }
    else { pausadas.forEach(function (id) { abiertas[id] = Date.now(); }); pausadas = []; }
  });
  window.addEventListener('pagehide', function () { cerrarTodo(); enviar(); });

  // pageview (el detalle es el origen de la visita) + la página actual
  encolar('pageview', origen);
  var pagina = document.body && document.body.getAttribute('data-section');
  if (pagina) abrir(pagina);

  // clics en cualquier elemento con data-track
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('[data-track]');
    if (el) encolar('click', el.getAttribute('data-track'));
  }, true);

  // API para los demás scripts del sitio
  window.bcTrack = function (tipo, detalle, valor, ahora) {
    encolar(tipo, detalle, valor);
    if (ahora) enviar();
  };
  window.bcSection = { open: abrir, close: cerrar };
  window.bcVisitor = visitanteId;
  window.bcOrigen = origen;
})();
