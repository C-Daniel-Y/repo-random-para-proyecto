// ==================== DEFINICIÓN DE TIPOS DEL SISTEMA ====================

export type NombreRol = 'Gestor de Información' | 'Subdirección' | 'Directora' | 'Jefe de Programa - Infantil';

// Mantener compatibilidad de alias
export type RoleName = NombreRol;

export interface Usuario {
  id: string;
  rut: string;
  nombre: string;
  email: string;
  rol: NombreRol;
  activo: boolean;
  ultimoAcceso: string;
}

export type User = Usuario;

export type MarcoNormativo = 'LEY_19813' | 'IAAPS';

export type EstadoMeta = 'CUMPLIDA' | 'EN RIESGO' | 'CRÍTICA';

export interface DatosMensuales {
  ene?: number;
  feb?: number;
  mar?: number;
  abr?: number;
  may?: number;
  jun?: number;
}

export interface MetaSanitaria {
  id: string;
  codigo: string;
  nombre: string;
  marco: MarcoNormativo;
  programa: string;
  datosMensuales: DatosMensuales;
  comprometido: {
    poblacion: number;
    meta: number;
    porcentaje: number;
  };
  alcanzado: {
    numero: number;
    porcentajePoblacion: number;
    porcentajeMeta: number;
  };
  estado: EstadoMeta;
  hojaRem: string;
  celda: string;
}

export interface ArchivoREM {
  id: string;
  nombre: string;
  serie: 'A' | 'P';
  mes: string;
  anio: number;
  fechaCarga: string;
  estado: 'Procesado' | 'Error' | 'Pendiente';
  usuario: string;
  tamanio: string;
}

export interface RegistroAuditoria {
  id: string;
  fecha: string;
  usuario: string;
  ip: string;
  accion: 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT' | 'UPLOAD';
  modelo: string;
  objetoId: string;
  descripcion: string;
  valorAnterior: Record<string, unknown> | null;
  valorNuevo: Record<string, unknown> | null;
}

export interface Programa {
  id: string;
  nombre: string;
  color: string;
}

export interface ElementoNavegacion {
  label: string;
  icon: string;
  path: string;
  roles: NombreRol[];
}

export type SidebarItem = ElementoNavegacion;

