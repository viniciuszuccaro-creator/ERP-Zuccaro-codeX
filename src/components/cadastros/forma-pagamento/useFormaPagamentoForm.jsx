import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { sanitizeOnWrite } from "@/components/lib/sanitizeOnWrite";
import { toast } from "sonner";

export const TIPOS_PAGAMENTO = [
  "Dinheiro",
  "PIX",
  "Boleto",
  "Cartão Crédito",
  "Cartão Débito",
  "Transferência",
  "Cheque",
  "Crédito em Conta",
  "Fidelidade/Cashback",
  "Outro",
];

export const ICONES = [
  { icon: "💵", label: "Dinheiro" },
  { icon: "⚡", label: "PIX" },
  { icon: "📄", label: "Boleto" },
  { icon: "💳", label: "Cartão" },
  { icon: "🏦", label: "Banco" },
  { icon: "📝", label: "Cheque" },
  { icon: "🎁", label: "Crédito" },
  { icon: "🏆", label: "Fidelidade" },
];

export const gerarConfiguracaoParcelas = (maxParcelas) => {
  const total = Math.min(36, Math.max(1, parseInt(maxParcelas, 10) || 1));
  const config = [];
  for (let i = 1; i <= total; i++) {
    config.push({
      numero_parcela: i,
      dias_vencimento: 30 * i,
      taxa_percentual: i === 1 ? 0 : 1.99,
    });
  }
  return config;
};

export default function useFormaPagamentoForm({
  formaPagamento,
  item,
  data,
  onSubmit,
  onSave,
  onClose,
} = {}) {
  const formaPagamentoNorm = formaPagamento || item || data || null;
  const [abaAtiva, setAbaAtiva] = useState("geral");
  const {
    empresaAtual,
    grupoAtual,
    contexto,
    filterInContext,
    carimbarContexto,
  } = useContextoVisual();
  const { hasPermission, canCreate, canEdit, isLoading: permLoading, user } = usePermissions();

  const contextoAtual = contexto || (empresaAtual?.id ? "empresa" : "grupo");
  const groupId =
    grupoAtual?.id ||
    empresaAtual?.group_id ||
    empresaAtual?.grupo_id ||
    formaPagamentoNorm?.group_id ||
    null;
  const empresaId = empresaAtual?.id || formaPagamentoNorm?.empresa_id || null;
  const userId = user?.id || null;
  const contextoValido = Boolean(empresaId || groupId);

  const podeCriar =
    hasPermission?.("Cadastros.FormaPagamento.criar") ||
    hasPermission?.("Financeiro.FormaPagamento.criar") ||
    canCreate?.("Cadastros", "FormaPagamento");
  const podeEditar =
    hasPermission?.("Cadastros.FormaPagamento.editar") ||
    hasPermission?.("Financeiro.FormaPagamento.editar") ||
    canEdit?.("Cadastros", "FormaPagamento");
  const podeSalvar = !permLoading && (formaPagamentoNorm?.id ? podeEditar : podeCriar);

  const { data: bancos = [] } = useQuery({
    queryKey: ["forma-pagamento", "bancos", userId, groupId, empresaId],
    queryFn: () => filterInContext("Banco", {}, "nome_banco", 200),
    enabled: contextoValido,
  });

  const { data: gateways = [] } = useQuery({
    queryKey: ["forma-pagamento", "gateways", userId, groupId, empresaId],
    queryFn: () => filterInContext("GatewayPagamento", { ativo: true }, "nome", 200),
    enabled: contextoValido,
  });

  const [formData, setFormData] = useState(() =>
    formaPagamentoNorm || {
      group_id: contextoAtual === "grupo" ? groupId : undefined,
      empresa_id: contextoAtual === "empresa" ? empresaId : undefined,
      codigo: "",
      descricao: "",
      tipo: "Dinheiro",
      ativa: true,
      aceita_desconto: true,
      percentual_desconto_padrao: 0,
      aplicar_acrescimo: false,
      percentual_acrescimo_padrao: 0,
      prazo_compensacao_dias: 0,
      gerar_cobranca_online: false,
      usa_gateway: false,
      gateway_pagamento_id: "",
      gateway_pagamento_nome: "",
      banco_vinculado_id: "",
      integracao_obrigatoria: false,
      permite_parcelamento: false,
      maximo_parcelas: 1,
      intervalo_parcelas_dias: 30,
      taxa_por_parcela: 0,
      configuracao_parcelas_cartao: [],
      icone: "💵",
      cor: "#10b981",
      ordem_exibicao: 0,
      disponivel_ecommerce: false,
      disponivel_pdv: true,
      observacoes: "",
    }
  );

  useEffect(() => {
    if (formaPagamentoNorm?.id) {
      setFormData({ ...formaPagamentoNorm });
    }
  }, [formaPagamentoNorm?.id]);

  const handleMaxParcelasChange = (novoMax) => {
    const clamped = Math.min(36, Math.max(1, parseInt(novoMax, 10) || 1));
    setFormData((prev) => ({
      ...prev,
      maximo_parcelas: clamped,
      configuracao_parcelas_cartao:
        prev.tipo === "Cartão Crédito"
          ? gerarConfiguracaoParcelas(clamped)
          : prev.configuracao_parcelas_cartao,
    }));
  };

  const atualizarParcelaIndividual = (numeroParcela, campo, valor) => {
    setFormData((prev) => {
      const novaConfig = [...(prev.configuracao_parcelas_cartao || [])];
      const index = novaConfig.findIndex((p) => p.numero_parcela === numeroParcela);
      if (index >= 0) {
        const parsed =
          campo === "dias_vencimento"
            ? Math.min(365, Math.max(0, parseInt(valor, 10) || 0))
            : Math.min(100, Math.max(0, parseFloat(valor) || 0));
        novaConfig[index] = { ...novaConfig[index], [campo]: parsed };
      }
      return { ...prev, configuracao_parcelas_cartao: novaConfig };
    });
  };

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (!String(formData.codigo || "").trim() || !String(formData.descricao || "").trim()) {
      toast.error("Preencha código e descrição");
      return;
    }
    if (!contextoValido) {
      toast.error("Selecione um grupo ou empresa antes de salvar.");
      return;
    }
    if (!podeSalvar) {
      toast.error("Sem permissão para salvar forma de pagamento.");
      return;
    }

    try {
      const rawPayload = {
        ...formData,
        codigo: String(formData.codigo || "").trim(),
        descricao: String(formData.descricao || "").trim(),
        group_id: groupId || formData.group_id,
        empresa_id: contextoAtual === "empresa" ? empresaAtual?.id : formData.empresa_id,
      };
      const stamped = carimbarContexto ? carimbarContexto(rawPayload) : rawPayload;
      const payload = sanitizeOnWrite(stamped);
      if (onSubmit) await onSubmit(payload);
      if (onSave) onSave();
      if (onClose) onClose();
    } catch (err) {
      toast.error(err?.message || "Erro ao salvar forma de pagamento.");
    }
  };

  return {
    formaPagamentoNorm,
    formData,
    setFormData,
    abaAtiva,
    setAbaAtiva,
    contextoValido,
    podeSalvar,
    bancos,
    gateways,
    groupId,
    contextoAtual,
    gerarConfiguracaoParcelas,
    handleMaxParcelasChange,
    atualizarParcelaIndividual,
    handleSubmit,
  };
}
