import { useState, type FormEvent } from 'react';
import Corte from '../components/Corte';
import { Link, useSearchParams } from 'react-router-dom';
import { enviar } from '../api';
import { numero, porcentaje, type Indicador } from '../data/indicadores';

export default function ParametrosCorte() {
  const [params] = useSearchParams();
  const [codigo, setCodigo] = useState(params.get('indicador') || 'II');
  const [mensaje, setMensaje] = useState('');
  return <Corte titulo="Parametrización" texto="Registre la población base y revise la fórmula y las celdas vigentes para el período.">
    {(datos, periodo, recargar) => {
      const ficha = datos.filas.find(f => f.codigo === codigo) ?? datos.filas[0];
      return <><label className="selector-ficha">Indicador<select value={ficha.codigo} onChange={e => { setCodigo(e.target.value); setMensaje(''); }}>
        {datos.filas.map(f => <option key={f.codigo} value={f.codigo}>{f.codigo} · {f.nombre}</option>)}</select></label>
        <Editor key={periodo + ficha.codigo} ficha={ficha} periodo={periodo} guardar={msg => { setMensaje(msg); recargar(); }} />
        {mensaje && <p role="status">{mensaje}</p>}<Link className="accion-pendiente volver-pendientes" to={`/dashboard?periodo=${periodo}`}>Volver a pendientes</Link></>;
    }}
  </Corte>;
}
const PROGRAMAS_BASE = [
  'Programa de la Mujer',
  'Programa Odontológico',
  'Programa Adulto',
  'Programa Infantil',
  'Salud Cardiovascular',
  'Salud Mental',
  'Programa Adulto Mayor',
];

function Editor({ ficha: f, periodo, guardar }: { ficha: Indicador; periodo: string; guardar: (msg: string) => void }) {
  const [pob, setPob] = useState(f.d?.toString() ?? '');
  const [fuente, setFuente] = useState(f.fuente);
  const [meta, setMeta] = useState(String(f.meta));
  const opcionesPrograma = PROGRAMAS_BASE.includes(f.programa) ? PROGRAMAS_BASE : [f.programa, ...PROGRAMAS_BASE];
  const [programa, setPrograma] = useState(f.programa);
  const [creandoPrograma, setCreandoPrograma] = useState(false);
  const [nuevoPrograma, setNuevoPrograma] = useState('');
  const [hoja, setHoja] = useState(f.hoja);
  const [num, setNum] = useState(f.numerador);
  const [den, setDen] = useState(f.denominador);
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  async function enviarFormulario(e: FormEvent) {
    e.preventDefault(); setOcupado(true); setError('');
    const progFinal = (creandoPrograma ? nuevoPrograma : programa).trim();
    const valores: Record<string, string | number> = { meta: Number(meta), programa: progFinal, hoja, numerador: num };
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
    <section className="bloque-meta"><h2>Meta local y Programa Clínico</h2><div className="campos">
      <label>Meta local comprometida (%)<input type="number" min="0.0001" max="100" step="any" required value={meta} onChange={e => setMeta(e.target.value)} /></label>
      <label>Programa clínico asignado
        <select
          value={creandoPrograma ? '__NUEVO__' : programa}
          onChange={e => {
            if (e.target.value === '__NUEVO__') {
              setCreandoPrograma(true);
            } else {
              setCreandoPrograma(false);
              setPrograma(e.target.value);
            }
          }}
        >
          {opcionesPrograma.map(p => <option key={p} value={p}>{p}</option>)}
          <option value="__NUEVO__">+ Crear nuevo programa clínico…</option>
        </select>
      </label>
      {creandoPrograma && (
        <label>Nombre del nuevo programa clínico
          <input
            maxLength={120}
            required
            value={nuevoPrograma}
            onChange={e => setNuevoPrograma(e.target.value)}
            placeholder="Ej: Programa Respiratorio"
          />
        </label>
      )}
    </div></section>
    <details className="ajustes-tecnicos"><summary>Configuración técnica de las celdas REM</summary><p>Revise estas coordenadas cuando cambie el formato de la planilla.</p><div className="campos"><label>Hoja REM<input required value={hoja} onChange={e => setHoja(e.target.value.trim())} /></label>
    <label>Celdas del numerador<input required value={num} onChange={e => setNum(e.target.value.toUpperCase())} /></label>
    {f.denominador && <label>Celdas del denominador<input required value={den} onChange={e => setDen(e.target.value.toUpperCase())} /></label>}</div></details>
    <p>Cobertura = numerador ÷ población × 100. Avance = cobertura ÷ meta local × 100.</p>
    <p>Resultado registrado para {periodo}: {porcentaje(f.cobertura)} de cobertura y {porcentaje(f.avance)} de avance.</p>
    <button className="primario" disabled={ocupado}>{ocupado ? 'Guardando…' : 'Guardar y recalcular'}</button>{error && <p role="alert">{error}</p>}
  </form>;
}
