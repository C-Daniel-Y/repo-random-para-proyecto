import { useState, useMemo, useEffect } from 'react';
import { Target, CheckCircle, AlertTriangle, XCircle, ShieldCheck, Filter } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  Cell,
  LineChart,
  Line,
  Legend,
  PieChart,
  Pie,
} from 'recharts';
import { TODAS_LAS_METAS, PROGRAMAS } from '../data/datosSimulados';
import { getEstadoColor, formatPct } from '../utils/utilidades';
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

const MESES_DROPDOWN = ['Todos', 'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio'] as const;

const MES_KEY_MAP: Record<string, keyof DatosMensuales> = {
  Enero: 'ene',
  Febrero: 'feb',
  Marzo: 'mar',
  Abril: 'abr',
  Mayo: 'may',
  Junio: 'jun',
};

const MARCOS_DROPDOWN = ['Todos', 'Ley 19.813', 'IAAPS'] as const;

const MARCO_VALUE_MAP: Record<string, string> = {
  'Ley 19.813': 'LEY_19813',
  IAAPS: 'IAAPS',
};

const ESTADO_COLORS: Record<string, string> = {
  CUMPLIDA: '#10B981',
  'EN RIESGO': '#F59E0B',
  CRÍTICA: '#EF4444',
};

const LINE_COLORS = [
  '#3B82F6',
  '#EC4899',
  '#8B5CF6',
  '#F97316',
  '#06B6D4',
  '#14B8A6',
  '#EAB308',
  '#6366F1',
  '#EF4444',
  '#10B981',
];

