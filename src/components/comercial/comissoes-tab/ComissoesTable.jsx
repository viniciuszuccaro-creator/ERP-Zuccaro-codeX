import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { User, FileText, CheckCircle2, XCircle, DollarSign, Printer } from 'lucide-react';
import { ImprimirComissao } from '@/components/lib/ImprimirComissao';
import { useWindow } from '@/components/lib/useWindow';
import usePermissions from '@/components/lib/usePermissions';
import DetalhesComissao from '../DetalhesComissao';

const statusColors = {
  Pendente: 'bg-yellow-100 text-yellow-700',
  Aprovada: 'bg-green-100 text-green-700',
  Paga: 'bg-blue-100 text-blue-700',
  Cancelada: 'bg-red-100 text-red-700',
};

function formatarMoedaBRL(valor) {
  const num = Number(valor);
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
    Number.isFinite(num) ? num : 0
  );
}

function formatarDataSP(valor) {
  if (!valor) return '-';
  const str = String(valor).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const [y, m, d] = str.split('-');
    return `${d}/${m}/${y}`;
  }
  const dt = new Date(str);
  if (Number.isNaN(dt.getTime())) return 'Data indisponível';
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'short',
  }).format(dt);
}

/**
 * Tabela de comissões + ações (extraído de ComissoesTab)
 */
export default function ComissoesTable({
  comissoes = [],
  onAprovar,
  onRecusar,
  onPagar,
  empresas = [],
  pedidos = [],
}) {
  const { openWindow } = useWindow();
  const { hasPermission, isLoading: loadingPerm } = usePermissions();
  const lista = Array.isArray(comissoes) ? comissoes : [];

  const podeExportar = !loadingPerm && hasPermission('Comercial', 'Comissao', 'exportar');
  const podeVisualizar = !loadingPerm && hasPermission('Comercial', 'Comissao', 'visualizar');
  const podeAprovar = !loadingPerm && hasPermission('Comercial', 'Comissao', 'aprovar');
  const podeRejeitar = !loadingPerm && hasPermission('Comercial', 'Comissao', 'rejeitar');
  const podePagar = !loadingPerm && hasPermission('Comercial', 'Comissao', 'pagar');

  return (
    <Card className="border-0 shadow-md w-full" data-testid="comissoes-table-card">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead>Vendedor</TableHead>
                <TableHead>Período/Pedido</TableHead>
                <TableHead>Data Venda</TableHead>
                <TableHead>Valor Venda</TableHead>
                <TableHead>%</TableHead>
                <TableHead>Comissão</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lista.map((comissao) => (
                <TableRow
                  key={comissao.id}
                  className="hover:bg-slate-50"
                  data-testid={`comissao-row-${comissao.id}`}
                >
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-slate-400" />
                      {comissao.vendedor || '-'}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">{comissao.numero_pedido || '-'}</TableCell>
                  <TableCell>{formatarDataSP(comissao.data_venda)}</TableCell>
                  <TableCell className="font-semibold">
                    {formatarMoedaBRL(comissao.valor_venda)}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{Number(comissao.percentual_comissao) || 0}%</Badge>
                  </TableCell>
                  <TableCell className="font-bold text-green-600">
                    {formatarMoedaBRL(comissao.valor_comissao)}
                  </TableCell>
                  <TableCell>
                    <Badge className={statusColors[comissao.status] || 'bg-slate-100 text-slate-700'}>
                      {comissao.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        disabled={!podeExportar}
                        onClick={() => {
                          if (!podeExportar) return;
                          const empresa = empresas?.find((e) => e.id === comissao.empresa_id);
                          ImprimirComissao({ comissao, empresa, pedidos });
                        }}
                        title="Imprimir Comissão"
                        className="p-1.5 rounded text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={!podeVisualizar}
                        onClick={() => {
                          if (!podeVisualizar) return;
                          openWindow(
                            DetalhesComissao,
                            { comissao, windowMode: true },
                            {
                              title: `💰 ${comissao.vendedor} - ${comissao.numero_pedido}`,
                              width: 800,
                              height: 600,
                            }
                          );
                        }}
                        title="Ver detalhes"
                        className="p-1.5 rounded text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                      >
                        <FileText className="w-4 h-4" />
                      </button>
                      {comissao.status === 'Pendente' && (
                        <>
                          <button
                            type="button"
                            disabled={!podeAprovar}
                            onClick={() => podeAprovar && onAprovar?.(comissao)}
                            title="Aprovar"
                            className="p-1.5 rounded text-green-600 hover:text-green-700 hover:bg-green-50 disabled:opacity-40"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={!podeRejeitar}
                            onClick={() => podeRejeitar && onRecusar?.(comissao)}
                            title="Recusar"
                            className="p-1.5 rounded text-red-600 hover:text-red-700 hover:bg-red-50 disabled:opacity-40"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      {comissao.status === 'Aprovada' && (
                        <button
                          type="button"
                          disabled={!podePagar}
                          onClick={() => podePagar && onPagar?.(comissao)}
                          title="Gerar Pagamento"
                          className="p-1.5 rounded text-blue-600 hover:text-blue-700 hover:bg-blue-50 disabled:opacity-40"
                        >
                          <DollarSign className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {lista.length === 0 && (
          <div className="text-center py-12 text-slate-500" data-testid="comissoes-tabela-vazia">
            <DollarSign className="w-16 h-16 mx-auto mb-4 opacity-30" />
            <p>Nenhuma comissão encontrada</p>
            <p className="text-sm mt-2">
              Use &quot;Calcular Comissões&quot; para gerar automaticamente
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
