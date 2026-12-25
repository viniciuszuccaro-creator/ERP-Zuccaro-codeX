import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { sanitizeOnWrite } from "@/components/lib/sanitizeOnWrite";
import { buildInitialFormData } from "./useProdutoFormState";
import useProdutoIA from "./useProdutoIA";

function normalizeText(value) {
  return String(value || "").trim().toLowerCase();
}

/**
 * Hook extraído de ProdutoFormV22_Completo.jsx
 * Encapsula estado, queries, validações, submit, upload e exclusão.
 */
export default function useProdutoForm({
  produto,
  onSubmit,
  onSuccess,
  closeSelf,
} = {}) {
  const [abaAtiva, setAbaAtiva] = useState("dados-gerais");
  const {
    empresaAtual,
    grupoAtual,
    carimbarContexto,
    filterInContext,
    createInContext,
    updateInContext,
    deleteInContext,
  } = useContextoVisual();
  const { canCreate, canEdit, canDelete, isLoading: permLoading, user } = usePermissions();

  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  const userId = user?.id || null;
  const contextoValido = Boolean(empresaId || groupId);

  const podeCriar =
    !permLoading && (canCreate("Cadastros", "Produto") || canCreate("Cadastros", null));
  const podeEditar =
    !permLoading && (canEdit("Cadastros", "Produto") || canEdit("Cadastros", null));
  const podeExcluir =
    !permLoading && (canDelete("Cadastros", "Produto") || canDelete("Cadastros", null));

  const [formData, setFormData] = useState(() => buildInitialFormData(produto));
  const [uploadingFoto, setUploadingFoto] = useState(false);
  const [calculoConversao, setCalculoConversao] = useState(null);
  const [modoManual, setModoManual] = useState(false);
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);

  useEffect(() => {
    if (produto?.id) {
      setFormData(buildInitialFormData(produto));
    }
  }, [produto?.id]);

  const {
    iaSugestao,
    setIaSugestao,
    processandoIA,
    sugestoesIA,
    setSugestoesIA,
    gerandoDescricaoSEO,
    gerandoImagem,
    analisarDescricaoIA,
    aplicarSugestaoIA,
    gerarDescricaoSEO,
    gerarImagemIA,
  } = useProdutoIA({
    formData,
    setFormData,
    podeUsarIA: produto?.id ? podeEditar : podeCriar,
  });

  const { data: todosProdutos = [] } = useQuery({
    queryKey: ["produto-form", "produtos", userId, groupId, empresaId],
    queryFn: () => filterInContext("Produto", {}, "-created_date", 100),
    staleTime: 300000,
    enabled: !produto && abaAtiva === "dados-gerais" && contextoValido,
  });

  const { data: setores = [] } = useQuery({
    queryKey: ["produto-form", "setores", userId, groupId, empresaId],
    queryFn: () => filterInContext("SetorAtividade", {}, "nome", 200),
    staleTime: 300000,
    enabled: abaAtiva === "dados-gerais" && contextoValido,
  });

  const { data: grupos = [] } = useQuery({
    queryKey: ["produto-form", "grupos", userId, groupId, empresaId],
    queryFn: () => filterInContext("GrupoProduto", {}, "nome", 200),
    staleTime: 300000,
    enabled: abaAtiva === "dados-gerais" && contextoValido,
  });

  const { data: marcas = [] } = useQuery({
    queryKey: ["produto-form", "marcas", userId, groupId, empresaId],
    queryFn: () => filterInContext("Marca", {}, "nome", 200),
    staleTime: 300000,
    enabled: abaAtiva === "dados-gerais" && contextoValido,
  });

  const { data: locaisEstoque = [] } = useQuery({
    queryKey: ["produto-form", "locais-estoque", userId, groupId, empresaId],
    queryFn: () => filterInContext("LocalEstoque", {}, "nome", 200),
    staleTime: 300000,
    enabled: abaAtiva === "estoque-avancado" && contextoValido,
  });

  const { data: planoContas = [] } = useQuery({
    queryKey: ["produto-form", "plano-contas", userId, groupId, empresaId],
    queryFn: () => filterInContext("PlanoDeContas", {}, "codigo", 500),
    staleTime: 300000,
    enabled: abaAtiva === "fiscal-contabil" && contextoValido,
  });

  useEffect(() => {
    if (!produto && !formData.codigo && Array.isArray(todosProdutos) && todosProdutos.length > 0) {
      const ultimoCodigo =
        todosProdutos
          .map((p) => p.codigo)
          .filter((c) => c && /^\d+$/.test(c))
          .map((c) => parseInt(c, 10))
          .sort((a, b) => b - a)[0] || 0;
      const proximoCodigo = (ultimoCodigo + 1).toString().padStart(4, "0");
      setFormData((prev) => ({ ...prev, codigo: proximoCodigo }));
    }
  }, [todosProdutos, produto?.id, formData.codigo]);

  useEffect(() => {
    if (formData.eh_bitola) {
      const pesoKgM = Number(formData.peso_teorico_kg_m) || 0;
      const comprimentoM = Number(formData.comprimento_barra_padrao_m) || 12;
      const kgPorPeca = pesoKgM * comprimentoM;
      const pecaPorTon = kgPorPeca > 0 ? 1000 / kgPorPeca : 0;
      const novosFatores = {
        kg_por_metro: pesoKgM,
        kg_por_peca: kgPorPeca,
        metros_por_peca: comprimentoM,
        peca_por_ton: pecaPorTon,
        kg_por_ton: 1000,
      };
      setFormData((prev) => ({ ...prev, fatores_conversao: novosFatores }));
      setCalculoConversao(novosFatores);
    }
  }, [formData.peso_teorico_kg_m, formData.comprimento_barra_padrao_m, formData.eh_bitola]);

  useEffect(() => {
    if (formData.altura_cm > 0 && formData.largura_cm > 0 && formData.comprimento_cm > 0) {
      const volume_m3 =
        (formData.altura_cm * formData.largura_cm * formData.comprimento_cm) / 1000000;
      setFormData((prev) => ({ ...prev, volume_m3 }));
    }
  }, [formData.altura_cm, formData.largura_cm, formData.comprimento_cm]);

  const recalcularFatoresConversao = () => {
    const pesoKgM = Number(formData.peso_teorico_kg_m) || 0;
    const comprimentoM = Number(formData.comprimento_barra_padrao_m) || 12;
    const kgPorPeca = pesoKgM * comprimentoM;
    const pecaPorTon = kgPorPeca > 0 ? 1000 / kgPorPeca : 0;
    const novosFatores = {
      kg_por_metro: pesoKgM,
      kg_por_peca: kgPorPeca,
      metros_por_peca: comprimentoM,
      peca_por_ton: pecaPorTon,
      kg_por_ton: 1000,
    };
    setFormData((prev) => ({ ...prev, fatores_conversao: novosFatores }));
    setCalculoConversao(novosFatores);
  };

  const handleUploadFoto = async (e) => {
    const file = e.target?.files?.[0];
    if (!file) return;
    setUploadingFoto(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData((prev) => ({ ...prev, foto_produto_url: file_url }));
      toast.success("Foto carregada!");
    } catch (error) {
      toast.error(error?.message || "Erro ao fazer upload");
    } finally {
      setUploadingFoto(false);
    }
  };

  const toggleUnidadeSecundaria = (unidade) => {
    setFormData((prev) => {
      const unidades = prev.unidades_secundarias || [];
      const next = unidades.includes(unidade)
        ? unidades.filter((u) => u !== unidade)
        : [...unidades, unidade];
      return { ...prev, unidades_secundarias: next };
    });
  };

  const handleDadosNCM = (dados) => {
    setFormData((prev) => ({
      ...prev,
      unidade_medida: dados.unidade || prev.unidade_medida,
      cest: dados.cest || prev.cest,
    }));
    setSugestoesIA((prev) => ({
      ...prev,
      ncm_info: `${dados.descricao}${dados.obs ? " - " + dados.obs : ""}`,
      aliquotas: dados,
    }));
    toast.success("NCM encontrado!", { description: dados.descricao });
  };

  const submitProduto = async () => {
    if (!String(formData.descricao || "").trim()) {
      toast.error("Preencha a descrição do produto");
      return;
    }
    if (!contextoValido) {
      toast.error("Selecione um grupo ou empresa antes de salvar o produto");
      return;
    }
    if (produto?.id ? !podeEditar : !podeCriar) {
      toast.error("Seu perfil não permite salvar produtos");
      return;
    }
    if (!formData.setor_atividade_id) {
      toast.error("Selecione o Setor de Atividade");
      setAbaAtiva("dados-gerais");
      return;
    }
    if (!formData.grupo_produto_id) {
      toast.error("Selecione o Grupo de Produto");
      setAbaAtiva("dados-gerais");
      return;
    }
    if (!formData.marca_id) {
      toast.error("Selecione a Marca");
      setAbaAtiva("dados-gerais");
      return;
    }
    if (!formData.unidades_secundarias || formData.unidades_secundarias.length === 0) {
      toast.error("Selecione pelo menos 1 unidade de venda/compra");
      setAbaAtiva("conversoes");
      return;
    }
    if (formData.eh_bitola && Number(formData.peso_teorico_kg_m) === 0) {
      toast.error("Bitolas precisam ter peso teórico preenchido");
      setAbaAtiva("dados-gerais");
      return;
    }

    const dadosBase = {
      ...formData,
      descricao: String(formData.descricao || "").trim(),
      codigo: String(formData.codigo || "").trim(),
      unidade_medida: formData.unidade_principal || formData.unidade_medida || "KG",
      tributacao: {
        icms_cst: formData.tributacao?.icms_cst || "",
        icms_aliquota: formData.tributacao?.icms_aliquota || 0,
        pis_cst: formData.tributacao?.pis_cst || "",
        pis_aliquota: formData.tributacao?.pis_aliquota || 0,
        cofins_cst: formData.tributacao?.cofins_cst || "",
        cofins_aliquota: formData.tributacao?.cofins_aliquota || 0,
        ipi_cst: formData.tributacao?.ipi_cst || "",
        ipi_aliquota: formData.tributacao?.ipi_aliquota || 0,
      },
    };

    const stamped = carimbarContexto ? carimbarContexto(dadosBase, "empresa_id") : dadosBase;
    const dadosSubmit = sanitizeOnWrite(stamped);

    try {
      const existentes = await filterInContext("Produto", {}, "codigo", 500);
      const codigoNorm = normalizeText(dadosSubmit.codigo);
      const descNorm = normalizeText(dadosSubmit.descricao);
      const duplicado = (existentes || []).find(
        (item) =>
          item?.id !== produto?.id &&
          ((codigoNorm && normalizeText(item?.codigo) === codigoNorm) ||
            (descNorm && normalizeText(item?.descricao) === descNorm))
      );
      if (duplicado) {
        toast.error("Já existe um produto com este código ou descrição.");
        setAbaAtiva("dados-gerais");
        return;
      }

      if (produto?.id) {
        await updateInContext("Produto", produto.id, dadosSubmit);
        toast.success("Produto atualizado com sucesso!");
      } else {
        await createInContext("Produto", dadosSubmit);
        toast.success("Produto criado com sucesso!");
      }
      if (onSuccess) onSuccess();
      if (onSubmit) onSubmit(dadosSubmit);
      if (typeof closeSelf === "function") closeSelf();
    } catch (error) {
      toast.error("Erro ao salvar produto: " + (error?.message || "falha desconhecida"));
    }
  };

  const handleExcluir = () => {
    if (!podeExcluir) {
      toast.error("Seu perfil não permite excluir produtos");
      return;
    }
    setConfirmandoExclusao(true);
  };

  const confirmarExclusao = async () => {
    setConfirmandoExclusao(false);
    if (!podeExcluir) {
      toast.error("Seu perfil não permite excluir produtos");
      return;
    }
    if (produto?.id) {
      try {
        await deleteInContext("Produto", produto.id);
        toast.success("Produto excluído com sucesso!");
        if (onSuccess) onSuccess();
        if (typeof closeSelf === "function") closeSelf();
      } catch (error) {
        toast.error("Erro ao excluir produto: " + (error?.message || "falha desconhecida"));
      }
      return;
    }
    if (onSubmit) onSubmit({ ...formData, _action: "delete" });
  };

  const handleAlternarStatus = () =>
    setFormData((prev) => ({
      ...prev,
      status: prev.status === "Ativo" ? "Inativo" : "Ativo",
    }));

  return {
    abaAtiva,
    setAbaAtiva,
    formData,
    setFormData,
    user,
    contextoValido,
    podeCriar,
    podeEditar,
    podeExcluir,
    iaSugestao,
    setIaSugestao,
    processandoIA,
    sugestoesIA,
    setSugestoesIA,
    gerandoDescricaoSEO,
    gerandoImagem,
    analisarDescricaoIA,
    aplicarSugestaoIA,
    gerarDescricaoSEO,
    gerarImagemIA,
    todosProdutos,
    setores,
    grupos,
    marcas,
    locaisEstoque,
    planoContas,
    uploadingFoto,
    calculoConversao,
    modoManual,
    setModoManual,
    confirmandoExclusao,
    recalcularFatoresConversao,
    handleUploadFoto,
    toggleUnidadeSecundaria,
    handleDadosNCM,
    submitProduto,
    handleExcluir,
    confirmarExclusao,
    handleAlternarStatus,
    carimbarContexto,
    createInContext,
    updateInContext,
    deleteInContext,
  };
}
