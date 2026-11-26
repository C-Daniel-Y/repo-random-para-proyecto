import { useState } from 'react';
import { meses, useCorte, type Datos } from '../data/indicadores';
import type { ReactNode } from 'react';

export function SelectorCorte({ periodo, cambiar, titulo = 'Período' }: {
  periodo: string; cambiar: (p: string) => void; titulo?: string;
}) {
  return <label>{titulo}<select value={periodo} onChange={e => cambiar(e.target.value)}>
    {meses.map(m => <option key={m.valor} value={m.valor}>{m.nombre}</option>)}
  </select></label>;
}

export default function Corte({ titulo, texto, children }: {
  titulo: string; texto: string; children: (datos: Datos, periodo: string, recargar: () => void) => ReactNode;
}) {
  const [periodo, cambiar] = useState('2026-06');
  const [revision, setRevision] = useState(0);
  const { datos, error } = useCorte(periodo, revision);
  return <section className="corte">
    <header className="titulo-corte"><div><h1>{titulo}</h1><p>{texto}</p></div>
      <SelectorCorte periodo={periodo} cambiar={cambiar} /></header>
    {error ? <p role="alert">{error} <button onClick={() => setRevision(r => r+1)}>Reintentar</button></p> :
      datos ? children(datos, periodo, () => setRevision(r => r+1)) : <p role="status">Consultando el corte…</p>}
  </section>;
}
