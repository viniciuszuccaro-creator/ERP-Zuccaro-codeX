import React from 'react';
import { Truck } from 'lucide-react';

const INPUT_CLS =
  'w-full mt-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100 disabled:cursor-not-allowed';

export default function TabTransportadora({ config = {}, setConfig, podeEditar = false }) {
  return (
    <section className="w-full rounded-lg border bg-white">
      <header className="bg-blue-50 border-b p-4">
        <h3 className="text-base font-semibold flex items-center gap-2">
          <Truck className="w-4 h-4" />
          Integração com Transportadoras
        </h3>
      </header>
      <div className="p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700" htmlFor="transp-provider">
            Provedor
          </label>
          <select
            id="transp-provider"
            data-testid="select-transp-provider"
            disabled={!podeEditar}
            value={config.provider || 'Nenhum'}
            onChange={(e) => setConfig?.({ ...config, provider: e.target.value })}
            className={INPUT_CLS}
          >
            <option value="Nenhum">Nenhum</option>
            <option value="Melhor Envio">Melhor Envio</option>
            <option value="Kangu">Kangu</option>
            <option value="Correios">Correios (API)</option>
            <option value="Jadlog">Jadlog</option>
            <option value="Custom">Custom API</option>
          </select>
        </div>

        {config.provider && config.provider !== 'Nenhum' && (
          <>
            <div>
              <label className="block text-sm font-medium text-slate-700" htmlFor="transp-url">
                URL da API
              </label>
              <input
                id="transp-url"
                disabled={!podeEditar}
                value={config.api_url || ''}
                onChange={(e) => setConfig?.({ ...config, api_url: e.target.value })}
                placeholder="https://api.melhorenvio.com/..."
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700" htmlFor="transp-token">
                API Token/Key
              </label>
              <input
                id="transp-token"
                type="password"
                disabled={!podeEditar}
                value={config.api_token || ''}
                onChange={(e) => setConfig?.({ ...config, api_token: e.target.value })}
                placeholder="Seu token de API"
                className={INPUT_CLS}
              />
            </div>
            <label className="flex items-center gap-3 pt-3 cursor-pointer">
              <input
                type="checkbox"
                disabled={!podeEditar}
                checked={Boolean(config.calcular_frete_auto)}
                onChange={(e) => setConfig?.({ ...config, calcular_frete_auto: e.target.checked })}
              />
              <span className="text-sm">Calcular frete automaticamente ao criar entrega</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                disabled={!podeEditar}
                checked={Boolean(config.enviar_rastreamento_auto)}
                onChange={(e) => setConfig?.({ ...config, enviar_rastreamento_auto: e.target.checked })}
              />
              <span className="text-sm">Enviar código de rastreamento para o cliente</span>
            </label>
          </>
        )}

        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-800">
          <strong>Atenção:</strong> As integrações estão preparadas mas ainda não implementadas.
          Configure agora e elas serão ativadas em atualizações futuras.
        </div>
      </div>
    </section>
  );
}
