import assert from 'node:assert/strict';

const CENTRAL = 'src/components/comercial/CentralAprovacoesManager.jsx';
const CAIXA = 'src/components/financeiro/CaixaCentral.jsx';

/** Peel #724 follow-up (calendário, KPIs, invalidação, Caixa 201) → cfe5581ba. */
const CENTRAL_HUNKS = [
  [
    `import { formatPedidoDecisionDate, pedidoDecisionSortMs } from "@/api/localEntityReadApi";
import {
  CENTRAL_APROVACOES_LIST_LIMIT,
  formatCentralAprovacoesKpi,
  invalidateCentralAprovacoesQueries,
  resolveCentralAprovacoesCoverage,
  resolveCentralAprovacoesHistoryRows,
  resolveCentralAprovacoesHistoryState,
  resolveCentralAprovacoesListState,
} from "./centralAprovacoesQueryPolicy";
`,
    'import { pedidoDecisionSortMs } from "@/api/localEntityReadApi";\n',
  ],
  [
    `  const pedidosPendentesQuery = useQuery({
    queryKey: ["pedidos-aprovacoes-contexto", "pendente", empresaContextoId, groupId, contexto],
    queryFn: () => filterPedidoSemPersistirSort({ ...pedidoScopeFilter, status_aprovacao: "pendente" }, "-created_date", CENTRAL_APROVACOES_LIST_LIMIT),
    enabled: consultaHabilitada,
  });
  const pedidosAprovadosQuery = useQuery({
    queryKey: ["pedidos-aprovacoes-contexto", "aprovado", empresaContextoId, groupId, contexto],
    queryFn: () => filterPedidoSemPersistirSort({ ...pedidoScopeFilter, status_aprovacao: "aprovado" }, "-data_aprovacao", CENTRAL_APROVACOES_LIST_LIMIT),
    enabled: consultaHabilitada,
  });
  const pedidosNegadosQuery = useQuery({
    queryKey: ["pedidos-aprovacoes-contexto", "negado", empresaContextoId, groupId, contexto],
    queryFn: () => filterPedidoSemPersistirSort({ ...pedidoScopeFilter, status_aprovacao: "negado" }, "-data_aprovacao", CENTRAL_APROVACOES_LIST_LIMIT),
    enabled: consultaHabilitada,
  });
  const pedidosPendentes = Array.isArray(pedidosPendentesQuery.data) ? pedidosPendentesQuery.data : [];
  const pedidosAprovados = Array.isArray(pedidosAprovadosQuery.data) ? pedidosAprovadosQuery.data : [];
  const pedidosNegados = Array.isArray(pedidosNegadosQuery.data) ? pedidosNegadosQuery.data : [];
  const pendentesState = resolveCentralAprovacoesListState({
    contextoValido: consultaHabilitada,
    isLoading: pedidosPendentesQuery.isLoading,
    isError: pedidosPendentesQuery.isError,
    isSuccess: pedidosPendentesQuery.isSuccess,
    rows: pedidosPendentesQuery.data,
  });
  const aprovadosState = resolveCentralAprovacoesListState({
    contextoValido: consultaHabilitada,
    isLoading: pedidosAprovadosQuery.isLoading,
    isError: pedidosAprovadosQuery.isError,
    isSuccess: pedidosAprovadosQuery.isSuccess,
    rows: pedidosAprovadosQuery.data,
  });
  const negadosState = resolveCentralAprovacoesListState({
    contextoValido: consultaHabilitada,
    isLoading: pedidosNegadosQuery.isLoading,
    isError: pedidosNegadosQuery.isError,
    isSuccess: pedidosNegadosQuery.isSuccess,
    rows: pedidosNegadosQuery.data,
  });
  const pendentesCoverage = resolveCentralAprovacoesCoverage({ rowCount: pedidosPendentes.length });
  const aprovadosCoverage = resolveCentralAprovacoesCoverage({ rowCount: pedidosAprovados.length });
  const negadosCoverage = resolveCentralAprovacoesCoverage({ rowCount: pedidosNegados.length });
  const historicoState = resolveCentralAprovacoesHistoryState({
    aprovadosState,
    negadosState,
    rowCount: pedidosAprovados.length + pedidosNegados.length,
  });
`,
    `  const { data: pedidosPendentes = [] } = useQuery({
    queryKey: ["pedidos-aprovacoes-contexto", "pendente", empresaContextoId, groupId, contexto],
    queryFn: () => filterPedidoSemPersistirSort({ ...pedidoScopeFilter, status_aprovacao: "pendente" }, "-created_date", 500),
    enabled: consultaHabilitada,
  });
  const { data: pedidosAprovados = [] } = useQuery({
    queryKey: ["pedidos-aprovacoes-contexto", "aprovado", empresaContextoId, groupId, contexto],
    queryFn: () => filterPedidoSemPersistirSort({ ...pedidoScopeFilter, status_aprovacao: "aprovado" }, "-data_aprovacao", 500),
    enabled: consultaHabilitada,
  });
  const { data: pedidosNegados = [] } = useQuery({
    queryKey: ["pedidos-aprovacoes-contexto", "negado", empresaContextoId, groupId, contexto],
    queryFn: () => filterPedidoSemPersistirSort({ ...pedidoScopeFilter, status_aprovacao: "negado" }, "-data_aprovacao", 500),
    enabled: consultaHabilitada,
  });
`,
  ],
  [
    `  const historicoLinhas = resolveCentralAprovacoesHistoryRows({
    historyState: historicoState,
    rows: historicoAprovacoesDesconto,
  });
`,
    '',
  ],
  [
    '{historicoLinhas.map(pedido => (',
    '{historicoAprovacoesDesconto.map(pedido => (',
  ],
  [
    `              {historicoState === 'loading' && (
                <div className="text-center py-12 text-slate-500">
                  <ShieldCheck className="w-16 h-16 mx-auto mb-4 opacity-30" />
                  <p>Carregando histórico…</p>
                </div>
              )}
              {historicoState === 'unavailable' && (
`,
    `              {historicoState === 'unavailable' && (
`,
  ],
  [
    '      invalidateCentralAprovacoesQueries(queryClient);\n',
    '      queryClient.invalidateQueries({ queryKey: ["pedidos-aprovacoes-contexto"] });\n',
    2,
  ],
  [
    `                <div className="text-3xl font-bold text-orange-600">
                  {formatCentralAprovacoesKpi({ state: pendentesState, rowCount: pedidosPendentes.length })}
                </div>
                {pendentesCoverage.amostraLimitada && pendentesState === 'ready' && (
                  <p className="text-xs text-orange-700 mt-1">{pendentesCoverage.badge}</p>
                )}
`,
    `                <div className="text-3xl font-bold text-orange-600">
                  {pedidosPendentes.length}
                </div>
`,
  ],
  [
    `                <div className="text-3xl font-bold text-green-600">
                  {formatCentralAprovacoesKpi({ state: aprovadosState, rowCount: pedidosAprovados.length })}
                </div>
                {aprovadosCoverage.amostraLimitada && aprovadosState === 'ready' && (
                  <p className="text-xs text-green-700 mt-1">{aprovadosCoverage.badge}</p>
                )}
`,
    `                <div className="text-3xl font-bold text-green-600">
                  {pedidosAprovados.length}
                </div>
`,
  ],
  [
    `                <div className="text-3xl font-bold text-red-600">
                  {formatCentralAprovacoesKpi({ state: negadosState, rowCount: pedidosNegados.length })}
                </div>
                {negadosCoverage.amostraLimitada && negadosState === 'ready' && (
                  <p className="text-xs text-red-700 mt-1">{negadosCoverage.badge}</p>
                )}
`,
    `                <div className="text-3xl font-bold text-red-600">
                  {pedidosNegados.length}
                </div>
`,
  ],
  [
    `              {pendentesState === 'unavailable' && (
                <div className="text-center py-12 text-slate-500">
                  <Clock className="w-16 h-16 mx-auto mb-4 opacity-30" />
                  <p>Pendentes indisponíveis. A consulta falhou ou o contexto não está válido.</p>
                </div>
              )}
              {pendentesState === 'empty' && (
`,
    `              {pedidosPendentes.length === 0 && (
`,
  ],
  [
    '{formatPedidoDecisionDate(pedido.data_aprovacao)}',
    "{pedido.data_aprovacao ? new Date(pedido.data_aprovacao).toLocaleString('pt-BR') : '-'}",
  ],
  [
    `              {historicoState === 'unavailable' && (
                <div className="text-center py-12 text-slate-500">
                  <ShieldCheck className="w-16 h-16 mx-auto mb-4 opacity-30" />
                  <p>Histórico indisponível. A consulta falhou ou o contexto não está válido.</p>
                </div>
              )}
              {historicoState === 'empty' && (
`,
    `              {historicoAprovacoesDesconto.length === 0 && (
`,
  ],
];

