import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BarChart3,
  FileText,
  Upload,
  Settings,
  Users,
  Shield,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { useAutenticacion } from '../../context/ContextoAutenticacion';
import AjustesApariencia from './AjustesApariencia';
import type { NombreRol } from '../../types/tipos';

interface ElementoMenu {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  path: string;
  rolesPermitidos: NombreRol[];
  descripcionRol?: string;
}

// ==================== MATRIZ OFICIAL DE PERMISOS RBAC ====================
// 1. Gestor de Información (Admin): 6 módulos (Total)
// 2. Subdirección: 4 módulos (Dashboard, Reportes, Carga REM, Parametrización)
// 3. Directora: 2 módulos (Dashboard, Reportes)
// 4. Jefe de Programa - Infantil: 2 módulos (Dashboard, Reportes)
const ELEMENTOS_MENU: ElementoMenu[] = [
  {
    label: 'Dashboard',
    icon: BarChart3,
    path: '/dashboard',
    rolesPermitidos: ['Gestor de Información', 'Subdirección', 'Directora', 'Jefe de Programa - Infantil'],
  },
  {
    label: 'Reportes',
    icon: FileText,
    path: '/reportes',
    rolesPermitidos: ['Gestor de Información', 'Subdirección', 'Directora', 'Jefe de Programa - Infantil'],
  },
  {
    label: 'Carga REM',
    icon: Upload,
    path: '/carga-rem',
    rolesPermitidos: ['Gestor de Información', 'Subdirección'],
  },
  {
    label: 'Parametrización',
    icon: Settings,
    path: '/parametrizacion',
    rolesPermitidos: ['Gestor de Información', 'Subdirección'],
  },
  {
    label: 'Usuarios',
    icon: Users,
    path: '/usuarios',
    rolesPermitidos: ['Gestor de Información'],
  },
  {
    label: 'Auditoría',
    icon: Shield,
    path: '/auditoria',
    rolesPermitidos: ['Gestor de Información'],
  },
];

interface PropiedadesBarraLateral {
  colapsado: boolean;
  onAlternar: () => void;
}

export default function BarraLateral({ colapsado, onAlternar }: PropiedadesBarraLateral) {
  const { usuario } = useAutenticacion();
  const location = useLocation();
  const [elementoHover, setElementoHover] = useState<string | null>(null);

  if (!usuario) return null;

  // Filtrar los módulos accesibles según la matriz oficial RBAC
  const elementosVisibles = ELEMENTOS_MENU.filter((item) =>
    item.rolesPermitidos.includes(usuario.rol)
  );

  return (
    <aside
      className={`fixed left-0 top-16 z-40 flex h-[calc(100vh-4rem)] flex-col border-r border-[#E2E8F0] bg-white transition-all duration-300 shadow-xs ${
        colapsado ? 'w-16' : 'w-64'
      }`}
    >
      {/* Indicador de perfil activo en barra lateral */}
      {!colapsado && (
        <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#0F4C81]" />
            <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
              {usuario.rol === 'Gestor de Información' ? 'Perfil Administrador' : 'Perfil Operativo'}
            </span>
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">
            {elementosVisibles.length} de 6 módulos habilitados
          </div>
        </div>
      )}

      {/* Navegación por lista de módulos */}
      <nav className="flex-1 overflow-y-auto py-3">
        <ul className="flex flex-col gap-1 px-2">
          {elementosVisibles.map((item) => {
            const Icono = item.icon;
            const estaActivo =
              location.pathname === item.path ||
              (item.path !== '/' && location.pathname.startsWith(item.path));

            return (
              <li
                key={item.path}
                className="relative"
                onMouseEnter={() => setElementoHover(item.path)}
                onMouseLeave={() => setElementoHover(null)}
              >
                <Link
                  to={item.path}
                  aria-label={item.label}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium transition-all ${
                    estaActivo
                      ? 'border-l-4 border-[#0F4C81] bg-blue-50/80 font-bold text-[#0F4C81] shadow-xs'
                      : 'border-l-4 border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  } ${colapsado ? 'justify-center px-0' : ''}`}
                >
                  <Icono
                    className={`h-4.5 w-4.5 shrink-0 ${
                      estaActivo ? 'text-[#0F4C81]' : 'text-slate-400'
                    }`}
                  />
                  {!colapsado && <span className="truncate">{item.label}</span>}
                </Link>

                {/* Tooltip flotante en estado colapsado */}
                {colapsado && elementoHover === item.path && (
                  <div className="absolute left-full top-1/2 z-50 ml-2 -translate-y-1/2 rounded-md bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white shadow-xl whitespace-nowrap">
                    {item.label}
                    <div className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-slate-900" />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Botón para expandir/colapsar sidebar */}
      <div className={`pie-menu flex items-stretch gap-1 border-t border-[#E2E8F0] p-2 bg-slate-50/40 ${colapsado ? 'flex-col' : ''}`}>
        <button
          onClick={onAlternar}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
          title={colapsado ? 'Expandir menú de navegación' : 'Colapsar menú de navegación'}
        >
          {colapsado ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <>
              <ChevronLeft className="h-4 w-4" />
              <span>Colapsar Menú</span>
            </>
          )}
        </button>
        <AjustesApariencia />
      </div>
    </aside>
  );
}

