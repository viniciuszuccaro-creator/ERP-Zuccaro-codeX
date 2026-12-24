import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Trash2, Package, ChevronRight } from 'lucide-react';

function formatarMoedaBRL(valor) {
  const num = Number(valor);
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
    Number.isFinite(num) ? num : 0
  );
}

/**
 * Tabela de itens de revenda adicionados ao pedido + navegação
 * Extraído de ItensRevendaTab.jsx
 */
export default function ItensRevendaTabela({
  itensRevenda = [],
  removerItem,
  onNext,
}) {
  const lista = Array.isArray(itensRevenda) ? itensRevenda : [];

  return (
    <div className="space-y-4" data-testid="itens-revenda-tabela-container">
      <Card>
        <CardHeader className="bg-slate-50 border-b">
          <CardTitle className="text-base">Itens Adicionados ({lista.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {lista.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead>SKU</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Qtd Vendida</TableHead>
                  <TableHead>Unidade</TableHead>
                  <TableHead>Equiv. (KG)</TableHead>
                  <TableHead>Preço Unit</TableHead>
                  <TableHead>Desc %</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Margem</TableHead>
                  <TableHead className="text-center">Ação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lista.map((item, index) => {
                  const margem = Number(item.margem_percentual) || 0;
                  const kg = Number(item.quantidade_kg) || 0;
                  const descPerc = Number(item.desconto_item_percentual) || 0;
                  return (
                    <TableRow key={`${item.produto_id || 'item'}-${index}`} data-testid={`revenda-row-${index}`}>
                      <TableCell className="font-mono text-xs">{item.codigo_sku || '-'}</TableCell>
                      <TableCell>{item.descricao}</TableCell>
                      <TableCell>{item.quantidade}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{item.unidade_medida || 'UN'}</Badge>
                      </TableCell>
                      <TableCell className="font-semibold text-purple-600">
                        {kg.toFixed(2)} KG
                      </TableCell>
                      <TableCell>{formatarMoedaBRL(item.preco_unitario)}</TableCell>
                      <TableCell>
                        {descPerc > 0 && (
                          <Badge className="bg-orange-100 text-orange-700">
                            {descPerc.toFixed(1)}%
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="font-semibold text-green-600">
                        {formatarMoedaBRL(item.valor_item)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={
                            margem >= 20
                              ? 'bg-green-100 text-green-700'
                              : margem >= 10
                                ? 'bg-yellow-100 text-yellow-700'
                                : 'bg-red-100 text-red-700'
                          }
                        >
                          {margem.toFixed(1)}%
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <button
                          type="button"
                          data-testid={`btn-remover-revenda-${index}`}
                          onClick={() => removerItem?.(index)}
                          className="inline-flex items-center justify-center rounded-md p-2 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12 text-slate-500" data-testid="revenda-tabela-vazia">
              <Package className="w-16 h-16 mx-auto mb-4 opacity-30" />
              <p>Nenhum item de revenda adicionado</p>
              <p className="text-sm mt-1">Use a busca acima para adicionar produtos</p>
            </div>
          )}
        </CardContent>
      </Card>

      {lista.length > 0 && (
        <div className="flex justify-end">
          <button
            type="button"
            data-testid="btn-proximo-armado"
            onClick={onNext}
            className="inline-flex items-center gap-2 rounded-md bg-blue-600 hover:bg-blue-700 px-4 py-2 text-sm font-medium text-white"
          >
            Próximo: Armado Padrão
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
