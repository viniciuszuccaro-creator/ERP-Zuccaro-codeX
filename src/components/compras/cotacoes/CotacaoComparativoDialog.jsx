import React from 'react';
import { TrendingUp, Building2, Award, Send, ShoppingCart } from 'lucide-react';

const brlFmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const spDateFmt = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' });

export function formatarDataCotacao(valor) {
  if (!valor) return '—';
  const txt = String(valor).trim();
  const civil = txt.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (civil) return `${civil[3]}/${civil[2]}/${civil[1]}`;
  const dt = new Date(txt);
  if (Number.isNaN(dt.getTime())) return '—';
  return spDateFmt.format(dt);
}

export function formatarBRLCotacao(valor) {
  const n = Number(valor);
  if (!Number.isFinite(n) || n < 0) return '—';
  return brlFmt.format(n);
}

export function analisarPropostasComparativo(propostas = []) {
  const lista = Array.isArray(propostas) ? propostas : [];
  if (lista.length === 0) {
    return { melhorProposta: null, menorPreco: 0, maiorPreco: 0, menorPrazo: 0, economia: 0, percentualEconomia: '0.0' };
  }
  const ordenadas = [...lista].sort((a, b) => (Number(a.valor_total) || 0) - (Number(b.valor_total) || 0));
  const melhorProposta = ordenadas[0];
  const precosCents = lista.map((p) => Math.round((Number(p.valor_total) || 0) * 100));
  const menorCents = Math.min(...precosCents);
  const maiorCents = Math.max(...precosCents);
  const economiaCents = maiorCents - menorCents;
  const menorPrazo = Math.min(...lista.map((p) => Number(p.prazo_entrega) || 0));
  const percentualEconomia = maiorCents > 0 ? ((economiaCents / maiorCents) * 100).toFixed(1) : '0.0';

  return {
    melhorProposta,
    menorPreco: menorCents / 100,
    maiorPreco: maiorCents / 100,
    menorPrazo,
    economia: economiaCents / 100,
    percentualEconomia,
  };
}

