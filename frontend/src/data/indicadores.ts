import { useEffect, useState } from 'react';
import { api } from '../api';

export interface Aporte {
  periodo: string; archivo: string; sha256: string; celda_n: string; celda_d: string | null;
  n: number; d: number | null;
}
export interface Indicador {
  parametros: Record<string, string | number>;
  codigo: string; nombre: string; programa: string; serie: 'A' | 'P'; hoja: string;
  numerador: string; denominador: string; grupo: string; meta: number; fuente: string; verificacion: string;
  n: number | null; d: number | null; cobertura: number | null; avance: number | null;
  objetivo: number | null; motivos: string[]; aportes: Aporte[];
}
export interface Archivo {
  corte_id: string; serie: string; nombre: string; huella: string; actualizado: string;
}
export type Datos = { filas: Indicador[]; archivos: Archivo[] };
export const numero = (n: number | null) => n === null ? '—' : n.toLocaleString('es-CL', { maximumFractionDigits: 2 });
export const porcentaje = (n: number | null) => n === null ? '—' : numero(n) + ' %';
export const meses = Array.from({ length: 12 }, (_, i) => ({
  valor: '2026-' + String(i+1).padStart(2, '0'),
  nombre: new Date(2026, i, 1).toLocaleDateString('es-CL', { month: 'long', year: 'numeric' }),
}));

export function useCorte(periodo: string, revision: number) {
  const clave = periodo + '/' + revision;
  const [respuesta, setRespuesta] = useState<{ clave: string; datos?: Datos; error?: string }>();
  useEffect(() => {
    const controller = new AbortController();
    api<Datos>('indicadores?periodo=' + periodo, { signal: controller.signal })
      .then(d => { if (!controller.signal.aborted) setRespuesta({ clave, datos: d }); })
      .catch(e => { if (!controller.signal.aborted) setRespuesta({ clave, error: e.message }); });
    return () => controller.abort();
  }, [periodo, clave]);
  return respuesta?.clave === clave ? respuesta : { datos: undefined, error: '' };
}
