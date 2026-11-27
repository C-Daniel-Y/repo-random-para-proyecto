import { Hospital, Clock, LogOut } from 'lucide-react';
import { useAutenticacion } from '../../context/ContextoAutenticacion';

function obtenerIniciales(nombre: string): string {
  return nombre
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function formatearTiempo(segundos: number): string {
  const m = Math.floor(segundos / 60);
  const s = segundos % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function Encabezado() {
  const { usuario, tiempoRestante, cerrarSesion } = useAutenticacion();

  if (!usuario) return null;

  const esTiempoCritico = tiempoRestante <= 300; // Últimos 5 minutos

  return (
    <header className="fixed top-0 left-0 right-0 z-50 flex h-16 items-center justify-between bg-[#0F4C81] px-4 text-white shadow-md">
      {/* Izquierda: Logotipo e Identidad Institucional */}
      <div className="flex items-center gap-3">
        <Hospital className="h-7 w-7 shrink-0 text-blue-200" />
        <div className="leading-tight">
          <h1 className="text-base font-bold tracking-wide sm:text-lg">
            CESFAM Santa Rosa
          </h1>
          <p className="hidden text-[11px] font-light text-blue-100/90 sm:block">
            Sistema de Gestión de Metas Sanitarias e IAAPS
          </p>
        </div>
      </div>

      {/* Centro y Derecha: Temporizador y Sesión de Usuario */}
      <div className="flex items-center gap-3 sm:gap-5">
        {/* Indicador de sesión / Contador regresivo de inactividad (visible en cuenta regresiva al bajar de 25 min) */}
        <div className="flex items-center gap-2">
          <div
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
              esTiempoCritico
                ? 'animate-pulse bg-red-500/40 text-red-100 border border-red-400/50'
                : 'bg-white/10 text-white/90 border border-white/15'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            {tiempoRestante > 25 * 60 ? (
              <span>Sesión activa (límite 30 min)</span>
            ) : (
              <>
                <span className="hidden sm:inline">Expira por inactividad en</span>
                <span className="font-mono font-bold tracking-wider">
                  {formatearTiempo(tiempoRestante)}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Separador vertical */}
        <div className="hidden h-8 w-px bg-white/20 sm:block" />

        {/* Datos del usuario autenticado y Rol RBAC */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/20 text-xs font-bold ring-2 ring-white/30">
            {obtenerIniciales(usuario.nombre)}
          </div>

          <div className="hidden leading-tight sm:block">
            <p className="text-xs font-bold text-white">{usuario.nombre}</p>
            <span className="inline-block rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-blue-100">
              {usuario.rol}
            </span>
          </div>

          {/* Botón Cerrar Sesión */}
          <button
            onClick={cerrarSesion}
            title="Cerrar sesión institucional"
            className="ml-1 rounded-lg p-1.5 transition-colors hover:bg-white/20 text-white/90 hover:text-white"
          >
            <LogOut className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>
    </header>
  );
}

