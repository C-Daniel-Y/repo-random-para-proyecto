import { useState } from 'react';
import {
  Search,
  ChevronDown,
  ChevronUp,
  Download,
  Terminal,
  FileCode,
  ShieldCheck
} from 'lucide-react';
import { REGISTROS_AUDITORIA } from '../data/datosSimulados';
import type { RegistroAuditoria } from '../types/tipos';

export default function BitacoraAuditoria() {
  const [registros] = useState<RegistroAuditoria[]>(REGISTROS_AUDITORIA);
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState<string>('TODAS');
  const [modelFilter, setModelFilter] = useState<string>('TODOS');
  const [expandedRowId, setExpandedRowId] = useState<string | null>('aud-3');

  const toggleRow = (id: string) => {
    setExpandedRowId((prev) => (prev === id ? null : id));
  };

  const filteredRegistros = registros.filter((r) => {
    const matchesSearch =
      r.usuario.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.ip.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.descripcion.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.modelo.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesAction = actionFilter === 'TODAS' || r.accion === actionFilter;
    const matchesModel = modelFilter === 'TODOS' || r.modelo === modelFilter;

    return matchesSearch && matchesAction && matchesModel;
  });

  const getActionBadge = (accion: RegistroAuditoria['accion']) => {
    switch (accion) {
      case 'CREATE':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'UPDATE':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'DELETE':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'LOGIN':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'LOGOUT':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      case 'UPLOAD':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const handleExportCSV = () => {
    const headers = ['ID,Fecha,Usuario,IP,Accion,Modelo,ObjetoID,Descripcion'];
    const rows = filteredRegistros.map(
      (r) => `"${r.id}","${r.fecha}","${r.usuario}","${r.ip}","${r.accion}","${r.modelo}","${r.objetoId}","${r.descripcion}"`
    );
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `bitacora_auditoria_cesfam_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F4C81]">
            Bitácora de Auditoría
          </h1>
          <p className="text-sm text-slate-500">
            Trazabilidad inmutable de accesos, mutaciones de datos, ingesta REM y cambios de parámetros en el CESFAM.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors"
          >
            <Download className="h-4 w-4 text-[#0F4C81]" />
            Descargar Log (CSV)
          </button>
        </div>
      </div>

      {/* Barra de Filtros */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-12">
        <div className="relative sm:col-span-6">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por Usuario, IP, Modelo o Descripción..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-slate-300 pl-9 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:border-[#0F4C81] focus:ring-1 focus:ring-[#0F4C81]"
          />
        </div>

        <div className="sm:col-span-3">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-700 focus:border-[#0F4C81] focus:ring-1 focus:ring-[#0F4C81]"
          >
            <option value="TODAS">Todas las Acciones</option>
            <option value="CREATE">CREATE (Inserción)</option>
            <option value="UPDATE">UPDATE (Modificación)</option>
            <option value="DELETE">DELETE (Eliminación)</option>
            <option value="LOGIN">LOGIN (Autenticación)</option>
            <option value="LOGOUT">LOGOUT (Cierre de Sesión)</option>
            <option value="UPLOAD">UPLOAD (Carga REM)</option>
          </select>
        </div>

        <div className="sm:col-span-3">
          <select
            value={modelFilter}
            onChange={(e) => setModelFilter(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-700 focus:border-[#0F4C81] focus:ring-1 focus:ring-[#0F4C81]"
          >
            <option value="TODOS">Todos los Modelos</option>
            <option value="MetaSanitaria">MetaSanitaria</option>
            <option value="ArchivoREM">ArchivoREM</option>
            <option value="ParametroFormula">ParametroFormula</option>
            <option value="MapeoCelda">MapeoCelda</option>
            <option value="Usuario">Usuario</option>
            <option value="Sesión">Sesión</option>
          </select>
        </div>
      </div>

      {/* Tabla de Eventos */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Terminal className="h-4 w-4 text-[#0F4C81]" />
            Eventos Registrados en Bitácora ({filteredRegistros.length})
          </h2>
          <span className="text-xs text-slate-400">
            Trazabilidad Módulo django-auditlog con SHA256
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-2.5 px-3">Fecha y Hora</th>
                <th className="py-2.5 px-3">Usuario</th>
                <th className="py-2.5 px-3">Dirección IP</th>
                <th className="py-2.5 px-3">Acción</th>
                <th className="py-2.5 px-3">Modelo Django</th>
                <th className="py-2.5 px-3">Descripción de la Operación</th>
                <th className="py-2.5 px-3 text-center">Diff JSON</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRegistros.map((r) => {
                const isExpanded = expandedRowId === r.id;
                return (
                  <tr key={r.id} className="group hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                      {r.fecha}
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-800">
                      {r.usuario}
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-500">
                      {r.ip}
                    </td>
                    <td className="py-3 px-3">
                      <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold border ${getActionBadge(r.accion)}`}>
                        {r.accion}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-mono text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded text-[11px]">
                        {r.modelo}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-700 max-w-[280px] truncate" title={r.descripcion}>
                      {r.descripcion}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => toggleRow(r.id)}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                          isExpanded
                            ? 'bg-[#0F4C81] text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        <FileCode className="h-3 w-3" />
                        {isExpanded ? 'Ocultar' : 'Ver Diff'}
                        {isExpanded ? <ChevronUp className="h-3 w-3 ml-0.5" /> : <ChevronDown className="h-3 w-3 ml-0.5" />}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Visor Diff JSON */}
      {expandedRowId && (
        <div className="rounded-xl border border-slate-300 bg-white p-6 shadow-md animate-fade-in space-y-4">
          {(() => {
            const selected = registros.find((x) => x.id === expandedRowId);
            if (!selected) return null;

            return (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-3 gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-[#0F4C81]" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Comparativa de Estado (Antes vs. Después) — Registro {selected.id}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>IP: <strong className="font-mono text-slate-800">{selected.ip}</strong></span>
                    <span>•</span>
                    <span>Usuario: <strong className="text-slate-800">{selected.usuario}</strong></span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Valor Anterior (Rojo / Rosa) */}
                  <div className="rounded-lg border border-red-200 bg-red-50/50 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-red-800 flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-red-500"></span>
                        Valor Anterior (Pre-Mutación)
                      </span>
                      <span className="text-[10px] text-red-600 font-mono">Estado Previo</span>
                    </div>

                    {selected.valorAnterior ? (
                      <pre className="rounded bg-white p-3 font-mono text-xs text-red-950 border border-red-200 overflow-x-auto leading-relaxed shadow-xs">
                        {JSON.stringify(selected.valorAnterior, null, 2)}
                      </pre>
                    ) : (
                      <div className="rounded bg-white/70 p-4 text-center text-xs text-slate-500 italic border border-dashed border-red-200">
                        Sin valor anterior registrado (Entidad nueva o autenticación inicial)
                      </div>
                    )}
                  </div>

                  {/* Valor Nuevo (Verde) */}
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                        Valor Nuevo (Post-Mutación)
                      </span>
                      <span className="text-[10px] text-emerald-600 font-mono">Estado Actual</span>
                    </div>

                    {selected.valorNuevo ? (
                      <pre className="rounded bg-white p-3 font-mono text-xs text-emerald-950 border border-emerald-200 overflow-x-auto leading-relaxed shadow-xs">
                        {JSON.stringify(selected.valorNuevo, null, 2)}
                      </pre>
                    ) : (
                      <div className="rounded bg-white/70 p-4 text-center text-xs text-slate-500 italic border border-dashed border-emerald-200">
                        Registro eliminado (Objeto borrado del almacén relacional)
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    onClick={() => setExpandedRowId(null)}
                    className="text-xs font-semibold text-[#0F4C81] hover:underline"
                  >
                    Cerrar visor de diferencias
                  </button>
                </div>
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
}

