import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";

/**
 * Hook: estado, queries, mutations, IA e validação de estoque para OP
 */
export default function useFormularioOP(op, onClose) {
  const queryClient = useQueryClient();
  const { filterInContext, empresaAtual, grupoAtual, contexto, carimbarContexto, createInContext, updateInContext } = useContextoVisual();
  const { hasPermission, isLoading: permissionsLoading } = usePermissions();
  const podeSalvar = !permissionsLoading && (hasPermission("Producao", null, "criar") || hasPermission("Producao", null, "editar"));
  const contextoKey = `${grupoAtual?.id || 'sem-grupo'}-${empresaAtual?.id || 'sem-empresa'}`;

  const [formData, setFormData] = useState(op || {
    numero_op: "",
    tipo_producao: "Armado Padrão",
    pedido_id: "",
    cliente_nome: "",
    peso_total_kg: 0,
    prioridade: "Normal",
    status: "Planejada",
    observacoes: "",
    itens: [],
  });
  const [seletorProdutoAberto, setSeletorProdutoAberto] = useState(false);
  const [produtosInsuficientes, setProdutosInsuficientes] = useState([]);

  const { data: pedidos = [] } = useQuery({
    queryKey: ["pedidos-op", contextoKey],
    queryFn: () => filterInContext("Pedido", {}, "-created_date", 999),
    enabled: !!contexto,
  });

  const { data: empresas = [] } = useQuery({
    queryKey: ["empresas-op", contextoKey],
    queryFn: () => filterInContext("Empresa", {}, "nome_fantasia", 999),
    enabled: !!contexto,
  });

  const { data: produtosProducaoRaw = [] } = useQuery({
    queryKey: ["produtos-op", contextoKey],
    queryFn: () => filterInContext("Produto", {}, "descricao", 999),
    enabled: !!contexto,
  });

  const produtosProducao = React.useMemo(
    () => produtosProducaoRaw.filter((p) => p.tipo_item === "Matéria-Prima Produção" && p.status === "Ativo"),
    [produtosProducaoRaw]
  );

  React.useEffect(() => {
    if (!op?.id || formData.itens?.length || !produtosProducao.length) return;
    const itensHidratados = (op.materia_prima_prevista || []).map((mp) => {
      const produto = produtosProducao.find((p) => p.id === mp.produto_id);
      return {
        produto_id: mp.produto_id,
        descricao: mp.produto_descricao || produto?.descricao || '',
        codigo: produto?.codigo || '',
        quantidade: mp.quantidade_prevista ?? 0,
        unidade: mp.unidade || produto?.unidade_principal || 'KG',
        estoque_disponivel: produto?.estoque_disponivel ?? produto?.estoque_atual ?? 0,
      };
    });
    if (itensHidratados.length) setFormData((prev) => ({ ...prev, itens: itensHidratados }));
  }, [op?.id, op?.materia_prima_prevista, formData.itens?.length, produtosProducao]);

  const saveMutation = useMutation({
    mutationFn: (data) => {
      if (!podeSalvar) throw new Error("Sem permissão para salvar Ordem de Produção.");
      const stamped = carimbarContexto(data, "empresa_id");
      if (op?.id) return updateInContext("OrdemProducao", op.id, stamped);
      return createInContext("OrdemProducao", stamped);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ordens-producao"] });
      toast.success(op?.id ? "OP atualizada!" : "OP criada!");
      if (onClose) onClose();
    },
    onError: (err) => {
      toast.error(err?.message || "Erro ao salvar OP");
    },
  });

  const handleGerarIA = async () => {
    toast.info("IA analisando pedido...");
    try {
      const pedido = pedidos.find((p) => p.id === formData.pedido_id);
      if (!pedido) { toast.error("Selecione um pedido primeiro"); return; }
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `Analise este pedido e sugira otimização de produção:\nPedido: ${pedido.numero_pedido}\nCliente: ${pedido.cliente_nome}\nItens Armado: ${JSON.stringify(pedido.itens_armado_padrao || [])}\nItens Corte/Dobra: ${JSON.stringify(pedido.itens_corte_dobra || [])}\nRetorne: sequenciamento, otimização de corte, tempo previsto, riscos e gargalos.`,
        response_json_schema: {
          type: "object",
          properties: {
            sequenciamento_sugerido: { type: "string" },
            otimizacao_corte: { type: "string" },
            tempo_previsto_horas: { type: "number" },
            riscos_identificados: { type: "array", items: { type: "string" } },
            gargalos: { type: "array", items: { type: "string" } },
          },
        },
      });
      setFormData((prev) => ({
        ...prev,
        gargalos_detectados: result.gargalos?.map((g) => ({ tipo: "Gargalo Produtivo", descricao: g, impacto: "Médio", sugestao_ia: result.otimizacao_corte })) || [],
        observacoes: `${prev.observacoes || ""}\n\nAnálise IA:\n${result.sequenciamento_sugerido}\n\nOtimização: ${result.otimizacao_corte}`,
      }));
      toast.success("IA gerou sugestões!");
    } catch (error) {
      console.error("[useFormularioOP] Falha IA:", error);
      toast.error("Erro ao gerar sugestões IA");
    }
  };

  const validarEstoque = () => {
    const insuficientes = [];
    (formData.itens || []).forEach((item) => {
      const produto = produtosProducao.find((p) => p.id === item.produto_id);
      if (produto) {
        const estoqueDisponivel = produto.estoque_disponivel || produto.estoque_atual || 0;
        if (estoqueDisponivel < item.quantidade) {
          insuficientes.push({ produto: produto.descricao, necessario: item.quantidade, disponivel: estoqueDisponivel, faltante: item.quantidade - estoqueDisponivel });
        }
      }
    });
    setProdutosInsuficientes(insuficientes);
    return insuficientes.length === 0;
  };

  const adicionarProduto = (produto) => {
    const itemExistente = formData.itens?.find((i) => i.produto_id === produto.id);
    if (itemExistente) { toast.info("Produto já adicionado. Ajuste a quantidade."); return; }
    setFormData((prev) => ({
      ...prev,
      itens: [
        ...(prev.itens || []),
        {
          produto_id: produto.id,
          descricao: produto.descricao,
          codigo: produto.codigo,
          quantidade: 0,
          unidade: produto.unidade_principal,
          peso_teorico_kg_m: produto.peso_teorico_kg_m || 0,
          estoque_disponivel: produto.estoque_disponivel || produto.estoque_atual || 0,
        },
      ],
    }));
    setSeletorProdutoAberto(false);
    toast.success(`${produto.descricao} adicionado`);
  };

  const atualizarQuantidadeItem = (index, quantidade) => {
    const novosItens = [...(formData.itens || [])];
    novosItens[index] = { ...novosItens[index], quantidade: parseFloat(quantidade) || 0 };
    setFormData((prev) => ({ ...prev, itens: novosItens }));
  };

  const removerItem = (index) => {
    setFormData((prev) => ({ ...prev, itens: (prev.itens || []).filter((_, i) => i !== index) }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validarEstoque()) { toast.error("Estoque insuficiente de matéria-prima!"); return; }
    const { itens, ...resto } = formData;
    const mpDoForm = (itens || []).map((i) => ({
      produto_id: i.produto_id,
      produto_descricao: i.descricao,
      quantidade_prevista: Number(i.quantidade || 0),
      quantidade_consumida: (formData.materia_prima_prevista || []).find((mp) => mp.produto_id === i.produto_id)?.quantidade_consumida || 0,
      unidade: i.unidade,
    }));
    const mpExistente = (formData.materia_prima_prevista || [])
      .filter((mp) => !mpDoForm.some((m) => m.produto_id === mp.produto_id));
    saveMutation.mutate({ ...resto, materia_prima_prevista: [...mpExistente, ...mpDoForm] });
  };

  return {
    formData,
    setFormData,
    pedidos,
    empresas,
    produtosProducao,
    seletorProdutoAberto,
    setSeletorProdutoAberto,
    produtosInsuficientes,
    saveMutation,
    handleGerarIA,
    adicionarProduto,
    atualizarQuantidadeItem,
    removerItem,
    handleSubmit,
  };
}
