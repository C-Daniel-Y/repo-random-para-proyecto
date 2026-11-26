import { useState } from 'react';
import {
  Users,
  UserPlus,
  Shield,
  CheckCircle2,
  XCircle,
  Search,
  Filter,
  Trash2,
  Edit2,
  X,
  Mail,
  UserCheck,
  UserX
} from 'lucide-react';
import { USUARIOS_MOCK } from '../data/datosSimulados';
import type { Usuario, NombreRol } from '../types/tipos';
import { validarRut, formatearRut } from '../utils/utilidades';

export default function AdministracionUsuarios() {
  const [usuarios, setUsuarios] = useState<Usuario[]>(USUARIOS_MOCK);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<string>('TODOS');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<Usuario | null>(null);

  // Form State
  const [formRut, setFormRut] = useState('');
  const [formNombre, setFormNombre] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formRol, setFormRol] = useState<NombreRol>('Gestor de Información');
  const [formActivo, setFormActivo] = useState(true);
  const [rutTouched, setRutTouched] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isRutValid = formRut ? validarRut(formRut) : false;

  const handleOpenCreateModal = () => {
    setEditingUser(null);
    setFormRut('');
    setFormNombre('');
    setFormEmail('');
    setFormRol('Gestor de Información');
    setFormActivo(true);
    setRutTouched(false);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (u: Usuario) => {
    setEditingUser(u);
    setFormRut(u.rut);
    setFormNombre(u.nombre);
    setFormEmail(u.email);
    setFormRol(u.rol);
    setFormActivo(u.activo);
    setRutTouched(true);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    setRutTouched(true);

    if (!formNombre.trim()) {
      setFormError('Por favor ingrese el nombre completo del funcionario.');
      return;
    }

    if (!isRutValid) {
      setFormError('El RUT ingresado no es válido según el algoritmo Módulo 11.');
      return;
    }

    if (!formEmail.trim() || !formEmail.includes('@cesfamsantarosa.cl')) {
      setFormError('El correo electrónico debe ser institucional (@cesfamsantarosa.cl).');
      return;
    }

    if (editingUser) {
      setUsuarios((prev) =>
        prev.map((u) =>
          u.id === editingUser.id
            ? {
                ...u,
                rut: formatearRut(formRut),
                nombre: formNombre.trim(),
                email: formEmail.trim().toLowerCase(),
                rol: formRol,
                activo: formActivo,
              }
            : u
        )
      );
    } else {
      const nuevo: Usuario = {
        id: `usr-${Date.now()}`,
        rut: formatearRut(formRut),
        nombre: formNombre.trim(),
        email: formEmail.trim().toLowerCase(),
        rol: formRol,
        activo: formActivo,
        ultimoAcceso: 'Nunca',
      };
      setUsuarios((prev) => [nuevo, ...prev]);
    }

    setIsModalOpen(false);
  };

  const handleToggleActivo = (id: string) => {
    setUsuarios((prev) =>
      prev.map((u) => (u.id === id ? { ...u, activo: !u.activo } : u))
    );
  };

  const handleDeleteUser = (id: string) => {
    if (confirm('¿Está seguro de eliminar este usuario?')) {
      setUsuarios((prev) => prev.filter((u) => u.id !== id));
    }
  };

  const filteredUsers = usuarios.filter((u) => {
    const matchesSearch =
      u.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.rut.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesRole = selectedRoleFilter === 'TODOS' || u.rol === selectedRoleFilter;

    return matchesSearch && matchesRole;
  });

  const getRoleBadge = (rol: NombreRol) => {
    switch (rol) {
      case 'Gestor de Información':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Subdirección':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Directora':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'Jefe de Programa - Infantil':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      <div role="status" className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">Vista de demostración. Los cambios de usuarios se guardan solo durante esta sesión de pantalla y no modifican las cuentas de acceso.</div>
      {/* Encabezado */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F4C81]">
            Administración de Usuarios y Roles · Prototipo EVA2
          </h1>
          <p className="text-sm text-slate-500">
            Control de accesos institucionales, validación de RUT chileno (Módulo 11) y perfiles del CESFAM.
          </p>
        </div>

        <button
          onClick={handleOpenCreateModal}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0F4C81] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#0D3F6B] transition-colors"
        >
          <UserPlus className="h-4 w-4" />
          Nuevo Usuario
        </button>
      </div>

      {/* Barra de Filtros y Búsqueda */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por Nombre, RUT o Correo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-slate-300 pl-9 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:border-[#0F4C81] focus:ring-1 focus:ring-[#0F4C81]"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-slate-400" />
          <select
            value={selectedRoleFilter}
            onChange={(e) => setSelectedRoleFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-700 focus:border-[#0F4C81] focus:ring-1 focus:ring-[#0F4C81]"
          >
            <option value="TODOS">Todos los Roles</option>
            <option value="Gestor de Información">Gestor de Información (Admin)</option>
            <option value="Subdirección">Subdirección</option>
            <option value="Directora">Directora</option>
            <option value="Jefe de Programa - Infantil">Jefe de Programa - Infantil</option>
          </select>
        </div>
      </div>

      {/* Tabla de Usuarios */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Users className="h-4 w-4 text-[#0F4C81]" />
            Listado de Usuarios Registrados ({filteredUsers.length})
          </h2>
          <span className="text-xs text-slate-400">
            RBAC activo con 4 perfiles predefinidos
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-2.5 px-3">Funcionario / Nombre</th>
                <th className="py-2.5 px-3">RUT Chileno</th>
                <th className="py-2.5 px-3">Correo Institucional</th>
                <th className="py-2.5 px-3">Rol Asignado</th>
                <th className="py-2.5 px-3 text-center">Estado</th>
                <th className="py-2.5 px-3">Último Acceso</th>
                <th className="py-2.5 px-3 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2.5">
                      <div className="h-8 w-8 rounded-full bg-[#0F4C81] text-white flex items-center justify-center font-bold text-xs shrink-0">
                        {u.nombre.charAt(0)}
                      </div>
                      <div>
                        <div className="font-semibold text-slate-800">{u.nombre}</div>
                        <div className="text-[11px] text-slate-400">CESFAM Santa Rosa</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 font-mono font-medium text-slate-700">{u.rut}</td>
                  <td className="py-3 px-3 text-slate-600">{u.email}</td>
                  <td className="py-3 px-3">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${getRoleBadge(u.rol)}`}>
                      <Shield className="h-3 w-3" />
                      {u.rol}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-center">
                    <button
                      type="button"
                      onClick={() => handleToggleActivo(u.id)}
                      title={u.activo ? 'Click para desactivar cuenta' : 'Click para activar cuenta'}
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        u.activo
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      {u.activo ? (
                        <>
                          <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                          Activo
                        </>
                      ) : (
                        <>
                          <UserX className="h-3.5 w-3.5 text-slate-400" />
                          Inactivo
                        </>
                      )}
                    </button>
                  </td>
                  <td className="py-3 px-3 text-slate-500 text-[11px]">{u.ultimoAcceso}</td>
                  <td className="py-3 px-3 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        onClick={() => handleOpenEditModal(u)}
                        title="Editar usuario"
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteUser(u.id)}
                        title="Eliminar usuario"
                        className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Creación / Edición */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-fade-in">
          <div className="w-full max-w-lg rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-slate-50">
              <div className="flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-[#0F4C81]" />
                <h3 className="text-base font-bold text-slate-800">
                  {editingUser ? 'Editar Funcionario' : 'Registrar Nuevo Usuario'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="p-6 space-y-4">
              {formError && (
                <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-800 flex items-start gap-2">
                  <XCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {/* RUT con Módulo 11 */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  RUT Chileno (con dígito verificador) *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="12.345.678-5 o 11.222.333-K"
                    value={formRut}
                    onChange={(e) => {
                      setFormRut(e.target.value);
                      setRutTouched(true);
                      setFormError(null);
                    }}
                    onBlur={() => {
                      if (formRut) setFormRut(formatearRut(formRut));
                    }}
                    className={`w-full rounded-lg border px-3 py-2 text-xs font-mono uppercase focus:outline-none transition-colors ${
                      rutTouched && formRut
                        ? isRutValid
                          ? 'border-emerald-500 bg-emerald-50/20 text-slate-900'
                          : 'border-red-400 bg-red-50/30 text-red-800'
                        : 'border-slate-300 text-slate-900 focus:border-[#0F4C81]'
                    }`}
                  />
                  <div className="absolute right-3 top-2.5">
                    {rutTouched && formRut && (
                      isRutValid ? (
                        <span title="RUT Válido (Módulo 11)">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        </span>
                      ) : (
                        <span title="RUT Inválido">
                          <XCircle className="h-4 w-4 text-red-600" />
                        </span>
                      )
                    )}
                  </div>
                </div>
                {rutTouched && formRut && (
                  <p className={`mt-1 text-[11px] font-medium ${isRutValid ? 'text-emerald-700' : 'text-red-600'}`}>
                    {isRutValid
                      ? '✓ Dígito verificador válido según algoritmo Módulo 11.'
                      : '✗ RUT inválido. Verifique el dígito verificador y el formato.'}
                  </p>
                )}
              </div>

              {/* Nombre */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nombre Completo *
                </label>
                <input
                  type="text"
                  placeholder="Ej: Dra. Valeria Sánchez Morales"
                  value={formNombre}
                  onChange={(e) => {
                    setFormNombre(e.target.value);
                    setFormError(null);
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-[#0F4C81] focus:ring-1 focus:ring-[#0F4C81]"
                />
              </div>

              {/* Correo */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Correo Institucional *
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    placeholder="nombre.apellido@cesfamsantarosa.cl"
                    value={formEmail}
                    onChange={(e) => {
                      setFormEmail(e.target.value);
                      setFormError(null);
                    }}
                    className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs text-slate-900 focus:border-[#0F4C81] focus:ring-1 focus:ring-[#0F4C81]"
                  />
                </div>
              </div>

              {/* Rol RBAC */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Rol y Privilegios en Plataforma *
                </label>
                <select
                  value={formRol}
                  onChange={(e) => setFormRol(e.target.value as NombreRol)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0F4C81] focus:ring-1 focus:ring-[#0F4C81]"
                >
                  <option value="Gestor de Información">Gestor de Información (Admin - Acceso Total a 6 Módulos)</option>
                  <option value="Subdirección">Subdirección (4 Módulos: Dashboard, Reportes, Carga REM, Parametrización)</option>
                  <option value="Directora">Directora (2 Módulos: Dashboard, Reportes)</option>
                  <option value="Jefe de Programa - Infantil">Jefe de Programa - Infantil (2 Módulos: Restringido a Infantil y SDC)</option>
                </select>
              </div>

              {/* Estado Activo */}
              <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3 border border-slate-200">
                <div>
                  <span className="block text-xs font-semibold text-slate-800">
                    Estado de la Cuenta
                  </span>
                  <span className="block text-[11px] text-slate-500">
                    {formActivo ? 'Habilitado para iniciar sesión' : 'Bloqueado por seguridad'}
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formActivo}
                    onChange={(e) => setFormActivo(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:width-5 after:transition-all peer-checked:bg-emerald-600"></div>
                </label>
              </div>

              {/* Botones */}
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#0F4C81] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0D3F6B] shadow-sm transition-colors"
                >
                  {editingUser ? 'Guardar Cambios' : 'Registrar Funcionario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

