import { useEffect, useState } from 'react';
import { api } from '../api';

type Campos = Record<string, unknown>;
interface Cambio { id: number; fecha: string; usuario: string; periodo: string; accion: string; detalle: Campos }

const nombres: Record<string, string> = {
  poblacion: 'Población base', fuente: 'Fuente documental', meta: 'Meta local (%)',
  programa: 'Programa clínico', hoja: 'Hoja REM', numerador: 'Celdas del numerador',
  denominador: 'Celdas del denominador',
};
const fechaLocal = new Intl.DateTimeFormat('es-CL', {
  dateStyle: 'short', timeStyle: 'medium', timeZone: 'America/Santiago',
});
const porPagina = 10;

function campos(valor: unknown): Campos {
  return valor && typeof valor === 'object' && !Array.isArray(valor) ? valor as Campos : {};
}

function mostrar(valor: unknown): string {
  if (valor === undefined || valor === null || valor === '') return 'Sin registro';
  if (typeof valor === 'number') return valor.toLocaleString('es-CL', { maximumFractionDigits: 10 });
  return typeof valor === 'object' ? JSON.stringify(valor) : String(valor);
}

function describir(c: Cambio) {
  const d = c.detalle;
  if (c.accion === 'Parametrización') {
    const anterior = campos(d.anterior), nuevo = campos(d.nuevo);
    const claves = [...new Set([...Object.keys(anterior), ...Object.keys(nuevo)])];
    const valores = claves.filter(k => anterior[k] !== nuevo[k]).map(k => ({
      campo: nombres[k] ?? k, antes: mostrar(anterior[k]), despues: mostrar(nuevo[k]),
    }));
    return {
      resumen: `Indicador ${mostrar(d.indicador)} · ${valores.map(v => v.campo).join(', ') || 'Sin diferencias registradas'}`,
      valores,
    };
  }
  if (c.accion === 'Carga REM') {
    return {
      resumen: `${d.anterior ? 'Reemplazo' : 'Carga inicial'} · Serie ${mostrar(d.serie)} · ${mostrar(d.archivo)}`,
      valores: [{ campo: 'Huella del archivo (SHA-256)', antes: mostrar(d.anterior), despues: mostrar(d.sha256) }],
    };
  }
  return {
    resumen: c.accion,
    valores: Object.entries(d).map(([campo, valor]) => ({ campo, antes: 'Sin registro', despues: mostrar(valor) })),
  };
}

