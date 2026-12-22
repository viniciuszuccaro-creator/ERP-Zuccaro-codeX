// Duas grades simultâneas da V6 na Central 360 (recuperado do Base44: ItensNegociacaoGrid.jsx).
// Separa Corte e Dobra / Montagem vs Materiais de Revenda / Serviços com rolagem própria,
// totais independentes e tema azul-claro.
import React from 'react';
import { Plus } from 'lucide-react';
import ItemNegociacaoLinha from './ItemNegociacaoLinha';
import { formatCentral360Money } from './centralCliente360Money';

const GRUPOS_GRADE = Object.freeze([
  { tipo: 'fabricacao', titulo: 'Corte e Dobra / Montagem' },
  { tipo: 'revenda', titulo: 'Materiais de Revenda / Serviços' },
]);

function totalizarGrupo(lista = []) {
  return lista.reduce((acc, item) => {
    const bruto = Number(item?.quantidade || 0) * Number(item?.valor_unitario || 0);
    const desconto = (bruto * Number(item?.desconto_percentual || 0)) / 100;
    acc.produtos += bruto;
    acc.desconto += desconto;
    acc.total += bruto - desconto;
    return acc;
  }, { produtos: 0, desconto: 0, total: 0 });
}

export default function ItensNegociacaoGrid({
  itens = [],
  setItens,
  editavel = false,
  permiteDesconto = false,
  limiteDescontoSemAprovacao = null,
  renderSaldo = null,
}) {
  const listaCompleta = Array.isArray(itens) ? itens : [];

  const alterar = (id, campo, valor) => {
    setItens?.((atual) => (Array.isArray(atual) ? atual : []).map((item) => {
      if (item.id !== id) return item;
      const novo = { ...item, [campo]: valor };
      const total = Number(novo.quantidade || 0)
        * Number(novo.valor_unitario || 0)
        * (1 - Number(novo.desconto_percentual || 0) / 100);
      return { ...novo, valor_total: Number(total.toFixed(2)) };
    }));
  };

  const novoId = () => (
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
  );

  const incluir = (tipo) => {
    setItens?.((atual) => [
      ...(Array.isArray(atual) ? atual : []),
      {
        id: `novo-${novoId()}`,
        produto_id: null,
        descricao: '',
        quantidade: 1,
        unidade: 'UN',
        valor_unitario: 0,
        desconto_percentual: 0,
        valor_total: 0,
        tipo,
      },
    ]);
  };

  const remover = (id) => {
    setItens?.((atual) => (Array.isArray(atual) ? atual : []).filter((item) => item.id !== id));
  };

  return (
    <div data-testid="itens-negociacao-grid" className="w-full h-full flex-1 min-h-0 min-w-0 flex flex-col gap-2">
      {GRUPOS_GRADE.map(({ tipo, titulo }) => {
        const lista = listaCompleta.filter((item) => (
          tipo === 'fabricacao' ? item?.tipo === 'fabricacao' : item?.tipo !== 'fabricacao'
        ));
        const totais = totalizarGrupo(lista);

        return (
          <section
            key={tipo}
            aria-label={titulo}
            data-grade-tipo={tipo}
            className="w-full h-full flex-1 min-h-[145px] min-w-0 rounded-lg border border-sky-200 bg-white flex flex-col overflow-hidden resize-y"
          >
            <div className="shrink-0 flex items-center justify-between gap-2 px-3 py-1.5 border-b border-sky-100 bg-sky-50/50">
              <h3 className="text-xs font-semibold text-slate-900">
                {titulo} <span className="font-normal text-slate-500">({lista.length})</span>
              </h3>
              {editavel && (
                <button
                  type="button"
                  data-incluir-tipo={tipo}
                  onClick={() => incluir(tipo)}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-sky-200 bg-white px-2.5 text-xs font-medium text-sky-800 hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden /> Incluir item
                </button>
              )}
            </div>

            <div className="flex-1 min-h-0 overflow-auto">
              <div className="min-w-[720px]">
                <div className="sticky top-0 z-10 grid grid-cols-[1fr_70px_64px_100px_70px_100px_32px] gap-2 px-3 py-1.5 bg-sky-50/80 text-[11px] font-semibold text-slate-600 border-b border-sky-100">
                  <span>Item</span>
                  <span>Qtd</span>
                  <span>Un</span>
                  <span>Valor un.</span>
                  <span>Desc %</span>
                  <span className="text-right">Total</span>
                  <span />
                </div>

                {!lista.length && (
                  <p className="px-3 py-4 text-xs text-slate-500">
                    Nenhum item neste grupo.{editavel ? ' Use Incluir item para começar.' : ''}
                  </p>
                )}

                {lista.map((item) => (
                  <React.Fragment key={item.id}>
                    <ItemNegociacaoLinha
                      item={item}
                      editavel={editavel}
                      permiteDesconto={permiteDesconto}
                      limiteDescontoSemAprovacao={limiteDescontoSemAprovacao}
                      alterar={alterar}
                      incluir={() => incluir(tipo)}
                      remover={remover}
                    />
                    {typeof renderSaldo === 'function' ? renderSaldo(item) : null}
                  </React.Fragment>
                ))}
              </div>
            </div>

            <div className="shrink-0 px-3 py-1.5 border-t border-sky-100 bg-slate-50/60 flex flex-wrap gap-x-4 text-xs text-slate-600">
              <span>Produtos: {formatCentral360Money(totais.produtos)}</span>
              <span>Desconto: {formatCentral360Money(totais.desconto)}</span>
              <span data-testid={`grade-total-${tipo}`} className="ml-auto font-semibold text-sky-700">
                Total: {formatCentral360Money(totais.total)}
              </span>
            </div>
          </section>
        );
      })}
    </div>
  );
}
