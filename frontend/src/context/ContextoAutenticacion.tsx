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
  mostrarAvisoInactividad: boolean;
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
const AVISO_TRAS_SEGUNDOS = 5 * 60;

export function ProveedorAutenticacion({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);
  const [demoDisponible, setDemoDisponible] = useState(false);
  const [sesionExpirada, setSesionExpirada] = useState(false);
  const [tiempoRestante, setTiempoRestante] = useState(DURACION_SESION_SEGUNDOS);
  const ultimaActividad = useRef(0);

  useEffect(() => {
    let activo = true;
    api<Sesion>('sesion').then(s => {
      if (!activo) return;
      setDemoDisponible(s.demo);
      setUsuario(s.usuario);
    }).catch(() => {}).finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, []);

  const activar = useCallback(async (credenciales: object) => {
    const sesion = await enviar<Sesion>('sesion', credenciales);
    if (!sesion.usuario) throw new Error('Error de autenticación.');
    setUsuario(sesion.usuario);
    setSesionExpirada(false);
    setTiempoRestante(DURACION_SESION_SEGUNDOS);
  }, []);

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
    setUsuario(null);
    setSesionExpirada(false);
    setTiempoRestante(DURACION_SESION_SEGUNDOS);
  }, []);

  const forzarExpiracion = useCallback(() => {
    void api('sesion', { method: 'DELETE' }).catch(() => {});
    ultimaActividad.current = 0;
    setUsuario(null);
    setSesionExpirada(true);
    setTiempoRestante(0);
  }, []);

  const reiniciarTemporizador = useCallback(() => {
    if (!usuario || !ultimaActividad.current) return;
    const ahora = Date.now();
    if (ahora - ultimaActividad.current >= DURACION_SESION_SEGUNDOS * 1000) {
      forzarExpiracion();
      return;
    }
    ultimaActividad.current = ahora;
    setTiempoRestante(DURACION_SESION_SEGUNDOS);
  }, [usuario, forzarExpiracion]);

  useEffect(() => {
    if (!usuario) return;
    ultimaActividad.current = Date.now();
    let actividadConfirmada = ultimaActividad.current;
    let sincronizando = false;
    const peticion = new AbortController();
    const mantenerSesion = async () => {
      const actividad = ultimaActividad.current;
      if (sincronizando || actividad <= actividadConfirmada) return;
      sincronizando = true;
      try {
        const sesion = await api<Sesion>('sesion', { signal: peticion.signal });
        if (peticion.signal.aborted) return;
        if (sesion.usuario) actividadConfirmada = actividad;
        else {
          setSesionExpirada(true);
          setUsuario(null);
        }
      } catch {
        // Una interrupción de red se reintenta en el siguiente intervalo.
      } finally {
        sincronizando = false;
      }
    };
    const actualizar = () => {
      if (!ultimaActividad.current) return;
      const inactivo = Math.floor((Date.now() - ultimaActividad.current) / 1000);
      if (inactivo >= DURACION_SESION_SEGUNDOS) forzarExpiracion();
      else setTiempoRestante(DURACION_SESION_SEGUNDOS - inactivo);
    };
    const reloj = window.setInterval(actualizar, 1000);
    const sincronizacion = window.setInterval(mantenerSesion, 60_000);
    const eventos = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'] as const;
    eventos.forEach(ev => window.addEventListener(ev, reiniciarTemporizador, { capture: true, passive: true }));
    document.addEventListener('visibilitychange', actualizar);
    return () => {
      window.clearInterval(reloj);
      window.clearInterval(sincronizacion);
      peticion.abort();
      document.removeEventListener('visibilitychange', actualizar);
      eventos.forEach(ev => window.removeEventListener(ev, reiniciarTemporizador, true));
    };
  }, [usuario, reiniciarTemporizador, forzarExpiracion]);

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
        mostrarAvisoInactividad: tiempoRestante <= DURACION_SESION_SEGUNDOS - AVISO_TRAS_SEGUNDOS,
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