type Evento = Cambio & ReturnType<typeof describir>;
function descargar(eventos: Evento[]) {
  const filas = [['Registro', 'Fecha (Chile)', 'Responsable', 'Corte', 'Tipo de cambio', 'Resumen', 'Campo', 'Antes', 'Después']];
  for (const e of eventos) {
    const cabecera = [String(e.id), fechaLocal.format(new Date(e.fecha)), e.usuario, e.periodo, e.accion, e.resumen];
    if (e.valores.length === 0) filas.push([...cabecera, '', '', '']);
    for (const v of e.valores) filas.push([...cabecera, v.campo, v.antes, v.despues]);
  }
  const escapar = (v: string) => '"' + (/^[\s]*[=+@-]/.test(v) ? "'" : '') + v.replaceAll('"', '""') + '"';
  const archivo = new Blob(['\uFEFF', filas.map(f => f.map(escapar).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(archivo);
  enlace.download = 'Bitacora-de-cambios.csv';
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
}

const normalizar = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

export default function Cambios() {
  const [eventos, setEventos] = useState<Evento[]>();
  const [error, setError] = useState('');
  const [intento, setIntento] = useState(0);
  const [periodo, setPeriodo] = useState('');
  const [accion, setAccion] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [pagina, setPagina] = useState(1);

  useEffect(() => {
    const controller = new AbortController();
    api<{ cambios: Cambio[] }>('auditoria', { signal: controller.signal })
      .then(r => {
        if (!controller.signal.aborted) setEventos(r.cambios.map(c => ({ ...c, ...describir(c) })));
      })
      .catch(e => { if (!controller.signal.aborted) setError(e.message); });
    return () => controller.abort();
  }, [intento]);

  const todos = eventos ?? [];
  const cortes = [...new Set(todos.map(e => e.periodo))].sort().reverse();
  const acciones = [...new Set(todos.map(e => e.accion))].sort();
  const texto = normalizar(busqueda);
  const filtrados = todos.filter(e => (!periodo || e.periodo === periodo) && (!accion || e.accion === accion)
    && (!texto || normalizar([e.usuario, e.accion, e.resumen, ...e.valores.flatMap(v => [v.campo, v.antes, v.despues])].join(' ')).includes(texto)));
  const paginas = Math.ceil(filtrados.length / porPagina);
  const inicio = (pagina - 1) * porPagina;

  return <section className="corte bitacora">
    <header className="titulo-corte">
      <div><h1>Bitácora de cambios</h1><p>Consulta quién registró una carga REM o modificó los parámetros de un indicador.</p></div>
      <div className="campos controles-corte">
        <label>Corte<select value={periodo} onChange={e => { setPeriodo(e.target.value); setPagina(1); }}>
          <option value="">Todos los cortes</option>{cortes.map(p => <option key={p}>{p}</option>)}
        </select></label>
        <label>Tipo de cambio<select value={accion} onChange={e => { setAccion(e.target.value); setPagina(1); }}>
          <option value="">Todos los cambios</option>{acciones.map(a => <option key={a}>{a}</option>)}
        </select></label>
        <label>Buscar<input type="search" value={busqueda} placeholder="Responsable, indicador o archivo"
          onChange={e => { setBusqueda(e.target.value); setPagina(1); }} /></label>
      </div>
    </header>
    {error ? <p role="alert">{error} <button onClick={() => { setError(''); setIntento(n => n + 1); }}>Reintentar</button></p>
      : !eventos ? <p role="status">Consultando la bitácora…</p>
      : <div className="tarjeta">
        <div className="cab-tabla"><h2>Historial de cambios ({filtrados.length})</h2>
          <button disabled={!filtrados.length} onClick={() => descargar(filtrados)}>Descargar CSV</button>
        </div>
        {filtrados.length ? <div className="desborde"><table className="tabla-bitacora">
          <thead><tr><th>Fecha y hora</th><th>Responsable</th><th>Corte</th><th>Tipo de cambio</th><th>Detalle</th></tr></thead>
          <tbody>{filtrados.slice(inicio, inicio + porPagina).map(e => <tr key={e.id}>
            <td><time dateTime={e.fecha}>{fechaLocal.format(new Date(e.fecha))}</time></td><td>{e.usuario}</td>
            <td>{e.periodo}</td><td>{e.accion}</td><td><details>
              <summary>{e.resumen}</summary>
              {e.valores.length ? <table className="detalle-bitacora" aria-label="Comparación de valores">
                <thead><tr><th>Campo</th><th>Antes</th><th>Después</th></tr></thead>
                <tbody>{e.valores.map(v => <tr key={v.campo}><th scope="row">{v.campo}</th><td>{v.antes}</td><td>{v.despues}</td></tr>)}</tbody>
              </table> : <p>El registro no contiene diferencias entre los valores guardados.</p>}
            </details></td>
          </tr>)}</tbody>
        </table></div> : <p>{todos.length ? 'Ningún cambio coincide con los filtros.' : 'Todavía no hay cambios registrados.'}</p>}
        {paginas > 1 && <nav className="paginas-bitacora" aria-label="Páginas del historial">
          <button disabled={pagina === 1} onClick={() => setPagina(p => p - 1)}>Anterior</button>
          <span>Página {pagina} de {paginas}</span>
          <button disabled={pagina === paginas} onClick={() => setPagina(p => p + 1)}>Siguiente</button>
        </nav>}
      </div>}
  </section>;
}
