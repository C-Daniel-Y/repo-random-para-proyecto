/**
 * Validador de RUT chileno usando Módulo 11
 */
export function validarRut(rut: string): boolean {
  const rutLimpio = rut.replace(/[.\-]/g, '').toUpperCase();
  if (rutLimpio.length < 2) return false;
  
  const cuerpo = rutLimpio.slice(0, -1);
  const dv = rutLimpio.slice(-1);
  
  if (!/^\d+$/.test(cuerpo)) return false;
  
  let suma = 0;
  let multiplicador = 2;
  
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += parseInt(cuerpo[i]) * multiplicador;
    multiplicador = multiplicador === 7 ? 2 : multiplicador + 1;
  }
  
  const resto = suma % 11;
  const dvCalculado = 11 - resto;
  
  let dvEsperado: string;
  if (dvCalculado === 11) dvEsperado = '0';
  else if (dvCalculado === 10) dvEsperado = 'K';
  else dvEsperado = dvCalculado.toString();
  
  return dv === dvEsperado;
}

/**
 * Formatear RUT con puntos y guión
 */
export function formatearRut(rut: string): string {
  const rutLimpio = rut.replace(/[.\-]/g, '');
  if (rutLimpio.length < 2) return rut;
  
  const cuerpo = rutLimpio.slice(0, -1);
  const dv = rutLimpio.slice(-1);
  
  let cuerpoFormateado = '';
  let count = 0;
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    cuerpoFormateado = cuerpo[i] + cuerpoFormateado;
    count++;
    if (count === 3 && i > 0) {
      cuerpoFormateado = '.' + cuerpoFormateado;
      count = 0;
    }
  }
  
  return `${cuerpoFormateado}-${dv}`;
}

/**
 * Obtener color y estilos según el estado de la meta (semáforo institucional)
 * - CUMPLIDA (>= 80%): Verde Esmeralda
 * - EN RIESGO (60% a 79.9%): Amarillo Ámbar
 * - CRÍTICA (< 60%): Rojo Coral
 */
export function getEstadoColor(estado: string): { bg: string; text: string; hex: string; label: string } {
  switch (estado) {
    case 'CUMPLIDA':
      return { bg: 'bg-emerald-100', text: 'text-emerald-800', hex: '#10B981', label: 'Cumplida' };
    case 'EN RIESGO':
      return { bg: 'bg-amber-100', text: 'text-amber-800', hex: '#F59E0B', label: 'En Riesgo' };
    case 'CRÍTICA':
      return { bg: 'bg-red-100', text: 'text-red-800', hex: '#EF4444', label: 'Crítica' };
    default:
      return { bg: 'bg-gray-100', text: 'text-gray-800', hex: '#6B7280', label: 'Sin dato' };
  }
}

/**
 * Formatear porcentaje
 */
export function formatPct(value: number): string {
  return `${value.toFixed(1)}%`;
}

/**
 * Formatear número con separador de miles chileno
 */
export function formatNumber(value: number): string {
  return value.toLocaleString('es-CL');
}

/**
 * Validar formato de celda Excel (e.g., D14, G18, C22, AB123)
 */
export function validarCeldaExcel(celda: string): boolean {
  return /^[A-Z]{1,3}\d{1,5}$/.test(celda.toUpperCase());
}

/**
 * Generar ID único
 */
export function generarId(): string {
  return Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
}

/**
 * Obtener fecha actual formateada
 */
export function fechaActual(): string {
  return new Date().toLocaleString('es-CL', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

