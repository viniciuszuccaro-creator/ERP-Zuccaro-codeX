import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, Copy, Calculator, Sparkles } from 'lucide-react';
import { PreviewConversao } from '@/components/lib/CalculadoraUnidades';

function formatarMoedaBRL(valor) {
  const num = Number(valor);
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
    Number.isFinite(num) ? num : 0
  );
}

/**
 * Card de busca e seleção de produto de revenda
 * Extraído de ItensRevendaTab.jsx
 */
export default function ItensRevendaBuscaCard({
  search = '',
  setSearch,
  produtosFiltrados = [],
  selecionarProduto,
  copiarUltimoPedido,
  formData = {},
  produtoSelecionado,
  quantidade = 1,
  setQuantidade,
  unidadeVenda = 'UN',
  setUnidadeVenda,
  descontoItem = 0,
  setDescontoItem,
  opcoesUnidade = ['UN', 'KG', 'MT', 'PÇ', 'TON'],
  adicionarItem,
  sugerirQuantidadeIA,
}) {
  const listaFiltrada = Array.isArray(produtosFiltrados) ? produtosFiltrados : [];
  const unidades = Array.isArray(opcoesUnidade) ? opcoesUnidade : ['UN'];
  const valorCalculado =
    (Number(produtoSelecionado?.preco_venda) || 0) *
    (Number(quantidade) || 0) *
    (1 - (Number(descontoItem) || 0) / 100);

  return (
    <Card className="border-2 border-blue-300 bg-blue-50 w-full" data-testid="itens-revenda-busca-card">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Plus className="w-5 h-5" />
          Adicionar Produto de Revenda
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              data-testid="revenda-busca-input"
              placeholder="Buscar produto por código ou nome..."
              value={search}
              onChange={(e) => setSearch?.(e.target.value)}
              className="w-full h-10 rounded-md border border-slate-300 bg-white pl-10 pr-3 text-sm"
            />
          </div>
          <button
            type="button"
            data-testid="btn-copiar-ultimo-pedido"
            onClick={copiarUltimoPedido}
            disabled={!formData?.cliente_id}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Copy className="w-4 h-4" />
            Copiar Último Pedido
          </button>
        </div>

        {search && listaFiltrada.length > 0 && (
          <div className="max-h-48 overflow-y-auto border rounded-lg bg-white" data-testid="revenda-resultados-busca">
            {listaFiltrada.slice(0, 10).map((produto) => (
              <div
                key={produto.id}
                data-testid={`revenda-opcao-${produto.id}`}
                onClick={() => selecionarProduto?.(produto)}
                className="p-3 hover:bg-blue-50 cursor-pointer border-b last:border-0"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm">{produto.descricao}</p>
                    <p className="text-xs text-slate-600">
                      SKU: {produto.codigo} • Estoque: {produto.estoque_disponivel || 0} KG
                    </p>
                    {produto.eh_bitola && (
                      <Badge className="mt-1 text-xs bg-purple-100 text-purple-700">
                        Bitola {produto.bitola_diametro_mm}mm
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm font-bold text-green-600">
                    {formatarMoedaBRL(produto.preco_venda)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {produtoSelecionado && (
          <div className="bg-white border-2 border-blue-600 rounded-lg p-4" data-testid="revenda-produto-selecionado">
            <div className="flex items-center justify-between mb-3">
              <p className="font-semibold">{produtoSelecionado.descricao}</p>
              <button
                type="button"
                data-testid="btn-ia-sugestao-qtd"
                onClick={sugerirQuantidadeIA}
                disabled={!formData?.cliente_id}
                className="inline-flex items-center gap-1 rounded-md border border-purple-300 bg-white px-3 py-1 text-xs font-medium text-purple-600 hover:bg-purple-50 disabled:opacity-50"
              >
                <Sparkles className="w-3 h-3" />
                IA Sugestão
              </button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label htmlFor="revenda-qtd" className="block text-xs font-medium text-slate-700">
                  Quantidade
                </label>
                <input
                  id="revenda-qtd"
                  type="number"
                  min="0.01"
                  step="0.01"
                  data-testid="revenda-input-qtd"
                  value={quantidade}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    if (Number.isFinite(num) && num >= 0.01) setQuantidade?.(num);
                  }}
                  className="mt-1 w-full h-9 rounded-md border border-slate-300 bg-white px-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="revenda-unidade" className="block text-xs font-medium text-slate-700 flex items-center gap-1">
                  <Calculator className="w-3 h-3" />
                  Vender Por
                </label>
                <select
                  id="revenda-unidade"
                  data-testid="revenda-select-unidade"
                  value={unidadeVenda}
                  onChange={(e) => setUnidadeVenda?.(e.target.value)}
                  className="mt-1 w-full h-9 rounded-md border border-slate-300 bg-white px-2 text-sm"
                >
                  {unidades.map((un) => (
                    <option key={un} value={un}>
                      {un === 'PÇ'
                        ? 'Peça'
                        : un === 'MT'
                          ? 'Metro'
                          : un === 'KG'
                            ? 'Quilograma'
                            : un === 'TON'
                              ? 'Tonelada'
                              : un}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="revenda-desc" className="block text-xs font-medium text-slate-700">
                  Desconto (%)
                </label>
                <input
                  id="revenda-desc"
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  data-testid="revenda-input-desconto"
                  value={descontoItem}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    if (Number.isFinite(num) && num >= 0 && num <= 100) setDescontoItem?.(num);
                  }}
                  className="mt-1 w-full h-9 rounded-md border border-slate-300 bg-white px-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="revenda-total-preview" className="block text-xs font-medium text-slate-700">
                  Valor Total
                </label>
                <input
                  id="revenda-total-preview"
                  type="text"
                  data-testid="revenda-total-preview"
                  value={formatarMoedaBRL(valorCalculado)}
                  disabled
                  className="mt-1 w-full h-9 rounded-md border border-slate-300 bg-slate-50 px-2 text-sm font-bold text-green-600"
                />
              </div>
            </div>
            <PreviewConversao
              quantidade={quantidade}
              unidadeOrigem={unidadeVenda}
              produto={produtoSelecionado}
            />
            <button
              type="button"
              data-testid="btn-adicionar-revenda"
              onClick={adicionarItem}
              className="w-full mt-3 inline-flex items-center justify-center gap-2 rounded-md bg-blue-600 hover:bg-blue-700 py-2 px-4 text-sm font-medium text-white"
            >
              <Plus className="w-4 h-4" />
              Adicionar ao Pedido
            </button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
