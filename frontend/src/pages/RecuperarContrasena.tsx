import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Hospital, CheckCircle, Mail, ArrowLeft, AlertCircle } from 'lucide-react';
import { validarRut, formatearRut } from '../utils/utilidades';

export default function RecuperarContrasena() {
  const [rut, setRut] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errors, setErrors] = useState<{ rut?: string; email?: string }>({});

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
    if (errors.rut) {
      setErrors((prev) => ({ ...prev, rut: undefined }));
    }
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (errors.email) {
      setErrors((prev) => ({ ...prev, email: undefined }));
    }
  };

  const validate = (): boolean => {
    const newErrors: { rut?: string; email?: string } = {};

    if (!rut.trim()) {
      newErrors.rut = 'Debe ingresar su RUT institucional.';
    } else if (!validarRut(rut)) {
      newErrors.rut = 'El RUT ingresado no es válido según el algoritmo Módulo 11.';
    }

    if (!email.trim()) {
      newErrors.email = 'Debe ingresar su correo institucional.';
    } else if (!email.trim().toLowerCase().endsWith('@cesfamsantarosa.cl')) {
      newErrors.email = 'El correo debe pertenecer al dominio institucional (@cesfamsantarosa.cl).';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 800));
      setSuccess(true);
    } catch {
      setErrors({ rut: 'Error al procesar la solicitud. Intente nuevamente.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">
        <div className="bg-white shadow-xl rounded-2xl overflow-hidden border border-slate-200">
          {/* Encabezado */}
          <div className="bg-[#0F4C81] px-6 py-7 text-center">
            <div className="flex justify-center mb-3">
              <div className="bg-white/15 p-3 rounded-2xl ring-2 ring-white/20">
                <Hospital className="h-10 w-10 text-white" />
              </div>
            </div>
            <h1 className="text-xl font-bold text-white tracking-wide leading-tight">
              Recuperar Contraseña
            </h1>
            <p className="text-blue-200 mt-1.5 text-xs font-medium">
              CESFAM Santa Rosa de Temuco
            </p>
          </div>

          <div className="px-6 py-6">
            {success ? (
              <div className="text-center space-y-4 py-2">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100">
                  <CheckCircle className="h-8 w-8 text-emerald-600" />
                </div>
                <h3 className="text-base font-bold text-slate-800">
                  Enlace Enviado con Éxito
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Hemos enviado las instrucciones para restablecer su contraseña al correo:{' '}
                  <strong className="text-slate-800 block mt-1 font-mono">{email}</strong>
                </p>
                <div className="pt-2">
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F4C81] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0D3F6B] transition-colors"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Volver al Inicio de Sesión
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <p className="text-xs text-slate-600">
                  Ingrese su RUT chileno y correo institucional para recibir un enlace de restablecimiento seguro.
                </p>

                {/* RUT */}
                <div>
                  <label htmlFor="rut" className="block text-xs font-bold text-slate-700 mb-1">
                    RUT Institucional (con dígito verificador)
                  </label>
                  <input
                    id="rut"
                    type="text"
                    placeholder="15.678.901-2"
                    value={rut}
                    onChange={(e) => handleRutChange(e.target.value)}
                    maxLength={12}
                    className={`w-full rounded-lg border px-3.5 py-2 text-xs font-mono uppercase focus:outline-none transition-colors ${
                      errors.rut ? 'border-red-400 bg-red-50/30' : 'border-slate-300 focus:border-[#0F4C81]'
                    }`}
                  />
                  {errors.rut && (
                    <p className="mt-1 text-[11px] font-medium text-red-600 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.rut}
                    </p>
                  )}
                </div>

                {/* Correo */}
                <div>
                  <label htmlFor="email" className="block text-xs font-bold text-slate-700 mb-1">
                    Correo Electrónico Institucional
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      id="email"
                      type="email"
                      placeholder="usuario@cesfamsantarosa.cl"
                      value={email}
                      onChange={(e) => handleEmailChange(e.target.value)}
                      className={`w-full rounded-lg border pl-9 pr-3.5 py-2 text-xs focus:outline-none transition-colors ${
                        errors.email ? 'border-red-400 bg-red-50/30' : 'border-slate-300 focus:border-[#0F4C81]'
                      }`}
                    />
                  </div>
                  {errors.email && (
                    <p className="mt-1 text-[11px] font-medium text-red-600 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.email}
                    </p>
                  )}
                </div>

                {/* Botón */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-lg bg-[#0F4C81] py-2.5 text-xs font-bold text-white hover:bg-[#0D3F6B] shadow-sm transition-colors disabled:opacity-60"
                >
                  {loading ? 'Validando en Directorio...' : 'Enviar Enlace de Recuperación'}
                </button>

                <div className="text-center pt-1">
                  <Link
                    to="/login"
                    className="text-xs text-[#0F4C81] hover:underline font-semibold inline-flex items-center gap-1"
                  >
                    <ArrowLeft className="h-3 w-3" />
                    Volver al Inicio de Sesión
                  </Link>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

