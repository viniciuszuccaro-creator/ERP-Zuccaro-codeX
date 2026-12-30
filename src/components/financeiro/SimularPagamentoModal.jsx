import React, { useCallback, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Zap, CheckCircle2, X, CreditCard, QrCode } from "lucide-react";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { pertenceAEmpresa } from "@/components/lib/financeiroTituloPolicy";
import useCobrancaOperationVersion from "./useCobrancaOperationVersion";
import { useUser } from "@/components/lib/UserContext";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";

/**
 * ETAPA 4 - Simulador de Pagamento
 * Simula webhook de gateway para testar fluxo completo
 */
const formasSimuladas = new Set(["PIX", "Boleto", "Cartão Crédito", "Cartão Débito"]);

export default function SimularPagamentoModal({ isOpen, onClose, contaReceber }) {
  const { user } = useUser();
  const contexto = useContextoVisual();
  const { groupId, empresaId } = contexto.contextoCanonico;
  return <SimulacaoNoContexto key={JSON.stringify([user?.id, groupId, empresaId, contaReceber?.id])}
    {...{ isOpen, onClose, contaReceber, contexto, user }} />;
}

function SimulacaoNoContexto({ isOpen, onClose, contaReceber, contexto, user }) {
  const { contextoCanonico, contextoValido, isLoading: contextoCarregando, getInContext } = contexto;
  const { groupId, empresaId } = contextoCanonico;
  const { hasPermission, isLoading: permissoesCarregando } = usePermissions();
  const podeSimular = hasPermission("Financeiro", "ContaReceber", "simular_pagamento")
    || hasPermission("Financeiro", "Contas a Receber", "simular_pagamento");
  const podeBaixar = ["baixar", "receber", "liquidar"].some((acao) => hasPermission("Financeiro", "ContaReceber", acao));
  const contextoApto = Boolean(isOpen && user?.id && contextoValido && groupId && empresaId
    && !contextoCarregando && !permissoesCarregando && podeSimular && podeBaixar
    && contaReceber?.id && pertenceAEmpresa(contaReceber, groupId, empresaId));
  const podeEnviar = contextoApto && contaReceber.status_cobranca === "gerada_simulada"
    && ["Pendente", "Atrasado"].includes(contaReceber.status);

  const queryClient = useQueryClient();
  const [processando, setProcessando] = useState(false);
  const [pago, setPago] = useState(false);
  const [dadosSimulacao, setDadosSimulacao] = useState({
    forma_pagamento: formasSimuladas.has(contaReceber?.forma_cobranca) ? contaReceber.forma_cobranca : 'PIX',
    valor_pago: Number(contaReceber?.valor ?? contaReceber?.valor_total ?? 0),
    data_pagamento: new Date().toISOString().split('T')[0]
  });

  const limparResultado = useCallback(() => {
    setPago(false);
    setProcessando(false);
  }, []);
  const operacaoAtual = useCobrancaOperationVersion(
    JSON.stringify([user?.id, groupId, empresaId, contaReceber?.id, contextoApto]),
    limparResultado,
  );

  const simularPagamentoMutation = useMutation({
    scope: { id: JSON.stringify(["simular-pagamento", groupId, empresaId, contaReceber?.id]) },
    mutationFn: async (/** @type {number} */ versao) => {
      const verificarOperacao = () => {
        if (versao !== operacaoAtual.current) throw new Error("A sessão ou empresa mudou durante a simulação.");
      };
      verificarOperacao();
      if (!podeEnviar) throw new Error("Simulação indisponível para este título no contexto atual.");
      const valor = Number(dadosSimulacao.valor_pago);
      const data = dadosSimulacao.data_pagamento;
      const dataValidada = new Date(`${data}T00:00:00Z`);
      if (!Number.isFinite(valor) || valor <= 0 || !formasSimuladas.has(dadosSimulacao.forma_pagamento)
        || !/^\d{4}-\d{2}-\d{2}$/.test(data) || !Number.isFinite(dataValidada.getTime())
        || dataValidada.toISOString().slice(0, 10) !== data) {
        throw new Error("Confira a forma, o valor e a data do pagamento.");
      }
      setProcessando(true);
      const tituloAtual = await getInContext("ContaReceber", contaReceber.id);
      verificarOperacao();
      if (tituloAtual?.id !== contaReceber.id || !pertenceAEmpresa(tituloAtual, groupId, empresaId)
        || tituloAtual.status_cobranca !== "gerada_simulada" || !["Pendente", "Atrasado"].includes(tituloAtual.status)) {
        throw new Error("O título já mudou ou está fora do contexto ativo.");
      }

      const valorAtual = Number(tituloAtual.valor ?? tituloAtual.valor_total);
      const valorJaRecebido = Number(tituloAtual.valor_recebido ?? 0);
      const centavos = Math.round(valorAtual * 100);
      if (!Number.isSafeInteger(centavos) || centavos <= 0
        || valorAtual !== centavos / 100 || valor !== valorAtual || valorJaRecebido !== 0) {
        throw new Error("A simulação exige o valor integral atualizado e um título sem recebimento anterior.");
      }

      const simulacoesExistentes = await base44.entities.PagamentoOmnichannel.filter({
        group_id: groupId,
        empresa_id: empresaId,
        conta_receber_id: tituloAtual.id,
        origem_pagamento: "Simulação Manual",
      }, "-created_date", 1);
      verificarOperacao();
      if (!Array.isArray(simulacoesExistentes)) {
        throw new Error("Não foi possível verificar simulações anteriores.");
      }
      if (simulacoesExistentes.length > 0) {
        throw new Error("Já existe pagamento simulado para este título. Confira os registros antes de repetir.");
      }

      // 1. Criar Pagamento Omnichannel
      const pagamento = await base44.entities.PagamentoOmnichannel.create({
        group_id: groupId,
        empresa_id: empresaId,
        origem_pagamento: "Simulação Manual",
        id_cliente: tituloAtual.cliente_id,
        cliente_nome: tituloAtual.cliente,
        cliente_cpf_cnpj: tituloAtual.cliente_cpf_cnpj,
        valor_bruto: valor,
        valor_liquido: valor,
        forma_pagamento: dadosSimulacao.forma_pagamento,
        gateway_utilizado: tituloAtual.provedor_pagamento || 'Asaas',
        status_transacao: "Aprovado",
        status_conferencia: "Pendente",
        data_transacao: dadosSimulacao.data_pagamento,
        id_transacao_gateway: `sim_${Date.now()}`,
        conta_receber_id: tituloAtual.id,
        webhook_recebido: true,
        webhook_payload: {
          simulado: true,
          event: 'PAYMENT_RECEIVED',
          payment: {
            id: tituloAtual.id_cobranca_externa,
            status: 'RECEIVED',
            value: valor
          }
        }
      });

      verificarOperacao();
      // 2. Baixar Conta a Receber
      await base44.entities.ContaReceber.update(tituloAtual.id, {
        group_id: groupId,
        empresa_id: empresaId,
        status: 'Recebido',
        data_recebimento: dadosSimulacao.data_pagamento,
        valor_recebido: valor,
        forma_recebimento: dadosSimulacao.forma_pagamento,
        data_retorno_pagamento: new Date().toISOString(),
        status_cobranca: 'paga',
        webhook_status: 'pago'
      });

      verificarOperacao();
      // 3. Criar Ordem de Liquidação para Caixa
      await base44.entities.CaixaOrdemLiquidacao.create({
        group_id: groupId,
        empresa_id: empresaId,
        tipo_operacao: 'Recebimento',
        origem: 'Simulação Gateway',
        valor_total: valor,
        forma_pagamento_pretendida: dadosSimulacao.forma_pagamento,
        status: 'Pendente',
        titulos_vinculados: [{
          titulo_id: tituloAtual.id,
          numero_titulo: tituloAtual.numero_documento || tituloAtual.descricao,
          cliente_fornecedor_nome: tituloAtual.cliente,
          valor_titulo: valor,
          data_vencimento: tituloAtual.data_vencimento
        }],
        pagamento_omnichannel_id: pagamento.id,
        usuario_solicitante_id: user?.id
      });

      verificarOperacao();
      // 4. Criar Histórico Cliente
      if (tituloAtual.cliente_id) {
        await base44.entities.HistoricoCliente.create({
          group_id: groupId,
          empresa_id: empresaId,
          cliente_id: tituloAtual.cliente_id,
          cliente_nome: tituloAtual.cliente,
          modulo_origem: "Financeiro",
          referencia_id: tituloAtual.id,
          referencia_tipo: "ContaReceber",
          tipo_evento: "Recebimento",
          titulo_evento: `Recebimento via ${dadosSimulacao.forma_pagamento}`,
          descricao_detalhada: `Simulação de pagamento - R$ ${valor.toFixed(2)}`,
          usuario_responsavel: user?.full_name || "Sistema",
          data_evento: dadosSimulacao.data_pagamento,
          valor_relacionado: valor,
          resolvido: true
        });
      }

      verificarOperacao();
      // 5. Log de Cobrança
      await base44.entities.LogCobranca.create({
        group_id: groupId,
        empresa_id: empresaId,
        conta_receber_id: tituloAtual.id,
        tipo_operacao: "webhook_pagamento",
        provedor: tituloAtual.provedor_pagamento || "Simulação",
        data_hora: new Date().toISOString(),
        status_operacao: "simulado",
        mensagem: "Pagamento simulado manualmente",
        valor_operacao: valor,
        usuario_nome: user?.full_name || "Sistema"
      });

      return pagamento;
    },
    onSuccess: (_, versao) => {
      queryClient.invalidateQueries({ queryKey: ['contasReceber'] });
      queryClient.invalidateQueries({ queryKey: ['pagamentos-omnichannel'] });
      queryClient.invalidateQueries({ queryKey: ['caixa-ordens-liquidacao'] });
      queryClient.invalidateQueries({ queryKey: ['historico-cliente'] });
      if (versao !== operacaoAtual.current) return;
      setPago(true);
      setProcessando(false);
      toast.success("✅ Pagamento simulado com sucesso!");
    },
    onError: (error, versao) => {
      if (versao !== operacaoAtual.current) return;
      setProcessando(false);
      toast.error("Erro ao simular pagamento: " + error.message);
    }
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader className="bg-gradient-to-r from-green-50 to-emerald-50 border-b">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-green-600" />
              Simular Pagamento (Webhook Gateway)
            </CardTitle>
            <Button variant="ghost" size="icon" onClick={onClose} aria-label="Fechar simulação de pagamento">
              <X className="w-4 h-4" aria-hidden />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6 pt-6">
          {(!contextoApto || (!pago && !podeEnviar)) ? (
            <Alert><AlertDescription>Simulação indisponível para este título no contexto atual.</AlertDescription></Alert>
          ) : !pago ? (
            <>
              {/* INFO CONTA */}
              <Card className="bg-slate-50 border-slate-200">
                <CardContent className="p-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs text-slate-600">Cliente</Label>
                      <p className="font-semibold">{contaReceber?.cliente}</p>
                    </div>
                    <div>
                      <Label className="text-xs text-slate-600">Vencimento</Label>
                      <p className="font-semibold">
                        {new Date(contaReceber?.data_vencimento).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                    <div>
                      <Label className="text-xs text-slate-600">Valor Original</Label>
                      <p className="text-xl font-bold text-green-600">
                        R$ {(contaReceber?.valor || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                    <div>
                      <Label className="text-xs text-slate-600">Cobrança</Label>
                      <Badge className="bg-blue-100 text-blue-700">
                        {contaReceber?.forma_cobranca === 'PIX' ? (
                          <QrCode className="w-3 h-3 mr-1" />
                        ) : (
                          <CreditCard className="w-3 h-3 mr-1" />
                        )}
                        {contaReceber?.forma_cobranca}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* FORMULÁRIO SIMULAÇÃO */}
              <Alert className="border-blue-300 bg-blue-50">
                <AlertDescription className="text-sm text-blue-900">
                  <strong>ℹ️ Modo Simulação:</strong> Esta ação simula um webhook do gateway de pagamento,
                  criando o recebimento integral do título e os registros relacionados.
                </AlertDescription>
              </Alert>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="simularpagamento-forma-de-pagamento">Forma de Pagamento *</Label>
                    <Select 
                      value={dadosSimulacao.forma_pagamento}
                      onValueChange={(v) => setDadosSimulacao({...dadosSimulacao, forma_pagamento: v})}
                    >
                      <SelectTrigger id="simularpagamento-forma-de-pagamento">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PIX">PIX</SelectItem>
                        <SelectItem value="Boleto">Boleto</SelectItem>
                        <SelectItem value="Cartão Crédito">Cartão Crédito</SelectItem>
                        <SelectItem value="Cartão Débito">Cartão Débito</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="simularpagamento-valor-pago">Valor Pago *</Label>
                    <Input id="simularpagamento-valor-pago"
                      type="number" inputMode="decimal"
                      step="0.01"
                      value={dadosSimulacao.valor_pago}
                      readOnly
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="simularpagamento-data-do-pagamento">Data do Pagamento *</Label>
                  <Input id="simularpagamento-data-do-pagamento"
                    type="date"
                    value={dadosSimulacao.data_pagamento}
                    onChange={(e) => setDadosSimulacao({
                      ...dadosSimulacao, 
                      data_pagamento: e.target.value
                    })}
                  />
                </div>
              </div>

              {/* AÇÕES */}
              <div className="flex gap-3 pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={onClose}
                  className="flex-1"
                >
                  Cancelar
                </Button>
                <Button
                  onClick={() => simularPagamentoMutation.mutate(operacaoAtual.current)}
                  className="flex-1 bg-green-600 hover:bg-green-700"
                  disabled={processando || simularPagamentoMutation.isPending}
                >
                  <Zap className="w-4 h-4 mr-2" />
                  {processando ? "Processando..." : "Simular Pagamento"}
                </Button>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <Alert className="border-green-400 bg-green-50">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
                <AlertDescription className="text-green-900">
                  <strong className="text-base">✅ Pagamento Simulado com Sucesso!</strong>
                  <div className="mt-3 space-y-2 text-sm">
                    <p>✓ PagamentoOmnichannel criado</p>
                    <p>✓ Conta a Receber baixada (status: Recebido)</p>
                    <p>✓ Ordem de Liquidação criada para Caixa</p>
                    <p>✓ Histórico do Cliente atualizado</p>
                    <p>✓ Log de Cobrança registrado</p>
                  </div>
                </AlertDescription>
              </Alert>

              <Card className="bg-slate-50">
                <CardContent className="p-4">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <Label className="text-xs text-slate-600">Forma Pagamento</Label>
                      <p className="font-semibold">{dadosSimulacao.forma_pagamento}</p>
                    </div>
                    <div>
                      <Label className="text-xs text-slate-600">Valor Pago</Label>
                      <p className="text-lg font-bold text-green-600">
                        R$ {dadosSimulacao.valor_pago.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                    <div className="col-span-2">
                      <Label className="text-xs text-slate-600">Data Pagamento</Label>
                      <p className="font-semibold">
                        {new Date(dadosSimulacao.data_pagamento).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Button
                onClick={onClose}
                className="w-full bg-blue-600 hover:bg-blue-700"
              >
                Fechar
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
