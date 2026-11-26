import { useState } from 'react';
import Referencias from '../components/Referencia';
import Corte, { SelectorCorte } from '../components/Corte';
import { numero, porcentaje, useCorte, type Indicador } from '../data/indicadores';
import PanelAnterior from './PanelControl';
import ReporteAnterior from './Reportes';

function Estado({ f }: { f: Indicador }) {
  const clase = f.avance === null ? 'pendiente' : f.avance >= 100 ? 'alcanzada' : 'bajo-meta';
  const texto = f.avance === null ? 'Datos pendientes' : f.avance >= 100 ? 'Meta alcanzada' : 'Bajo la meta';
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
    <td data-label="Numerador">{numero(f.n)}</td><td data-label="Denominador">{numero(f.d)}</td><td data-label="Cobertura">{porcentaje(f.cobertura)}</td><td data-label="Meta local">{porcentaje(f.meta)}</td><td data-label="Avance">{porcentaje(f.avance)}</td></tr>)}</tbody></table></div>;
}
function Comparar({ filas }: { filas: Indicador[] }) {
  const [anterior, setAnterior] = useState('2026-05');
  const { datos, error } = useCorte(anterior, 0);
  return <div className="tarjeta"><h2>Comparación de cobertura</h2><SelectorCorte titulo="Comparar con" periodo={anterior} cambiar={setAnterior} />
    {error && <p role="alert">{error}</p>}{datos && <div className="desborde"><table><thead><tr><th>Indicador</th><th>Período comparado</th><th>Período seleccionado</th><th>Variación (puntos porcentuales)</th></tr></thead><tbody>
      {filas.map(f => { const previa = datos.filas.find(x => x.codigo === f.codigo)?.cobertura ?? null;
        return <tr key={f.codigo}><td>{f.codigo} · {f.nombre}</td><td>{porcentaje(previa)}</td><td>{porcentaje(f.cobertura)}</td>
          <td>{numero(previa !== null && f.cobertura !== null ? f.cobertura-previa : null)}</td></tr>;
      })}</tbody></table></div>}
  </div>;
}
export default function Seguimiento({ panel = false }: { panel?: boolean }) {
  const [programa, setPrograma] = useState('');
  const [marco, setMarco] = useState('');
  const [comparar, setComparar] = useState(false);
  const [referencia, setReferencia] = useState(false);
  const [archivo, setArchivo] = useState(false);
  if (archivo) return <><button className="volver" onClick={() => setArchivo(false)}>← Volver a resultados calculados</button>
    <p className="aviso-archivo">Prototipo EVA2 · Datos ilustrativos e históricos simulados</p>{panel ? <PanelAnterior /> : <ReporteAnterior />}</>;
  return <Corte titulo={panel ? 'Seguimiento de metas' : 'Reporte de indicadores'} texto={panel ? 'Avance del corte según las planillas procesadas y la población registrada.' : 'Consulte el cálculo y despliegue cada indicador para revisar sus fuentes.'}>
    {(datos, periodo) => {
      const filas = datos.filas.filter(f => (!programa || f.programa === programa) && (!marco || (f.codigo.startsWith('IAAPS') ? 'IAAPS' : 'Ley') === marco));
      const validas = filas.filter(f => f.avance !== null);
      const query = new URLSearchParams({ periodo, programa, marco });
      return <>
        <div className="campos filtros"><label>Programa<select aria-label="Programa" value={programa} onChange={e => setPrograma(e.target.value)}>
          <option value="">Todos los programas</option>{[...new Set(datos.filas.map(f => f.programa))].map(p => <option key={p}>{p}</option>)}</select></label>
          <label>Marco<select aria-label="Marco" value={marco} onChange={e => setMarco(e.target.value)}><option value="">Ambos marcos</option><option value="Ley">Ley 19.813</option><option>IAAPS</option></select></label></div>
        {panel && <><p className="alcance">Mostrando {filas.length} de {datos.filas.length} indicadores con cálculo disponibles para su perfil. El consolidado de referencia se encuentra en Reportes.</p><div className="resumen">{[['Con cálculo',validas.length],['Alcanzan la meta local',validas.filter(f => f.avance! >= 100).length],['Bajo la meta',validas.filter(f => f.avance! < 100).length],['Datos pendientes',filas.length-validas.length]].map(([k,v]) =>
          <div key={k}><span>{k}</span><strong>{v}</strong></div>)}</div>
          {validas.length > 0 && <div className="tarjeta"><h2>Avance frente a la meta local</h2>{validas.map(f =>
            <div className="barra" key={f.codigo}><span>{f.codigo} · {f.nombre} <Estado f={f} /></span><progress className={f.avance! >= 100 ? "progreso-alcanzado" : "progreso-bajo"} value={Math.min(f.avance!,100)} max="100" /><b>{porcentaje(f.avance)}</b></div>)}</div>}
          {filas.filter(f => f.avance === null).length > 0 && <div className="tarjeta"><h2>Datos pendientes</h2>{filas.filter(f => f.avance === null).map(f => <div className="linea" key={f.codigo}><span>{f.codigo} · {f.nombre}</span><span>{f.motivos.join(' · ')}</span></div>)}</div>}</>}
        <div className="tarjeta"><div className="cab-tabla"><h2>Resultados del corte</h2>{!panel && <div className="acciones">
          <a href={'/api/indicadores?' + query + '&formato=csv'} download>Descargar CSV</a>
          <a href={'/api/indicadores?' + query + '&formato=xlsx'} download>Descargar Excel</a></div>}</div>{!panel && <div className="ayuda-reporte"><p><strong>Cobertura</strong> es el porcentaje de la población base que alcanzó el resultado.</p><p><strong>Avance</strong> compara esa cobertura con la meta local comprometida. Un 100 % indica que se alcanzó la meta.</p><p>Seleccione el nombre del indicador para ver el cálculo y sus fuentes.</p></div>}<Tabla filas={filas} /></div>
        {!panel && <><button onClick={() => setComparar(!comparar)}>{comparar ? 'Cerrar comparación' : 'Comparar períodos'}</button>
          {comparar && <Comparar filas={filas} />}</>}
        {!panel && <><button onClick={() => setReferencia(!referencia)}>{referencia ? 'Cerrar consolidado' : 'Consultar consolidado del CESFAM'}</button>
          {referencia && <Referencias key={periodo} periodo={periodo} />}</>}
        <details className="archivo-prototipo"><summary>Material de evaluaciones anteriores</summary><p>Incluye información ilustrativa.</p><button className="secundario" onClick={() => setArchivo(true)}>Consultar prototipo EVA2</button></details>
      </>;
    }}
  </Corte>;
}
