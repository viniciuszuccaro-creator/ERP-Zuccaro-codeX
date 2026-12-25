import React, { useState, useEffect } from 'react';
import { Save, RefreshCw, Settings } from 'lucide-react';

export function parseInteiroPositivoMin(raw, min = 1, fallback = min) {
  const txt = String(raw ?? '').trim();
  if (!/^\d+$/.test(txt)) return fallback;
  const n = Number(txt);
  return Number.isSafeInteger(n) && n >= min ? n : fallback;
}

const INPUT_CLS = 'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100';
const LABEL_CLS = 'block text-sm font-medium text-slate-700 mb-1';

/**
 * Formulário básico de configuração do canal.
 * Fail-closed: sem `podeEditar=true`, edição e salvamento ficam bloqueados.
 */
export default function CanalTabBasico({
  canalSelecionado = 'WhatsApp',
  configAtual,
  onSave,
  isSaving = false,
  podeEditar = false,
}) {
  const [formData, setFormData] = useState({
    ativo: false,
    modo_atendimento: 'Bot com Transbordo',
    mensagem_boas_vindas: '',
    mensagem_ausencia: '',
    mensagem_fila_espera: '',
    mensagem_transferencia: '',
    mensagem_encerramento: '',
    tempo_timeout_minutos: 30,
  });

  useEffect(() => {
    if (!configAtual) return;
    setFormData({
      ativo: Boolean(configAtual.ativo),
      modo_atendimento: configAtual.modo_atendimento || 'Bot com Transbordo',
      mensagem_boas_vindas: configAtual.mensagem_boas_vindas || '',
      mensagem_ausencia: configAtual.mensagem_ausencia || '',
      mensagem_fila_espera: configAtual.mensagem_fila_espera || '',
      mensagem_transferencia: configAtual.mensagem_transferencia || '',
      mensagem_encerramento: configAtual.mensagem_encerramento || '',
      tempo_timeout_minutos: parseInteiroPositivoMin(configAtual.tempo_timeout_minutos, 1, 30),
    });
  }, [configAtual]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!podeEditar || isSaving) return;
    onSave?.(formData);
  };

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <section className="lg:col-span-2 rounded-lg border bg-white">
        <header className="border-b p-4">
          <h3 className="flex items-center gap-2 text-lg font-semibold">
            <Settings className="w-5 h-5" />
            Configurar {canalSelecionado}
          </h3>
        </header>
        <div className="p-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            <label className="flex items-center justify-between p-4 bg-slate-50 rounded-lg cursor-pointer">
              <div>
                <span className="text-base font-semibold block">Canal Ativo</span>
                <span className="text-sm text-slate-600">Habilitar atendimento neste canal</span>
              </div>
              <input
                type="checkbox"
                data-testid="canal-ativo-checkbox"
                disabled={!podeEditar}
                checked={formData.ativo}
                onChange={(e) => setFormData({ ...formData, ativo: e.target.checked })}
                className="h-4 w-4"
              />
            </label>

            <div>
              <label className={LABEL_CLS} htmlFor="canal-modo">Modo de Atendimento</label>
              <select
                id="canal-modo"
                disabled={!podeEditar}
                value={formData.modo_atendimento}
                onChange={(e) => setFormData({ ...formData, modo_atendimento: e.target.value })}
                className={INPUT_CLS}
              >
                <option value="Apenas Bot">Apenas Bot</option>
                <option value="Bot com Transbordo">Bot com Transbordo (Recomendado)</option>
                <option value="Apenas Humano">Apenas Humano</option>
                <option value="Híbrido">Híbrido</option>
                <option value="IA Avançada">IA Avançada</option>
              </select>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className={LABEL_CLS} htmlFor="msg-boas-vindas">Mensagem de Boas-Vindas</label>
                <textarea
                  id="msg-boas-vindas"
                  disabled={!podeEditar}
                  value={formData.mensagem_boas_vindas}
                  onChange={(e) => setFormData({ ...formData, mensagem_boas_vindas: e.target.value })}
                  placeholder="Olá! Como posso ajudar?"
                  className={`${INPUT_CLS} h-20`}
                />
              </div>
              <div>
                <label className={LABEL_CLS} htmlFor="msg-ausencia">Mensagem Fora de Horário</label>
                <textarea
                  id="msg-ausencia"
                  disabled={!podeEditar}
                  value={formData.mensagem_ausencia}
                  onChange={(e) => setFormData({ ...formData, mensagem_ausencia: e.target.value })}
                  placeholder="Estamos fora do horário..."
                  className={`${INPUT_CLS} h-20`}
                />
              </div>
              <div>
                <label className={LABEL_CLS} htmlFor="msg-fila">Mensagem Fila de Espera</label>
                <textarea
                  id="msg-fila"
                  disabled={!podeEditar}
                  value={formData.mensagem_fila_espera}
                  onChange={(e) => setFormData({ ...formData, mensagem_fila_espera: e.target.value })}
                  placeholder="Aguarde um momento..."
                  className={`${INPUT_CLS} h-20`}
                />
              </div>
              <div>
                <label className={LABEL_CLS} htmlFor="msg-transf">Mensagem de Transferência</label>
                <textarea
                  id="msg-transf"
                  disabled={!podeEditar}
                  value={formData.mensagem_transferencia}
                  onChange={(e) => setFormData({ ...formData, mensagem_transferencia: e.target.value })}
                  placeholder="Transferindo para um atendente..."
                  className={`${INPUT_CLS} h-20`}
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLS} htmlFor="msg-encerra">Mensagem de Encerramento</label>
              <textarea
                id="msg-encerra"
                disabled={!podeEditar}
                value={formData.mensagem_encerramento}
                onChange={(e) => setFormData({ ...formData, mensagem_encerramento: e.target.value })}
                placeholder="Obrigado pelo contato!"
                className={`${INPUT_CLS} h-16`}
              />
            </div>

            <div>
              <label className={LABEL_CLS} htmlFor="canal-timeout">Tempo de Timeout (minutos)</label>
              <input
                id="canal-timeout"
                type="number"
                min="1"
                step="1"
                disabled={!podeEditar}
                value={formData.tempo_timeout_minutos}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    tempo_timeout_minutos: parseInteiroPositivoMin(e.target.value, 1, 30),
                  })
                }
                className={`${INPUT_CLS} w-32`}
              />
            </div>

            {canalSelecionado === 'WhatsApp' && (
              <div role="note" className="rounded-md bg-green-50 border border-green-200 p-3 text-sm text-green-800">
                Integração WhatsApp Business API requer <strong>Backend Functions</strong>
              </div>
            )}

            <div className="flex justify-end pt-4 border-t">
              <button
                type="submit"
                data-testid="btn-salvar-canal-basico"
                disabled={!podeEditar || isSaving}
                className="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSaving ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                Salvar Configuração
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