export default function PanelControl() {
  const { usuario } = useAutenticacion();
  const esRolInfantil = usuario?.rol === 'Jefe de Programa - Infantil';

  const [marco, setMarco] = useState('Todos');
  const [programa, setPrograma] = useState('Todos');
  const [mes, setMes] = useState('Todos');

  // Si el usuario es Jefe de Programa - Infantil, forzar reset de filtro de programa si es necesario
  useEffect(() => {
    if (esRolInfantil && programa !== 'Todos' && programa !== 'PROGRAMA INFANTIL' && !programa.includes('SDC')) {
      setPrograma('Todos');
    }
  }, [esRolInfantil, programa]);

  // Lista de programas permitidos según el rol RBAC
  const programasPermitidos = useMemo(() => {
    if (esRolInfantil) {
      return PROGRAMAS.filter(
        (p) => p.nombre === 'PROGRAMA INFANTIL' || p.nombre.includes('SDC')
      );
    }
    return PROGRAMAS;
  }, [esRolInfantil]);

  // Filtrado de metas con RBAC restrictivo para Infantil
  const filteredMetas = useMemo(() => {
    let metas: MetaSanitaria[] = [...TODAS_LAS_METAS];

    // Restricción dura RBAC: Si es Jefe Infantil, solo puede ver Infantil y SDC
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

    if (mes !== 'Todos') {
      const mesKey = MES_KEY_MAP[mes];
      if (mesKey) {
        metas = metas.filter((m) => m.datosMensuales[mesKey] !== undefined);
      }
    }

    return metas;
  }, [esRolInfantil, marco, programa, mes]);

  // KPIs
  const kpis = useMemo(() => {
    const total = filteredMetas.length;
    const cumplidas = filteredMetas.filter((m) => m.estado === 'CUMPLIDA').length;
    const enRiesgo = filteredMetas.filter((m) => m.estado === 'EN RIESGO').length;
    const criticas = filteredMetas.filter((m) => m.estado === 'CRÍTICA').length;
    return { total, cumplidas, enRiesgo, criticas };
  }, [filteredMetas]);

  // Datos para gráfico de barras
  const barData = useMemo(() => {
    return filteredMetas.map((m) => ({
      codigo: m.codigo,
      porcentajeMeta: m.alcanzado.porcentajeMeta,
      estado: m.estado,
    }));
  }, [filteredMetas]);

  // Datos para gráfico de líneas mensual
  const lineData = useMemo(() => {
    return MESES_KEYS.map((mesKey) => {
      const point: Record<string, string | number> = {
        mes: MESES_LABELS[mesKey],
      };
      filteredMetas.forEach((m) => {
        const val = m.datosMensuales[mesKey];
        if (val !== undefined) {
          point[m.codigo] = val;
        }
      });
      return point;
    });
  }, [filteredMetas]);

  // Metas que tienen evolución mensual
  const metasConEvolucion = useMemo(() => {
    return filteredMetas.filter((m) =>
      MESES_KEYS.some((k) => m.datosMensuales[k] !== undefined)
    );
  }, [filteredMetas]);

  // Datos para gráfico Donut
  const donutData = useMemo(() => {
    const counts: Record<string, number> = {
      CUMPLIDA: 0,
      'EN RIESGO': 0,
      CRÍTICA: 0,
    };
    filteredMetas.forEach((m) => {
      counts[m.estado] = (counts[m.estado] || 0) + 1;
    });
    const total = filteredMetas.length || 1;
    return [
      {
        name: 'Cumplida (>=80%)',
        value: counts.CUMPLIDA,
        color: ESTADO_COLORS.CUMPLIDA,
        pct: ((counts.CUMPLIDA / total) * 100).toFixed(1),
      },
      {
        name: 'En Riesgo (60-79.9%)',
        value: counts['EN RIESGO'],
        color: ESTADO_COLORS['EN RIESGO'],
        pct: ((counts['EN RIESGO'] / total) * 100).toFixed(1),
      },
      {
        name: 'Crítica (<60%)',
        value: counts.CRÍTICA,
        color: ESTADO_COLORS.CRÍTICA,
        pct: ((counts.CRÍTICA / total) * 100).toFixed(1),
      },
    ];
  }, [filteredMetas]);

  return (
    <div className="space-y-6">
      {/* Encabezado de Página */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F4C81]">
            Panel de Control Ejecutivo
          </h1>
          <p className="text-sm text-slate-500">
            Monitoreo en tiempo real de Metas Sanitarias Ley N° 19.813 e Indicadores IAAPS 2026.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#0F4C81] border border-blue-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            Sesión: {usuario?.rol}
          </span>
        </div>
      </div>

      {/* Banner Informativo si aplica perfil restrictivo de Jefe Infantil */}
      {esRolInfantil && (
        <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-4 shadow-xs animate-fade-in">
          <div className="flex items-start gap-3">
            <Filter className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-xs font-bold text-amber-900">
                Filtro RBAC Automático Activado (Perfil: Jefe de Programa - Infantil)
              </h3>
              <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
                Según la matriz de seguridad del CESFAM, este perfil tiene acceso restringido exclusivamente a las metas y registros de{' '}
                <strong className="underline">PROGRAMA INFANTIL</strong> y <strong className="underline">SDC (Transversal)</strong>. Los demás 6 programas clínicos están ocultos.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Barra de Filtros en Tiempo Real */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3">
        {/* Filtro Marco Normativo */}
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">
            Marco Normativo
          </label>
          <select
            value={marco}
            onChange={(e) => setMarco(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#0F4C81] focus:ring-1 focus:ring-[#0F4C81]"
          >
            {MARCOS_DROPDOWN.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        {/* Filtro Programa de Salud (Restringido para rol Infantil) */}
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">
            Programa de Salud {esRolInfantil && '(Bloqueado a Infantil/SDC)'}
          </label>
          <select
            value={programa}
            onChange={(e) => setPrograma(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#0F4C81] focus:ring-1 focus:ring-[#0F4C81]"
          >
            <option value="Todos">
              {esRolInfantil ? 'Todos (Infantil y SDC)' : 'Todos los Programas (8)'}
            </option>
            {programasPermitidos.map((p) => (
              <option key={p.id} value={p.nombre}>
                {p.nombre}
              </option>
            ))}
          </select>
        </div>

        {/* Filtro Mes */}
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">
            Mes de Corte
          </label>
          <select
            value={mes}
            onChange={(e) => setMes(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#0F4C81] focus:ring-1 focus:ring-[#0F4C81]"
          >
            {MESES_DROPDOWN.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4 Tarjetas KPI Superiores */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Metas */}
        <div className="rounded-xl border border-slate-200 border-l-4 border-l-[#0F4C81] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Metas
            </span>
            <Target className="h-5 w-5 text-[#0F4C81]" />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-800">{kpis.total}</p>
          <p className="mt-1 text-[11px] text-slate-500">
            {esRolInfantil ? 'Metas filtradas para Infantil / SDC' : 'Metas activas en evaluación'}
          </p>
        </div>

        {/* Cumplidas */}
        <div className="rounded-xl border border-slate-200 border-l-4 border-l-[#10B981] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
              Cumplidas (&gt;= 80%)
            </span>
            <CheckCircle className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-emerald-700">{kpis.cumplidas}</p>
          <p className="mt-1 text-[11px] text-slate-500">
            {kpis.total > 0 ? `${((kpis.cumplidas / kpis.total) * 100).toFixed(1)}% del total` : '0%'}
          </p>
        </div>

        {/* En Riesgo */}
        <div className="rounded-xl border border-slate-200 border-l-4 border-l-[#F59E0B] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">
              En Riesgo (60-79.9%)
            </span>
            <AlertTriangle className="h-5 w-5 text-amber-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-amber-700">{kpis.enRiesgo}</p>
          <p className="mt-1 text-[11px] text-slate-500">
            {kpis.total > 0 ? `${((kpis.enRiesgo / kpis.total) * 100).toFixed(1)}% del total` : '0%'}
          </p>
        </div>

        {/* Críticas */}
        <div className="rounded-xl border border-slate-200 border-l-4 border-l-[#EF4444] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-red-700 uppercase tracking-wider">
              Críticas (&lt; 60%)
            </span>
            <XCircle className="h-5 w-5 text-red-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-red-700">{kpis.criticas}</p>
          <p className="mt-1 text-[11px] text-slate-500">
            {kpis.total > 0 ? `${((kpis.criticas / kpis.total) * 100).toFixed(1)}% del total` : '0%'}
          </p>
        </div>
      </div>

      {/* 3 Gráficos Recharts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Gráfico 1: Barras Semaforizadas */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-800">
              Cumplimiento por Meta Sanitaria (% Meta Alcanzado)
            </h2>
            <div className="flex items-center gap-3 text-[10px] text-slate-500">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-500"></span> &gt;=80%
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-amber-500"></span> 60-79.9%
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-red-500"></span> &lt;60%
              </span>
            </div>
          </div>

          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 20, right: 20, left: 0, bottom: 60 }}>
                <XAxis
                  dataKey="codigo"
                  tick={{ fontSize: 10, fill: '#64748B' }}
                  angle={-35}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  domain={[0, 140]}
                  tickFormatter={(v: number) => `${v}%`}
                />
                <Tooltip
                  formatter={(value: any) => [formatPct(Number(value) || 0), '% Meta Alcanzado']}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <ReferenceLine
                  y={80}
                  stroke="#10B981"
                  strokeDasharray="4 4"
                  label={{ value: 'Meta 80%', position: 'right', fontSize: 10, fill: '#10B981' }}
                />
                <ReferenceLine
                  y={60}
                  stroke="#EF4444"
                  strokeDasharray="4 4"
                  label={{ value: 'Crítico 60%', position: 'right', fontSize: 10, fill: '#EF4444' }}
                />
                <Bar dataKey="porcentajeMeta" radius={[4, 4, 0, 0]}>
                  {barData.map((entry, index) => (
                    <Cell
                      key={`bar-${index}`}
                      fill={ESTADO_COLORS[entry.estado] || '#64748B'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Gráfico 2: Evolución Mensual Ene-Jun */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-sm font-bold text-slate-800">
            Evolución Mensual Acumulada (Enero - Junio 2026)
          </h2>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineData} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                <XAxis dataKey="mes" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                {metasConEvolucion.map((m, index) => (
                  <Line
                    key={m.codigo}
                    type="monotone"
                    dataKey={m.codigo}
                    name={m.codigo}
                    stroke={LINE_COLORS[index % LINE_COLORS.length]}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    activeDot={{ r: 5 }}
                    connectNulls
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Gráfico 3: Distribución Semáforo (Donut) */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-2 text-sm font-bold text-slate-800">
            Distribución General por Semáforo Institucional
          </h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={105}
                  paddingAngle={3}
                  label={({ name, value, percent }: any) =>
                    `${name}: ${value} (${((percent || 0) * 100).toFixed(1)}%)`
                  }
                  labelLine
                >
                  {donutData.map((entry, index) => (
                    <Cell key={`pie-cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: any, name: any) => [value, name]}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Resumen Detallado de Metas */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-sm font-bold text-slate-800">
            Detalle de Metas Filtradas ({filteredMetas.length})
          </h2>
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {filteredMetas.map((m) => {
              const color = getEstadoColor(m.estado);
              return (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 text-xs hover:bg-slate-100 transition-colors"
                >
                  <div className="min-w-0 flex-1 pr-3">
                    <div className="flex items-center gap-1.5 font-bold text-slate-800">
                      <span className="text-[#0F4C81]">{m.codigo}</span>
                      <span className="text-slate-400">•</span>
                      <span className="truncate">{m.nombre}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {m.programa} | Celda REM: <span className="font-mono font-semibold">{m.hojaRem} {m.celda}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-bold text-slate-700">
                      {formatPct(m.alcanzado.porcentajeMeta)}
                    </span>
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${color.bg} ${color.text}`}
                    >
                      {color.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

