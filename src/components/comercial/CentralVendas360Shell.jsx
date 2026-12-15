import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  ChevronRight,
  ExternalLink,
  LayoutDashboard,
  MapPinned,
  MessageCircle,
  PanelRightClose,
  PanelRightOpen,
  Search,
  ShieldCheck,
  ShoppingCart,
} from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useWindow } from '@/components/lib/useWindow';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import { readErpHttpSession } from '@/api/erpHttpSession';
import { canUsePedidoAction } from './pedidoUiPolicy';
import { canUseOrcamentoAction } from './orcamentoUiPolicy';
import {
  CENTRAL_VENDAS360_COLUMNS,
  CENTRAL_VENDAS360_DEFAULT_SITUACAO,
  CENTRAL_VENDAS360_SITUACOES,
  CENTRAL_VENDAS360_TITLE,
  partitionCentralItens,
  situacaoById,
  sumCentralPesoKg,
} from './centralVendas360Layout';
import {
  CENTRAL_PERIOD_OPTIONS,
  buildCentralPendencias,
} from './centralVendas360Flow';
import { fetchEntregasDiaResumo, saoPauloCivilToday } from './centralEntregasResumo';
import PedidoTimelineFluxo from './PedidoTimelineFluxo';

const OrcamentosTab = React.lazy(() => import('./OrcamentosTab'));
const PedidoCanonicoPanel = React.lazy(() => import('./PedidoCanonicoPanel'));
const CentralCliente360Panel = React.lazy(() => import('./CentralCliente360Panel'));
const CentralAprovacoesManager = React.lazy(() => import('./CentralAprovacoesManager'));
const PedidosEntregaTab = React.lazy(() => import('./PedidosEntregaTab'));
const CentralVendas360AcoesCopiloto = React.lazy(() => import('./CentralVendas360AcoesCopiloto'));

const money = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n);
};

const dateLabel = (value) => {
  if (!value) return '—';
  try {
    return new Intl.DateTimeFormat('pt-BR').format(new Date(value));
  } catch {
    return '—';
  }
};

function GradesSimultaneas({ itens, hasSelection = false }) {
  const list = Array.isArray(itens) ? itens : [];
  const { corte, revenda } = useMemo(() => partitionCentralItens(list), [list]);
  const semItensCarregados = hasSelection && list.length === 0;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 min-h-[160px]" data-block="central360-grades-simultaneas">
      {semItensCarregados ? (
        <div
          className="lg:col-span-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
          data-block="central360-grades-sem-itens"
          role="status"
        >
          Itens ainda não disponíveis nesta seleção. Aguarde a consulta ou reabra o documento. Grades vazias não confirmam estoque zerado.
        </div>
      ) : null}
      <GradeItens
        title="Corte e Dobra / Montagem"
        rows={corte}
        testId="central360-grade-corte"
        columns={['item', 'descricao', 'qtde', 'un', 'peso', 'total']}
      />
      <GradeItens
        title="Materiais de Revenda"
        rows={revenda}
        testId="central360-grade-revenda"
        columns={['item', 'descricao', 'qtde', 'un', 'unit', 'total']}
      />
    </div>
  );
}

