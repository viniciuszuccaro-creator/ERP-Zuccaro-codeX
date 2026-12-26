import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import useContextoVisual from "@/components/lib/useContextoVisual";
import { useUser } from "@/components/lib/UserContext";
import usePermissions from "@/components/lib/usePermissions";
import { sanitizeOnWrite } from "@/components/lib/sanitizeOnWrite";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { toast } from "sonner";

/**
 * Hook extraído de TabelaPrecoFormCompleto.jsx
 * Encapsula estado, queries, handlers de tabela de preço + itens + IA PriceBrain.
 */
export default function useTabelaPrecoForm({ tabela, onSubmit }) {
  const queryClient = useQueryClient();
  const [salvando, setSalvando] = useState(false);
  const { user } = useUser();
  const { empresaAtual, grupoAtual, filterInContext, createInContext, updateInContext, deleteInContext, contextoKey } = useContextoVisual();
  const { canCreate, canEdit, canDelete, isLoading: permissionsLoading } = usePermissions();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const contextKey = empresaAtual?.id || groupId || "sem-contexto";
  const contextoValido = contextKey !== "sem-contexto";
  const podeCriar = !permissionsLoading && (canCreate("Cadastros", "Tabela de Preco") || canCreate("Cadastros", "TabelaPreco") || canCreate("Cadastros", null));
  const podeEditar = !permissionsLoading && (canEdit("Cadastros", "Tabela de Preco") || canEdit("Cadastros", "TabelaPreco") || canEdit("Cadastros", null));
  const podeExcluir = !permissionsLoading && (canDelete("Cadastros", "Tabela de Preco") || canDelete("Cadastros", "TabelaPreco") || canDelete("Cadastros", null));

  const [formData, setFormData] = useState({
    codigo: tabela?.codigo || '', nome: tabela?.nome || '', descricao: tabela?.descricao || '', tipo: tabela?.tipo || 'Padrão',
    data_inicio: tabela?.data_inicio || new Date().toISOString().split('T')[0], data_fim: tabela?.data_fim || '',
    ativo: tabela?.ativo !== undefined ? tabela.ativo : true,
    empresa_id: tabela?.empresa_id || empresaAtual?.id || user?.empresa_selecionada_id || '',
    group_id: tabela?.group_id || groupId || '', compartilhar_grupo: tabela?.compartilhar_grupo || false
  });

  const [activeTab, setActiveTab] = useState('config');
  const [modoInclusao, setModoInclusao] = useState('lote');
  const [calculando, setCalculando] = useState(false);
  const [searchProduto, setSearchProduto] = useState('');
  const [itensTabela, setItensTabela] = useState([]);
  const [filtroLote, setFiltroLote] = useState({ setor_id: '', grupo_id: '', marca_id: '', ncm: '', curva_abc: '', eh_bitola: '' });
  const [regraCalculo, setRegraCalculo] = useState({ base: 'custo_medio', tipo: 'markup', valor: 30, aplicar_por_setor: false, markup_por_setor: {} });

  const { data: produtos = [] } = useQuery({
    queryKey: ['Produto', contextoKey, user?.id, 'tabela-preco'],
    queryFn: () => filterInContext('Produto', {}, 'descricao', 500),
    enabled: contextoValido,
  });

  const { data: setoresAtividade = [] } = useQuery({
    queryKey: ['SetorAtividade', contextoKey, user?.id],
    queryFn: () => filterInContext('SetorAtividade', {}, 'nome', 200),
    enabled: contextoValido,
  });

  const { data: gruposProduto = [] } = useQuery({
    queryKey: ['GrupoProduto', contextoKey, user?.id],
    queryFn: () => filterInContext('GrupoProduto', {}, 'nome', 200),
    enabled: contextoValido,
  });

  const { data: marcas = [] } = useQuery({
    queryKey: ['Marca', contextoKey, user?.id],
    queryFn: () => filterInContext('Marca', {}, 'nome', 200),
    enabled: contextoValido,
  });

  const { data: itensExistentes = [] } = useQuery({
    queryKey: ['TabelaPrecoItem', tabela?.id, contextoKey, user?.id],
    queryFn: () => filterInContext('TabelaPrecoItem', { tabela_preco_id: tabela?.id }, 'produto_descricao', 1000),
    enabled: Boolean(tabela?.id && contextoValido),
  });

  useEffect(() => {
    if (itensExistentes.length > 0) setItensTabela(itensExistentes);
  }, [itensExistentes]);

  const handleAdicionarProdutoIndividual = (produto) => {
    if (itensTabela.some(i => i.produto_id === produto.id)) { toast.error('Produto já incluído na tabela'); return; }
    const custoBase = produto.custo_medio || produto.custo_aquisicao || 0;
    const precoVenda = produto.preco_venda || custoBase * 1.3;
    const margem = custoBase > 0 ? ((precoVenda - custoBase) / custoBase * 100) : 0;
    setItensTabela(prev => [...prev, {
      produto_id: produto.id, produto_descricao: produto.descricao, produto_codigo: produto.codigo || '',
      setor_atividade_nome: produto.setor_atividade_nome || '', grupo_produto_nome: produto.grupo_produto_nome || '',
      marca_nome: produto.marca_nome || '', custo_base: custoBase, preco: precoVenda,
      desconto_maximo_percentual: 10, margem_percentual: margem
    }]);
    toast.success(`✅ ${produto.descricao} adicionado`);
    setSearchProduto('');
  };

  const handleAdicionarProdutosLote = () => {
    const filtrados = produtos.filter(p => {
      if (filtroLote.setor_id && p.setor_atividade_id !== filtroLote.setor_id) return false;
      if (filtroLote.grupo_id && p.grupo_produto_id !== filtroLote.grupo_id) return false;
      if (filtroLote.marca_id && p.marca_id !== filtroLote.marca_id) return false;
      if (filtroLote.ncm && !p.ncm?.includes(filtroLote.ncm)) return false;
      if (filtroLote.curva_abc && p.classificacao_abc !== filtroLote.curva_abc) return false;
      if (filtroLote.eh_bitola && p.eh_bitola !== (filtroLote.eh_bitola === 'true')) return false;
      return true;
    });
    const novosItens = filtrados.filter(p => !itensTabela.some(i => i.produto_id === p.id)).map(p => {
      const custoBase = p.custo_medio || p.custo_aquisicao || 0;
      const precoVenda = p.preco_venda || custoBase * 1.3;
      const margem = custoBase > 0 ? ((precoVenda - custoBase) / custoBase * 100) : 0;
      return {
        produto_id: p.id, produto_descricao: p.descricao, produto_codigo: p.codigo || '',
        setor_atividade_nome: p.setor_atividade_nome || '', grupo_produto_nome: p.grupo_produto_nome || '',
        marca_nome: p.marca_nome || '', custo_base: custoBase, preco: precoVenda,
        desconto_maximo_percentual: 10, margem_percentual: margem
      };
    });
    setItensTabela(prev => [...prev, ...novosItens]);
    toast.success(`✅ ${novosItens.length} produtos adicionados`);
  };

  const handleRecalcularPrecos = () => {
    setCalculando(true);
    const itensAtualizados = itensTabela.map(item => {
      let custoBase = item.custo_base;
      if (regraCalculo.base === 'custo_medio') {
        const produtoAtual = produtos.find(p => p.id === item.produto_id);
        custoBase = produtoAtual?.custo_medio || item.custo_base;
      }
      let markup = regraCalculo.valor;
      if (regraCalculo.aplicar_por_setor && item.setor_atividade_nome) {
        markup = regraCalculo.markup_por_setor[item.setor_atividade_nome] || regraCalculo.valor;
      }
      let novoPreco = custoBase;
      switch (regraCalculo.tipo) {
        case 'markup': novoPreco = custoBase * (1 + markup / 100); break;
        case 'margem': novoPreco = custoBase / (1 - markup / 100); break;
        case 'valor_fixo': novoPreco = custoBase + markup; break;
      }
      const margem = custoBase > 0 ? ((novoPreco - custoBase) / custoBase * 100) : 0;
      return { ...item, custo_base: custoBase, preco: novoPreco, margem_percentual: margem };
    });
    setItensTabela(itensAtualizados);
    setCalculando(false);
    toast.success(`✅ ${itensAtualizados.length} preços recalculados`);
  };

  const handleSugerirPrecosIA = async () => {
    if (itensTabela.length === 0) { toast.error('Adicione produtos à tabela primeiro'); return; }
    setCalculando(true);
    try {
      const amostra = itensTabela.slice(0, 15).map(i => ({
        descricao: i.produto_descricao, setor: i.setor_atividade_nome,
        grupo: i.grupo_produto_nome, marca: i.marca_nome,
        custo_base: i.custo_base, preco_atual: i.preco, margem_atual: i.margem_percentual
      }));
      const resultado = await base44.integrations.Core.InvokeLLM({
        prompt: `Você é o PriceBrain 3.0, IA especialista em precificação estratégica V21.0.\n\nAnalise esta amostra de produtos da tabela "${formData.nome}" (tipo: ${formData.tipo}):\n\n${JSON.stringify(amostra, null, 2)}`,
        response_json_schema: {
          type: "object",
          properties: {
            markup_sugerido_geral: { type: "number" },
            markup_por_setor: { type: "object", additionalProperties: { type: "number" } },
            estrategia: { type: "string" },
            produtos_promocao: { type: "array", items: { type: "string" } },
            observacoes: { type: "string" }
          }
        }
      });
      const itensAtualizados = itensTabela.map(item => {
        const custoBase = item.custo_base;
        const markupSetor = resultado.markup_por_setor[item.setor_atividade_nome] || resultado.markup_sugerido_geral;
        const novoPreco = custoBase * (1 + markupSetor / 100);
        const margem = ((novoPreco - custoBase) / custoBase * 100);
        return {
          ...item, preco: novoPreco, preco_sugerido_ia: novoPreco, margem_percentual: margem,
          markup_aplicado_ia: markupSetor,
          sugestao_ia: resultado.produtos_promocao.includes(item.produto_id) ? '🎯 Giro baixo - promoção recomendada' : null
        };
      });
      setItensTabela(itensAtualizados);
      toast.success(`✨ IA PriceBrain 3.0: ${resultado.estrategia}`);
      if (resultado.observacoes) setTimeout(() => toast.info(`💡 ${resultado.observacoes}`), 1500);
      setRegraCalculo(prev => ({ ...prev, aplicar_por_setor: true, markup_por_setor: resultado.markup_por_setor }));
    } catch (error) {
      toast.error('❌ Erro ao consultar IA: ' + error.message);
    } finally {
      setCalculando(false);
    }
  };

  const handleRemoverItem = (idx) => {
    setItensTabela(prev => prev.filter((_, i) => i !== idx));
    toast.success('Item removido');
  };
  const { confirm, ConfirmDialog: ConfirmExcluirDialog } = useConfirm();

  const handleExcluir = async () => {
    const ok = await confirm({
      title: 'Confirmar Exclusão',
      description: `Tem certeza que deseja excluir a tabela "${formData.nome}"? Esta ação não pode ser desfeita.`,
      confirmText: 'Excluir'
    });
    if (!ok) return;
    if (!podeExcluir) { toast.error('Seu perfil não permite excluir tabelas de preço'); return; }
    if (tabela?.id) {
      await deleteInContext('TabelaPreco', tabela.id);
      queryClient.invalidateQueries({ queryKey: ['tabelas-preco'] });
    }
    if (onSubmit) onSubmit({ ...formData, _action: 'delete' });
  };

  const handleAlternarStatus = () => setFormData({ ...formData, ativo: !formData.ativo });

  const handleSalvar = async () => {
    if (!formData.nome || !formData.tipo || !formData.data_inicio) { toast.error('❌ Preencha: Nome, Tipo e Data Início'); return; }
    if (!contextoValido) { toast.error('Selecione um grupo ou empresa antes de salvar a tabela de preço'); return; }
    if (tabela?.id ? !podeEditar : !podeCriar) { toast.error('Seu perfil não permite salvar tabelas de preço'); return; }
    setSalvando(true);
    try {
      const scopeFilter = groupId ? { group_id: groupId } : (empresaAtual?.id ? { empresa_id: empresaAtual.id } : {});
      if (base44.entities?.TabelaPreco?.filter) {
        const dupNomeRes = await base44.entities.TabelaPreco.filter({ ...scopeFilter, nome: formData.nome }, 'created_date', 10);
        const dupNomeList = Array.isArray(dupNomeRes) ? dupNomeRes : dupNomeRes?.items || [];
        if (dupNomeList.some(t => t.id !== tabela?.id)) {
          toast.error(`Já existe uma tabela de preço com o nome "${formData.nome}".`);
          setSalvando(false);
          return;
        }
      }
      let codigoFinal = formData.codigo;
      if (!tabela?.id) {
        try {
          const res = await base44.functions.invoke('entityListSorted', {
            entityName: 'TabelaPreco', filter: scopeFilter,
            sortField: 'codigo', sortDirection: 'desc', limit: 1,
          });
          const last = res?.data?.[0];
          const maxCodigo = last ? (parseInt(String(last.codigo).replace(/\D/g, ''), 10) || 0) : 0;
          codigoFinal = String(maxCodigo + 1).padStart(3, '0');
        } catch { codigoFinal = String(Date.now()).slice(-6); }
      }
      const dadosTabela = sanitizeOnWrite({
        ...formData,
        codigo: codigoFinal,
        empresa_id: empresaAtual?.id || formData.empresa_id || user?.empresa_selecionada_id || user?.empresa_id,
        group_id: groupId || formData.group_id,
        criado_por: user?.email || 'sistema'
      });
      let tabelaId = tabela?.id;
      if (!tabelaId) {
        const tabelaCriada = await createInContext('TabelaPreco', dadosTabela);
        tabelaId = tabelaCriada.id;
      } else {
        await updateInContext('TabelaPreco', tabelaId, dadosTabela);
      }
      if (tabela?.id && itensExistentes.length > 0) {
        for (const itemAntigo of itensExistentes) await deleteInContext('TabelaPrecoItem', itemAntigo.id);
      }
      if (itensTabela.length > 0) {
        for (const item of itensTabela) {
          await createInContext('TabelaPrecoItem', sanitizeOnWrite({
            tabela_preco_id: tabelaId, produto_id: item.produto_id, produto_descricao: item.produto_descricao,
            produto_codigo: item.produto_codigo || '', setor_atividade_nome: item.setor_atividade_nome || '',
            grupo_produto_nome: item.grupo_produto_nome || '', marca_nome: item.marca_nome || '',
            custo_base: Number(item.custo_base) || 0, preco: Number(item.preco) || 0,
            desconto_maximo_percentual: Number(item.desconto_maximo_percentual) || 0,
            margem_percentual: Number(item.margem_percentual) || 0, markup_aplicado_ia: item.markup_aplicado_ia || null
          }));
        }
      }
      queryClient.invalidateQueries({ queryKey: ['tabelas-preco'] });
      queryClient.invalidateQueries({ queryKey: ['tabelas-preco-itens'] });
      queryClient.invalidateQueries({ queryKey: ['tabela-preco-itens'] });
      toast.success(`✅ Tabela "${formData.nome}" salva com ${itensTabela.length} produtos!`);
      if (onSubmit) onSubmit({ _salvamentoCompleto: true });
    } catch (error) {
      toast.error('❌ Erro ao salvar: ' + error.message);
    } finally {
      setSalvando(false);
    }
  };

  const produtosFiltrados = produtos.filter(p => !itensTabela.some(i => i.produto_id === p.id) && (searchProduto === '' || p.descricao.toLowerCase().includes(searchProduto.toLowerCase())));
  const podeAvancar = formData.nome && formData.tipo && formData.data_inicio;
  const produtosDisponiveis = produtos.filter(p => {
    if (filtroLote.setor_id && p.setor_atividade_id !== filtroLote.setor_id) return false;
    if (filtroLote.grupo_id && p.grupo_produto_id !== filtroLote.grupo_id) return false;
    if (filtroLote.marca_id && p.marca_id !== filtroLote.marca_id) return false;
    if (filtroLote.ncm && !p.ncm?.includes(filtroLote.ncm)) return false;
    if (filtroLote.curva_abc && p.classificacao_abc !== filtroLote.curva_abc) return false;
    if (filtroLote.eh_bitola && p.eh_bitola !== (filtroLote.eh_bitola === 'true')) return false;
    return !itensTabela.some(i => i.produto_id === p.id);
  });

  return {
    formData, setFormData, activeTab, setActiveTab, modoInclusao, setModoInclusao, calculando, searchProduto, setSearchProduto,
    itensTabela, setItensTabela, filtroLote, setFiltroLote, regraCalculo, setRegraCalculo,
    produtos, setoresAtividade, gruposProduto, marcas, itensExistentes, produtosFiltrados, produtosDisponiveis, podeAvancar,
    contextoValido, podeCriar, podeEditar, podeExcluir, salvando,
    handleAdicionarProdutoIndividual, handleAdicionarProdutosLote, handleRecalcularPrecos, handleSugerirPrecosIA,
    handleRemoverItem, handleExcluir, handleAlternarStatus, handleSalvar, ConfirmExcluirDialog
  };
}
