/* BEN CARRILLO — home */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('#year').textContent = new Date().getFullYear();
  const t = k => (window.i18n ? i18n.t(k) : k);
  const track = (...a) => { try { window.bcTrack && window.bcTrack(...a); } catch (e) {} };
  if (window.i18n) i18n.apply();

  /* ---------- reproductor demo (content/demo.json) ---------- */
  const player = $('#player');
  const audio = $('audio', player);
  const btn = $('.player__btn', player);
  const bar = $('.player__bar', player);
  const prog = $('.player__progress', player);
  const title = $('.player__title', player);
  const time = $('.player__time', player);
  const fmt = s => isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '';
  let ready = false;

  fetch('/api/content/demo', { cache: 'no-cache' })
    .then(r => (r.ok ? r.json() : Promise.reject()))
    .catch(() => fetch('content/demo.json', { cache: 'no-cache' }).then(r => r.json()))
    .then(d => {
      // si la canción tiene nombre propio, no se traduce
      if (d.title && d.title !== 'NEW SONG') { title.removeAttribute('data-t'); title.textContent = d.title; }
      if (!d.src) throw 0;
      audio.src = d.src;
      ready = true;
    })
    .catch(() => { player.dataset.state = 'off'; });

  audio.addEventListener('error', () => {
    if (!ready) return;
    player.dataset.state = 'off';
    title.dataset.t = 'soon';
    title.textContent = t('soon');
    time.textContent = '';
  });
  // analíticas del demo: cada play, y hasta qué % llegó a escuchar (se manda al pausar o terminar)
  let maxEscuchado = 0;
  const reportarProgreso = () => { if (maxEscuchado > 0) { track('demo_progreso', title.textContent, Math.round(maxEscuchado)); maxEscuchado = 0; } };
  audio.addEventListener('play', () => { player.dataset.state = 'playing'; document.body.classList.add('player-on'); track('demo_play', title.textContent, null, true); });
  audio.addEventListener('pause', () => { player.dataset.state = 'paused'; document.body.classList.remove('player-on'); reportarProgreso(); });
  audio.addEventListener('ended', () => { player.dataset.state = 'paused'; maxEscuchado = 100; reportarProgreso(); audio.currentTime = 0; });
  audio.addEventListener('timeupdate', () => { if (audio.duration) maxEscuchado = Math.max(maxEscuchado, audio.currentTime / audio.duration * 100); });
  addEventListener('pagehide', reportarProgreso);
  audio.addEventListener('timeupdate', () => {
    const p = audio.duration ? audio.currentTime / audio.duration : 0;
    prog.style.width = `${p * 100}%`;
    bar.setAttribute('aria-valuenow', Math.round(p * 100));
    if (player.dataset.state === 'playing') time.textContent = `${fmt(audio.currentTime)} / ${fmt(audio.duration)}`;
  });

  btn.addEventListener('click', () => {
    if (player.dataset.state === 'off') return;
    audio.paused ? audio.play().catch(() => {}) : audio.pause();
  });
  const seek = e => {
    if (!audio.duration) return;
    const r = bar.getBoundingClientRect();
    audio.currentTime = Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1) * audio.duration;
  };
  bar.addEventListener('pointerdown', e => {
    if (player.dataset.state === 'off') return;
    if (audio.paused && !audio.currentTime) { audio.play().catch(() => {}); return; }
    seek(e);
    bar.setPointerCapture(e.pointerId);
    bar.onpointermove = seek;
  });
  bar.addEventListener('pointerup', () => { bar.onpointermove = null; });
  bar.addEventListener('keydown', e => {
    if (!audio.duration) return;
    if (e.key === 'ArrowRight') audio.currentTime += 5;
    if (e.key === 'ArrowLeft') audio.currentTime -= 5;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); btn.click(); }
  });

  /* ---------- ventanas ---------- */
  let z = 60;
  const open = win => {
    win.hidden = false;
    win.style.zIndex = ++z;
    win.classList.remove('pop'); void win.offsetWidth; win.classList.add('pop');
    $('input, a, button:not(.win__close)', $('.win__body', win))?.focus({ preventScroll: true });
    window.bcSection && window.bcSection.open('ventana-' + win.id.replace('win-', ''));
  };
  const close = win => { win.hidden = true; window.bcSection && window.bcSection.close('ventana-' + win.id.replace('win-', '')); };

  $$('[data-open]').forEach(t => t.addEventListener('click', () => {
    const w = document.getElementById(t.dataset.open);
    w.hidden ? open(w) : close(w);
  }));
  $$('.win').forEach(win => {
    $('.win__close', win).addEventListener('click', () => close(win));
    win.addEventListener('pointerdown', () => { win.style.zIndex = ++z; });

    // arrastrar desde la barra
    const head = $('.win__bar', win);
    head.addEventListener('pointerdown', e => {
      if (e.target.closest('.win__close')) return;
      const r = win.getBoundingClientRect();
      const dx = e.clientX - r.left, dy = e.clientY - r.top;
      head.setPointerCapture(e.pointerId);
      head.onpointermove = m => {
        const x = Math.min(Math.max(m.clientX - dx, -r.width + 80), innerWidth - 80);
        const y = Math.min(Math.max(m.clientY - dy, 0), innerHeight - 30);
        Object.assign(win.style, { left: `${x}px`, top: `${y}px`, transform: 'none' });
      };
    });
    head.addEventListener('pointerup', () => { head.onpointermove = null; });
  });
  // bencarrillo.com/#mailing-list abre la ventana directo (lo usa la tienda cuando algo se agota)
  if (location.hash === '#mailing-list') open($('#win-mail'));

  // tocar el fondo (fuera de cualquier ventana) cierra las ventanas abiertas
  document.addEventListener('pointerdown', e => {
    if (e.target.closest('.win, [data-open], #music-tile, .falling-pivot')) return;
    $$('.win:not([hidden])').forEach(close);
  });

  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const top = $$('.win:not([hidden])').sort((a, b) => b.style.zIndex - a.style.zIndex)[0];
    if (top) close(top);
  });

  /* ---------- mailing list ---------- */
  const form = $('#mail-form');
  const msg = $('.form__msg', form);
  // GRACIAS + el gato, solos en la pantalla (sin ventana). El gato crece mientras corre su GIF
  // (3,1 s) y, cuando termina, desaparecen los dos.
  const DURACION_GATO = 3140;
  function mostrarGracias() {
    // 1) donde dice BEN CARRILLO, ahora dice GRACIAS (misma posición y tamaño)
    const logo = $('.name__logo');
    const original = { src: logo.getAttribute('src'), w: logo.getAttribute('width'), h: logo.getAttribute('height') };
    logo.src = 'assets/images/home/gracias.webp';
    logo.setAttribute('width', '666'); logo.setAttribute('height', '258');
    document.body.classList.add('gracias-on');
    if (!reduced) logo.animate([{ transform: 'scale(0) rotate(-12deg)' }, { transform: 'scale(1.12) rotate(3deg)', offset: .6 }, { transform: 'scale(1) rotate(-2deg)' }], { duration: 600, easing: 'cubic-bezier(.3,1.4,.6,1)' });

    // 2) después de GRACIAS, el gato sale pequeñito en el centro y crece hasta tapar toda la pantalla
    const capa = document.createElement('div');
    capa.className = 'gracias-show';
    capa.innerHTML = '<img class="gracias-show__gato" alt="" width="400" height="225">';
    const gato = capa.querySelector('.gracias-show__gato');
    let empezo = false, cargado = false, listoTexto = false;
    const empezar = () => {
      if (empezo || !cargado || !listoTexto) return;
      empezo = true;
      // el gato tapa TODA la pantalla (GRACIAS queda debajo)
      Object.assign(gato.style, { left: '0', top: '0', width: '100vw', height: '100vh', objectFit: 'cover' });
      document.body.appendChild(capa);
      if (!reduced) gato.animate([{ transform: 'scale(.06)' }, { transform: 'scale(1)' }], { duration: 600, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' });
      // 3) cuando termina el GIF, desaparece el gato y vuelve BEN CARRILLO
      setTimeout(() => {
        capa.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).onfinish = () => {
          capa.remove();
          logo.src = original.src; logo.setAttribute('width', original.w); logo.setAttribute('height', original.h);
          document.body.classList.remove('gracias-on');
        };
      }, DURACION_GATO);
    };
    const yaCargo = () => { cargado = true; empezar(); };
    gato.addEventListener('load', yaCargo, { once: true });
    gato.addEventListener('error', yaCargo, { once: true });
    // ?t= hace que el GIF arranque desde el primer cuadro cada vez
    gato.src = 'assets/images/home/gracias-gato.webp?t=' + Date.now();
    setTimeout(() => { listoTexto = true; empezar(); }, reduced ? 0 : 620);   // primero se ve GRACIAS (después de su "pop")
    setTimeout(yaCargo, 2500);   // por si la imagen tarda demasiado en cargar
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const email = form.email;
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim());
    email.setAttribute('aria-invalid', ok ? 'false' : 'true');
    if (!ok) { msg.textContent = t('checkEmail'); email.focus(); return; }
    // todos los campos son obligatorios: correo, ubicación y teléfono
    const lugar = form.location.value.trim();
    form.location.setAttribute('aria-invalid', lugar.length >= 2 ? 'false' : 'true');
    if (lugar.length < 2) { msg.textContent = t('checkLocation'); form.location.focus(); return; }
    const tel = window.bcPhone ? window.bcPhone.read() : { ok: !!form.phone.value.trim(), e164: form.phone.value.trim(), country: '' };
    if (!tel.ok) { msg.textContent = t('phoneInvalid'); form.phone.focus(); return; }

    msg.textContent = t('sending');
    try {
      const res = await fetch('/api/subscribers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          email: email.value.trim(), location: form.location.value.trim(),
          phone: tel.e164, phoneCountry: tel.country,
          lang: window.i18n ? i18n.lang.code : document.documentElement.lang,
          origin: window.bcOrigen || '', visitanteId: window.bcVisitor || '',
          website: form.website ? form.website.value : '',
        }),
      });
      if (!res.ok) throw 0;
      form.reset();
      window.bcPhone && window.bcPhone.reset();
      msg.textContent = '';
      close($('#win-mail'));
      mostrarGracias();
    } catch {
      msg.textContent = t('failed');
    }
  });

  /* ---------- idiomas ---------- */
  if (window.i18n) {
    const mk = l => `<button type="button" class="lang${l === i18n.lang ? ' on' : ''}" data-lang="${l.code}">${l.name}</button>`;
    const fill = () => {
      $('#lang-main').innerHTML = i18n.LANGS.filter(l => l.main).map(mk).join('');
      $('#lang-weird').innerHTML = i18n.LANGS.filter(l => !l.main).map(mk).join('');
    };
    fill();
    const choose = l => {
      i18n.apply(l);
      track('idioma', l.code, null, true);
      fill();
      close($('#win-lang'));
      if (reduced) return;
      // transición de PowerPoint en toda la página + el nombre del idioma en WordArt
      $$('.tile__label, .name a').forEach((el, i) => { el.classList.remove('ppt-fly'); void el.offsetWidth; setTimeout(() => el.classList.add('ppt-fly'), i * 90); setTimeout(() => el.classList.remove('ppt-fly'), 900 + i * 90); });
      const w = document.createElement('div');
      w.className = 'wordart wordart--center';
      w.textContent = l.name;
      document.body.appendChild(w);
      w.animate([{ transform: 'translate(-50%,-50%) scale(0) rotate(-30deg)' }, { transform: 'translate(-50%,-50%) scale(1.2) rotate(5deg)', offset: .3 }, { transform: 'translate(-50%,-50%) scale(1) rotate(-3deg)', offset: .7 }, { transform: 'translate(-50%,-50%) scale(1) rotate(-3deg)', opacity: 0 }],
        { duration: 1600, easing: 'steps(10)' }).onfinish = () => w.remove();
    };
    $('#win-lang').addEventListener('click', e => {
      const b = e.target.closest('[data-lang]');
      if (b) choose(i18n.byCode(b.dataset.lang));
    });
    $('#lang-random').addEventListener('click', () => {
      const weird = i18n.LANGS.filter(l => !l.main && l !== i18n.lang);
      choose(weird[Math.floor(Math.random() * weird.length)]);
    });
  }

  /* ---------- Discord: se mueve como el logo del DVD y cambia de color en cada rebote. Solo, nunca toca una esquina.
                Si alguien lo arrastra a una esquina, el sitio tiembla; al soltarlo, explota y se puede rearmar a mano. ---------- */
  const dc = $('#discord');
  {
    const SPEED = 2.4;                          // px por cuadro, en diagonal como el DVD
    const AVOID = 60;                           // distancia a la que esquiva las esquinas
    let x = Math.random() * (innerWidth - 220) + 10, y = innerHeight * .4;
    let dx = Math.random() < .5 ? 1 : -1, dy = 1;
    let drag = null, hover = false, busy = false, last = performance.now();
    const sizeW = () => dc.offsetWidth, sizeH = () => dc.offsetHeight;
    const place = () => { dc.style.transform = `translate(${x}px, ${y}px)`; };
    const COLORS = ['01_rojo', '02_naranja', '03_amarillo', '04_verde', '05_cian', '06_azul', '07_morado', '08_rosa']
      .map(c => `assets/images/discord/discord_${c}.png`);
    COLORS.forEach(src => { const i = new Image(); i.src = src; });
    const logo = $('img', dc);
    let color = 5;
    const recolor = () => {
      let n; do { n = Math.floor(Math.random() * COLORS.length); } while (n === color);
      color = n; logo.src = COLORS[n];
    };
    // ¿está metido en una esquina? (devuelve cuál o null)
    const inCorner = () => {
      const W = innerWidth - sizeW(), H = innerHeight - sizeH(), m = 6;
      const left = x <= m, right = x >= W - m, top = y <= m, bottom = y >= H - m;
      if ((left || right) && (top || bottom)) return { x: left ? 0 : innerWidth, y: top ? 0 : innerHeight };
      return null;
    };

    dc.addEventListener('pointerenter', () => hover = true);
    dc.addEventListener('pointerleave', () => hover = false);
    dc.addEventListener('dragstart', e => e.preventDefault());

    dc.addEventListener('pointerdown', e => {
      if (busy) return;
      e.preventDefault();
      try { dc.setPointerCapture(e.pointerId); } catch {}
      drag = { ox: e.clientX - x, oy: e.clientY - y, moved: 0, hist: [{ x: e.clientX, y: e.clientY }] };
      dc.classList.add('grabbed');
    });
    dc.addEventListener('pointermove', e => {
      if (!drag) return;
      const nx = e.clientX - drag.ox, ny = e.clientY - drag.oy;
      drag.moved += Math.hypot(nx - x, ny - y);
      x = Math.min(Math.max(nx, 0), innerWidth - sizeW()); y = Math.min(Math.max(ny, 0), innerHeight - sizeH());
      drag.hist.push({ x: e.clientX, y: e.clientY }); if (drag.hist.length > 5) drag.hist.shift();
      if (drag.moved > 400) dc.classList.add('shaken');
      // metido a la fuerza en una esquina: todo el sitio tiembla
      const c = !document.documentElement.classList.contains('wrecked') && inCorner();
      document.documentElement.classList.toggle('quake', !!c);
      dc.classList.toggle('critical', !!c);
      place();
    });
    const release = () => {
      if (!drag) return;
      const d = drag; drag = null;
      dc.classList.remove('grabbed', 'shaken', 'critical');
      document.documentElement.classList.remove('quake');
      const c = inCorner();
      if (c && d.moved > 8 && !document.documentElement.classList.contains('wrecked')) { explode(c); return; }
      if (d.moved < 8) { track('click', 'discord', null, true); window.open(dc.href, '_blank', 'noopener'); return; }   // fue un clic: abre Discord
      const a = d.hist[0], b = d.hist[d.hist.length - 1];
      if (Math.abs(b.x - a.x) > 2) dx = Math.sign(b.x - a.x);
      if (Math.abs(b.y - a.y) > 2) dy = Math.sign(b.y - a.y);
    };
    dc.addEventListener('pointerup', release);
    dc.addEventListener('pointercancel', release);
    dc.addEventListener('click', e => e.preventDefault());
    dc.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); track('click', 'discord', null, true); window.open(dc.href, '_blank', 'noopener'); } });

    /* ---------- la explosión: estallido blanco, todo vuela en pedazos (letras incluidas), en el suelo se rearma
                  en piezas sueltas que se pueden arrastrar y pegar donde uno quiera ---------- */
    const html = document.documentElement;
    const PIECES = '.lang-btn, .name, .player, .tile, .ticker, .foot';
    const loose = new Map();                       // pieza → { dx, dy, rot }
    const isMobile = () => matchMedia('(pointer: coarse)').matches || innerWidth <= 760;
    let mobileRestore = null;                      // en celular: arma todo otra vez
    const setT = (el, s) => { el.style.transform = `translate(${s.dx}px, ${s.dy}px) rotate(${s.rot}deg)`; };
    const resetBtn = $('#reset-site');

    function starBurst(c) {
      const star = document.createElement('div');
      star.className = 'star';
      Object.assign(star.style, { left: c.x + 'px', top: c.y + 'px' });
      document.body.appendChild(star);
      star.animate([
        { transform: 'translate(-50%,-50%) scale(.02) rotate(0deg)', opacity: 1 },
        { transform: 'translate(-50%,-50%) scale(1) rotate(8deg)', opacity: 1, offset: .2 },
        { transform: 'translate(-50%,-50%) scale(1.5) rotate(14deg)', opacity: 0 }
      ], { duration: 900, easing: 'cubic-bezier(.1,.8,.3,1)' }).onfinish = () => star.remove();
      const flash = document.createElement('div');
      flash.className = 'flash';
      document.body.appendChild(flash);
      flash.animate([{ opacity: 0 }, { opacity: 1, offset: .08 }, { opacity: 0 }], { duration: 700, easing: 'ease-out' }).onfinish = () => flash.remove();
    }

    // cada letra visible de una pieza se vuelve un escombro
    function letters(el, owner, bits) {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      let n;
      while ((n = walker.nextNode())) {
        const p = n.parentElement;
        if (!p || p.closest('[hidden]')) continue;
        const cs = getComputedStyle(p);
        if (cs.visibility === 'hidden' || cs.opacity === '0') continue;
        for (let i = 0; i < n.length; i++) {
          if (!n.data[i].trim()) continue;
          range.setStart(n, i); range.setEnd(n, i + 1);
          const rr = range.getBoundingClientRect();
          if (!rr.width || rr.right < 0 || rr.left > innerWidth || rr.bottom < 0 || rr.top > innerHeight) continue;
          if (bits.length > 420) return;
          const s = document.createElement('span');
          s.className = 'bit bit--char';
          s.textContent = n.data[i];
          Object.assign(s.style, { left: rr.left + 'px', top: rr.top + 'px', fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontWeight: cs.fontWeight, color: cs.color });
          bits.push({ node: s, x: rr.left, y: rr.top, w: rr.width, h: rr.height, owner });
        }
      }
    }
    // las imágenes se rompen en triángulos; cada pedazo es su propio cuadrito (para que choque con su tamaño real)
    function imageShards(el, owner, bits) {
      el.querySelectorAll('img').forEach(img => {
        const r = img.getBoundingClientRect();
        if (!r.width) return;
        const src = img.currentSrc || img.src;
        const cx = 30 + Math.random() * 40, cy = 30 + Math.random() * 40;
        const ring = [[0,0],[33,0],[66,0],[100,0],[100,33],[100,66],[100,100],[66,100],[33,100],[0,100],[0,66],[0,33]]
          .map(([a, b]) => [Math.min(Math.max(a + Math.random() * 10 - 5, 0), 100), Math.min(Math.max(b + Math.random() * 10 - 5, 0), 100)]);
        ring.forEach((p, i) => {
          const q = ring[(i + 1) % ring.length];
          const xs = [cx, p[0], q[0]], ys = [cy, p[1], q[1]];
          const bx = Math.min(...xs), by = Math.min(...ys), bw = Math.max(Math.max(...xs) - bx, 1), bh = Math.max(Math.max(...ys) - by, 1);
          const pt = (u, v) => `${((u - bx) / bw * 100).toFixed(1)}% ${((v - by) / bh * 100).toFixed(1)}%`;
          const d = document.createElement('div');
          d.className = 'bit';
          const w = r.width * bw / 100, h = r.height * bh / 100;
          const left = r.left + r.width * bx / 100, top = r.top + r.height * by / 100;
          Object.assign(d.style, { width: w + 'px', height: h + 'px',
            backgroundImage: `url("${src}")`, backgroundSize: `${r.width}px ${r.height}px`, backgroundPosition: `${-(left - r.left)}px ${-(top - r.top)}px`,
            clipPath: `polygon(${pt(cx, cy)}, ${pt(p[0], p[1])}, ${pt(q[0], q[1])})` });
          bits.push({ node: d, x: left, y: top, w, h, owner });
        });
      });
    }
    // escombro suelto que sale de la esquina
    function rubble(c, bits) {
      for (let i = 0; i < 150; i++) {
        const d = document.createElement('div');
        d.className = 'bit';
        const w = 2 + Math.random() * 10, h = w * (.3 + Math.random() * .9);
        Object.assign(d.style, { width: w + 'px', height: h + 'px',
          background: ['#000', '#222', '#555', '#888', '#bbb', '#fff'][Math.floor(Math.random() * 6)], outline: '1px solid rgba(0,0,0,.12)' });
        bits.push({ node: d, x: c.x - w / 2, y: c.y - h / 2, w, h, owner: -1, junk: true });
      }
    }

    /* física de los escombros: gravedad (hacia abajo, o hacia donde se incline el celular), rebotan en las paredes y se quedan quietos */
    const G = 2600;
    function launch(b, c) {
      document.body.appendChild(b.node);
      const bx = b.x + b.w / 2, by = b.y + b.h / 2;
      let ux = bx - c.x, uy = by - c.y;
      const d = Math.hypot(ux, uy) || 1;
      ux /= d; uy /= d;
      // un poco de desorden en la dirección
      const spread = (Math.random() * 2 - 1) * .7;
      const cs = Math.cos(spread), sn = Math.sin(spread);
      [ux, uy] = [ux * cs - uy * sn, ux * sn + uy * cs];
      const speed = (b.junk ? 1600 + Math.random() * 2600 : 900 + 2600 / (1 + d / 320)) * (.6 + Math.random() * .8);
      b.vx = ux * speed;
      b.vy = uy * speed - (300 + Math.random() * 900);           // todo salta para arriba también
      b.rot = 0;
      b.vr = (Math.random() * 2 - 1) * (b.junk ? 1400 : 900);
      b.rest = 0;
    }
    function stepBit(b, dt, W, H, gx = 0, gy = 1) {
      b.vx += G * gx * dt; b.vy += G * gy * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt;
      let pressed = false;
      // choque con una pared: si la gravedad empuja contra ella, rebota cada vez menos y se asienta; si no, solo rebota
      const wall = (lowSide, axis) => {
        const v = axis === 'x' ? 'vx' : 'vy', o = axis === 'x' ? 'vy' : 'vx', g = axis === 'x' ? gx : gy;
        const press = lowSide ? g < -.15 : g > .15;
        const into = lowSide ? -b[v] : b[v];
        if (press && into <= 140) { b[v] = 0; b[o] *= Math.pow(.02, dt); b.vr *= Math.pow(.01, dt); pressed = true; }
        else if (press) { b[v] = -b[v] * .42; b[o] *= .78; b.vr *= .6; }
        else { b[v] = (lowSide ? 1 : -1) * Math.abs(b[v]) * (axis === 'x' ? .55 : .5); if (axis === 'x') b.vr *= -.7; }
      };
      if (b.x < 0) { b.x = 0; wall(true, 'x'); }
      if (b.x + b.w > W) { b.x = W - b.w; wall(false, 'x'); }
      if (b.y < 0) { b.y = 0; wall(true, 'y'); }
      if (b.y + b.h > H) { b.y = H - b.h; wall(false, 'y'); }
      const still = Math.hypot(b.vx, b.vy) < 8 && (pressed || Math.hypot(gx, gy) < .15);
      b.rest = still ? b.rest + dt : 0;
      b.node.style.transform = `translate(${b.x}px, ${b.y}px) rotate(${b.rot}deg)`;
    }

    function explode(c) {
      busy = true;
      html.classList.add('wrecked');
      track('explosion', (c.y === 0 ? 'arriba' : 'abajo') + '-' + (c.x === 0 ? 'izquierda' : 'derecha'), null, true);
      // iPhone pide permiso para leer el movimiento (se pide aquí porque viene de soltar el dedo)
      if (isMobile()) {
        if (window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission === 'function') DeviceMotionEvent.requestPermission().catch(() => {});
        if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') DeviceOrientationEvent.requestPermission().catch(() => {});
      }
      starBurst(c);
      const parts = $$(PIECES);
      const rects = parts.map(el => el.getBoundingClientRect());
      const bits = [];
      parts.forEach((el, i) => { letters(el, i, bits); imageShards(el, i, bits); });
      rubble(c, bits);
      parts.forEach(el => el.classList.add('blown'));
      bits.forEach(b => { b.ox = b.x; b.oy = b.y; b.node.style.left = '0px'; b.node.style.top = '0px'; launch(b, c); });

      // el Discord sale disparado de la esquina y sigue rebotando
      dx = c.x === 0 ? 1 : -1; dy = c.y === 0 ? 1 : -1;
      x = Math.min(Math.max(x + dx * 40, 0), innerWidth - sizeW());
      y = Math.min(Math.max(y + dy * 40, 0), innerHeight - sizeH());
      place();
      document.body.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${-dx * 14}px, ${-dy * 10}px)` }, { transform: `translate(${dx * 9}px, ${dy * 7}px)` }, { transform: `translate(${-dx * 4}px, ${-dy * 3}px)` }, { transform: 'translate(0,0)' }], { duration: 420 });

      // 1) escombros volando hasta que todo se calma (o máx. 4.5 s)
      let lastT = performance.now(), t = 0;
      const W = innerWidth, H = innerHeight;
      const tick = now => {
        const dt = Math.min((now - lastT) / 1000, 1 / 30); lastT = now; t += dt;
        const sub = 3, h = dt / sub;
        let calm = 0;
        for (const b of bits) { for (let k = 0; k < sub; k++) stepBit(b, h, W, H); if (b.rest > .25) calm++; }
        if (t < 4.5 && calm < bits.length * .97) requestAnimationFrame(tick);
        else if (isMobile()) mobileWreck();
        else gather();
      };
      requestAnimationFrame(tick);

      // 2b) en celular: se quedan solo los escombros y se portan como agua: caen hacia donde se incline el celular
      //     (si se voltea, todo se va al otro lado). Agitar suave los sacude; agitar fuerte arma todo otra vez.
      function mobileWreck() {
        let running = false, lastT2 = 0, lastA = null, strong = [];
        let gx = 0, gy = 1;                        // hacia dónde jala la gravedad en la pantalla
        const loop = now => {
          const dt = Math.min((now - lastT2) / 1000, 1 / 30); lastT2 = now;
          const thick = Math.pow(.45, dt);         // un poco de "agua": frena el movimiento suave
          let moving = 0;
          for (const b of bits) {
            if (!b.node.isConnected) continue;
            for (let k = 0; k < 2; k++) stepBit(b, dt / 2, innerWidth, innerHeight, gx, gy);
            b.vx *= thick; b.vy *= thick;
            if (b.rest < .25) moving++;
          }
          if (moving && mobileRestore) requestAnimationFrame(loop); else running = false;
        };
        // inclinación del celular → gravedad en la pantalla (también si está en horizontal)
        const onTilt = e => {
          if (e.beta == null || e.gamma == null) return;
          const be = e.beta * Math.PI / 180, ga = e.gamma * Math.PI / 180;
          const x = Math.sin(ga) * Math.cos(be), y = Math.sin(be);
          const ang = ((screen.orientation && screen.orientation.angle) ?? window.orientation ?? 0) * Math.PI / 180;
          const nx = x * Math.cos(ang) + y * Math.sin(ang), ny = -x * Math.sin(ang) + y * Math.cos(ang);
          if (Math.hypot(nx - gx, ny - gy) > .04) {
            gx = nx; gy = ny;
            for (const b of bits) b.rest = 0;
            wake();
          }
        };
        addEventListener('deviceorientation', onTilt);
        // mensajito discreto en medio
        const hint = document.createElement('p');
        hint.className = 'shake-hint';
        hint.dataset.t = 'shake';
        hint.textContent = window.i18n ? i18n.t('shake') : 'shake it';
        document.body.appendChild(hint);
        const wake = () => { if (!running) { running = true; lastT2 = performance.now(); requestAnimationFrame(loop); } };
        const onMotion = e => {
          const a = e.accelerationIncludingGravity || e.acceleration;
          if (!a || a.x == null) return;
          if (lastA) {
            const d = Math.hypot(a.x - lastA.x, a.y - lastA.y, (a.z || 0) - (lastA.z || 0));
            if (d > 3.5) {
              // los escombros brincan según qué tan fuerte se agita
              const k = Math.min(d, 40);
              for (const b of bits) {
                b.vx += (Math.random() - .5) * k * 70 - (a.x - lastA.x) * 25;
                b.vy -= Math.random() * k * 60;
                b.vr += (Math.random() - .5) * k * 40;
                b.rest = 0;
              }
              wake();
            }
            if (d > 22) {                       // agitada fuerte (varias seguidas): se arma solo
              const now = performance.now();
              strong = strong.filter(t => now - t < 900); strong.push(now);
              if (strong.length >= 3 && mobileRestore) mobileRestore('agitar');
            }
          }
          lastA = { x: a.x, y: a.y, z: a.z };
        };
        addEventListener('devicemotion', onMotion);

        // todo vuelve "por arte de magia": cada pedazo regresa a donde estaba y el sitio aparece
        mobileRestore = (como = 'boton') => {
          mobileRestore = null;
          track('explosion_restaurada', como, null, true);
          removeEventListener('devicemotion', onMotion);
          removeEventListener('deviceorientation', onTilt);
          hint.classList.add('bye'); setTimeout(() => hint.remove(), 400);
          resetBtn.hidden = true;
          let left = 0;
          bits.forEach(b => {
            if (!b.node.isConnected) return;
            left++;
            const fromX = b.x, fromY = b.y, fromR = b.rot;
            const delay = Math.random() * 500, dur = 600 + Math.random() * 500;
            const isJunk = b.owner < 0;
            setTimeout(() => {
              const t0 = performance.now();
              const mv = now => {
                const p = Math.min((now - t0) / dur, 1);
                const e = 1 - Math.pow(1 - p, 3);
                const tx = isJunk ? fromX : b.ox, ty = isJunk ? fromY : b.oy;
                b.node.style.transform = `translate(${fromX + (tx - fromX) * e}px, ${fromY + (ty - fromY) * e}px) rotate(${fromR * (1 - e)}deg)`;
                if (isJunk) b.node.style.opacity = String(1 - e);
                if (p < 1) requestAnimationFrame(mv);
                else if (--left === 0) finish();
              };
              requestAnimationFrame(mv);
            }, delay);
          });
          const finish = () => {
            parts.forEach(el => { el.classList.remove('blown'); el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); });
            setTimeout(() => bits.forEach(b => b.node.remove()), 120);
            html.classList.remove('wrecked');
            busy = false;
          };
          if (!left) finish();
        };
        resetBtn.hidden = false;
        busy = false;
      }

      // 2) poco a poco los pedazos de cada sección se van juntando y la sección se vuelve a formar, tirada en el suelo
      function gather() {
        const order = parts.map((_, i) => i).sort(() => Math.random() - .5);
        const slot = innerWidth / parts.length;
        const goal = new Map();
        order.forEach((i, k) => {
          const el = parts[i], r = rects[i];
          const wide = r.width > innerWidth * .6;
          const tx = wide ? r.left : Math.min(Math.max(k * slot + Math.random() * slot * .5, 8), innerWidth - r.width - 8);
          const ty = innerHeight - r.height - 6 - Math.random() * 40;
          const s = { dx: tx - r.left, dy: ty - r.top, rot: (Math.random() * 2 - 1) * (wide ? 2 : 9) };
          loose.set(el, s);
          setT(el, s);
          el.style.opacity = '0';
          el.classList.remove('blown');
          el.classList.add('loose');
          el.style.zIndex = 30 + k;
          goal.set(i, { x: tx + r.width / 2, y: ty + r.height / 2, total: 0, got: 0 });
        });
        bits.forEach(b => {
          if (b.owner < 0) {          // el escombro se queda tirado un rato y se desvanece
            b.node.animate([{ opacity: 1 }, { opacity: 1, offset: .7 }, { opacity: 0 }], { duration: 6000, fill: 'forwards' }).onfinish = () => b.node.remove();
            return;
          }
          goal.get(b.owner).total++;
          // cada pedazo arranca a su tiempo y se arrastra hacia su sección
          const g = goal.get(b.owner);
          const delay = Math.random() * 1800;
          const dur = 700 + Math.random() * 900;
          const fromX = b.x, fromY = b.y, fromR = b.rot;
          const toX = g.x - b.w / 2 + (Math.random() * 30 - 15), toY = g.y - b.h / 2 + (Math.random() * 16 - 8);
          const hop = 30 + Math.random() * 80;
          setTimeout(() => {
            const t0 = performance.now();
            const move = now => {
              const p = Math.min((now - t0) / dur, 1);
              const e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
              const xx = fromX + (toX - fromX) * e, yy = fromY + (toY - fromY) * e - Math.sin(Math.PI * e) * hop;
              b.node.style.transform = `translate(${xx}px, ${yy}px) rotate(${fromR * (1 - e)}deg) scale(${1 - .5 * e})`;
              b.node.style.opacity = String(1 - Math.max(0, (e - .75) / .25));
              if (p < 1) requestAnimationFrame(move);
              else {
                b.node.remove();
                g.got++;
                parts[b.owner].style.opacity = String(Math.min(1, .15 + .85 * g.got / g.total));
              }
            };
            requestAnimationFrame(move);
          }, delay);
        });
        // secciones sin pedazos (por si acaso) aparecen igual
        goal.forEach((g, i) => { if (!g.total) parts[i].style.opacity = '1'; });
        setTimeout(() => {
          parts.forEach(el => { el.style.opacity = ''; });
          html.classList.add('rebuilt');
          resetBtn.hidden = false;
          busy = false;
          rearrangeHint = document.createElement('p');
          rearrangeHint.className = 'rearrange-hint';
          rearrangeHint.dataset.t = 'rearrange';
          rearrangeHint.textContent = window.i18n ? i18n.t('rearrange') : 'put it back yourself';
          document.body.appendChild(rearrangeHint);
        }, 3600);
      }
    }

    let rearrangeHint = null;

    /* BEN CARRILLO nunca queda bien puesto: al soltarlo, la B se vuelve un clavo; el letrero se ladea poquito,
       se suelta y cae como palo, balanceándose de un lado a otro hasta quedar colgando de la B */
    let swingStop = null;
    function swing(el, s) {
      if (reduced) return;
      const a = $('a', el), txt = a && a.firstChild;
      if (!txt || txt.nodeType !== 3) return;
      const range = document.createRange();
      range.setStart(txt, 0); range.setEnd(txt, 1);
      const rb = range.getBoundingClientRect(), re = el.getBoundingClientRect();
      el.style.transformOrigin = `${rb.left + rb.width / 2 - re.left}px ${rb.top + rb.height / 2 - re.top}px`;
      const word = a.getBoundingClientRect().right - rb.left;              // largo del "palo"
      const K = Math.min(9, 3 * 2600 / (2 * Math.max(word, 120)));         // qué tan rápido cae (más largo = más lento)
      const DAMP = .75;
      let th = 0, w = 0, t0 = performance.now(), last = t0, raf;
      const tick = now => {
        const dt = Math.min((now - last) / 1000, 1 / 30); last = now;
        const age = now - t0;
        if (age < 900) {                                                   // cruje: tiembla un poquito antes de soltarse
          th = Math.sin(age / 900 * Math.PI * 3) * 2.5 * (age / 900) + age / 900 * 4;
          w = age > 850 ? .4 : 0;
        } else {
          for (let k = 0; k < 4; k++) {
            const h = dt / 4, rad = th * Math.PI / 180;
            w += (K * Math.cos(rad) - DAMP * w) * h;
            th += w * 180 / Math.PI * h;
          }
        }
        s.rot = th;
        setT(el, s);
        if (age > 900 && Math.abs(w) < .02 && Math.abs(th - 90) < .4) { s.rot = 90; setT(el, s); swingStop = null; return; }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      swingStop = () => { cancelAnimationFrame(raf); swingStop = null; };
    }

    // arrastrar y pegar cada pieza donde uno quiera
    let held = null, swallowClick = false;
    document.addEventListener('pointerdown', e => {
      if (!html.classList.contains('rebuilt')) return;
      const el = e.target.closest('.loose');
      if (!el || e.target.closest('#discord')) return;
      if (swingStop && el.classList.contains('name')) swingStop();
      const s = loose.get(el);
      held = { el, s, sx: e.clientX, sy: e.clientY, dx0: s.dx, dy0: s.dy, moved: false, id: e.pointerId };
    });
    document.addEventListener('pointermove', e => {
      if (!held || e.pointerId !== held.id) return;
      const mx = e.clientX - held.sx, my = e.clientY - held.sy;
      if (!held.moved && Math.hypot(mx, my) < 6) return;
      if (!held.moved) {
        held.moved = true;
        held.el.classList.add('held');
        held.el.style.zIndex = 200;
        held.s.rot = 0;
        held.el.style.transformOrigin = '';
      }
      e.preventDefault();
      held.s.dx = held.dx0 + mx; held.s.dy = held.dy0 + my;
      setT(held.el, held.s);
    }, { passive: false });
    const drop = () => {
      if (!held) return;
      if (held.moved) {
        held.el.classList.remove('held');
        held.el.style.zIndex = 40 + Math.floor(Math.random() * 20);
        swallowClick = true;           // soltar no cuenta como clic (no abre links)
        setTimeout(() => { swallowClick = false; }, 0);
        if (held.el.classList.contains('name')) swing(held.el, held.s);
      }
      held = null;
    };
    document.addEventListener('pointerup', drop);
    document.addEventListener('pointercancel', drop);
    document.addEventListener('click', e => { if (swallowClick) { e.preventDefault(); e.stopPropagation(); swallowClick = false; } }, true);
    document.addEventListener('dragstart', e => { if (html.classList.contains('rebuilt')) e.preventDefault(); });

    // botón de restablecer: todo vuelve a su lugar
    resetBtn.addEventListener('click', () => {
      if (mobileRestore) { mobileRestore('boton'); return; }
      track('explosion_restaurada', 'boton', null, true);
      if (swingStop) swingStop();
      if (rearrangeHint) { rearrangeHint.remove(); rearrangeHint = null; }
      loose.forEach((s, el) => {
        el.animate([{ transform: el.style.transform }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.4,0,.2,1)' });
        el.style.transform = ''; el.style.zIndex = ''; el.style.transformOrigin = '';
        el.classList.remove('loose', 'held');
      });
      loose.clear();
      html.classList.remove('rebuilt', 'wrecked');
      resetBtn.hidden = true;
    });

    const step = now => {
      const dt = Math.min((now - last) / 16.7, 3); last = now;
      if (!drag && !(hover && !reduced) && !document.hidden && !reduced) {
        const W = innerWidth - sizeW(), H = innerHeight - sizeH();
        x += dx * SPEED * dt; y += dy * SPEED * dt;
        let hit = false;
        if (x <= 0) { x = 0; dx = 1; hit = true; }
        if (x >= W) { x = W; dx = -1; hit = true; }
        if (y <= 0) { y = 0; dy = 1; hit = true; }
        if (y >= H) { y = H; dy = -1; hit = true; }
        // solo nunca llega a una esquina: si va directo a una, rebota antes en la otra pared
        const nearX = (dx < 0 && x < AVOID) || (dx > 0 && x > W - AVOID);
        const nearY = (dy < 0 && y < AVOID) || (dy > 0 && y > H - AVOID);
        if (nearX && nearY) {
          if (Math.min(x, W - x) < Math.min(y, H - y)) dy = -dy; else dx = -dx;
          hit = true;
        }
        if (hit) recolor();
        place();
      }
      requestAnimationFrame(step);
    };
    if (reduced) { x = 16; y = innerHeight - 100; }
    place();
    requestAnimationFrame(step);
  }

  /* ---------- MUSIC: el álbum cae sobre la palabra inclinada, se resbala un poco, cae al suelo y se quiebra ---------- */
  const musicTile = $('#music-tile');
  const winMusic = $('#win-music');
  let breaking = false;
  musicTile.addEventListener('click', async () => {
    if (!winMusic.hidden) { close(winMusic); return; }
    if (reduced || breaking) { open(winMusic); return; }
    breaking = true;
    const sleeve = $('.sleeve', musicTile);
    const r = sleeve.getBoundingClientRect();
    const src = sleeve.currentSrc || sleeve.src;
    const s = r.width, sh = r.height, h = s / 2, hh = sh / 2;   // ancho y alto (la bocina no es cuadrada)

    // la rampa: la parte de arriba de las letras, inclinada como la palabra
    const label = $('.tile__label', musicTile);
    const lb = label.getBoundingClientRect();
    const fs = parseFloat(getComputedStyle(label).fontSize);
    // la inclinación de la palabra decide hacia dónde se resbala (en celular va al revés para no salirse de la pantalla)
    const lm = new DOMMatrix(getComputedStyle(label).transform);
    const sg = Math.atan2(lm.b, lm.a) < 0 ? -1 : 1;
    const tilt = 15 * sg, rad = tilt * Math.PI / 180, cos = Math.cos(rad), sin = Math.sin(rad);
    const w = label.offsetWidth;
    const lc = { x: lb.left + lb.width / 2, y: lb.top + lb.height / 2 };
    const topLocal = -fs * .36;
    const E = { x: lc.x + (sg * w / 2) * cos - topLocal * sin, y: lc.y + (sg * w / 2) * sin + topLocal * cos };   // orilla de abajo

    const pivot = document.createElement('div');
    pivot.className = 'falling-pivot';
    Object.assign(pivot.style, { left: E.x + 'px', top: E.y + 'px' });
    const img = document.createElement('img');
    img.src = src; img.alt = ''; img.className = 'falling';
    const startX = sg > 0 ? -s * .8 : -s * .2;      // cae casi en la orilla…
    const endX = sg > 0 ? -s * .46 : -s * .54;      // …y se resbala poquito hasta que el peso queda afuera
    Object.assign(img.style, { left: startX + 'px', top: -sh + 'px', width: s + 'px', height: sh + 'px' });
    pivot.appendChild(img);
    document.body.appendChild(pivot);
    musicTile.classList.add('gone');

    const play = (el, kf, o) => el.animate(kf, { fill: 'forwards', ...o }).finished;
    const dx = r.left - (E.x + startX), dy = r.top - (E.y - sh);
    const fallTime = d => 22 * Math.sqrt(Math.max(d, 1));   // caída con gravedad: el tiempo crece con la raíz de la distancia

    // 1) cae (gravedad) y se asienta en la inclinación al tocar las letras
    await play(pivot, [
      { transform: `translate(${dx}px, ${dy}px) rotate(0deg)`, easing: 'cubic-bezier(.4,0,1,1)' },
      { transform: `translate(0px, 0px) rotate(${tilt * .4}deg)`, offset: .88, easing: 'ease-out' },
      { transform: `translate(0px, 0px) rotate(${tilt}deg)` }
    ], { duration: Math.max(320, fallTime(Math.hypot(dx, dy))) });

    // 2) se resbala un poco (va agarrando velocidad)
    await play(img, [{ left: startX + 'px' }, { left: endX + 'px' }], { duration: 650, easing: 'cubic-bezier(.55,0,1,1)' });

    // 3) el peso queda afuera y se voltea por la orilla
    await play(pivot, [{ transform: `rotate(${tilt}deg)` }, { transform: `rotate(${tilt + 62 * sg}deg)` }], { duration: 280, easing: 'cubic-bezier(.5,0,1,1)' });

    // 4) caída libre hasta el suelo, girando lo justo
    const floorDrop = innerHeight - E.y - Math.min(h, hh) * .55;
    const fallMs = Math.max(260, fallTime(floorDrop));
    const end = tilt + 77 * sg, N = 10, frames = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      frames.push({ transform: `translate(${28 * sg * t}px, ${floorDrop * t * t}px) rotate(${tilt + (62 + 15 * t) * sg}deg)` });
    }
    await play(pivot, frames, { duration: fallMs, easing: 'linear' });

    // centro de la portada al tocar el suelo → se quiebra ahí
    const a = end * Math.PI / 180, lx = endX + h, ly = -hh;
    const cx = E.x + 28 * sg + lx * Math.cos(a) - ly * Math.sin(a);
    const cy = E.y + floorDrop + lx * Math.sin(a) + ly * Math.cos(a);
    pivot.remove();
    shatter(src, cx - h, Math.min(cy, innerHeight - Math.min(h, hh)) - hh, s, end % 360, sh);
    setTimeout(() => open(winMusic), 900);
  });

  function shatter(src, x, y, size, tilt, sizeH = size) {
    // se raja en pedazos que se separan un poco sobre el suelo, se quedan un rato y desaparecen
    const cx = 35 + Math.random() * 30, cy = 55 + Math.random() * 30;
    const edge = [[0,0],[30,0],[65,0],[100,0],[100,35],[100,70],[100,100],[60,100],[25,100],[0,100],[0,60],[0,25]]
      .map(([px, py]) => [px + (Math.random() * 6 - 3), py + (Math.random() * 6 - 3)]);
    edge.forEach((p, i) => {
      const q = edge[(i + 1) % edge.length];
      const d = document.createElement('div');
      d.className = 'shard';
      Object.assign(d.style, {
        left: x + 'px', top: y + 'px', width: size + 'px', height: sizeH + 'px', backgroundSize: '100% 100%',
        backgroundImage: `url("${src}")`,
        clipPath: `polygon(${cx}% ${cy}%, ${p[0]}% ${p[1]}%, ${q[0]}% ${q[1]}%)`
      });
      document.body.appendChild(d);
      const mx = (p[0] + q[0]) / 2 - cx;
      const dx = mx * (.5 + Math.random() * .9);
      const hop = 4 + Math.random() * 10;
      const rot = tilt + (Math.random() * 30 - 15);
      d.animate([
        { transform: `rotate(${tilt}deg)`, opacity: 1 },
        { transform: `translate(${dx * .35}px, ${-hop}px) rotate(${(tilt + rot) / 2}deg)`, opacity: 1, offset: .12, easing: 'ease-in' },
        { transform: `translate(${dx * .8}px, 0px) rotate(${rot}deg)`, opacity: 1, offset: .25, easing: 'ease-out' },
        { transform: `translate(${dx}px, 0px) rotate(${rot}deg)`, opacity: 1, offset: .85 },
        { transform: `translate(${dx}px, 0px) rotate(${rot}deg)`, opacity: 0 }
      ], { duration: 2600, fill: 'forwards' }).onfinish = () => d.remove();
    });
  }

  // cuando se cierra la ventana, el álbum vuelve a aparecer (como transición de PowerPoint)
  new MutationObserver(() => {
    if (winMusic.hidden && musicTile.classList.contains('gone')) {
      musicTile.classList.remove('gone');
      musicTile.classList.remove('back'); void musicTile.offsetWidth; musicTile.classList.add('back');
      breaking = false;
    }
  }).observe(winMusic, { attributes: true, attributeFilter: ['hidden'] });

  /* ---------- TOUR (bus o palabra GIRA): un clic → "CHACARA CHACARA", el bus arranca y se va,
                 y al salir de la pantalla se abre la página de la gira ---------- */
  const bus = $('.bus');
  const busImg = $('img', bus);
  const tourLink = $('.tile--tour .tile__label');
  let leaving = false;
  const goTour = e => {
    if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1)) return;   // ctrl/cmd: otra pestaña, como siempre
    if (e) e.preventDefault();
    if (leaving) return;
    leaving = true;
    track('tour_paso', '1', null, true);
    const irse = () => { track('tour_paso', '3', null, true); location.href = tourLink.href; };
    if (reduced) { irse(); return; }
    chacara();
    // después del CHACARA, el bus agarra impulso y se va por la izquierda (hacia donde ve el frente)
    setTimeout(() => {
      track('tour_paso', '2');
      const r = busImg.getBoundingClientRect();
      busImg.animate([
        { transform: 'translateX(0)' },
        { transform: 'translateX(14px) rotate(-1deg)', offset: .15 },
        { transform: `translateX(${-(r.right + 60)}px) rotate(1deg)` }
      ], { duration: 1300, easing: 'cubic-bezier(.6,0,.9,.6)', fill: 'forwards' }).onfinish = () => setTimeout(irse, 150);
    }, 900);
  };
  bus.addEventListener('click', goTour);
  tourLink.addEventListener('click', goTour);
  // al regresar con "atrás", el bus vuelve a estar en su lugar
  addEventListener('pageshow', () => { leaving = false; busImg.getAnimations().forEach(a => a.cancel()); });

  function chacara() {
    const w = document.createElement('div');
    w.className = 'wordart';
    w.textContent = 'CHACARA CHACARA';
    document.body.appendChild(w);
    const r = bus.getBoundingClientRect();
    const left = Math.min(Math.max(r.left + r.width / 2 - w.offsetWidth / 2, 8), innerWidth - w.offsetWidth - 8);
    Object.assign(w.style, { left: left + scrollX + 'px', top: r.top + scrollY - w.offsetHeight - 4 + 'px' });
    w.animate([
      { transform: 'scale(0) rotate(-20deg)' },
      { transform: 'scale(1.25) rotate(6deg)', offset: .25 },
      { transform: 'scale(1) rotate(-4deg)', offset: .4 },
      { transform: 'scale(1) rotate(-4deg) translateX(-3px)', offset: .6 },
      { transform: 'scale(1) rotate(-4deg) translateX(3px)', offset: .8 },
      { transform: 'scale(1.1) rotate(-4deg)', opacity: 0 }
    ], { duration: 1800, easing: 'steps(12)' }).onfinish = () => w.remove();
  }

  /* ---------- animaciones random: PowerPoint mal hecho ---------- */
  if (!reduced) {
    const name = $('.name a');
    const tiles = $$('.tile');
    const labels = $$('.tile__label').filter(l => !l.closest('.tile--music'));
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const replay = (el, cls, ms) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); if (ms) setTimeout(() => el.classList.remove(cls), ms); };
    const moves = [
      () => replay(name, 'glitch'),                                          // glitch de colores
      () => replay(pick(labels), 'ppt-fly', 800),                             // "Desplazar hacia dentro"
      () => { const l = pick(labels); l.classList.add(pick(['ppt-font', 'ppt-times'])); setTimeout(() => l.classList.remove('ppt-font', 'ppt-times'), 1600); }, // fuente que no cuadra
      () => {                                                                 // una palabra se cambia a un idioma raro
        if (!window.i18n) return;
        const l = pick(labels); const k = l.dataset.t; if (!k) return;
        const weird = i18n.LANGS.filter(x => !x.main);
        const old = l.textContent;
        l.textContent = i18n.t(k, pick(weird));
        setTimeout(() => { l.textContent = old; }, 1600);
      },
    ];
    const surprise = () => {
      if (!document.hidden) pick(moves)();
      setTimeout(surprise, 3500 + Math.random() * 5500);
    };
    setTimeout(surprise, 3000);
  }
})();