export default function CotacaoComparativoDialog({
  comparativoModal,
  setComparativoModal,
  gerarOrdemCompraMutation,
  hasPermission,
  toast,
  podeGerarOC: podeGerarOCProp,
}) {
  if (!comparativoModal) return null;

  const propostas = Array.isArray(comparativoModal.propostas) ? comparativoModal.propostas : [];
  const analise = analisarPropostasComparativo(propostas);
  const podeGerarOC =
    podeGerarOCProp !== undefined
      ? Boolean(podeGerarOCProp)
      : Boolean(hasPermission?.('Compras', 'Cotacao', 'gerar_oc'));

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-testid="cotacao-comparativo-dialog"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-6xl max-h-[90vh] overflow-y-auto rounded-lg bg-white p-6 shadow-xl space-y-6">
        <header className="flex items-center justify-between border-b pb-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-cyan-600" />
            Comparativo de Propostas - {comparativoModal.numero_cotacao || '—'}
          </h2>
          <button
            type="button"
            onClick={() => setComparativoModal?.(null)}
            className="rounded-md border border-slate-300 px-3 py-1 text-sm hover:bg-slate-50"
          >
            Fechar
          </button>
        </header>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 grid md:grid-cols-3 gap-4">
          <div>
            <p className="text-xs text-slate-600">Itens Cotados</p>
            <p className="text-lg font-bold">{(comparativoModal.itens || []).length}</p>
          </div>
          <div>
            <p className="text-xs text-slate-600">Propostas Recebidas</p>
            <p className="text-lg font-bold text-cyan-600">
              {comparativoModal.propostas_recebidas ?? propostas.length}/{comparativoModal.fornecedores_convidados ?? 0}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-600">Data Limite</p>
            <p data-testid="cotacao-data-limite" className="text-lg font-bold">
              {formatarDataCotacao(comparativoModal.data_limite)}
            </p>
          </div>
        </div>

        {propostas.length > 0 ? (
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">Comparativo de Propostas</h3>
            {propostas.map((proposta, idx) => {
              const ehMelhor = proposta.fornecedor_id === analise.melhorProposta?.fornecedor_id;
              return (
                <section
                  key={proposta.fornecedor_id ?? idx}
                  className={`rounded-lg border-2 ${ehMelhor ? 'border-green-400 bg-green-50/50' : 'border-slate-200 bg-white'}`}
                >
                  <header className={`p-4 border-b flex justify-between items-start ${ehMelhor ? 'bg-green-50 border-green-200' : 'bg-slate-50'}`}>
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <Building2 className="w-5 h-5 text-cyan-600" />
                        <h4 className="text-lg font-semibold">{proposta.fornecedor_nome}</h4>
                        {ehMelhor && (
                          <span className="inline-flex items-center rounded bg-green-600 px-2 py-0.5 text-xs text-white">
                            <Award className="w-3 h-3 mr-1" />Melhor Oferta
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-sm">
                        <span className="text-slate-600">Enviada em {formatarDataCotacao(proposta.data_proposta)}</span>
                        <span className="rounded border px-2 py-0.5 text-xs">Prazo: {proposta.prazo_entrega} dias</span>
                        <span className="rounded border px-2 py-0.5 text-xs">{proposta.forma_pagamento}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-slate-600">Valor Total</p>
                      <p className={`text-2xl font-bold ${ehMelhor ? 'text-green-600' : 'text-slate-900'}`}>
                        {formatarBRLCotacao(proposta.valor_total)}
                      </p>
                    </div>
                  </header>

                  <div className="p-4">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-slate-50 text-left border-b">
                          <th className="p-2">Produto</th>
                          <th className="p-2 text-right">Preço Unit.</th>
                          <th className="p-2 text-right">Valor Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(proposta.itens || []).map((item, itemIdx) => (
                          <tr key={itemIdx} className="border-b">
                            <td className="p-2 font-medium">{item.produto_descricao}</td>
                            <td className="p-2 text-right">{formatarBRLCotacao(item.preco_unitario)}</td>
                            <td className="p-2 text-right font-semibold">{formatarBRLCotacao(item.valor_total)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <div className="flex justify-end gap-3 mt-4">
                      <button
                        type="button"
                        onClick={() =>
                          toast?.({
                            title: 'E-mail Enviado',
                            description: `Solicitação de esclarecimentos enviada para ${proposta.fornecedor_nome}`,
                          })
                        }
                        className="inline-flex items-center rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50"
                      >
                        <Send className="w-4 h-4 mr-2" />Solicitar Esclarecimentos
                      </button>

                      <button
                        type="button"
                        data-testid={`btn-gerar-oc-${proposta.fornecedor_id}`}
                        disabled={!podeGerarOC || Boolean(gerarOrdemCompraMutation?.isPending)}
                        onClick={() => {
                          if (!podeGerarOC) return;
                          gerarOrdemCompraMutation?.mutate(proposta);
                        }}
                        className="inline-flex items-center rounded-md bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <ShoppingCart className="w-4 h-4 mr-2" />
                        {gerarOrdemCompraMutation?.isPending ? 'Gerando...' : 'Gerar Ordem de Compra'}
                      </button>
                    </div>
                  </div>
                </section>
              );
            })}

            <section className="rounded-lg bg-gradient-to-r from-slate-50 to-blue-50 p-4 shadow-md">
              <h4 className="text-base font-semibold mb-3">Análise Comparativa</h4>
              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <p className="text-sm text-slate-600">Menor Preço</p>
                  <p data-testid="cotacao-menor-preco" className="text-xl font-bold text-green-600">
                    {formatarBRLCotacao(analise.menorPreco)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-600">Menor Prazo</p>
                  <p className="text-xl font-bold text-blue-600">{analise.menorPrazo} dias</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600">Economia vs Maior</p>
                  <p data-testid="cotacao-economia" className="text-xl font-bold text-purple-600">
                    {formatarBRLCotacao(analise.economia)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">{analise.percentualEconomia}% de diferença</p>
                </div>
              </div>
            </section>
          </div>
        ) : (
          <div className="rounded-lg border p-12 text-center">
            <Send className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-700 mb-2">Aguardando Propostas</h3>
            <p className="text-slate-500">
              Cotação enviada para {comparativoModal.fornecedores_convidados ?? 0} fornecedores
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
