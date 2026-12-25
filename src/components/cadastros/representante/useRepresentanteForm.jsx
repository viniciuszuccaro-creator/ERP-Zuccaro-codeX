import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { useToast } from "@/components/ui/use-toast";
import { sanitizeOnWrite } from "@/components/lib/sanitizeOnWrite";
import { useConfirm } from "@/components/ui/confirm-dialog";

/**
 * Hook extraído de RepresentanteFormCompleto.jsx
 * Encapsula estado, queries, mutations e handlers do formulário de representante.
 */
export default function useRepresentanteForm({
  representante: representanteProp,
  item,
  data,
  onSuccess,
  onClose,
  onSave,
  onSubmit,
} = {}) {
  const representante = representanteProp || item || data || null;
  const onCloseNorm = onClose || onSave || onSubmit;
  const [activeTab, setActiveTab] = useState("dados-gerais");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { empresaAtual, grupoAtual, filterInContext, createInContext, updateInContext, deleteInContext } =
    useContextoVisual();
  const { canCreate, canEdit, canDelete, isLoading: permLoading, user } = usePermissions();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const contextKey = `${user?.id || "anon"}-${groupId || "sem-grupo"}-${empresaAtual?.id || "sem-empresa"}`;
  const contextoValido = Boolean(empresaAtual?.id || groupId);

  const podeCriar =
    !permLoading && Boolean(canCreate?.("Cadastros", "Representante") || canCreate?.("Cadastros", null));
  const podeEditar =
    !permLoading && Boolean(canEdit?.("Cadastros", "Representante") || canEdit?.("Cadastros", null));
  const podeExcluir =
    !permLoading && Boolean(canDelete?.("Cadastros", "Representante") || canDelete?.("Cadastros", null));

  const [formData, setFormData] = useState(
    representante || {
      tipo_pessoa: "Pessoa Física",
      tipo_representante: "Representante Comercial",
      nome: "",
      razao_social: "",
      cpf: "",
      cnpj: "",
      crea_cau: "",
      registro_profissional: "",
      email: "",
      telefone: "",
      whatsapp: "",
      endereco: { cep: "", logradouro: "", numero: "", bairro: "", cidade: "", estado: "" },
      regioes_atendimento: [],
      tipo_comissao: "Percentual",
      percentual_comissao: 0,
      valor_fixo_comissao: 0,
      percentual_cashback: 0,
      limite_mensal_comissao: 0,
      forma_pagamento_comissao: "PIX",
      dados_bancarios: {
        banco: "",
        agencia: "",
        conta: "",
        tipo_conta: "Corrente",
        pix_chave: "",
        tipo_pix: "CPF",
      },
      data_inicio_contrato: "",
      data_fim_contrato: "",
      status: "Ativo",
      observacoes: "",
      empresa_id: empresaAtual?.id,
      group_id: groupId,
    }
  );

  const { data: regioes = [] } = useQuery({
    queryKey: ["rep-regioes", contextKey],
    queryFn: () => filterInContext("RegiaoAtendimento", {}, "nome", 200),
    enabled: contextoValido,
    staleTime: 60000,
  });

  const { data: clientesIndicados = [] } = useQuery({
    queryKey: ["rep-clientes-indicados", representante?.id, contextKey],
    queryFn: () => filterInContext("Cliente", { indicador_id: representante.id }, "nome", 200),
    enabled: Boolean(representante?.id && contextoValido),
    staleTime: 60000,
  });

  const { data: pedidosIndicados = [] } = useQuery({
    queryKey: ["pedidos-indicados", representante?.id, contextKey],
    queryFn: () => filterInContext("Pedido", { indicador_id: representante.id }, "-created_date", 200),
    enabled: Boolean(representante?.id && contextoValido),
    staleTime: 60000,
  });

  const representanteId = representante?.id;
  useEffect(() => {
    if (representanteId && representante) {
      setFormData({
        ...representante,
        endereco: representante.endereco || {},
        dados_bancarios: representante.dados_bancarios || {},
        regioes_atendimento: representante.regioes_atendimento || [],
      });
    }
  }, [representanteId]);

  const saveMutation = useMutation({
    mutationFn: async (dataToSave) => {
      if (!contextoValido) {
        throw new Error("Selecione um grupo ou empresa antes de salvar o representante.");
      }
      const payload = sanitizeOnWrite({
        ...dataToSave,
        ...(empresaAtual?.id && !dataToSave.empresa_id ? { empresa_id: empresaAtual.id } : {}),
        ...(groupId && !dataToSave.group_id ? { group_id: groupId } : {}),
      });

      const existentes = await filterInContext("Representante", {}, "nome", 500);
      const nomeNorm = String(payload.nome || "").trim().toLowerCase();
      const docNorm = String(payload.cnpj || payload.cpf || "").replace(/\D/g, "");
      const duplicado = (Array.isArray(existentes) ? existentes : []).find(
        (r) =>
          r.id !== representante?.id &&
          ((nomeNorm && String(r.nome || "").trim().toLowerCase() === nomeNorm) ||
            (docNorm && String(r.cnpj || r.cpf || "").replace(/\D/g, "") === docNorm))
      );
      if (duplicado) {
        throw new Error("Já existe um representante cadastrado com este nome ou documento.");
      }

      if (representante?.id) {
        if (!podeEditar) throw new Error("Seu perfil não permite editar representantes.");
        return updateInContext("Representante", representante.id, payload);
      }
      if (!podeCriar) throw new Error("Seu perfil não permite criar representantes.");
      return createInContext("Representante", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["representantes"] });
      toast({ title: `Representante ${representante?.id ? "atualizado" : "criado"} com sucesso!` });
      onSuccess?.();
      onCloseNorm?.();
    },
    onError: (error) => {
      toast({ title: "Erro ao salvar", description: error?.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      if (!podeExcluir) throw new Error("Seu perfil não permite excluir representantes.");
      return deleteInContext("Representante", id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["representantes"] });
      toast({ title: "Representante excluído!" });
      onSuccess?.();
      onCloseNorm?.();
    },
    onError: (error) => {
      toast({ title: "Erro ao excluir", description: error?.message, variant: "destructive" });
    },
  });

  const handleSave = () => saveMutation.mutate(formData);
  const { confirm, ConfirmDialog: ConfirmExcluirDialog } = useConfirm();
  const handleExcluir = async () => {
    const ok = await confirm({
      title: "Confirmar Exclusão",
      description: `Excluir "${formData.nome}"? Esta ação não pode ser desfeita.`,
      confirmText: "Excluir",
    });
    if (ok) deleteMutation.mutate(representante.id);
  };
  const handleAlternarStatus = () =>
    setFormData((prev) => ({ ...prev, status: prev.status === "Ativo" ? "Inativo" : "Ativo" }));

  const handleDadosCNPJ = (dados) => {
    setFormData((prev) => ({
      ...prev,
      nome: dados.razao_social || prev.nome,
      razao_social: dados.razao_social || "",
      endereco: {
        ...(prev.endereco || {}),
        cep: dados.endereco_completo?.cep || prev.endereco?.cep,
        logradouro: dados.endereco_completo?.logradouro || prev.endereco?.logradouro,
        numero: dados.endereco_completo?.numero || prev.endereco?.numero,
        bairro: dados.endereco_completo?.bairro || prev.endereco?.bairro,
        cidade: dados.endereco_completo?.cidade || prev.endereco?.cidade,
        estado: dados.endereco_completo?.uf || prev.endereco?.estado,
      },
    }));
    toast({ title: "Dados da Receita Federal preenchidos!" });
  };

  const handleDadosCEP = (dados) => {
    setFormData((prev) => ({
      ...prev,
      endereco: {
        ...(prev.endereco || {}),
        logradouro: dados.logradouro || "",
        bairro: dados.bairro || "",
        cidade: dados.cidade || "",
        estado: dados.uf || "",
      },
    }));
    toast({ title: "Endereço preenchido!" });
  };

  const listaPedidos = Array.isArray(pedidosIndicados) ? pedidosIndicados : [];
  const totalVendas = listaPedidos.reduce((sum, p) => sum + Number(p.valor_total || 0), 0);
  const totalComissao = listaPedidos.reduce(
    (sum, p) => sum + (Number(p.valor_total || 0) * Number(formData.percentual_comissao || 0)) / 100,
    0
  );
  const quantidadePedidos = listaPedidos.length;
  const totais = representante?.id
    ? { totalVendas, totalComissao, quantidadePedidos }
    : { totalVendas: 0, totalComissao: 0, quantidadePedidos: 0 };

  return {
    representante,
    formData,
    setFormData,
    activeTab,
    setActiveTab,
    contextoValido,
    contextKey,
    podeCriar,
    podeEditar,
    podeExcluir,
    groupId,
    regioes,
    clientesIndicados,
    totais,
    saveMutation,
    deleteMutation,
    handleSave,
    handleExcluir,
    handleAlternarStatus,
    handleDadosCNPJ,
    handleDadosCEP,
    ConfirmExcluirDialog,
    onCloseNorm,
  };
}
