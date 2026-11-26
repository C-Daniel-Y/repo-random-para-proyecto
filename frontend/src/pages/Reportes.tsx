import { useState, useMemo, useEffect } from 'react';
import { Download, ArrowUp, ArrowDown, Table2, GitCompareArrows, Filter } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from 'recharts';
import { TODAS_LAS_METAS, PROGRAMAS, METAS_2025 } from '../data/datosSimulados';
import { getEstadoColor, formatPct, formatNumber } from '../utils/utilidades';
import type { MetaSanitaria, DatosMensuales } from '../types/tipos';
import { useAutenticacion } from '../context/ContextoAutenticacion';

const MESES_KEYS: (keyof DatosMensuales)[] = ['ene', 'feb', 'mar', 'abr', 'may', 'jun'];
const MESES_LABELS: Record<keyof DatosMensuales, string> = {
  ene: 'Ene',
  feb: 'Feb',
  mar: 'Mar',
  abr: 'Abr',
  may: 'May',
  jun: 'Jun',
};

const MARCOS_DROPDOWN = ['Todos', 'Ley 19.813', 'IAAPS'] as const;
const MARCO_VALUE_MAP: Record<string, string> = {
  'Ley 19.813': 'LEY_19813',
  IAAPS: 'IAAPS',
};

type TabId = 'tabla' | 'comparativa';

