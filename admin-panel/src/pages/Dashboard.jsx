import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts';
import api from '../api.js';
import Locations from '../components/Locations.jsx';

// colores de la página: azul, negro, rojo, grises y el morado de Discord
const COLORS = ['#1a1aff', '#000000', '#ef0000', '#8a8a8a', '#5865f2', '#c8c8c8', '#ffde00', '#00a651'];
const DIAS_SEMANA = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const PASOS_TOUR = { 1: '1 · CHACARA', 2: '2 · el bus arranca', 3: '3 · fue a la gira' };
const IDIOMAS = {
  en: 'English', es: 'Español', cak: 'Kaqchikel', ar: 'العربية', chapin: 'Chapín', la: 'Latín', tok: 'toki pona',
  eo: 'Esperanto', is: 'Íslenska', eu: 'Euskara', cy: 'Cymraeg', ka: 'ქართული', mn: 'Монгол', sw: 'Kiswahili',
  haw: 'Hawaiano', pirate: 'Pirata', emoji: 'Emoji', 'en-AU': 'Australia 🙃',
};
const dinero = (n) => '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);

function Card({ label, value, live }) {
  return (
    <div className="ap-card">
      <div className="ap-card-label">{label}</div>
      <div className={'ap-card-value' + (live ? ' ap-live' : '')}>{value}</div>
    </div>
  );
}
function Panel({ title, full, children }) {
  return (
    <div className={'ap-panel' + (full ? ' ap-panel-full' : '')}>
      <h3>{title}</h3>
      {children}
    </div>
  );
}
const Vacio = () => <p className="ap-empty">Todavía no hay datos suficientes acá.</p>;
const Numero = ({ valor, label }) => (
  <div style={{ textAlign: 'center' }}>
    <div className="ap-card-value">{valor}</div>
    <div className="ap-card-label">{label}</div>
  </div>
);
const Flecha = () => <div className="ap-mono" style={{ fontSize: 24 }}>→</div>;

