import { useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Hospital, Eye, EyeOff, AlertTriangle, Shield } from 'lucide-react';
import { useAutenticacion } from '../context/ContextoAutenticacion';
import { formatearRut } from '../utils/utilidades';
import type { NombreRol } from '../types/tipos';

interface BotonDemostracion {
  rol: NombreRol;
  titulo: string;
  detalle: string;
  modulos: string;
  colorBorde: string;
  colorBadge: string;
}

const ROLES_DEMOSTRACION: BotonDemostracion[] = [
  {
    rol: 'Gestor de Información',
    titulo: '1. Gestor de Información (Admin)',
    detalle: 'Acceso total a los 6 módulos: Dashboard, Reportes, Carga REM, Parametrización, Usuarios y Auditoría.',
    modulos: '6 Módulos (Acceso Total)',
    colorBorde: 'border-emerald-300 hover:border-emerald-500 bg-emerald-50/40',
    colorBadge: 'bg-emerald-100 text-emerald-800',
  },
  {
    rol: 'Subdirección',
    titulo: '2. Subdirección',
    detalle: 'Gestión clínica y operativa: Dashboard, Reportes, Carga REM y Parametrización. Sin Usuarios ni Auditoría.',
    modulos: '4 Módulos (Operativo y REM)',
    colorBorde: 'border-blue-300 hover:border-blue-500 bg-blue-50/40',
    colorBadge: 'bg-blue-100 text-blue-800',
  },
  {
    rol: 'Directora',
    titulo: '3. Directora',
    detalle: 'Visión ejecutiva y estratégica global: Dashboard y Reportes con comparativa 2025-2026. Sin Carga REM ni configs.',
    modulos: '2 Módulos (Visión Ejecutiva)',
    colorBorde: 'border-purple-300 hover:border-purple-500 bg-purple-50/40',
    colorBadge: 'bg-purple-100 text-purple-800',
  },
  {
    rol: 'Jefe de Programa - Infantil',
    titulo: '4. Jefe de Programa - Infantil',
    detalle: 'Acceso focalizado: Dashboard y Reportes bloqueados y filtrados únicamente a "PROGRAMA INFANTIL" y "SDC".',
    modulos: '2 Módulos (Focalizado)',
    colorBorde: 'border-amber-300 hover:border-amber-500 bg-amber-50/40',
    colorBadge: 'bg-amber-100 text-amber-800',
  },
];

export default function IniciarSesion() {
  const navigate = useNavigate();
  const { iniciarSesion, iniciarComoRol, demoDisponible, sesionExpirada } = useAutenticacion();

  const [rut, setRut] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRutChange = (value: string) => {
    const cleaned = value.replace(/[^0-9kK.\-]/g, '');
    const raw = cleaned.replace(/[.\-]/g, '');
    if (raw.length === 0) {
      setRut('');
      return;
    }
    if (raw.length >= 2) {
      setRut(formatearRut(raw));
    } else {
      setRut(raw);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!rut.trim()) {
      setError('Debe ingresar su RUT institucional.');
      return;
    }

    if (!password.trim()) {
      setError('Debe ingresar su contraseña.');
      return;
    }

    setLoading(true);
    try {
      const result = await iniciarSesion(rut, password);
      if (result.success) {
        navigate('/dashboard');
      } else {
        setError(result.error || 'Credenciales inválidas.');
      }
    } catch {
      setError('Error de conexión con el servidor. Intente nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (rol: NombreRol) => {
    setLoading(true);
    try { await iniciarComoRol(rol); navigate('/dashboard'); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-xl">
        <div className="bg-white shadow-xl rounded-2xl overflow-hidden border border-slate-200">
          {/* Encabezado Institucional */}
          <div className="bg-[#0F4C81] px-6 py-7 text-center">
            <div className="flex justify-center mb-3">
              <div className="bg-white/15 p-3 rounded-2xl ring-2 ring-white/20">
                <Hospital className="h-10 w-10 text-white" />
              </div>
            </div>
            <h1 className="text-xl font-bold text-white tracking-wide leading-tight">
              Sistema de Gestión de Metas Sanitarias e IAAPS
            </h1>
            <p className="text-blue-200 mt-1.5 text-xs font-medium">
              CESFAM Santa Rosa de Temuco — Servicio de Salud Araucanía Sur
            </p>
          </div>

          <div className="px-6 py-6 space-y-5">
            {/* Alerta de Sesión Expirada */}
            {sesionExpirada && (
              <div className="flex items-start gap-3 rounded-lg bg-amber-50 border border-amber-200 p-4 animate-fade-in">
                <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-amber-900">Sesión caducada por inactividad</p>
                  <p className="text-xs text-amber-800 mt-0.5">
                    Se han cumplido 30 minutos sin actividad. Por razones de seguridad institucional, su sesión ha sido cerrada automáticamente.
                  </p>
                </div>
              </div>
            )}

            {/* Formulario de Login */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-800 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Input RUT */}
              <div>
                <label htmlFor="rut" className="block text-xs font-bold text-slate-700 mb-1">
                  RUT del Funcionario
                </label>
                <input
                  id="rut"
                  type="text"
                  placeholder="15.678.901-2"
                  value={rut}
                  onChange={(e) => handleRutChange(e.target.value)}
                  maxLength={12}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-mono uppercase text-slate-900 placeholder-slate-400 focus:border-[#0F4C81] focus:ring-1 focus:ring-[#0F4C81] focus:outline-none transition-colors"
                  disabled={loading}
                />
              </div>

              {/* Input Contraseña */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="password" className="block text-xs font-bold text-slate-700">
                    Contraseña
                  </label>
                  <Link
                    to="/recuperar-password"
                    className="text-xs text-[#0F4C81] hover:underline font-medium"
                  >
                    ¿Olvidaste tu contraseña?
                  </Link>
                </div>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 pr-10 text-xs text-slate-900 focus:border-[#0F4C81] focus:ring-1 focus:ring-[#0F4C81] focus:outline-none transition-colors"
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Botón Ingresar */}
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#0F4C81] py-2.5 text-xs font-bold text-white hover:bg-[#0D3F6B] shadow-sm transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {loading ? 'Verificando en Directorio Institucional...' : 'Ingresar a la Plataforma'}
              </button>
            </form>

            {demoDisponible && <>
            <div className="relative pt-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white px-3 text-slate-500 font-semibold flex items-center gap-1.5">
                  <Shield className="h-3.5 w-3.5 text-[#0F4C81]" />
                  Acceso Rápido de Demostración (Matriz Oficial RBAC)
                </span>
              </div>
            </div>

            {/* 4 Botones de Demostración RBAC */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {ROLES_DEMOSTRACION.map((item) => (
                <button
                  key={item.rol}
                  type="button"
                  disabled={loading} onClick={() => void handleDemoLogin(item.rol)}
                  className={`text-left p-3 rounded-xl border transition-all hover:shadow-xs group ${item.colorBorde}`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-slate-900 group-hover:text-[#0F4C81]">
                      {item.titulo}
                    </span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${item.colorBadge}`}>
                      {item.modulos}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-snug">
                    {item.detalle}
                  </p>
                </button>
              ))}
            </div>
            </>}
          </div>

          {/* Pie de página institucional */}
          <div className="bg-slate-50 border-t border-slate-200 px-6 py-3 text-center text-[11px] text-slate-500">
            CESFAM Santa Rosa © 2026 — Temuco, Región de La Araucanía
          </div>
        </div>
      </div>
    </div>
  );
}