const CAIXA_HUNKS = [
  [
    'import React, { useEffect, useState } from "react";\n',
    'import React, { useState } from "react";\n',
  ],
  [
    '  const [selecaoModalIds, setSelecaoModalIds] = useState([]);\n',
    '',
  ],
  [
    `import { toast } from "sonner";
import {
  CAIXA_CENTRAL_LIST_LIMIT,
  executeCaixaCentralLiquidacaoPlan,
  formatCaixaCentralTipoContador,
  planCaixaCentralLiquidacao,
  resolveCaixaCentralCoverage,
  resolveCaixaCentralListState,
} from "@/components/financeiro/caixaCentralQueryPolicy";
`,
    'import { toast } from "sonner";\n',
  ],
  [
    `  const caixaPodeLiquidar = podeLiquidar && caixaListaState === 'ready';

  useEffect(() => {
    setOrdensSelecionadas((prev) => {
      const visiveis = new Set(
        caixaListaState === 'ready'
          ? ordensLiquidacao.filter((ordem) => ordem.status === 'Pendente').map((ordem) => ordem.id)
          : [],
      );
      const next = prev.filter((id) => visiveis.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [ordensLiquidacao, caixaListaState]);

  useEffect(() => {
    if (!modalLiquidacao) return;
    const atual = new Set(ordensSelecionadas);
    const congelada = selecaoModalIds.length === ordensSelecionadas.length
      && selecaoModalIds.every((id) => atual.has(id));
    if (congelada) return;
    setModalLiquidacao(false);
    setSelecaoModalIds([]);
    toast.error("Seleção divergente: ordem fora da lista visível.");
  }, [modalLiquidacao, ordensSelecionadas, selecaoModalIds]);

  // Mutation para liquidar ordens
  const liquidarOrdens = useMutation({
    mutationFn: async ({ ordensIds, dados, expectedIds }) => {
      const plan = planCaixaCentralLiquidacao({
        listState: caixaListaState,
        contextoValido,
        podeLiquidar,
        selectedIds: ordensIds,
        expectedIds,
        visibleOrders: ordensLiquidacao,
        dados,
      });
      return executeCaixaCentralLiquidacaoPlan({
        plan,
        updateInContext,
        filterInContext,
        createAudit: (row) => base44.entities.AuditLog.create(row),
        user,
        dados,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['caixa-ordens']);
      setOrdensSelecionadas([]);
      setSelecaoModalIds([]);
      setModalLiquidacao(false);
      setDadosLiquidacao({
        forma_pagamento: "",
        valor_recebido: 0,
        acrescimo: 0,
        desconto: 0,
        observacoes: ""
      });
      toast.success("Liquidação realizada com sucesso!");
    },
    onError: (err) => {
      queryClient.invalidateQueries(['caixa-ordens']);
      toast.error(err?.message || "Não foi possível liquidar.");
    },
  });
`,
    `  // Mutation para liquidar ordens
  const liquidarOrdens = useMutation({
    mutationFn: async ({ ordensIds, dados }) => {
      const resultados = [];
      if (!contextoValido || !podeLiquidar) throw new Error("Sem contexto ou permissÃ£o para liquidar.");
${' '.repeat(6)}
      for (const ordemId of ordensIds) {
        const ordem = ordensLiquidacao.find(o => o.id === ordemId);
${' '.repeat(8)}
        // Calcular valor líquido
        const valorLiquido = dados.valor_recebido + dados.acrescimo - dados.desconto;
${' '.repeat(8)}
        // Atualizar ordem
        await updateInContext('CaixaOrdemLiquidacao', ordemId, {
          status: "Liquidado",
          usuario_liquidacao_id: user.id,
          data_liquidacao: new Date().toISOString()
        });

        // Baixar títulos vinculados
        for (const titulo of ordem.titulos_vinculados) {
          if (titulo.tipo_titulo === "ContaReceber") {
            await updateInContext('ContaReceber', titulo.titulo_id, {
              status: "Pago",
              data_pagamento: new Date().toISOString(),
              valor_pago: valorLiquido,
              forma_pagamento: dados.forma_pagamento,
              usuario_baixa_id: user.id
            });
          } else if (titulo.tipo_titulo === "ContaPagar") {
            await updateInContext('ContaPagar', titulo.titulo_id, {
              status: "Pago",
              data_pagamento: new Date().toISOString(),
              valor_pago: valorLiquido,
              forma_pagamento: dados.forma_pagamento,
              usuario_baixa_id: user.id
            });
          }
        }

        // Registrar auditoria
        await base44.entities.AuditLog.create({
          group_id: ordem.group_id,
          empresa_id: ordem.empresa_id,
          usuario_id: user.id,
          usuario_nome: user.full_name,
          acao: \`Liquidação no Caixa - \${ordem.tipo_operacao}\`,
          modulo: "Caixa",
          entidade: "CaixaOrdemLiquidacao",
          entidade_id: ordemId,
          detalhes: {
            tipo_operacao: ordem.tipo_operacao,
            valor_total: ordem.valor_total,
            valor_liquido: valorLiquido,
            forma_pagamento: dados.forma_pagamento,
            titulos: ordem.titulos_vinculados.length
          }
        });

        resultados.push({ ordemId, success: true });
      }

      return resultados;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['caixa-ordens']);
      setOrdensSelecionadas([]);
      setModalLiquidacao(false);
      setDadosLiquidacao({
        forma_pagamento: "",
        valor_recebido: 0,
        acrescimo: 0,
        desconto: 0,
        observacoes: ""
      });
      toast.success("Liquidação realizada com sucesso!");
    }
  });
`,
  ],
  [
    `  const iniciarLiquidacao = () => {
    if (!caixaPodeLiquidar) {
      toast.error("Consulta de ordens indisponível. Liquidação bloqueada.");
      return;
    }
    if (ordensSelecionadas.length === 0) {
`,
    `  const iniciarLiquidacao = () => {
    if (ordensSelecionadas.length === 0) {
`,
  ],
  [
    `    setSelecaoModalIds([...ordensSelecionadas]);
    setModalLiquidacao(true);
`,
    `    setModalLiquidacao(true);
`,
  ],
  [
    `    const atual = new Set(ordensSelecionadas);
    const congelada = selecaoModalIds.length > 0
      && selecaoModalIds.length === ordensSelecionadas.length
      && selecaoModalIds.every((id) => atual.has(id));
    if (!congelada) {
      toast.error("Seleção divergente: ordem fora da lista visível.");
      return;
    }

    liquidarOrdens.mutate({
      ordensIds: selecaoModalIds,
      expectedIds: selecaoModalIds,
      dados: dadosLiquidacao
    });
`,
    `${' '.repeat(4)}
    liquidarOrdens.mutate({
      ordensIds: ordensSelecionadas,
      dados: dadosLiquidacao
    });
`,
  ],
  [
    `                  onClick={() => {
                    setModalLiquidacao(false);
                    setSelecaoModalIds([]);
                  }}
`,
    `                  onClick={() => setModalLiquidacao(false)}
`,
  ],
  [
    `  const confirmarLiquidacao = () => {
    if (!caixaPodeLiquidar) {
      toast.error("Consulta de ordens indisponível. Liquidação bloqueada.");
      return;
    }
    if (!dadosLiquidacao.forma_pagamento) {
`,
    `  const confirmarLiquidacao = () => {
    if (!dadosLiquidacao.forma_pagamento) {
`,
  ],
  [
    'disabled={!contextoValido || !caixaPodeLiquidar || liquidarOrdens.isPending}',
    'disabled={!contextoValido || !podeLiquidar || liquidarOrdens.isPending}',
    6,
  ],
  [
    'disabled={!contextoValido || !caixaPodeLiquidar}',
    'disabled={!contextoValido || !podeLiquidar}',
  ],
  [
    `{caixaListaState === 'ready' && ordensLiquidacao.map(ordem => (`,
    `{ordensLiquidacao.map(ordem => (`,
  ],
  [
    'onClick={() => ordem.status === "Pendente" && caixaPodeLiquidar && toggleOrdemSelecionada(ordem.id)}',
    'onClick={() => ordem.status === "Pendente" && podeLiquidar && toggleOrdemSelecionada(ordem.id)}',
  ],
  [
    `  // Buscar ordens: status + tipo + origem no servidor antes do limite 200.
  const { data: ordensLiquidacao = [], isLoading, isError, isSuccess } = useQuery({
    queryKey: ['caixa-ordens', filtros, contextKey],
    queryFn: async () => {
      const serverFilter = {};
      if (filtros.status !== 'todos') serverFilter.status = filtros.status;
      if (filtros.tipo !== 'todos') serverFilter.tipo_operacao = filtros.tipo;
      if (filtros.origem !== 'todos') serverFilter.origem = filtros.origem;
      const ordens = await filterInContext('CaixaOrdemLiquidacao', serverFilter, '-created_date', CAIXA_CENTRAL_LIST_LIMIT);
      return ordens.filter(o => {
        if (filtros.tipo !== "todos" && o.tipo_operacao !== filtros.tipo) return false;
        if (filtros.origem !== "todos" && o.origem !== filtros.origem) return false;
        return true;
      });
    },
    enabled: contextoValido
  });
  const caixaListaIndisponivel = !contextoValido || isError || (!isLoading && !isSuccess);
  const caixaListaState = resolveCaixaCentralListState({
    contextoValido,
    isLoading,
    isError,
    isSuccess,
    rows: ordensLiquidacao,
  });
  const caixaCoverage = resolveCaixaCentralCoverage({ rowCount: ordensLiquidacao.length });
  const recebimentosPendentes = ordensLiquidacao.filter(o => o.tipo_operacao === "Recebimento" && o.status === "Pendente").length;
  const pagamentosPendentes = ordensLiquidacao.filter(o => o.tipo_operacao === "Pagamento" && o.status === "Pendente").length;
`,
    `  // Buscar ordens: status no servidor antes do limite 200 (pendente após liquidadas não some).
  const { data: ordensLiquidacao = [], isLoading } = useQuery({
    queryKey: ['caixa-ordens', filtros, contextKey],
    queryFn: async () => {
      const serverFilter = filtros.status !== 'todos' ? { status: filtros.status } : {};
      const ordens = await filterInContext('CaixaOrdemLiquidacao', serverFilter, '-created_date', 200);
      return ordens.filter(o => {
        if (filtros.tipo !== "todos" && o.tipo_operacao !== filtros.tipo) return false;
        if (filtros.origem !== "todos" && o.origem !== filtros.origem) return false;
        return true;
      });
    },
    enabled: contextoValido
  });
`,
  ],
  [
    `      {caixaListaIndisponivel && !isLoading && (
        <Card className="p-8">
          <div className="text-center text-slate-500">
            <Wallet className="w-12 h-12 mx-auto mb-3 text-slate-400" />
            <p className="text-lg font-medium">Ordens indisponíveis</p>
            <p className="text-sm">A consulta falhou ou o contexto não está válido. Tente de novo.</p>
          </div>
        </Card>
      )}

      {isSuccess && ordensLiquidacao.length === 0 && !isLoading && (
`,
    `      {ordensLiquidacao.length === 0 && !isLoading && (
`,
  ],
  [
    `        <div className="flex flex-col items-end gap-1">
          <div className="flex gap-2">
            <Badge className="bg-green-100 text-green-800">
              <ArrowDownCircle className="w-3 h-3 mr-1" />
              {formatCaixaCentralTipoContador({
                state: caixaListaState,
                tipoCount: recebimentosPendentes,
                rowCount: ordensLiquidacao.length,
              })} recebimentos
            </Badge>
            <Badge className="bg-red-100 text-red-800">
              <ArrowUpCircle className="w-3 h-3 mr-1" />
              {formatCaixaCentralTipoContador({
                state: caixaListaState,
                tipoCount: pagamentosPendentes,
                rowCount: ordensLiquidacao.length,
              })} pagamentos
            </Badge>
          </div>
          {caixaCoverage.amostraLimitada && caixaListaState === 'ready' && (
            <p className="text-xs text-slate-600">{caixaCoverage.badge}</p>
          )}
        </div>`,
    `        <div className="flex gap-2">
          <Badge className="bg-green-100 text-green-800">
            <ArrowDownCircle className="w-3 h-3 mr-1" />
            {ordensLiquidacao.filter(o => o.tipo_operacao === "Recebimento" && o.status === "Pendente").length} recebimentos
          </Badge>
          <Badge className="bg-red-100 text-red-800">
            <ArrowUpCircle className="w-3 h-3 mr-1" />
            {ordensLiquidacao.filter(o => o.tipo_operacao === "Pagamento" && o.status === "Pendente").length} pagamentos
          </Badge>
        </div>`,
  ],
];

function applyHunks(file, source, hunks) {
  for (const [current, previous, count = 1] of hunks) {
    const found = source.split(current).length - 1;
    assert.equal(found, count, `${file}: exact follow-up hunk`);
    source = count === 1 ? source.replace(current, previous) : source.split(current).join(previous);
  }
  return source;
}

export function centralAprovacoesFollowupRemainder(file, text) {
  if (file !== CENTRAL && !file.endsWith('/CentralAprovacoesManager.jsx')
    && file !== CAIXA && !file.endsWith('/CaixaCentral.jsx')) {
    return text;
  }
  let source = text.replace(/\r\n/g, '\n');
  const isCentral = file === CENTRAL || file.endsWith('/CentralAprovacoesManager.jsx');
  // Cadeias de remainder aplicam o peel mais de uma vez.
  if (isCentral) {
    if (!source.includes('centralAprovacoesQueryPolicy')) return text;
    source = applyHunks(CENTRAL, source, CENTRAL_HUNKS);
  } else {
    if (!source.includes('status + tipo + origem no servidor')) return text;
    source = applyHunks(CAIXA, source, CAIXA_HUNKS);
  }
  return text.includes('\r\n') ? source.replace(/\n/g, '\r\n') : source;
}