export default function Dashboard() {
  const [dias, setDias] = useState(30);
  const [referrer, setReferrer] = useState('');
  const [dispositivo, setDispositivo] = useState('');
  const [d, setD] = useState({});
  const pon = (k) => (v) => setD((prev) => ({ ...prev, [k]: v }));

  const segmento = (() => {
    const p = new URLSearchParams();
    if (referrer) p.set('referrer', referrer);
    if (dispositivo) p.set('dispositivo', dispositivo);
    const s = p.toString();
    return s ? '&' + s : '';
  })();

  // lo que depende del rango de fechas y del segmento
  useEffect(() => {
    const q = (ruta, k) => api('/admin/' + ruta + (ruta.includes('?') ? '' : '?1=1') + segmento).then(pon(k)).catch(() => {});
    q('overview', 'overview');
    q('visitas-por-dia?dias=' + dias, 'visitasPorDia');
    q('nuevos-vs-recurrentes?dias=' + dias, 'nuevos');
    q('origenes?dias=' + dias, 'origenes');
    q('heatmap-horas', 'heatmap');
    q('tiempo-por-seccion', 'tiempo');
    q('clicks-top', 'clicks');
    q('embudo-tienda', 'tienda');
    q('productos-top', 'productos');
    q('embudo-tour', 'tour');
    q('idiomas', 'idiomas');
    q('explosiones', 'explosiones');
    q('demo', 'demo');
    q('plataformas-musica', 'musica');
    q('serie?tipo=suscripcion&dias=' + dias, 'suscripciones');
    q('serie?tipo=compra&dias=' + dias, 'ventas');
  }, [dias, referrer, dispositivo]);

  // distribuciones (no se filtran por sí mismas)
  useEffect(() => {
    api('/admin/dispositivos').then(pon('dispositivos')).catch(() => {});
    api('/admin/navegadores').then(pon('navegadores')).catch(() => {});
    api('/admin/referrers').then(pon('referrers')).catch(() => {});
  }, []);

  // "activos ahora" se refresca solo cada 30 s
  useEffect(() => {
    const i = setInterval(() => api('/admin/overview?1=1' + segmento).then(pon('overview')).catch(() => {}), 30000);
    return () => clearInterval(i);
  }, [referrer, dispositivo]);

  const o = d.overview;
  const lista = (k) => d[k] || [];
  const heatmap = lista('heatmap');
  const heatmapMax = Math.max(1, ...heatmap.map((h) => Number(h.cantidad)));
  const heatmapValor = (dow, hora) => {
    const f = heatmap.find((h) => Number(h.dow) === dow && Number(h.hora) === hora);
    return f ? Number(f.cantidad) : 0;
  };
  const selectStyle = { padding: '6px 8px', border: '1px solid #000', background: '#fff', fontSize: '0.8rem' };
  const labelStyle = { fontSize: '0.65rem', textTransform: 'uppercase', opacity: 0.65, display: 'block', marginBottom: 4 };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 12 }}>
        <h2>Dashboard</h2>
        <div style={{ display: 'flex', gap: 6 }}>
          {[7, 30, 90].map((n) => (
            <button key={n} className="ap-btn-small" onClick={() => setDias(n)}
              style={{ background: dias === n ? '#000' : '#fff', color: dias === n ? '#fff' : '#000' }}>
              {n} días
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 20 }}>
        <div>
          <label className="ap-mono" style={labelStyle}>Origen</label>
          <select className="ap-mono" style={selectStyle} value={referrer} onChange={(e) => setReferrer(e.target.value)}>
            <option value="">Todos</option>
            {lista('referrers').map((r) => <option key={r.referrer} value={r.referrer}>{r.referrer}</option>)}
          </select>
        </div>
        <div>
          <label className="ap-mono" style={labelStyle}>Dispositivo</label>
          <select className="ap-mono" style={selectStyle} value={dispositivo} onChange={(e) => setDispositivo(e.target.value)}>
            <option value="">Todos</option>
            {lista('dispositivos').map((x) => <option key={x.dispositivo} value={x.dispositivo}>{x.dispositivo}</option>)}
          </select>
        </div>
        {(referrer || dispositivo) && (
          <button className="ap-btn-small" style={{ alignSelf: 'flex-end' }} onClick={() => { setReferrer(''); setDispositivo(''); }}>Quitar filtros</button>
        )}
      </div>

      <div className="ap-cards-row">
        <Card label="Activos ahora" value={o ? o.activosAhora : '—'} live />
        <Card label="Visitas hoy" value={o ? o.visitasHoy : '—'} />
        <Card label="Visitas esta semana" value={o ? o.visitasSemana : '—'} />
        <Card label="Visitas este mes" value={o ? o.visitasMes : '—'} />
        <Card label="Pico histórico conectados" value={o ? o.picoHistorico : '—'} />
        <Card label="En la mailing list" value={o ? o.suscriptores : '—'} />
      </div>

      <div className="ap-grid">
        <Panel title={`Visitas por día (${dias} días)`}>
          {!lista('visitasPorDia').length ? <Vacio /> : (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={d.visitasPorDia}>
                <CartesianGrid stroke="#e6e6e6" />
                <XAxis dataKey="dia" tick={{ fontSize: 10 }} tickFormatter={(x) => x.slice(5)} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip />
                <Line type="monotone" dataKey="visitas" stroke="#1a1aff" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </Panel>

        <Panel title={`Nuevos vs. recurrentes (${dias} días)`}>
          {!lista('nuevos').length ? <Vacio /> : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={d.nuevos}>
                <CartesianGrid stroke="#e6e6e6" />
                <XAxis dataKey="dia" tick={{ fontSize: 10 }} tickFormatter={(x) => x.slice(5)} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="nuevos" stackId="a" name="Nuevos" fill="#000000" />
                <Bar dataKey="recurrentes" stackId="a" name="Recurrentes" fill="#1a1aff" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Panel>

        <Panel title="Mapa de calor: día × hora (90 días)" full>
          {!heatmap.length ? <Vacio /> : (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <span style={{ width: 28, flex: 'none' }}></span>
                <div className="ap-heatmap" style={{ flex: 1 }}>
                  {Array.from({ length: 24 }).map((_, h) => <span key={h} className="ap-mono ap-heatmap-hora">{h % 3 === 0 ? h : ''}</span>)}
                </div>
              </div>
              {DIAS_SEMANA.map((nombre, dow) => (
                <div key={dow} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                  <span className="ap-mono" style={{ fontSize: 10, width: 28 }}>{nombre}</span>
                  <div className="ap-heatmap" style={{ flex: 1 }}>
                    {Array.from({ length: 24 }).map((_, h) => {
                      const v = heatmapValor(dow, h);
                      return <div key={h} className="ap-heatmap-cell" title={`${nombre} ${h}:00 — ${v} visitas`} style={{ background: `rgba(26,26,255,${0.08 + (v / heatmapMax) * 0.85})` }} />;
                    })}
                  </div>
                </div>
              ))}
              <p className="ap-mono" style={{ fontSize: 10, opacity: 0.6, marginTop: 8 }}>Cada columna es una hora (0 a 23, hora de Guatemala) — más oscuro = más tráfico.</p>
            </div>
          )}
        </Panel>

        <Panel title="Tiempo promedio por sección">
          {!lista('tiempo').length ? <Vacio /> : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={d.tiempo} layout="vertical">
                <CartesianGrid stroke="#e6e6e6" />
                <XAxis type="number" tick={{ fontSize: 10 }} unit="s" />
                <YAxis type="category" dataKey="seccion" tick={{ fontSize: 10 }} width={110} />
                <Tooltip />
                <Bar dataKey="segundos_promedio" name="Segundos" fill="#1a1aff" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Panel>

        <Panel title="Elementos más clickeados">
          {!lista('clicks').length ? <Vacio /> : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={d.clicks} layout="vertical">
                <CartesianGrid stroke="#e6e6e6" />
                <XAxis type="number" tick={{ fontSize: 10 }} allowDecimals={false} />
                <YAxis type="category" dataKey="detalle" tick={{ fontSize: 9 }} width={120} />
                <Tooltip />
                <Bar dataKey="cantidad" name="Clics" fill="#000000" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Panel>

        <Panel title="Embudo: Tienda → Bolsa → PayPal → Compra">
          {!d.tienda ? <Vacio /> : (
            <div>
              <div style={{ display: 'flex', gap: 16, alignItems: 'center', justifyContent: 'center', padding: '16px 0', flexWrap: 'wrap' }}>
                <Numero valor={d.tienda.vio} label="Vieron la tienda" /><Flecha />
                <Numero valor={d.tienda.agrego} label="Agregaron a la bolsa" /><Flecha />
                <Numero valor={d.tienda.checkout} label="Abrieron PayPal" /><Flecha />
                <Numero valor={d.tienda.compro} label="Compraron" />
              </div>
              <p className="ap-mono" style={{ textAlign: 'center', fontSize: 12, opacity: 0.75 }}>
                {pct(d.tienda.compro, d.tienda.vio)}% conversión · {d.tienda.pedidos} pedidos · {dinero(d.tienda.ventas)} en ventas
              </p>
            </div>
          )}
        </Panel>

        <Panel title="Prendas más agregadas a la bolsa">
          {!lista('productos').length ? <Vacio /> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={d.productos} layout="vertical">
                <CartesianGrid stroke="#e6e6e6" />
                <XAxis type="number" tick={{ fontSize: 10 }} allowDecimals={false} />
                <YAxis type="category" dataKey="producto" tick={{ fontSize: 10 }} width={110} />
                <Tooltip />
                <Bar dataKey="cantidad" name="Veces" fill="#1a1aff" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Panel>

        <Panel title="El bus de TOUR: clic por clic">
          {!lista('tour').length ? <Vacio /> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={d.tour}>
                <CartesianGrid stroke="#e6e6e6" />
                <XAxis dataKey="paso" tick={{ fontSize: 10 }} tickFormatter={(p) => PASOS_TOUR[p] || p} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip labelFormatter={(p) => PASOS_TOUR[p] || p} />
                <Bar dataKey="cantidad" name="Personas" fill="#ef0000" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Panel>

        <Panel title="Idioma que eligen">
          {!lista('idiomas').length ? <Vacio /> : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={d.idiomas.map((x) => ({ ...x, nombre: IDIOMAS[x.idioma] || x.idioma }))} dataKey="cantidad" nameKey="nombre" outerRadius={70}>
                  {d.idiomas.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Panel>

        <Panel title="Explosiones del sitio (Discord a la esquina)">
          {!d.explosiones ? <Vacio /> : (
            <div style={{ textAlign: 'center', padding: '16px 0' }}>
              <div className="ap-card-value">{pct(d.explosiones.personas, d.explosiones.totalVisitantes)}%</div>
              <div className="ap-card-label">de las visitas hicieron explotar el sitio ({d.explosiones.personas} de {d.explosiones.totalVisitantes}) · {d.explosiones.veces} explosiones</div>
              {d.explosiones.restauradas.length > 0 && (
                <p className="ap-mono" style={{ fontSize: 11, opacity: 0.7, marginTop: 10 }}>
                  Lo arreglaron: {d.explosiones.restauradas.map((r) => `${r.como === 'agitar' ? 'agitando el cel' : 'con el botón'} (${r.cantidad})`).join(' · ')}
                </p>
              )}
            </div>
          )}
        </Panel>

        <Panel title="Dispositivo">
          {!lista('dispositivos').length ? <Vacio /> : (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={d.dispositivos} dataKey="cantidad" nameKey="dispositivo" outerRadius={60}>
                  {d.dispositivos.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip /><Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Panel>

        <Panel title="Navegador">
          {!lista('navegadores').length ? <Vacio /> : (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={d.navegadores} dataKey="cantidad" nameKey="navegador" outerRadius={60}>
                  {d.navegadores.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip /><Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Panel>

        <Locations />

        <Panel title={`De dónde vienen (últimos ${dias} días)`}>
          {!lista('origenes').length ? <Vacio /> : (
            <table className="ap-table">
              <thead><tr><th>Origen</th><th>Visitas</th><th>Personas</th></tr></thead>
              <tbody>{d.origenes.map((x) => <tr key={x.origen}><td>{x.origen}</td><td>{x.visitas}</td><td>{x.personas}</td></tr>)}</tbody>
            </table>
          )}
        </Panel>

        <Panel title="Plataforma de música más clickeada">
          {!lista('musica').length ? <Vacio /> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={d.musica}>
                <CartesianGrid stroke="#e6e6e6" />
                <XAxis dataKey="plataforma" tick={{ fontSize: 9 }} tickFormatter={(x) => x.replace('musica-', '')} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="cantidad" name="Clics" fill="#000000" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Panel>

        <Panel title="Canción demo (NEW SONG)">
          {!d.demo ? <Vacio /> : (
            <div style={{ display: 'flex', gap: 24, justifyContent: 'center', padding: '16px 0', flexWrap: 'wrap' }}>
              <Numero valor={d.demo.plays} label="Reproducciones" />
              <Numero valor={d.demo.personas} label="Personas que le dieron play" />
              <Numero valor={d.demo.promedioEscuchado + '%'} label="Escuchado en promedio" />
              <Numero valor={d.demo.completas} label="La escucharon completa" />
            </div>
          )}
        </Panel>

        <Panel title={`Nuevos en la mailing list (${dias} días)`}>
          {!lista('suscripciones').length ? <Vacio /> : (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={d.suscripciones}>
                <CartesianGrid stroke="#e6e6e6" />
                <XAxis dataKey="dia" tick={{ fontSize: 10 }} tickFormatter={(x) => x.slice(5)} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip />
                <Line type="monotone" dataKey="cantidad" name="Suscripciones" stroke="#ef0000" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </Panel>

        <Panel title={`Ventas por día (${dias} días)`}>
          {!lista('ventas').length ? <Vacio /> : (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={d.ventas}>
                <CartesianGrid stroke="#e6e6e6" />
                <XAxis dataKey="dia" tick={{ fontSize: 10 }} tickFormatter={(x) => x.slice(5)} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip formatter={(v, n) => (n === 'Ventas' ? dinero(v) : v)} />
                <Line type="monotone" dataKey="valor" name="Ventas" stroke="#1a1aff" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </Panel>
      </div>
    </div>
  );
}
