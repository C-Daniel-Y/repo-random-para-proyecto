import { createContext, useContext, useState, useCallback, useEffect, useRef, type ReactNode } from 'react';
import type { Usuario, NombreRol } from '../types/tipos';
import { api, enviar } from '../api';

type Sesion = { usuario: Usuario | null; demo: boolean };

interface TipoContextoAutenticacion {
  demoDisponible: boolean;
  user: Usuario | null;
  usuario: Usuario | null;
  isAuthenticated: boolean;
  autenticado: boolean;
  sessionExpired: boolean;
  sesionExpirada: boolean;
  timeRemaining: number;
  tiempoRestante: number;
  login: (rut: string, contrasena: string) => Promise<{ success: boolean; error?: string }>;
  iniciarSesion: (rut: string, contrasena: string) => Promise<{ success: boolean; error?: string }>;
  loginAs: (rol: NombreRol) => Promise<void>;
  iniciarComoRol: (rol: NombreRol) => Promise<void>;
  logout: () => void;
  cerrarSesion: () => void;
  forceExpire: () => void;
  forzarExpiracion: () => void;
  resetTimer: () => void;
  reiniciarTemporizador: () => void;
}

const ContextoAutenticacion = createContext<TipoContextoAutenticacion | undefined>(undefined);

const DURACION_SESION_SEGUNDOS = 30 * 60; // 30 minutos

export function ProveedorAutenticacion({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);
  const [demoDisponible, setDemoDisponible] = useState(false);
  const [sesionExpirada, setSesionExpirada] = useState(false);
  const [tiempoRestante, setTiempoRestante] = useState(DURACION_SESION_SEGUNDOS);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const limpiarTemporizador = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const iniciarTemporizador = useCallback(() => {
    limpiarTemporizador();
    setTiempoRestante(DURACION_SESION_SEGUNDOS);
    timerRef.current = setInterval(() => {
      setTiempoRestante((prev) => {
        if (prev <= 1) {
          limpiarTemporizador();
          void api('sesion', { method: 'DELETE' }).catch(() => {});
          setUsuario(null);
          setSesionExpirada(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, [limpiarTemporizador]);

  useEffect(() => {
    let activo = true;
    api<Sesion>('sesion').then(s => {
      if (!activo) return;
      setDemoDisponible(s.demo);
      setUsuario(s.usuario);
      if (s.usuario) iniciarTemporizador();
    }).catch(() => {}).finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, [iniciarTemporizador]);

  const activar = useCallback(async (credenciales: object) => {
    const sesion = await enviar<Sesion>('sesion', credenciales);
    if (!sesion.usuario) throw new Error('Error de autenticación.');
    setUsuario(sesion.usuario);
    setSesionExpirada(false);
    iniciarTemporizador();
  }, [iniciarTemporizador]);

  const iniciarSesion = useCallback(async (rut: string, clave: string) => {
    try {
      await activar({ rut, clave });
      return { success: true };
    } catch (e) {
      return { success: false, error: (e as Error).message };
    }
  }, [activar]);

  const iniciarComoRol = useCallback((rol: NombreRol) => activar({ demo: rol }), [activar]);

  const cerrarSesion = useCallback(() => {
    void api('sesion', { method: 'DELETE' }).catch(() => {});
    limpiarTemporizador();
    setUsuario(null);
    setSesionExpirada(false);
    setTiempoRestante(DURACION_SESION_SEGUNDOS);
  }, [limpiarTemporizador]);

  const forzarExpiracion = useCallback(() => {
    void api('sesion', { method: 'DELETE' }).catch(() => {});
    limpiarTemporizador();
    setUsuario(null);
    setSesionExpirada(true);
    setTiempoRestante(0);
  }, [limpiarTemporizador]);

  const reiniciarTemporizador = useCallback(() => {
    if (usuario) {
      iniciarTemporizador();
    }
  }, [usuario, iniciarTemporizador]);

  useEffect(() => {
    if (!usuario) return;
    let ultimoReset = Date.now();
    const detectarActividad = () => {
      const ahora = Date.now();
      if (ahora - ultimoReset > 1000) {
        ultimoReset = ahora;
        setTiempoRestante(DURACION_SESION_SEGUNDOS);
      }
    };
    const eventos = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'] as const;
    eventos.forEach((ev) => window.addEventListener(ev, detectarActividad, { passive: true }));
    return () => {
      eventos.forEach((ev) => window.removeEventListener(ev, detectarActividad));
    };
  }, [usuario]);

  useEffect(() => {
    return () => limpiarTemporizador();
  }, [limpiarTemporizador]);

  return (
    <ContextoAutenticacion.Provider
      value={{
        demoDisponible,
        user: usuario,
        usuario,
        isAuthenticated: !!usuario,
        autenticado: !!usuario,
        sessionExpired: sesionExpirada,
        sesionExpirada,
        timeRemaining: tiempoRestante,
        tiempoRestante,
        login: iniciarSesion,
        iniciarSesion,
        loginAs: iniciarComoRol,
        iniciarComoRol,
        logout: cerrarSesion,
        cerrarSesion,
        forceExpire: forzarExpiracion,
        forzarExpiracion,
        resetTimer: reiniciarTemporizador,
        reiniciarTemporizador,
      }}
    >
      {cargando ? <p className="p-6">Verificando sesión…</p> : children}
    </ContextoAutenticacion.Provider>
  );
}

// Hook en Español
export function useAutenticacion(): TipoContextoAutenticacion {
  const context = useContext(ContextoAutenticacion);
  if (!context) {
    throw new Error('useAutenticacion debe ser utilizado dentro de un ProveedorAutenticacion');
  }
  return context;
}

// Compatibilidad
export const AuthProvider = ProveedorAutenticacion;
export const useAuth = useAutenticacion;

