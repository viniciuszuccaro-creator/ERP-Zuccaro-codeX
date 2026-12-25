import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { sanitizeOnWrite } from "@/components/lib/sanitizeOnWrite";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { toast } from "sonner";

function hojeSP() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

/**
 * Hook extraído de TabelaPrecoFormCompleto.jsx
 * Encapsula estado, queries, handlers de tabela de preço + itens + IA PriceBrain.
 */
export default function useTabelaPrecoForm({ tabela, onSubmit } = {}) {
  const queryClient = useQueryClient();
  const [salvando, setSalvando] = useState(false);
  const { empresaAtual, grupoAtual, filterInContext, createInContext, updateInContext, deleteInContext } =
    useContextoVisual();
  const { canCreate, canEdit, canDelete, isLoading: permLoading, user } = usePermissions();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const contextKey = `${user?.id || "anon"}-${groupId || "sem-grupo"}-${empresaAtual?.id || "sem-empresa"}`;
  const contextoValido = Boolean(empresaAtual?.id || groupId);

  const podeCriar =
    !permLoading &&
    Boolean(canCreate?.("Cadastros", "Tabela de Preco") || canCreate?.("Cadastros", "TabelaPreco") || canCreate?.("Cadastros", null));
  const podeEditar =
    !permLoading &&
    Boolean(canEdit?.("Cadastros", "Tabela de Preco") || canEdit?.("Cadastros", "TabelaPreco") || canEdit?.("Cadastros", null));
  const podeExcluir =
    !permLoading &&
    Boolean(canDelete?.("Cadastros", "Tabela de Preco") || canDelete?.("Cadastros", "TabelaPreco") || canDelete?.("Cadastros", null));

  const [formData, setFormData] = useState({
    codigo: tabela?.codigo || "",
    nome: tabela?.nome || "",
    descricao: tabela?.descricao || "",
    tipo: tabela?.tipo || "Padrão",
    data_inicio: tabela?.data_inicio || hojeSP(),
    data_fim: tabela?.data_fim || "",
    ativo: tabela?.ativo !== undefined ? tabela.ativo : true,
    empresa_id: tabela?.empresa_id || empresaAtual?.id || user?.empresa_selecionada_id || "",
    group_id: tabela?.group_id || groupId || "",
    compartilhar_grupo: tabela?.compartilhar_grupo || false,
  });

  const [activeTab, setActiveTab] = useState("config");
  const [modoInclusao, setModoInclusao] = useState("lote");
  const [calculando, setCalculando] = useState(false);
  const [searchProduto, setSearchProduto] = useState("");
  const [itensTabela, setItensTabela] = useState([]);
  const [filtroLote, setFiltroLote] = useState({
    setor_id: "",
    grupo_id: "",
    marca_id: "",
    ncm: "",
    curva_abc: "",
    eh_bitola: "",
  });
  const [regraCalculo, setRegraCalculo] = useState({
    base: "custo_medio",
    tipo: "markup",
    valor: 30,
    aplicar_por_setor: false,
    markup_por_setor: {},
  });

  const { data: produtos = [] } = useQuery({
    queryKey: ["tabela-preco-produtos", contextKey],
    queryFn: () => filterInContext("Produto", {}, "descricao", 500),
    enabled: contextoValido,
    staleTime: 60000,
  });
  const { data: setoresAtividade = [] } = useQuery({
    queryKey: ["tabela-preco-setores", contextKey],
    queryFn: () => filterInContext("SetorAtividade", {}, "nome", 200),
    enabled: contextoValido,
    staleTime: 60000,
  });
  const { data: gruposProduto = [] } = useQuery({
    queryKey: ["tabela-preco-grupos", contextKey],
    queryFn: () => filterInContext("GrupoProduto", {}, "nome", 200),
    enabled: contextoValido,
    staleTime: 60000,
  });
  const { data: marcas = [] } = useQuery({
    queryKey: ["tabela-preco-marcas", contextKey],
    queryFn: () => filterInContext("Marca", {}, "nome", 200),
    enabled: contextoValido,
    staleTime: 60000,
  });
  const { data: itensExistentes = [] } = useQuery({
    queryKey: ["tabela-preco-itens-existentes", contextKey, tabela?.id],
    queryFn: () =>
      filterInContext("TabelaPrecoItem", { tabela_preco_id: tabela?.id }, "produto_descricao", 1000),
    enabled: Boolean(tabela?.id && contextoValido),
    staleTime: 30000,
  });

  useEffect(() => {
    if (Array.isArray(itensExistentes) && itensExistentes.length > 0) {
      setItensTabela(itensExistentes);
    }
  }, [itensExistentes]);

  const handleAdicionarProdutoIndividual = (produto) => {
    if (itensTabela.some((i) => i.produto_id === produto.id)) {
      toast.error("Produto já incluído na tabela");
      return;
    }
    const custoBase = Number(produto.custo_medio || produto.custo_aquisicao || 0);
    const precoVenda = Number(produto.preco_venda || custoBase * 1.3);
    const margem = custoBase > 0 ? ((precoVenda - custoBase) / custoBase) * 100 : 0;
    setItensTabela((prev) => [
      ...prev,
      {
        produto_id: produto.id,
        produto_descricao: produto.descricao,
        produto_codigo: produto.codigo || "",
        setor_atividade_nome: produto.setor_atividade_nome || "",
        grupo_produto_nome: produto.grupo_produto_nome || "",
        marca_nome: produto.marca_nome || "",
        custo_base: custoBase,
        preco: precoVenda,
        desconto_maximo_percentual: 10,
        margem_percentual: margem,
      },
    ]);
    toast.success(`${produto.descricao} adicionado`);
    setSearchProduto("");
  };

  const handleAdicionarProdutosLote = () => {
    const listaProd = Array.isArray(produtos) ? produtos : [];
    const produtosFiltrados = listaProd.filter((p) => {
      if (filtroLote.setor_id && p.setor_atividade_id !== filtroLote.setor_id) return false;
      if (filtroLote.grupo_id && p.grupo_produto_id !== filtroLote.grupo_id) return false;
      if (filtroLote.marca_id && p.marca_id !== filtroLote.marca_id) return false;
      if (filtroLote.ncm && !p.ncm?.includes(filtroLote.ncm)) return false;
      if (filtroLote.curva_abc && p.classificacao_abc !== filtroLote.curva_abc) return false;
      if (filtroLote.eh_bitola && p.eh_bitola !== (filtroLote.eh_bitola === "true")) return false;
      return true;
    });
    const novosItens = produtosFiltrados
      .filter((p) => !itensTabela.some((i) => i.produto_id === p.id))
      .map((p) => {
        const custoBase = Number(p.custo_medio || p.custo_aquisicao || 0);
        const precoVenda = Number(p.preco_venda || custoBase * 1.3);
        const margem = custoBase > 0 ? ((precoVenda - custoBase) / custoBase) * 100 : 0;
        return {
          produto_id: p.id,
          produto_descricao: p.descricao,
          produto_codigo: p.codigo || "",
          setor_atividade_nome: p.setor_atividade_nome || "",
          grupo_produto_nome: p.grupo_produto_nome || "",
          marca_nome: p.marca_nome || "",
          custo_base: custoBase,
          preco: precoVenda,
          desconto_maximo_percentual: 10,
          margem_percentual: margem,
        };
      });
    setItensTabela((prev) => [...prev, ...novosItens]);
    toast.success(`${novosItens.length} produtos adicionados`);
  };

  const handleRecalcularPrecos = () => {
    setCalculando(true);
    const listaProd = Array.isArray(produtos) ? produtos : [];
    const itensAtualizados = itensTabela.map((item) => {
      let custoBase = Number(item.custo_base || 0);
      if (regraCalculo.base === "custo_medio") {
        const produtoAtual = listaProd.find((p) => p.id === item.produto_id);
        custoBase = Number(produtoAtual?.custo_medio || item.custo_base || 0);
      }
      let markup = Number(regraCalculo.valor || 0);
      if (regraCalculo.aplicar_por_setor && item.setor_atividade_nome) {
        markup = Number(regraCalculo.markup_por_setor?.[item.setor_atividade_nome] ?? regraCalculo.valor ?? 0);
      }
      let novoPreco = custoBase;
      switch (regraCalculo.tipo) {
        case "markup":
          novoPreco = custoBase * (1 + markup / 100);
          break;
        case "margem": {
          const denom = 1 - markup / 100;
          novoPreco = denom > 0.01 ? custoBase / denom : custoBase;
          break;
        }
        case "valor_fixo":
          novoPreco = custoBase + markup;
          break;
        default:
          break;
      }
      const margem = custoBase > 0 ? ((novoPreco - custoBase) / custoBase) * 100 : 0;
      return { ...item, custo_base: custoBase, preco: novoPreco, margem_percentual: margem };
    });
    setItensTabela(itensAtualizados);
    setCalculando(false);
    toast.success(`${itensAtualizados.length} preços recalculados`);
  };

  const handleSugerirPrecosIA = async () => {
    if (itensTabela.length === 0) {
      toast.error("Adicione produtos à tabela primeiro");
      return;
    }
    setCalculando(true);
    try {
      const amostra = itensTabela.slice(0, 15).map((i) => ({
        descricao: i.produto_descricao,
        setor: i.setor_atividade_nome,
        grupo: i.grupo_produto_nome,
        marca: i.marca_nome,
        custo_base: i.custo_base,
        preco_atual: i.preco,
        margem_atual: i.margem_percentual,
      }));
      const resultado = await base44.integrations.Core.InvokeLLM({
        prompt: `Analise esta amostra de produtos da tabela "${formData.nome}" (tipo: ${formData.tipo}): ${JSON.stringify(amostra)}`,
        response_json_schema: {
          type: "object",
          properties: {
            markup_sugerido_geral: { type: "number" },
            markup_por_setor: { type: "object", additionalProperties: { type: "number" } },
            estrategia: { type: "string" },
            produtos_promocao: { type: "array", items: { type: "string" } },
            observacoes: { type: "string" },
          },
        },
      });
      const itensAtualizados = itensTabela.map((item) => {
        const custoBase = Number(item.custo_base || 0);
        const markupSetor = Number(
          resultado?.markup_por_setor?.[item.setor_atividade_nome] ?? resultado?.markup_sugerido_geral ?? 0
        );
        const novoPreco = custoBase * (1 + markupSetor / 100);
        const margem = custoBase > 0 ? ((novoPreco - custoBase) / custoBase) * 100 : 0;
        return {
          ...item,
          preco: novoPreco,
          preco_sugerido_ia: novoPreco,
          margem_percentual: margem,
          markup_aplicado_ia: markupSetor,
          sugestao_ia: resultado?.produtos_promocao?.includes(item.produto_id)
            ? "Giro baixo - promoção recomendada"
            : null,
        };
      });
      setItensTabela(itensAtualizados);
      toast.success(`IA PriceBrain 3.0: ${resultado?.estrategia || "Preços atualizados"}`);
      setRegraCalculo((prev) => ({
        ...prev,
        aplicar_por_setor: true,
        markup_por_setor: resultado?.markup_por_setor || {},
      }));
    } catch (error) {
      toast.error("Erro ao consultar IA: " + (error?.message || "Erro desconhecido"));
    } finally {
      setCalculando(false);
    }
  };

  const handleRemoverItem = (idx) => {
    setItensTabela((prev) => prev.filter((_, i) => i !== idx));
    toast.success("Item removido");
  };

  const { confirm, ConfirmDialog: ConfirmExcluirDialog } = useConfirm();

  const handleExcluir = async () => {
    const ok = await confirm({
      title: "Confirmar Exclusão",
      description: `Tem certeza que deseja excluir a tabela "${formData.nome}"? Esta ação não pode ser desfeita.`,
      confirmText: "Excluir",
    });
    if (!ok) return;
    if (!podeExcluir) {
      toast.error("Seu perfil não permite excluir tabelas de preço");
      return;
    }
    if (tabela?.id) {
      await deleteInContext("TabelaPreco", tabela.id);
      queryClient.invalidateQueries({ queryKey: ["tabelas-preco"] });
    }
    onSubmit?.({ ...formData, _action: "delete" });
  };

  const handleAlternarStatus = () => setFormData((prev) => ({ ...prev, ativo: !prev.ativo }));

  const handleSalvar = async () => {
    if (!formData.nome || !formData.tipo || !formData.data_inicio) {
      toast.error("Preencha: Nome, Tipo e Data Início");
      return;
    }
    if (!contextoValido) {
      toast.error("Selecione um grupo ou empresa antes de salvar a tabela de preço");
      return;
    }
    if (tabela?.id ? !podeEditar : !podeCriar) {
      toast.error("Seu perfil não permite salvar tabelas de preço");
      return;
    }
    setSalvando(true);
    try {
      const existentes = await filterInContext("TabelaPreco", {}, "codigo", 500);
      const nomeNorm = String(formData.nome || "").trim().toLowerCase();
      const codigoNorm = String(formData.codigo || "").trim().toLowerCase();
      const duplicado = (Array.isArray(existentes) ? existentes : []).find(
        (t) =>
          t.id !== tabela?.id &&
          ((nomeNorm && String(t.nome || "").trim().toLowerCase() === nomeNorm) ||
            (codigoNorm && String(t.codigo || "").trim().toLowerCase() === codigoNorm))
      );
      if (duplicado) {
        toast.error("Já existe uma tabela de preço com este nome ou código neste contexto.");
        setSalvando(false);
        return;
      }
      let codigoFinal = formData.codigo;
      if (!tabela?.id) {
        try {
          const scopeFilter = groupId
            ? { group_id: groupId }
            : empresaAtual?.id
            ? { empresa_id: empresaAtual.id }
            : {};
          const res = await base44.functions.invoke("entityListSorted", {
            entityName: "TabelaPreco",
            filter: scopeFilter,
            sortField: "codigo",
            sortDirection: "desc",
            limit: 1,
          });
          const last = res?.data?.[0];
          const maxCodigo = last ? parseInt(String(last.codigo).replace(/\D/g, ""), 10) || 0 : 0;
          codigoFinal = String(maxCodigo + 1).padStart(3, "0");
        } catch (codeErr) {
          console.warn("[useTabelaPrecoForm] Fallback código sequencial:", codeErr?.message || codeErr);
          codigoFinal = String(Date.now()).slice(-6);
        }
      }
      const dadosTabela = sanitizeOnWrite({
        ...formData,
        codigo: codigoFinal,
        empresa_id: empresaAtual?.id || formData.empresa_id || user?.empresa_selecionada_id || user?.empresa_id,
        group_id: groupId || formData.group_id,
        criado_por: user?.email || "sistema",
      });
      let tabelaId = tabela?.id;
      if (!tabelaId) {
        const tabelaCriada = await createInContext("TabelaPreco", dadosTabela);
        tabelaId = tabelaCriada.id;
      } else {
        await updateInContext("TabelaPreco", tabelaId, dadosTabela);
      }
      if (tabela?.id && Array.isArray(itensExistentes) && itensExistentes.length > 0) {
        for (const itemAntigo of itensExistentes) {
          await deleteInContext("TabelaPrecoItem", itemAntigo.id);
        }
      }
      if (itensTabela.length > 0) {
        for (const item of itensTabela) {
          await createInContext("TabelaPrecoItem", {
            tabela_preco_id: tabelaId,
            produto_id: item.produto_id,
            produto_descricao: item.produto_descricao,
            produto_codigo: item.produto_codigo || "",
            setor_atividade_nome: item.setor_atividade_nome || "",
            grupo_produto_nome: item.grupo_produto_nome || "",
            marca_nome: item.marca_nome || "",
            custo_base: Number(item.custo_base) || 0,
            preco: Number(item.preco) || 0,
            desconto_maximo_percentual: Number(item.desconto_maximo_percentual) || 0,
            margem_percentual: Number(item.margem_percentual) || 0,
            markup_aplicado_ia: item.markup_aplicado_ia || null,
          });
        }
      }
      queryClient.invalidateQueries({ queryKey: ["tabelas-preco"] });
      queryClient.invalidateQueries({ queryKey: ["tabelas-preco-itens"] });
      queryClient.invalidateQueries({ queryKey: ["tabela-preco-itens"] });
      toast.success(`Tabela "${formData.nome}" salva com ${itensTabela.length} produtos!`);
      onSubmit?.({ _salvamentoCompleto: true });
    } catch (error) {
      toast.error("Erro ao salvar: " + (error?.message || "Erro desconhecido"));
    } finally {
      setSalvando(false);
    }
  };

  const listaProdutos = Array.isArray(produtos) ? produtos : [];
  const produtosFiltrados = listaProdutos.filter(
    (p) =>
      !itensTabela.some((i) => i.produto_id === p.id) &&
      (searchProduto === "" || String(p.descricao || "").toLowerCase().includes(searchProduto.toLowerCase()))
  );
  const podeAvancar = Boolean(formData.nome && formData.tipo && formData.data_inicio);
  const produtosDisponiveis = listaProdutos.filter((p) => {
    if (filtroLote.setor_id && p.setor_atividade_id !== filtroLote.setor_id) return false;
    if (filtroLote.grupo_id && p.grupo_produto_id !== filtroLote.grupo_id) return false;
    if (filtroLote.marca_id && p.marca_id !== filtroLote.marca_id) return false;
    if (filtroLote.ncm && !p.ncm?.includes(filtroLote.ncm)) return false;
    if (filtroLote.curva_abc && p.classificacao_abc !== filtroLote.curva_abc) return false;
    if (filtroLote.eh_bitola && p.eh_bitola !== (filtroLote.eh_bitola === "true")) return false;
    return !itensTabela.some((i) => i.produto_id === p.id);
  });

  return {
    formData,
    setFormData,
    activeTab,
    setActiveTab,
    modoInclusao,
    setModoInclusao,
    calculando,
    searchProduto,
    setSearchProduto,
    itensTabela,
    setItensTabela,
    filtroLote,
    setFiltroLote,
    regraCalculo,
    setRegraCalculo,
    produtos: listaProdutos,
    setoresAtividade,
    gruposProduto,
    marcas,
    itensExistentes,
    produtosFiltrados,
    produtosDisponiveis,
    podeAvancar,
    contextoValido,
    podeCriar,
    podeEditar,
    podeExcluir,
    salvando,
    handleAdicionarProdutoIndividual,
    handleAdicionarProdutosLote,
    handleRecalcularPrecos,
    handleSugerirPrecosIA,
    handleRemoverItem,
    handleExcluir,
    handleAlternarStatus,
    handleSalvar,
    ConfirmExcluirDialog,
  };
}
