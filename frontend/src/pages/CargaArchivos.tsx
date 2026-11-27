import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import Corte from '../components/Corte';
import { numero, porcentaje, type Archivo } from '../data/indicadores';

interface VistaPrevia {
  periodo: string; serie: string; nombre: string; establecimiento: string;
  archivo_actual: string | null; situacion: 'identico' | 'reemplazo' | 'nuevo'; token: string;
  filas: Array<{ codigo: string; nombre: string; numerador: number | null; denominador: number | null;
    cobertura: number | null; fuente: string; motivos: string[];
    lectura: { n: number; d: number | null; celda_n: string; celda_d: string | null } }>;
}

export default function CargaArchivos() {
  const [params] = useSearchParams();
  const [mensaje, setMensaje] = useState('');
  const serieInicial = params.get('serie') === 'A' ? 'A' : 'P';
  return <Corte titulo="Carga REM" texto="Registre las actividades mensuales de la serie A o la población bajo control de la serie P.">
    {(datos, periodo, recargar) => <><Carga key={periodo + serieInicial} periodo={periodo} serieInicial={serieInicial}
      terminado={msg => { setMensaje(msg); recargar(); }} />
      {mensaje && <p role="status">{mensaje}</p>}
      <Link className="accion-pendiente volver-pendientes" to={`/dashboard?periodo=${periodo}`}>Volver a pendientes</Link>
      <Historial archivos={datos.archivos.filter(a => a.corte_id === periodo)} /></>}
  </Corte>;
}

function Carga({ periodo, serieInicial, terminado }: {
  periodo: string; serieInicial: 'A' | 'P'; terminado: (msg: string) => void;
}) {
  const [serie, setSerie] = useState<'A' | 'P'>(serieInicial);
  const [archivo, setArchivo] = useState<File>();
  const [vista, setVista] = useState<VistaPrevia>();
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);

  async function enviarArchivo(confirmar: boolean) {
    if (!archivo) return;
    setOcupado(true);
    setError('');
    try {
      const data = new FormData();
      data.append('archivo', archivo);
      data.append('serie', serie);
      if (confirmar && vista) {
        data.append('token', vista.token);
        const r = await api<{ mensaje: string }>('indicadores?periodo=' + periodo, { method: 'POST', body: data });
        setVista(undefined);
        terminado(r.mensaje);
      } else {
        data.append('accion', 'vista_previa');
        const r = await api<VistaPrevia>('indicadores?periodo=' + periodo, { method: 'POST', body: data });
        setVista(r);
      }
    } catch (err) {
      setError((err as Error).message);
      if (confirmar) setVista(undefined);
    } finally {
      setOcupado(false);
    }
  }

  function revisar(e: FormEvent) {
    e.preventDefault();
    void enviarArchivo(false);
  }

  return <div className="tarjeta">
    <form onSubmit={revisar}>
      <h2>Importar planilla</h2><div className="campos">
        <label>Serie<select value={serie} onChange={e => { setSerie(e.target.value as 'A' | 'P'); setVista(undefined); setError(''); }}>
          <option value="A">A · Mensual</option><option value="P">P · Semestral</option></select></label>
        <label>Archivo Excel<input type="file" required accept=".xlsm,.xlsx" onChange={e => { setArchivo(e.target.files?.[0]); setVista(undefined); setError(''); }} /></label>
      </div>
      <p>Revise el contenido y los indicadores antes de confirmar la carga.</p>
      <button className="primario" disabled={ocupado || !archivo}>{ocupado ? 'Revisando…' : 'Revisar archivo'}</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {vista && <section className="vista-previa" aria-label="Vista previa del archivo">
      <h2>Vista previa del archivo</h2>
      <div className="campos">
        <p><strong>Archivo</strong><br />{vista.nombre}</p>
        <p><strong>Establecimiento</strong><br />{vista.establecimiento}</p>
        <p><strong>Período y serie</strong><br />{vista.periodo} · Serie {vista.serie}</p>
        <p><strong>Indicadores</strong><br />{vista.filas.length} configurados</p>
      </div>
      <p className={vista.situacion === 'reemplazo' ? 'aviso-reemplazo' : ''}>
        {vista.situacion === 'identico' ? 'Este archivo ya está registrado.' :
          vista.situacion === 'reemplazo' ? 'Al confirmar, esta carga reemplazará ' + vista.archivo_actual + '.' :
          'Se registrará una nueva carga para esta serie y período.'}
      </p>
      <p>Los resultados consideran los archivos y la población registrados para el corte.</p>
      <div className="desborde"><table className="tabla-vista"><thead><tr>
        <th>Indicador y fuentes</th><th>Numerador del corte</th><th>Denominador del corte</th><th>Cobertura</th><th>Estado</th>
      </tr></thead><tbody>{vista.filas.map(f => <tr key={f.codigo}>
        <td><strong>{f.codigo} · {f.nombre}</strong><br />
          <small>{f.lectura.celda_n}: {numero(f.lectura.n)}{f.lectura.celda_d && <> · {f.lectura.celda_d}: {numero(f.lectura.d)}</>}</small></td>
        <td>{numero(f.numerador)}</td><td>{numero(f.denominador)}<br /><small>{f.lectura.celda_d || f.fuente || "Fuente pendiente"}</small></td><td>{porcentaje(f.cobertura)}</td>
        <td>{f.motivos.length ? f.motivos.join(' · ') : 'Listo para calcular'}</td>
      </tr>)}</tbody></table></div>
      <div className="botones-reporte">
        <button type="button" onClick={() => setVista(undefined)} disabled={ocupado}>Cancelar</button>
        <button type="button" className="primario" onClick={() => void enviarArchivo(true)} disabled={ocupado}>
          {ocupado ? 'Procesando…' : 'Confirmar procesamiento'}
        </button>
      </div>
    </section>}
  </div>;
}

function Historial({ archivos }: { archivos: Archivo[] }) {
  return <div className="tarjeta"><h2>Archivos del corte</h2>{archivos.length ? archivos.map(a =>
    <div className="linea" key={a.serie}><strong>{a.nombre}</strong><span>{new Date(a.actualizado).toLocaleString('es-CL')}</span></div>
  ) : <p>Este corte aún no tiene cargas.</p>}</div>;
}
