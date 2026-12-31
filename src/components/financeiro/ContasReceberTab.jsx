import React, { useState, useEffect, useRef, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import { ImprimirBoleto } from "@/components/lib/ImprimirBoleto";
import useCobrancaOperationVersion from "./useCobrancaOperationVersion";
import GerarCobrancaModal from "./GerarCobrancaModal";
import SimularPagamentoModal from "./SimularPagamentoModal";
import GerarLinkPagamentoModal from "./GerarLinkPagamentoModal";
import ContaReceberForm from "./ContaReceberForm";
import { useWindow } from "@/components/lib/useWindow";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { useFormasPagamento } from "@/components/lib/useFormasPagamento";
import { useUser } from "@/components/lib/UserContext";
import usePermissions from "@/components/lib/usePermissions";
import HeaderReceberCompacto from "./contas-receber/HeaderReceberCompacto";
import KPIsReceber from "./contas-receber/KPIsReceber";
import FiltrosReceber from "./contas-receber/FiltrosReceber";
import TabelaReceber from "./contas-receber/TabelaReceber";
import useEntityListSorted from "@/components/lib/useEntityListSorted";
import useBackendPagination from "@/components/lib/useBackendPagination";
import usePersistedSort from "@/components/lib/usePersistedSort";
import { podeSimularBaixaReceber, resumirConfiguracoesCobranca, tituloAdmiteSimulacao, tituloCobrancaNoEscopo } from "@/components/lib/financeiroTituloPolicy";
import { isSafeHttpUrl } from "@/lib/utils";
import {
  buildFinanceiroQueryScopeKey,
  buildFinanceiroTitulosScopeSwitchReset,
  cancelFinanceiroQueriesOnScopeSwitch,
  contaReceberMatchesDeepLinkSearch,
  buildFinanceiroDeepLinkEmptyMessage,
} from "@/components/financeiro/financeiroLaunchpadAccess";

export default function ContasReceberTab({
  contas,
  empresas = [],
  windowMode = false,
  initialSearchTerm = '',
  deepLinkFocus = null,
}) {
  const { createInContext, updateInContext, filterInContext, empresaAtual, grupoAtual } = useContextoVisual();
  const { user: authUser } = useUser();
  const { hasPermission, isLoading: permissionsLoading } = usePermissions();
  const empresaId = empresaAtual?.id || null;
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const scopeKey = buildFinanceiroQueryScopeKey({ groupId, empresaId });
  const contextoValido = scopeKey !== 'sem-contexto';
  const podeVisualizarReceber = hasPermission('Financeiro','ContaReceber','visualizar') || hasPermission('Financeiro', null, 'visualizar');
  const { page, setPage, pageSize, setPageSize } = useBackendPagination('ContaReceber', 20);
  const [sortField, setSortField, sortDirection, setSortDirection] = usePersistedSort('ContaReceber', 'data_vencimento', 'asc');

  // persistência de sort movida para usePersistedSort

  const { data: contasBackend = [] } = useEntityListSorted('ContaReceber', {}, { sortField, sortDirection, page, pageSize, limit: pageSize, enabled: contextoValido && podeVisualizarReceber });
  const contasList = Array.isArray(contas) && contas.length ? contas : contasBackend;
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { openWindow } = useWindow();
  const { formasPagamento } = useFormasPagamento();
  const podeBaixarReceber = hasPermission('Financeiro','ContaReceber','receber') || hasPermission('Financeiro','ContaReceber','baixar') || hasPermission('Financeiro','ContaReceber','liquidar');
  const podeBaixarMultiplaReceber = !permissionsLoading && podeBaixarReceber && hasPermission('Financeiro','ContaReceber','baixar_multiplos');
  const podeEnviarCaixaReceber = hasPermission('Financeiro','ContaReceber','enviar_caixa') || hasPermission('Financeiro','ContaReceber','editar');
  const podeExportarReceber = hasPermission('Financeiro','ContaReceber','exportar');
  const sanitizeText = (value) => String(value || "")
    .replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, "")
    .replace(/javascript:\s*/gi, "")
    .trim();
  const isSafeUrl = isSafeHttpUrl;
  const [searchTerm, setSearchTerm] = useState(() => String(initialSearchTerm || '').trim());
  const [deepLinkBanner, setDeepLinkBanner] = useState(() => (
    deepLinkFocus
      ? (deepLinkFocus.contaReceberId
        ? `Foco do Comercial 360: título ${deepLinkFocus.contaReceberId}`
        : deepLinkFocus.numero || deepLinkFocus.pedidoId
          ? `Foco do Comercial 360: pedido ${deepLinkFocus.numero || deepLinkFocus.pedidoId}`
          : 'Foco do Comercial 360 em Contas a Receber')
      : null
  ));
  const [statusFilter, setStatusFilter] = useState("todas");
  const [gerarCobrancaDialogOpen, setGerarCobrancaDialogOpen] = useState(false);
  const [simularPagamentoDialogOpen, setSimularPagamentoDialogOpen] = useState(false);
  const [gerarLinkDialogOpen, setGerarLinkDialogOpen] = useState(false);
  const [contaParaCobranca, setContaParaCobranca] = useState(null);
  const [contaParaSimulacao, setContaParaSimulacao] = useState(null);
  const [contaParaLink, setContaParaLink] = useState(null);
  const [dialogBaixaOpen, setDialogBaixaOpen] = useState(false);
  const [contasSelecionadas, setContasSelecionadas] = useState([]);
  const [contaAtual, setContaAtual] = useState(null);
  const [dadosBaixa, setDadosBaixa] = useState({
    data_recebimento: new Date().toISOString().split('T')[0],
    valor_recebido: 0,
    forma_recebimento: "PIX",
    juros: 0,
    multa: 0,
    desconto: 0,
    observacoes: ""
  });

  const previousScopeRef = useRef(scopeKey);
  useEffect(() => {
    if (previousScopeRef.current === scopeKey) return;
    const previousScopeKey = previousScopeRef.current;
    previousScopeRef.current = scopeKey;
    cancelFinanceiroQueriesOnScopeSwitch(queryClient, previousScopeKey);
    const reset = buildFinanceiroTitulosScopeSwitchReset('receber');
    setContasSelecionadas(reset.contasSelecionadas);
    setContaAtual(reset.contaAtual);
    setDialogBaixaOpen(reset.dialogBaixaOpen);
    setGerarCobrancaDialogOpen(reset.gerarCobrancaDialogOpen);
    setSimularPagamentoDialogOpen(reset.simularPagamentoDialogOpen);
    setGerarLinkDialogOpen(reset.gerarLinkDialogOpen);
    setContaParaCobranca(reset.contaParaCobranca);
    setContaParaSimulacao(reset.contaParaSimulacao);
    setContaParaLink(reset.contaParaLink);
    setDadosBaixa(reset.dadosBaixa);
    setSearchTerm('');
    setStatusFilter('todas');
    setDeepLinkBanner(null);
  }, [scopeKey, queryClient]);

  useEffect(() => {
    const next = String(initialSearchTerm || '').trim();
    if (next) setSearchTerm(next);
  }, [initialSearchTerm]);

  const { data: empresasQuery = [] } = useQuery({
    queryKey: ['empresas', scopeKey],
    queryFn: () => base44.entities.Empresa.list(),
    enabled: contextoValido,
  });

  const { data: configsCobranca = [] } = useQuery({
    queryKey: ['configs-cobranca', scopeKey, 'acoes-titulos', authUser?.id],
    queryFn: async () => {
      const filtro = empresaId ? { empresa_id: empresaId } : { group_id: groupId };
      const rows = await filterInContext('ConfiguracaoCobrancaEmpresa', filtro, '-created_date');
      return resumirConfiguracoesCobranca(rows, groupId, empresaId);
    },
    enabled: contextoValido && Boolean(groupId && authUser?.id) && !permissionsLoading && podeVisualizarReceber,
  });

  const empresasData = empresas.length > 0 ? empresas : empresasQuery;

  /** @param {{acao: string, entidade: string, registroId?: string | number | null, descricao: string,
   * dadosAnteriores?: unknown, dadosNovos?: unknown, sucesso?: boolean}} options */
  const auditarFinanceiro = async ({ acao, entidade, registroId, descricao, dadosAnteriores, dadosNovos, sucesso = true }) => {
    try {
      await base44.entities.AuditLog.create({
        acao,
        modulo: 'Financeiro',
        entidade,
        registro_id: registroId || null,
        descricao,
        usuario_id: authUser?.id || null,
        usuario: authUser?.full_name || authUser?.email || 'Usuario local',
        empresa_id: empresaId,
        group_id: groupId,
        grupo_id: groupId,
        tipo_auditoria: sucesso ? 'operacional' : 'seguranca',
        dados_anteriores: dadosAnteriores,
        dados_novos: dadosNovos,
        sucesso,
        data_hora: new Date().toISOString()
      });
    } catch (error) {
      console.warn('Falha ao auditar financeiro receber:', error);
    }
  };

  const enviarParaCaixaMutation = useMutation({
    mutationFn: async (/** @type {Record<string, unknown>[]} */ titulos) => {
      if (!contextoValido) throw new Error('Selecione grupo ou empresa antes de enviar títulos ao Caixa.');
      if (!podeEnviarCaixaReceber) throw new Error('Sem permissão para enviar títulos ao Caixa.');
      if (!Array.isArray(titulos) || titulos.length === 0) throw new Error('Selecione ao menos um título para enviar ao Caixa.');
      const total = titulos.reduce((sum, titulo) => sum + Number(titulo.valor || 0), 0);
      if (total <= 0) throw new Error('Valor total inválido para enviar ao Caixa.');
      if (!window.confirm(`Enviar ${titulos.length} título(s) a receber para o Caixa no total de R$ ${total.toFixed(2)}?`)) {
        await auditarFinanceiro({
          acao: 'Cancelamento',
          entidade: 'CaixaOrdemLiquidacao',
          descricao: 'Envio de contas a receber ao Caixa cancelado pelo usuario',
          dadosNovos: { quantidade: titulos.length, valor_total: total },
          sucesso: false
        });
        throw new Error('Envio ao Caixa cancelado pelo usuário.');
      }
      const ordens = await Promise.all(titulos.map(async (titulo) => {
        return await createInContext('CaixaOrdemLiquidacao', {
          group_id: titulo.group_id || groupId,
          grupo_id: titulo.grupo_id || titulo.group_id || groupId,
          empresa_id: titulo.empresa_id || empresaId,
          tipo_operacao: 'Recebimento',
          origem: 'Contas a Receber',
          valor_total: Number(titulo.valor || 0),
          forma_pagamento_pretendida: 'PIX',
          status: 'Pendente',
          titulos_vinculados: [{
            titulo_id: titulo.id,
            tipo_titulo: 'ContaReceber',
            numero_titulo: sanitizeText(titulo.numero_documento || titulo.descricao),
            cliente_fornecedor_nome: sanitizeText(titulo.cliente),
            valor_titulo: Number(titulo.valor || 0),
            group_id: titulo.group_id || groupId,
            grupo_id: titulo.grupo_id || titulo.group_id || groupId,
            empresa_id: titulo.empresa_id || empresaId
          }],
          data_ordem: new Date().toISOString(),
          criado_por: authUser?.full_name || authUser?.email,
          criado_por_id: authUser?.id
        });
      }));
      return ordens;
    },
    onSuccess: async (ordens) => {
      await auditarFinanceiro({
        acao: 'Criacao',
        entidade: 'CaixaOrdemLiquidacao',
        descricao: `${ordens.length} titulo(s) a receber enviados para o Caixa`,
        dadosNovos: { quantidade: ordens.length, ordens_ids: ordens.map(ordem => ordem?.id).filter(Boolean) }
      });
      queryClient.invalidateQueries({ queryKey: ['caixa-ordens-liquidacao'] });
      queryClient.invalidateQueries({ queryKey: ['ordens-liquidacao'] });
      toast({ title: `✅ ${ordens.length} título(s) enviado(s) para o Caixa!` });
      setContasSelecionadas([]);
    },
    onError: (error) => {
      toast({ title: error?.message || 'Falha ao enviar títulos ao Caixa', variant: 'destructive' });
    }
  });

  const baixarTituloMutation = useMutation({
    mutationFn: async (/** @type {{id: string, dados: typeof dadosBaixa}} */ { id, dados }) => {
      if (!contextoValido) throw new Error('Selecione grupo ou empresa antes de baixar título.');
      if (!podeBaixarReceber) throw new Error('Sem permissão para baixar título.');
      const conta = contasList.find(c => c.id === id);
      if (!conta) throw new Error('Título não encontrado para baixa.');
      const dadosSanitizados = {
        ...dados,
        juros: Number(dados.juros || 0),
        multa: Number(dados.multa || 0),
        desconto: Number(dados.desconto || 0),
        valor_recebido: Number(dados.valor_recebido || 0),
        forma_recebimento: sanitizeText(dados.forma_recebimento),
        observacoes: sanitizeText(dados.observacoes)
      };
      const titulo = await updateInContext('ContaReceber', id, {
        group_id: conta.group_id || groupId,
        grupo_id: conta.grupo_id || conta.group_id || groupId,
        empresa_id: conta.empresa_id || empresaId,
        status: "Recebido",
        data_recebimento: dadosSanitizados.data_recebimento,
        valor_recebido: dadosSanitizados.valor_recebido,
        forma_recebimento: dadosSanitizados.forma_recebimento,
        juros: dadosSanitizados.juros,
        multa: dadosSanitizados.multa,
        desconto: dadosSanitizados.desconto,
        observacoes: dadosSanitizados.observacoes
      });

      if (conta.cliente_id) {
        await createInContext('HistoricoCliente', {
          group_id: conta.group_id || groupId,
          grupo_id: conta.grupo_id || conta.group_id || groupId,
          empresa_id: conta.empresa_id || empresaId,
          cliente_id: conta.cliente_id,
          cliente_nome: sanitizeText(conta.cliente),
          modulo_origem: "Financeiro",
          referencia_id: id,
          referencia_tipo: "ContaReceber",
          tipo_evento: "Recebimento",
          titulo_evento: `Recebimento de R$ ${dadosSanitizados.valor_recebido.toFixed(2)}`,
          descricao_detalhada: `Titulo ${sanitizeText(conta.descricao)} recebido via ${dadosSanitizados.forma_recebimento}`,
          usuario_responsavel: authUser?.full_name || authUser?.email,
          usuario_responsavel_id: authUser?.id,
          data_evento: new Date().toISOString(),
          valor_relacionado: dadosSanitizados.valor_recebido,
          resolvido: true
        });
      }
      return titulo;
    },
    onSuccess: async (_data, vars) => {
      const contaAntes = contasList.find(c => c.id === vars?.id);
      await auditarFinanceiro({
        acao: 'Edicao',
        entidade: 'ContaReceber',
        registroId: vars?.id,
        descricao: 'Baixa de titulo registrada',
        dadosAnteriores: contaAntes,
        dadosNovos: { ...vars?.dados, status: 'Recebido' }
      });
      queryClient.invalidateQueries({ queryKey: ['contasReceber'] });
      setDialogBaixaOpen(false);
      setContaAtual(null);
      toast({ title: "✅ Título baixado com sucesso!" });
    },
    onError: (error) => {
      toast({ title: error?.message || 'Falha ao baixar título', variant: 'destructive' });
    }
  });

  const baixarMultiplaMutation = useMutation({
    mutationFn: async (/** @type {typeof dadosBaixa} */ dados) => {
      if (!contextoValido) throw new Error('Selecione grupo ou empresa antes da baixa múltipla.');
      if (!podeBaixarMultiplaReceber) throw new Error('Sem permissão para baixa múltipla.');
      if (contasSelecionadas.length === 0) throw new Error('Selecione ao menos um título para baixa múltipla.');
      await Promise.all(contasSelecionadas.map(async (contaId) => {
        const conta = contasList.find(c => c.id === contaId);
        if (conta) {
          const valorTotal = Number(conta.valor || 0) + Number(dados.juros || 0) + Number(dados.multa || 0) - Number(dados.desconto || 0);
          await baixarTituloMutation.mutateAsync({ id: contaId, dados: { ...dados, valor_recebido: valorTotal } });
        }
      }));
    },
    onSuccess: async () => {
      await auditarFinanceiro({
        acao: 'Edicao',
        entidade: 'ContaReceber',
        descricao: `Baixa multipla de contas a receber (${contasSelecionadas.length})`,
        dadosNovos: { ids: contasSelecionadas, quantidade: contasSelecionadas.length }
      });
      setContasSelecionadas([]);
      setDialogBaixaOpen(false);
      toast({ title: `✅ ${contasSelecionadas.length} título(s) baixado(s)!` });
    },
    onError: (error) => {
      toast({ title: error?.message || 'Falha na baixa múltipla', variant: 'destructive' });
    }
  });

  const podeSimularWhatsApp = hasPermission('Financeiro', 'ContaReceber', 'enviar_cobranca_whatsapp')
    || hasPermission('Financeiro', 'Contas a Receber', 'enviar_cobranca_whatsapp');
  const limparAcaoCobranca = useCallback(() => {}, []);
  const versaoCobranca = useCobrancaOperationVersion(
    JSON.stringify([authUser?.id, groupId, empresaId, permissionsLoading, podeVisualizarReceber, podeSimularWhatsApp]),
    limparAcaoCobranca,
  );
  const obterTituloCobranca = (id) => !permissionsLoading && authUser?.id && podeVisualizarReceber
    ? tituloCobrancaNoEscopo(contasList, id, groupId, empresaId)
    : null;
  const podeSimularRecebimento = Boolean(empresaId && podeSimularBaixaReceber(hasPermission));
  const obterTituloSimulavel = (id) => {
    if (!podeSimularRecebimento) return null;
    const titulo = obterTituloCobranca(id);
    return tituloAdmiteSimulacao(titulo) ? titulo : null;
  };
  const notificarCobrancaIndisponivel = () => toast({ title: 'Cobrança indisponível no contexto atual.', variant: 'destructive' });

  const enviarWhatsAppMutation = useMutation({
    mutationFn: async (/** @type {{id: string, versao: number}} */ { id, versao }) => {
      const conta = obterTituloCobranca(id);
      if (versao !== versaoCobranca.current || !empresaId || !conta || !podeSimularWhatsApp) {
        throw new Error('Confira a empresa ativa e a permissão de simular o envio.');
      }
      await updateInContext('ContaReceber', conta.id, {
        group_id: groupId,
        empresa_id: empresaId,
        data_envio_cobranca: new Date().toISOString()
      });
    },
    onSuccess: (_, { versao }) => {
      if (versao === versaoCobranca.current) toast({ title: 'Envio de WhatsApp simulado.' });
    },
    onError: (_, { versao }) => {
      if (versao === versaoCobranca.current) notificarCobrancaIndisponivel();
    },
  });

  const filteredContas = contasList
    .filter(c => statusFilter === "todas" || c.status === statusFilter)
    .filter(c => contaReceberMatchesDeepLinkSearch(c, searchTerm));

  const totalSelecionado = contasList
    .filter(c => contasSelecionadas.includes(c.id))
    .reduce((sum, c) => sum + (c.valor || 0), 0);

  const statusColors = {
    'Pendente': 'bg-yellow-100 text-yellow-800 border-yellow-300',
    'Recebido': 'bg-green-100 text-green-800 border-green-300',
    'Atrasado': 'bg-red-100 text-red-800 border-red-300',
    'Cancelado': 'bg-gray-100 text-gray-800 border-gray-300',
    'Parcial': 'bg-blue-100 text-blue-800 border-blue-300'
  };

  const totais = {
    total: filteredContas.reduce((sum, c) => sum + (c.valor || 0), 0),
    pendente: filteredContas.filter(c => c.status === 'Pendente').reduce((sum, c) => sum + (c.valor || 0), 0),
    pago: filteredContas.filter(c => c.status === 'Recebido').reduce((sum, c) => sum + (c.valor || 0), 0),
    vencido: filteredContas.filter(c => c.status === 'Atrasado').reduce((sum, c) => sum + (c.valor || 0), 0)
  };

  const toggleSelecao = (contaId) => {
    setContasSelecionadas(prev =>
      prev.includes(contaId) ? prev.filter(id => id !== contaId) : [...prev, contaId]
    );
  };

  const handleBaixar = (conta) => {
    if (!contextoValido) {
      toast({ title: 'Selecione grupo ou empresa para baixar título', variant: 'destructive' });
      return;
    }
    if (!podeBaixarReceber) {
      toast({ title: '⛔ Sem permissão para baixar', variant: 'destructive' });
      return;
    }
    setContaAtual(conta);
    setDadosBaixa({
      data_recebimento: new Date().toISOString().split('T')[0],
      valor_recebido: conta.valor,
      forma_recebimento: "PIX",
      juros: 0,
      multa: 0,
      desconto: 0,
      observacoes: ""
    });
    setDialogBaixaOpen(true);
  };

  const handleBaixarMultipla = () => {
    if (!contextoValido) {
      toast({ title: 'Selecione grupo ou empresa para baixa múltipla', variant: 'destructive' });
      return;
    }
    if (!podeBaixarMultiplaReceber) {
      toast({ title: '⛔ Sem permissão para baixa múltipla', variant: 'destructive' });
      return;
    }
    if (contasSelecionadas.length === 0) {
      toast({ title: "⚠️ Selecione pelo menos um título", variant: "destructive" });
      return;
    }
    setContaAtual(null);
    setDadosBaixa({
      data_recebimento: new Date().toISOString().split('T')[0],
      valor_recebido: 0,
      forma_recebimento: "PIX",
      juros: 0,
      multa: 0,
      desconto: 0,
      observacoes: ""
    });
    setDialogBaixaOpen(true);
  };

  const handleSubmitBaixa = (e) => {
    e.preventDefault();
    if (!contextoValido) {
      toast({ title: 'Contexto obrigatorio', description: 'Selecione grupo ou empresa antes de confirmar a baixa.', variant: 'destructive' });
      return;
    }
    if (!contaAtual && !podeBaixarMultiplaReceber) {
      toast({ title: 'Sem permissão para baixa múltipla', variant: 'destructive' });
      return;
    }
    const totalTitulos = contaAtual ? 1 : contasSelecionadas.length;
    if (!window.confirm(`Confirmar baixa de ${totalTitulos} título(s) a receber?`)) {
      auditarFinanceiro({
        acao: 'Cancelamento',
        entidade: 'ContaReceber',
        registroId: contaAtual?.id,
        descricao: 'Usuario cancelou a confirmacao de baixa de conta a receber.',
        dadosNovos: { totalTitulos, dadosBaixa },
        sucesso: false
      });
      return;
    }
    if (contaAtual) {
      baixarTituloMutation.mutate({ id: contaAtual.id, dados: dadosBaixa });
    } else {
      baixarMultiplaMutation.mutate(dadosBaixa);
    }
  };

  const content = (
    <div className="space-y-1.5">
      <HeaderReceberCompacto />
      <KPIsReceber totais={totais} />
      {deepLinkBanner ? (
        <Alert
          className="border-sky-200 bg-sky-50 text-sky-950"
          role="status"
          aria-live="polite"
          data-testid="financeiro-deeplink-banner"
          data-deeplink-pedido={deepLinkFocus?.pedidoId || undefined}
          data-deeplink-titulo={deepLinkFocus?.contaReceberId || undefined}
        >
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span>{deepLinkBanner}</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-sky-900"
              aria-label="Limpar foco do Comercial 360"
              onClick={() => {
                setDeepLinkBanner(null);
                setSearchTerm('');
              }}
            >
              Limpar foco
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}
      {deepLinkBanner && filteredContas.length === 0 ? (
        <Alert
          className="border-amber-200 bg-amber-50 text-amber-950"
          role="status"
          aria-live="polite"
          data-testid="financeiro-deeplink-empty"
          data-deeplink-empty="true"
        >
          <AlertDescription className="text-sm">
            {buildFinanceiroDeepLinkEmptyMessage(deepLinkFocus) || 'Nenhum título no foco do Comercial 360 neste contexto — sem presumir quitação.'}
          </AlertDescription>
        </Alert>
      ) : null}
      <FiltrosReceber
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        contasSelecionadas={contasSelecionadas}
        totalSelecionado={totalSelecionado}
        onExportar={() => {
          if (!podeExportarReceber) { toast({ title: '⛔ Sem permissão para exportar', variant: 'destructive' }); return; }
          if (!contextoValido) { toast({ title: 'Selecione grupo ou empresa para exportar', variant: 'destructive' }); return; }
          const itens = contasSelecionadas.length > 0
            ? contasList.filter(c => contasSelecionadas.includes(c.id))
            : filteredContas;
          if (!window.confirm(`Exportar ${itens.length} título(s) a receber com contexto grupo/empresa?`)) {
            auditarFinanceiro({ acao: 'Cancelamento', entidade: 'ContaReceber', descricao: 'Exportacao de contas a receber cancelada pelo usuario', dadosNovos: { quantidade: itens.length }, sucesso: false });
            return;
          }
          const headers = ['cliente','descricao','numero_documento','empresa_id','group_id','grupo_id','data_vencimento','valor','status'];
          const csv = [headers.join(','), ...itens.map(c => headers.map(h => JSON.stringify(c[h] ?? '')).join(','))].join('\n');
          const blob = new Blob([csv], { type: 'text/csv' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `contas_receber_${new Date().toISOString().slice(0,10)}.csv`;
          a.click();
          URL.revokeObjectURL(url);
          void auditarFinanceiro({ acao: 'Exportacao', entidade: 'ContaReceber', descricao: `Exportados ${itens.length} titulos a receber`, dadosNovos: { quantidade: itens.length, ids: itens.map(item => item.id).filter(Boolean) } })
            .catch((error) => console.error('[ContasReceberTab] Falha ao auditar exportacao', error));
        }}
        onBaixarMultipla={handleBaixarMultipla}
        onNovaConta={() => { if (!hasPermission('Financeiro','ContaReceber','criar')) { toast({ title: '⛔ Sem permissão para criar', variant: 'destructive' }); return; } openWindow(ContaReceberForm, {
          windowMode: true,
          onSubmit: async (data) => {
            await createInContext('ContaReceber', {
              ...data,
              criado_por: authUser?.full_name || authUser?.email,
              criado_por_id: authUser?.id
            });
            queryClient.invalidateQueries({ queryKey: ['contasReceber'] });
            toast({ title: "✅ Conta criada!" });
          }
        }, { title: '💰 Nova Conta a Receber', width: 900, height: 600 })}}
        onEnviarCaixa={() => { if (!hasPermission('Financeiro','ContaReceber','enviar_caixa') && !hasPermission('Financeiro','ContaReceber','editar')) { toast({ title: '⛔ Sem permissão para enviar ao Caixa', variant: 'destructive' }); return; }
          const titulos = contasList.filter(c => contasSelecionadas.includes(c.id));
          if (!contextoValido || titulos.length === 0) { toast({ title: 'Selecione contexto e títulos para enviar ao Caixa', variant: 'destructive' }); return; }
          enviarParaCaixaMutation.mutate(titulos);
        }}
        baixarPending={baixarMultiplaMutation.isPending}
        enviarPending={enviarParaCaixaMutation.isPending}
      />
      
      <TabelaReceber
        contas={filteredContas}
        empresas={empresasData}
        statusColors={statusColors}
        contasSelecionadas={contasSelecionadas}
        focusedRowId={deepLinkBanner ? (deepLinkFocus?.contaReceberId || null) : null}
        toggleSelecao={toggleSelecao}
        onPrint={(conta, empresa) => ImprimirBoleto({ conta, empresa, tipo: 'receber' })}
        onEdit={(conta, editar = false) => { if (editar && !hasPermission('Financeiro','ContaReceber','editar')) { toast({ title: '⛔ Sem permissão para editar', variant: 'destructive' }); return; } openWindow(ContaReceberForm, {
          conta: editar ? conta : null,
          windowMode: true,
          readonly: !editar,
          onSubmit: async (data) => {
            if (editar) {
              await updateInContext('ContaReceber', conta.id, data);
              queryClient.invalidateQueries({ queryKey: ['contasReceber'] });
              toast({ title: "✅ Conta atualizada!" });
            }
          }
        }, { title: editar ? `✏️ Editar: ${conta.cliente}` : `👁️ Detalhes: ${conta.cliente}`, width: 900, height: 600 })}}
        onGerarCobranca={(conta) => {
          setContaParaCobranca(conta);
          setGerarCobrancaDialogOpen(true);
        }}
        onGerarLink={(conta) => {
          setContaParaLink(conta);
          setGerarLinkDialogOpen(true);
        }}
        onVerBoleto={(conta) => {
          const atual = obterTituloCobranca(conta?.id);
          const url = [atual?.url_boleto_pdf, atual?.boleto_url].find((value) => isSafeUrl(value));
          if (!url) { notificarCobrancaIndisponivel(); return; }
          window.open(url, '_blank', 'noopener,noreferrer');
        }}
        onCopiarPix={async (conta) => {
          const pix = obterTituloCobranca(conta?.id)?.pix_copia_cola;
          if (typeof pix !== 'string' || !pix.trim()) { notificarCobrancaIndisponivel(); return; }
          const versao = versaoCobranca.current;
          try {
            await navigator.clipboard.writeText(pix);
          } catch (error) {
            if (versao === versaoCobranca.current) toast({ title: 'Não foi possível copiar o PIX.', variant: 'destructive' });
            return;
          }
          if (versao === versaoCobranca.current) toast({ title: 'PIX copiado!' });
        }}
        onEnviarWhatsApp={(conta) => enviarWhatsAppMutation.mutate({ id: conta.id, versao: versaoCobranca.current })}
        podeSimularPagamento={(conta) => Boolean(obterTituloSimulavel(conta?.id))}
        onSimularPagamento={(conta) => {
          const titulo = obterTituloSimulavel(conta?.id);
          if (!titulo) { notificarCobrancaIndisponivel(); return; }
          setContaParaSimulacao(titulo);
          setSimularPagamentoDialogOpen(true);
        }}
        onBaixar={handleBaixar}
        configsCobranca={configsCobranca}
      />

      {/* Paginação backend padronizada */}
      <div className="mt-3 flex items-center justify-between gap-2 text-sm">
        <div className="text-slate-600">Página {page}</div>
        <div className="flex items-center gap-2">
          <select className="h-8 border rounded px-2" value={pageSize} onChange={(e)=>{ setPageSize(Number(e.target.value)); setPage(1); }} aria-label="Registros por página em contas a receber">
            {[10,20,50,100].map(n => (<option key={n} value={n}>{n}/página</option>))}
          </select>
          <Button variant="outline" size="sm" onClick={()=>setPage(p => Math.max(1, p-1))} disabled={page<=1}>Anterior</Button>
          <Button variant="outline" size="sm" onClick={()=>setPage(p => p+1)} disabled={contasBackend.length < pageSize}>Próxima</Button>
        </div>
      </div>

      <Dialog open={dialogBaixaOpen} onOpenChange={setDialogBaixaOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {contaAtual ? 'Baixar Conta a Receber' : `Baixar Múltiplos Títulos (${contasSelecionadas.length})`}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmitBaixa} className="space-y-4">
            {!contaAtual && (
              <Alert className="bg-blue-50 border-blue-200">
                <AlertDescription>
                  <p className="font-semibold text-blue-900">Baixando {contasSelecionadas.length} título(s)</p>
                </AlertDescription>
              </Alert>
            )}
            
            <div className="grid grid-cols-2 gap-4">
              {contaAtual && (
                <div>
                  <Label htmlFor="contasreceber-cliente">Cliente</Label>
                  <Input id="contasreceber-cliente" value={contaAtual?.cliente || ''} disabled />
                </div>
              )}
              <div className={contaAtual ? '' : 'col-span-2'}>
                <Label htmlFor="contasreceber-data-recebimento">Data Recebimento *</Label>
                <Input id="contasreceber-data-recebimento"
                  type="date"
                  value={dadosBaixa.data_recebimento}
                  onChange={(e) => setDadosBaixa({ ...dadosBaixa, data_recebimento: e.target.value })}
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="contasreceber-forma-de-recebimento">Forma de Recebimento *</Label>
              <Select value={dadosBaixa.forma_recebimento} onValueChange={(v) => setDadosBaixa({ ...dadosBaixa, forma_recebimento: v })}>
                <SelectTrigger id="contasreceber-forma-de-recebimento"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {formasPagamento.map(forma => (
                    <SelectItem key={forma.id} value={forma.descricao}>
                      {forma.icone && `${forma.icone} `}{forma.descricao}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div><Label htmlFor="contasreceber-juros-r">Juros (R$)</Label><Input id="contasreceber-juros-r" type="number" inputMode="decimal" step="0.01" value={dadosBaixa.juros} onChange={(e) => setDadosBaixa({ ...dadosBaixa, juros: parseFloat(e.target.value) || 0 })} /></div>
              <div><Label htmlFor="contasreceber-multa-r">Multa (R$)</Label><Input id="contasreceber-multa-r" type="number" inputMode="decimal" step="0.01" value={dadosBaixa.multa} onChange={(e) => setDadosBaixa({ ...dadosBaixa, multa: parseFloat(e.target.value) || 0 })} /></div>
              <div><Label htmlFor="contasreceber-desconto-r">Desconto (R$)</Label><Input id="contasreceber-desconto-r" type="number" inputMode="decimal" step="0.01" value={dadosBaixa.desconto} onChange={(e) => setDadosBaixa({ ...dadosBaixa, desconto: parseFloat(e.target.value) || 0 })} /></div>
            </div>

            {contaAtual && (
              <div className="bg-slate-50 p-4 rounded-lg border">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Valor Total:</span>
                  <span className="text-xl font-bold text-green-700">
                    R$ {((contaAtual?.valor || 0) + (dadosBaixa.juros || 0) + (dadosBaixa.multa || 0) - (dadosBaixa.desconto || 0)).toFixed(2)}
                  </span>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setDialogBaixaOpen(false)} data-action="ContaReceber.baixa_cancelar">Cancelar</Button>
              <Button type="submit" disabled={!contextoValido || (!contaAtual && !podeBaixarMultiplaReceber) || baixarTituloMutation.isPending || baixarMultiplaMutation.isPending} className="bg-green-600" data-action={contaAtual ? 'ContaReceber.baixar' : 'ContaReceber.baixar_multiplos'} data-permission={contaAtual ? 'Financeiro.ContaReceber.baixar' : 'Financeiro.ContaReceber.baixar_multiplos'} data-context-required="true" data-sensitive>
                {(baixarTituloMutation.isPending || baixarMultiplaMutation.isPending) ? 'Baixando...' : 'Confirmar'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {gerarCobrancaDialogOpen && <GerarCobrancaModal isOpen={gerarCobrancaDialogOpen} onClose={() => { setGerarCobrancaDialogOpen(false); setContaParaCobranca(null); }} contaReceber={contaParaCobranca} />}
      {gerarLinkDialogOpen && <GerarLinkPagamentoModal isOpen={gerarLinkDialogOpen} onClose={() => { setGerarLinkDialogOpen(false); setContaParaLink(null); }} contaReceber={contaParaLink} />}
      {simularPagamentoDialogOpen && <SimularPagamentoModal isOpen={simularPagamentoDialogOpen} onClose={() => { setSimularPagamentoDialogOpen(false); setContaParaSimulacao(null); }} contaReceber={contaParaSimulacao} />}
    </div>
  );

  if (windowMode) {
    return <div className="w-full h-full flex flex-col bg-gradient-to-br from-slate-50 to-green-50 overflow-auto p-1.5">{content}</div>;
  }

  return content;
}
