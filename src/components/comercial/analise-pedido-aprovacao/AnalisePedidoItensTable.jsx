import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Package, TrendingUp, TrendingDown, Box, AlertCircle } from 'lucide-react';

function formatarMoedaBRL(valor) {
  const num = Number(valor);
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
    Number.isFinite(num) ? num : 0
  );
}

export default function AnalisePedidoItensTable({
  todosItens = [],
  descontosItens = {},
  calcularValoresItem,
  handleDescontoItemChange,
}) {
  const lista = Array.isArray(todosItens) ? todosItens : [];

  return (
    <Card className="w-full" data-testid="analise-itens-table-card">
      <CardContent className="p-4">
        <h3 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
          <Package className="w-5 h-5" />
          Itens do Pedido ({lista.length})
        </h3>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-100">
                <TableHead>Tipo</TableHead>
                <TableHead>Descrição</TableHead>
                <TableHead>Qtd</TableHead>
                <TableHead>Estoque</TableHead>
                <TableHead>Preço Unit.</TableHead>
                <TableHead>Custo Unit.</TableHead>
                <TableHead>Valor Bruto</TableHead>
                <TableHead>Desc. %</TableHead>
                <TableHead>Desc. R$</TableHead>
                <TableHead>Valor Líq.</TableHead>
                <TableHead>Markup</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lista.map((item) => {
                const valores = calcularValoresItem(item);
                const descontoAtual = descontosItens[item.id_interno] || {
                  percentual: item.desconto_percentual || 0,
                  valor: item.desconto_valor || 0,
                };
                const corMarkup =
                  valores.markup < 5
                    ? 'text-red-600'
                    : valores.markup < 10
                      ? 'text-yellow-600'
                      : 'text-green-600';
                return (
                  <TableRow key={item.id_interno} className="hover:bg-slate-50" data-testid={`analise-item-${item.id_interno}`}>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {item.tipo}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-xs truncate">
                      {item.descricao || item.produto_descricao || '-'}
                    </TableCell>
                    <TableCell>{item.quantidade || 1}</TableCell>
                    <TableCell>
                      {item.tipo === 'Revenda' ? (
                        valores.estoque.disponivel ? (
                          <Badge className="bg-green-100 text-green-700 text-xs">
                            <Box className="w-3 h-3 mr-1" />
                            {valores.estoque.estoque}
                          </Badge>
                        ) : (
                          <Badge className="bg-red-100 text-red-700 text-xs">
                            <AlertCircle className="w-3 h-3 mr-1" />
                            Falta {valores.estoque.falta}
                          </Badge>
                        )
                      ) : (
                        <Badge variant="outline" className="text-xs">
                          Produção
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>{formatarMoedaBRL(item.preco_unitario || item.valor_unitario)}</TableCell>
                    <TableCell className="text-slate-600">{formatarMoedaBRL(valores.custoUnitario)}</TableCell>
                    <TableCell className="font-semibold">{formatarMoedaBRL(valores.valorBruto)}</TableCell>
                    <TableCell>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        data-testid={`input-item-perc-${item.id_interno}`}
                        className="w-20 h-8 rounded border border-slate-300 bg-white px-2 text-xs"
                        defaultValue={descontoAtual.percentual}
                        onChange={(e) =>
                          handleDescontoItemChange?.(item.id_interno, 'percentual', e.target.value)
                        }
                        placeholder="0"
                      />
                    </TableCell>
                    <TableCell>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        data-testid={`input-item-valor-${item.id_interno}`}
                        className="w-24 h-8 rounded border border-slate-300 bg-white px-2 text-xs"
                        defaultValue={descontoAtual.valor}
                        onChange={(e) =>
                          handleDescontoItemChange?.(item.id_interno, 'valor', e.target.value)
                        }
                        placeholder="0.00"
                      />
                    </TableCell>
                    <TableCell className="font-bold text-green-600">
                      {formatarMoedaBRL(valores.valorLiquido)}
                    </TableCell>
                    <TableCell>
                      <span className={`font-bold ${corMarkup} flex items-center gap-1`}>
                        {valores.markup >= 0 ? (
                          <TrendingUp className="w-4 h-4" />
                        ) : (
                          <TrendingDown className="w-4 h-4" />
                        )}
                        {Number(valores.markup || 0).toFixed(2)}%
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
