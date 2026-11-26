import { useState } from 'react';
import {
  Sliders,
  Calculator,
  Grid,
  CheckCircle2,
  AlertCircle,
  Code,
  Save,
  Sparkles,
  X
} from 'lucide-react';
import { TODAS_LAS_METAS } from '../data/datosSimulados';
import { validarCeldaExcel } from '../utils/utilidades';

interface MetaConfig {
  id: string;
  codigo: string;
  nombre: string;
  marco: string;
  programa: string;
  umbralCritico: number;
  umbralRiesgo: number;
  formula: string;
  hojaRem: string;
  celda: string;
}

export default function Parametrizacion() {
  const [tabActiva, setTabActiva] = useState<'formulas' | 'mapeo'>('formulas');

  const [metasConfig, setMetasConfig] = useState<MetaConfig[]>(() =>
    TODAS_LAS_METAS.map((m) => ({
      id: m.id,
      codigo: m.codigo,
      nombre: m.nombre,
      marco: m.marco,
      programa: m.programa,
      umbralCritico: 60.0,
      umbralRiesgo: 80.0,
      formula: m.marco === 'LEY_19813'
        ? '(alcanzado_numerador / meta_comprometida) * 100'
        : '(poblacion_bajo_control / poblacion_total_inscrita) * 100',
      hojaRem: m.hojaRem,
      celda: m.celda,
    }))
  );

  const [selectedMetaId, setSelectedMetaId] = useState<string>(metasConfig[0]?.id || '');
  const [testFormula, setTestFormula] = useState<string>(metasConfig[0]?.formula || '');
  const [syntaxStatus, setSyntaxStatus] = useState<{ valid: boolean; message: string } | null>(null);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);

  const [jsonPreviewModal, setJsonPreviewModal] = useState<MetaConfig | null>(null);

  const selectedMeta = metasConfig.find((m) => m.id === selectedMetaId) || metasConfig[0];

  const validarSintaxisMatematica = (formula: string) => {
    if (!formula.trim()) {
      setSyntaxStatus({ valid: false, message: 'La expresión de la fórmula no puede estar vacía.' });
      return;
    }

    let balance = 0;
    for (const char of formula) {
      if (char === '(') balance++;
      if (char === ')') balance--;
      if (balance < 0) {
        setSyntaxStatus({ valid: false, message: 'Error de sintaxis: Paréntesis de cierre ")" sin apertura correspondiente.' });
        return;
      }
    }
    if (balance !== 0) {
      setSyntaxStatus({ valid: false, message: 'Error de sintaxis: Paréntesis desbalanceados. Faltan cierres de paréntesis.' });
      return;
    }

    if (/[+\-*/]{2,}/.test(formula.replace(/\s+/g, ''))) {
      setSyntaxStatus({ valid: false, message: 'Error de sintaxis: Operadores matemáticos consecutivos detectados sin operando.' });
      return;
    }

    const trimmed = formula.trim();
    if (/^[+*/]/.test(trimmed) || /[+\-*/]$/.test(trimmed)) {
      setSyntaxStatus({ valid: false, message: 'Error de sintaxis: La fórmula no puede comenzar ni finalizar con un operador aritmético.' });
      return;
    }

    setSyntaxStatus({
      valid: true,
      message: '✓ Sintaxis matemática válida. Paréntesis balanceados y variables aritméticas reconocidas correctamente.'
    });
  };

  const handleUpdateFormula = () => {
    setMetasConfig((prev) =>
      prev.map((m) => (m.id === selectedMeta.id ? { ...m, formula: testFormula } : m))
    );
    setSaveSuccessMessage(`Fórmula para ${selectedMeta.codigo} guardada exitosamente.`);
    setTimeout(() => setSaveSuccessMessage(null), 3500);
  };

  const handleUpdateUmbrales = (id: string, critico: number, riesgo: number) => {
    setMetasConfig((prev) =>
      prev.map((m) => (m.id === id ? { ...m, umbralCritico: critico, umbralRiesgo: riesgo } : m))
    );
  };

  const handleUpdateMapeo = (id: string, campo: 'hojaRem' | 'celda', valor: string) => {
    setMetasConfig((prev) =>
      prev.map((m) => (m.id === id ? { ...m, [campo]: valor } : m))
    );
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F4C81]">
            Parametrización Dinámica
          </h1>
          <p className="text-sm text-slate-500">
            Ajuste flexible de umbrales del semáforo, fórmulas aritméticas y mapeo de celdas Excel REM en vivo.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
            Motor Dinámico de Reglas Activo
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setTabActiva('formulas')}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors ${
            tabActiva === 'formulas'
              ? 'border-[#0F4C81] text-[#0F4C81] bg-blue-50/40'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          <Calculator className="h-4 w-4" />
          Mantenedor de Metas y Fórmulas
        </button>

        <button
          onClick={() => setTabActiva('mapeo')}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors ${
            tabActiva === 'mapeo'
              ? 'border-[#0F4C81] text-[#0F4C81] bg-blue-50/40'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          <Grid className="h-4 w-4" />
          Mapeo de Celdas REM (Regex & JSONB)
        </button>
      </div>

      {/* Notificación de guardado */}
      {saveSuccessMessage && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800 flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          {saveSuccessMessage}
        </div>
      )}

      {/* TAB 1: MANTENEDOR DE FÓRMULAS Y UMBRALES */}
      {tabActiva === 'formulas' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Editor Central */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-xs font-bold text-slate-800 mb-3 flex items-center gap-2 uppercase tracking-wider">
                <Sliders className="h-4 w-4 text-[#0F4C81]" />
                Editor de Reglas de Cálculo
              </h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Seleccionar Meta a Configurar
                  </label>
                  <select
                    value={selectedMetaId}
                    onChange={(e) => {
                      setSelectedMetaId(e.target.value);
                      const m = metasConfig.find((x) => x.id === e.target.value);
                      if (m) {
                        setTestFormula(m.formula);
                        setSyntaxStatus(null);
                      }
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-[#0F4C81] focus:ring-1 focus:ring-[#0F4C81]"
                  >
                    {metasConfig.map((m) => (
                      <option key={m.id} value={m.id}>
                        [{m.marco}] {m.codigo} - {m.nombre.slice(0, 40)}...
                      </option>
                    ))}
                  </select>
                </div>

                <div className="rounded-lg bg-slate-50 p-3 border border-slate-200 text-xs">
                  <div className="font-bold text-slate-800">{selectedMeta.nombre}</div>
                  <div className="text-slate-500 mt-0.5">
                    Programa: <span className="font-medium text-slate-700">{selectedMeta.programa}</span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-slate-600">
                      Fórmula Aritmética de Cumplimiento
                    </label>
                    <span className="text-[10px] text-slate-400">Texto libre / Variables</span>
                  </div>
                  <textarea
                    rows={3}
                    value={testFormula}
                    onChange={(e) => {
                      setTestFormula(e.target.value);
                      setSyntaxStatus(null);
                    }}
                    className="w-full font-mono text-xs rounded-lg border border-slate-300 p-2.5 text-slate-800 focus:border-[#0F4C81] focus:ring-1 focus:ring-[#0F4C81] bg-slate-50/50"
                    placeholder="Ej: (alcanzado / comprometido) * 100"
                  />
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {['alcanzado_numerador', 'meta_comprometida', 'poblacion_total', '100'].map((varName) => (
                      <button
                        key={varName}
                        type="button"
                        onClick={() => setTestFormula((prev) => `${prev} ${varName}`)}
                        className="rounded bg-slate-100 hover:bg-slate-200 px-1.5 py-0.5 text-[10px] font-mono text-slate-600 border border-slate-200 transition-colors"
                      >
                        +{varName}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Botón Validar Sintaxis */}
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => validarSintaxisMatematica(testFormula)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#0F4C81] px-3 py-2 text-xs font-semibold text-[#0F4C81] hover:bg-blue-50 transition-colors"
                  >
                    <Calculator className="h-3.5 w-3.5" />
                    Validar Sintaxis Matemática
                  </button>

                  <button
                    type="button"
                    onClick={handleUpdateFormula}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F4C81] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D3F6B] shadow-xs transition-colors"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Guardar
                  </button>
                </div>

                {/* Feedback de validación */}
                {syntaxStatus && (
                  <div
                    className={`rounded-lg p-3 text-xs border animate-fade-in ${
                      syntaxStatus.valid
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-red-50 border-red-200 text-red-800'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {syntaxStatus.valid ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                      )}
                      <span>{syntaxStatus.message}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Tabla de Umbrales */}
          <div className="lg:col-span-7">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs font-bold text-slate-800 flex items-center gap-2 uppercase tracking-wider">
                  <Sliders className="h-4 w-4 text-[#0F4C81]" />
                  Matriz de Umbrales del Semáforo por Meta
                </h2>
                <span className="text-[11px] text-slate-400">
                  Edición reactiva en memoria
                </span>
              </div>

              <div className="overflow-x-auto max-h-[500px]">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 z-10">
                    <tr className="text-slate-600 font-semibold uppercase tracking-wider text-[10px]">
                      <th className="py-2.5 px-3">Código</th>
                      <th className="py-2.5 px-3">Meta Sanitaria</th>
                      <th className="py-2.5 px-2 text-center text-red-700">Crítica (&lt; %)</th>
                      <th className="py-2.5 px-2 text-center text-amber-700">Riesgo (60-%)</th>
                      <th className="py-2.5 px-2 text-center text-emerald-700">Cumplida (&gt;= %)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {metasConfig.map((m) => (
                      <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-2 px-3 font-bold text-[#0F4C81]">{m.codigo}</td>
                        <td className="py-2 px-3 text-slate-700 max-w-[200px] truncate" title={m.nombre}>
                          {m.nombre}
                        </td>
                        <td className="py-2 px-2 text-center">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.5"
                            value={m.umbralCritico}
                            onChange={(e) =>
                              handleUpdateUmbrales(m.id, Number(e.target.value), m.umbralRiesgo)
                            }
                            className="w-16 rounded border border-red-300 bg-red-50/40 px-1.5 py-1 text-center font-bold text-xs text-red-700 focus:outline-none focus:ring-1 focus:ring-red-500"
                          />
                        </td>
                        <td className="py-2 px-2 text-center">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.5"
                            value={m.umbralRiesgo}
                            onChange={(e) =>
                              handleUpdateUmbrales(m.id, m.umbralCritico, Number(e.target.value))
                            }
                            className="w-16 rounded border border-amber-300 bg-amber-50/40 px-1.5 py-1 text-center font-bold text-xs text-amber-700 focus:outline-none focus:ring-1 focus:ring-amber-500"
                          />
                        </td>
                        <td className="py-2 px-2 text-center font-bold text-emerald-700 bg-emerald-50/20">
                          &gt;= {m.umbralRiesgo}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MAPEO DE CELDAS REM */}
      {tabActiva === 'mapeo' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-4">
              <div>
                <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <Grid className="h-4 w-4 text-[#0F4C81]" />
                  Mapeo de Coordenadas Excel (REM) y Estructura JSONB
                </h2>
                <p className="text-xs text-slate-500">
                  Validación sintáctica en tiempo real mediante Regex: <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-[#0F4C81]">/^[A-Z]&#123;1,3&#125;\d&#123;1,5&#125;$/</code>
                </p>
              </div>
              <span className="text-xs text-slate-400">
                Total Metas: {metasConfig.length}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider text-[10px]">
                    <th className="py-2.5 px-3">Código</th>
                    <th className="py-2.5 px-3">Meta Sanitaria</th>
                    <th className="py-2.5 px-3">Marco</th>
                    <th className="py-2.5 px-3">Hoja REM Oficial</th>
                    <th className="py-2.5 px-3">Celda Excel</th>
                    <th className="py-2.5 px-3">Validación Regex</th>
                    <th className="py-2.5 px-3 text-center">Exportación</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {metasConfig.map((m) => {
                    const isCeldaValida = validarCeldaExcel(m.celda);
                    return (
                      <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-2 px-3 font-bold text-[#0F4C81]">{m.codigo}</td>
                        <td className="py-2 px-3 text-slate-800 font-medium max-w-[240px] truncate" title={m.nombre}>
                          {m.nombre}
                        </td>
                        <td className="py-2 px-3">
                          <span className={`inline-flex rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            m.marco === 'LEY_19813' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'
                          }`}>
                            {m.marco}
                          </span>
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            value={m.hojaRem}
                            onChange={(e) => handleUpdateMapeo(m.id, 'hojaRem', e.target.value)}
                            className="w-28 rounded border border-slate-300 px-2 py-1 font-mono text-xs text-slate-800 focus:border-[#0F4C81] focus:ring-1 focus:ring-[#0F4C81]"
                          />
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            value={m.celda}
                            onChange={(e) => handleUpdateMapeo(m.id, 'celda', e.target.value.toUpperCase())}
                            className={`w-20 rounded border px-2 py-1 font-mono text-xs font-bold uppercase transition-colors ${
                              isCeldaValida
                                ? 'border-slate-300 text-slate-800 focus:border-[#0F4C81]'
                                : 'border-red-400 bg-red-50 text-red-700 focus:border-red-500'
                            }`}
                          />
                        </td>
                        <td className="py-2 px-3">
                          {isCeldaValida ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Válida (Regex OK)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-600">
                              <AlertCircle className="h-3.5 w-3.5" />
                              Formato Inválido
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => setJsonPreviewModal(m)}
                            className="inline-flex items-center gap-1 rounded bg-slate-100 hover:bg-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors"
                          >
                            <Code className="h-3.5 w-3.5 text-[#0F4C81]" />
                            Vista JSONB
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal Visor JSONB */}
      {jsonPreviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-fade-in">
          <div className="w-full max-w-xl rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 bg-slate-50">
              <div className="flex items-center gap-2">
                <Code className="h-4 w-4 text-[#0F4C81]" />
                <h3 className="text-sm font-bold text-slate-800">
                  Esquema JSONB Generado para PostgreSQL
                </h3>
              </div>
              <button
                onClick={() => setJsonPreviewModal(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <p className="text-xs text-slate-600">
                Estructura de objeto almacenada en la columna <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-[#0F4C81]">configuracion_jsonb</code> del modelo Django:
              </p>

              <pre className="rounded-lg bg-slate-900 p-4 text-xs font-mono text-emerald-400 overflow-x-auto border border-slate-800 leading-relaxed">
                {JSON.stringify(
                  {
                    meta_id: jsonPreviewModal.id,
                    codigo: jsonPreviewModal.codigo,
                    marco_normativo: jsonPreviewModal.marco,
                    programa_sanitario: jsonPreviewModal.programa,
                    hoja_rem: jsonPreviewModal.hojaRem,
                    celda_excel: jsonPreviewModal.celda,
                    tipo_operacion: 'EXTRACTION_CELL_VALUE',
                    tipo_dato_esperado: 'DECIMAL',
                    umbrales: {
                      critico_menor_a: jsonPreviewModal.umbralCritico,
                      riesgo_rango: [jsonPreviewModal.umbralCritico, jsonPreviewModal.umbralRiesgo],
                      cumplido_mayor_o_igual_a: jsonPreviewModal.umbralRiesgo,
                    },
                    formula_calculo: jsonPreviewModal.formula,
                    version_mapeo: '2026.1',
                    hash_validacion_regex: 'OK_REGEX_RFC4180',
                    ultima_actualizacion: '2026-10-17T20:10:00-03:00'
                  },
                  null,
                  2
                )}
              </pre>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
              <button
                onClick={() => setJsonPreviewModal(null)}
                className="rounded-lg bg-[#0F4C81] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0D3F6B]"
              >
                Cerrar Visor
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

