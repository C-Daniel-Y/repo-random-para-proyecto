import { useEffect, useState } from 'react';
import { api } from '../api';

interface Cambio { id: number; fecha: string; usuario: string; periodo: string; accion: string; detalle: object }
export default function Cambios() {
  const [cambios, setCambios] = useState<Cambio[]>([]);
  const [error, setError] = useState('');
  useEffect(() => { api<{cambios: Cambio[]}>('auditoria').then(r => setCambios(r.cambios)).catch(e => setError(e.message)); }, []);
  return <section className="corte"><header className="titulo-corte"><div><h1>Bitácora de cambios</h1><p>Cargas y correcciones registradas por el servidor.</p></div></header>
    {error && <p role="alert">{error}</p>}<div className="tarjeta desborde"><table><thead><tr><th>Fecha</th><th>Responsable</th><th>Corte</th><th>Cambio</th></tr></thead>
    <tbody>{cambios.map(c => <tr key={c.id}><td>{new Date(c.fecha).toLocaleString('es-CL')}</td><td>{c.usuario}</td><td>{c.periodo}</td>
      <td><details><summary>{c.accion}</summary><pre>{JSON.stringify(c.detalle, null, 2)}</pre></details></td></tr>)}</tbody></table></div></section>;
}
