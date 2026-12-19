import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import useContextoVisual from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';
import { useToast } from '@/components/ui/use-toast';
import { useUser } from '@/components/lib/UserContext';
import { Clock, TrendingUp, TrendingDown, CheckCircle2, XCircle, Wallet } from 'lucide-react';
import {
  buildFinanceiroQueryScopeKey,
  invalidateCaixaOrdensLiquidacaoQueries,
  ORDENS_LIQUIDACAO_PENDENTES_LIST_LIMIT,
  resolveOrdensLiquidacaoCoverage,
  resolveOrdensLiquidacaoDetailState,
} from '@/components/financeiro/financeiroLaunchpadAccess';

export default function OrdensLiquidacaoPendentes() {
  const {
    filterInContext,
    empresaAtual,
    grupoAtual,
    updateInContext,
    contexto,
    estaNoGrupo,
  } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const { toast } = useToast();
  const { user } = useUser();
  const queryClient = useQueryClient();
  const [liquidacaoDialogOpen, setLiquidacaoDialogOpen] = useState(false);
  const [ordemSelecionada, setOrdemSelecionada] = useState(null);
  const [formaPagamentoLiquidacao, setFormaPagamentoLiquidacao] = useState("");
  const [observacoesLiquidacao, setObservacoesLiquidacao] = useState("");
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  // Prefixo de escopo: Empresa sem seleção não reutiliza a chave de Grupo (`g:`).
  const scopeKey = buildFinanceiroQueryScopeKey({ groupId, empresaId });
  const contextKey = `${contexto || 'n/a'}:${scopeKey}`;
  const contextoValido = (contexto === 'grupo' || estaNoGrupo)
    ? Boolean(groupId)
    : Boolean(groupId && empresaId);
  const podeReceber = hasPermission('Financeiro', 'ContaReceber', 'receber')
    || hasPermission('Financeiro', 'ContaReceber', 'baixar')
    || hasPermission('Financeiro', 'ContaReceber', 'liquidar');
  const podePagar = hasPermission('Financeiro', 'ContaPagar', 'pagar')
    || hasPermission('Financeiro', 'ContaPagar', 'baixar')
    || hasPermission('Financeiro', 'ContaPagar', 'liquidar');
  const podeLiquidar = podeReceber || podePagar;
  const podeLiquidarOrdem = (ordem) => (
    ordem?.tipo_operacao === 'Pagamento' ? podePagar : podeReceber
  );
  /** @param {{acao: string, ordem: Record<string, unknown> | null, descricao: string,
   * dadosAnteriores?: unknown, dadosNovos?: unknown, sucesso?: boolean}} options */
  const auditarOrdem = async ({ acao, ordem, descricao, dadosAnteriores, dadosNovos, sucesso = true }) => {
    try {
      await base44.entities.AuditLog.create({
        acao,
        modulo: 'Financeiro',
        entidade: 'CaixaOrdemLiquidacao',
        registro_id: ordem?.id || null,
        descricao,
        usuario_id: user?.id || null,
        usuario: user?.full_name || user?.email || 'Usuario local',
        empresa_id: ordem?.empresa_id || empresaId,
        group_id: ordem?.group_id || groupId,
        grupo_id: ordem?.grupo_id || ordem?.group_id || groupId,
        tipo_auditoria: sucesso ? 'operacional' : 'seguranca',
        dados_anteriores: dadosAnteriores,
        dados_novos: dadosNovos,
        sucesso,
        data_hora: new Date().toISOString()
      });
    } catch (error) {
      console.warn('Falha ao auditar ordem de liquidacao:', error);
    }
  };

  // Filtro Pendente no servidor: 100 liquidadas + 1 pendente não pode sumir na página.
  // Erro/consulta falha ≠ lista vazia (launchpad mostra —; detalhe não inventa “Nenhuma ordem”).
  const {
    data: ordensLiquidacao,
    isLoading,
    isError: ordensErro,
    isSuccess: ordensOk,
  } = useQuery({
    queryKey: ['caixa-ordens-liquidacao', contextKey, 'Pendente', ORDENS_LIQUIDACAO_PENDENTES_LIST_LIMIT],
    queryFn: () => filterInContext(
      'CaixaOrdemLiquidacao',
      { status: 'Pendente' },
      '-created_date',
      ORDENS_LIQUIDACAO_PENDENTES_LIST_LIMIT,
      'empresa_id',
      { persistSort: false },
    ),
    enabled: contextoValido,
  });

  const liquidarOrdemMutation = useMutation({
    /** @param {{ordemId: string | number, dados: {forma_pagamento: string, observacoes: string, usuario_id?: string | number}}} command */
    mutationFn: async ({ ordemId, dados }) => {
      const ordem = (Array.isArray(ordensLiquidacao) ? ordensLiquidacao : []).find(o => o.id === ordemId);
      if (!contextoValido || !podeLiquidarOrdem(ordem)) throw new Error("Sem contexto ou permissao para liquidar.");
      
      if (ordem.titulos_vinculados && ordem.titulos_vinculados.length > 0) {
        for (const titulo of ordem.titulos_vinculados) {
          if (ordem.tipo_operacao === 'Recebimento') {
            if (!podeReceber) throw new Error("Sem permissao para receber titulo.");
            await updateInContext('ContaReceber', titulo.titulo_id, {
              group_id: ordem.group_id || groupId,
              grupo_id: ordem.grupo_id || ordem.group_id || groupId,
              empresa_id: ordem.empresa_id || empresaId,
              status: 'Recebido',
              data_recebimento: new Date().toISOString(),
              valor_recebido: titulo.valor_titulo,
              forma_recebimento: dados.forma_pagamento
            });
          } else if (ordem.tipo_operacao === 'Pagamento') {
            if (!podePagar) throw new Error("Sem permissao para pagar titulo.");
            await updateInContext('ContaPagar', titulo.titulo_id, {
              group_id: ordem.group_id || groupId,
              grupo_id: ordem.grupo_id || ordem.group_id || groupId,
              empresa_id: ordem.empresa_id || empresaId,
              status: 'Pago',
              data_pagamento: new Date().toISOString(),
              valor_pago: titulo.valor_titulo,
              forma_pagamento: dados.forma_pagamento
            });
          }
        }
      }

      await updateInContext('CaixaOrdemLiquidacao', ordemId, {
        group_id: ordem.group_id || groupId,
        grupo_id: ordem.grupo_id || ordem.group_id || groupId,
        empresa_id: ordem.empresa_id || empresaId,
        status: "Liquidado",
        data_processamento: new Date().toISOString(),
        usuario_processou_id: dados.usuario_id,
        detalhes_processamento: {
          forma_pagamento: dados.forma_pagamento,
          observacoes: dados.observacoes,
          usuario: user?.full_name || user?.email
        }
      });
      return ordem;
    },
    onSuccess: async (ordem) => {
      await auditarOrdem({
        acao: 'Liquidacao',
        ordem,
        descricao: 'Ordem de liquidacao processada com baixa dos titulos vinculados.',
        dadosAnteriores: ordem,
        dadosNovos: { status: 'Liquidado', forma_pagamento: formaPagamentoLiquidacao, observacoes: observacoesLiquidacao }
      });
      invalidateCaixaOrdensLiquidacaoQueries(queryClient);
      queryClient.invalidateQueries({ queryKey: ['liquidacao'] });
      queryClient.invalidateQueries({ queryKey: ['contasReceber'] });
      queryClient.invalidateQueries({ queryKey: ['contasPagar'] });
      toast({ title: "✅ Liquidação realizada com sucesso!" });
      setLiquidacaoDialogOpen(false);
      setOrdemSelecionada(null);
      setFormaPagamentoLiquidacao("");
      setObservacoesLiquidacao("");
    }
  });

  const cancelarOrdemMutation = useMutation({
    mutationFn: async (ordemId) => {
      if (!contextoValido || !podeLiquidar) throw new Error("Sem contexto ou permissÃ£o para cancelar.");
      const ordem = (Array.isArray(ordensLiquidacao) ? ordensLiquidacao : []).find(o => o.id === ordemId);
      if (!ordem || (ordem.status !== 'Pendente' && ordem.status_ordem !== 'Pendente')) {
        throw new Error('Ordem fora da lista pendente visível.');
      }
      await updateInContext('CaixaOrdemLiquidacao', ordemId, {
        group_id: ordem?.group_id || groupId,
        grupo_id: ordem?.grupo_id || ordem?.group_id || groupId,
        empresa_id: ordem?.empresa_id || empresaId,
        status: "Cancelado",
        data_cancelamento: new Date().toISOString(),
        usuario_cancelou_id: user?.id || null,
        usuario_cancelou: user?.full_name || user?.email
      });
      return ordem;
    },
    onSuccess: async (ordem) => {
      await auditarOrdem({
        acao: 'Cancelamento',
        ordem,
        descricao: 'Ordem de liquidacao cancelada pelo usuario.',
        dadosAnteriores: ordem,
        dadosNovos: { status: 'Cancelado' }
      });
      invalidateCaixaOrdensLiquidacaoQueries(queryClient);
      toast({ title: "✅ Ordem cancelada" });
    }
  });

  const listaOrdens = Array.isArray(ordensLiquidacao) ? ordensLiquidacao : [];
  const ordensPendentes = listaOrdens.filter(
    (o) => o.status === 'Pendente' || o.status_ordem === 'Pendente',
  );
  const detalheEstado = resolveOrdensLiquidacaoDetailState({
    contextoValido,
    isLoading,
    isError: ordensErro,
    isSuccess: ordensOk,
    rows: listaOrdens,
  });
  const cobertura = resolveOrdensLiquidacaoCoverage({
    rowCount: ordensPendentes.length,
    listLimit: ORDENS_LIQUIDACAO_PENDENTES_LIST_LIMIT,
  });

  if (detalheEstado === 'loading') {
    return (
      <Card>
        <CardContent className="p-12 text-center text-slate-500">
          Carregando ordens...
        </CardContent>
      </Card>
    );
  }

  if (detalheEstado === 'unavailable') {
    return (
      <Card data-action="ordens-liquidacao-indisponivel">
        <CardHeader className="bg-orange-50 border-b">
          <CardTitle className="text-orange-900 flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Ordens Pendentes de Liquidação (—)
          </CardTitle>
        </CardHeader>
        <CardContent className="p-12 text-center text-slate-600">
          <p>Lista de liquidações pendentes indisponível.</p>
          <p className="text-sm text-slate-500 mt-2">Erro ou contexto ausente ≠ nenhuma ordem.</p>
        </CardContent>
      </Card>
    );
  }

  const handleLiquidar = (ordem) => {
    setOrdemSelecionada(ordem);
    setFormaPagamentoLiquidacao(ordem.forma_pagamento_pretendida || "");
    setLiquidacaoDialogOpen(true);
  };

  const confirmarLiquidacao = async () => {
    if (!formaPagamentoLiquidacao) {
      toast({ title: "⚠️ Selecione a forma de pagamento", variant: "destructive" });
      return;
    }

    if (!window.confirm('Confirmar liquidacao desta ordem e baixa dos titulos vinculados?')) {
      await auditarOrdem({
        acao: 'Cancelamento',
        ordem: ordemSelecionada,
        descricao: 'Usuario cancelou a confirmacao de liquidacao da ordem.',
        dadosNovos: { forma_pagamento: formaPagamentoLiquidacao, observacoes: observacoesLiquidacao },
        sucesso: false
      });
      return;
    }

    liquidarOrdemMutation.mutate({
      ordemId: ordemSelecionada.id,
      dados: {
        forma_pagamento: formaPagamentoLiquidacao,
        observacoes: observacoesLiquidacao,
        usuario_id: user?.id
      }
    });
  };

  return (
    <>
      <Card className="border-0 shadow-md">
        <CardHeader className="bg-orange-50 border-b">
          <CardTitle className="text-orange-900 flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Ordens Pendentes de Liquidação ({cobertura.titleCount})
            {cobertura.badge ? (
              <Badge variant="outline" className="ml-2 text-xs border-amber-300 text-amber-800" data-action="ordens-liquidacao-amostra">
                {cobertura.badge}
              </Badge>
            ) : null}
          </CardTitle>
          {cobertura.amostraLimitada ? (
            <p className="text-xs text-amber-800 mt-2" data-action="ordens-liquidacao-cobertura">
              Página no teto de {ORDENS_LIQUIDACAO_PENDENTES_LIST_LIMIT}: ranking/contagem são amostra — pode haver mais pendentes.
            </p>
          ) : null}
        </CardHeader>
        <CardContent className="p-0">
          <div className="max-h-[500px] overflow-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead>Data</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Origem</TableHead>
                  <TableHead>Títulos Vinculados</TableHead>
                  <TableHead>Valor Total</TableHead>
                  <TableHead>Forma</TableHead>
                  <TableHead>Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ordensPendentes.map(ordem => (
                  <TableRow key={ordem.id} className="hover:bg-slate-50">
                    <TableCell className="text-sm">{new Date(ordem.created_date).toLocaleDateString('pt-BR')}</TableCell>
                    <TableCell>
                      <Badge className={ordem.tipo_operacao === "Recebimento" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}>
                        {ordem.tipo_operacao === "Recebimento" ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
                        {ordem.tipo_operacao}
                      </Badge>
                    </TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{ordem.origem}</Badge></TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        {ordem.titulos_vinculados?.map((titulo, idx) => (
                          <div key={idx} className="text-xs">
                            <span className="font-semibold">{titulo.numero_titulo}</span>
                            <span className="text-slate-500"> • {titulo.cliente_fornecedor_nome}</span>
                          </div>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="font-bold text-base">R$ {(ordem.valor_total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</TableCell>
                    <TableCell><Badge className="bg-blue-100 text-blue-700">{ordem.forma_pagamento_pretendida}</Badge></TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button size="sm" disabled={!contextoValido || !podeLiquidar || liquidarOrdemMutation.isPending} onClick={() => handleLiquidar(ordem)} className="bg-emerald-600 hover:bg-emerald-700" data-action="OrdensLiquidacao.liquidar" data-permission="Financeiro.Caixa.baixar" data-context-required="true" data-sensitive>
                          <CheckCircle2 className="w-4 h-4 mr-1" />
                          Liquidar
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          onClick={() => {
                            if (!window.confirm('Cancelar esta ordem de liquidacao?')) {
                              auditarOrdem({ acao: 'Cancelamento', ordem, descricao: 'Usuario cancelou a confirmacao de cancelamento da ordem.', sucesso: false });
                              return;
                            }
                            cancelarOrdemMutation.mutate(ordem.id);
                          }}
                          className="border-red-300 text-red-600"
                          disabled={!contextoValido || !podeLiquidar || cancelarOrdemMutation.isPending}
                          data-action="OrdensLiquidacao.cancelar"
                          data-permission="Financeiro.Caixa.cancelar"
                          data-context-required="true"
                          data-sensitive
                        >
                          <XCircle className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {detalheEstado === 'empty' && (
            <div className="text-center py-12 text-slate-500" data-action="ordens-liquidacao-vazio">
              <Clock className="w-16 h-16 mx-auto mb-4 opacity-30" />
              <p>Nenhuma ordem pendente de liquidação</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog de Liquidação */}
      <Dialog open={liquidacaoDialogOpen} onOpenChange={setLiquidacaoDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wallet className="w-5 h-5 text-emerald-600" />
              Confirmar Liquidação
            </DialogTitle>
          </DialogHeader>

          {ordemSelecionada && (
            <div className="space-y-4">
              <Card className="bg-slate-50">
                <CardContent className="p-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs text-slate-600">Tipo</Label>
                      <p className="font-semibold">{ordemSelecionada.tipo_operacao}</p>
                    </div>
                    <div>
                      <Label className="text-xs text-slate-600">Origem</Label>
                      <p className="font-semibold">{ordemSelecionada.origem}</p>
                    </div>
                    <div>
                      <Label className="text-xs text-slate-600">Valor Total</Label>
                      <p className="text-xl font-bold text-emerald-600">
                        R$ {(ordemSelecionada.valor_total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                    <div>
                      <Label className="text-xs text-slate-600">Títulos Vinculados</Label>
                      <p className="font-semibold">{ordemSelecionada.titulos_vinculados?.length || 0}</p>
                    </div>
                  </div>

                  {ordemSelecionada.titulos_vinculados?.length > 0 && (
                    <div className="mt-4 pt-4 border-t">
                      <Label className="text-xs text-slate-600 mb-2 block">Títulos:</Label>
                      <div className="space-y-1">
                        {ordemSelecionada.titulos_vinculados.map((titulo, idx) => (
                          <div key={idx} className="flex justify-between text-sm">
                            <span>{titulo.numero_titulo} - {titulo.cliente_fornecedor_nome}</span>
                            <span className="font-semibold">R$ {(titulo.valor_titulo || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              <div className="space-y-4">
                <div>
                  <Label>Forma de Pagamento *</Label>
                  <Select value={formaPagamentoLiquidacao} onValueChange={setFormaPagamentoLiquidacao} disabled={!contextoValido || !podeLiquidar || liquidarOrdemMutation.isPending}>
                    <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Dinheiro">💵 Dinheiro</SelectItem>
                      <SelectItem value="Cartão Crédito">💳 Cartão Crédito</SelectItem>
                      <SelectItem value="Cartão Débito">💳 Cartão Débito</SelectItem>
                      <SelectItem value="PIX">⚡ PIX</SelectItem>
                      <SelectItem value="Boleto">📄 Boleto</SelectItem>
                      <SelectItem value="Transferência">🏦 Transferência</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Observações</Label>
                  <Textarea
                    value={observacoesLiquidacao}
                    onChange={(e) => setObservacoesLiquidacao(e.target.value)}
                    placeholder="Observações sobre a liquidação..."
                    rows={3}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => setLiquidacaoDialogOpen(false)} data-action="OrdensLiquidacao.dialog_cancelar">Cancelar</Button>
                <Button
                  className="bg-emerald-600 hover:bg-emerald-700"
                  onClick={confirmarLiquidacao}
                  disabled={!contextoValido || !podeLiquidar || liquidarOrdemMutation.isPending}
                  data-action="OrdensLiquidacao.confirmar_liquidacao"
                  data-permission="Financeiro.Caixa.baixar"
                  data-context-required="true"
                  data-sensitive
                >
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  {liquidarOrdemMutation.isPending ? "Liquidando..." : "Confirmar Liquidação"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
