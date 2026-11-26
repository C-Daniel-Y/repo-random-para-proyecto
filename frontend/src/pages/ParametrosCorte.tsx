import { useState, type FormEvent } from 'react';
import Corte from '../components/Corte';
import { enviar } from '../api';
import { numero, porcentaje, type Indicador } from '../data/indicadores';

export default function ParametrosCorte() {
  const [codigo, setCodigo] = useState('II');
  const [mensaje, setMensaje] = useState('');
  return <Corte titulo="Parametrización" texto="Registre la población base y revise la fórmula y las celdas vigentes para el período.">
    {(datos, periodo, recargar) => {
      const ficha = datos.filas.find(f => f.codigo === codigo) ?? datos.filas[0];
      return <><label className="selector-ficha">Indicador<select value={ficha.codigo} onChange={e => { setCodigo(e.target.value); setMensaje(''); }}>
        {datos.filas.map(f => <option key={f.codigo} value={f.codigo}>{f.codigo} · {f.nombre}</option>)}</select></label>
        <Editor key={periodo + ficha.codigo} ficha={ficha} periodo={periodo} guardar={msg => { setMensaje(msg); recargar(); }} />
        {mensaje && <p role="status">{mensaje}</p>}</>;
    }}
  </Corte>;
}
function Editor({ ficha: f, periodo, guardar }: { ficha: Indicador; periodo: string; guardar: (msg: string) => void }) {
  const [pob, setPob] = useState(f.d?.toString() ?? '');
  const [fuente, setFuente] = useState(f.fuente);
  const [meta, setMeta] = useState(String(f.meta));
  const [hoja, setHoja] = useState(f.hoja);
  const [num, setNum] = useState(f.numerador);
  const [den, setDen] = useState(f.denominador);
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  async function enviarFormulario(e: FormEvent) {
    e.preventDefault(); setOcupado(true); setError('');
    const valores: Record<string, string | number> = { meta: Number(meta), hoja, numerador: num };
    if (f.denominador) valores.denominador = den;
    else if (pob || fuente) { valores.poblacion = Number(pob); valores.fuente = fuente; }
    try {
      const { mensaje } = await enviar<{mensaje: string}>('indicadores?periodo=' + periodo, { codigo: f.codigo, valores, anteriores: f.parametros });
      guardar(mensaje);
    } catch (err) { setError((err as Error).message); }
    finally { setOcupado(false); }
  }
  return <form onSubmit={enviarFormulario} className="tarjeta">
    <h2>Población base</h2><p>{f.grupo}</p>
    {f.denominador ? <div className="linea"><strong>{numero(f.d)} personas</strong><span>Importado desde {f.hoja}!{f.denominador} · Serie {f.serie}</span></div> :
      <div className="campos"><label>Población del período<input type="number" step="any" min="0" required={f.d !== null || Boolean(fuente)} value={pob} onChange={e => setPob(e.target.value)} /></label>
      <label>Fuente documental<input maxLength={300} required={pob !== ''} value={fuente} onChange={e => setFuente(e.target.value)} placeholder="Documento, hoja o referencia del padrón" /></label></div>}
    <section className="bloque-meta"><h2>Meta local</h2><div className="campos"><label>Meta local comprometida (%)<input type="number" min="0.0001" max="100" step="any" required value={meta} onChange={e => setMeta(e.target.value)} /></label></div></section>
    <details className="ajustes-tecnicos"><summary>Configuración técnica de las celdas REM</summary><p>Revise estas coordenadas cuando cambie el formato de la planilla.</p><div className="campos"><label>Hoja REM<input required value={hoja} onChange={e => setHoja(e.target.value.trim())} /></label>
    <label>Celdas del numerador<input required value={num} onChange={e => setNum(e.target.value.toUpperCase())} /></label>
    {f.denominador && <label>Celdas del denominador<input required value={den} onChange={e => setDen(e.target.value.toUpperCase())} /></label>}</div></details>
    <p>Cobertura = numerador ÷ población × 100. Avance = cobertura ÷ meta local × 100.</p>
    <p>Resultado registrado para {periodo}: {porcentaje(f.cobertura)} de cobertura y {porcentaje(f.avance)} de avance.</p>
    <button className="primario" disabled={ocupado}>{ocupado ? 'Guardando…' : 'Guardar y recalcular'}</button>{error && <p role="alert">{error}</p>}
  </form>;
}
