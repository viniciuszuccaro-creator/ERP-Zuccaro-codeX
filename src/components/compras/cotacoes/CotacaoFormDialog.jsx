import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Send, AlertCircle, Award } from 'lucide-react';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';

const INPUT_CLS = 'w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm';

export default function CotacaoFormDialog({
  dialogOpen = false,
  setDialogOpen,
  formCotacao = { itens: [], fornecedores_selecionados: [] },
  setFormCotacao,
  handleSubmit,
  adicionarItem,
  removerItem,
  toggleFornecedor,
  produtos = [],
  fornecedores = [],
  criarCotacaoMutation,
  podeCriar: podeCriarProp,
}) {
  const { empresaAtual, grupoAtual, filterInContext } = useContextoVisual();
  const { canCreate, isLoading: loadingPerms } = usePermissions();

  const groupId = grupoAtual?.id || empresaAtual?.group_id || null;
  const empresaId = empresaAtual?.id || null;
  const podeCriar = podeCriarProp !== undefined ? Boolean(podeCriarProp) : !loadingPerms && Boolean(canCreate('Compras'));

  const { data: unidadesMedida = [], isLoading: loadingUnidades } = useQuery({
    queryKey: ['unidades-medida-cotacao', groupId, empresaId],
    queryFn: () => filterInContext('UnidadeMedida', {}, 'sigla', 100),
    enabled: Boolean(dialogOpen && (groupId || empresaId)),
  });

  if (!dialogOpen) return null;

  const itens = Array.isArray(formCotacao.itens) ? formCotacao.itens : [];
  const selecionados = Array.isArray(formCotacao.fornecedores_selecionados)
    ? formCotacao.fornecedores_selecionados
    : [];
  const submitDesabilitado =
    !podeCriar || Boolean(criarCotacaoMutation?.isPending) || selecionados.length < 2;

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-testid="cotacao-form-dialog"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-lg bg-white p-6 shadow-xl space-y-6">
        <header className="border-b pb-3">
          <h2 className="text-lg font-semibold">Nova Cotação de Compras</h2>
        </header>

        <form
          onSubmit={(e) => {
            if (submitDesabilitado) {
              e.preventDefault();
              return;
            }
            handleSubmit?.(e);
          }}
          className="space-y-6"
        >
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="cot-desc">
              Descrição da Cotação *
            </label>
            <input
              id="cot-desc"
              className={INPUT_CLS}
              value={formCotacao.descricao || ''}
              onChange={(e) => setFormCotacao?.({ ...formCotacao, descricao: e.target.value })}
              placeholder="Ex: Cotação de Bitolas - Lote Fevereiro"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="cot-limite">
              Data Limite para Respostas *
            </label>
            <input
              id="cot-limite"
              type="date"
              className={INPUT_CLS}
              value={formCotacao.data_limite_resposta || ''}
              onChange={(e) => setFormCotacao?.({ ...formCotacao, data_limite_resposta: e.target.value })}
              required
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-3">
              <span className="text-sm font-medium text-slate-700">Itens para Cotação *</span>
              <button
                type="button"
                onClick={adicionarItem}
                className="inline-flex items-center rounded-md border border-slate-300 px-3 py-1 text-sm hover:bg-slate-50"
              >
                <Plus className="w-4 h-4 mr-2" />Adicionar Item
              </button>
            </div>
            <div className="space-y-3">
              {itens.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-3 items-start p-3 bg-slate-50 rounded-lg">
                  <div className="col-span-5">
                    <select
                      className={INPUT_CLS}
                      value={item.produto_descricao || ''}
                      onChange={(e) => {
                        const novosItens = itens.map((it, i) =>
                          i === idx ? { ...it, produto_descricao: e.target.value } : it
                        );
                        setFormCotacao?.({ ...formCotacao, itens: novosItens });
                      }}
                    >
                      <option value="">Selecione o produto</option>
                      {produtos.map((p) => (
                        <option key={p.id} value={p.descricao}>
                          {p.codigo} - {p.descricao}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      className={INPUT_CLS}
                      value={item.quantidade ?? 0}
                      onChange={(e) => {
                        const num = Number(e.target.value);
                        const novosItens = itens.map((it, i) =>
                          i === idx ? { ...it, quantidade: Number.isFinite(num) && num >= 0 ? num : 0 } : it
                        );
                        setFormCotacao?.({ ...formCotacao, itens: novosItens });
                      }}
                      placeholder="Qtd"
                    />
                  </div>
                  <div className="col-span-2">
                    <select
                      className={INPUT_CLS}
                      value={item.unidade || 'UN'}
                      onChange={(e) => {
                        const novosItens = itens.map((it, i) => (i === idx ? { ...it, unidade: e.target.value } : it));
                        setFormCotacao?.({ ...formCotacao, itens: novosItens });
                      }}
                    >
                      {loadingUnidades && <option value="" disabled>Carregando...</option>}
                      {!loadingUnidades && unidadesMedida.length === 0 && <option value="UN">UN</option>}
                      {unidadesMedida.map((u) => (
                        <option key={u.id} value={u.sigla || u.nome}>
                          {u.sigla || u.nome}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2">
                    <input
                      className={INPUT_CLS}
                      value={item.observacoes || ''}
                      onChange={(e) => {
                        const novosItens = itens.map((it, i) =>
                          i === idx ? { ...it, observacoes: e.target.value } : it
                        );
                        setFormCotacao?.({ ...formCotacao, itens: novosItens });
                      }}
                      placeholder="Obs"
                    />
                  </div>
                  <div className="col-span-1 flex items-center justify-center">
                    {itens.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removerItem?.(idx)}
                        className="text-red-600 px-2 py-1"
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-3 block text-sm font-medium text-slate-700">
              Fornecedores Convidados * (selecione ao menos 2)
            </span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-60 overflow-y-auto border rounded-lg p-3">
              {fornecedores
                .filter((f) => f.status === 'Ativo')
                .map((fornecedor) => (
                  <label
                    key={fornecedor.id}
                    className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg hover:bg-slate-100 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selecionados.includes(fornecedor.id)}
                      onChange={() => toggleFornecedor?.(fornecedor.id)}
                    />
                    <div className="flex-1">
                      <p className="font-medium text-sm">{fornecedor.nome}</p>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="rounded border px-1.5 py-0.5 text-xs">{fornecedor.categoria}</span>
                        {Number(fornecedor.nota_media) > 0 && (
                          <span className="flex items-center gap-1">
                            <Award className="w-3 h-3 text-amber-500" />
                            {Number(fornecedor.nota_media).toFixed(1)}
                          </span>
                        )}
                      </div>
                    </div>
                  </label>
                ))}
            </div>
            {selecionados.length < 2 && (
              <p className="text-xs text-orange-600 mt-2 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                Selecione ao menos 2 fornecedores para cotação
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="cot-obs">
              Observações Gerais
            </label>
            <textarea
              id="cot-obs"
              className={INPUT_CLS}
              value={formCotacao.observacoes_gerais || ''}
              onChange={(e) => setFormCotacao?.({ ...formCotacao, observacoes_gerais: e.target.value })}
              placeholder="Condições especiais, prazos, formas de pagamento..."
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={() => setDialogOpen?.(false)}
              className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              data-testid="btn-submit-cotacao"
              disabled={submitDesabilitado}
              className="inline-flex items-center rounded-md bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4 mr-2" />
              {criarCotacaoMutation?.isPending ? 'Enviando...' : 'Criar e Enviar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
