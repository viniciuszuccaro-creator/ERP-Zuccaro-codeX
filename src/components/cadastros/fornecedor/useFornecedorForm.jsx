import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/ui/use-toast";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { sanitizeOnWrite } from "@/components/lib/sanitizeOnWrite";
import { useConfirm } from "@/components/ui/confirm-dialog";

/**
 * Hook extraído de CadastroFornecedorCompleto.jsx
 * Estado, mutations e handlers (CNPJ/CEP/RNTRC, status, exclusão).
 */
export default function useFornecedorForm({
  fornecedor: fornecedorProp,
  item,
  data,
  onClose,
  onSuccess,
  onSubmit,
  onSave,
} = {}) {
  const fornecedor = fornecedorProp || item || data || null;
  const onCloseNorm = onClose || onSave || onSubmit;
  const [activeTab, setActiveTab] = useState("dados-gerais");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { empresaAtual, grupoAtual, filterInContext, createInContext, updateInContext, deleteInContext } =
    useContextoVisual();
  const { canCreate, canEdit, canDelete, isLoading: permLoading } = usePermissions();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const contextoValido = Boolean(empresaAtual?.id || groupId);

  const podeCriar =
    !permLoading && Boolean(canCreate?.("Cadastros", "Fornecedor") || canCreate?.("Cadastros", null));
  const podeEditar =
    !permLoading && Boolean(canEdit?.("Cadastros", "Fornecedor") || canEdit?.("Cadastros", null));
  const podeExcluir =
    !permLoading && Boolean(canDelete?.("Cadastros", "Fornecedor") || canDelete?.("Cadastros", null));

  const [formData, setFormData] = useState(
    fornecedor || {
      nome: "",
      razao_social: "",
      nome_fantasia: "",
      cnpj: "",
      inscricao_estadual: "",
      rntrc: "",
      email: "",
      telefone: "",
      whatsapp: "",
      contato_responsavel: "",
      endereco: "",
      cidade: "",
      estado: "",
      cep: "",
      tipo_fornecedor: "Matéria-Prima",
      categoria: "Matéria Prima",
      prazo_entrega_padrao: 0,
      status_fornecedor: "Em Análise",
      status: "Ativo",
      avaliacoes: [],
      nota_media: 0,
      empresa_id: empresaAtual?.id,
      empresa_dona_id: empresaAtual?.id,
      group_id: groupId,
    }
  );

  const saveMutation = useMutation({
    mutationFn: async (dataToSave) => {
      if (!contextoValido) {
        throw new Error("Selecione um grupo ou empresa antes de salvar o fornecedor.");
      }
      const payload = sanitizeOnWrite({
        ...dataToSave,
        ...(empresaAtual?.id && !dataToSave.empresa_id ? { empresa_id: empresaAtual.id } : {}),
        ...(empresaAtual?.id && !dataToSave.empresa_dona_id
          ? { empresa_dona_id: dataToSave.empresa_id || empresaAtual.id }
          : {}),
        ...(groupId && !dataToSave.group_id ? { group_id: groupId } : {}),
      });

      const existentes = await filterInContext("Fornecedor", {}, "nome", 500);
      const cnpjNorm = String(payload.cnpj || "").replace(/\D/g, "");
      const nomeNorm = String(payload.nome || "").trim().toLowerCase();
      const duplicado = (Array.isArray(existentes) ? existentes : []).find(
        (f) =>
          f.id !== fornecedor?.id &&
          ((cnpjNorm && String(f.cnpj || "").replace(/\D/g, "") === cnpjNorm) ||
            (nomeNorm && String(f.nome || "").trim().toLowerCase() === nomeNorm))
      );
      if (duplicado) {
        throw new Error("Já existe um fornecedor cadastrado com este CNPJ ou nome.");
      }

      if (fornecedor?.id) {
        if (!podeEditar) throw new Error("Seu perfil não permite editar fornecedores.");
        return updateInContext("Fornecedor", fornecedor.id, payload, "empresa_dona_id");
      }
      if (!podeCriar) throw new Error("Seu perfil não permite criar fornecedores.");
      return createInContext("Fornecedor", payload, "empresa_dona_id");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fornecedores"] });
      toast({ title: `Fornecedor ${fornecedor?.id ? "atualizado" : "criado"} com sucesso!` });
      onSuccess?.();
      onSubmit?.(formData);
      onCloseNorm?.();
    },
    onError: (error) => {
      toast({
        title: "Erro ao salvar fornecedor",
        description: error?.message,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      if (!podeExcluir) throw new Error("Seu perfil não permite excluir fornecedores.");
      return deleteInContext("Fornecedor", id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fornecedores"] });
      toast({ title: "Fornecedor excluído com sucesso!" });
      onSuccess?.();
      onCloseNorm?.();
    },
    onError: (error) => {
      toast({
        title: "Erro ao excluir fornecedor",
        description: error?.message,
        variant: "destructive",
      });
    },
  });

  const { confirm, ConfirmDialog: ConfirmExcluirDialog } = useConfirm();
  const handleExcluir = async () => {
    const ok = await confirm({
      title: "Confirmar Exclusão",
      description: `Tem certeza que deseja excluir o fornecedor "${formData.nome}"? Esta ação não pode ser desfeita.`,
      confirmText: "Excluir",
    });
    if (!ok) return;
    deleteMutation.mutate(fornecedor.id);
  };

  const handleAlternarStatus = () =>
    setFormData((prev) => ({ ...prev, status: prev.status === "Ativo" ? "Inativo" : "Ativo" }));
  const handleSave = () => saveMutation.mutate(formData);

  const handleDadosCNPJ = (dados) => {
    setFormData((prev) => ({
      ...prev,
      nome: dados.razao_social || prev.nome,
      razao_social: dados.razao_social || "",
      nome_fantasia: dados.nome_fantasia || "",
      inscricao_estadual: dados.inscricao_estadual || prev.inscricao_estadual,
      cnae_principal: dados.cnae_principal || prev.cnae_principal,
      ramo_atividade: dados.cnae_principal || prev.ramo_atividade,
      status_fiscal_receita: dados.situacao_cadastral || "Não Verificado",
      endereco: dados.endereco_completo?.logradouro
        ? `${dados.endereco_completo.logradouro}, ${dados.endereco_completo.numero || "S/N"}${
            dados.endereco_completo.complemento ? ", " + dados.endereco_completo.complemento : ""
          }, ${dados.endereco_completo.bairro || ""}`
        : prev.endereco,
      cidade: dados.endereco_completo?.cidade || prev.cidade,
      estado: dados.endereco_completo?.uf || prev.estado,
      cep: dados.endereco_completo?.cep || prev.cep,
      email: dados.email || prev.email,
      telefone: dados.telefone || prev.telefone,
    }));
    toast({
      title: "Dados da Receita Federal preenchidos!",
      description: `${dados.razao_social} - ${dados.situacao_cadastral}${
        dados.inscricao_estadual ? " - IE: " + dados.inscricao_estadual : ""
      }`,
    });
  };

  const handleDadosCEP = (dados) => {
    setFormData((prev) => ({
      ...prev,
      endereco: dados.logradouro ? `${dados.logradouro}` : prev.endereco,
      cidade: dados.cidade || prev.cidade,
      estado: dados.uf || prev.estado,
    }));
    toast({ title: "Endereço preenchido automaticamente!" });
  };

  const handleDadosRNTRC = (dados) => {
    if (dados.valido) {
      toast({ title: "RNTRC Válido", description: `Situação: ${dados.situacao} - ${dados.tipo_registro}` });
    } else {
      toast({ title: "RNTRC com restrições", description: dados.situacao, variant: "destructive" });
    }
  };

  const fornecedorId = fornecedor?.id;
  useEffect(() => {
    if (fornecedorId && fornecedor) {
      setFormData({ ...fornecedor, avaliacoes: fornecedor.avaliacoes || [] });
    }
  }, [fornecedorId]);

  return {
    fornecedor,
    formData,
    setFormData,
    activeTab,
    setActiveTab,
    contextoValido,
    podeCriar,
    podeEditar,
    podeExcluir,
    saveMutation,
    deleteMutation,
    handleExcluir,
    handleAlternarStatus,
    handleSave,
    handleDadosCNPJ,
    handleDadosCEP,
    handleDadosRNTRC,
    ConfirmExcluirDialog,
  };
}
