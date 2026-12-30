import React, { useCallback, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Copy, Link2, CheckCircle2, Loader2, AlertTriangle } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useUser } from "@/components/lib/UserContext";
import { pertenceAEmpresa } from "@/components/lib/financeiroTituloPolicy";
import useCobrancaOperationVersion from "./useCobrancaOperationVersion";
import { persistOperationalAudit } from "@/components/lib/uiAudit";
import { toast } from "sonner";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";

const sanitizeText = (value) => String(value || "")
  .replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, "")
  .replace(/javascript:\s*/gi, "")
  .trim();

const isSafeUrl = (value) => {
  try {
    const url = new URL(String(value || ""));
    return ["https:", "http:"].includes(url.protocol);
  } catch {
    return false;
  }
};

export default function GerarLinkPagamentoModal({ isOpen, onClose, contaReceber }) {
  const queryClient = useQueryClient();
  const [linkGerado, setLinkGerado] = useState(null);
  const { contextoCanonico, contextoValido, isLoading: contextoCarregando, createInContext, updateInContext } = useContextoVisual();
  const { user } = useUser();
  const { hasPermission, isLoading: permissoesCarregando } = usePermissions();
  const { groupId, empresaId } = contextoCanonico;
  const contextoPronto = Boolean(user?.id && contextoValido && groupId && empresaId && !contextoCarregando);
  const tituloNoEscopo = Boolean(contaReceber?.id && pertenceAEmpresa(contaReceber, groupId, empresaId));
  const podeGerarLink = hasPermission("Financeiro", "Contas a Receber", "editar")
    || hasPermission("Financeiro", "ContaReceber", "editar")
    || hasPermission("Financeiro", "Cobranca", "criar")
    || hasPermission("Financeiro", null, "editar");
  const bloqueado = !isOpen || !contextoPronto || !tituloNoEscopo || permissoesCarregando || !podeGerarLink;
  const limparResultado = useCallback(() => setLinkGerado(null), []);
  const operacaoAtual = useCobrancaOperationVersion(
    JSON.stringify([user?.id, groupId, empresaId, contaReceber?.id, bloqueado]),
    limparResultado,
  );
  const verificarOperacao = (/** @type {number} */ versao) => {
    if (versao !== operacaoAtual.current) throw new Error("A sessão ou empresa mudou durante a geração.");
  };


  const auditLinkPagamento = async (acao, sucesso, detalhes = {}) => {
    await persistOperationalAudit({
      acao,
      sucesso,
      detalhes,
      modulo: "Financeiro",
      entidade: "ContaReceber",
      registro_id: contaReceber?.id || null,
      descricao: `Link de pagamento: ${acao}`,
      empresa_id: empresaId,
      group_id: groupId,
    });
  };

  const withContext = (payload = {}) => ({
    ...payload,
    ...(groupId ? { group_id: groupId, grupo_id: groupId } : {}),
    ...(empresaId ? { empresa_id: empresaId } : {})
  });

  const gerarLinkMutation = useMutation({
    mutationFn: async (/** @type {number} */ versao) => {
      verificarOperacao(versao);
      if (!contaReceber?.id) {
        throw new Error("Título financeiro não informado.");
      }
      if (!isOpen || !contextoPronto || !tituloNoEscopo || permissoesCarregando) {
        throw new Error("Confirme a empresa ativa antes de gerar o link para este título.");
      }
      if (!podeGerarLink) {
        await auditLinkPagamento("bloqueado_sem_permissao", false, { permissao: "Financeiro.ContaReceber.editar" });
        throw new Error("Sem permissão para gerar link de pagamento.");
      }
      if (!Number.isFinite(valor) || valor <= 0) {
        throw new Error("Informe um título com valor válido para gerar o link.");
      }
      const confirmado = window.confirm("Gerar link de pagamento para este título? Esta ação será auditada.");
      if (!confirmado) {
        await auditLinkPagamento("cancelado_pelo_usuario", false, { valor: contaReceber?.valor || 0 });
        throw new Error("Geracao cancelada pelo usuario.");
      }

      const linkSimulado = `https://pag.erp-integra.com.br/pay/${encodeURIComponent(contaReceber.id)}`;
      if (!isSafeUrl(linkSimulado)) {
        throw new Error("Link de pagamento inválido.");
      }

      verificarOperacao(versao);
      const pagamento = await createInContext("PagamentoOmnichannel", withContext({
        origem_pagamento: "Link Pagamento",
        cliente_nome: sanitizeText(contaReceber.cliente || contaReceber.cliente_nome),
        cliente_cpf_cnpj: sanitizeText(contaReceber.cliente_cpf_cnpj),
        valor_bruto: Number(contaReceber.valor || contaReceber.valor_total || 0),
        valor_liquido: Number((contaReceber.valor || contaReceber.valor_total || 0) * 0.97),
        forma_pagamento: "PIX",
        status_transacao: "Pendente",
        status_conferencia: "Pendente",
        conta_receber_id: contaReceber.id,
        link_pagamento: linkSimulado,
        gateway_utilizado: "Asaas",
        data_transacao: new Date().toISOString()
      }));

      verificarOperacao(versao);
      await updateInContext("ContaReceber", contaReceber.id, withContext({
        url_fatura: linkSimulado,
        link_pagamento_gerado: linkSimulado,
        data_link_pagamento: new Date().toISOString(),
        status_cobranca: "gerada_simulada",
        forma_cobranca: "Link Pagamento",
        pagamento_omnichannel_id: pagamento?.id || null
      }));

      verificarOperacao(versao);
      await auditLinkPagamento("link_pagamento_gerado", true, {
        valor: Number(contaReceber.valor || contaReceber.valor_total || 0),
        pagamento_omnichannel_id: pagamento?.id || null,
        gateway: "Asaas"
      });

      return linkSimulado;
    },
    onSuccess: (link, versao) => {
      queryClient.invalidateQueries({ queryKey: ["contasReceber"] });
      queryClient.invalidateQueries({ queryKey: ["contas-receber"] });
      queryClient.invalidateQueries({ queryKey: ["pagamentos-omnichannel"] });
      if (versao !== operacaoAtual.current) return;
      setLinkGerado(link);
      toast.success("Link de pagamento gerado!");
    },
    onError: (error, versao) => {
      if (versao !== operacaoAtual.current) return;
      toast.error(error.message || "Erro ao gerar link de pagamento");
    }
  });

  const copiarLink = async () => {
    if (bloqueado || !linkGerado || !isSafeUrl(linkGerado)) return;
    const versao = operacaoAtual.current;
    try {
      await navigator.clipboard.writeText(linkGerado);
    } catch (error) {
      if (versao === operacaoAtual.current) toast.error("Não foi possível copiar o link.");
      return;
    }
    if (versao === operacaoAtual.current) toast.success("Link copiado!");
  };

  const cliente = sanitizeText(contaReceber?.cliente || contaReceber?.cliente_nome);
  const valor = Number(contaReceber?.valor || contaReceber?.valor_total || 0);
  const vencimento = contaReceber?.data_vencimento ? new Date(contaReceber.data_vencimento).toLocaleDateString("pt-BR") : "-";

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Gerar Link de Pagamento</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {!bloqueado && <Alert>
            <AlertDescription>
              <p className="font-semibold mb-2">Cliente: {cliente || "-"}</p>
              <p>Valor: R$ {valor.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</p>
              <p className="text-xs text-slate-500 mt-1">Vencimento: {vencimento}</p>
            </AlertDescription>
          </Alert>}

          {bloqueado && (
            <Alert className="border-amber-300 bg-amber-50">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <AlertDescription className="text-amber-900">
                {!contextoValido || !empresaId
                  ? "Selecione uma empresa do grupo antes de gerar cobrança."
                  : "Seu perfil não tem permissão para gerar link de pagamento."}
              </AlertDescription>
            </Alert>
          )}

          {!bloqueado && (!linkGerado ? (
            <Button
              onClick={() => gerarLinkMutation.mutate(operacaoAtual.current)}
              disabled={gerarLinkMutation.isPending || bloqueado}
              className="w-full bg-blue-600 hover:bg-blue-700"
              size="lg"
              data-action="gerar-link-pagamento"
              data-permission="Financeiro.ContaReceber.editar"
              data-context-required="group_id,empresa_id"
              data-sensitive="true"
            >
              {gerarLinkMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Gerando Link...
                </>
              ) : (
                <>
                  <Link2 className="w-4 h-4 mr-2" />
                  Gerar Link de Pagamento
                </>
              )}
            </Button>
          ) : (
            <div className="space-y-4">
              <Alert className="bg-green-50 border-green-200">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <AlertDescription className="text-green-900">
                  Link gerado com sucesso. Copie e envie ao cliente.
                </AlertDescription>
              </Alert>

              <div>
                <Label>Link de Pagamento</Label>
                <div className="flex gap-2 mt-2">
                  <Input value={linkGerado} readOnly className="font-mono text-sm" />
                  <Button onClick={copiarLink} variant="outline" title="Copiar link">
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <Alert className="border-blue-200 bg-blue-50">
                <AlertDescription className="text-sm text-blue-900">
                  <p className="font-semibold mb-1">Próximos passos:</p>
                  <ul className="text-xs space-y-1 ml-4 list-disc">
                    <li>Envie o link ao cliente via WhatsApp ou e-mail</li>
                    <li>Cliente paga via PIX ou cartao</li>
                    <li>Webhook baixa automaticamente quando integrado</li>
                    <li>Pagamento segue para Omnichannel para conciliacao</li>
                  </ul>
                </AlertDescription>
              </Alert>

              <Button onClick={onClose} className="w-full">Fechar</Button>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}