import React, { Suspense, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bot,
  Boxes,
  CheckCircle2,
  ChevronRight,
  Copy,
  Factory,
  FilePlus2,
  FileText,
  History,
  LayoutDashboard,
  Mail,
  MapPinned,
  MessageCircle,
  PackageCheck,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  PhoneCall,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Truck,
  XCircle,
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
import { formatCentral360Money } from './centralCliente360Money';
import PedidoTimelineFluxo from './PedidoTimelineFluxo';
import AcoesRapidas360 from './AcoesRapidas360';

const OrcamentosTab = React.lazy(() => import('./OrcamentosTab'));
const PedidoCanonicoPanel = React.lazy(() => import('./PedidoCanonicoPanel'));
const CentralCliente360Panel = React.lazy(() => import('./CentralCliente360Panel'));
const CentralAprovacoesManager = React.lazy(() => import('./CentralAprovacoesManager'));
const PedidosEntregaTab = React.lazy(() => import('./PedidosEntregaTab'));

const money = (value) => formatCentral360Money(value, '—');

function GradesSimultaneas({ itens, hasSelection = false, docNumero = null }) {
  const list = Array.isArray(itens) ? itens : [];
  const { corte, revenda } = useMemo(() => partitionCentralItens(list), [list]);
  const semItensCarregados = hasSelection && list.length === 0;
  const suffix = docNumero ? ` (${docNumero})` : '';
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 min-h-[150px]" data-block="central360-grades-simultaneas">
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
        title={`Corte e Dobra / Montagem${suffix}`}
        rows={corte}
        testId="central360-grade-corte"
        columns={['item', 'descricao', 'qtde', 'un', 'peso', 'total']}
      />
      <GradeItens
        title={`Materiais de Revenda${suffix}`}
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
  empresaAtual: propEmpresaAtual,
  windowMode = false,
  proposalMode = false,
  canonicalHttp = true,
  onNavigate = null,
  ...rest
}) {
  const { openWindow } = useWindow();
  const contextoVisual = /** @type {any} */ (useContextoVisual() || {});
  const {
    grupoAtual,
    empresaAtual: ctxEmpresaAtual,
    contexto,
    empresasDoGrupo,
    selecionarEmpresa,
    selecionarGrupo,
  } = contextoVisual;
  const effectiveGroupId = grupoAtual?.id || ctxEmpresaAtual?.group_id || ctxEmpresaAtual?.grupo_id || groupId || null;
  const effectiveEmpresaAtual = ctxEmpresaAtual || propEmpresaAtual || null;
  const effectiveEmpresaId = effectiveEmpresaAtual?.id || empresaId || null;
  const empresaAtual = effectiveEmpresaAtual;

  const [situacaoId, setSituacaoId] = useState(CENTRAL_VENDAS360_DEFAULT_SITUACAO);
  const [universalSearch, setUniversalSearch] = useState('');
  const [periodoFilter, setPeriodoFilter] = useState('todos');
  const [responsavelFilter, setResponsavelFilter] = useState('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [pendenciaAreaFilter, setPendenciaAreaFilter] = useState('todas');
  const [clientePanelOpen, setClientePanelOpen] = useState(true);
  const [selected, setSelected] = useState(null);
  const [selectedClienteId, setSelectedClienteId] = useState(null);
  const activeHandlersRef = useRef(null);
  const [activeSummary, setActiveSummary] = useState(null);
  const handleRegisterCentralActions = useCallback((handlers) => {
    activeHandlersRef.current = handlers || null;
    if (handlers?.summary) {
      setActiveSummary((prev) => {
        const next = handlers.summary;
        if (
          prev
          && prev.total === next.total
          && prev.count === next.count
          && prev.contextReady === next.contextReady
          && prev.canCreate === next.canCreate
          && prev.canConvert === next.canConvert
          && prev.canEditSelected === next.canEditSelected
          && prev.canCancelSelected === next.canCancelSelected
          && prev.canTransitionSelected === next.canTransitionSelected
          && prev.isLoading === next.isLoading
          && prev.submitting === next.submitting
          && prev.selectedId === next.selectedId
          && prev.selectedStatus === next.selectedStatus
        ) {
          return prev;
        }
        return next;
      });
    }
  }, []);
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
    if (effectiveEmpresaAtual?.id) {
      map.set(effectiveEmpresaAtual.id, effectiveEmpresaAtual.nome_fantasia || effectiveEmpresaAtual.razao_social || effectiveEmpresaAtual.id);
    }
    return map;
  }, [authorizedEmpresas, effectiveEmpresaAtual]);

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
    const docEmpId = selectionForView?.empresa_id || effectiveEmpresaId || null;
    if (!docEmpId) return null;
    return empresaNomePorId.get(docEmpId) || effectiveEmpresaAtual?.nome_fantasia || docEmpId;
  }, [selectionForView, effectiveEmpresaId, empresaNomePorId, effectiveEmpresaAtual]);
  const scopeType = contexto === 'grupo' ? 'grupo' : (effectiveEmpresaId ? 'empresa' : 'grupo');
  const pendencias = useMemo(
    () => buildCentralPendencias({
      selectedDocument: selectionForView,
      kind: situacao.kind,
      groupId: effectiveGroupId,
      empresaId: effectiveEmpresaId,
      scopeType,
      empresaResponsavelNome: selectedEmpresaResponsavelNome,
      hasPermission,
      financeiroSnapshot: selectedFinanceiroSnapshot,
    }),
    [selectionForView, situacao.kind, effectiveGroupId, effectiveEmpresaId, scopeType, selectedEmpresaResponsavelNome, hasPermission, selectedFinanceiroSnapshot],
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
  const contextoLabel = scopeType === 'grupo'
    ? (grupoAtual?.nome_do_grupo || grupoAtual?.nome || 'Grupo')
    : (empresaAtual?.nome_fantasia || empresaAtual?.razao_social || empresaAtual?.nome || 'Empresa');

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
  }, [effectiveGroupId, effectiveEmpresaId, actorId, sessionIdentity]);

  const scopeLiveRef = useRef({ groupId: effectiveGroupId, empresaId: effectiveEmpresaId, actorId, sessionIdentity });
  scopeLiveRef.current = { groupId: effectiveGroupId, empresaId: effectiveEmpresaId, actorId, sessionIdentity };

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
    openWindow(PedidosEntregaTab, { windowMode: true, groupId: effectiveGroupId, empresaId: effectiveEmpresaId }, {
      title: 'Entregas do Dia',
      width: 1400,
      height: 850,
      uniqueKey: 'central360-entregas-dia',
    });
  };

  const openAprovacoes = () => {
    openWindow(CentralAprovacoesManager, { windowMode: true, groupId: effectiveGroupId, empresaId: effectiveEmpresaId }, {
      title: 'Aprovações pendentes',
      width: 1400,
      height: 800,
      uniqueKey: 'central360-aprovacoes',
    });
  };

  const openEstoque = () => {
    void import('@/components/estoque/ProdutosTab').then((mod) => {
      openWindow(mod.default, { windowMode: true, groupId: effectiveGroupId, empresaId: effectiveEmpresaId }, {
        title: 'Consulta de Estoque',
        width: 1300,
        height: 800,
        uniqueKey: 'central360-consulta-estoque',
      });
    });
  };

  const openNotasFiscais = () => {
    void import('@/components/comercial/NotasFiscaisTab').then((mod) => {
      openWindow(mod.default, { windowMode: true, groupId: effectiveGroupId, empresaId: effectiveEmpresaId }, {
        title: 'Notas Fiscais',
        width: 1400,
        height: 820,
        uniqueKey: 'central360-notas-fiscais',
      });
    });
  };

  const openBoletoPix = () => {
    void import('@/components/financeiro/ContasReceberTab').then((mod) => {
      openWindow(mod.default, { windowMode: true, groupId: effectiveGroupId, empresaId: effectiveEmpresaId }, {
        title: 'Cobrança · Boleto / PIX',
        width: 1400,
        height: 820,
        uniqueKey: 'central360-boleto-pix',
      });
    });
  };

  const openEmailCliente = () => {
    if (selectionForView && activeHandlersRef.current?.enviar) {
      activeHandlersRef.current.enviar('e-mail');
      return;
    }
    openHub();
  };

  const openGoToCliente = () => {
    openHub();
  };

  const acoesRapidasLista = useMemo(() => {
    const hasSel = Boolean(selectionForView?.id);
    const ready = Boolean(activeSummary?.contextReady && !proposalMode);
    if (situacao.kind === 'orcamento') {
      return [
        {
          id: 'imprimir-orcamento',
          label: 'Imprimir Orçamento',
          icon: Printer,
          disabled: !ready || !hasSel,
          onClick: () => activeHandlersRef.current?.imprimir?.(),
        },
        {
          id: 'fechar-orcamento',
          label: 'Fechar Orçamento',
          icon: CheckCircle2,
          destaque: true,
          disabled: !ready || !hasSel || selectionForView?.status !== 'EM_ABERTO' || !activeSummary?.canConvert,
          onClick: () => activeHandlersRef.current?.fechar?.(),
        },
        {
          id: 'enviar-whatsapp',
          label: 'Enviar WhatsApp',
          icon: Send,
          disabled: !ready || !hasSel,
          onClick: () => activeHandlersRef.current?.enviar?.('WhatsApp'),
        },
        {
          id: 'consultar-estoque',
          label: 'Consultar Estoque',
          icon: Boxes,
          disabled: proposalMode,
          onClick: openEstoque,
        },
        {
          id: 'duplicar-orcamento',
          label: 'Duplicar',
          icon: Copy,
          disabled: !ready || !hasSel || !activeSummary?.canCreate,
          onClick: () => activeHandlersRef.current?.duplicar?.(),
        },
        {
          id: 'itens-anteriores',
          label: 'Itens Anteriores',
          icon: History,
          disabled: !ready || !hasSel,
          onClick: () => activeHandlersRef.current?.incluirItensAnteriores?.(),
        },
        {
          id: 'editar-orcamento',
          label: 'Editar Orçamento',
          icon: Pencil,
          disabled: !ready || !hasSel || !activeSummary?.canEditSelected,
          onClick: () => activeHandlersRef.current?.openEditSelected?.(),
        },
        {
          id: 'cancelar-orcamento',
          label: 'Cancelar',
          icon: XCircle,
          disabled: !ready || !hasSel || !activeSummary?.canCancelSelected,
          onClick: () => activeHandlersRef.current?.cancelar?.(),
        },
      ];
    }
    const podeAjustarPedido = ['PRODUCAO', 'ENTREGA', 'RETIRA'].includes(situacao.id) && Boolean(activeSummary?.canEditSelected);
    return [
      {
        id: 'imprimir-pedido',
        label: 'Imprimir Pedido',
        icon: Printer,
        disabled: !ready || !hasSel || !activeSummary?.canPrint,
        onClick: () => activeHandlersRef.current?.imprimir?.(),
      },
      {
        id: 'gerar-nfe',
        label: 'Gerar NF-e',
        icon: FileText,
        disabled: proposalMode,
        onClick: openNotasFiscais,
      },
      {
        id: 'boleto-pix',
        label: 'Boleto / PIX',
        icon: QrCode,
        disabled: proposalMode,
        onClick: openBoletoPix,
      },
      {
        id: 'consultar-estoque',
        label: 'Consultar Estoque',
        icon: Boxes,
        disabled: proposalMode,
        onClick: openEstoque,
      },
      {
        id: 'historico-financeiro',
        label: 'Histórico Financeiro',
        icon: History,
        disabled: !ready || !hasSel,
        onClick: () => activeHandlersRef.current?.openDetailSelected?.(),
      },
      {
        id: 'avancar-etapa',
        label: 'Avançar Etapa',
        icon: ArrowRight,
        destaque: true,
        disabled: !ready || !hasSel || !activeSummary?.canTransitionSelected,
        onClick: () => activeHandlersRef.current?.avancarStatus?.(),
      },
      {
        id: 'ajustar-pedido',
        label: 'Ajustar Pedido*',
        icon: Pencil,
        disabled: !ready || !hasSel || !podeAjustarPedido,
        title: 'Disponível apenas em Produção, Entrega ou Retira',
        onClick: () => activeHandlersRef.current?.openEditSelected?.(),
      },
      {
        id: 'cancelar-pedido',
        label: 'Cancelar Pedido',
        icon: XCircle,
        disabled: !ready || !hasSel || !activeSummary?.canCancelSelected,
        onClick: () => activeHandlersRef.current?.cancelar?.(),
      },
    ];
  }, [selectionForView?.id, selectionForView?.status, activeSummary, situacao.kind, situacao.id, proposalMode]);

  const pesoSelecionado = sumCentralPesoKg(selectionForView?.itens);
  const mainPanel = (
    <div className="w-full h-full min-h-0 flex flex-col gap-2 overflow-hidden">
      {!effectiveEmpresaId && !proposalMode && authorizedEmpresas.length > 0 && (
        <Alert className="border-sky-200 bg-sky-50 py-2" data-block="central360-aviso-empresa">
          <AlertCircle className="h-4 w-4 text-sky-700" />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-xs text-sky-950">
            <span>Você está no escopo do <strong>Grupo</strong>. Selecione a empresa operacional para consultar e criar orçamentos/pedidos:</span>
            <div className="flex flex-wrap gap-1.5">
              {authorizedEmpresas.map((emp) => (
                <Button
                  key={emp.id}
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 bg-white border-sky-300 text-sky-900 hover:bg-sky-100 text-xs"
                  onClick={() => handleSelectEmpresaResponsavel(emp.id)}
                >
                  {emp.nome_fantasia || emp.razao_social || emp.codigo || emp.id}
                </Button>
              ))}
            </div>
          </AlertDescription>
        </Alert>
      )}
      <Suspense fallback={<div className="flex-1 flex items-center justify-center text-sm text-slate-500" role="status" aria-live="polite" aria-busy="true">Carregando superfície…</div>}>
        {situacao.kind === 'orcamento' ? (
          <OrcamentosTab
            groupId={effectiveGroupId}
            empresaId={effectiveEmpresaId}
            actorId={actorId}
            actorEmail={actorEmail}
            sessionToken={sessionIdentity}
            empresaAtual={effectiveEmpresaAtual}
            hasPermission={hasPermission}
            filterInContext={filterInContext}
            proposalMode={proposalMode}
            windowMode={windowMode}
            centralLayout
            centralSituacao={situacao.id}
            centralSearch={universalSearch}
            centralPeriodo={periodoFilter}
            centralResponsavel={responsavelFilter}
            centralShowFilters={showAdvancedFilters}
            onRegisterCentralActions={handleRegisterCentralActions}
            selectionEpoch={selectionEpoch}
            onCentralSelect={onSelectDocument}
            selectedCentralId={selectionForView?.id || null}
          />
        ) : (
          <PedidoCanonicoPanel
            groupId={effectiveGroupId}
            empresaId={effectiveEmpresaId}
            actorId={actorId}
            actorEmail={actorEmail}
            sessionToken={sessionIdentity}
            hasPermission={hasPermission}
            filterInContext={filterInContext}
            empresaAtual={effectiveEmpresaAtual}
            empresas={authorizedEmpresas}
            windowMode={windowMode}
            centralLayout
            centralSituacao={situacao.id}
            centralSearch={universalSearch}
            centralPeriodo={periodoFilter}
            centralResponsavel={responsavelFilter}
            centralShowFilters={showAdvancedFilters}
            onRegisterCentralActions={handleRegisterCentralActions}
            onNavigate={onNavigate}
            onSelectEmpresaResponsavel={typeof selecionarEmpresa === 'function' ? handleSelectEmpresaResponsavel : null}
            selectionEpoch={selectionEpoch}
            onCentralSelect={onSelectDocument}
            onFinanceiroSnapshotChange={onFinanceiroSnapshotChange}
            selectedCentralId={selectionForView?.id || null}
          />
        )}
      </Suspense>
      <GradesSimultaneas
        itens={selectionForView?.itens}
        hasSelection={Boolean(selectionForView?.id)}
        docNumero={selectionForView?.numero || null}
      />
      {selectionForView && (
        <PedidoTimelineFluxo
          document={selectionForView}
          kind={situacao.kind}
          groupId={effectiveGroupId}
          empresaId={effectiveEmpresaId}
          scopeType={scopeType}
          empresaResponsavelNome={selectedEmpresaResponsavelNome}
          hasPermission={hasPermission}
          financeiroSnapshot={selectedFinanceiroSnapshot}
          onNavigate={onNavigate}
          onSelectEmpresaResponsavel={typeof selecionarEmpresa === 'function' ? handleSelectEmpresaResponsavel : null}
          compact
        />
      )}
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
              {money(selectionForView.total)}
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
      {/* Cabeçalho versão 6 com KPIs */}
      <header className="flex flex-wrap items-center justify-between gap-3 mb-2 rounded-lg border border-sky-100 bg-white px-3 py-2 shadow-xs" data-block="central360-cabecalho">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="rounded-lg bg-sky-700 text-white p-2 shrink-0" aria-hidden>
            <ShoppingCart className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-sky-950 truncate">{CENTRAL_VENDAS360_TITLE}</h2>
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
            </div>
            <p
              className="text-[11px] text-slate-500 truncate flex flex-wrap items-center gap-1.5"
              data-block="central360-contexto"
              data-scope-type={scopeType}
              data-group-id={effectiveGroupId || ''}
              data-empresa-id={effectiveEmpresaId || ''}
              role="status"
            >
              <span className="truncate">
                Orçamentos, pedidos, produção, entregas, retiradas, multicanal e automação · <strong className="text-slate-700">{contextoLabel}</strong>
                {scopeType === 'grupo' ? ' · NF-e exige Empresa responsável' : ''}
              </span>
            </p>
          </div>
        </div>

        {/* KPIs compactos + seletor empresa + toggle Cliente360 */}
        <div className="flex flex-wrap items-center gap-3 ml-auto">
          <div className="hidden xl:flex items-center gap-4 border-r border-sky-100 pr-3" data-block="central360-kpis-cabecalho">
            <div className="text-right">
              <div className="text-[10px] text-slate-500">Vendas hoje</div>
              <div className="text-xs font-bold text-emerald-700 tabular-nums">—</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] text-slate-500">Vendas no mês</div>
              <div className="text-xs font-bold text-sky-700 tabular-nums">—</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] text-slate-500">Meta (mês)</div>
              <div className="text-xs font-bold text-amber-600 tabular-nums">—</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] text-slate-500">Orçamentos</div>
              <div className="text-xs font-bold text-sky-900 tabular-nums">
                {situacao.kind === 'orcamento' && activeSummary?.total != null ? activeSummary.total : '—'}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] text-slate-500">Pedidos</div>
              <div className="text-xs font-bold text-indigo-700 tabular-nums">
                {situacao.kind === 'pedido' && activeSummary?.total != null ? activeSummary.total : '—'}
              </div>
            </div>
          </div>

          {authorizedEmpresas.length > 0 && (typeof selecionarEmpresa === 'function' || scopeType === 'grupo') && (
            <select
              aria-label="Filtrar empresa autorizada na Central 360"
              data-action="central360-filtro-empresa"
              value={scopeType === 'grupo' ? '' : (effectiveEmpresaId || '')}
              onChange={(e) => {
                if (!e.target.value) {
                  if (typeof selecionarGrupo === 'function' && effectiveGroupId) selecionarGrupo(effectiveGroupId);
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

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 border-sky-200 text-sky-900 hover:bg-sky-50"
            onClick={() => setClientePanelOpen((v) => !v)}
            data-action="central360-toggle-cliente360"
            aria-label="Painel Cliente 360°"
            aria-expanded={clientePanelOpen}
            aria-controls={clientePanelOpen ? clientePanelId : undefined}
            title={clientePanelOpen ? 'Recolher Cliente360' : 'Expandir Cliente360'}
          >
            {clientePanelOpen ? <PanelRightClose className="w-4 h-4" aria-hidden /> : <PanelRightOpen className="w-4 h-4" aria-hidden />}
            <span className="ml-1.5 hidden sm:inline">Cliente 360°</span>
          </Button>
        </div>
      </header>

      {/* Faixa compacta (4 cards v6) */}
      <div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 mb-2"
        data-block="central360-faixa-compacta"
        role="toolbar"
        aria-label="Atalhos da Central"
      >
        <FaixaTile
          icon={MessageCircle}
          label="Canais de Vendas (Hub)"
          subtitle="GoTo • WhatsApp • Redes • Site • E-mail"
          onClick={openHub}
          action="central360-atendimento"
        />
        <FaixaTile
          icon={Bot}
          label="Bot de Vendas"
          subtitle="IA Autônoma"
          badge="exceções"
          onClick={openChatbot}
          action="central360-bot"
        />
        <FaixaTile
          icon={MapPinned}
          label="Entregas do Dia"
          subtitle="Mapa, rotas e status"
          onClick={openEntregas}
          action="central360-entregas"
          disabled={proposalMode}
        />
        <FaixaTile
          icon={ShieldCheck}
          label="Aprovações Pendentes"
          subtitle="Alçadas, limites e descontos"
          onClick={openAprovacoes}
          action="central360-aprovacoes"
          disabled={proposalMode}
        />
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

      {/* Situações + Período + Atualizar */}
      <div className="flex flex-wrap items-center gap-1.5 mb-2" role="tablist" aria-label="Situações" data-block="central360-situacoes" onKeyDown={navegarSituacoes}>
        {CENTRAL_VENDAS360_SITUACOES.map((s) => {
          const active = situacao.id === s.id;
          const blocked = proposalMode && s.id !== CENTRAL_VENDAS360_DEFAULT_SITUACAO;
          const SituacaoIcon = s.id === 'ORCAMENTOS_ABERTOS' ? FilePlus2
            : s.id === 'PRODUCAO' ? Factory
            : s.id === 'ENTREGA' ? Truck
            : s.id === 'RETIRA' ? PackageCheck
            : s.id === 'ENTREGUES' ? CheckCircle2
            : s.id === 'FINALIZADOS' ? ShieldCheck
            : s.id === 'CANCELADOS' ? XCircle
            : History;
          return (
            <Button
              key={s.id}
              type="button"
              size="sm"
              variant={active ? 'default' : 'outline'}
              className={active ? 'bg-sky-700 hover:bg-sky-800 text-white h-8 px-2.5 text-xs' : 'bg-white border-sky-100 text-slate-700 hover:bg-sky-50 h-8 px-2.5 text-xs'}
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
              <SituacaoIcon className="w-3.5 h-3.5 mr-1.5 shrink-0" aria-hidden />
              <span>{s.label}</span>
              {active && activeSummary?.total != null ? (
                <Badge className="ml-1.5 bg-white/20 text-white border-0 px-1.5 py-0 text-[10px]">
                  {activeSummary.total}
                </Badge>
              ) : null}
            </Button>
          );
        })}

        <div className="ml-auto flex items-center gap-1.5">
          <select
            aria-label="Filtrar por período na Central 360"
            data-action="central360-filtro-periodo"
            value={periodoFilter}
            onChange={(e) => setPeriodoFilter(e.target.value)}
            className="h-8 rounded-md border border-sky-200 bg-white px-2 text-xs text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            {CENTRAL_PERIOD_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>{opt.label}</option>
            ))}
          </select>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 w-8 p-0 border-sky-200 bg-white"
            onClick={() => { void activeHandlersRef.current?.refetch?.(); }}
            disabled={Boolean(activeSummary?.isLoading)}
            title="Atualizar listagem"
            aria-label="Atualizar listagem"
            data-action="central360-atualizar"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-sky-700 ${activeSummary?.isLoading ? 'animate-spin' : ''}`} aria-hidden />
          </Button>
        </div>
      </div>

      {/* Barra única de Pesquisa Universal + Filtros (Figura 1) */}
      <form
        className="flex flex-wrap items-center gap-2 mb-2"
        onSubmit={(e) => { e.preventDefault(); }}
        data-block="central360-pesquisa-universal"
      >
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input
            type="search"
            autoComplete="off"
            spellCheck={false}
            value={universalSearch}
            onChange={(e) => setUniversalSearch(e.target.value.slice(0, 80))}
            placeholder="Pesquisar por cliente, CNPJ/CPF, telefone, nº do orçamento, produto…"
            className="pl-8 h-9 bg-white border-sky-200 text-xs"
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
          className="w-full sm:w-40 h-9 bg-white border-sky-200 text-xs"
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
        <Button
          type="button"
          variant={showAdvancedFilters ? 'default' : 'outline'}
          size="sm"
          className={showAdvancedFilters ? 'h-9 bg-sky-700 hover:bg-sky-800 text-white text-xs' : 'h-9 border-sky-200 bg-white text-slate-700 hover:bg-sky-50 text-xs'}
          onClick={() => setShowAdvancedFilters((prev) => !prev)}
          aria-expanded={showAdvancedFilters}
          data-action="central360-toggle-filtros"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 mr-1.5" aria-hidden />
          Filtros
        </Button>
      </form>

      {/* Centro + Cliente360 + Ações Rápidas */}
      <div className="flex-1 min-h-0" role="tabpanel" id={`${situacoesId}-painel`}
        aria-labelledby={`${situacoesId}-${situacao.id}`}>
        <ResizablePanelGroup direction="horizontal" className="w-full h-full rounded-md border border-sky-100 bg-white">
          <ResizablePanel defaultSize={clientePanelOpen ? 70 : 100} minSize={45}>
            <div className="h-full overflow-hidden p-2.5">{mainPanel}</div>
          </ResizablePanel>
          {clientePanelOpen && (
            <>
              <ResizableHandle withHandle className="bg-sky-50" />
              <ResizablePanel defaultSize={30} minSize={20} maxSize={44}>
                <aside id={clientePanelId} aria-label="Cliente 360°" className="h-full overflow-auto border-l border-sky-100 bg-white flex flex-col" data-block="central360-cliente-panel">
                  <div className="px-3 py-2 border-b border-sky-100 flex items-center justify-between bg-sky-50 shrink-0">
                    <h3 className="text-sm font-semibold text-sky-950">Cliente 360°</h3>
                    <ChevronRight className="w-4 h-4 text-sky-600" aria-hidden />
                  </div>
                  <div className="flex-1 min-h-0 overflow-auto">
                    {!clienteForView ? (
                      <p className="text-xs text-slate-500 p-3">
                        Selecione um orçamento ou pedido na tabela para carregar o Cliente 360° contextual (RBAC do módulo dono).
                      </p>
                    ) : (
                      <Suspense fallback={<p className="p-3 text-xs text-slate-500" role="status" aria-live="polite" aria-busy="true">Carregando Cliente360…</p>}>
                        <CentralCliente360Panel
                          viaCentralVendas
                          clienteId={clienteForView}
                          groupId={effectiveGroupId}
                          empresaId={effectiveEmpresaId}
                          actorId={actorId}
                          actorEmail={actorEmail}
                          token={readErpHttpSession()?.token || ''}
                        />
                      </Suspense>
                    )}
                  </div>
                  <div className="p-2 border-t border-sky-100 grid grid-cols-4 gap-1 shrink-0 bg-slate-50/50" data-block="central360-atalhos-comunicacao">
                    <Button type="button" size="sm" variant="outline" className="h-8 px-1.5 text-[11px] bg-white border-sky-200" onClick={openHub} data-action="central360-com-atendimento">
                      <MessageCircle className="w-3.5 h-3.5 mr-1 text-emerald-600 shrink-0" aria-hidden />
                      <span className="truncate">Atend.</span>
                    </Button>
                    <Button type="button" size="sm" variant="outline" className="h-8 px-1.5 text-[11px] bg-white border-sky-200" onClick={openChatbot} data-action="central360-com-chatbot">
                      <Bot className="w-3.5 h-3.5 mr-1 text-sky-700 shrink-0" aria-hidden />
                      <span className="truncate">Chatbot</span>
                    </Button>
                    <Button type="button" size="sm" variant="outline" className="h-8 px-1.5 text-[11px] bg-white border-sky-200" onClick={openEmailCliente} title="Enviar/preparar e-mail pelo Atendimento" data-action="central360-com-email">
                      <Mail className="w-3.5 h-3.5 mr-1 text-sky-700 shrink-0" aria-hidden />
                      <span className="truncate">E-mail</span>
                    </Button>
                    <Button type="button" size="sm" variant="outline" className="h-8 px-1.5 text-[11px] bg-white border-sky-200" onClick={openGoToCliente} title="Abrir atendimento GoTo/Telefonia no Hub" data-action="central360-com-goto">
                      <PhoneCall className="w-3.5 h-3.5 mr-1 text-indigo-700 shrink-0" aria-hidden />
                      <span className="truncate">GoTo</span>
                    </Button>
                  </div>
                  <div className="shrink-0">
                    <AcoesRapidas360
                      layout="grid"
                      titulo="Ações Rápidas"
                      acoes={acoesRapidasLista}
                      nota={situacao.kind === 'pedido' ? '* Ajustar Pedido disponível apenas em Produção, Entrega ou Retira.' : null}
                    />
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

function FaixaTile({ icon: Icon, label, subtitle = null, badge = null, onClick, action, disabled = false }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      data-action={action}
      className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition shadow-xs
        ${disabled
          ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
          : 'border-sky-200 bg-white hover:bg-sky-50/80 hover:border-sky-300 text-sky-950'}`}
    >
      <div className={`rounded-md p-2 shrink-0 ${disabled ? 'bg-slate-200 text-slate-400' : 'bg-sky-600 text-white'}`}>
        <Icon className="w-4 h-4" aria-hidden />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-xs sm:text-sm truncate">{label}</span>
          {badge ? <Badge className="bg-rose-600 text-white text-[10px] px-1.5 py-0">{badge}</Badge> : null}
        </div>
        {subtitle ? <p className="text-[11px] text-slate-500 truncate">{subtitle}</p> : null}
      </div>
      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden />
    </button>
  );
}
