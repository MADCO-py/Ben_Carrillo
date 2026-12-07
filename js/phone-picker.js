/* Teléfono de la mailing list: selector de país con bandera, código (+502) y buscador.
   Usa libphonenumber (js/vendor, sin conexión) para los códigos y para validar el número. */
(() => {
  const phone = window.libphonenumber;
  const box = document.querySelector('[data-phone]');
  if (!phone || !box) return;

  const btn = box.querySelector('.phone__country');
  const flagImg = btn.querySelector('img');
  const dialEl = btn.querySelector('.phone__dial');
  const input = box.querySelector('input[type="tel"]');
  const panel = box.querySelector('.phone__list');
  const search = panel.querySelector('input');
  const list = panel.querySelector('ul');
  const t = (k, d) => (window.i18n ? window.i18n.t(k) : d);
  const flag = (cc) => `https://flagcdn.com/w40/${cc.toLowerCase()}.png`;
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  // país inicial: el del idioma del navegador (es-GT → GT); si no, Guatemala
  const region = ((navigator.language || '').split('-')[1] || '').toUpperCase();
  let actual = phone.getCountries().includes(region) ? region : 'GT';

  let paises = [];
  function armar() {
    const lang = document.documentElement.lang || 'en';
    let nombres, en;
    try { nombres = new Intl.DisplayNames([lang], { type: 'region' }); } catch (e) { nombres = new Intl.DisplayNames(['en'], { type: 'region' }); }
    en = new Intl.DisplayNames(['en'], { type: 'region' });
    paises = phone.getCountries().map((cc) => ({
      cc, dial: phone.getCountryCallingCode(cc), nombre: nombres.of(cc) || cc, ingles: en.of(cc) || cc,
    })).sort((a, b) => a.nombre.localeCompare(b.nombre, lang));
    // arriba, los más comunes para los fans de Ben
    const primero = ['GT', 'US', 'MX', 'SV', 'HN'];
    paises.sort((a, b) => (primero.indexOf(b.cc) > -1) - (primero.indexOf(a.cc) > -1) || (primero.indexOf(a.cc) - primero.indexOf(b.cc)));
    pintar();
  }

  function pintar() {
    const q = norm(search.value).replace(/^\+/, '');
    list.innerHTML = '';
    paises.filter((p) => !q || norm(p.nombre).includes(q) || norm(p.ingles).includes(q) || p.cc.toLowerCase() === q || String(p.dial).startsWith(q))
      .forEach((p) => {
        const li = document.createElement('li');
        li.setAttribute('role', 'option');
        li.dataset.cc = p.cc;
        li.tabIndex = -1;
        li.setAttribute('aria-selected', String(p.cc === actual));
        li.innerHTML = `<img src="${flag(p.cc)}" alt="" width="20" height="15" loading="lazy"><span class="phone__name"></span><b>+${p.dial}</b>`;
        li.querySelector('.phone__name').textContent = p.nombre;
        list.appendChild(li);
      });
  }

  function elegir(cc, enfocar) {
    actual = cc;
    flagImg.src = flag(cc);
    dialEl.textContent = '+' + phone.getCountryCallingCode(cc);
    btn.setAttribute('aria-label', (new Intl.DisplayNames(['en'], { type: 'region' }).of(cc) || cc) + ' ' + dialEl.textContent);
    cerrar();
    if (enfocar) input.focus();
  }
  function abrir() {
    panel.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    search.value = '';
    search.placeholder = t('searchCountry', 'Search country or code…');
    pintar();
    search.focus();
    const sel = list.querySelector('[aria-selected="true"]');
    if (sel) sel.scrollIntoView({ block: 'center' });
  }
  function cerrar() { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); }

  btn.addEventListener('click', () => (panel.hidden ? abrir() : cerrar()));
  search.addEventListener('input', pintar);
  list.addEventListener('click', (e) => { const li = e.target.closest('li'); if (li) elegir(li.dataset.cc, true); });
  // teclado: flechas para moverse, Enter para elegir, Esc para cerrar
  panel.addEventListener('keydown', (e) => {
    const items = [...list.children];
    const i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); (items[i + 1] || items[0])?.focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); (i > 0 ? items[i - 1] : search).focus(); }
    else if (e.key === 'Enter') { e.preventDefault(); const li = i >= 0 ? items[i] : items[0]; if (li) elegir(li.dataset.cc, true); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrar(); btn.focus(); }
  });
  document.addEventListener('click', (e) => { if (!panel.hidden && !box.contains(e.target)) cerrar(); });

  // si escriben el número con +código, el país se ajusta solo
  input.addEventListener('input', () => {
    input.removeAttribute('aria-invalid');
    const v = input.value.trim();
    if (v.startsWith('+')) {
      try { const n = phone.parsePhoneNumber(v); if (n && n.country && n.country !== actual) elegir(n.country, false); } catch (e) {}
    }
  });

  // lo que usa el formulario al enviar: { ok, e164, country } (el teléfono es obligatorio: vacío = no ok)
  window.bcPhone = {
    read() {
      const v = input.value.trim();
      if (!v) { input.setAttribute('aria-invalid', 'true'); return { ok: false, empty: true }; }
      try {
        const n = phone.parsePhoneNumber(v, actual);
        if (n && n.isValid()) return { ok: true, e164: n.number, country: n.country || actual };
      } catch (e) {}
      input.setAttribute('aria-invalid', 'true');
      return { ok: false };
    },
    reset() { input.value = ''; input.removeAttribute('aria-invalid'); },
  };

  document.addEventListener('langchange', armar);
  armar();
  elegir(actual, false);
})();
