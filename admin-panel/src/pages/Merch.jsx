import React, { useEffect, useState } from 'react';
import api from '../api.js';
import subir from '../lib/subir.js';
import { useConfirm } from '../ConfirmContext.jsx';

const VACIO = { codigo: '', nombre: '', precio: 0, imagen: '', tallas: [{ talla: 'S', stock: 0 }, { talla: 'M', stock: 0 }, { talla: 'L', stock: 0 }, { talla: 'XL', stock: 0 }], info: [], activo: true, orden: 0 };

function Producto({ inicial, onGuardado, onBorrado, onCancelar }) {
  const confirm = useConfirm();
  const [p, setP] = useState(() => ({ ...inicial, info: inicial.info || [], tallas: inicial.tallas || [] }));
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const cambia = (k, v) => { setP((x) => ({ ...x, [k]: v })); setMsg(''); };
  const nuevo = !inicial.id;
  const total = p.tallas.reduce((n, t) => n + (Number(t.stock) || 0), 0);

  async function guardar() {
    setError(''); setGuardando(true);
    try {
      const body = JSON.stringify({ ...p, precio: Number(p.precio), info: p.info.filter((l) => l.trim()) });
      const guardado = nuevo
        ? await api('/admin/content/productos', { method: 'POST', body })
        : await api('/admin/content/productos/' + inicial.id, { method: 'PUT', body });
      setMsg('Guardado ✓');
      onGuardado(guardado);
    } catch (e) { setError(e.message); } finally { setGuardando(false); }
  }
  async function borrar() {
    const ok = await confirm({ title: '¿Borrar esta prenda?', message: `${p.codigo} — ${p.nombre} va a desaparecer de la tienda. Si solo querés esconderla, quitale "Visible en la tienda".`, confirmLabel: 'Sí, borrar' });
    if (!ok) return;
    await api('/admin/content/productos/' + inicial.id, { method: 'DELETE' });
    onBorrado(inicial.id);
  }
  async function foto(e) {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    setError(''); setSubiendo(true);
    try { const r = await subir('/admin/content/imagen', f); cambia('imagen', r.url); }
    catch (err) { setError(err.message); } finally { setSubiendo(false); }
  }
  const setTalla = (i, k, v) => cambia('tallas', p.tallas.map((t, j) => (j === i ? { ...t, [k]: v } : t)));

  return (
    <div className={'ap-panel ap-merch' + (p.activo ? '' : ' ap-merch-off')}>
      <div className="ap-merch-foto">
        {p.imagen ? <img src={p.imagen} alt="" /> : <span className="ap-empty">Sin foto</span>}
        <label className="ap-btn-small" style={{ cursor: 'pointer' }}>
          {subiendo ? 'Subiendo…' : p.imagen ? 'Cambiar foto' : 'Subir foto'}
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={foto} hidden />
        </label>
      </div>
      <div className="ap-merch-datos">
        <div className="ap-merch-fila">
          <label className="ap-mini">Código<input className="ap-input" value={p.codigo} onChange={(e) => cambia('codigo', e.target.value.toUpperCase())} placeholder="TS-02" /></label>
          <label className="ap-mini" style={{ flex: '2 1 200px' }}>Nombre<input className="ap-input" value={p.nombre} onChange={(e) => cambia('nombre', e.target.value)} placeholder="T-SHIRT" /></label>
          <label className="ap-mini">Precio<input className="ap-input" type="number" min="0" step="0.01" value={p.precio} onChange={(e) => cambia('precio', e.target.value)} /></label>
          <label className="ap-mini" style={{ maxWidth: 90 }}>Orden<input className="ap-input" type="number" value={p.orden} onChange={(e) => cambia('orden', e.target.value)} /></label>
        </div>

        <div className="ap-mini" style={{ marginTop: 10 }}>Tallas y existencias <span style={{ opacity: 0.6 }}>(0 = agotada · total: {total})</span></div>
        <div className="ap-tallas">
          {p.tallas.map((t, i) => (
            <div key={i} className="ap-talla">
              <input className="ap-input" value={t.talla} onChange={(e) => setTalla(i, 'talla', e.target.value.toUpperCase())} aria-label="Talla" />
              <input className="ap-input" type="number" min="0" value={t.stock} onChange={(e) => setTalla(i, 'stock', e.target.value)} aria-label={'Existencias ' + t.talla} />
              <button className="ap-x" title="Quitar talla" onClick={() => cambia('tallas', p.tallas.filter((_, j) => j !== i))}>×</button>
            </div>
          ))}
          <button className="ap-btn-small" style={{ background: 'var(--paper)' }} onClick={() => cambia('tallas', [...p.tallas, { talla: '', stock: 0 }])}>+ Talla</button>
        </div>

        <label className="ap-mini" style={{ marginTop: 10 }}>Información (una línea por renglón)
          <textarea className="ap-input" rows={3} value={p.info.join('\n')} onChange={(e) => cambia('info', e.target.value.split('\n'))} placeholder={'HEAVYWEIGHT T-SHIRT\n100% COTTON'} />
        </label>

        <div className="ap-merch-acciones">
          <label className="ap-mono" style={{ fontSize: '0.75rem', display: 'flex', gap: 6, alignItems: 'center' }}>
            <input type="checkbox" checked={p.activo} onChange={(e) => cambia('activo', e.target.checked)} /> Visible en la tienda
          </label>
          <span style={{ flex: 1 }} />
          {msg && <span className="ap-mono" style={{ fontSize: '0.72rem' }}>{msg}</span>}
          {nuevo && <button className="ap-btn-small" style={{ background: 'var(--paper)' }} onClick={onCancelar}>Cancelar</button>}
          {!nuevo && <button className="ap-btn-small" style={{ background: 'var(--red)', color: 'var(--paper)' }} onClick={borrar}>Borrar</button>}
          <button className="ap-btn-small" onClick={guardar} disabled={guardando || subiendo}>{guardando ? 'Guardando…' : 'Guardar'}</button>
        </div>
        {error && <p className="ap-error">{error}</p>}
      </div>
    </div>
  );
}

