import { useState, type FormEvent } from 'react';
import { api } from '../api';
import Corte from '../components/Corte';
import type { Archivo } from '../data/indicadores';

export default function CargaArchivos() {
  const [mensaje, setMensaje] = useState('');
  return <Corte titulo="Carga REM" texto="Registre las actividades mensuales de la serie A o la población bajo control de la serie P.">
    {(datos, periodo, recargar) => <><Carga key={periodo} periodo={periodo} terminado={msg => { setMensaje(msg); recargar(); }} />
      {mensaje && <p role="status">{mensaje}</p>}
      <Historial archivos={datos.archivos.filter(a => a.corte_id === periodo)} /></>}
  </Corte>;
}

function Carga({ periodo, terminado }: { periodo: string; terminado: (msg: string) => void }) {
  const [serie, setSerie] = useState('P');
  const [archivo, setArchivo] = useState<File>();
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  async function procesar(e: FormEvent) {
    e.preventDefault();
    if (!archivo) return;
    setOcupado(true); setError('');
    try {
      const data = new FormData();
      data.append('archivo', archivo); data.append('serie', serie);
      const r = await api<{mensaje: string}>('indicadores?periodo=' + periodo, { method: 'POST', body: data });
      terminado(r.mensaje);
    } catch (err) { setError((err as Error).message); }
    finally { setOcupado(false); }
  }
  return <form className="tarjeta" onSubmit={procesar}>
    <h2>Importar planilla</h2><div className="campos">
      <label>Serie<select value={serie} onChange={e => setSerie(e.target.value)}>
        <option value="A">A · Mensual</option><option value="P">P · Semestral</option></select></label>
      <label>Archivo Excel<input type="file" required accept=".xlsm,.xlsx" onChange={e => setArchivo(e.target.files?.[0])} /></label>
    </div><p>Se verifica el período en la hoja NOMBRE. Una nueva versión sustituye la carga de esa serie y recalcula los cortes afectados.</p>
    <button className="primario" disabled={ocupado || !archivo}>{ocupado ? 'Procesando…' : 'Procesar archivo'}</button>
    {error && <p role="alert">{error}</p>}
  </form>;
}
function Historial({ archivos }: { archivos: Archivo[] }) {
  return <div className="tarjeta"><h2>Archivos del corte</h2>{archivos.length ? archivos.map(a =>
    <div className="linea" key={a.serie}><strong>{a.nombre}</strong><span>{new Date(a.actualizado).toLocaleString('es-CL')}</span></div>
  ) : <p>Este corte aún no tiene cargas.</p>}</div>;
}