function GradeItens({ title, rows, testId, columns }) {
  return (
    <div className="border border-sky-100 rounded-md bg-white overflow-hidden flex flex-col min-h-[140px]" data-testid={testId}>
      <div className="px-3 py-1.5 bg-sky-50 border-b border-sky-100 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-sky-900">{title}</h3>
        <Badge variant="secondary" className="text-[10px]">{rows.length}</Badge>
      </div>
      <div className="overflow-auto flex-1">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.includes('item') && <TableHead className="text-xs">Item</TableHead>}
              {columns.includes('descricao') && <TableHead className="text-xs">Descrição</TableHead>}
              {columns.includes('qtde') && <TableHead className="text-xs">Qtde</TableHead>}
              {columns.includes('un') && <TableHead className="text-xs">Un.</TableHead>}
              {columns.includes('peso') && <TableHead className="text-xs">Peso (Kg)</TableHead>}
              {columns.includes('unit') && <TableHead className="text-xs">Valor Unit.</TableHead>}
              {columns.includes('total') && <TableHead className="text-xs text-right">Total</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-xs text-slate-400 text-center py-6">
                  Sem itens nesta grade para a seleção atual.
                </TableCell>
              </TableRow>
            ) : rows.map((item, idx) => (
              <TableRow key={item.id || `${idx}-${item.produto_id || item.descricao}`}>
                <TableCell className="text-xs font-mono">{item.codigo || item.produto_codigo || idx + 1}</TableCell>
                <TableCell className="text-xs">{item.descricao || item.nome || '—'}</TableCell>
                <TableCell className="text-xs">{item.quantidade ?? '—'}</TableCell>
                <TableCell className="text-xs">{item.unidade_sigla || item.unidade || '—'}</TableCell>
                {columns.includes('peso') && (
                  <TableCell className="text-xs">
                    {item.peso_kg ?? item.peso ?? '—'}
                  </TableCell>
                )}
                {columns.includes('unit') && (
                  <TableCell className="text-xs">{money(item.preco_unitario ?? item.valor_unitario)}</TableCell>
                )}
                <TableCell className="text-xs text-right font-medium">{money(item.total ?? item.subtotal)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

/**
 * Shell visual versão 6 sobre OrcamentosTab + PedidoCanonicoPanel + CentralCliente360Panel.
 * Não cria Central paralela; só reorganiza o lançamento Pedidos → Central de Vendas360°.
 */
export default function CentralVendas360Shell({
  groupId,
  empresaId,
  actorId,
  actorEmail,
  hasPermission = () => false,
  filterInContext,
  empresas,
  empresaAtual,
  windowMode = false,
  proposalMode = false,
  canonicalHttp = true,
  entregasResumoEnabled = false,
  onNavigate = null,
  ...rest
}) {
  const { openWindow } = useWindow();
  const contextoVisual = /** @type {any} */ (useContextoVisual() || {});
  const { grupoAtual, contexto, empresasDoGrupo, selecionarEmpresa } = contextoVisual;
  const [situacaoId, setSituacaoId] = useState(CENTRAL_VENDAS360_DEFAULT_SITUACAO);
  const [universalSearch, setUniversalSearch] = useState('');
  const [periodoFilter, setPeriodoFilter] = useState('todos');
  const [responsavelFilter, setResponsavelFilter] = useState('');
  const [clientePanelOpen, setClientePanelOpen] = useState(true);
  const [selected, setSelected] = useState(null);
  const [selectedClienteId, setSelectedClienteId] = useState(null);
  /** Epoch da seleção na Central: troca de situação invalida GET tardio do painel desmontado. */
  const selectionEpochRef = useRef(0);
  const [selectionEpoch, setSelectionEpoch] = useState(0);

  const authorizedEmpresas = useMemo(() => {
    const raw = Array.isArray(empresas) && empresas.length > 0
      ? empresas
      : (Array.isArray(empresasDoGrupo) ? empresasDoGrupo : []);
    return raw.filter((e) => e && e.id);
  }, [empresas, empresasDoGrupo]);

  const empresaNomePorId = useMemo(() => {
    const map = new Map();
    for (const emp of authorizedEmpresas) {
      map.set(emp.id, emp.nome_fantasia || emp.razao_social || emp.codigo || emp.id);
    }
    if (empresaAtual?.id) {
      map.set(empresaAtual.id, empresaAtual.nome_fantasia || empresaAtual.razao_social || empresaAtual.id);
    }
    return map;
  }, [authorizedEmpresas, empresaAtual]);

  const situacao = situacaoById(proposalMode ? CENTRAL_VENDAS360_DEFAULT_SITUACAO : situacaoId);
  const canViewDocument = situacao.kind === 'orcamento'
    ? canUseOrcamentoAction(hasPermission, 'visualizar')
    : canUsePedidoAction(hasPermission, 'visualizar');
  const canViewDocumentRef = useRef(canViewDocument);
  canViewDocumentRef.current = canViewDocument;
  const selectionForView = canViewDocument ? selected : null;
  const clienteForView = canViewDocument ? selectedClienteId : null;
  const selectedEmpresaResponsavelNome = useMemo(() => {
    const docEmpId = selectionForView?.empresa_id || empresaId || null;
    if (!docEmpId) return null;
    return empresaNomePorId.get(docEmpId) || empresaAtual?.nome_fantasia || docEmpId;
  }, [selectionForView, empresaId, empresaNomePorId, empresaAtual]);
  const scopeType = contexto === 'grupo' && !empresaId ? 'grupo' : 'empresa';
  const pendencias = useMemo(
    () => buildCentralPendencias({ selectedDocument: selectionForView, kind: situacao.kind, hasPermission }),
    [selectionForView, situacao.kind, hasPermission],
  );
  const contextoLabel = empresaAtual?.nome_fantasia
    || empresaAtual?.razao_social
    || grupoAtual?.nome
    || (contexto === 'grupo' ? 'Grupo' : 'Empresa');

  const onSelectDocument = useCallback((row, meta = {}) => {
    if (!canViewDocumentRef.current) return;
    // Epoch obrigatório: loadCentralDetail/Fechar sem epoch não pode preencher grades após troca de situação.
    if (typeof meta.selectionEpoch !== 'number' || meta.selectionEpoch !== selectionEpochRef.current) return;
    setSelected(row || null);
    setSelectedClienteId(meta.clienteId || row?.cliente_id || null);
  }, []);

  useEffect(() => {
    if (canViewDocument) return;
    // Revogação encerra a geração, mesmo se a permissão voltar no mesmo contexto.
    const nextEpoch = selectionEpochRef.current + 1;
    selectionEpochRef.current = nextEpoch;
    setSelectionEpoch(nextEpoch);
    setSelected(null);
    setSelectedClienteId(null);
  }, [canViewDocument]);
  // Token vivo: Comercial pode não passar sessionToken (Bugbot) — ler sessão canônica.
  const sessionIdentity = rest.sessionToken || readErpHttpSession()?.token || null;

  const [entregasDataCivil, setEntregasDataCivil] = useState(() => saoPauloCivilToday());
  useEffect(() => {
    if (!entregasResumoEnabled) return undefined;
    const syncDay = () => {
      const today = saoPauloCivilToday();
      setEntregasDataCivil((prev) => (prev === today ? prev : today));
    };
    const onVisibility = () => {
      if (typeof document === 'undefined' || !document.hidden) syncDay();
    };
    const iv = setInterval(syncDay, 15000);
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility);
    if (typeof window !== 'undefined') window.addEventListener('focus', syncDay);
    return () => {
      clearInterval(iv);
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility);
      if (typeof window !== 'undefined') window.removeEventListener('focus', syncDay);
    };
  }, [entregasResumoEnabled]);

  const entregasScopeKey = `${groupId || ''}:${empresaId || ''}:${actorId || ''}:${sessionIdentity || ''}:${entregasDataCivil}`;
  const [entregasDiaState, setEntregasDiaState] = useState(
    /** @type {{ scopeKey: string, badge: string | null } | null} */ (null),
  );
  const entregasDiaBadge = entregasDiaState?.scopeKey === entregasScopeKey ? entregasDiaState.badge : null;

  // Security: grupo/empresa/ator/sessão — limpar pagamento-resumo e Cliente360 (≠ só situação).
  useEffect(() => {
    const nextEpoch = selectionEpochRef.current + 1;
    selectionEpochRef.current = nextEpoch;
    setSelectionEpoch(nextEpoch);
    setSelected(null);
    setSelectedClienteId(null);
  }, [groupId, empresaId, actorId, sessionIdentity]);

  useEffect(() => {
    setEntregasDiaState(null);
    if (!entregasResumoEnabled || proposalMode || !canonicalHttp) {
      return undefined;
    }
    const checkPermission = /** @type {(m: string, s?: string | null, a?: string) => boolean} */ (hasPermission);
    const canEntregas = Boolean(
      checkPermission('Expedicao', null, 'visualizar')
      || checkPermission('Expedição', null, 'visualizar')
      || checkPermission('Comercial', 'Pedidos', 'visualizar'),
    );
    if (!canEntregas) {
      setEntregasDiaState({ scopeKey: entregasScopeKey, badge: 'Bloq.' });
      return undefined;
    }
    if (!empresaId || !groupId || !sessionIdentity) {
      return undefined;
    }
    const controller = new AbortController();
    fetchEntregasDiaResumo({
      token: sessionIdentity,
      groupId,
      empresaId,
      actorId,
      dataSolicitada: entregasDataCivil,
      signal: controller.signal,
    }).then((res) => {
      if (controller.signal.aborted) return;
      const currentDay = saoPauloCivilToday();
      if (currentDay !== entregasDataCivil) {
        setEntregasDataCivil(currentDay);
        return;
      }
      setEntregasDiaState({ scopeKey: entregasScopeKey, badge: res.badge });
    }).catch((err) => {
      if (err?.name !== 'AbortError' && !controller.signal.aborted) {
        setEntregasDiaState({ scopeKey: entregasScopeKey, badge: null });
      }
    });
    return () => controller.abort();
  }, [entregasScopeKey, entregasDataCivil, entregasResumoEnabled, proposalMode, canonicalHttp, groupId, empresaId, actorId, sessionIdentity, hasPermission]);

  const openHub = (handoff = null) => {
    const payload = handoff && typeof handoff === 'object' && !handoff.nativeEvent ? handoff : null;
    void import('@/components/comercial/CentralHubAtendimentoBridge').then((mod) => {
      openWindow(mod.default, { windowMode: true, groupId, empresaId, initialHandoff: payload }, {
        title: 'Atendimento Unificado',
        width: 1400,
        height: 850,
        uniqueKey: 'central360-hub-atendimento',
        refreshPropsOnReuse: true,
      });
    });
  };

  const openChatbot = () => {
    void import('@/pages/ChatbotAtendimento').then((mod) => {
      openWindow(mod.default, { windowMode: true }, {
        title: 'Bot Vendas',
        width: 1200,
        height: 800,
        uniqueKey: 'central360-bot-vendas',
      });
    });
  };

  const openEntregas = () => {
    openWindow(PedidosEntregaTab, {
      windowMode: true,
      groupId,
      empresaId,
      dataSolicitada: entregasDataCivil,
    }, {
      title: 'Entregas do Dia',
      width: 1400,
      height: 850,
      uniqueKey: 'central360-entregas-dia',
      refreshPropsOnReuse: true,
    });
  };

  const openAprovacoes = () => {
    openWindow(CentralAprovacoesManager, { windowMode: true, groupId, empresaId }, {
      title: 'Aprovações pendentes',
      width: 1400,
      height: 800,
      uniqueKey: 'central360-aprovacoes',
    });
  };

  const mainPanelRef = useRef(null);
  const handleFocusMainPanel = useCallback((actionKey) => {
    const root = mainPanelRef.current;
    const triggerControl = (selectors) => {
      if (!root) return false;
      for (const sel of selectors) {
        const el = root.querySelector(sel);
        if (!el) continue;
        el.focus?.();
        if (!el.disabled && el.getAttribute('aria-disabled') !== 'true') {
          el.click();
        }
        return true;
      }
      return false;
    };

    if (actionKey === 'converter') {
      triggerControl(['[data-action="central360-fechar-orcamento"]']);
      return;
    }
    if (actionKey === 'duplicar') {
      triggerControl(['[data-action="central360-duplicar"]', '[data-action="central360-mais-acoes"]']);
      return;
    }
    if (actionKey === 'reaproveitar') {
      triggerControl(['[data-action="central360-itens-anteriores"]', '[data-action="central360-mais-acoes"]']);
      return;
    }
    if (actionKey === 'pdf') {
      if (triggerControl(['[data-action="central360-imprimir"]', '[data-action="Comercial.pedido.imprimir-pdf"]'])) return;
      const selectedRow = root?.querySelector('[data-action="central360-selecionar-pedido"][data-selected="true"]');
      if (selectedRow) {
        selectedRow.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
      }
      return;
    }
    if (actionKey === 'titulos') {
      if (triggerControl(['[data-action="Comercial.pedido.titulos"]', '[data-action="central360-proxima-acao-btn"]'])) return;
      onNavigate?.('Financeiro');
      return;
    }
    if (actionKey === 'ajuste') {
      if (triggerControl(['[data-action="central360-proxima-acao-btn"]'])) return;
      openEntregas();
    }
  }, [onNavigate, openEntregas]);

  const pesoSelecionado = sumCentralPesoKg(selectionForView?.itens);
  const mainPanel = (
    <div className="w-full h-full min-h-0 flex flex-col gap-2 overflow-hidden">
      <Suspense fallback={<div className="flex-1 flex items-center justify-center text-sm text-slate-500">Carregando superfície…</div>}>
        {situacao.kind === 'orcamento' ? (
          <OrcamentosTab
            groupId={groupId}
            empresaId={empresaId}
            actorId={actorId}
            actorEmail={actorEmail}
            sessionToken={sessionIdentity}
            empresaAtual={empresaAtual}
            hasPermission={hasPermission}
            filterInContext={filterInContext}
            proposalMode={proposalMode}
            windowMode={windowMode}
            centralLayout
            centralSituacao={situacao.id}
            centralSearch={universalSearch}
            centralPeriodo={periodoFilter}
            centralResponsavel={responsavelFilter}
            selectionEpoch={selectionEpoch}
            onCentralSelect={onSelectDocument}
            selectedCentralId={selectionForView?.id || null}
          />
        ) : (
          <PedidoCanonicoPanel
            groupId={groupId}
            empresaId={empresaId}
            actorId={actorId}
            actorEmail={actorEmail}
            sessionToken={sessionIdentity}
            hasPermission={hasPermission}
            filterInContext={filterInContext}
            empresaAtual={empresaAtual}
            empresas={authorizedEmpresas}
            windowMode={windowMode}
            centralLayout
            centralSituacao={situacao.id}
            centralSearch={universalSearch}
            centralPeriodo={periodoFilter}
            centralResponsavel={responsavelFilter}
            onNavigate={onNavigate}
            selectionEpoch={selectionEpoch}
            onCentralSelect={onSelectDocument}
            selectedCentralId={selectionForView?.id || null}
          />
        )}
      </Suspense>
      {selectionForView && (
        <PedidoTimelineFluxo
          document={selectionForView}
          kind={situacao.kind}
          groupId={groupId}
          empresaId={empresaId}
          scopeType={scopeType}
          empresaResponsavelNome={selectedEmpresaResponsavelNome}
          hasPermission={hasPermission}
          onNavigate={onNavigate}
          compact
        />
      )}
      <GradesSimultaneas itens={selectionForView?.itens} hasSelection={Boolean(selectionForView?.id)} />
      {selectionForView && (
        <div
          className="rounded-md border border-sky-100 bg-white px-3 py-2 text-xs text-slate-700 flex flex-wrap gap-x-4 gap-y-1"
          data-block="central360-pagamento-resumo"
          role="status"
        >
          <span>
            Condição:{' '}
            <strong className={selectionForView.condicao_pagamento_id ? 'text-sky-900' : 'text-amber-800'}>
              {selectionForView.condicao_pagamento_id
                ? (
                  selectionForView.condicao_pagamento_codigo
                  || selectionForView.condicao_pagamento_nome
                  || selectionForView.condicao_pagamento_label
                  || 'definida (id canônico)'
                )
                : 'pendente — bloqueia Fechar'}
            </strong>
          </span>
          <span>
            Tabela:{' '}
            <strong className={selectionForView.tabela_preco_id ? 'text-sky-900' : 'text-slate-500'}>
              {selectionForView.tabela_preco_id
                ? (
                  selectionForView.tabela_preco_codigo
                  || selectionForView.tabela_preco_nome
                  || selectionForView.tabela_preco_label
                  || 'definida (id canônico)'
                )
                : 'não informada nesta seleção'}
            </strong>
          </span>
          <span>
            Operação:{' '}
            <strong className="text-sky-900">
              {selectionForView.tipo_operacao === 'ENTREGA'
                ? 'Entrega'
                : selectionForView.tipo_operacao === 'RETIRADA'
                  ? 'Retirada'
                  : (selectionForView.tipo_operacao || '—')}
            </strong>
          </span>
          <span>
            Total:{' '}
            <strong className="font-mono text-sky-900">
              {selectionForView.total == null && selectionForView.total !== 0 ? '—' : money(selectionForView.total)}
            </strong>
            {selectionForView.total == null && selectionForView.total !== 0 ? (
              <span className="text-amber-800"> · total não hidratado (≠ zero)</span>
            ) : null}
          </span>
          <span>
            Parcelas:{' '}
            {Array.isArray(selectionForView.parcelas)
              ? `${selectionForView.parcelas.length} no documento`
              : 'não carregadas nesta seleção'}
          </span>
          <span data-block="central360-pagamento-itens">
            Itens:{' '}
            {Array.isArray(selectionForView.itens)
              ? (() => {
                const { corte, revenda } = partitionCentralItens(selectionForView.itens);
                return `${selectionForView.itens.length} hidratados (corte ${corte.length} · revenda ${revenda.length})`;
              })()
              : 'não hidratados nesta seleção'}
          </span>
          <span className="text-slate-400 w-full sm:w-auto">
            Confirme a condição de pagamento e a tabela no documento antes do fechamento.
            Fechar orçamento, cancelar e fechar a janela são ações diferentes.
          </span>
        </div>
      )}
      {selectionForView && (
        <div className="text-[11px] text-slate-500 px-1 flex flex-wrap gap-3" data-block="central360-selecao-meta" role="status">
          <span>Selecionado: <strong className="font-mono text-sky-900">{selectionForView.numero || selectionForView.id}</strong></span>
          <span>Peso: {pesoSelecionado == null ? '—' : `${pesoSelecionado} kg`}</span>
          <span className="text-slate-400">Clique simples seleciona e hidrata itens · duplo clique edita após GET · seleção não grava</span>
        </div>
      )}
    </div>
  );

  return (
    <div
      className={`w-full h-full flex flex-col bg-slate-50 text-slate-900 ${windowMode ? 'p-2' : 'p-3'}`}
      data-permission="Comercial.pedido.visualizar"
      data-block="central-vendas-360"
      data-layout="versao6"
      data-proposta={proposalMode ? 'comercial360' : undefined}
    >
      {/* Cabeçalho */}
      <header className="flex flex-wrap items-center gap-3 mb-2" data-block="central360-cabecalho">
        <div className="flex items-center gap-2 min-w-0">
          <div className="rounded-md bg-sky-700 text-white p-2 shrink-0" aria-hidden>
            <ShoppingCart className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-semibold text-sky-950 truncate">{CENTRAL_VENDAS360_TITLE}</h2>
            <p className="text-xs text-slate-500 truncate" data-block="central360-contexto">
              Contexto autorizado: {contextoLabel}
              {groupId ? ` · grupo ${String(groupId).slice(0, 8)}…` : ''}
              {empresaId ? ` · empresa ${String(empresaId).slice(0, 8)}…` : ''}
            </p>
          </div>
        </div>
        <form
          className="flex-1 min-w-[200px] flex items-center gap-2"
          onSubmit={(e) => { e.preventDefault(); }}
          data-block="central360-pesquisa-universal"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              value={universalSearch}
              onChange={(e) => setUniversalSearch(e.target.value.slice(0, 80))}
              placeholder="Buscar por código, nome do cliente, CNPJ ou nº orçamento/pedido…"
              className="pl-8 bg-white border-sky-100"
              aria-label="Pesquisa universal da Central por código e nome"
              maxLength={80}
            />
          </div>
          <Input
            value={responsavelFilter}
            onChange={(e) => setResponsavelFilter(e.target.value.slice(0, 60))}
            placeholder="Responsável…"
            aria-label="Filtrar por responsável na Central 360"
            data-action="central360-filtro-responsavel"
            maxLength={60}
            className="w-36 sm:w-44 h-9 bg-white border-sky-200 text-xs"
          />
          <select
            aria-label="Filtrar por período na Central 360"
            data-action="central360-filtro-periodo"
            value={periodoFilter}
            onChange={(e) => setPeriodoFilter(e.target.value)}
            className="h-9 rounded-md border border-sky-200 bg-white px-2.5 text-xs text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            {CENTRAL_PERIOD_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>{opt.label}</option>
            ))}
          </select>
          {authorizedEmpresas.length > 1 && typeof selecionarEmpresa === 'function' && (
            <select
              aria-label="Filtrar empresa autorizada na Central 360"
              data-action="central360-filtro-empresa"
              value={empresaId || ''}
              onChange={(e) => {
                if (e.target.value) selecionarEmpresa(e.target.value);
              }}
              className="h-9 max-w-[180px] rounded-md border border-sky-200 bg-white px-2.5 text-xs text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {authorizedEmpresas.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.nome_fantasia || emp.razao_social || emp.codigo || emp.id}
                </option>
              ))}
            </select>
          )}
        </form>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="border-sky-200 bg-white"
            onClick={() => {
              if (typeof window === 'undefined') return;
              const url = new URL(window.location.href);
              url.searchParams.set('windowMode', '1');
              window.open(url.toString(), '_blank', 'noopener,noreferrer,width=1360,height=860');
            }}
            data-action="central360-nova-janela"
            title="Abrir Central de Vendas 360 em janela separada (2º monitor)"
          >
            <ExternalLink className="w-4 h-4" />
            <span className="ml-1 hidden md:inline">2º Monitor</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="border-sky-200"
            onClick={() => setClientePanelOpen((v) => !v)}
            data-action="central360-toggle-cliente360"
            title={clientePanelOpen ? 'Recolher Cliente360' : 'Expandir Cliente360'}
          >
            {clientePanelOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
            <span className="ml-1 hidden sm:inline">Cliente360</span>
          </Button>
        </div>
      </header>

      {/* Faixa compacta */}
      <div
        className="flex flex-wrap gap-2 mb-2"
        data-block="central360-faixa-compacta"
        role="toolbar"
        aria-label="Atalhos da Central"
      >
        <FaixaTile icon={MessageCircle} label="Atendimento Unificado" onClick={openHub} action="central360-atendimento" />
        <FaixaTile icon={Bot} label="Bot Vendas" badge="exceções" onClick={openChatbot} action="central360-bot" />
        <FaixaTile icon={MapPinned} label="Entregas do Dia" badge={entregasDiaBadge} onClick={openEntregas} action="central360-entregas" disabled={proposalMode} />
        <FaixaTile icon={ShieldCheck} label="Aprovações pendentes" onClick={openAprovacoes} action="central360-aprovacoes" disabled={proposalMode} />
      </div>

      {proposalMode && (
        <Alert className="mb-2 border-sky-200 bg-sky-50">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Proposta visual — situação fixa em Orçamentos em Aberto (sintético). Faixa operacional não grava.
          </AlertDescription>
        </Alert>
      )}

      {/* Lista de pendências operacionais */}
      {pendencias.length > 0 && !proposalMode && (
        <div
          className="flex flex-wrap items-center gap-1.5 mb-2 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white text-xs"
          data-block="central360-pendencias"
          aria-label="Pendências do Comercial 360"
        >
          <span className="font-semibold text-slate-600 mr-1">Pendências:</span>
          {pendencias.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={!item.targetSituacao}
              onClick={() => {
                if (!item.targetSituacao) return;
                const nextEpoch = selectionEpochRef.current + 1;
                selectionEpochRef.current = nextEpoch;
                setSelectionEpoch(nextEpoch);
                setSituacaoId(item.targetSituacao);
                setSelected(null);
                setSelectedClienteId(null);
              }}
              data-pendencia-id={item.id}
              data-pendencia-etapa={item.etapa || ''}
              data-pendencia-responsavel={item.responsavel || ''}
              title={item.motivo || item.label}
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-[11px] transition ${
                item.severity === 'warning'
                  ? 'border-amber-200 bg-amber-50 text-amber-900'
                  : item.severity === 'info'
                    ? 'border-sky-200 bg-sky-50 text-sky-900'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-sky-50 hover:border-sky-200'
              } ${item.targetSituacao ? 'cursor-pointer' : 'cursor-default'}`}
            >
              <span>{item.label}</span>
              {item.etapa && (
                <span className="text-[10px] text-slate-500">· {item.etapa}</span>
              )}
              {item.responsavel && (
                <span className="text-[10px] text-slate-600">· Resp.: {item.responsavel}</span>
              )}
              {item.targetSituacao && (
                <span className="font-semibold text-sky-700">· {item.actionLabel}</span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Situações */}
      <div className="flex flex-wrap items-center gap-1.5 mb-2" role="tablist" aria-label="Situações" data-block="central360-situacoes">
        {CENTRAL_VENDAS360_SITUACOES.map((s) => {
          const active = situacao.id === s.id;
          const blocked = proposalMode && s.id !== CENTRAL_VENDAS360_DEFAULT_SITUACAO;
          return (
            <Button
              key={s.id}
              type="button"
              size="sm"
              variant={active ? 'default' : 'outline'}
              className={active ? 'bg-sky-700 hover:bg-sky-800' : 'bg-white border-sky-100'}
              role="tab"
              aria-selected={active}
              disabled={blocked}
              data-action={`central360-situacao-${s.id}`}
              onClick={() => {
                if (blocked) return;
                const nextEpoch = selectionEpochRef.current + 1;
                selectionEpochRef.current = nextEpoch;
                setSelectionEpoch(nextEpoch);
                setSituacaoId(s.id);
                setSelected(null);
                setSelectedClienteId(null);
              }}
            >
              {s.label}
            </Button>
          );
        })}
        <Badge variant="outline" className="ml-auto text-[10px] border-sky-200 text-sky-800 hidden md:inline-flex">
          <LayoutDashboard className="w-3 h-3 mr-1" />
          Visão: {situacao.label}
        </Badge>
      </div>

      {/* Centro + Cliente360 */}
      <div className="flex-1 min-h-0">
        <ResizablePanelGroup direction="horizontal" className="w-full h-full rounded-md border border-sky-100 bg-white">
          <ResizablePanel defaultSize={clientePanelOpen ? 72 : 100} minSize={45}>
            <div ref={mainPanelRef} className="h-full overflow-hidden p-2">{mainPanel}</div>
          </ResizablePanel>
          {clientePanelOpen && (
            <>
              <ResizableHandle withHandle className="bg-sky-50" />
              <ResizablePanel defaultSize={28} minSize={18} maxSize={42}>
                <aside className="h-full overflow-auto border-l border-sky-100 bg-white" data-block="central360-cliente-panel">
                  <div className="px-3 py-2 border-b border-sky-100 flex items-center justify-between bg-sky-50">
                    <h3 className="text-sm font-semibold text-sky-950">Cliente 360°</h3>
                    <ChevronRight className="w-4 h-4 text-sky-600" aria-hidden />
                  </div>
                  {!clienteForView ? (
                    <p className="text-xs text-slate-500 p-3">
                      Selecione um orçamento/pedido para carregar o Cliente360 contextual (RBAC do módulo dono).
                    </p>
                  ) : (
                    <Suspense fallback={<p className="p-3 text-xs text-slate-500">Carregando Cliente360…</p>}>
                      <CentralCliente360Panel
                        viaCentralVendas
                        clienteId={clienteForView}
                        groupId={groupId}
                        empresaId={empresaId}
                        actorId={actorId}
                        actorEmail={actorEmail}
                        token={readErpHttpSession()?.token || ''}
                      />
                    </Suspense>
                  )}
                  <Suspense fallback={<p className="p-2 text-xs text-slate-500">Carregando ações rápidas…</p>}>
                    <CentralVendas360AcoesCopiloto
                      selected={selectionForView}
                      situacao={situacao}
                      clienteId={clienteForView}
                      hasPermission={hasPermission}
                      proposalMode={proposalMode}
                      openHub={openHub}
                      openEntregas={openEntregas}
                      onNavigate={onNavigate}
                      onFocusMainPanel={handleFocusMainPanel}
                    />
                  </Suspense>
                  <div className="p-2 border-t border-sky-100 grid grid-cols-2 gap-1" data-block="central360-atalhos-comunicacao">
                    <Button type="button" size="sm" variant="outline" className="text-xs" onClick={openHub} data-action="central360-com-atendimento">
                      Atendimento
                    </Button>
                    <Button type="button" size="sm" variant="outline" className="text-xs" onClick={openChatbot} data-action="central360-com-chatbot">
                      Chatbot
                    </Button>
                    <Button type="button" size="sm" variant="outline" className="text-xs" disabled title="E-mail: use o provedor conectado do Hub" data-action="central360-com-email">
                      E-mail
                    </Button>
                    <Button type="button" size="sm" variant="outline" className="text-xs" disabled title="GoTo: apenas com provedor conectado" data-action="central360-com-goto">
                      GoTo
                    </Button>
                  </div>
                </aside>
              </ResizablePanel>
            </>
          )}
        </ResizablePanelGroup>
      </div>

      {/* Referência das 12 colunas (contrato visual — tabela operacional nos painéis embutidos) */}
      <div className="sr-only" data-block="central360-colunas-contrato" aria-hidden>
        {CENTRAL_VENDAS360_COLUMNS.map((c) => c.label).join(' | ')}
      </div>
    </div>
  );
}

function FaixaTile({ icon: Icon, label, badge = null, onClick, action, disabled = false }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      data-action={action}
      className={`flex items-center gap-2 rounded-md border px-3 py-1.5 text-left text-sm transition
        ${disabled
          ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
          : 'border-sky-100 bg-white hover:bg-sky-50 text-sky-950'}`}
    >
      <Icon className="w-4 h-4 text-sky-700 shrink-0" />
      <span className="font-medium">{label}</span>
      {badge ? <Badge className="bg-rose-600 text-white text-[10px] ml-1">{badge}</Badge> : null}
    </button>
  );
}
