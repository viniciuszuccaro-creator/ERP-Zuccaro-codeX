import React, { Suspense, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  ChevronRight,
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
  CENTRAL_PENDENCIA_AREAS,
  CENTRAL_PERIOD_OPTIONS,
  buildCentralPendencias,
} from './centralVendas360Flow';
import PedidoTimelineFluxo from './PedidoTimelineFluxo';

const OrcamentosTab = React.lazy(() => import('./OrcamentosTab'));
const PedidoCanonicoPanel = React.lazy(() => import('./PedidoCanonicoPanel'));
const CentralCliente360Panel = React.lazy(() => import('./CentralCliente360Panel'));
const CentralAprovacoesManager = React.lazy(() => import('./CentralAprovacoesManager'));
const PedidosEntregaTab = React.lazy(() => import('./PedidosEntregaTab'));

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
        <Table aria-label="Tabela Central Vendas360Shell">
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
  onNavigate = null,
  ...rest
}) {
  const { openWindow } = useWindow();
  const contextoVisual = /** @type {any} */ (useContextoVisual() || {});
  const { grupoAtual, contexto, empresasDoGrupo, selecionarEmpresa, selecionarGrupo } = contextoVisual;
  const [situacaoId, setSituacaoId] = useState(CENTRAL_VENDAS360_DEFAULT_SITUACAO);
  const [universalSearch, setUniversalSearch] = useState('');
  const [periodoFilter, setPeriodoFilter] = useState('todos');
  const [responsavelFilter, setResponsavelFilter] = useState('');
  const [pendenciaAreaFilter, setPendenciaAreaFilter] = useState('todas');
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

  const situacoesId = useId();
  const clientePanelId = useId();
  const situacao = situacaoById(proposalMode ? CENTRAL_VENDAS360_DEFAULT_SITUACAO : situacaoId);
  const canViewDocument = situacao.kind === 'orcamento'
    ? canUseOrcamentoAction(hasPermission, 'visualizar')
    : canUsePedidoAction(hasPermission, 'visualizar');
  const canViewDocumentRef = useRef(canViewDocument);
  canViewDocumentRef.current = canViewDocument;
  const selectionForView = canViewDocument ? selected : null;
  const clienteForView = canViewDocument ? selectedClienteId : null;
  const [financeiroSnapshotsByPedido, setFinanceiroSnapshotsByPedido] = useState({});
  const selectedFinanceiroSnapshot = useMemo(() => {
    if (!selectionForView?.id || situacao.kind !== 'pedido') return null;
    return financeiroSnapshotsByPedido[selectionForView.id] || null;
  }, [selectionForView, situacao.kind, financeiroSnapshotsByPedido]);
  const selectedEmpresaResponsavelNome = useMemo(() => {
    const docEmpId = selectionForView?.empresa_id || empresaId || null;
    if (!docEmpId) return null;
    return empresaNomePorId.get(docEmpId) || empresaAtual?.nome_fantasia || docEmpId;
  }, [selectionForView, empresaId, empresaNomePorId, empresaAtual]);
  const scopeType = contexto === 'grupo' ? 'grupo' : 'empresa';
  const pendencias = useMemo(
    () => buildCentralPendencias({
      selectedDocument: selectionForView,
      kind: situacao.kind,
      groupId,
      empresaId,
      scopeType,
      empresaResponsavelNome: selectedEmpresaResponsavelNome,
      hasPermission,
      financeiroSnapshot: selectedFinanceiroSnapshot,
    }),
    [selectionForView, situacao.kind, groupId, empresaId, scopeType, selectedEmpresaResponsavelNome, hasPermission, selectedFinanceiroSnapshot],
  );
  const pendenciasFiltradas = useMemo(() => {
    if (pendenciaAreaFilter === 'todas') return pendencias;
    return pendencias.filter((item) => item.area === pendenciaAreaFilter);
  }, [pendencias, pendenciaAreaFilter]);
  useEffect(() => {
    if (pendenciaAreaFilter !== 'todas' && !pendencias.some((item) => item.area === pendenciaAreaFilter)) {
      setPendenciaAreaFilter('todas');
    }
  }, [pendencias, pendenciaAreaFilter]);
  const handleSelectEmpresaResponsavel = useCallback((targetEmpId) => {
    if (!targetEmpId || typeof selecionarEmpresa !== 'function') return;
    if (!authorizedEmpresas.some((e) => e.id === targetEmpId)) return;
    selecionarEmpresa(targetEmpId);
  }, [authorizedEmpresas, selecionarEmpresa]);
  const handleChangeSituacao = useCallback((nextId) => {
    if (!nextId) return;
    const nextEpoch = selectionEpochRef.current + 1;
    selectionEpochRef.current = nextEpoch;
    setSelectionEpoch(nextEpoch);
    setSituacaoId(nextId);
    setSelected(null);
    setSelectedClienteId(null);
    setFinanceiroSnapshotsByPedido({});
  }, []);
  /** @type {React.KeyboardEventHandler<HTMLDivElement>} */
  const navegarSituacoes = (event) => {
    const { key } = event;
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)) return;
    const abas = Array.from(event.currentTarget.querySelectorAll('button[role="tab"]:not(:disabled)'));
    const atual = abas.findIndex(aba => aba === event.target);
    if (atual < 0) return;
    event.preventDefault();
    const passo = key === 'ArrowRight' ? 1 : -1;
    const destino = key === 'Home' ? 0 : key === 'End' ? abas.length - 1 : (atual + passo + abas.length) % abas.length;
    if (destino === atual) return;
    const aba = /** @type {HTMLButtonElement} */ (abas[destino]);
    aba.focus();
    aba.click();
  };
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

  const onFinanceiroSnapshotChange = useCallback((pedidoId, snapshot, meta = {}) => {
    if (!canViewDocumentRef.current || !pedidoId) return;
    if (typeof meta.selectionEpoch !== 'number' || meta.selectionEpoch !== selectionEpochRef.current) return;
    setFinanceiroSnapshotsByPedido((prev) => {
      if (!snapshot) {
        if (!(pedidoId in prev)) return prev;
        const next = { ...prev };
        delete next[pedidoId];
        return next;
      }
      return { ...prev, [pedidoId]: snapshot };
    });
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

  useEffect(() => {
    if (!canViewDocument) setFinanceiroSnapshotsByPedido({});
  }, [canViewDocument]);
  // Token vivo: Comercial pode não passar sessionToken (Bugbot) — ler sessão canônica.
  const sessionIdentity = rest.sessionToken || readErpHttpSession()?.token || null;

  // Security: grupo/empresa/ator/sessão — limpar pagamento-resumo, snapshots financeiros e Cliente360 (≠ só situação).
  useEffect(() => {
    const nextEpoch = selectionEpochRef.current + 1;
    selectionEpochRef.current = nextEpoch;
    setSelectionEpoch(nextEpoch);
    setSelected(null);
    setSelectedClienteId(null);
    setFinanceiroSnapshotsByPedido({});
  }, [groupId, empresaId, actorId, sessionIdentity]);

  const scopeLiveRef = useRef({ groupId, empresaId, actorId, sessionIdentity });
  scopeLiveRef.current = { groupId, empresaId, actorId, sessionIdentity };

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onHttpContextChanged = () => {
      setFinanceiroSnapshotsByPedido({});
      const current = readErpHttpSession();
      const expected = scopeLiveRef.current;
      const norm = (value) => String(value || '').trim();
      const scopeChanged = !current?.token
        || (norm(expected.sessionIdentity) && norm(current.token) !== norm(expected.sessionIdentity))
        || norm(current.groupId) !== norm(expected.groupId)
        || norm(current.empresaId) !== norm(expected.empresaId)
        || (norm(expected.actorId) && norm(current.actorId) !== norm(expected.actorId));
      if (scopeChanged) {
        const nextEpoch = selectionEpochRef.current + 1;
        selectionEpochRef.current = nextEpoch;
        setSelectionEpoch(nextEpoch);
        setSelected(null);
        setSelectedClienteId(null);
      }
    };
    window.addEventListener('erp-http-context-changed', onHttpContextChanged);
    return () => window.removeEventListener('erp-http-context-changed', onHttpContextChanged);
  }, []);

  const openHub = () => {
    void import('@/pages/HubAtendimento').then((mod) => {
      openWindow(mod.default, { windowMode: true }, {
        title: 'Atendimento Unificado',
        width: 1400,
        height: 850,
        uniqueKey: 'central360-hub-atendimento',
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
    openWindow(PedidosEntregaTab, { windowMode: true, groupId, empresaId }, {
      title: 'Entregas do Dia',
      width: 1400,
      height: 850,
      uniqueKey: 'central360-entregas-dia',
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

  const pesoSelecionado = sumCentralPesoKg(selectionForView?.itens);
  const mainPanel = (
    <div className="w-full h-full min-h-0 flex flex-col gap-2 overflow-hidden">
      <Suspense fallback={<div className="flex-1 flex items-center justify-center text-sm text-slate-500" role="status" aria-live="polite" aria-busy="true">Carregando superfície…</div>}>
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
            onSelectEmpresaResponsavel={typeof selecionarEmpresa === 'function' ? handleSelectEmpresaResponsavel : null}
            selectionEpoch={selectionEpoch}
            onCentralSelect={onSelectDocument}
            onFinanceiroSnapshotChange={onFinanceiroSnapshotChange}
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
          financeiroSnapshot={selectedFinanceiroSnapshot}
          onNavigate={onNavigate}
          onSelectEmpresaResponsavel={typeof selecionarEmpresa === 'function' ? handleSelectEmpresaResponsavel : null}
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
            <p
              className="text-xs text-slate-500 truncate flex flex-wrap items-center gap-1.5"
              data-block="central360-contexto"
              data-scope-type={scopeType}
              data-group-id={groupId || ''}
              data-empresa-id={empresaId || ''}
              role="status"
            >
              <span
                className={`inline-flex items-center rounded border px-1.5 py-0 text-[10px] font-semibold ${
                  scopeType === 'grupo'
                    ? 'border-indigo-200 bg-indigo-50 text-indigo-800'
                    : 'border-sky-200 bg-sky-50 text-sky-800'
                }`}
                data-contexto-escopo={scopeType}
              >
                {scopeType === 'grupo' ? 'Escopo: Grupo' : 'Escopo: Empresa'}
              </span>
              <span className="truncate">
                {contextoLabel}
                {groupId ? ` · grupo ${String(groupId).slice(0, 8)}…` : ''}
                {empresaId ? ` · empresa ${String(empresaId).slice(0, 8)}…` : ''}
                {scopeType === 'grupo' ? ' · NF-e exige Empresa responsável' : ''}
              </span>
            </p>
          </div>
        </div>
        <form
          className="flex-1 min-w-[200px] flex flex-wrap items-center gap-2"
          onSubmit={(e) => { e.preventDefault(); }}
          data-block="central360-pesquisa-universal"
        >
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              type="search"
              autoComplete="off"
              spellCheck={false}
              value={universalSearch}
              onChange={(e) => setUniversalSearch(e.target.value.slice(0, 80))}
              placeholder="Buscar por código, nome do cliente, CNPJ ou nº orçamento/pedido…"
              className="pl-8 bg-white border-sky-100"
              aria-label="Pesquisa universal da Central por código e nome"
              data-action="central360-pesquisa-universal"
              maxLength={80}
            />
          </div>
          <Input
            type="search"
            autoComplete="off"
            spellCheck={false}
            value={responsavelFilter}
            onChange={(e) => setResponsavelFilter(e.target.value.slice(0, 60))}
            placeholder="Responsável…"
            aria-label="Filtrar por responsável na Central 360"
            data-action="central360-filtro-responsavel"
            maxLength={60}
            className="w-full sm:w-44 h-9 bg-white border-sky-200 text-xs"
          />
          <select
            aria-label="Filtrar por etapa na Central 360"
            data-action="central360-filtro-etapa"
            disabled={proposalMode}
            value={situacao.id}
            onChange={(e) => handleChangeSituacao(e.target.value)}
            className="h-9 w-full sm:w-auto sm:max-w-[175px] rounded-md border border-sky-200 bg-white px-2.5 text-xs text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            {CENTRAL_VENDAS360_SITUACOES.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
          <select
            aria-label="Filtrar por período na Central 360"
            data-action="central360-filtro-periodo"
            value={periodoFilter}
            onChange={(e) => setPeriodoFilter(e.target.value)}
            className="h-9 w-full sm:w-auto rounded-md border border-sky-200 bg-white px-2.5 text-xs text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            {CENTRAL_PERIOD_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>{opt.label}</option>
            ))}
          </select>
          {authorizedEmpresas.length > 0 && (typeof selecionarEmpresa === 'function' || scopeType === 'grupo') && (
            <select
              aria-label="Filtrar empresa autorizada na Central 360"
              data-action="central360-filtro-empresa"
              value={scopeType === 'grupo' ? '' : (empresaId || '')}
              onChange={(e) => {
                if (!e.target.value) {
                  if (typeof selecionarGrupo === 'function' && groupId) selecionarGrupo(groupId);
                  return;
                }
                if (typeof selecionarEmpresa === 'function') selecionarEmpresa(e.target.value);
              }}
              className="h-9 w-full sm:w-auto sm:max-w-[190px] rounded-md border border-sky-200 bg-white px-2.5 text-xs text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {(scopeType === 'grupo' || typeof selecionarGrupo === 'function') && (
                <option value="">Todas as empresas (Grupo)</option>
              )}
              {authorizedEmpresas.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.nome_fantasia || emp.razao_social || emp.codigo || emp.id}
                </option>
              ))}
            </select>
          )}
        </form>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11 min-w-11 border-sky-200"
          onClick={() => setClientePanelOpen((v) => !v)}
          data-action="central360-toggle-cliente360"
          aria-label="Painel Cliente 360°"
          aria-expanded={clientePanelOpen}
          aria-controls={clientePanelOpen ? clientePanelId : undefined}
          title={clientePanelOpen ? 'Recolher Cliente360' : 'Expandir Cliente360'}
        >
          {clientePanelOpen ? <PanelRightClose className="w-4 h-4" aria-hidden /> : <PanelRightOpen className="w-4 h-4" aria-hidden />}
          <span className="ml-1 hidden sm:inline">Cliente360</span>
        </Button>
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
        <FaixaTile icon={MapPinned} label="Entregas do Dia" onClick={openEntregas} action="central360-entregas" disabled={proposalMode} />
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
          className="flex flex-col gap-1.5 mb-2 px-2.5 py-2 rounded-md border border-slate-200 bg-white text-xs"
          data-block="central360-pendencias"
          aria-label="Pendências do Comercial 360"
        >
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filtrar pendências por equipe">
              <span className="font-semibold text-slate-600 mr-1">Pendências:</span>
              <button
                type="button"
                onClick={() => setPendenciaAreaFilter('todas')}
                data-pendencias-area-filter="todas"
                aria-pressed={pendenciaAreaFilter === 'todas'}
                className={`px-2 py-0.5 rounded border text-[11px] font-medium transition ${
                  pendenciaAreaFilter === 'todas'
                    ? 'border-sky-600 bg-sky-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-sky-50'
                }`}
              >
                Todas ({pendencias.length})
              </button>
              {CENTRAL_PENDENCIA_AREAS.map((area) => {
                const count = pendencias.filter((p) => p.area === area).length;
                if (count === 0) return null;
                const active = pendenciaAreaFilter === area;
                return (
                  <button
                    key={area}
                    type="button"
                    onClick={() => setPendenciaAreaFilter(area)}
                    data-pendencias-area-filter={area}
                    aria-pressed={active}
                    className={`px-2 py-0.5 rounded border text-[11px] font-medium transition ${
                      active
                        ? 'border-sky-600 bg-sky-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-sky-50'
                    }`}
                  >
                    {area} ({count})
                  </button>
                );
              })}
            </div>
            {scopeType === 'grupo' && selectedEmpresaResponsavelNome && (
              <span
                className="inline-flex items-center px-2 py-0.5 rounded border border-indigo-200 bg-indigo-50 text-[11px] font-medium text-indigo-800"
                data-pendencia-empresa-grupo={selectionForView?.empresa_id || ''}
              >
                Empresa responsável: {selectedEmpresaResponsavelNome}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
          {pendenciasFiltradas.map((item) => {
            const canAct = Boolean(item.targetSituacao || item.targetHref);
            return (
              <button
                key={item.id}
                type="button"
                disabled={!canAct}
                onClick={() => {
                  if (item.targetSituacao) {
                    handleChangeSituacao(item.targetSituacao);
                    return;
                  }
                  if (item.targetHref) {
                    if (typeof onNavigate === 'function') {
                      onNavigate(item.targetHref, item);
                    } else if (typeof window !== 'undefined' && window.location) {
                      window.location.assign(item.targetHref);
                    }
                  }
                }}
                data-pendencia-id={item.id}
                data-pendencia-area={item.area || 'Comercial'}
                data-pendencia-codigo={item.codigo || ''}
                data-pendencia-cliente={item.clienteNome || ''}
                data-pendencia-etapa={item.etapa || ''}
                data-pendencia-motivo={item.motivo || ''}
                data-pendencia-responsavel={item.responsavel || ''}
                data-pendencia-empresa={item.empresaResponsavelNome || ''}
                data-pendencia-href={item.targetHref || ''}
                title={item.motivo || item.label}
                className={`inline-flex flex-wrap items-center gap-1.5 px-2 py-0.5 rounded border text-[11px] transition text-left ${
                  item.severity === 'warning'
                    ? 'border-amber-200 bg-amber-50 text-amber-900'
                    : item.severity === 'info'
                      ? 'border-sky-200 bg-sky-50 text-sky-900'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-sky-50 hover:border-sky-200'
                } ${canAct ? 'cursor-pointer hover:border-sky-300' : 'cursor-default'}`}
              >
                {item.area && (
                  <span className="px-1 py-0 rounded bg-white/80 border border-current/20 text-[10px] font-semibold">
                    {item.area}
                  </span>
                )}
                {item.codigo && (
                  <span data-pendencia-codigo-text={item.id} className="font-mono text-[10px] font-semibold text-slate-800">
                    #{item.codigo}
                  </span>
                )}
                {item.clienteNome && (
                  <span data-pendencia-cliente-text={item.id} className="text-[10px] font-medium text-slate-700 max-w-[160px] truncate">
                    · {item.clienteNome}
                  </span>
                )}
                <span>{item.label}</span>
                {item.etapa && (
                  <span className="text-[10px] text-slate-500">· {item.etapa}</span>
                )}
                {item.motivo && item.motivo !== item.label && (
                  <span
                    data-pendencia-motivo-text={item.id}
                    className="text-[10px] text-slate-600 max-w-[260px] truncate"
                  >
                    · {item.motivo}
                  </span>
                )}
                {item.responsavel && (
                  <span className="text-[10px] text-slate-600">· Resp.: {item.responsavel}</span>
                )}
                {item.empresaResponsavelNome && (
                  <span className="text-[10px] font-medium text-indigo-800">· Emp.: {item.empresaResponsavelNome}</span>
                )}
                {canAct && item.actionLabel && (
                  <span className="font-semibold text-sky-700">· {item.actionLabel}</span>
                )}
              </button>
            );
          })}
          </div>
        </div>
      )}

      {/* Situações */}
      <div className="flex flex-wrap items-center gap-1.5 mb-2" role="tablist" aria-label="Situações" data-block="central360-situacoes" onKeyDown={navegarSituacoes}>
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
              id={`${situacoesId}-${s.id}`}
              aria-controls={`${situacoesId}-painel`}
              tabIndex={active ? 0 : -1}
              disabled={blocked}
              data-action={`central360-situacao-${s.id}`}
              onClick={() => {
                if (blocked) return;
                handleChangeSituacao(s.id);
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
      <div className="flex-1 min-h-0" role="tabpanel" id={`${situacoesId}-painel`}
        aria-labelledby={`${situacoesId}-${situacao.id}`}>
        <ResizablePanelGroup direction="horizontal" className="w-full h-full rounded-md border border-sky-100 bg-white">
          <ResizablePanel defaultSize={clientePanelOpen ? 72 : 100} minSize={45}>
            <div className="h-full overflow-hidden p-2">{mainPanel}</div>
          </ResizablePanel>
          {clientePanelOpen && (
            <>
              <ResizableHandle withHandle className="bg-sky-50" />
              <ResizablePanel defaultSize={28} minSize={18} maxSize={42}>
                <aside id={clientePanelId} aria-label="Cliente 360°" className="h-full overflow-auto border-l border-sky-100 bg-white" data-block="central360-cliente-panel">
                  <div className="px-3 py-2 border-b border-sky-100 flex items-center justify-between bg-sky-50">
                    <h3 className="text-sm font-semibold text-sky-950">Cliente 360°</h3>
                    <ChevronRight className="w-4 h-4 text-sky-600" aria-hidden />
                  </div>
                  {!clienteForView ? (
                    <p className="text-xs text-slate-500 p-3">
                      Selecione um orçamento/pedido para carregar o Cliente360 contextual (RBAC do módulo dono).
                    </p>
                  ) : (
                    <Suspense fallback={<p className="p-3 text-xs text-slate-500" role="status" aria-live="polite" aria-busy="true">Carregando Cliente360…</p>}>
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
