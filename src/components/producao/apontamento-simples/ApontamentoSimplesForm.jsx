import React from 'react';
import { Clock } from 'lucide-react';

const INPUT_CLS =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100 disabled:cursor-not-allowed';
const LABEL_CLS = 'block text-xs font-medium text-slate-700 mb-1';

export default function ApontamentoSimplesForm({
  form = {},
  setForm,
  itensDisponiveis = [],
  onSubmit,
  isPending = false,
  podeApontar = false,
}) {
  const desabilitado = !podeApontar || Boolean(isPending);

  return (
    <section className="rounded-lg border bg-white shadow-md">
      <header className="bg-blue-50 border-b p-4">
        <h3 className="text-base font-semibold flex items-center gap-2">
          <Clock className="w-5 h-5 text-blue-600" />
          Apontar Produção
        </h3>
      </header>
      <div className="p-6">
        <form
          onSubmit={(e) => {
            if (desabilitado) {
              e.preventDefault();
              return;
            }
            onSubmit?.(e);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={LABEL_CLS} htmlFor="apt-item">Item / Elemento *</label>
              <select
                id="apt-item"
                disabled={!podeApontar}
                value={form.item_elemento || ''}
                onChange={(e) => setForm?.({ ...form, item_elemento: e.target.value })}
                required
                className={INPUT_CLS}
              >
                <option value="">Selecione o item</option>
                {itensDisponiveis.map((item, idx) => (
                  <option key={item.elemento ?? idx} value={item.elemento}>
                    {item.elemento} - {item.descricao_automatica || item.tipo_peca}
                    {item.apontado ? ' ✓' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={LABEL_CLS} htmlFor="apt-setor">Setor *</label>
              <select
                id="apt-setor"
                disabled={!podeApontar}
                value={form.setor || 'Em Corte'}
                onChange={(e) => setForm?.({ ...form, setor: e.target.value })}
                className={INPUT_CLS}
              >
                <option value="Em Corte">Corte</option>
                <option value="Em Dobra">Dobra</option>
                <option value="Em Montagem">Armação</option>
                <option value="Inspeção">Conferência</option>
              </select>
            </div>

            <div>
              <label className={LABEL_CLS} htmlFor="apt-qtd-prod">Quantidade Produzida *</label>
              <input
                id="apt-qtd-prod"
                type="number"
                min="0"
                step="1"
                disabled={!podeApontar}
                className={INPUT_CLS}
                value={form.quantidade_produzida ?? 0}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  setForm?.({ ...form, quantidade_produzida: Number.isSafeInteger(n) && n >= 0 ? n : 0 });
                }}
                required
              />
            </div>

            <div>
              <label className={LABEL_CLS} htmlFor="apt-peso-prod">Peso Produzido (kg) *</label>
              <input
                id="apt-peso-prod"
                type="number"
                min="0"
                step="0.01"
                disabled={!podeApontar}
                className={INPUT_CLS}
                value={form.peso_produzido_kg ?? 0}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  setForm?.({ ...form, peso_produzido_kg: Number.isFinite(n) && n >= 0 ? n : 0 });
                }}
                required
              />
            </div>

            <div>
              <label className={LABEL_CLS} htmlFor="apt-qtd-ref">Quantidade Refugada</label>
              <input
                id="apt-qtd-ref"
                type="number"
                min="0"
                step="1"
                disabled={!podeApontar}
                className={INPUT_CLS}
                value={form.quantidade_refugada ?? 0}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  setForm?.({ ...form, quantidade_refugada: Number.isSafeInteger(n) && n >= 0 ? n : 0 });
                }}
              />
            </div>

            <div>
              <label className={LABEL_CLS} htmlFor="apt-peso-ref">Peso Refugado (kg)</label>
              <input
                id="apt-peso-ref"
                type="number"
                min="0"
                step="0.01"
                disabled={!podeApontar}
                className={INPUT_CLS}
                value={form.peso_refugado_kg ?? 0}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  setForm?.({ ...form, peso_refugado_kg: Number.isFinite(n) && n >= 0 ? n : 0 });
                }}
              />
            </div>

            {Number(form.quantidade_refugada) > 0 && (
              <div className="col-span-2">
                <label className={LABEL_CLS} htmlFor="apt-motivo">Motivo do Refugo</label>
                <select
                  id="apt-motivo"
                  disabled={!podeApontar}
                  value={form.motivo_refugo || ''}
                  onChange={(e) => setForm?.({ ...form, motivo_refugo: e.target.value })}
                  className={INPUT_CLS}
                >
                  <option value="">Selecione o motivo</option>
                  <option value="Corte Errado">Corte Errado</option>
                  <option value="Dobra Errada">Dobra Errada</option>
                  <option value="Falta de Material">Falta de Material</option>
                  <option value="Desenho Incorreto">Desenho Incorreto</option>
                  <option value="Falha Equipamento">Falha Equipamento</option>
                  <option value="Medida Errada">Medida Errada</option>
                  <option value="Qualidade Inferior">Qualidade Inferior</option>
                  <option value="Outro">Outro</option>
                </select>
              </div>
            )}

            <div>
              <label className={LABEL_CLS} htmlFor="apt-tempo">Tempo em Minutos</label>
              <input
                id="apt-tempo"
                type="number"
                min="0"
                step="1"
                disabled={!podeApontar}
                className={INPUT_CLS}
                value={form.tempo_minutos ?? 0}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  setForm?.({ ...form, tempo_minutos: Number.isSafeInteger(n) && n >= 0 ? n : 0 });
                }}
              />
            </div>

            <div>
              <label className={LABEL_CLS} htmlFor="apt-inicio">Hora Início</label>
              <input
                id="apt-inicio"
                type="time"
                disabled={!podeApontar}
                className={INPUT_CLS}
                value={form.hora_inicio || ''}
                onChange={(e) => setForm?.({ ...form, hora_inicio: e.target.value })}
              />
            </div>

            <div>
              <label className={LABEL_CLS} htmlFor="apt-fim">Hora Fim</label>
              <input
                id="apt-fim"
                type="time"
                disabled={!podeApontar}
                className={INPUT_CLS}
                value={form.hora_fim || ''}
                onChange={(e) => setForm?.({ ...form, hora_fim: e.target.value })}
              />
            </div>

            <div className="col-span-2">
              <label className={LABEL_CLS} htmlFor="apt-obs">Observações</label>
              <textarea
                id="apt-obs"
                disabled={!podeApontar}
                className={INPUT_CLS}
                value={form.observacoes || ''}
                onChange={(e) => setForm?.({ ...form, observacoes: e.target.value })}
                rows={3}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="submit"
              data-testid="btn-registrar-apontamento"
              disabled={desabilitado}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isPending ? 'Salvando...' : 'Registrar Apontamento'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
