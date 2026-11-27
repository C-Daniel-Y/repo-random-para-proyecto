import { Link } from 'react-router-dom';
import type { Indicador } from '../data/indicadores';
import { meses } from '../data/indicadores';

interface PendienteArchivo {
  periodo: string;
  indicadores: Indicador[];
}

export default function BandejaPendientes({ filas, periodo }: { filas: Indicador[]; periodo: string }) {
  const archivos = new Map<string, PendienteArchivo>();
  const poblaciones: Indicador[] = [];
  const revision: Indicador[] = [];
  const mes = Number(periodo.slice(-2));
  const fueraDeCorte = mes !== 6 && mes !== 12;

  for (const ficha of filas) {
    const mensajeArchivo = ficha.motivos.find(m => m.startsWith('Falta REM A de '));
    if (mensajeArchivo) {
      for (const fecha of mensajeArchivo.replace('Falta REM A de ', '').split(', ')) {
        const grupo = archivos.get(fecha) ?? { periodo: fecha, indicadores: [] };
        grupo.indicadores.push(ficha);
        archivos.set(fecha, grupo);
      }
    }
    if (ficha.motivos.includes('Falta registrar población base') && !(ficha.serie === 'P' && fueraDeCorte)) {
      poblaciones.push(ficha);
    }
    if (ficha.motivos.some(m => m.startsWith('Denominador cero'))) {
      revision.push(ficha);
    }
  }

  const acciones = archivos.size + poblaciones.length + revision.length;
  const ultimoCorte = mes > 6 && mes < 12 ? periodo.slice(0, 4) + '-06' : null;
  const fechaNombre = (fecha: string) => meses.find(m => m.valor === fecha)?.nombre ?? fecha;

  return <section className="tarjeta bandeja" aria-labelledby="titulo-pendientes">
    <div className="cab-tabla"><div><h2 id="titulo-pendientes">Pendientes del corte</h2>
      <p>{acciones === 0 ? 'No hay acciones pendientes para los indicadores visibles.' :
        `${acciones} ${acciones === 1 ? 'acción pendiente' : 'acciones pendientes'} para completar los datos.`}</p></div></div>
    {[...archivos.values()].sort((a, b) => a.periodo.localeCompare(b.periodo)).map(grupo =>
      <div className="pendiente-item" key={grupo.periodo}>
        <div><strong>Falta REM A de {fechaNombre(grupo.periodo)}</strong>
          <p>Afecta {grupo.indicadores.length} {grupo.indicadores.length === 1 ? 'indicador' : 'indicadores'} · {grupo.indicadores.map(f => f.codigo).join(', ')}</p></div>
        <Link className="accion-pendiente" to={`/carga-rem?periodo=${grupo.periodo}&serie=A`}>Cargar archivo</Link>
      </div>)}
    {poblaciones.map(f => <div className="pendiente-item" key={f.codigo}>
      <div><strong>{f.codigo} · Falta población base</strong><p>{f.grupo}</p><p>{f.nombre}</p></div>
      <Link className="accion-pendiente" to={`/parametrizacion?periodo=${periodo}&indicador=${encodeURIComponent(f.codigo)}`}>Ingresar población</Link>
    </div>)}
    {revision.map(f => <div className="pendiente-item" key={f.codigo + '-cero'}>
      <div><strong>{f.codigo} · Denominador cero</strong><p>Revise la fuente antes de calcular {f.nombre}.</p></div>
      <Link className="accion-pendiente" to={`/parametrizacion?periodo=${periodo}&indicador=${encodeURIComponent(f.codigo)}`}>Revisar indicador</Link>
    </div>)}
    {fueraDeCorte && filas.some(f => f.serie === 'P') && <div className="pendiente-item informacion-corte">
      <div><strong>Indicadores de Serie P</strong><p>Se calculan para los cortes de junio o diciembre. Consulte el corte disponible para ver sus resultados.</p></div>
      {ultimoCorte && <Link className="accion-pendiente" to={`/reportes?periodo=${ultimoCorte}`}>Ver corte de junio</Link>}
    </div>}
  </section>;
}
