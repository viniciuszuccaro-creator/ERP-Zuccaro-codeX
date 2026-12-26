import React from 'react';
import { Mail, Settings } from 'lucide-react';

const INPUT_CLS =
  'w-full mt-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100 disabled:cursor-not-allowed';

export default function TabEmailEGeral({ configEmail = {}, setConfigEmail, podeEditar = false }) {
  return (
    <>
      <section className="w-full rounded-lg border bg-white">
        <header className="bg-purple-50 border-b p-4">
          <h3 className="text-base font-semibold flex items-center gap-2">
            <Mail className="w-4 h-4" />
            Notificações por E-mail
          </h3>
        </header>
        <div className="p-6 space-y-4">
          <label className="flex items-center gap-3 p-3 bg-blue-50 rounded cursor-pointer">
            <input
              type="checkbox"
              id="email-auto"
              data-testid="checkbox-email-auto"
              disabled={!podeEditar}
              checked={Boolean(configEmail.enviar_auto)}
              onChange={(e) => setConfigEmail?.({ ...configEmail, enviar_auto: e.target.checked })}
            />
            <span className="text-sm">Enviar e-mails automaticamente nas mudanças de status</span>
          </label>
          <div>
            <label className="block text-sm font-medium text-slate-700" htmlFor="email-assunto-saida">
              Assunto - Saída para Entrega
            </label>
            <input
              id="email-assunto-saida"
              disabled={!podeEditar}
              value={configEmail.assunto_saida || ''}
              onChange={(e) => setConfigEmail?.({ ...configEmail, assunto_saida: e.target.value })}
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700" htmlFor="email-corpo-saida">
              Corpo do E-mail - Saída
            </label>
            <textarea
              id="email-corpo-saida"
              disabled={!podeEditar}
              value={configEmail.corpo_saida || ''}
              onChange={(e) => setConfigEmail?.({ ...configEmail, corpo_saida: e.target.value })}
              rows={4}
              className={INPUT_CLS}
              placeholder="Olá {{cliente_nome}}, seu pedido {{numero_pedido}} saiu para entrega..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700" htmlFor="email-assunto-entregue">
              Assunto - Entrega Concluída
            </label>
            <input
              id="email-assunto-entregue"
              disabled={!podeEditar}
              value={configEmail.assunto_entregue || ''}
              onChange={(e) => setConfigEmail?.({ ...configEmail, assunto_entregue: e.target.value })}
              className={INPUT_CLS}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700" htmlFor="email-corpo-entregue">
              Corpo do E-mail - Entregue
            </label>
            <textarea
              id="email-corpo-entregue"
              disabled={!podeEditar}
              value={configEmail.corpo_entregue || ''}
              onChange={(e) => setConfigEmail?.({ ...configEmail, corpo_entregue: e.target.value })}
              rows={4}
              className={INPUT_CLS}
            />
          </div>
          <p className="text-xs text-slate-500 p-3 bg-slate-50 rounded">
            O servidor SMTP é configurado em Integrações → E-mail
          </p>
        </div>
      </section>

      <section className="w-full rounded-lg border bg-white mt-4">
        <header className="bg-slate-50 border-b p-4">
          <h3 className="text-base font-semibold flex items-center gap-2">
            <Settings className="w-4 h-4" />
            Configurações Gerais
          </h3>
        </header>
        <div className="p-6 space-y-4">
          <div className="space-y-3">
            <h4 className="font-semibold text-sm">Regras de Expedição</h4>
            {[
              { id: 'separacao-obrigatoria', label: 'Exigir separação/conferência antes de gerar romaneio', bg: 'bg-blue-50' },
              { id: 'foto-obrigatoria', label: 'Foto de comprovante obrigatória para finalizar entrega', bg: 'bg-green-50' },
              { id: 'assinatura-obrigatoria', label: 'Assinatura digital obrigatória para finalizar entrega', bg: 'bg-purple-50' },
              { id: 'salvar-cliente', label: 'Perguntar se quer salvar endereço/contato no cliente', bg: 'bg-orange-50' },
            ].map((rule) => (
              <label key={rule.id} className={`flex items-center gap-3 p-3 ${rule.bg} rounded cursor-pointer`}>
                <input type="checkbox" id={rule.id} disabled={!podeEditar} />
                <span className="text-sm">{rule.label}</span>
              </label>
            ))}
          </div>
          <div className="pt-4 border-t">
            <h4 className="font-semibold text-sm mb-3">Integração Google Maps (preparado)</h4>
            <div>
              <label className="block text-sm font-medium text-slate-700" htmlFor="maps-key">
                Google Maps API Key
              </label>
              <input
                id="maps-key"
                type="password"
                placeholder="Chave de API do Google Maps"
                className={INPUT_CLS}
                disabled
              />
              <p className="text-xs text-slate-500 mt-2">
                Será usado para roteirização e cálculo de rotas
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
