import { useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';
import { useUser } from '@/components/lib/UserContext';
import { useToast } from '@/components/ui/use-toast';
import AutomacaoFluxoPedido from '@/components/comercial/AutomacaoFluxoPedido';

function registroPertenceAoEscopo(reg, { empresaId, groupId }) {
  if (!reg || typeof reg !== 'object') return false;
  const regEmp = reg.empresa_id ?? reg.empresaId;
  const regGrp = reg.group_id ?? reg.groupId ?? reg.grupo_id ?? reg.grupoId;
  if (empresaId && regEmp !== undefined && regEmp !== null && String(regEmp) !== String(empresaId)) {
    return false;
  }
  if (groupId && regGrp !== undefined && regGrp !== null && String(regGrp) !== String(groupId)) {
    return false;
  }
  return true;
}

export default function useCentralAprovacoes(empresaIdParam, options = {}) {
  const [activeTab, setActiveTab] = useState('descontos');

  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user, isLoading: loadingUser } = useUser();
  const { filterInContext, updateInContext, empresaAtual, grupoAtual } = useContextoVisual();
  const { canApprove, hasPermission, isLoading: loadingPerm } = usePermissions();

  const empresaId = empresaIdParam || options.empresaIdOverride || empresaAtual?.id || null;
  const groupId = options.groupIdOverride || grupoAtual?.id || null;
  const contextoValido = Boolean(groupId && empresaId);

  const permitido = useMemo(() => {
    if (typeof options.permitidoOverride === 'boolean') return options.permitidoOverride;
    if (loadingUser || loadingPerm || !user) return false;
    const roleOk = user.role === 'admin' || user.role === 'gerente';
    const permOk =
      canApprove('Comercial') || hasPermission('Comercial', 'pedido', 'aprovar');
    return Boolean(roleOk && permOk);
  }, [options.permitidoOverride, loadingUser, loadingPerm, user, canApprove, hasPermission]);

  const { data: pedidosRaw = [] } = useQuery({
    queryKey: ['pedidos-aprovacoes', groupId, empresaId],
    queryFn: () =>
      filterInContext(
        'Pedido',
        { group_id: groupId, empresa_id: empresaId },
        '-created_date'
      ),
    enabled: Boolean(permitido && contextoValido),
  });

  const { data: solicitacoesRaw = [], isLoading: carregandoSolicitacoes } = useQuery({
    queryKey: ['solicitacoes-aprovacao-comercial', groupId, empresaId],
    queryFn: () =>
      filterInContext(
        'SolicitacaoAprovacao',
        {
          tipo_solicitacao: { $in: ['liberar_credito', 'liberacao_vencido'] },
          group_id: groupId,
          empresa_id: empresaId,
        },
        '-data_solicitacao',
        200
      ),
    enabled: Boolean(permitido && contextoValido),
  });

  const pedidos = useMemo(
    () =>
      permitido && contextoValido
        ? (Array.isArray(pedidosRaw) ? pedidosRaw : []).filter((p) =>
            registroPertenceAoEscopo(p, { empresaId, groupId })
          )
        : [],
    [permitido, contextoValido, pedidosRaw, empresaId, groupId]
  );

  const solicitacoes = useMemo(
    () =>
      permitido && contextoValido
        ? (Array.isArray(solicitacoesRaw) ? solicitacoesRaw : []).filter((s) =>
            registroPertenceAoEscopo(s, { empresaId, groupId })
          )
        : [],
    [permitido, contextoValido, solicitacoesRaw, empresaId, groupId]
  );

  const decidirSolicitacao = useMutation({
    mutationFn: async ({ solicitacao, aprovado, comentarios, contraproposta }) => {
      if (!permitido) throw new Error('Sem permissão para decidir aprovações comerciais.');
      if (!solicitacao?.group_id || !solicitacao?.empresa_id) {
        throw new Error('Solicitação sem contexto de grupo/empresa.');
      }
      if (!registroPertenceAoEscopo(solicitacao, { empresaId, groupId })) {
        throw new Error('Solicitação fora do escopo Grupo/Empresa ativo.');
      }
      if (solicitacao.status !== 'pendente') {
        throw new Error('Esta solicitação já foi decidida.');
      }
      if (solicitacao.solicitante_id && solicitacao.solicitante_id === user?.id) {
        throw new Error('Segregação de funções: outra pessoa deve decidir esta solicitação.');
      }
      const { data } = await base44.functions.invoke('solicitacoesAprovacao', {
        action: aprovado ? 'approve' : 'reject',
        solicitacao_id: solicitacao.id,
        group_id: solicitacao.group_id,
        empresa_id: solicitacao.empresa_id,
        comentarios_aprovacao: comentarios || '',
        ...(contraproposta ? { contraproposta } : {}),
      });
      if (data?.error) throw new Error(data.error);
      if (data?.contraproposta_aplicada?.aplicado) {
        queryClient.invalidateQueries({ queryKey: ['clientes'] });
        queryClient.invalidateQueries({ queryKey: ['cliente'] });
      }
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['solicitacoes-aprovacao-comercial'] });
      queryClient.invalidateQueries({ queryKey: ['pedidos-aprovacoes'] });
      toast({ title: 'Decisão registrada na fila de aprovações.' });
    },
    onError: (error) =>
      toast({ title: 'Erro ao decidir', description: error.message, variant: 'destructive' }),
  });

  const aprovarPedidoMutation = useMutation({
    mutationFn: async ({ pedidoId, dados = {}, executarFechamento = false }) => {
      if (!permitido) throw new Error('Sem permissão para aprovar descontos.');
      const pedidosCompletos = await base44.entities.Pedido.filter({ id: pedidoId });
      const pedido = pedidosCompletos[0];
      if (!pedido?.group_id || !registroPertenceAoEscopo(pedido, { empresaId, groupId })) {
        throw new Error('Pedido sem contexto de grupo/empresa válido — aprovação bloqueada.');
      }
      if (pedido.status_aprovacao !== 'pendente') {
        throw new Error('Este pedido não está mais pendente de aprovação.');
      }
      if (
        (pedido.created_by && pedido.created_by === user?.id) ||
        (pedido.vendedor_id && pedido.vendedor_id === user?.id)
      ) {
        throw new Error('Segregação de funções: o criador/vendedor não pode aprovar o próprio desconto.');
      }

      const itensRevenda = [];
      const itensArmado = [];
      const itensCorte = [];
      if (Array.isArray(dados.itensAtualizados)) {
        dados.itensAtualizados.forEach((item) => {
          if (item.tipo === 'Revenda') itensRevenda.push(item);
          else if (item.tipo === 'Armado Padrão') itensArmado.push(item);
          else if (item.tipo === 'Corte e Dobra') itensCorte.push(item);
        });
      }

      await updateInContext('Pedido', pedidoId, {
        status_aprovacao: 'aprovado',
        status: 'Aprovado',
        usuario_aprovador_id: user?.id,
        data_aprovacao: new Date().toISOString(),
        desconto_aprovado_percentual: dados.descontoGeralPercentual || 0,
        desconto_geral_pedido_percentual: dados.descontoGeralPercentual || 0,
        desconto_geral_pedido_valor: dados.descontoGeralValor || 0,
        valor_total: dados.valorFinal || 0,
        margem_aplicada_vendedor: dados.margemMedia || 0,
        comentarios_aprovacao: dados.comentarios || '',
        ...(itensRevenda.length > 0 && { itens_revenda: itensRevenda }),
        ...(itensArmado.length > 0 && { itens_armado_padrao: itensArmado }),
        ...(itensCorte.length > 0 && { itens_corte_dobra: itensCorte }),
      });

      if (executarFechamento) {
        const pedidoAtualizado = await base44.entities.Pedido.filter({ id: pedidoId });
        return { pedido: pedidoAtualizado[0], executarFechamento: true };
      }
      return { pedido: null, executarFechamento: false };
    },
    onSuccess: (resultado) => {
      queryClient.invalidateQueries({ queryKey: ['pedidos'] });
      queryClient.invalidateQueries({ queryKey: ['pedidos-aprovacoes'] });
      queryClient.invalidateQueries({ queryKey: ['produtos'] });
      queryClient.invalidateQueries({ queryKey: ['contas-receber'] });
      toast({ title: '✅ Desconto aprovado!' });

      if (resultado.executarFechamento && resultado.pedido) {
        setTimeout(() => {
          if (window.__currentOpenWindow) {
            window.__currentOpenWindow(
              AutomacaoFluxoPedido,
              {
                pedido: resultado.pedido,
                windowMode: true,
                autoExecute: true,
                onComplete: () => toast({ title: '✅ Pedido fechado automaticamente!' }),
              },
              {
                title: `🚀 Automação - ${resultado.pedido.numero_pedido}`,
                width: 1200,
                height: 700,
              }
            );
          }
        }, 200);
      }
    },
    onError: (error) =>
      toast({ title: '❌ Erro ao aprovar', description: error.message, variant: 'destructive' }),
  });

  const negarPedidoMutation = useMutation({
    mutationFn: async ({ pedidoId, comentarios }) => {
      if (!permitido) throw new Error('Sem permissão para negar descontos.');
      if (!String(comentarios || '').trim()) {
        throw new Error('Justificativa obrigatória para negar o desconto.');
      }
      const pedidosCompletos = await base44.entities.Pedido.filter({ id: pedidoId });
      const pedido = pedidosCompletos[0];
      if (!pedido?.group_id || !registroPertenceAoEscopo(pedido, { empresaId, groupId })) {
        throw new Error('Pedido fora do escopo Grupo/Empresa ativo.');
      }
      await updateInContext('Pedido', pedidoId, {
        status_aprovacao: 'negado',
        usuario_aprovador_id: user?.id,
        data_aprovacao: new Date().toISOString(),
        comentarios_aprovacao: String(comentarios).trim(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pedidos'] });
      queryClient.invalidateQueries({ queryKey: ['pedidos-aprovacoes'] });
      toast({ title: '❌ Desconto negado' });
    },
    onError: (error) =>
      toast({ title: '❌ Erro ao negar', description: error.message, variant: 'destructive' }),
  });

  const pedidosPendentes = useMemo(
    () => pedidos.filter((p) => p.status_aprovacao === 'pendente'),
    [pedidos]
  );
  const pedidosAprovados = useMemo(
    () => pedidos.filter((p) => p.status_aprovacao === 'aprovado'),
    [pedidos]
  );
  const pedidosNegados = useMemo(
    () => pedidos.filter((p) => p.status_aprovacao === 'negado'),
    [pedidos]
  );

  return {
    activeTab,
    setActiveTab,
    permitido,
    contextoValido,
    pedidosPendentes,
    pedidosAprovados,
    pedidosNegados,
    solicitacoes,
    decidirSolicitacao,
    carregandoSolicitacoes,
    aprovarPedidoMutation,
    negarPedidoMutation,
  };
}
