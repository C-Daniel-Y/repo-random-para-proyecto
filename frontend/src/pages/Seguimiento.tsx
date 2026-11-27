import { useRef, useState } from 'react';
import { CircleQuestionMark } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import Referencias from '../components/Referencia';
import BandejaPendientes from '../components/BandejaPendientes';
import { useAutenticacion } from '../context/ContextoAutenticacion';
import Corte, { SelectorCorte } from '../components/Corte';
import { numero, porcentaje, useCorte, type Datos, type Indicador } from '../data/indicadores';

function Estado({ f }: { f: Indicador }) {
  const clase =
    f.avance === null
      ? 'pendiente'
      : f.avance >= 100
        ? 'alcanzada'
        : f.avance >= 80
          ? 'bajo-meta'
          : 'critica';
  const texto =
    f.avance === null
      ? 'Datos pendientes'
      : f.avance >= 100
        ? 'Meta alcanzada'
        : f.avance >= 80
          ? 'En riesgo (≥80%)'
          : 'Bajo la meta (<80%)';
  return <span className={`estado ${clase}`}>{texto}</span>;
}

function Detalle({ f }: { f: Indicador }) {
  return <details><summary>{f.codigo} · {f.nombre}<span className="ver-detalle">Ver cálculo y fuentes</span></summary><div className="detalle">
    <p><b>Denominador.</b> {f.grupo}. Fuente: {f.fuente || 'Pendiente de ingreso'}.</p>
    <p><b>Meta local.</b> {porcentaje(f.meta)} · referencia inicial {f.verificacion}. Meta en cantidad: {numero(f.objetivo)}.</p>
    <p><b>Cálculo.</b> {numero(f.n)} ÷ {numero(f.d)} × 100 = {porcentaje(f.cobertura)}.
      Avance: {porcentaje(f.cobertura)} ÷ {porcentaje(f.meta)} × 100 = {porcentaje(f.avance)}.</p>
    {f.motivos.map(m => <p key={m}>{m}</p>)}
    {f.aportes.map(a => <p key={a.periodo}>{a.archivo} · {a.celda_n} = {numero(a.n)}
      {a.celda_d && <> · {a.celda_d} = {numero(a.d)}</>}</p>)}
  </div></details>;
}
function Tabla({ filas }: { filas: Indicador[] }) {
  return <div className="desborde"><table className="tabla-resultados"><thead><tr><th>Indicador y fuentes</th><th>Numerador</th><th>Denominador</th><th>Cobertura</th><th>Meta local</th><th>Avance</th></tr></thead>
    <tbody>{filas.map(f => <tr key={f.codigo}><td className="celda-indicador"><Estado f={f} /><Detalle f={f} />{f.motivos.length > 0 && <small>{f.motivos.join(' · ')}</small>}</td>
    <td data-label="Numerador">{numero(f.n)}</td><td data-label="Denominador">{numero(f.d)}</td><td data-label="Cobertura">{porcentaje(f.cobertura)}</td><td data-label="Meta local">{porcentaje(f.meta)}</td><td data-label="Avance"><strong>{porcentaje(f.avance)}</strong></td></tr>)}</tbody></table></div>;
}
function Comparar({ filas }: { filas: Indicador[] }) {
  const [anterior, setAnterior] = useState('2026-05');
  const { datos, error } = useCorte(anterior, 0);
  return <div className="tarjeta"><h2>Comparación de cobertura entre períodos</h2><SelectorCorte titulo="Comparar con" periodo={anterior} cambiar={setAnterior} />
    {error && <p role="alert">{error}</p>}{datos && <div className="desborde"><table><thead><tr><th>Indicador</th><th>Período comparado</th><th>Período seleccionado</th><th>Variación (puntos porcentuales)</th></tr></thead><tbody>
      {filas.map(f => { const previa = datos.filas.find(x => x.codigo === f.codigo)?.cobertura ?? null;
        return <tr key={f.codigo}><td>{f.codigo} · {f.nombre}</td><td>{porcentaje(previa)}</td><td>{porcentaje(f.cobertura)}</td>
          <td>{numero(previa !== null && f.cobertura !== null ? f.cobertura-previa : null)}</td></tr>;
      })}</tbody></table></div>}
  </div>;
}

