import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import { base44, isHttpBackendMode } from "@/api/base44Client";
import { createTabelaPrecoAtomicHttp, updateTabelaPrecoAtomicHttp } from "@/api/tabelaPrecoHttp";
import { buildTabelaPrecoCreateAtomicPayload, buildTabelaPrecoUpdateAtomicPayload } from "./tabelaPreco/tabelaPrecoHttpPolicy";
import { validarPrecificacaoTabelaIA } from '@/components/lib/iaResponsePolicy';
import useCadastroRecordState from './useCadastroRecordState';
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, DollarSign, Plus, Calculator, Sparkles, Package, Search, X, Save, Factory, Award, Boxes, TrendingUp, CheckCircle2, Trash2, Power, PowerOff } from "lucide-react";
import { toast } from "sonner";
import useContextoVisual from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import CadastroCodigoRegistroField from "@/components/cadastros/CadastroCodigoRegistroField";

/**
 * V21.0 - TABELA DE PREÇO RECONSTRUÍDA
 * ✅ Filtros por Setor + Grupo + Marca (Dupla Classificação)
 * ✅ Multiempresa e compartilhamento
 * ✅ IA PriceBrain 3.0 com análise de mercado
 * ✅ Histórico de alterações
 */
export default function TabelaPrecoFormCompleto({ tabela, onSubmit, windowMode = false }) {
  const queryClient = useQueryClient();
  const [salvando, setSalvando] = useState(false);
  const [user, setUser] = useState(null);
  const {
    empresaAtual,
    grupoAtual,
    filterInContext,
    createInContext,
    updateInContext,
    deleteInContext
  } = useContextoVisual();
  const { canCreate, canEdit, canDelete, hasFieldPermission } = usePermissions();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const contextKey = empresaAtual?.id || groupId || "sem-contexto";
  const contextoValido = contextKey !== "sem-contexto";
  const podeCriar = canCreate("Cadastros", "Tabela de Preco") || canCreate("Cadastros", "TabelaPreco") || canCreate("Cadastros", null);
  const podeEditar = canEdit("Cadastros", "Tabela de Preco") || canEdit("Cadastros", "TabelaPreco") || canEdit("Cadastros", null);
  const podeExcluir = canDelete("Cadastros", "Tabela de Preco") || canDelete("Cadastros", "TabelaPreco") || canDelete("Cadastros", null);
  const podeEditarCodigoLegado = hasFieldPermission('Cadastros', 'Produtos', 'TabelaPreco', 'codigo_tabela_legado', 'editar');
  
  useEffect(() => {
    const loadUser = async () => {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    };
    loadUser();
  }, []);

  const [formData, setFormData] = useCadastroRecordState({
    nome: tabela?.nome || '',
    codigo_tabela_legado: tabela?.codigo_tabela_legado || '',
    descricao: tabela?.descricao || '',
    tipo: tabela?.tipo || 'Padrão',
    data_inicio: tabela?.data_inicio || new Date().toISOString().split('T')[0],
    data_fim: tabela?.data_fim || '',
    ativo: tabela?.ativo !== undefined ? tabela.ativo : true,
    empresa_id: tabela?.empresa_id || empresaAtual?.id || user?.empresa_selecionada_id || '',
    group_id: tabela?.group_id || groupId || '',
    compartilhar_grupo: tabela?.compartilhar_grupo || false
  }, JSON.stringify([tabela?.id ?? null, tabela?.updated_date ?? null, groupId, empresaAtual?.id ?? null]));

  const [activeTab, setActiveTab] = useState('config');
  const [modoInclusao, setModoInclusao] = useState('lote');
  const [calculando, setCalculando] = useState(false);
  const [searchProduto, setSearchProduto] = useState('');
  const [itensTabela, setItensTabela] = useCadastroRecordState([], JSON.stringify([tabela?.id ?? null, groupId, empresaAtual?.id ?? null]));

  const { data: produtos = [] } = useQuery({
    queryKey: ['produtos', contextKey],
    queryFn: () => filterInContext('Produto', {}, 'descricao', 500),
    enabled: contextoValido,
  });

  const { data: setoresAtividade = [] } = useQuery({
    queryKey: ['setores-atividade', contextKey],
    queryFn: () => filterInContext('SetorAtividade', {}, 'nome', 200),
    enabled: contextoValido,
  });

  const { data: gruposProduto = [] } = useQuery({
    queryKey: ['grupos-produto', contextKey],
    queryFn: () => filterInContext('GrupoProduto', {}, 'nome', 200),
    enabled: contextoValido,
  });

  const { data: marcas = [] } = useQuery({
    queryKey: ['marcas', contextKey],
    queryFn: () => filterInContext('Marca', {}, 'nome', 200),
    enabled: contextoValido,
  });

  const { data: itensExistentes = [] } = useQuery({
    queryKey: ['tabela-preco-itens', tabela?.id, contextKey],
    queryFn: () => tabela?.id 
      ? filterInContext('TabelaPrecoItem', { tabela_preco_id: tabela.id }, 'produto_descricao', 1000)
      : Promise.resolve([]),
    enabled: !!tabela?.id && contextoValido
  });

  useEffect(() => {
    if (itensExistentes.length > 0) {
      setItensTabela(itensExistentes);
    }
  }, [itensExistentes]);

  const [filtroLote, setFiltroLote] = useState({
    setor_id: '',
    grupo_id: '',
    marca_id: '',
    ncm: '',
    curva_abc: '',
    eh_bitola: ''
  });

  const [regraCalculo, setRegraCalculo] = useState({
    base: 'custo_medio',
    tipo: 'markup',
    valor: 30,
    aplicar_por_setor: false,
    markup_por_setor: {}
  });

  const revisaoPrecificacao = useRef(0);
  useLayoutEffect(() => {
    return () => { revisaoPrecificacao.current += 1; };
  }, [contextKey, tabela?.id, formData, itensTabela, regraCalculo]);

  const handleAdicionarProdutoIndividual = (produto) => {
    if (itensTabela.some(i => i.produto_id === produto.id)) {
      toast.error('Produto já incluído na tabela');
      return;
    }

    const custoBase = produto.custo_medio || produto.custo_aquisicao || 0;
    const precoVenda = produto.preco_venda || custoBase * 1.3;
    const margem = custoBase > 0 ? ((precoVenda - custoBase) / custoBase * 100) : 0;
    
    const novoItem = {
      produto_id: produto.id,
      produto_descricao: produto.descricao,
      produto_codigo: produto.codigo || '',
      setor_atividade_nome: produto.setor_atividade_nome || '',
      grupo_produto_nome: produto.grupo_produto_nome || '',
      marca_nome: produto.marca_nome || '',
      custo_base: custoBase,
      preco: precoVenda,
      desconto_maximo_percentual: 10,
      margem_percentual: margem
    };

    setItensTabela(prev => [...prev, novoItem]);
    toast.success(`✅ ${produto.descricao} adicionado`);
    setSearchProduto('');
  };

  const handleAdicionarProdutosLote = () => {
    const produtosFiltrados = produtos.filter(p => {
      if (filtroLote.setor_id && p.setor_atividade_id !== filtroLote.setor_id) return false;
      if (filtroLote.grupo_id && p.grupo_produto_id !== filtroLote.grupo_id) return false;
      if (filtroLote.marca_id && p.marca_id !== filtroLote.marca_id) return false;
      if (filtroLote.ncm && !p.ncm?.includes(filtroLote.ncm)) return false;
      if (filtroLote.curva_abc && p.classificacao_abc !== filtroLote.curva_abc) return false;
      if (filtroLote.eh_bitola && p.eh_bitola !== (filtroLote.eh_bitola === 'true')) return false;
      return true;
    });

    const novosItens = produtosFiltrados
      .filter(p => !itensTabela.some(i => i.produto_id === p.id))
      .map(p => {
        const custoBase = p.custo_medio || p.custo_aquisicao || 0;
        const precoVenda = p.preco_venda || custoBase * 1.3;
        const margem = custoBase > 0 ? ((precoVenda - custoBase) / custoBase * 100) : 0;
        
        return {
          produto_id: p.id,
          produto_descricao: p.descricao,
          produto_codigo: p.codigo || '',
          setor_atividade_nome: p.setor_atividade_nome || '',
          grupo_produto_nome: p.grupo_produto_nome || '',
          marca_nome: p.marca_nome || '',
          custo_base: custoBase,
          preco: precoVenda,
          desconto_maximo_percentual: 10,
          margem_percentual: margem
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
        markup = regraCalculo.markup_por_setor[item.setor_atividade_nome] ?? regraCalculo.valor;
      }

      let novoPreco = custoBase;

      switch (regraCalculo.tipo) {
        case 'markup':
          novoPreco = custoBase * (1 + markup / 100);
          break;
        case 'margem':
          if (markup >= 100) return null;
          novoPreco = custoBase / (1 - markup / 100);
          break;
        case 'valor_fixo':
          novoPreco = custoBase + markup;
          break;
      }

      const margem = custoBase > 0 ? ((novoPreco - custoBase) / custoBase * 100) : 0;
      if (!Number.isFinite(novoPreco) || novoPreco < 0 || !Number.isFinite(margem)) return null;

      return {
        ...item,
        custo_base: custoBase,
        preco: novoPreco,
        margem_percentual: margem
      };
    });

    setCalculando(false);
    if (itensAtualizados.some(item => item === null)) {
      toast.error('Revise os custos e percentuais. A margem precisa ser menor que 100% e o preço não pode ser negativo.');
      return;
    }
    setItensTabela(itensAtualizados);
    toast.success(`✅ ${itensAtualizados.length} preços recalculados`);
  };

  const handleSugerirPrecosIA = async () => {
    if (calculando) return;
    if (itensTabela.length === 0) {
      toast.error('Adicione produtos à tabela primeiro');
      return;
    }

    const revisao = revisaoPrecificacao.current;
    setCalculando(true);

    try {
      const amostra = itensTabela.slice(0, 15).map(i => ({
        produto_id: i.produto_id,
        descricao: i.produto_descricao,
        setor: i.setor_atividade_nome,
        grupo: i.grupo_produto_nome,
        marca: i.marca_nome,
        custo_base: i.custo_base,
        preco_atual: i.preco,
        margem_atual: i.margem_percentual
      }));

      const resultado = validarPrecificacaoTabelaIA(await base44.integrations.Core.InvokeLLM({
        prompt: `Você é o PriceBrain 3.0, IA especialista em precificação estratégica V21.0.

Analise esta amostra de produtos da tabela "${formData.nome}" (tipo: ${formData.tipo}):

${JSON.stringify(amostra, null, 2)}

CONTEXTO V21.0:
- Produtos classificados por Setor + Grupo + Marca (dupla classificação)
- Tipo de tabela: ${formData.tipo}
- Data início: ${formData.data_inicio}

MISSÃO:
1. Analise margem por SETOR (Revenda vs Fábrica vs Almoxarifado)
2. Considere GRUPO (Bitolas vendem com margem menor, produtos acabados com margem maior)
3. Avalie MARCA (marcas premium permitem markup maior)
4. Detecte oportunidades de cross-sell

RETORNE:
- markup_sugerido_geral: markup base (%)
- markup_por_setor: objeto com markup específico por setor {Revenda: 25, Fábrica: 35}
- estrategia: explicação da estratégia (max 200 chars)
- produtos_promocao: IDs de produtos para promoção
- observacoes: insights (max 150 chars)`,
        response_json_schema: {
          type: "object",
          properties: {
            markup_sugerido_geral: { type: "number" },
            markup_por_setor: { 
              type: "object",
              additionalProperties: { type: "number" }
            },
            estrategia: { type: "string" },
            produtos_promocao: { 
              type: "array",
              items: { type: "string" }
            },
            observacoes: { type: "string" }
          }
        }
      }), amostra);

      if (revisaoPrecificacao.current !== revisao) return;
      const itensAtualizados = itensTabela.map(item => {
        const custoBase = item.custo_base;
        const markupSetor = resultado.markup_por_setor[item.setor_atividade_nome] ?? resultado.markup_sugerido_geral;
        const novoPreco = custoBase * (1 + markupSetor / 100);
        const margem = custoBase > 0 ? ((novoPreco - custoBase) / custoBase * 100) : 0;

        return {
          ...item,
          preco: novoPreco,
          preco_sugerido_ia: novoPreco,
          margem_percentual: margem,
          markup_aplicado_ia: markupSetor,
          sugestao_ia: resultado.produtos_promocao.includes(item.produto_id) 
            ? '🎯 Giro baixo - promoção recomendada' 
            : null
        };
      });

      if (itensAtualizados.some(item => !Number.isFinite(item.preco) || item.preco < 0 || !Number.isFinite(item.margem_percentual))) {
        toast.error('A sugestão gerou preços ou margens inválidos. Revise os custos e percentuais antes de tentar novamente.');
        return;
      }
      setItensTabela(itensAtualizados);
      toast.success(`✨ IA PriceBrain 3.0: ${resultado.estrategia}`);
      
      if (resultado.observacoes) {
        toast.info(`💡 ${resultado.observacoes}`);
      }

      setRegraCalculo(prev => ({
        ...prev,
        aplicar_por_setor: true,
        markup_por_setor: resultado.markup_por_setor
      }));
    } catch (error) {
      if (revisaoPrecificacao.current === revisao) toast.error('❌ Erro ao consultar IA: ' + error.message);
    } finally {
      setCalculando(false);
    }
  };

  const handleRemoverItem = (idx) => {
    setItensTabela(prev => prev.filter((_, i) => i !== idx));
    toast.success('Item removido');
  };

  const handleExcluir = async () => {
    if (!window.confirm(`Tem certeza que deseja excluir a tabela "${formData.nome}"? Esta ação não pode ser desfeita.`)) {
      return;
    }
    if (!podeExcluir) {
      toast.error('Seu perfil não permite excluir tabelas de preço');
      return;
    }
    if (tabela?.id) {
      await deleteInContext('TabelaPreco', tabela.id);
      queryClient.invalidateQueries({ queryKey: ['tabelas-preco'] });
    }
    if (onSubmit) {
      onSubmit({ ...formData, _action: 'delete' });
    }
  };

  const handleAlternarStatus = () => {
    const novoStatus = formData.ativo ? false : true;
    setFormData({ ...formData, ativo: novoStatus });
  };

  const handleSalvar = async () => {
    if (!formData.nome || !formData.tipo || !formData.data_inicio) {
      toast.error('❌ Preencha: Nome, Tipo e Data Início');
      return;
    }

    if (!contextoValido) {
      toast.error('Selecione um grupo ou empresa antes de salvar a tabela de preço');
      return;
    }
    if (tabela?.id ? !podeEditar : !podeCriar) {
      toast.error('Seu perfil não permite salvar tabelas de preço');
      return;
    }

    setSalvando(true);

    try {
      const tabelaPrecoHttp = isHttpBackendMode && import.meta.env.VITE_ERP_HTTP_TABELA_PRECO === 'true';
      if (tabelaPrecoHttp) {
        const saved = tabela?.id
          ? await updateTabelaPrecoAtomicHttp(
              tabela.id,
              buildTabelaPrecoUpdateAtomicPayload(tabela, formData, itensExistentes, itensTabela, {
                canEditCodigoLegado: podeEditarCodigoLegado,
              }),
            )
          : await createTabelaPrecoAtomicHttp(
              buildTabelaPrecoCreateAtomicPayload(formData, itensTabela, {
                canEditCodigoLegado: podeEditarCodigoLegado,
              }),
            );
        queryClient.invalidateQueries({ queryKey: ['tabelas-preco'] });
        queryClient.invalidateQueries({ queryKey: ['tabelas-preco-itens'] });
        queryClient.invalidateQueries({ queryKey: ['tabela-preco-itens'] });
        toast.success(`✅ Tabela "${formData.nome}" salva atomicamente com ${itensTabela.length} produtos!`);
        if (onSubmit) {
          onSubmit({ _salvamentoCompleto: true, _http: true, tabela: saved });
        }
        return;
      }

      const dadosTabela = {
        ...formData,
        empresa_id: empresaAtual?.id || formData.empresa_id || user?.empresa_selecionada_id || user?.empresa_id,
        group_id: groupId || formData.group_id,
        criado_por: user?.email || 'sistema'
      };
      if (!podeEditarCodigoLegado) delete dadosTabela.codigo_tabela_legado;

      let tabelaId = tabela?.id;
      
      if (!tabelaId) {
        const tabelaCriada = await createInContext('TabelaPreco', dadosTabela);
        tabelaId = tabelaCriada.id;
        console.log('✅ Tabela criada:', tabelaId);
      } else {
        await updateInContext('TabelaPreco', tabelaId, dadosTabela);
        console.log('✅ Tabela atualizada:', tabelaId);
      }

      if (tabela?.id && itensExistentes.length > 0) {
        console.log('🗑️ Deletando itens antigos...');
        for (const itemAntigo of itensExistentes) {
          await deleteInContext('TabelaPrecoItem', itemAntigo.id);
        }
      }

      if (itensTabela.length > 0) {
        console.log('💾 Salvando', itensTabela.length, 'produtos...');
        for (const item of itensTabela) {
          const itemData = {
            tabela_preco_id: tabelaId,
            produto_id: item.produto_id,
            produto_descricao: item.produto_descricao,
            produto_codigo: item.produto_codigo || '',
            setor_atividade_nome: item.setor_atividade_nome || '',
            grupo_produto_nome: item.grupo_produto_nome || '',
            marca_nome: item.marca_nome || '',
            custo_base: Number(item.custo_base) || 0,
            preco: Number(item.preco) || 0,
            desconto_maximo_percentual: Number(item.desconto_maximo_percentual) || 0,
            margem_percentual: Number(item.margem_percentual) || 0,
            markup_aplicado_ia: item.markup_aplicado_ia || null
          };
          
          await createInContext('TabelaPrecoItem', itemData);
        }
      }

      queryClient.invalidateQueries({ queryKey: ['tabelas-preco'] });
      queryClient.invalidateQueries({ queryKey: ['tabelas-preco-itens'] });
      queryClient.invalidateQueries({ queryKey: ['tabela-preco-itens'] });
      
      toast.success(`✅ Tabela "${formData.nome}" salva com ${itensTabela.length} produtos!`);
      
      if (onSubmit) {
        onSubmit({ _salvamentoCompleto: true });
      }
    } catch (error) {
      console.error('❌ Erro ao salvar:', error);
      toast.error('❌ Erro ao salvar: ' + error.message);
    } finally {
      setSalvando(false);
    }
  };

  const produtosFiltrados = produtos.filter(p => 
    !itensTabela.some(i => i.produto_id === p.id) &&
    (searchProduto === '' || p.descricao.toLowerCase().includes(searchProduto.toLowerCase()))
  );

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

  const content = (
    <div className={`space-y-4 flex flex-col ${windowMode ? 'h-full p-6' : ''}`}>
      <Alert className="border-sky-300 bg-sky-50">
        <Sparkles className="w-4 h-4 text-sky-600" />
        <AlertDescription className="text-sm text-sky-900">
          🚀 <strong>V21.0:</strong> Tabela de Preço reconstruída com Dupla Classificação, Multiempresa e IA PriceBrain 3.0
        </AlertDescription>
      </Alert>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <TabsList className="grid w-full grid-cols-3" aria-label="Abas da tabela de preço">
          <TabsTrigger value="config">
            <DollarSign className="w-4 h-4 mr-2" />
            Configuração
          </TabsTrigger>
          <TabsTrigger value="itens" disabled={!podeAvancar}>
            <Package className="w-4 h-4 mr-2" />
            Produtos ({itensTabela.length})
          </TabsTrigger>
          <TabsTrigger value="calculo" disabled={itensTabela.length === 0}>
            <Calculator className="w-4 h-4 mr-2" />
            IA + Motor
          </TabsTrigger>
        </TabsList>

        <div className="flex-1 overflow-y-auto">
          <TabsContent value="config" className="space-y-4 mt-4">
            <Card className="border-blue-200 bg-blue-50">
              <CardContent className="p-4 space-y-4">
                <h3 className="font-bold text-blue-900">⚙️ Identificação da Tabela</h3>

                <CadastroCodigoRegistroField
                  hasId={Boolean(tabela?.id)}
                  entityId={tabela?.id}
                  value={tabela?.codigo}
                  action="codigo-registro-tabela-preco"
                />

                <div>
                  <Label htmlFor="tabelaprecoform-nome-da-tabela">Nome da Tabela *</Label>
                  <Input id="tabelaprecoform-nome-da-tabela"
                    value={formData.nome}
                    onChange={(e) => setFormData({...formData, nome: e.target.value})}
                    placeholder="Ex: Atacado SP, Varejo Nacional, Tabela Obra"
                    required
                    data-permission="Cadastros.TabelaPreco.editar"
                    data-action="editar-nome-tabela-preco"
                    data-sensitive
                  />
                </div>

                <div>
                  <Label htmlFor="tabelaprecoform-codigo-da-tabela-no-erp-antigo">Codigo da tabela no ERP antigo</Label>
                  <Input id="tabelaprecoform-codigo-da-tabela-no-erp-antigo"
                    value={formData.codigo_tabela_legado || ''}
                    onChange={(e) => setFormData({...formData, codigo_tabela_legado: e.target.value.replace(/[^A-Za-z0-9._/-]/g, '').slice(0, 64)})}
                    maxLength={64}
                    placeholder="Ex: TAB-01"
                    disabled={!podeEditarCodigoLegado || !contextoValido || (tabela?.id ? !podeEditar : !podeCriar)}
                    data-permission="Cadastros.Produtos.TabelaPreco.codigo_tabela_legado.editar"
                    data-action="editar-codigo-legado-tabela-preco"
                    data-sensitive
                  />
                </div>

                <div>
                  <Label htmlFor="tabelaprecoform-descricao">Descrição</Label>
                  <Input id="tabelaprecoform-descricao"
                    value={formData.descricao}
                    onChange={(e) => setFormData({...formData, descricao: e.target.value})}
                    placeholder="Detalhes sobre aplicação desta tabela"
                    data-permission="Cadastros.TabelaPreco.editar"
                    data-action="editar-descricao-tabela-preco"
                    data-sensitive
                  />
                </div>

                <div>
                  <Label htmlFor="tabelaprecoform-tipo-de-tabela">Tipo de Tabela *</Label>
                  <Select value={formData.tipo} onValueChange={(v) => setFormData({...formData, tipo: v})}>
                    <SelectTrigger data-permission="Cadastros.TabelaPreco.editar" data-action="selecionar-tipo-tabela-preco" data-sensitive id="tabelaprecoform-tipo-de-tabela">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Padrão">Padrão</SelectItem>
                      <SelectItem value="Atacado">Atacado</SelectItem>
                      <SelectItem value="Varejo">Varejo</SelectItem>
                      <SelectItem value="Obra">Obra/Projeto</SelectItem>
                      <SelectItem value="Marketplace">Marketplace</SelectItem>
                      <SelectItem value="Promocional">Promocional</SelectItem>
                      <SelectItem value="VIP">VIP/Especial</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="tabelaprecoform-data-inicio">Data Início *</Label>
                    <Input id="tabelaprecoform-data-inicio"
                      type="date"
                      value={formData.data_inicio}
                      onChange={(e) => setFormData({...formData, data_inicio: e.target.value})}
                      required
                      data-permission="Cadastros.TabelaPreco.editar"
                      data-action="editar-data-inicio-tabela-preco"
                      data-sensitive
                    />
                  </div>

                  <div>
                    <Label htmlFor="tabelaprecoform-data-fim-opcional">Data Fim (Opcional)</Label>
                    <Input id="tabelaprecoform-data-fim-opcional"
                      type="date"
                      value={formData.data_fim}
                      onChange={(e) => setFormData({...formData, data_fim: e.target.value})}
                      data-permission="Cadastros.TabelaPreco.editar"
                      data-action="editar-data-fim-tabela-preco"
                      data-sensitive
                    />
                    <p className="text-xs text-slate-500 mt-1">Deixe vazio para vigência indeterminada</p>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 bg-white rounded border">
                  <div>
                    <Label>Compartilhar com Grupo</Label>
                    <p className="text-xs text-slate-500">Todas empresas do grupo podem usar</p>
                  </div>
                  <Switch
                    checked={formData.compartilhar_grupo}
                    onCheckedChange={(v) => setFormData({...formData, compartilhar_grupo: v})}
                    disabled={!contextoValido || (tabela?.id ? !podeEditar : !podeCriar)}
                    data-permission="Cadastros.TabelaPreco.compartilhar"
                    data-action="alternar-compartilhar-grupo-tabela-preco"
                    data-sensitive
                    aria-label="Compartilhar com Grupo" />
                </div>

                <div className="flex items-center justify-between p-3 bg-white rounded border">
                  <div>
                    <Label>Tabela Ativa</Label>
                    <p className="text-xs text-slate-500">Disponível para uso em pedidos</p>
                  </div>
                  <Switch
                    checked={formData.ativo}
                    onCheckedChange={(v) => setFormData({...formData, ativo: v})}
                    disabled={!contextoValido || (tabela?.id ? !podeEditar : !podeCriar)}
                    data-permission="Cadastros.TabelaPreco.alterarStatus"
                    data-action="alternar-status-tabela-preco"
                    data-sensitive
                    aria-label="Tabela Ativa" />
                </div>

                {podeAvancar && (
                  <Alert className="border-green-200 bg-green-50">
                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                    <AlertDescription className="text-sm text-green-900">
                      ✅ Configuração OK! Avance para "Produtos" ou salve apenas a estrutura.
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="itens" className="space-y-4 mt-4">
            <div className="flex gap-2">
              <Button 
                type="button" 
                size="sm"
                variant={modoInclusao === 'individual' ? 'default' : 'outline'}
                onClick={() => setModoInclusao('individual')}
                data-permission="Cadastros.TabelaPreco.editar"
                data-action="selecionar-inclusao-individual-tabela-preco"
              >
                <Plus className="w-4 h-4 mr-2" />
                Individual
              </Button>
              <Button 
                type="button" 
                size="sm"
                variant={modoInclusao === 'lote' ? 'default' : 'outline'}
                onClick={() => setModoInclusao('lote')}
                data-permission="Cadastros.TabelaPreco.editar"
                data-action="selecionar-inclusao-lote-tabela-preco"
              >
                <Package className="w-4 h-4 mr-2" />
                Em Lote (V21.0)
              </Button>
            </div>

            {modoInclusao === 'individual' && (
              <Card>
                <CardHeader className="bg-slate-50 border-b pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Search className="w-4 h-4" />
                    Buscar Produto
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-3">
                  <Input
                    type="search"
                    autoComplete="off"
                    spellCheck={false}
                    aria-label="Buscar produto para incluir na tabela de preço"
                    placeholder="Digite para buscar…"
                    value={searchProduto}
                    onChange={(e) => setSearchProduto(e.target.value)}
                    data-permission="Cadastros.TabelaPreco.visualizar"
                    data-action="buscar-produto-tabela-preco"
                  />
                  
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {produtosFiltrados.slice(0, 20).map(produto => (
                      <div key={produto.id} className="flex items-center justify-between p-3 border rounded hover:bg-slate-50 transition-colors">
                        <div className="flex-1">
                          <p className="font-semibold text-sm">{produto.descricao}</p>
                          <div className="flex gap-3 text-xs text-slate-600 mt-1">
                            <span>Código: {produto.codigo || '-'}</span>
                            <span>Custo: R$ {(produto.custo_medio || 0).toFixed(2)}</span>
                            {produto.setor_atividade_nome && (
                              <Badge variant="outline" className="text-xs">{produto.setor_atividade_nome}</Badge>
                            )}
                          </div>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleAdicionarProdutoIndividual(produto)}
                          data-permission="Cadastros.TabelaPreco.editar"
                          data-action="adicionar-produto-individual-tabela-preco"
                          data-sensitive
                        >
                          <Plus className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                  </div>

                  {produtosFiltrados.length === 0 && (
                    <p className="text-center text-slate-500 py-4 text-sm">
                      {searchProduto ? 'Nenhum produto encontrado' : 'Todos os produtos já foram adicionados'}
                    </p>
                  )}
                </CardContent>
              </Card>
            )}

            {modoInclusao === 'lote' && (
              <Card>
                <CardHeader className="bg-sky-50 border-b pb-3">
                  <CardTitle className="text-base">🎯 V21.0: Filtros por Dupla Classificação</CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-4">
                  <Alert className="border-sky-200 bg-sky-50">
                    <AlertDescription className="text-xs text-sky-900">
                      💡 Combine Setor + Grupo + Marca para inclusão cirúrgica de produtos
                    </AlertDescription>
                  </Alert>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <Label htmlFor="tabelaprecoform-setor-de-atividade" className="text-xs">Setor de Atividade</Label>
                      <Select value={filtroLote.setor_id} onValueChange={(v) => setFiltroLote({...filtroLote, setor_id: v})}>
                        <SelectTrigger className="h-9" data-permission="Cadastros.TabelaPreco.editar" data-action="filtrar-setor-tabela-preco" id="tabelaprecoform-setor-de-atividade">
                          <SelectValue placeholder="Todos" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={null}>Todos</SelectItem>
                          {setoresAtividade.map(s => (
                            <SelectItem key={s.id} value={s.id}>
                              {s.icone} {s.nome}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="tabelaprecoform-grupo-linha" className="text-xs">Grupo/Linha</Label>
                      <Select value={filtroLote.grupo_id} onValueChange={(v) => setFiltroLote({...filtroLote, grupo_id: v})}>
                        <SelectTrigger className="h-9" data-permission="Cadastros.TabelaPreco.editar" data-action="filtrar-grupo-tabela-preco" id="tabelaprecoform-grupo-linha">
                          <SelectValue placeholder="Todos" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={null}>Todos</SelectItem>
                          {gruposProduto.map(g => (
                            <SelectItem key={g.id} value={g.id}>{g.nome_grupo}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="tabelaprecoform-marca" className="text-xs">Marca</Label>
                      <Select value={filtroLote.marca_id} onValueChange={(v) => setFiltroLote({...filtroLote, marca_id: v})}>
                        <SelectTrigger className="h-9" data-permission="Cadastros.TabelaPreco.editar" data-action="filtrar-marca-tabela-preco" id="tabelaprecoform-marca">
                          <SelectValue placeholder="Todas" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={null}>Todas</SelectItem>
                          {marcas.map(m => (
                            <SelectItem key={m.id} value={m.id}>{m.nome_marca}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="tabelaprecoform-ncm-inicio" className="text-xs">NCM (Início)</Label>
                      <Input id="tabelaprecoform-ncm-inicio"
                        className="h-9"
                        value={filtroLote.ncm}
                        onChange={(e) => setFiltroLote({...filtroLote, ncm: e.target.value})}
                        placeholder="Ex: 7214"
                        data-permission="Cadastros.TabelaPreco.editar"
                        data-action="filtrar-ncm-tabela-preco"
                      />
                    </div>

                    <div>
                      <Label htmlFor="tabelaprecoform-curva-abc" className="text-xs">Curva ABC</Label>
                      <Select value={filtroLote.curva_abc} onValueChange={(v) => setFiltroLote({...filtroLote, curva_abc: v})}>
                        <SelectTrigger className="h-9" data-permission="Cadastros.TabelaPreco.editar" data-action="filtrar-curva-abc-tabela-preco" id="tabelaprecoform-curva-abc">
                          <SelectValue placeholder="Todos" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={null}>Todos</SelectItem>
                          <SelectItem value="A">A</SelectItem>
                          <SelectItem value="B">B</SelectItem>
                          <SelectItem value="C">C</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="tabelaprecoform-tipo" className="text-xs">Tipo</Label>
                      <Select value={filtroLote.eh_bitola} onValueChange={(v) => setFiltroLote({...filtroLote, eh_bitola: v})}>
                        <SelectTrigger className="h-9" data-permission="Cadastros.TabelaPreco.editar" data-action="filtrar-tipo-produto-tabela-preco" id="tabelaprecoform-tipo">
                          <SelectValue placeholder="Todos" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={null}>Todos</SelectItem>
                          <SelectItem value="true">Bitolas</SelectItem>
                          <SelectItem value="false">Não-Bitolas</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <Button 
                    type="button" 
                    onClick={handleAdicionarProdutosLote} 
                    className="w-full bg-sky-600 hover:bg-sky-700"
                    disabled={produtosDisponiveis.length === 0}
                    data-permission="Cadastros.TabelaPreco.editar"
                    data-action="adicionar-produtos-lote-tabela-preco"
                    data-sensitive
                  >
                    <Package className="w-4 h-4 mr-2" />
                    Adicionar {produtosDisponiveis.length} Produtos Filtrados
                  </Button>

                  <div className="grid grid-cols-3 gap-2 text-xs text-center">
                    <div className="p-2 bg-sky-50 rounded">
                      <p className="font-semibold text-sky-900">{produtosDisponiveis.length}</p>
                      <p className="text-sky-600">Disponíveis</p>
                    </div>
                    <div className="p-2 bg-green-50 rounded">
                      <p className="font-semibold text-green-900">{itensTabela.length}</p>
                      <p className="text-green-600">Na Tabela</p>
                    </div>
                    <div className="p-2 bg-slate-50 rounded">
                      <p className="font-semibold text-slate-900">{produtos.length}</p>
                      <p className="text-slate-600">Total</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {itensTabela.length > 0 && (
              <Card>
                <CardHeader className="bg-green-50 border-b pb-3">
                  <CardTitle className="text-base">📦 Itens da Tabela ({itensTabela.length})</CardTitle>
                </CardHeader>
                <CardContent className="p-4">
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {itensTabela.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 border rounded hover:bg-slate-50">
                        <div className="flex-1">
                          <p className="font-semibold text-sm">{item.produto_descricao}</p>
                          <div className="flex gap-3 mt-1 text-xs">
                            {item.setor_atividade_nome && (
                              <Badge className="bg-sky-100 text-sky-700 text-xs">
                                <Factory className="w-3 h-3 mr-1" />
                                {item.setor_atividade_nome}
                              </Badge>
                            )}
                            {item.grupo_produto_nome && (
                              <Badge className="bg-cyan-100 text-cyan-700 text-xs">
                                <Boxes className="w-3 h-3 mr-1" />
                                {item.grupo_produto_nome}
                              </Badge>
                            )}
                            {item.marca_nome && (
                              <Badge className="bg-orange-100 text-orange-700 text-xs">
                                <Award className="w-3 h-3 mr-1" />
                                {item.marca_nome}
                              </Badge>
                            )}
                          </div>
                          <div className="flex gap-4 mt-2 text-xs text-slate-600">
                            <span>Custo: <strong>R$ {(item.custo_base || 0).toFixed(2)}</strong></span>
                            <span>Preço: <strong className="text-green-700">R$ {(item.preco || 0).toFixed(2)}</strong></span>
                            <span>Margem: <strong>{(item.margem_percentual || 0).toFixed(1)}%</strong></span>
                            {item.markup_aplicado_ia && (
                              <Badge className="bg-sky-100 text-sky-700 text-xs">
                                <Sparkles className="w-3 h-3 mr-1" />
                                Markup IA: {item.markup_aplicado_ia.toFixed(1)}%
                              </Badge>
                            )}
                          </div>
                          {item.sugestao_ia && (
                            <Badge className="mt-2 bg-orange-100 text-orange-700 text-xs">
                              {item.sugestao_ia}
                            </Badge>
                          )}
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => handleRemoverItem(idx)}
                          data-permission="Cadastros.TabelaPreco.editar"
                          data-action="remover-item-tabela-preco"
                          data-sensitive
                        >
                          <X className="w-4 h-4 text-red-600" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="calculo" className="space-y-4 mt-4">
            <Alert className="border-sky-200 bg-sky-50">
              <Sparkles className="w-4 h-4 mr-2 text-sky-600" />
              <AlertDescription className="text-sm text-sky-900">
                🧠 <strong>PriceBrain 3.0:</strong> IA analisa Setor + Grupo + Marca e sugere markup diferenciado
              </AlertDescription>
            </Alert>

            <Card>
              <CardHeader className="bg-slate-50 border-b pb-3">
                <CardTitle className="text-base">🧮 Motor de Cálculo Manual</CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                <div>
                  <Label htmlFor="tabelaprecoform-base-de-calculo">Base de Cálculo</Label>
                  <Select value={regraCalculo.base} onValueChange={(v) => setRegraCalculo({...regraCalculo, base: v})}>
                    <SelectTrigger data-permission="Cadastros.TabelaPreco.editar" data-action="selecionar-base-calculo-tabela-preco" data-sensitive id="tabelaprecoform-base-de-calculo">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="custo_medio">Custo Médio (Estoque)</SelectItem>
                      <SelectItem value="custo_aquisicao">Último Custo de Aquisição</SelectItem>
                      <SelectItem value="custo_base">Custo Base Personalizado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="tabelaprecoform-tipo-de-calculo">Tipo de Cálculo</Label>
                  <Select value={regraCalculo.tipo} onValueChange={(v) => setRegraCalculo({...regraCalculo, tipo: v})}>
                    <SelectTrigger data-permission="Cadastros.TabelaPreco.editar" data-action="selecionar-tipo-calculo-tabela-preco" data-sensitive id="tabelaprecoform-tipo-de-calculo">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="markup">Markup (%)</SelectItem>
                      <SelectItem value="margem">Margem Desejada (%)</SelectItem>
                      <SelectItem value="valor_fixo">Valor Fixo (R$)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>
                    {regraCalculo.tipo === 'markup' && 'Percentual de Markup (%)'}
                    {regraCalculo.tipo === 'margem' && 'Margem Desejada (%)'}
                    {regraCalculo.tipo === 'valor_fixo' && 'Valor a Adicionar (R$)'}
                  </Label>
                  <Input
                    type="number" inputMode="decimal"
                    step="0.01"
                    value={regraCalculo.valor}
                    onChange={(e) => setRegraCalculo({...regraCalculo, valor: parseFloat(e.target.value) || 0})}
                    placeholder="30"
                    data-permission="Cadastros.TabelaPreco.editar"
                    data-action="editar-valor-calculo-tabela-preco"
                    data-sensitive aria-label="30" />
                  <p className="text-xs text-slate-500 mt-1">
                    {regraCalculo.tipo === 'markup' && 'Preço = Custo × (1 + Markup%)'}
                    {regraCalculo.tipo === 'margem' && 'Preço = Custo ÷ (1 - Margem%)'}
                    {regraCalculo.tipo === 'valor_fixo' && 'Preço = Custo + Valor'}
                  </p>
                </div>

                <Button
                  type="button"
                  onClick={handleRecalcularPrecos}
                  disabled={calculando || itensTabela.length === 0}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  data-permission="Cadastros.TabelaPreco.editar"
                  data-action="recalcular-precos-tabela-preco"
                  data-sensitive
                >
                  {calculando ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Calculator className="w-4 h-4 mr-2" />
                  )}
                  Recalcular Todos os Preços
                </Button>
              </CardContent>
            </Card>

            <Card className="border-sky-200 bg-sky-50">
              <CardHeader className="bg-sky-100 border-b pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-sky-700" />
                  IA PriceBrain 3.0 - Precificação Inteligente
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-3">
                <Alert className="border-sky-300 bg-white">
                  <AlertDescription className="text-xs text-sky-900">
                    🧠 A IA analisa Setor + Grupo + Marca e sugere markup diferenciado por categoria
                  </AlertDescription>
                </Alert>

                <Button
                  type="button"
                  onClick={handleSugerirPrecosIA}
                  disabled={calculando || itensTabela.length === 0}
                  className="w-full bg-sky-600 hover:bg-sky-700"
                  data-permission="Cadastros.TabelaPreco.ia"
                  data-action="sugerir-precos-tabela-preco-ia"
                  data-sensitive
                >
                  {calculando ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4 mr-2" />
                  )}
                  Sugerir Preços com IA
                </Button>

                {regraCalculo.aplicar_por_setor && Object.keys(regraCalculo.markup_por_setor).length > 0 && (
                  <Card className="border-green-200 bg-green-50">
                    <CardContent className="p-3">
                      <p className="text-xs font-semibold text-green-900 mb-2">✅ Markup por Setor (IA):</p>
                      <div className="space-y-1">
                        {Object.entries(regraCalculo.markup_por_setor).map(([setor, markup]) => (
                          <div key={setor} className="flex justify-between text-xs">
                            <span className="text-green-800">{setor}</span>
                            <span className="font-bold text-green-900">{markup.toFixed(1)}%</span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </CardContent>
            </Card>

            {itensTabela.length > 0 && (
              <Card className="border-green-200 bg-green-50">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">📊 Preview - Primeiros 5 Produtos</CardTitle>
                </CardHeader>
                <CardContent className="p-4">
                  <div className="space-y-2">
                    {itensTabela.slice(0, 5).map((item, idx) => (
                      <div key={idx} className="p-2 bg-white rounded border text-sm">
                        <p className="font-semibold">{item.produto_descricao}</p>
                        <div className="flex gap-2 mt-1 flex-wrap">
                          {item.setor_atividade_nome && (
                            <Badge className="bg-sky-100 text-sky-700 text-xs">{item.setor_atividade_nome}</Badge>
                          )}
                          {item.grupo_produto_nome && (
                            <Badge className="bg-cyan-100 text-cyan-700 text-xs">{item.grupo_produto_nome}</Badge>
                          )}
                        </div>
                        <div className="flex gap-4 mt-1 text-xs">
                          <span>Custo: R$ {(item.custo_base || 0).toFixed(2)}</span>
                          <span className="text-green-700 font-semibold">Preço: R$ {(item.preco || 0).toFixed(2)}</span>
                          <span>Margem: {(item.margem_percentual || 0).toFixed(1)}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </div>
      </Tabs>

      <div className="flex items-center justify-between pt-4 border-t bg-white p-4 -mx-6 -mb-6 sticky bottom-0">
        <div className="text-sm">
          <p className="font-semibold text-slate-900">
            {itensTabela.length} produtos na tabela
          </p>
          {itensTabela.length > 0 && (
            <p className="text-xs text-slate-600">
              Margem média: {(itensTabela.reduce((sum, i) => sum + (i.margem_percentual || 0), 0) / itensTabela.length).toFixed(1)}%
            </p>
          )}
        </div>
        <div className="flex gap-2">
          {tabela && (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={handleAlternarStatus}
                disabled={!podeEditar || !contextoValido}
                data-permission="Cadastros.TabelaPreco.alterarStatus"
                data-action={formData.ativo ? "inativar-tabela-preco" : "ativar-tabela-preco"}
                data-sensitive
                className={formData.ativo ? 'border-orange-300 text-orange-700' : 'border-green-300 text-green-700'}
              >
                {formData.ativo ? (
                  <>
                    <PowerOff className="w-4 h-4 mr-2" />
                    Inativar
                  </>
                ) : (
                  <>
                    <Power className="w-4 h-4 mr-2" />
                    Ativar
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={handleExcluir}
                disabled={!podeExcluir || !contextoValido}
                data-permission="Cadastros.TabelaPreco.excluir"
                data-action="excluir-tabela-preco"
                data-sensitive
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Excluir
              </Button>
            </>
          )}
            <Button 
              type="button" 
              onClick={handleSalvar}
              disabled={salvando || !podeAvancar || !contextoValido || (tabela?.id ? !podeEditar : !podeCriar)} 
              className="bg-green-600 hover:bg-green-700 min-w-[180px]"
              data-permission="Cadastros.TabelaPreco.salvar"
              data-action="salvar-tabela-preco"
              data-sensitive
            >
            {salvando && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            {!salvando && <Save className="w-4 h-4 mr-2" />}
            {tabela ? 'Salvar Alterações' : 'Criar Tabela'}
          </Button>
        </div>
      </div>
    </div>
  );

  if (windowMode) {
    return <div className="w-full h-full bg-white overflow-auto">{content}</div>;
  }

  return content;
}