export default function Reportes() {
  const { usuario } = useAutenticacion();
  const esRolInfantil = usuario?.rol === 'Jefe de Programa - Infantil';

  const [activeTab, setActiveTab] = useState<TabId>('tabla');
  const [marco, setMarco] = useState('Todos');
  const [programa, setPrograma] = useState('Todos');

  // Ajustar programa si rol es infantil
  useEffect(() => {
    if (esRolInfantil && programa !== 'Todos' && programa !== 'PROGRAMA INFANTIL' && !programa.includes('SDC')) {
      setPrograma('Todos');
    }
  }, [esRolInfantil, programa]);

  // Programas permitidos según RBAC
  const programasPermitidos = useMemo(() => {
    if (esRolInfantil) {
      return PROGRAMAS.filter(
        (p) => p.nombre === 'PROGRAMA INFANTIL' || p.nombre.includes('SDC')
      );
    }
    return PROGRAMAS;
  }, [esRolInfantil]);

  // Metas filtradas respetando restricción para Jefe Infantil
  const filteredMetas = useMemo(() => {
    let metas: MetaSanitaria[] = [...TODAS_LAS_METAS];

    if (esRolInfantil) {
      metas = metas.filter(
        (m) => m.programa === 'PROGRAMA INFANTIL' || m.programa.includes('SDC')
      );
    }

    if (marco !== 'Todos') {
      const marcoValue = MARCO_VALUE_MAP[marco];
      metas = metas.filter((m) => m.marco === marcoValue);
    }
    if (programa !== 'Todos') {
      metas = metas.filter((m) => m.programa === programa);
    }
    return metas;
  }, [esRolInfantil, marco, programa]);

  // Datos para pestaña comparativa (filtrados también si es Infantil)
  const comparativaData = useMemo(() => {
    let base = TODAS_LAS_METAS.filter((m) => m.marco === 'LEY_19813');
    if (esRolInfantil) {
      base = base.filter((m) => m.programa === 'PROGRAMA INFANTIL' || m.programa.includes('SDC'));
    }

    return base.map((meta2026) => {
      const meta2025 = METAS_2025.find((m25) => m25.codigo === meta2026.codigo);
      const pct2026 = meta2026.alcanzado.porcentajeMeta;
      const pct2025 = meta2025?.alcanzado?.porcentajeMeta ?? null;
      const variacion = pct2025 !== null ? pct2026 - pct2025 : null;
      return {
        codigo: meta2026.codigo,
        nombre: meta2026.nombre,
        pct2025,
        estado2025: meta2025?.estado ?? null,
        pct2026,
        estado2026: meta2026.estado,
        variacion,
      };
    });
  }, [esRolInfantil]);

  const comparativaChartData = useMemo(() => {
    return comparativaData.map((d) => ({
      codigo: d.codigo,
      '2025': d.pct2025 ?? 0,
      '2026': d.pct2026,
    }));
  }, [comparativaData]);

  const handleDownloadCSV = () => {
    const headers = [
      'Código',
      'Meta',
      'Programa',
      'Hoja REM',
      'Celda',
      'Pob. Comprometida',
      'Meta Comprometida',
      '% Comprometido',
      'N° Alcanzado',
      '% Pob Alcanzado',
      '% Meta Alcanzado',
      'Ene',
      'Feb',
      'Mar',
      'Abr',
      'May',
      'Jun',
      'Estado',
    ];
    const rows = filteredMetas.map((m) => [
      m.codigo,
      `"${m.nombre}"`,
      `"${m.programa}"`,
      m.hojaRem,
      m.celda,
      m.comprometido.poblacion,
      m.comprometido.meta,
      m.comprometido.porcentaje,
      m.alcanzado.numero,
      m.alcanzado.porcentajePoblacion,
      m.alcanzado.porcentajeMeta,
      m.datosMensuales.ene ?? '',
      m.datosMensuales.feb ?? '',
      m.datosMensuales.mar ?? '',
      m.datosMensuales.abr ?? '',
      m.datosMensuales.may ?? '',
      m.datosMensuales.jun ?? '',
      m.estado,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reporte_metas_cesfam_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadExcel = () => {
    // Generar formato CSV compatible con delimitador punto y coma para Excel institucional
    const headers = [
      'Código',
      'Meta',
      'Programa',
      'Hoja REM',
      'Celda',
      'Población Comprometida',
      'Meta Comprometida',
      '% Comprometido',
      'N° Alcanzado',
      '% Población Alcanzado',
      '% Meta Alcanzado',
      'Ene',
      'Feb',
      'Mar',
      'Abr',
      'May',
      'Jun',
      'Estado Semáforo',
    ];
    const rows = filteredMetas.map((m) => [
      m.codigo,
      `"${m.nombre}"`,
      `"${m.programa}"`,
      m.hojaRem,
      m.celda,
      m.comprometido.poblacion,
      m.comprometido.meta,
      `${m.comprometido.porcentaje}%`,
      m.alcanzado.numero,
      `${m.alcanzado.porcentajePoblacion}%`,
      `${m.alcanzado.porcentajeMeta}%`,
      m.datosMensuales.ene ?? '',
      m.datosMensuales.feb ?? '',
      m.datosMensuales.mar ?? '',
      m.datosMensuales.abr ?? '',
      m.datosMensuales.may ?? '',
      m.datosMensuales.jun ?? '',
      m.estado,
    ]);
    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const blob = new Blob([csvContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reporte_oficial_cesfam_santa_rosa_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F4C81]">
            Reportes Institucionales y Comparativa
          </h1>
          <p className="text-sm text-slate-500">
            Doble cabecera oficial CESFAM, desglose mensual y análisis interanual 2025 vs 2026.
          </p>
        </div>
      </div>

      {/* Alerta si es rol Infantil */}
      {esRolInfantil && (
        <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-3.5 shadow-xs flex items-center gap-2.5 text-xs text-amber-900 font-medium">
          <Filter className="h-4 w-4 text-amber-700 shrink-0" />
          <span>
            Vista de reportes acotada por perfil RBAC: Solo se muestran metas de <strong>PROGRAMA INFANTIL</strong> y <strong>SDC (Transversal)</strong>.
          </span>
        </div>
      )}

      {/* Selector de Pestañas */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setActiveTab('tabla')}
          className={`flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-semibold transition-colors ${
            activeTab === 'tabla'
              ? 'border-[#0F4C81] text-[#0F4C81] bg-blue-50/40'
              : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700'
          }`}
        >
          <Table2 className="h-4 w-4" />
          Tabla Oficial de Metas ({filteredMetas.length})
        </button>
        <button
          onClick={() => setActiveTab('comparativa')}
          className={`flex items-center gap-2 border-b-2 px-5 py-3 text-sm font-semibold transition-colors ${
            activeTab === 'comparativa'
              ? 'border-[#0F4C81] text-[#0F4C81] bg-blue-50/40'
              : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700'
          }`}
        >
          <GitCompareArrows className="h-4 w-4" />
          Comparativa Histórica (2025 vs 2026)
        </button>
      </div>

      {/* PESTAÑA 1: TABLA OFICIAL */}
      {activeTab === 'tabla' && (
        <div className="space-y-4">
          {/* Barra de Filtros y Botones de Descarga */}
          <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Marco Normativo
                </label>
                <select
                  value={marco}
                  onChange={(e) => setMarco(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-800 focus:border-[#0F4C81] focus:ring-1 focus:ring-[#0F4C81]"
                >
                  {MARCOS_DROPDOWN.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Programa de Salud {esRolInfantil && '(Filtrado)'}
                </label>
                <select
                  value={programa}
                  onChange={(e) => setPrograma(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-800 focus:border-[#0F4C81] focus:ring-1 focus:ring-[#0F4C81]"
                >
                  <option value="Todos">{esRolInfantil ? 'Todos (Infantil y SDC)' : 'Todos los Programas'}</option>
                  {programasPermitidos.map((p) => (
                    <option key={p.id} value={p.nombre}>{p.nombre}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleDownloadCSV}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors"
              >
                <Download className="h-4 w-4 text-[#0F4C81]" />
                Descargar CSV
              </button>
              <button
                onClick={handleDownloadExcel}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F4C81] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#0D3F6B] transition-colors"
              >
                <Download className="h-4 w-4" />
                Descargar Excel (.csv delimitado)
              </button>
            </div>
          </div>

          {/* Tabla con Doble Cabecera Oficial del CESFAM */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[1300px] text-left text-xs border-collapse">
              <thead>
                {/* Cabecera Fila 1 */}
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider text-[11px]">
                  <th rowSpan={2} className="px-3 py-3">Código</th>
                  <th rowSpan={2} className="px-3 py-3 min-w-[200px]">Meta Sanitaria</th>
                  <th rowSpan={2} className="px-3 py-3">Programa</th>
                  <th rowSpan={2} className="px-3 py-3 text-center">Hoja REM</th>
                  <th rowSpan={2} className="px-3 py-3 text-center">Celda</th>
                  <th colSpan={3} className="border-l border-slate-200 px-3 py-2 text-center text-blue-700 bg-blue-50/50">
                    Total Comprometido
                  </th>
                  <th colSpan={3} className="border-l border-slate-200 px-3 py-2 text-center text-emerald-700 bg-emerald-50/50">
                    Total Alcanzado
                  </th>
                  {MESES_KEYS.map((k) => (
                    <th key={k} rowSpan={2} className="border-l border-slate-200 px-2 py-3 text-center">
                      {MESES_LABELS[k]}
                    </th>
                  ))}
                  <th rowSpan={2} className="border-l border-slate-200 px-3 py-3 text-center">Estado</th>
                </tr>

                {/* Cabecera Fila 2 (Subcolumnas agrupadas) */}
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-semibold text-[10px]">
                  <th className="border-l border-slate-200 px-2 py-1.5 text-right">Pob</th>
                  <th className="px-2 py-1.5 text-right">Meta</th>
                  <th className="px-2 py-1.5 text-right">%</th>
                  <th className="border-l border-slate-200 px-2 py-1.5 text-right">N°</th>
                  <th className="px-2 py-1.5 text-right">% Pob</th>
                  <th className="px-2 py-1.5 text-right">% Meta</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredMetas.map((m) => {
                  const color = getEstadoColor(m.estado);
                  return (
                    <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-3 py-2.5 font-bold text-[#0F4C81]">{m.codigo}</td>
                      <td className="px-3 py-2.5 font-medium text-slate-800">{m.nombre}</td>
                      <td className="px-3 py-2.5 text-slate-600 text-[11px]">{m.programa}</td>
                      <td className="px-3 py-2.5 text-center font-mono text-slate-600">{m.hojaRem}</td>
                      <td className="px-3 py-2.5 text-center font-mono font-bold text-[#0F4C81]">{m.celda}</td>

                      {/* Total Comprometido */}
                      <td className="border-l border-slate-200 px-2 py-2.5 text-right font-mono text-slate-600">
                        {formatNumber(m.comprometido.poblacion)}
                      </td>
                      <td className="px-2 py-2.5 text-right font-mono text-slate-600">
                        {formatNumber(m.comprometido.meta)}
                      </td>
                      <td className="px-2 py-2.5 text-right font-mono font-semibold text-slate-700">
                        {formatPct(m.comprometido.porcentaje)}
                      </td>

                      {/* Total Alcanzado */}
                      <td className="border-l border-slate-200 px-2 py-2.5 text-right font-mono font-bold text-slate-800">
                        {formatNumber(m.alcanzado.numero)}
                      </td>
                      <td className="px-2 py-2.5 text-right font-mono text-slate-600">
                        {formatPct(m.alcanzado.porcentajePoblacion)}
                      </td>
                      <td className="px-2 py-2.5 text-right font-mono font-bold text-[#0F4C81] bg-blue-50/20">
                        {formatPct(m.alcanzado.porcentajeMeta)}
                      </td>

                      {/* Meses Ene a Jun */}
                      {MESES_KEYS.map((k) => (
                        <td key={k} className="border-l border-slate-200 px-2 py-2.5 text-center font-mono text-slate-500">
                          {m.datosMensuales[k] !== undefined ? formatNumber(m.datosMensuales[k]!) : '-'}
                        </td>
                      ))}

                      {/* Semáforo */}
                      <td className="border-l border-slate-200 px-3 py-2.5 text-center">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${color.bg} ${color.text}`}>
                          {color.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PESTAÑA 2: COMPARATIVA 2025 vs 2026 */}
      {activeTab === 'comparativa' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-sm font-bold text-slate-800">
              Comparativa Histórica Interanual: Metas Sanitarias 2025 vs 2026
            </h2>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider text-[11px]">
                    <th className="py-2.5 px-3">Código</th>
                    <th className="py-2.5 px-3">Meta Sanitaria</th>
                    <th className="py-2.5 px-3 text-right">2025 (% Meta)</th>
                    <th className="py-2.5 px-3 text-center">2025 Estado</th>
                    <th className="py-2.5 px-3 text-right">2026 (% Meta)</th>
                    <th className="py-2.5 px-3 text-center">2026 Estado</th>
                    <th className="py-2.5 px-3 text-center">Variación</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {comparativaData.map((d) => {
                    const c25 = d.estado2025 ? getEstadoColor(d.estado2025) : null;
                    const c26 = getEstadoColor(d.estado2026);
                    const subio = d.variacion !== null && d.variacion > 0;
                    const bajo = d.variacion !== null && d.variacion < 0;

                    return (
                      <tr key={d.codigo} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-3 font-bold text-[#0F4C81]">{d.codigo}</td>
                        <td className="py-3 px-3 font-medium text-slate-800">{d.nombre}</td>
                        <td className="py-3 px-3 text-right font-mono font-semibold text-slate-600">
                          {d.pct2025 !== null ? formatPct(d.pct2025) : '-'}
                        </td>
                        <td className="py-3 px-3 text-center">
                          {c25 ? (
                            <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${c25.bg} ${c25.text}`}>
                              {c25.label}
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                          {formatPct(d.pct2026)}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${c26.bg} ${c26.text}`}>
                            {c26.label}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          {d.variacion !== null ? (
                            <span
                              className={`inline-flex items-center gap-1 font-mono font-bold text-xs ${
                                subio
                                  ? 'text-emerald-700'
                                  : bajo
                                  ? 'text-red-600'
                                  : 'text-slate-500'
                              }`}
                            >
                              {subio && <ArrowUp className="h-3.5 w-3.5" />}
                              {bajo && <ArrowDown className="h-3.5 w-3.5" />}
                              {d.variacion > 0 ? `+${d.variacion.toFixed(1)}%` : `${d.variacion.toFixed(1)}%`}
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Gráfico Comparativo Agrupado Recharts */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-sm font-bold text-slate-800">
              Gráfico Comparativo de Cumplimiento (2025 vs 2026)
            </h2>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparativaChartData} margin={{ top: 20, right: 30, left: 0, bottom: 50 }}>
                  <XAxis
                    dataKey="codigo"
                    tick={{ fontSize: 10, fill: '#64748B' }}
                    angle={-25}
                    textAnchor="end"
                    interval={0}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    domain={[0, 140]}
                    tickFormatter={(v: number) => `${v}%`}
                  />
                  <Tooltip
                    formatter={(value: any, name: any) => [
                      formatPct(Number(value) || 0),
                      `Año ${name}`,
                    ]}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar dataKey="2025" fill="#94A3B8" radius={[4, 4, 0, 0]} name="Año 2025" />
                  <Bar dataKey="2026" fill="#0F4C81" radius={[4, 4, 0, 0]} name="Año 2026" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

