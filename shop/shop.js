/* BEN CARRILLO MERCH — tienda tipo PowerPoint.
   Productos, tallas, inventario y la llave de PayPal se editan en shop/products.json. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const app = $('#app'), stage = $('#stage'), slideEl = $('#slide'), thumbsEl = $('#thumbs'), sorterEl = $('#sorter'), statusEl = $('#status-slide');
  const zoomEl = $('#zoom'), zoomVal = $('#zoom-val');
  const BAG_KEY = 'bc-bag';

  let settings = {}, products = [], slides = [], current = 0, lastOrder = null, zoom = 100, textSel = true;
  const notesEl = $('#notes'), userNotes = {};
  notesEl.addEventListener('input', () => { userNotes[current] = notesEl.textContent; });
  const ui = {};
  let bag = [];
  try { bag = JSON.parse(localStorage.getItem(BAG_KEY) || '[]'); } catch {}

  const money = n => { try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: settings.currency || 'USD' }).format(n); } catch { return '$' + n.toFixed(2); } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const product = code => products.find(p => p.code === code);
  const stock = (p, size) => p.sizes[size] ?? 0;
  const soldOut = p => Object.values(p.sizes).every(n => n <= 0);
  const bagCount = () => bag.reduce((n, i) => n + i.qty, 0);
  const saveBag = () => {
    bag = bag.filter(i => product(i.code) && i.qty > 0);
    try { localStorage.setItem(BAG_KEY, JSON.stringify(bag)); } catch {}
    document.querySelectorAll('.bag-count').forEach(el => { el.textContent = bagCount(); });
  };
  const totals = () => {
    const items = bag.reduce((n, i) => n + product(i.code).price * i.qty, 0);
    const free = settings.freeShippingFrom && items >= settings.freeShippingFrom;
    const ship = items === 0 || free ? 0 : (settings.shipping || 0);
    return { items, ship, total: items + ship };
  };

  /* ---------- diapositivas ---------- */
  const handles = '<i class="hd" style="left:0;top:0"></i><i class="hd" style="left:50%;top:0"></i><i class="hd" style="left:100%;top:0"></i><i class="hd" style="left:0;top:50%"></i><i class="hd" style="left:100%;top:50%"></i><i class="hd" style="left:0;top:100%"></i><i class="hd" style="left:50%;top:100%"></i><i class="hd" style="left:100%;top:100%"></i><i class="hd rot" style="left:50%;top:-3.2cqw"></i>';

  const coverHTML = () => `<div class="slide__inner"><div class="cover">
    <h1>BEN CARRILLO</h1>
    <p>Merch · ${products.length} pieces · limited</p>
    <p class="hint">Click a slide on the left, or press →</p>
  </div></div>`;

  function productHTML(p) {
    const st = ui[p.code] || (ui[p.code] = { size: null, msg: '' });
    const out = soldOut(p);
    const sizes = Object.keys(p.sizes).map(s =>
      `<button type="button" class="size${st.size === s ? ' on' : ''}" data-size="${esc(s)}" ${stock(p, s) <= 0 ? 'disabled aria-label="' + esc(s) + ' sold out"' : ''}>${esc(s)}</button>`).join('');
    const buy = out
      ? `<li>SOLD OUT</li><li><a class="notify-link" href="../#mailing-list">Receive ${esc(p.code)} updates</a></li>`
      : `<li>Size<div class="sizes" role="group" aria-label="Size">${sizes}</div></li>
         <li><button type="button" class="add" data-add ${st.size ? '' : 'disabled'}>${st.size ? 'ADD TO BAG' : 'SELECT SIZE'}</button></li>`;
    return `<div class="slide__inner">
      <h2 class="s-title">${esc(p.code)} — ${esc(p.name)}</h2>
      <div class="p-body">
        <div class="textbox${textSel ? ' sel' : ''}">${handles}
          <ul>
            <li>${money(p.price)}</li>
            ${buy}
            <li class="info-list">${p.info.map(esc).join(' · ')}</li>
          </ul>
          <div class="p-msg" role="status">${esc(st.msg)}</div>
        </div>
        <div class="p-img"><img src="${esc(p.images[0])}" alt="${esc(p.code)} ${esc(p.name)}">${out ? '<span class="soldout">SOLD OUT</span>' : ''}</div>
      </div>
    </div>`;
  }

  function bagHTML() {
    if (lastOrder) {
      return `<div class="slide__inner"><div class="cover">
        <h1>Thank you</h1>
        <p>Maltiox, ${esc(lastOrder.name || 'baddie')}! Order ${esc(lastOrder.id)}.</p>
        <p class="hint">PayPal will email you the receipt. <button type="button" class="linkish" data-go="0">Back to slide 1</button></p>
      </div></div>`;
    }
    if (!bag.length) {
      return `<div class="slide__inner"><h2 class="s-title">Bag</h2>
        <p class="empty">Your bag is empty. <button type="button" class="linkish" data-go="1">Start shopping →</button></p></div>`;
    }
    const t = totals();
    const rows = bag.map((i, n) => {
      const p = product(i.code);
      return `<tr>
        <td><img src="${esc(p.images[0])}" alt=""></td>
        <td>${esc(p.code)} — ${esc(p.name)}<br><span class="small">Size ${esc(i.size)}</span></td>
        <td><span class="qty"><button type="button" data-qty="${n}" data-d="-1" aria-label="Less">−</button>${i.qty}<button type="button" data-qty="${n}" data-d="1" aria-label="More">+</button></span></td>
        <td class="num">${money(p.price * i.qty)}<br><button type="button" class="rm" data-rm="${n}">remove</button></td>
      </tr>`;
    }).join('');
    const pay = settings.paypalClientId
      ? '<div class="pay" id="paypal"></div>'
      : '<div class="pay-off">PayPal checkout coming soon. <span class="small">(Add the PayPal Client ID in shop/products.json)</span></div>';
    return `<div class="slide__inner bag"><h2 class="s-title">Bag</h2>
      <div class="bag-scroll"><table>
        <thead><tr><th></th><th>Item</th><th>Qty</th><th class="num">Price</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>
      <div class="totals">
        <span>Subtotal ${money(t.items)}</span>
        <span>Shipping ${t.ship ? money(t.ship) : 'free'}</span>
        <b>Total ${money(t.total)}</b>
        <span class="small">Ships to: ${esc(settings.shipsTo || '')}</span>
      </div>
      ${pay}
    </div>`;
  }

  const slideHTML = i => slides[i].type === 'cover' ? coverHTML() : slides[i].type === 'bag' ? bagHTML() : productHTML(slides[i].p);

  // miniatura: solo la prenda
  const thumbHTML = i => {
    const s = slides[i];
    if (s.type === 'product') return `<img src="${esc(s.p.images[0])}" alt="">`;
    if (s.type === 'cover') return '<span class="t-text"><b>BEN CARRILLO</b>Merch</span>';
    return `<span class="t-text"><b>Bag</b>${bagCount()} item${bagCount() === 1 ? '' : 's'}</span>`;
  };
  const label = i => { const s = slides[i]; return s.type === 'product' ? `${s.p.code} — ${s.p.name} — ${money(s.p.price)}${soldOut(s.p) ? ' — sold out' : ''}` : s.type === 'bag' ? 'Bag' : 'Cover'; };

  function renderThumbs() {
    thumbsEl.innerHTML = slides.map((_, i) =>
      `<li class="${i === current ? 'on' : ''}"><div class="thumb" role="button" tabindex="0" data-go="${i}" aria-label="Slide ${i + 1}: ${esc(label(i))}">${thumbHTML(i)}</div></li>`).join('');
    sorterEl.innerHTML = slides.map((_, i) =>
      `<button type="button" class="card" data-go="${i}"><span class="thumb">${thumbHTML(i)}</span><span>${i + 1} · ${esc(label(i))}</span></button>`).join('');
  }
  function markThumbs() {
    [...thumbsEl.children].forEach((li, i) => li.classList.toggle('on', i === current));
    thumbsEl.children[current]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  /* ---------- transiciones de PowerPoint (las más feas): la primera siempre es el cubo ---------- */
  const KINDS = ['cube', 'fall', 'checker', 'blinds', 'newsflash', 'cube'];
  let firstTransition = true, running = null;
  function transition(ghost, dir) {
    const wrap = $('#slide-wrap');
    if (running) running();                                   // si cambian rápido, se corta la anterior
    const kind = firstTransition ? 'cube' : KINDS[Math.floor(Math.random() * KINDS.length)];
    firstTransition = false;
    const w = slideEl.offsetWidth;
    Object.assign(ghost.style, { position: 'absolute', left: slideEl.offsetLeft + 'px', top: slideEl.offsetTop + 'px', width: w + 'px', height: ghost.dataset.h + 'px', margin: 0 });
    ghost.removeAttribute('id'); ghost.classList.add('ghost'); ghost.setAttribute('aria-hidden', 'true'); ghost.inert = true;
    wrap.appendChild(ghost);
    const anims = [];
    const go = (el, kf, o) => anims.push(el.animate(kf, { fill: 'both', ...o }));
    if (kind === 'cube') {                                      // cubo: las dos caras giran alrededor del centro del cubo
      wrap.classList.add('persp');
      const origin = `50% 50% ${-w / 2}px`;
      ghost.style.transformOrigin = origin; slideEl.style.transformOrigin = origin;
      ghost.style.zIndex = 2;
      go(ghost, [{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${-90 * dir}deg)` }], { duration: 1000, easing: 'ease-in-out' });
      go(slideEl, [{ transform: `rotateY(${90 * dir}deg)` }, { transform: 'rotateY(0deg)' }], { duration: 1000, easing: 'ease-in-out' });
    } else if (kind === 'fall') {                               // "Caer": la slide vieja se cae hacia atrás
      wrap.classList.add('persp');
      ghost.style.transformOrigin = '50% 100%'; ghost.style.zIndex = 2;
      go(ghost, [{ transform: 'rotateX(0deg)', filter: 'brightness(1)' }, { transform: 'rotateX(-88deg)', filter: 'brightness(.6)' }], { duration: 900, easing: 'cubic-bezier(.55,0,1,.45)' });
    } else if (kind === 'checker') {                            // "Cuadros bicolores"
      ghost.style.zIndex = 0;
      go(slideEl, [
        { WebkitMaskImage: 'conic-gradient(#000 25%, #0000 0 50%, #000 0 75%, #0000 0)', WebkitMaskSize: '12.5% 16.66%', maskImage: 'conic-gradient(#000 25%, #0000 0 50%, #000 0 75%, #0000 0)', maskSize: '12.5% 16.66%' },
        { WebkitMaskImage: 'conic-gradient(#000 75%, #0000 0)', WebkitMaskSize: '12.5% 16.66%', maskImage: 'conic-gradient(#000 75%, #0000 0)', maskSize: '12.5% 16.66%', offset: .5 },
        { WebkitMaskImage: 'none', maskImage: 'none' }
      ], { duration: 800, easing: 'steps(1)', fill: 'none' });
    } else if (kind === 'blinds') {                             // "Persianas"
      ghost.style.zIndex = 0;
      const k = ['10%', '30%', '55%', '80%', '100%'].map(p => ({ WebkitMaskImage: `linear-gradient(#000 ${p}, #0000 0)`, maskImage: `linear-gradient(#000 ${p}, #0000 0)`, WebkitMaskSize: '100% 12.5%', maskSize: '100% 12.5%' }));
      k.push({ WebkitMaskImage: 'none', maskImage: 'none' });
      go(slideEl, k, { duration: 700, easing: 'steps(1)', fill: 'none' });
    } else {                                                    // "Newsflash": llega girando desde el centro
      ghost.style.zIndex = 0;
      go(slideEl, [{ transform: 'scale(.02) rotate(-720deg)' }, { transform: 'scale(1) rotate(0deg)' }], { duration: 900, easing: 'ease-out' });
    }
    const end = () => {
      anims.forEach(a => a.cancel());
      ghost.remove();
      slideEl.style.transformOrigin = '';
      wrap.classList.remove('persp');
      running = null;
    };
    running = end;
    Promise.all(anims.map(a => a.finished)).then(() => { if (running === end) end(); }, () => {});
  }

  function show(i, animate = true) {
    if (i !== current) textSel = true;
    const prev = current;
    current = Math.max(0, Math.min(i, slides.length - 1));
    const wasSorter = app.dataset.view === 'sorter';
    setView('normal');
    let ghost = null;
    if (animate && !reduced && !wasSorter && slideEl.innerHTML && prev !== current) {
      ghost = slideEl.cloneNode(true);
      ghost.dataset.h = slideEl.offsetHeight;
    }
    slideEl.innerHTML = slideHTML(current);
    if (ghost) transition(ghost, current > prev ? 1 : -1);
    statusEl.textContent = `Slide ${current + 1} of ${slides.length}`;
    notesEl.textContent = userNotes[current] ?? (slides[current].type === 'product' ? slides[current].p.info.join('\n') : '');
    const s = slides[current];
    history.replaceState(null, '', s.type === 'product' ? '#' + s.p.code : s.type === 'bag' ? '#bag' : location.pathname);
    document.title = s.type === 'product' ? `${s.p.code} — BEN CARRILLO MERCH` : 'BEN CARRILLO MERCH';
    markThumbs();
    if (s.type === 'bag' && bag.length && !lastOrder) mountPaypal();
  }
  const refresh = () => { show(current, false); renderThumbs(); markThumbs(); };

  function setView(v) {
    app.dataset.view = v;
    sorterEl.hidden = v !== 'sorter';
    document.querySelectorAll('.vbtn').forEach(b => b.classList.toggle('on', b.dataset.action === v));
  }

  /* ---------- zoom ---------- */
  function fit() {
    const mobile = innerWidth <= 760;
    const wrap = $('#slide-wrap');
    const w = wrap.clientWidth - (mobile ? 20 : 48);
    const hgt = wrap.clientHeight - 48;
    const base = mobile ? w : Math.min(w, hgt * 4 / 3);
    slideEl.style.setProperty('--sw', Math.max(200, base * (mobile ? 1 : zoom / 100)) + 'px');
  }
  const setZoom = z => { zoom = Math.max(40, Math.min(200, z)); zoomEl.value = zoom; zoomVal.textContent = zoom + '%'; fit(); };
  zoomEl.addEventListener('input', () => setZoom(+zoomEl.value));
  addEventListener('resize', fit);
  stage.addEventListener('wheel', e => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    setZoom(zoom + (e.deltaY < 0 ? 10 : -10));
  }, { passive: false });

  /* ---------- clics ---------- */
  slideEl.addEventListener('click', e => {
    const s = slides[current];
    const t = e.target.closest('button, a');
    if (!t) {
      if (app.classList.contains('show')) { show(current + 1); return; }
      const box = $('.textbox', slideEl);
      if (box) { textSel = !!e.target.closest('.textbox'); box.classList.toggle('sel', textSel); }
      return;
    }
    if (t.dataset.go) { lastOrder = null; show(+t.dataset.go); return; }
    if (s.type === 'product') {
      const p = s.p, st = ui[p.code];
      if (t.dataset.size) { st.size = t.dataset.size; st.msg = ''; refresh(); return; }
      if ('add' in t.dataset && st.size) {
        const line = bag.find(i => i.code === p.code && i.size === st.size);
        if ((line ? line.qty : 0) >= stock(p, st.size)) { st.msg = 'No more in this size.'; refresh(); return; }
        line ? line.qty++ : bag.push({ code: p.code, size: st.size, qty: 1 });
        saveBag(); st.msg = ''; refresh();
        document.querySelectorAll('.bagx').forEach((bb, i) => { bb.classList.remove('bump'); void bb.offsetWidth; bb.style.animationDelay = i * 60 + 'ms'; bb.classList.add('bump'); });
        const add = $('.add', slideEl);
        if (add) { add.textContent = 'ADDED ✓'; add.classList.add('added'); setTimeout(() => { if (add.isConnected) { add.textContent = 'ADD TO BAG'; add.classList.remove('added'); } }, 1200); }
      }
      return;
    }
    if (s.type === 'bag') {
      if (t.dataset.qty) { const line = bag[+t.dataset.qty]; line.qty = Math.min(line.qty + +t.dataset.d, stock(product(line.code), line.size)); }
      else if (t.dataset.rm) bag.splice(+t.dataset.rm, 1);
      else return;
      saveBag(); refresh();
    }
  });

  const goFrom = e => { const b = e.target.closest('[data-go]'); if (b) { lastOrder = null; show(+b.dataset.go); } };
  thumbsEl.addEventListener('click', goFrom);
  sorterEl.addEventListener('click', goFrom);
  thumbsEl.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); goFrom(e); } });

  document.addEventListener('click', e => {
    const a = e.target.closest('[data-action]');
    if (!a) return;
    const act = a.dataset.action;
    if (act === 'bag') { lastOrder = null; show(slides.length - 1); }
    if (act === 'normal') setView('normal');
    if (act === 'notes') { notesEl.hidden = !notesEl.hidden; a.setAttribute('aria-pressed', String(!notesEl.hidden)); fit(); }
    if (act === 'sorter') setView(app.dataset.view === 'sorter' ? 'normal' : 'sorter');
    if (act === 'show') startShow();
    if (act === 'zoom-in') setZoom(zoom + 10);
    if (act === 'zoom-out') setZoom(zoom - 10);
    if (act === 'fit') setZoom(100);
  });

  /* ---------- presentación ---------- */
  function startShow() { setView('normal'); app.classList.add('show'); document.documentElement.requestFullscreen?.().catch(() => {}); }
  function endShow() { app.classList.remove('show'); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); fit(); }
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) { app.classList.remove('show'); fit(); } });

  addEventListener('keydown', e => {
    if (e.target.closest('input, textarea, select, [contenteditable]')) return;
    if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key)) { e.preventDefault(); show(current + 1); }
    if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); show(current - 1); }
    if (e.key === 'Home') show(0);
    if (e.key === 'End') show(slides.length - 1);
    if (e.key === 'Escape') endShow();
    if (e.key === 'F5') { e.preventDefault(); startShow(); }
  });

  // deslizar con el dedo
  let sx = null, sy = null;
  stage.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener('touchend', e => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) show(current + (dx < 0 ? 1 : -1));
    sx = null;
  });

  /* ---------- PayPal ---------- */
  let paypalLoading = null;
  function loadPaypal() {
    if (window.paypal) return Promise.resolve();
    if (paypalLoading) return paypalLoading;
    paypalLoading = new Promise((ok, fail) => {
      const sc = document.createElement('script');
      sc.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(settings.paypalClientId)}&currency=${encodeURIComponent(settings.currency || 'USD')}&disable-funding=paylater,venmo`;
      sc.onload = ok;
      sc.onerror = () => { paypalLoading = null; fail(); };
      document.head.appendChild(sc);
    });
    return paypalLoading;
  }
  function mountPaypal() {
    const box = $('#paypal', slideEl);
    if (!box) return;
    box.textContent = 'Loading PayPal…';
    loadPaypal().then(() => {
      if (!box.isConnected) return;
      box.textContent = '';
      const cur = settings.currency || 'USD', f = n => n.toFixed(2);
      window.paypal.Buttons({
        style: { layout: 'vertical', color: 'black', shape: 'rect', label: 'paypal' },
        createOrder: (data, actions) => {
          const t = totals();
          return actions.order.create({
            purchase_units: [{
              description: 'BEN CARRILLO MERCH',
              amount: { currency_code: cur, value: f(t.total), breakdown: { item_total: { currency_code: cur, value: f(t.items) }, shipping: { currency_code: cur, value: f(t.ship) } } },
              items: bag.map(i => { const p = product(i.code); return { name: `${p.code} ${p.name} / ${i.size}`.slice(0, 127), sku: `${p.code}-${i.size}`, quantity: String(i.qty), unit_amount: { currency_code: cur, value: f(p.price) } }; })
            }],
            application_context: { brand_name: 'BEN CARRILLO', shipping_preference: 'GET_FROM_FILE' }
          });
        },
        onApprove: (data, actions) => actions.order.capture().then(d => {
          lastOrder = { id: d.id, name: d.payer?.name?.given_name };
          bag = []; saveBag(); refresh();
        }),
        onError: () => box.insertAdjacentHTML('beforeend', '<p class="small">Something failed with PayPal. Try again.</p>')
      }).render(box);
    }).catch(() => { if (box.isConnected) box.textContent = 'PayPal could not load. Check your connection and try again.'; });
  }

  /* ---------- arranque ---------- */
  fetch('products.json', { cache: 'no-cache' }).then(r => r.json()).then(d => {
    settings = d.settings || {};
    products = d.products || [];
    slides = [{ type: 'cover' }, ...products.map(p => ({ type: 'product', p })), { type: 'bag' }];
    saveBag();
    const fromHash = () => {
      const h = decodeURIComponent(location.hash.slice(1)).toUpperCase();
      if (h === 'BAG') return slides.length - 1;
      const k = slides.findIndex(s => s.p && s.p.code === h);
      return k > 0 ? k : 0;
    };
    current = fromHash();
    renderThumbs();
    fit();
    show(current, false);
    addEventListener('hashchange', () => show(fromHash()));
  }).catch(() => { slideEl.innerHTML = '<div class="slide__inner"><h2 class="s-title">Could not load the shop.</h2></div>'; });
})();
