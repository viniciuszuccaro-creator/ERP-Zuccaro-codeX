import React from 'react';
import { Factory, AlertTriangle, Package } from 'lucide-react';
import SeletorProdutosProducao from '../SeletorProdutosProducao';

export default function OPTabMateriaPrima({
  formData = {},
  produtosProducao = [],
  produtosInsuficientes = [],
  seletorProdutoAberto = false,
  setSeletorProdutoAberto,
  adicionarProduto,
  atualizarQuantidadeItem,
  removerItem,
  podeEditar = false,
}) {
  const itens = Array.isArray(formData.itens) ? formData.itens : [];
  const insuficientes = Array.isArray(produtosInsuficientes) ? produtosInsuficientes : [];

  return (
    <div className="space-y-4">
      <div role="note" className="rounded-lg border border-orange-300 bg-orange-50 p-4 flex gap-3">
        <Factory className="w-5 h-5 text-orange-600 shrink-0" />
        <div>
          <p className="font-semibold text-orange-900 mb-1">Seleção de Matéria-Prima</p>
          <p className="text-sm text-orange-700">
            Apenas produtos configurados como &quot;Matéria-Prima Produção&quot; aparecem aqui
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
          <p className="text-xs text-blue-700 mb-1">Produtos Disponíveis</p>
          <p className="text-2xl font-bold text-blue-900">{produtosProducao.length}</p>
        </div>
        <div className="rounded-lg border border-purple-200 bg-purple-50 p-4">
          <p className="text-xs text-purple-700 mb-1">Itens na OP</p>
          <p className="text-2xl font-bold text-purple-900">{itens.length}</p>
        </div>
        <div
          className={`rounded-lg border p-4 ${
            insuficientes.length > 0 ? 'border-red-300 bg-red-50' : 'border-green-300 bg-green-50'
          }`}
        >
          <p className={`text-xs mb-1 ${insuficientes.length > 0 ? 'text-red-700' : 'text-green-700'}`}>
            Status Estoque
          </p>
          <p
            data-testid="op-status-estoque"
            className={`text-2xl font-bold ${insuficientes.length > 0 ? 'text-red-900' : 'text-green-900'}`}
          >
            {insuficientes.length > 0 ? 'Crítico' : 'OK'}
          </p>
        </div>
      </div>

      {insuficientes.length > 0 && (
        <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 space-y-2">
          <p className="font-semibold text-red-900 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-600" />
            {insuficientes.length} produto(s) com estoque insuficiente:
          </p>
          {insuficientes.map((item, idx) => (
            <div key={idx} className="text-sm text-red-800 p-2 bg-white rounded border border-red-200">
              <p className="font-semibold">{item.produto}</p>
              <div className="flex gap-4 text-xs mt-1">
                <span>Necessário: {item.necessario}</span>
                <span>Disponível: {item.disponivel}</span>
                <span className="text-red-600 font-bold">Faltam: {Number(item.faltante).toFixed(2)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <button
        type="button"
        data-testid="btn-abrir-seletor-mp"
        disabled={!podeEditar}
        onClick={() => podeEditar && setSeletorProdutoAberto?.(true)}
        className="w-full inline-flex items-center justify-center rounded-md border-dashed border-2 border-blue-300 px-3 py-2 text-sm font-medium hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Package className="w-4 h-4 mr-2" /> Adicionar Matéria-Prima
      </button>

      {itens.length > 0 && (
        <section className="rounded-lg border border-slate-200 bg-white">
          <header className="bg-slate-50 border-b p-4">
            <h4 className="text-base font-semibold">Matéria-Prima Selecionada ({itens.length})</h4>
          </header>
          <div className="divide-y">
            {itens.map((item, idx) => {
              const estoqueInsuficiente = Number(item.quantidade) > Number(item.estoque_disponivel);
              return (
                <div key={item.produto_id ?? idx} className={`p-4 ${estoqueInsuficiente ? 'bg-red-50' : 'hover:bg-slate-50'}`}>
                  <div className="flex items-center gap-4">
                    <div className="flex-1">
                      <p className="font-semibold text-slate-900">{item.descricao}</p>
                      <p className="text-xs text-slate-600">SKU: {item.codigo}</p>
                    </div>
                    <div className="w-32">
                      <label className="block text-xs text-slate-700" htmlFor={`mp-qtd-${idx}`}>
                        Quantidade
                      </label>
                      <input
                        id={`mp-qtd-${idx}`}
                        type="number"
                        step="0.01"
                        min="0"
                        disabled={!podeEditar}
                        value={item.quantidade ?? 0}
                        onChange={(e) => atualizarQuantidadeItem?.(idx, e.target.value)}
                        className="w-full rounded-md border border-slate-300 px-2 py-1 text-sm disabled:bg-slate-100"
                      />
                    </div>
                    <div className="text-right min-w-[100px]">
                      <p className="text-xs text-slate-600">Disponível</p>
                      <p className={`font-bold ${estoqueInsuficiente ? 'text-red-600' : 'text-green-600'}`}>
                        {item.estoque_disponivel} {item.unidade}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!podeEditar}
                      onClick={() => podeEditar && removerItem?.(idx)}
                      className="text-red-600 px-2 py-1 hover:bg-red-50 rounded disabled:opacity-40"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {seletorProdutoAberto && (
        <section className="rounded-lg border border-blue-300 bg-blue-50">
          <header className="border-b bg-blue-100 p-4 flex justify-between items-center">
            <h4 className="text-base font-semibold">Selecionar Produtos de Produção</h4>
            <button
              type="button"
              onClick={() => setSeletorProdutoAberto?.(false)}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs"
            >
              Fechar
            </button>
          </header>
          <div className="p-4">
            <SeletorProdutosProducao onSelecionarProduto={adicionarProduto} />
          </div>
        </section>
      )}
    </div>
  );
}
