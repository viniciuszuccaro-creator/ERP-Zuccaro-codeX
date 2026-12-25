import React, { useState, useEffect } from 'react';
import { Shield, Save, RefreshCw } from 'lucide-react';

function parseMinutoPositivo(raw, fallback) {
  const txt = String(raw ?? '').trim();
  if (!/^\d+$/.test(txt)) return fallback;
  const n = Number(txt);
  return Number.isSafeInteger(n) && n >= 1 ? n : fallback;
}

const INPUT_CLS = 'w-full mt-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100';

/**
 * Configuração de SLA do canal.
 * Fail-closed: sem `podeEditar=true`, inputs e salvamento ficam desabilitados.
 */
export default function CanalTabSLA({ config, onSave, isSaving = false, podeEditar = false }) {
  const [slaConfig, setSlaConfig] = useState({
    tempo_primeira_resposta_minutos: 5,
    tempo_resolucao_minutos: 60,
    tempo_espera_fila_maximo_minutos: 10,
    alertar_gestores: true,
    escalar_automaticamente: true,
  });

  useEffect(() => {
    if (config?.sla_config && typeof config.sla_config === 'object') {
      setSlaConfig((prev) => ({ ...prev, ...config.sla_config }));
    }
  }, [config]);

  const handleSave = () => {
    if (!podeEditar || isSaving) return;
    onSave?.({ sla_config: slaConfig });
  };

  return (
    <section className="rounded-lg border bg-white p-4 space-y-4">
      <h3 className="flex items-center gap-2 text-lg font-semibold">
        <Shield className="w-5 h-5 text-red-600" />
        Configuração de SLA
      </h3>

      <div className="grid md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700" htmlFor="sla-resp">Primeira Resposta (min)</label>
          <input
            id="sla-resp"
            type="number"
            min="1"
            step="1"
            disabled={!podeEditar}
            value={slaConfig.tempo_primeira_resposta_minutos}
            onChange={(e) =>
              setSlaConfig({
                ...slaConfig,
                tempo_primeira_resposta_minutos: parseMinutoPositivo(e.target.value, 5),
              })
            }
            className={INPUT_CLS}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700" htmlFor="sla-res">Resolução (min)</label>
          <input
            id="sla-res"
            type="number"
            min="1"
            step="1"
            disabled={!podeEditar}
            value={slaConfig.tempo_resolucao_minutos}
            onChange={(e) =>
              setSlaConfig({
                ...slaConfig,
                tempo_resolucao_minutos: parseMinutoPositivo(e.target.value, 60),
              })
            }
            className={INPUT_CLS}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700" htmlFor="sla-fila">Espera Fila (min)</label>
          <input
            id="sla-fila"
            type="number"
            min="1"
            step="1"
            disabled={!podeEditar}
            value={slaConfig.tempo_espera_fila_maximo_minutos}
            onChange={(e) =>
              setSlaConfig({
                ...slaConfig,
                tempo_espera_fila_maximo_minutos: parseMinutoPositivo(e.target.value, 10),
              })
            }
            className={INPUT_CLS}
          />
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <label className="flex items-center justify-between p-3 bg-slate-50 rounded-lg cursor-pointer">
          <span className="text-sm">Alertar gestores ao exceder SLA</span>
          <input
            type="checkbox"
            disabled={!podeEditar}
            checked={Boolean(slaConfig.alertar_gestores)}
            onChange={(e) => setSlaConfig({ ...slaConfig, alertar_gestores: e.target.checked })}
            className="h-4 w-4"
          />
        </label>
        <label className="flex items-center justify-between p-3 bg-slate-50 rounded-lg cursor-pointer">
          <span className="text-sm">Escalar automaticamente</span>
          <input
            type="checkbox"
            disabled={!podeEditar}
            checked={Boolean(slaConfig.escalar_automaticamente)}
            onChange={(e) => setSlaConfig({ ...slaConfig, escalar_automaticamente: e.target.checked })}
            className="h-4 w-4"
          />
        </label>
      </div>

      <div className="flex justify-end pt-4">
        <button
          type="button"
          data-testid="btn-salvar-canal-sla"
          disabled={!podeEditar || isSaving}
          onClick={handleSave}
          className="inline-flex items-center rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSaving ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
          Salvar SLA
        </button>
      </div>
    </section>
  );
}
