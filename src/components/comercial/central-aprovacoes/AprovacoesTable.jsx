import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertCircle, Clock, TrendingDown, ShieldCheck, Zap, CheckCircle2, XCircle } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { useWindow } from '@/components/lib/useWindow';
import AnalisePedidoAprovacao from '../AnalisePedidoAprovacao';

function formatarMoedaBRL(valor) {
  const num = Number(valor);
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
    Number.isFinite(num) ? num : 0
  );
}

function formatarDataSP(valor, incluirHora = false) {
  if (!valor) return '-';
  const dt = new Date(valor);
  if (Number.isNaN(dt.getTime())) return 'Data indisponível';
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'short',
    ...(incluirHora ? { timeStyle: 'short' } : {}),
  }).format(dt);
}

export default function AprovacoesTable({
  pendentes = [],
  historico = [],
  permitido = false,
  onAprovar,
  onNegar,
}) {
  const { toast } = useToast();
  const { openWindow } = useWindow();

  const listaPendentes = Array.isArray(pendentes) ? pendentes : [];
  const listaHistorico = Array.isArray(historico) ? historico : [];

  const abrirAnalise = (pedido, comFechamento) => {
    if (!permitido) {
      toast({
        title: 'Acesso restrito',
        description: 'Permissão de aprovação comercial necessária.',
        variant: 'destructive',
      });
      return;
    }
    openWindow(
      AnalisePedidoAprovacao,
      {
        pedido,
        onAprovar: (dados) =>
          onAprovar?.({ pedidoId: pedido.id, dados, executarFechamento: comFechamento }),
        onNegar: (comentarios) => {
          if (!String(comentarios || '').trim()) {
            toast({ title: '⚠️ Informe o motivo da negação', variant: 'destructive' });
            return;
          }
          onNegar?.({ pedidoId: pedido.id, comentarios: String(comentarios).trim() });
        },
        windowMode: true,
      },
      { title: `🔐 Análise: ${pedido.numero_pedido}`, width: 1400, height: 800 }
    );
  };

  return (
    <div data-testid="aprovacoes-table-container">
      <Card className="border-0 shadow-md">
        <CardHeader className="bg-orange-50 border-b">
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-orange-600" />
            Pedidos Pendentes de Aprovação de Desconto
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead>Pedido</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Valor Total</TableHead>
                <TableHead>Desconto Solicitado</TableHead>
                <TableHead>Margem Após Desconto</TableHead>
                <TableHead>Vendedor</TableHead>
                <TableHead>Data</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {listaPendentes.map((pedido) => {
                const margemRaw = Number(pedido.margem_aplicada_vendedor);
                const margem = Number.isFinite(margemRaw) ? margemRaw : 0;
                const descontoRaw = Number(pedido.desconto_solicitado_percentual);
                const desconto = Number.isFinite(descontoRaw) ? descontoRaw : 0;
                const corMargem =
                  margem < 5 ? 'text-red-600' : margem < 10 ? 'text-yellow-600' : 'text-green-600';
                return (
                  <TableRow key={pedido.id} className="hover:bg-slate-50" data-testid={`row-pendente-${pedido.id}`}>
                    <TableCell className="font-semibold">{pedido.numero_pedido}</TableCell>
                    <TableCell>{pedido.cliente_nome}</TableCell>
                    <TableCell className="font-bold">{formatarMoedaBRL(pedido.valor_total)}</TableCell>
                    <TableCell>
                      <Badge className="bg-orange-100 text-orange-700">
                        <TrendingDown className="w-3 h-3 mr-1" />
                        {desconto}%
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className={`font-bold ${corMargem}`}>{margem.toFixed(2)}%</span>
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">{pedido.vendedor || '-'}</TableCell>
                    <TableCell className="text-sm">{formatarDataSP(pedido.created_date, false)}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          data-testid={`btn-analisar-${pedido.id}`}
                          onClick={() => abrirAnalise(pedido, false)}
                          disabled={!permitido}
                          className="inline-flex items-center gap-1 rounded-md bg-orange-600 hover:bg-orange-700 disabled:opacity-50 px-3 py-1.5 text-xs font-medium text-white"
                        >
                          <ShieldCheck className="w-4 h-4" /> Analisar
                        </button>
                        <button
                          type="button"
                          data-testid={`btn-aprovar-fechar-${pedido.id}`}
                          onClick={() => abrirAnalise(pedido, true)}
                          disabled={!permitido}
                          title="Aprovar e Fechar Pedido Automaticamente"
                          className="inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 disabled:opacity-50 px-3 py-1.5 text-xs font-medium text-white"
                        >
                          <Zap className="w-4 h-4" /> Aprovar + Fechar
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          {listaPendentes.length === 0 && (
            <div className="text-center py-12 text-slate-500" data-testid="pendentes-vazio">
              <Clock className="w-16 h-16 mx-auto mb-4 opacity-30" />
              <p>Nenhum pedido pendente de aprovação de desconto</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-0 shadow-md mt-6">
        <CardHeader className="bg-slate-50 border-b">
          <CardTitle>Histórico de Aprovações de Desconto</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead>Pedido</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Desconto</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Aprovador</TableHead>
                <TableHead>Data</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {listaHistorico.slice(0, 20).map((pedido) => (
                <TableRow key={pedido.id} className="hover:bg-slate-50" data-testid={`row-historico-${pedido.id}`}>
                  <TableCell className="font-semibold">{pedido.numero_pedido}</TableCell>
                  <TableCell>{pedido.cliente_nome}</TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {pedido.desconto_aprovado_percentual || pedido.desconto_solicitado_percentual || 0}%
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {pedido.status_aprovacao === 'aprovado' ? (
                      <Badge className="bg-green-100 text-green-700">
                        <CheckCircle2 className="w-3 h-3 mr-1" /> Aprovado
                      </Badge>
                    ) : (
                      <Badge className="bg-red-100 text-red-700">
                        <XCircle className="w-3 h-3 mr-1" /> Negado
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-slate-600">{pedido.usuario_aprovador_id || '-'}</TableCell>
                  <TableCell className="text-sm">{formatarDataSP(pedido.data_aprovacao, true)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {listaHistorico.length === 0 && (
            <div className="text-center py-12 text-slate-500" data-testid="historico-vazio">
              <ShieldCheck className="w-16 h-16 mx-auto mb-4 opacity-30" />
              <p>Nenhuma aprovação registrada</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
