/* BEN CARRILLO MERCH — tienda tipo PowerPoint.
   Productos, tallas, inventario y la llave de PayPal se editan en shop/products.json. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const track = (...a) => { try { window.bcTrack && window.bcTrack(...a); } catch (e) {} };
  const slideId = (sl) => (sl.type === 'product' ? 'tienda-' + sl.p.code : sl.type === 'bag' ? 'tienda-bolsa' : 'tienda-portada');
  let seccionActual = '';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const app = $('#app'), stage = $('#stage'), slideEl = $('#slide'), thumbsEl = $('#thumbs'), sorterEl = $('#sorter'), statusEl = $('#status-slide');
  const zoomEl = $('#zoom'), zoomVal = $('#zoom-val');
  const BAG_KEY = 'bc-bag';
  // la página principal: "../" normalmente; si la tienda vive en su propio dominio, el servidor pone la URL completa en la X
  const HOME = ($('.xbtn') && $('.xbtn').getAttribute('href')) || '../';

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
      ? `<li>SOLD OUT</li><li><a class="notify-link" href="${esc(HOME)}#mailing-list">Receive ${esc(p.code)} updates</a></li>`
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

  /* ---------- transiciones de PowerPoint: muchas, todas al azar (nunca la misma dos veces seguidas).
                dir = 1 cuando se avanza, -1 cuando se regresa: las que tienen dirección se voltean solas.
                Reglas para que no se encimen: la slide vieja es una copia ("ghost") encima o debajo de la nueva
                con z-index fijo, y al terminar todo se borra. ---------- */
  const rnd = (a, b) => a + Math.random() * (b - a);
  const mk = (img, size = '100% 100%') => ({ maskImage: img, WebkitMaskImage: img, maskSize: size, WebkitMaskSize: size, maskRepeat: 'repeat', WebkitMaskRepeat: 'repeat' });
  const ON = '#000', OFF = '#0000';
  // pedazos de la slide vieja (para Fractura, Triturar, Peine, Cortinas, Puertas)
  const piece = (c, clip) => { const p = c.old.cloneNode(true); p.style.clipPath = clip; c.wrap.appendChild(p); c.extra.push(p); return p; };
  // máscara que se va llenando al azar (Barras aleatorias, Disolver)
  function randomMaskFrames(cols, rows, frames) {
    const cv = document.createElement('canvas'); cv.width = cols; cv.height = rows;
    const g = cv.getContext('2d');
    const thr = Array.from({ length: cols * rows }, () => Math.random());
    const out = [];
    for (let f = 1; f <= frames; f++) {
      g.clearRect(0, 0, cols, rows); g.fillStyle = '#000';
      thr.forEach((t, i) => { if (t < f / frames) g.fillRect(i % cols, Math.floor(i / cols), 1, 1); });
      out.push(mk(`url(${cv.toDataURL()})`));
    }
    out[out.length - 1] = mk(`linear-gradient(${ON},${ON})`);
    return out;
  }
  // panal / brillo: muchas figuras de color tapan la slide vieja y al quitarse ya está la nueva
  function tiles(c, shape) {
    const fx = document.createElement('div');
    fx.className = 'tr-fx';
    Object.assign(fx.style, { left: c.old.style.left, top: c.old.style.top, width: c.w + 'px', height: c.h + 'px' });
    c.wrap.appendChild(fx); c.extra.push(fx);
    const size = c.w / 8, rowH = size * .78, cols = Math.ceil(c.w / size) + 2, rows = Math.ceil(c.h / rowH) + 2;
    const colors = ['#d35230', '#c43e1c', '#e8693f', '#b7472a', '#f08b5c', '#a3341a'];
    const cx = c.dir > 0 ? c.w * rnd(.3, .7) : c.w * rnd(.3, .7), cy = c.h * rnd(.3, .7);
    const far = Math.hypot(c.w, c.h);
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const t = document.createElement('i');
      t.className = 'tr-tile tr-' + shape;
      const x = (k - 1) * size + (r % 2 ? size / 2 : 0), y = (r - 1) * rowH;
      Object.assign(t.style, { left: x + 'px', top: y + 'px', width: size * 1.06 + 'px', height: size * 1.06 + 'px', background: colors[(r * 7 + k * 3) % colors.length] });
      fx.appendChild(t);
      const d = Math.hypot(x + size / 2 - cx, y + size / 2 - cy) / far;
      const spin = shape === 'pent' ? rnd(-120, 120) : 0;
      c.go(t, [
        { transform: `scale(0) rotate(${spin}deg)`, opacity: 0 },
        { transform: 'scale(1) rotate(0deg)', opacity: 1, offset: .42 },
        { transform: 'scale(1) rotate(0deg)', opacity: 1, offset: .55 },
        { transform: `scale(0) rotate(${-spin}deg)`, opacity: 0 }
      ], { duration: 1500, delay: d * 500, easing: 'ease-in-out' });
    }
    c.go(c.old, [{ opacity: 1 }, { opacity: 1, offset: .5 }, { opacity: 0, offset: .51 }, { opacity: 0 }], { duration: 2000 });
  }
  // quita la vieja en tiras (Triturar / Peine)
  function strips(c, n, vertical, move) {
    c.old.style.opacity = '0';
    for (let i = 0; i < n; i++) {
      const a = i / n * 100, b = 100 - (i + 1) / n * 100;
      const p = piece(c, vertical ? `inset(0 ${b}% 0 ${a}%)` : `inset(${a}% 0 ${b}% 0)`);
      move(p, i);
    }
  }

  const FX = {
    fade: c => { c.top('new'); c.go(c.neu, [{ opacity: 0 }, { opacity: 1 }], { duration: 800 }); },
    push: c => {
      c.go(c.old, [{ transform: 'none' }, { transform: `translateX(${-100 * c.dir}%)` }], { duration: 800, easing: 'cubic-bezier(.6,0,.2,1)' });
      c.go(c.neu, [{ transform: `translateX(${100 * c.dir}%)` }, { transform: 'none' }], { duration: 800, easing: 'cubic-bezier(.6,0,.2,1)' });
    },
    pan: c => {
      c.go(c.old, [{ transform: 'none' }, { transform: `translateY(${-100 * c.dir}%)` }], { duration: 900, easing: 'cubic-bezier(.6,0,.2,1)' });
      c.go(c.neu, [{ transform: `translateY(${100 * c.dir}%)` }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.6,0,.2,1)' });
    },
    wipe: c => { c.top('new'); c.go(c.neu, [{ clipPath: c.dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 800, easing: 'ease-in-out' }); },
    split: c => {
      c.top('new');
      const from = Math.random() < .5 ? 'inset(0 50% 0 50%)' : 'inset(50% 0 50% 0)';
      c.go(c.neu, [{ clipPath: from }, { clipPath: 'inset(0 0 0 0)' }], { duration: 800, easing: 'ease-out' });
    },
    reveal: c => { c.top('old'); c.go(c.old, [{ transform: 'none', opacity: 1 }, { transform: `translateX(${-40 * c.dir}%)`, opacity: 0 }], { duration: 900, easing: 'ease-in' }); },
    cover: c => { c.top('new'); c.go(c.neu, [{ transform: `translateX(${100 * c.dir}%)` }, { transform: 'none' }], { duration: 800, easing: 'cubic-bezier(.2,.8,.2,1)' }); },
    uncover: c => { c.top('old'); c.go(c.old, [{ transform: 'none' }, { transform: `translateY(${100 * c.dir}%)` }], { duration: 800, easing: 'cubic-bezier(.6,0,.8,.4)' }); },
    cutBlack: c => {
      c.top('new');
      c.go(c.old, [{ filter: 'brightness(1)' }, { filter: 'brightness(0)', offset: .45 }, { filter: 'brightness(0)' }], { duration: 1100 });
      c.go(c.neu, [{ opacity: 0, filter: 'brightness(0)' }, { opacity: 0, filter: 'brightness(0)', offset: .5 }, { opacity: 1, filter: 'brightness(0)', offset: .51 }, { opacity: 1, filter: 'brightness(1)' }], { duration: 1100 });
    },
    flash: c => { c.top('new'); c.go(c.neu, [{ opacity: 0, filter: 'brightness(5)' }, { opacity: 1, filter: 'brightness(5)', offset: .3 }, { opacity: 1, filter: 'brightness(1)' }], { duration: 900 }); },
    randomBars: c => {
      c.top('new');
      const vertical = Math.random() < .5;
      c.go(c.neu, randomMaskFrames(vertical ? 60 : 1, vertical ? 1 : 45, 12), { duration: 900, easing: 'linear' });
    },
    dissolve: c => { c.top('new'); c.go(c.neu, randomMaskFrames(48, 36, 14), { duration: 1100, easing: 'linear' }); },
    checker: c => {
      c.top('new');
      const sz = '12.5% 16.66%';
      c.go(c.neu, [
        mk(`conic-gradient(${OFF} 0 100%)`, sz),
        mk(`conic-gradient(${ON} 25%, ${OFF} 0 50%, ${ON} 0 75%, ${OFF} 0)`, sz),
        mk(`conic-gradient(${ON} 50%, ${OFF} 0 75%, ${ON} 0)`, sz),
        mk(`conic-gradient(${ON} 75%, ${OFF} 0)`, sz),
        mk(`conic-gradient(${ON} 0 100%)`, sz)
      ], { duration: 900, easing: 'linear' });
    },
    blinds: c => {
      c.top('new');
      const vertical = Math.random() < .5, sz = vertical ? '12.5% 100%' : '100% 12.5%', side = vertical ? (c.dir > 0 ? 'to right' : 'to left') : 'to bottom';
      c.go(c.neu, [0, 15, 30, 45, 60, 75, 90, 100].map(p => mk(`linear-gradient(${side}, ${ON} ${p}%, ${OFF} 0)`, sz)), { duration: 800, easing: 'linear' });
    },
    clock: c => {
      c.top('new');
      const k = [];
      for (let i = 0; i <= 24; i++) { const d = i * 15; k.push(mk(c.dir > 0 ? `conic-gradient(${ON} ${d}deg, ${OFF} 0)` : `conic-gradient(from ${-d}deg, ${ON} ${d}deg, ${OFF} 0)`)); }
      c.go(c.neu, k, { duration: 1000, easing: 'linear' });
    },
    circle: c => { c.top('new'); c.go(c.neu, [{ clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)' }], { duration: 900, easing: 'ease-in' }); },
    diamond: c => { c.top('new'); c.go(c.neu, [{ clipPath: 'polygon(50% 50%, 50% 50%, 50% 50%, 50% 50%)' }, { clipPath: 'polygon(50% -50%, 150% 50%, 50% 150%, -50% 50%)' }], { duration: 900, easing: 'ease-in' }); },
    plus: c => {
      c.top('new');
      const p = (a, l) => `polygon(${50 - a}% ${50 - l}%, ${50 + a}% ${50 - l}%, ${50 + a}% ${50 - a}%, ${50 + l}% ${50 - a}%, ${50 + l}% ${50 + a}%, ${50 + a}% ${50 + a}%, ${50 + a}% ${50 + l}%, ${50 - a}% ${50 + l}%, ${50 - a}% ${50 + a}%, ${50 - l}% ${50 + a}%, ${50 - l}% ${50 - a}%, ${50 - a}% ${50 - a}%)`;
      c.go(c.neu, [{ clipPath: p(0, 0) }, { clipPath: p(12, 80), offset: .45 }, { clipPath: p(80, 130) }], { duration: 1000, easing: 'ease-in' });
    },
    ripple: c => {
      c.top('new');
      const at = `${c.dir > 0 ? rnd(55, 95) : rnd(5, 45)}% ${rnd(20, 80)}%`;
      c.go(c.neu, [{ clipPath: `circle(0% at ${at})`, transform: 'scale(1.08)' }, { clipPath: `circle(150% at ${at})`, transform: 'scale(1)' }], { duration: 1200, easing: 'cubic-bezier(.3,.6,.3,1)' });
      c.go(c.old, [{ transform: 'scale(1)' }, { transform: 'scale(.94)' }], { duration: 1200 });
    },
    zoom: c => {
      c.top('new');
      c.go(c.old, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.6)', opacity: 0 }], { duration: 900, easing: 'ease-in' });
      c.go(c.neu, [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 900, easing: 'ease-out' });
    },
    flyThrough: c => {
      c.top('old');
      c.go(c.old, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(2.6)', opacity: 0 }], { duration: 900, easing: 'ease-in' });
      c.go(c.neu, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(.3)', opacity: 0, offset: .3 }, { transform: 'scale(1)', opacity: 1 }], { duration: 1100, easing: 'ease-out' });
    },
    newsflash: c => { c.top('new'); c.go(c.neu, [{ transform: 'scale(.02) rotate(-720deg)' }, { transform: 'scale(1) rotate(0deg)' }], { duration: 1000, easing: 'ease-out' }); },
    vortex: c => {
      c.top('old');
      c.go(c.old, [{ transform: 'none', filter: 'blur(0)', opacity: 1 }, { transform: `rotate(${540 * c.dir}deg) scale(0)`, filter: 'blur(8px)', opacity: 0 }], { duration: 1200, easing: 'ease-in' });
      c.go(c.neu, [{ opacity: 0, transform: `scale(1.3) rotate(${-30 * c.dir}deg)` }, { opacity: 0, offset: .45, transform: `scale(1.3) rotate(${-30 * c.dir}deg)` }, { opacity: 1, transform: 'none' }], { duration: 1300, easing: 'ease-out' });
    },
    wind: c => {
      c.top('old');
      c.go(c.old, [{ transform: 'none', opacity: 1, filter: 'blur(0)' }, { transform: `translateX(${-120 * c.dir}%) skewX(${25 * c.dir}deg) rotate(${-8 * c.dir}deg)`, opacity: 0, filter: 'blur(6px)' }], { duration: 1000, easing: 'ease-in' });
      c.go(c.neu, [{ opacity: 0, transform: `translateX(${12 * c.dir}%)` }, { opacity: 0, offset: .3, transform: `translateX(${12 * c.dir}%)` }, { opacity: 1, transform: 'none' }], { duration: 1100, easing: 'ease-out' });
    },
    airplane: c => {
      c.top('old');
      c.go(c.old, [{ transform: 'none' }, { transform: 'scale(.6, .25) rotate(-8deg)', offset: .35 }, { transform: `translate(${140 * c.dir}%, -170%) scale(.2, .08) rotate(${-25 * c.dir}deg)` }], { duration: 1300, easing: 'ease-in' });
    },
    crush: c => {
      c.top('old');
      c.go(c.old, [
        { transform: 'none', clipPath: 'polygon(0 0, 50% 0, 100% 0, 100% 50%, 100% 100%, 50% 100%, 0 100%, 0 50%)', filter: 'none' },
        { transform: 'scale(.6) rotate(6deg)', clipPath: 'polygon(10% 12%, 48% 22%, 88% 6%, 76% 50%, 92% 90%, 52% 78%, 8% 94%, 24% 48%)', filter: 'contrast(1.3) brightness(.85)', offset: .45 },
        { transform: 'translateY(170%) scale(.15) rotate(50deg)', clipPath: 'polygon(30% 30%, 50% 36%, 70% 28%, 64% 50%, 72% 70%, 50% 62%, 28% 72%, 36% 50%)', filter: 'contrast(1.3) brightness(.7)' }
      ], { duration: 1300, easing: 'ease-in' });
    },
    drape: c => {
      c.top('old');
      c.old.style.transformOrigin = '50% 100%';
      c.go(c.old, [{ transform: 'none', filter: 'none' }, { transform: 'scaleY(.6) skewX(-8deg)', filter: 'brightness(.8)', offset: .4 }, { transform: 'scaleY(0) skewX(10deg)', filter: 'brightness(.5)' }], { duration: 1100, easing: 'ease-in' });
    },
    fall: c => {
      c.persp(); c.top('old');
      c.old.style.transformOrigin = '50% 100%';
      c.go(c.old, [{ transform: 'rotateX(0deg)', filter: 'brightness(1)' }, { transform: 'rotateX(-88deg)', filter: 'brightness(.6)' }], { duration: 950, easing: 'cubic-bezier(.55,0,1,.45)' });
    },
    peel: c => {
      c.persp(); c.top('old');
      c.old.style.transformOrigin = c.dir > 0 ? '0% 0%' : '100% 0%';
      c.go(c.old, [{ transform: 'rotateY(0) rotateZ(0)', opacity: 1 }, { transform: `rotateY(${-85 * c.dir}deg) rotateZ(${-20 * c.dir}deg)`, opacity: .3 }], { duration: 1100, easing: 'cubic-bezier(.5,0,.9,.6)' });
    },
    flip: c => {
      c.persp();
      c.go(c.old, [{ transform: 'rotateY(0deg)', opacity: 1 }, { transform: `rotateY(${-90 * c.dir}deg)`, opacity: 1, offset: .5 }, { transform: `rotateY(${-90 * c.dir}deg)`, opacity: 0 }], { duration: 1000, easing: 'ease-in-out' });
      c.go(c.neu, [{ transform: `rotateY(${90 * c.dir}deg)`, opacity: 0 }, { transform: `rotateY(${90 * c.dir}deg)`, opacity: 0, offset: .5 }, { transform: `rotateY(${90 * c.dir}deg)`, opacity: 1, offset: .51 }, { transform: 'rotateY(0deg)', opacity: 1 }], { duration: 1000, easing: 'ease-in-out' });
    },
    rotate: c => {
      c.persp();
      c.go(c.old, [{ transform: 'rotateX(0deg)', opacity: 1 }, { transform: `rotateX(${90 * c.dir}deg)`, opacity: 1, offset: .5 }, { transform: `rotateX(${90 * c.dir}deg)`, opacity: 0 }], { duration: 1000, easing: 'ease-in-out' });
      c.go(c.neu, [{ transform: `rotateX(${-90 * c.dir}deg)`, opacity: 0 }, { transform: `rotateX(${-90 * c.dir}deg)`, opacity: 0, offset: .5 }, { transform: `rotateX(${-90 * c.dir}deg)`, opacity: 1, offset: .51 }, { transform: 'rotateX(0deg)', opacity: 1 }], { duration: 1000, easing: 'ease-in-out' });
    },
    cube: c => {
      c.persp(); c.top('old');
      const origin = `50% 50% ${-c.w / 2}px`;
      c.old.style.transformOrigin = origin; c.neu.style.transformOrigin = origin;
      c.go(c.old, [{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${-90 * c.dir}deg)` }], { duration: 1000, easing: 'ease-in-out' });
      c.go(c.neu, [{ transform: `rotateY(${90 * c.dir}deg)` }, { transform: 'rotateY(0deg)' }], { duration: 1000, easing: 'ease-in-out' });
    },
    box: c => {
      c.persp(); c.top('new');
      const origin = `50% 50% ${c.w / 2}px`;
      c.old.style.transformOrigin = origin; c.neu.style.transformOrigin = origin;
      c.go(c.old, [{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${90 * c.dir}deg)` }], { duration: 1000, easing: 'ease-in-out' });
      c.go(c.neu, [{ transform: `rotateY(${-90 * c.dir}deg)` }, { transform: 'rotateY(0deg)' }], { duration: 1000, easing: 'ease-in-out' });
    },
    gallery: c => {
      c.persp(); c.top('new');
      c.go(c.old, [{ transform: 'none' }, { transform: `translateX(${-115 * c.dir}%) rotateY(${40 * c.dir}deg) scale(.75)` }], { duration: 1100, easing: 'ease-in-out' });
      c.go(c.neu, [{ transform: `translateX(${115 * c.dir}%) rotateY(${-40 * c.dir}deg) scale(.75)` }, { transform: 'none' }], { duration: 1100, easing: 'ease-in-out' });
    },
    switch: c => {
      c.persp(); c.top('new');
      c.go(c.old, [{ transform: 'none', filter: 'brightness(1)' }, { transform: `translateX(${-55 * c.dir}%) rotateY(${45 * c.dir}deg) scale(.7)`, filter: 'brightness(.6)', offset: .5 }, { transform: 'translateZ(-400px) scale(.6)', filter: 'brightness(.3)', opacity: 0 }], { duration: 1100, easing: 'ease-in-out' });
      c.go(c.neu, [{ transform: `translateX(${55 * c.dir}%) rotateY(${-45 * c.dir}deg) scale(.7)` }, { transform: `translateX(${30 * c.dir}%) rotateY(${-25 * c.dir}deg) scale(.8)`, offset: .5 }, { transform: 'none' }], { duration: 1100, easing: 'ease-in-out' });
    },
    orbit: c => {
      c.persp(); c.top('new');
      c.go(c.old, [{ transform: 'none', opacity: 1 }, { transform: `translateX(${-60 * c.dir}%) translateZ(-700px) rotateY(${-70 * c.dir}deg)`, opacity: 0 }], { duration: 1200, easing: 'ease-in' });
      c.go(c.neu, [{ transform: `translateX(${60 * c.dir}%) translateZ(-700px) rotateY(${70 * c.dir}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 1200, easing: 'ease-out' });
    },
    ferris: c => {
      c.top('new');
      c.old.style.transformOrigin = c.neu.style.transformOrigin = '50% 260%';
      c.go(c.old, [{ transform: 'rotate(0deg)' }, { transform: `rotate(${-38 * c.dir}deg)` }], { duration: 1100, easing: 'ease-in-out' });
      c.go(c.neu, [{ transform: `rotate(${38 * c.dir}deg)` }, { transform: 'rotate(0deg)' }], { duration: 1100, easing: 'ease-in-out' });
    },
    doors: c => {
      c.persp();
      c.old.style.opacity = '0';
      const l = piece(c, 'inset(0 50% 0 0)'), r = piece(c, 'inset(0 0 0 50%)');
      l.style.transformOrigin = '0 50%'; r.style.transformOrigin = '100% 50%';
      [l, r].forEach(p => { p.style.zIndex = 3; p.style.opacity = '1'; });
      c.go(l, [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-100deg)', opacity: .4 }], { duration: 1100, easing: 'ease-in' });
      c.go(r, [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(100deg)', opacity: .4 }], { duration: 1100, easing: 'ease-in' });
      c.go(c.neu, [{ transform: 'scale(.85)' }, { transform: 'scale(1)' }], { duration: 1100, easing: 'ease-out' });
    },
    curtains: c => {
      c.old.style.opacity = '0';
      const l = piece(c, 'inset(0 50% 0 0)'), r = piece(c, 'inset(0 0 0 50%)');
      l.style.transformOrigin = '0 0'; r.style.transformOrigin = '100% 0';
      [l, r].forEach(p => { p.style.zIndex = 3; p.style.opacity = '1'; });
      c.go(l, [{ transform: 'none', filter: 'brightness(1)', opacity: 1 }, { transform: 'scaleX(.18) skewY(4deg)', filter: 'brightness(.55)', opacity: 1, offset: .8 }, { transform: 'scaleX(.12) skewY(4deg)', filter: 'brightness(.55)', opacity: 0 }], { duration: 1400, easing: 'cubic-bezier(.4,0,.2,1)' });
      c.go(r, [{ transform: 'none', filter: 'brightness(1)', opacity: 1 }, { transform: 'scaleX(.18) skewY(-4deg)', filter: 'brightness(.55)', opacity: 1, offset: .8 }, { transform: 'scaleX(.12) skewY(-4deg)', filter: 'brightness(.55)', opacity: 0 }], { duration: 1400, easing: 'cubic-bezier(.4,0,.2,1)' });
    },
    fracture: c => {
      c.old.style.opacity = '0';
      const cx = rnd(35, 65), cy = rnd(35, 65);
      const ring = [[0, 0], [25, 0], [50, 0], [75, 0], [100, 0], [100, 33], [100, 66], [100, 100], [75, 100], [50, 100], [25, 100], [0, 100], [0, 66], [0, 33]]
        .map(([a, b]) => [Math.min(Math.max(a + rnd(-6, 6), 0), 100), Math.min(Math.max(b + rnd(-6, 6), 0), 100)]);
      ring.forEach((p, i) => {
        const q = ring[(i + 1) % ring.length];
        const sh = piece(c, `polygon(${cx}% ${cy}%, ${p[0]}% ${p[1]}%, ${q[0]}% ${q[1]}%)`);
        sh.style.zIndex = 3; sh.style.opacity = '1';
        const mx = (p[0] + q[0]) / 2 - cx, my = (p[1] + q[1]) / 2 - cy;
        c.go(sh, [
          { transform: 'none' },
          { transform: `translate(${mx * .06}%, ${my * .06}%)`, offset: .18 },
          { transform: `translate(${mx * .9}%, ${130 + rnd(0, 40)}%) rotate(${rnd(-90, 90)}deg)` }
        ], { duration: 1300, delay: rnd(0, 200), easing: 'cubic-bezier(.5,0,1,.6)' });
      });
    },
    shred: c => {
      strips(c, 14, true, (p, i) => {
        p.style.zIndex = 3; p.style.opacity = '1';
        c.go(p, [{ transform: 'none' }, { transform: `translateY(${(i % 2 ? 1 : -1) * rnd(110, 140)}%) rotate(${rnd(-6, 6)}deg)` }], { duration: 1000, delay: rnd(0, 300), easing: 'ease-in' });
      });
    },
    comb: c => {
      strips(c, 10, false, (p, i) => {
        p.style.zIndex = 3; p.style.opacity = '1';
        c.go(p, [{ transform: 'none' }, { transform: `translateX(${(i % 2 ? 1 : -1) * 105}%)` }], { duration: 850, delay: i * 30, easing: 'cubic-bezier(.6,0,.4,1)' });
      });
    },
    honeycomb: c => { c.top('old'); tiles(c, 'hex'); },
    glitter: c => { c.top('old'); tiles(c, 'pent'); }
  };
  const FX_NAMES = Object.keys(FX);
  let lastFx = null, running = null;
  function transition(ghost, dir) {
    const wrap = $('#slide-wrap');
    if (running) running();                                   // si cambian rápido, se corta la anterior
    let kind;
    do { kind = FX_NAMES[Math.floor(Math.random() * FX_NAMES.length)]; } while (kind === lastFx && FX_NAMES.length > 1);
    lastFx = kind;
    const w = slideEl.offsetWidth, h = +ghost.dataset.h;
    Object.assign(ghost.style, { position: 'absolute', left: slideEl.offsetLeft + 'px', top: slideEl.offsetTop + 'px', width: w + 'px', height: h + 'px', margin: 0 });
    ghost.removeAttribute('id'); ghost.classList.add('ghost'); ghost.setAttribute('aria-hidden', 'true'); ghost.inert = true;
    wrap.appendChild(ghost);
    wrap.classList.add('tr');
    slideEl.dataset.fx = kind;
    const anims = [], extra = [];
    const c = {
      old: ghost, neu: slideEl, dir, w, h, wrap, extra,
      go: (el, kf, o) => anims.push(el.animate(kf, { fill: 'both', ...o })),
      // quién va encima: z-index fijo para que nunca se encimen al revés
      top: who => { ghost.style.zIndex = who === 'old' ? 2 : 0; slideEl.style.zIndex = who === 'old' ? 1 : 2; },
      persp: () => wrap.classList.add('persp')
    };
    c.top('new');
    FX[kind](c);
    const end = () => {
      anims.forEach(a => a.cancel());
      ghost.remove();
      extra.forEach(e => e.remove());
      Object.assign(slideEl.style, { transformOrigin: '', zIndex: '' });
      delete slideEl.dataset.fx;
      wrap.classList.remove('persp', 'tr');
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
    // tiempo en cada slide (cada prenda, la bolsa...)
    const sec = slideId(slides[current]);
    if (seccionActual !== sec) { window.bcSection && seccionActual && window.bcSection.close(seccionActual); seccionActual = sec; window.bcSection && window.bcSection.open(sec); }
    notesEl.textContent = userNotes[current] ?? (slides[current].type === 'product' ? slides[current].p.info.join('\n') : '');
    const s = slides[current];
    history.replaceState(null, '', s.type === 'product' ? '#' + s.p.code : s.type === 'bag' ? '#bag' : location.pathname);
    document.title = s.type === 'product' ? `${s.p.code} ${s.p.name} — Merch de Ben Carrillo` : 'Merch oficial de Ben Carrillo — Tienda';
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
        track('tienda_agregar', p.code + ' / ' + st.size, p.price, true);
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
          track('checkout_inicio', bag.map(i => i.code + 'x' + i.qty).join(','), t.total, true);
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
          track('compra', d.id, totals().total, true);
          lastOrder = { id: d.id, name: d.payer?.name?.given_name };
          bag = []; saveBag(); refresh();
        }),
        onError: () => box.insertAdjacentHTML('beforeend', '<p class="small">Something failed with PayPal. Try again.</p>')
      }).render(box);
    }).catch(() => { if (box.isConnected) box.textContent = 'PayPal could not load. Check your connection and try again.'; });
  }

  /* ---------- arranque ---------- */
  // productos: primero los del panel (/api); si no hay servidor (GitHub Pages), products.json
  fetch('/api/content/shop', { cache: 'no-cache' })
    .then(r => (r.ok ? r.json() : Promise.reject()))
    .catch(() => fetch('products.json', { cache: 'no-cache' }).then(r => r.json()))
    .then(d => {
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
