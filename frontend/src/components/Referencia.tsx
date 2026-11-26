import { useEffect, useState } from 'react';
import { api } from '../api';
import { numero } from '../data/indicadores';

type Valor = string | number | null;
interface Referencia {
  hoja: string; fila: number; datos: { codigo: string; nombre: string; poblacion: Valor; alcanzado: Valor; objetivo: Valor; meta: Valor; avance: Valor; programa: string | null };
}
const mostrar = (v: Valor) => typeof v === 'number' ? numero(v) : (v ?? '—');
const porcentajeExcel = (v: Valor) => typeof v === 'number' ? numero(v * 100) + ' %' : mostrar(v);
export default function Referencias({ periodo }: { periodo: string }) {
  const [filas, setFilas] = useState<Referencia[]>();
  const [error, setError] = useState('');
  useEffect(() => {
    const abort = new AbortController();
    api<{filas: Referencia[]}>('referencia?periodo=' + periodo, { signal: abort.signal })
      .then(r => setFilas(r.filas)).catch(e => { if (!abort.signal.aborted) setError(e.message); });
    return () => abort.abort();
  }, [periodo]);
  return <div className="tarjeta"><h2>Consolidado del CESFAM</h2>
    <p>Valores publicados en «Metas e IAAPS Santa Rosa 2026». La coordenada identifica la fila que permite contrastarlos con el REM.</p>
    {error && <p role="alert">{error}</p>}
    {filas?.length ? <div className="desborde"><table><thead><tr><th>Hoja y fila</th><th>Indicador</th><th>Población o base</th><th>Cantidad comprometida</th><th>Alcanzado</th><th>Avance según planilla</th></tr></thead>
      <tbody>{filas.map(f => <tr key={f.hoja+f.fila}><td>{f.hoja} · {f.fila}</td><td>{f.datos.codigo} · {f.datos.nombre}</td>
      <td>{mostrar(f.datos.poblacion)}</td><td>{mostrar(f.datos.objetivo)}</td><td>{mostrar(f.datos.alcanzado)}</td><td>{f.datos.objetivo === null ? '—' : porcentajeExcel(f.datos.avance)}</td></tr>)}</tbody></table></div> :
      <p>{filas ? 'Sin consolidado institucional cargado para este período.' : 'Consultando…'}</p>}</div>;
}
