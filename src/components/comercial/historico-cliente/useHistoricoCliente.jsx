import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';

function toPositiveNumber(val) {
  const num = Number(val);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

function registroPertenceAoEscopo(reg, { empresaId, groupId }) {
  if (!reg || typeof reg !== 'object') return false;
  const regEmp = reg.empresa_id ?? reg.empresaId;
  const regGrp = reg.group_id ?? reg.groupId ?? reg.grupo_id ?? reg.grupoId;
  if (regEmp !== undefined && regEmp !== null && String(regEmp) !== String(empresaId)) {
    return false;
  }
  if (regGrp !== undefined && regGrp !== null && String(regGrp) !== String(groupId)) {
    return false;
  }
  return true;
}

export function calcularMetricasHistorico({
  pedidos = [],
  contas = [],
  empresaId,
  groupId,
}) {
  const pedidosEscopo = (Array.isArray(pedidos) ? pedidos : []).filter((p) =>
    registroPertenceAoEscopo(p, { empresaId, groupId })
  );
  const contasEscopo = (Array.isArray(contas) ? contas : []).filter((c) =>
    registroPertenceAoEscopo(c, { empresaId, groupId })
  );

  const mapaProdutos = {};
  pedidosEscopo.forEach((pedido) => {
    (pedido.itens_revenda || []).forEach((item) => {
      const key = item.produto_id || item.descricao;
      if (!key) return;
      if (!mapaProdutos[key]) {
        mapaProdutos[key] = {
          produto_id: item.produto_id,
          descricao: item.descricao,
          quantidade_total: 0,
          valor_total: 0,
          frequencia: 0,
          ultima_compra: pedido.data_pedido || '',
          preco_medio: 0,
        };
      }
      mapaProdutos[key].quantidade_total += toPositiveNumber(item.quantidade);
      mapaProdutos[key].valor_total += toPositiveNumber(item.valor_item);
      mapaProdutos[key].frequencia += 1;
      if (pedido.data_pedido && pedido.data_pedido > mapaProdutos[key].ultima_compra) {
        mapaProdutos[key].ultima_compra = pedido.data_pedido;
      }
    });

    (pedido.itens_armado_padrao || []).forEach((item) => {
      const key = item.peca_id || item.descricao_peca;
      if (!key) return;
      if (!mapaProdutos[key]) {
        mapaProdutos[key] = {
          produto_id: item.peca_id,
          descricao: item.descricao_peca,
          quantidade_total: 0,
          valor_total: 0,
          frequencia: 0,
          ultima_compra: pedido.data_pedido || '',
          tipo: 'Armado',
          preco_medio: 0,
        };
      }
      mapaProdutos[key].quantidade_total += toPositiveNumber(item.quantidade);
      mapaProdutos[key].valor_total += toPositiveNumber(item.preco_venda_total);
      mapaProdutos[key].frequencia += 1;
    });
  });

  const produtosFrequentes = Object.values(mapaProdutos)
    .sort((a, b) => b.quantidade_total - a.quantidade_total)
    .slice(0, 20)
    .map((p) => ({
      ...p,
      valor_total: Math.round(p.valor_total * 100) / 100,
      preco_medio:
        p.quantidade_total > 0
          ? Math.round((p.valor_total / p.quantidade_total) * 100) / 100
          : 0,
    }));

  const totalPedidos = pedidosEscopo.length;
  const valorTotalCents = pedidosEscopo.reduce(
    (sum, p) => sum + Math.round(toPositiveNumber(p.valor_total) * 100),
    0
  );
  const valorTotalHistorico = valorTotalCents / 100;
  const ticketMedio =
    totalPedidos > 0 ? Math.round(valorTotalCents / totalPedidos) / 100 : 0;
  const pedidosEntregues = pedidosEscopo.filter((p) => p.status === 'Entregue').length;
  const taxaEntrega =
    totalPedidos > 0 ? Math.round((pedidosEntregues / totalPedidos) * 10000) / 100 : 0;
  const contasPagas = contasEscopo.filter((c) => c.status === 'Recebido').length;
  const contasAtrasadas = contasEscopo.filter((c) => c.status === 'Atrasado').length;

  return {
    pedidosEscopo,
    contasEscopo,
    produtosFrequentes,
    totalPedidos,
    valorTotalHistorico,
    ticketMedio,
    taxaEntrega,
    contasPagas,
    contasAtrasadas,
  };
}

export function useHistoricoCliente(formData = {}, options = {}) {
  const { empresaAtual, grupoAtual } = useContextoVisual();
  const { hasPermission, isLoading: loadingPerm } = usePermissions();

  const contexto = options.contextoOverride || { empresaAtual, grupoAtual };
  const empresaId = contexto?.empresaAtual?.id || null;
  const groupId = contexto?.grupoAtual?.id || null;
  const contextoValido = Boolean(empresaId && groupId);

  const permitido =
    typeof options.hasPermissionOverride === 'boolean'
      ? options.hasPermissionOverride
      : !loadingPerm &&
        (hasPermission('Comercial', 'cliente', 'visualizar') ||
          hasPermission('Comercial', 'pedido', 'visualizar'));

  const clienteId = formData?.cliente_id || null;
  const enabled = Boolean(permitido && contextoValido && clienteId);

  const { data: pedidosRaw = [], isLoading: loadingPedidos } = useQuery({
    queryKey: ['historico-comercial-pedidos', clienteId, groupId, empresaId],
    queryFn: () =>
      base44.entities.Pedido.filter(
        { cliente_id: clienteId, group_id: groupId, empresa_id: empresaId },
        '-data_pedido',
        50
      ),
    enabled,
  });
  const { data: contasRaw = [], isLoading: loadingContas } = useQuery({
    queryKey: ['historico-comercial-contas', clienteId, groupId, empresaId],
    queryFn: () =>
      base44.entities.ContaReceber.filter(
        { cliente_id: clienteId, group_id: groupId, empresa_id: empresaId },
        '-data_vencimento',
        20
      ),
    enabled,
  });
  const { data: entregasRaw = [] } = useQuery({
    queryKey: ['historico-comercial-entregas', clienteId, groupId, empresaId],
    queryFn: () =>
      base44.entities.Entrega.filter(
        { cliente_id: clienteId, group_id: groupId, empresa_id: empresaId },
        '-created_date',
        20
      ),
    enabled,
  });
  const { data: notasRaw = [] } = useQuery({
    queryKey: ['historico-comercial-notas', clienteId, groupId, empresaId],
    queryFn: () =>
      base44.entities.NotaFiscal.filter(
        { cliente_fornecedor_id: clienteId, group_id: groupId, empresa_id: empresaId },
        '-data_emissao',
        20
      ),
    enabled,
  });

  const metricas = useMemo(() => {
    if (!enabled) {
      return {
        pedidosEscopo: [],
        contasEscopo: [],
        produtosFrequentes: [],
        totalPedidos: 0,
        valorTotalHistorico: 0,
        ticketMedio: 0,
        taxaEntrega: 0,
        contasPagas: 0,
        contasAtrasadas: 0,
      };
    }
    return calcularMetricasHistorico({
      pedidos: pedidosRaw,
      contas: contasRaw,
      empresaId,
      groupId,
    });
  }, [enabled, pedidosRaw, contasRaw, empresaId, groupId]);

  const entregas = useMemo(
    () =>
      enabled
        ? (Array.isArray(entregasRaw) ? entregasRaw : []).filter((e) =>
            registroPertenceAoEscopo(e, { empresaId, groupId })
          )
        : [],
    [enabled, entregasRaw, empresaId, groupId]
  );

  const notasFiscais = useMemo(
    () =>
      enabled
        ? (Array.isArray(notasRaw) ? notasRaw : []).filter((n) =>
            registroPertenceAoEscopo(n, { empresaId, groupId })
          )
        : [],
    [enabled, notasRaw, empresaId, groupId]
  );

  return {
    pedidosAnteriores: metricas.pedidosEscopo,
    contasReceber: metricas.contasEscopo,
    entregas,
    notasFiscais,
    produtosFrequentes: metricas.produtosFrequentes,
    analisando: loadingPerm || loadingPedidos || loadingContas,
    totalPedidos: metricas.totalPedidos,
    valorTotalHistorico: metricas.valorTotalHistorico,
    ticketMedio: metricas.ticketMedio,
    taxaEntrega: metricas.taxaEntrega,
    contasPagas: metricas.contasPagas,
    contasAtrasadas: metricas.contasAtrasadas,
    permitido,
    contextoValido,
  };
}