function AjustesTienda() {
  const [t, setT] = useState(null);
  const [msg, setMsg] = useState('');
  useEffect(() => { api('/admin/content/tienda').then(setT).catch(() => {}); }, []);
  if (!t) return null;
  const cambia = (k, v) => { setT((x) => ({ ...x, [k]: v })); setMsg(''); };
  async function guardar() {
    try { setT(await api('/admin/content/tienda', { method: 'PUT', body: JSON.stringify(t) })); setMsg('Guardado ✓'); }
    catch (e) { setMsg(e.message); }
  }
  return (
    <div className="ap-panel" style={{ marginBottom: 20 }}>
      <h3>Pago y envío</h3>
      <div className="ap-merch-fila">
        <label className="ap-mini" style={{ flex: '3 1 260px' }}>PayPal Client ID
          <input className="ap-input" value={t.paypalClientId} onChange={(e) => cambia('paypalClientId', e.target.value)} placeholder="AaBb… (developer.paypal.com → Apps & Credentials)" />
        </label>
        <label className="ap-mini" style={{ maxWidth: 110 }}>Moneda<input className="ap-input" value={t.currency} onChange={(e) => cambia('currency', e.target.value.toUpperCase())} maxLength={3} /></label>
      </div>
      <div className="ap-merch-fila" style={{ marginTop: 10 }}>
        <label className="ap-mini">Costo de envío<input className="ap-input" type="number" min="0" step="0.01" value={t.shipping} onChange={(e) => cambia('shipping', e.target.value)} /></label>
        <label className="ap-mini">Envío gratis desde<input className="ap-input" type="number" min="0" step="0.01" value={t.freeShippingFrom} onChange={(e) => cambia('freeShippingFrom', e.target.value)} /></label>
        <label className="ap-mini" style={{ flex: '2 1 200px' }}>Envíos a<input className="ap-input" value={t.shipsTo} onChange={(e) => cambia('shipsTo', e.target.value)} /></label>
      </div>
      <div className="ap-merch-acciones">
        <span className="ap-mono" style={{ fontSize: '0.7rem', opacity: 0.7 }}>{t.paypalClientId ? 'PayPal activo en la tienda.' : 'Sin Client ID, la bolsa dice "PayPal checkout coming soon".'}</span>
        <span style={{ flex: 1 }} />
        {msg && <span className="ap-mono" style={{ fontSize: '0.72rem' }}>{msg}</span>}
        <button className="ap-btn-small" onClick={guardar}>Guardar</button>
      </div>
    </div>
  );
}

export default function Merch() {
  const [productos, setProductos] = useState(null);
  const [nuevo, setNuevo] = useState(false);
  useEffect(() => { api('/admin/content/productos').then(setProductos).catch(() => setProductos([])); }, []);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 8 }}>
        <h2>Merch (carrito)</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <a className="ap-btn-small" style={{ background: 'var(--paper)' }} href="/shop/" target="_blank" rel="noreferrer">Ver tienda ↗</a>
          {!nuevo && <button className="ap-btn-small" onClick={() => setNuevo(true)}>+ Nueva prenda</button>}
        </div>
      </div>
      <p className="ap-mono" style={{ fontSize: '0.72rem', opacity: 0.7, marginBottom: 20, maxWidth: 760 }}>
        Lo que guardés aquí aparece en la tienda (cada prenda es una slide). Las existencias son por talla: con 0 la talla sale tachada y, si todas están en 0, la prenda sale "SOLD OUT". Las existencias no bajan solas con cada compra: revisá tus pedidos en PayPal y ajustalas aquí.
      </p>
      <AjustesTienda />
      {nuevo && <Producto inicial={VACIO} onGuardado={(p) => { setProductos((l) => [...l, p]); setNuevo(false); }} onCancelar={() => setNuevo(false)} />}
      {!productos ? <p className="ap-empty">Cargando…</p> : productos.map((p) => (
        <Producto key={p.id} inicial={p}
          onGuardado={(g) => setProductos((l) => l.map((x) => (x.id === g.id ? g : x)))}
          onBorrado={(id) => setProductos((l) => l.filter((x) => x.id !== id))} />
      ))}
    </div>
  );
}
