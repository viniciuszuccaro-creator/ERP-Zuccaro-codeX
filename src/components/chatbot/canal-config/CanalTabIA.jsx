import React, { useState, useEffect } from 'react';
import { Brain, Save, RefreshCw } from 'lucide-react';

function clampTemperatura(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 0.7;
  return Math.min(1, Math.max(0, Math.round(n * 10) / 10));
}

function parseMaxTokens(raw) {
  const txt = String(raw ?? '').trim();
  if (!/^\d+$/.test(txt)) return 500;
  const n = Number(txt);
  return Number.isSafeInteger(n) && n >= 50 ? n : 500;
}

const INPUT_CLS = 'w-full mt-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100';

/**
 * Configuração de IA do canal.
 * Fail-closed: sem `podeEditar=true`, inputs e salvamento ficam desabilitados.
 */
export default function CanalTabIA({ config, onSave, isSaving = false, podeEditar = false }) {
  const [iaConfig, setIaConfig] = useState({
    modelo: 'gpt-4',
    temperatura: 0.7,
    max_tokens: 500,
    contexto_sistema: '',
    usar_historico_cliente: true,
    usar_base_conhecimento: true,
    detectar_idioma: true,
  });

  useEffect(() => {
    if (config?.ia_config && typeof config.ia_config === 'object') {
      setIaConfig((prev) => ({
        ...prev,
        ...config.ia_config,
        temperatura: clampTemperatura(config.ia_config.temperatura ?? prev.temperatura),
        max_tokens: parseMaxTokens(config.ia_config.max_tokens ?? prev.max_tokens),
      }));
    }
  }, [config]);

  const handleSave = () => {
    if (!podeEditar || isSaving) return;
    onSave?.({ ia_config: iaConfig });
  };

  return (
    <section className="rounded-lg border bg-white p-4 space-y-4">
      <h3 className="flex items-center gap-2 text-lg font-semibold">
        <Brain className="w-5 h-5 text-purple-600" />
        Configuração da IA
      </h3>

      <div className="grid md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700" htmlFor="ia-modelo">Modelo</label>
          <select
            id="ia-modelo"
            disabled={!podeEditar}
            value={iaConfig.modelo}
            onChange={(e) => setIaConfig({ ...iaConfig, modelo: e.target.value })}
            className={INPUT_CLS}
          >
            <option value="gpt-4">GPT-4</option>
            <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
            <option value="claude-3">Claude 3</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700" htmlFor="ia-temp">
            Temperatura ({iaConfig.temperatura})
          </label>
          <input
            id="ia-temp"
            type="range"
            min="0"
            max="1"
            step="0.1"
            disabled={!podeEditar}
            value={iaConfig.temperatura}
            onChange={(e) => setIaConfig({ ...iaConfig, temperatura: clampTemperatura(e.target.value) })}
            className="w-full mt-3"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700" htmlFor="ia-tokens">Max Tokens</label>
          <input
            id="ia-tokens"
            type="number"
            min="50"
            step="1"
            disabled={!podeEditar}
            value={iaConfig.max_tokens}
            onChange={(e) => setIaConfig({ ...iaConfig, max_tokens: parseMaxTokens(e.target.value) })}
            className={INPUT_CLS}
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700" htmlFor="ia-ctx">Contexto do Sistema</label>
        <textarea
          id="ia-ctx"
          disabled={!podeEditar}
          value={iaConfig.contexto_sistema}
          onChange={(e) => setIaConfig({ ...iaConfig, contexto_sistema: e.target.value })}
          placeholder="Instruções de comportamento para a IA..."
          className={`${INPUT_CLS} h-24`}
        />
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {[
          ['usar_historico_cliente', 'Usar histórico'],
          ['usar_base_conhecimento', 'Base conhecimento'],
          ['detectar_idioma', 'Detectar idioma'],
        ].map(([campo, label]) => (
          <label key={campo} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg cursor-pointer">
            <span className="text-sm">{label}</span>
            <input
              type="checkbox"
              disabled={!podeEditar}
              checked={Boolean(iaConfig[campo])}
              onChange={(e) => setIaConfig({ ...iaConfig, [campo]: e.target.checked })}
              className="h-4 w-4"
            />
          </label>
        ))}
      </div>

      <div className="flex justify-end pt-4">
        <button
          type="button"
          data-testid="btn-salvar-canal-ia"
          disabled={!podeEditar || isSaving}
          onClick={handleSave}
          className="inline-flex items-center rounded-md bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSaving ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
          Salvar IA
        </button>
      </div>
    </section>
  );
}