function GraficosPanel({ validas, pendientes }: { validas: Indicador[]; pendientes: number }) {
  if (validas.length === 0) return null;

  const datosBarras = validas.map((f) => ({
    codigo: f.codigo,
    nombre: f.nombre,
    Cobertura: Number((f.cobertura ?? 0).toFixed(2)),
    'Meta Local': Number(f.meta.toFixed(2)),
    Avance: Number((f.avance ?? 0).toFixed(2)),
  }));

  const cumplidas = validas.filter((f) => (f.avance ?? 0) >= 100).length;
  const enRiesgo = validas.filter((f) => (f.avance ?? 0) >= 80 && (f.avance ?? 0) < 100).length;
  const criticas = validas.filter((f) => (f.avance ?? 0) < 80).length;

  const segmentos = [
    { name: 'Bajo la meta (<80%)', value: criticas, color: '#EF4444' },
    { name: 'En riesgo (80% a menos de 100%)', value: enRiesgo, color: '#F59E0B' },
    { name: 'Meta alcanzada (≥100%)', value: cumplidas, color: '#10B981' },
    { name: 'Datos pendientes', value: pendientes, color: '#94A3B8' },
  ].filter(d => d.value > 0);

  return (
    <div className="graficos-grid">
      <div className="tarjeta">
        <h2>Cobertura Alcanzada vs. Meta Local Comprometida (%)</h2>
        <p>Comparación directa entre el porcentaje de población cubierta y el objetivo exigido para cada indicador.</p>
        <div style={{ width: '100%', height: 290, marginTop: '0.75rem' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={datosBarras} margin={{ top: 10, right: 16, left: -10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--borde)" />
              <XAxis dataKey="codigo" tick={{ fontSize: '.75rem', fill: 'var(--secundario)', fontWeight: 600 }} />
              <YAxis unit="%" tick={{ fontSize: '.75rem', fill: 'var(--secundario)' }} domain={[0, 'auto']} />
              <Tooltip
                contentStyle={{ background: 'var(--superficie)', borderColor: 'var(--borde)' }}
                itemStyle={{ color: 'var(--texto)' }}
                formatter={(value) => [`${value} %`]}
                labelFormatter={(label) => {
                  const item = datosBarras.find((d) => d.codigo === label);
                  return item ? `${item.codigo} · ${item.nombre} (Avance: ${item.Avance}%)` : String(label);
                }}
              />
              <Legend wrapperStyle={{ fontSize: '.75rem', paddingTop: '8px' }} />
              <Bar dataKey="Cobertura" name="Cobertura Real (%)" fill="var(--enlace)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Meta Local" name="Meta Comprometida (%)" fill="#94A3B8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <section className="tarjeta semaforo-corte" aria-labelledby="titulo-semaforo">
        <h2 id="titulo-semaforo">Semáforo de Avance del Corte</h2>
        <p>Estado de cumplimiento de los indicadores según su porcentaje de avance respecto a la meta.</p>
        <div className="anillo-avance">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={segmentos}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius="58%"
                outerRadius="94%"
                startAngle={0}
                endAngle={-360}
                paddingAngle={segmentos.length > 1 ? 3 : 0}
                stroke="none"
              >
                {segmentos.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: 'var(--superficie)', borderColor: 'var(--borde)' }}
                itemStyle={{ color: 'var(--texto)' }} formatter={(value) => [`${value} indicador(es)`]} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <ul className="leyenda-avance">
          {segmentos.map(d => <li key={d.name} style={{ color: d.color }}>
            <span className="punto-estado" aria-hidden="true" />{d.name}
            <span className="sr-only">, {d.value} {d.value === 1 ? 'indicador' : 'indicadores'}</span>
          </li>)}
        </ul>
      </section>
    </div>
  );
}

export default function Seguimiento({ panel = false }: { panel?: boolean }) {
  const { usuario } = useAutenticacion();
  const puedeGestionar = usuario?.rol === 'Gestor de Información' || usuario?.rol === 'Subdirección';
  const [programa, setPrograma] = useState('');
  const [marco, setMarco] = useState('');
  const [comparar, setComparar] = useState(false);
  const [referencia, setReferencia] = useState(false);
  const ayuda = useRef<HTMLDialogElement>(null);

  const filtros = (datos: Datos) => <>
    <label>Programa<select aria-label="Programa" value={programa} onChange={e => setPrograma(e.target.value)}>
      <option value="">Todos los programas</option>
      {[...new Set(datos.filas.map(f => f.programa))].map(p => <option key={p}>{p}</option>)}
    </select></label>
    <label>Marco Normativo<select aria-label="Marco" value={marco} onChange={e => setMarco(e.target.value)}>
      <option value="">Ambos marcos (Ley 19.813 + IAAPS)</option>
      <option value="Ley">Ley 19.813 (Metas Sanitarias)</option>
      <option value="IAAPS">IAAPS</option>
    </select></label>
  </>;

  return <Corte titulo={panel ? 'Seguimiento de metas' : 'Reporte de indicadores'} texto={panel ? 'Avance del corte según las planillas procesadas y la población registrada.' : 'Consulte el cálculo y despliegue cada indicador para revisar sus fuentes.'} filtros={filtros}>
    {(datos, periodo) => {
      const filas = datos.filas.filter(f => (!programa || f.programa === programa) && (!marco || (f.codigo.startsWith('IAAPS') ? 'IAAPS' : 'Ley') === marco));
      const validas = filas.filter(f => f.avance !== null);
      const query = new URLSearchParams({ periodo, programa, marco });
      const alcanzadas = validas.filter(f => f.avance! >= 100).length;
      const enRiesgo = validas.filter(f => f.avance! >= 80 && f.avance! < 100).length;
      const bajoMeta = validas.filter(f => f.avance! < 80).length;
      const pendientes = filas.length - validas.length;

      return <>
        {panel && <>
          {puedeGestionar && <BandejaPendientes filas={filas} periodo={periodo} />}
          <p className="alcance">Mostrando {filas.length} de {datos.filas.length} indicadores con cálculo disponibles para su perfil. El consolidado de referencia se encuentra en Reportes.</p>
          <div className="resumen">
            <div className="kpi-total"><span>Indicadores con cálculo</span><strong>{validas.length}</strong></div>
            <div className="kpi-alcanzada"><span>Alcanzan la meta (≥100%)</span><strong>{alcanzadas}</strong></div>
            <div className="kpi-riesgo"><span>En riesgo (80% a menos de 100%)</span><strong>{enRiesgo}</strong></div>
            <div className="kpi-critica"><span>Bajo la meta (&lt;80%)</span><strong>{bajoMeta}</strong></div>
            <div><span>Datos pendientes</span><strong>{pendientes}</strong></div>
          </div>
          <GraficosPanel validas={validas} pendientes={pendientes} />
          {validas.length > 0 && <div className="tarjeta"><h2>Avance detallado frente a la meta local</h2>{validas.map(f =>
            <div className="barra" key={f.codigo}><span>{f.codigo} · {f.nombre} <Estado f={f} /></span><progress className={f.avance! >= 100 ? "progreso-alcanzado" : f.avance! >= 80 ? "progreso-bajo" : "progreso-critico"} value={Math.min(f.avance!,100)} max="100" /><b>{porcentaje(f.avance)}</b></div>)}</div>}
          {pendientes > 0 && <details className="tarjeta detalle-pendientes"><summary>Indicadores con datos pendientes ({pendientes})</summary><div className="bandeja-lista">{filas.filter(f => f.avance === null).map(f => <div className="linea" key={f.codigo}><span>{f.codigo} · {f.nombre}</span><span>{f.motivos.join(' · ')}</span></div>)}</div></details>}</>}
        {!panel && <>
          <div className="tarjeta">
            <div className="cab-tabla">
              <h2>Resultados del corte</h2>
              <div className="acciones">
                <a href={'/api/indicadores?' + query + '&formato=csv'} download>Descargar CSV</a>
                <a href={'/api/indicadores?' + query + '&formato=xlsx'} download>Descargar Excel</a>
                <span className="ayuda-contextual">
                  <button type="button" aria-label="Cómo leer los resultados" aria-describedby="pista-resultados"
                    aria-haspopup="dialog" onClick={() => ayuda.current?.showModal()}>
                    <CircleQuestionMark size="1.35rem" aria-hidden="true" />
                  </button>
                  <span id="pista-resultados" role="tooltip">Consulta cómo se calculan la cobertura y el avance.</span>
                </span>
              </div>
            </div>
            <dialog ref={ayuda} className="ayuda-reporte" aria-labelledby="titulo-ayuda-reporte">
              <h2 id="titulo-ayuda-reporte">Cómo leer los resultados</h2>
              <dl>
                <dt>Cobertura</dt>
                <dd>Porcentaje de la población base que alcanzó el resultado.
                  <span className="formula-reporte">Numerador ÷ Denominador × 100</span>
                </dd>
                <dt>Avance</dt>
                <dd>Compara la cobertura con la meta local comprometida. Un avance del 100 % o más indica que se cumplió la meta.
                  <span className="formula-reporte">Cobertura ÷ Meta local × 100</span>
                </dd>
                <dt>Fuentes del indicador</dt>
                <dd>Selecciona el nombre de un indicador en la tabla para ver su fórmula, las celdas utilizadas y el archivo Excel de origen.</dd>
              </dl>
              <form method="dialog"><button className="primario">Cerrar</button></form>
            </dialog>
            <Tabla filas={filas} />
          </div>
          <div className="botones-reporte">
            <button onClick={() => setComparar(!comparar)}>{comparar ? 'Cerrar comparación' : 'Comparar períodos'}</button>
            <button onClick={() => setReferencia(!referencia)}>{referencia ? 'Cerrar consolidado' : 'Consultar consolidado del CESFAM'}</button>
          </div>
          {comparar && <Comparar filas={filas} />}
          {referencia && <Referencias key={periodo} periodo={periodo} />}
        </>}
      </>;
    }}
  </Corte>;
}
