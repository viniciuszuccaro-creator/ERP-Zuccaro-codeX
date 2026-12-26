import React from 'react';
import { MessageCircle } from 'lucide-react';

const INPUT_CLS =
  'w-full mt-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100 disabled:cursor-not-allowed';

export default function TabWhatsApp({ config = {}, setConfig, podeEditar = false }) {
  return (
    <section className="w-full rounded-lg border bg-white">
      <header className="bg-green-50 border-b p-4">
        <h3 className="text-base font-semibold flex items-center gap-2">
          <MessageCircle className="w-4 h-4" />
          Integração WhatsApp
        </h3>
      </header>
      <div className="p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700" htmlFor="whats-provider">
            Provedor WhatsApp
          </label>
          <select
            id="whats-provider"
            data-testid="select-whats-provider"
            disabled={!podeEditar}
            value={config.provider || 'Nenhum'}
            onChange={(e) => setConfig?.({ ...config, provider: e.target.value })}
            className={INPUT_CLS}
          >
            <option value="Nenhum">Nenhum</option>
            <option value="Twilio">Twilio</option>
            <option value="Zenvia">Zenvia</option>
            <option value="Evolution API">Evolution API</option>
            <option value="Custom">Custom API</option>
          </select>
        </div>

        {config.provider && config.provider !== 'Nenhum' && (
          <>
            <div>
              <label className="block text-sm font-medium text-slate-700" htmlFor="whats-url">
                URL da API
              </label>
              <input
                id="whats-url"
                disabled={!podeEditar}
                value={config.api_url || ''}
                onChange={(e) => setConfig?.({ ...config, api_url: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700" htmlFor="whats-token">
                API Token
              </label>
              <input
                id="whats-token"
                type="password"
                disabled={!podeEditar}
                value={config.api_token || ''}
                onChange={(e) => setConfig?.({ ...config, api_token: e.target.value })}
                className={INPUT_CLS}
              />
            </div>

            <div className="space-y-3 pt-4">
              <h4 className="font-semibold text-sm">Modelos de Mensagens</h4>
              <div>
                <label className="block text-sm font-medium text-slate-700" htmlFor="whats-saida">
                  Saída para Entrega
                </label>
                <textarea
                  id="whats-saida"
                  disabled={!podeEditar}
                  value={config.modelo_saida || ''}
                  onChange={(e) => setConfig?.({ ...config, modelo_saida: e.target.value })}
                  rows={2}
                  className={INPUT_CLS}
                />
                <p className="text-xs text-slate-500 mt-1">
                  Variáveis: {'{{numero_pedido}}'}, {'{{data_prevista}}'}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700" htmlFor="whats-entregue">
                  Entrega Concluída
                </label>
                <textarea
                  id="whats-entregue"
                  disabled={!podeEditar}
                  value={config.modelo_entregue || ''}
                  onChange={(e) => setConfig?.({ ...config, modelo_entregue: e.target.value })}
                  rows={2}
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700" htmlFor="whats-frustrada">
                  Entrega Frustrada
                </label>
                <textarea
                  id="whats-frustrada"
                  disabled={!podeEditar}
                  value={config.modelo_frustrada || ''}
                  onChange={(e) => setConfig?.({ ...config, modelo_frustrada: e.target.value })}
                  rows={2}
                  className={INPUT_CLS}
                />
                <p className="text-xs text-slate-500 mt-1">Variável: {'{{motivo}}'}</p>
              </div>
            </div>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                disabled={!podeEditar}
                checked={Boolean(config.enviar_auto)}
                onChange={(e) => setConfig?.({ ...config, enviar_auto: e.target.checked })}
              />
              <span className="text-sm">Enviar mensagens automaticamente</span>
            </label>
          </>
        )}
      </div>
    </section>
  );
}
