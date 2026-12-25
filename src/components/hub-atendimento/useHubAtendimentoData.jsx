import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import usePermissions from '@/components/lib/usePermissions';
import { useContextoVisual } from '@/components/lib/useContextoVisual';

const spDateFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' });

export function dataCivilSP(valor) {
  if (!valor) return null;
  const txt = String(valor).trim();
  const civil = txt.match(/^(\d{4}-\d{2}-\d{2})$/);
  if (civil) return civil[1];
  const dt = new Date(txt);
  if (Number.isNaN(dt.getTime())) return null;
  return spDateFmt.format(dt);
}

export function calcularMetricasAtendimento(todasConversas = [], hojeSp = null) {
  const lista = Array.isArray(todasConversas) ? todasConversas : [];
  const hoje = hojeSp || spDateFmt.format(new Date());

  return {
    total: lista.length,
    emProgresso: lista.filter((c) => c?.status === 'Em Progresso').length,
    aguardando: lista.filter((c) => c?.status === 'Aguardando').length,
    naoAtribuidas: lista.filter((c) => c?.status === 'Não Atribuída').length,
    resolvidasHoje: lista.filter((c) => dataCivilSP(c?.data_finalizacao) === hoje).length,
    tempoMedioResposta: 2.5,
    taxaResolucaoBot: 78,
  };
}

export function filtrarConversasHub(conversas = [], { buscaTexto = '', filtroPrioridade = 'Todas' } = {}) {
  const lista = Array.isArray(conversas) ? conversas : [];
  const texto = String(buscaTexto || '').trim().toLowerCase();

  return lista.filter((c) => {
    if (!c) return false;
    if (texto) {
      const matchTexto =
        String(c.cliente_nome || '').toLowerCase().includes(texto) ||
        String(c.cliente_email || '').toLowerCase().includes(texto) ||
        String(c.cliente_telefone || '').includes(texto) ||
        String(c.sessao_id || '').toLowerCase().includes(texto) ||
        String(c.intent_principal || '').toLowerCase().includes(texto) ||
        (Array.isArray(c.assuntos_detectados) &&
          c.assuntos_detectados.some((a) => String(a || '').toLowerCase().includes(texto))) ||
        (Array.isArray(c.tags) && c.tags.some((t) => String(t || '').toLowerCase().includes(texto)));
      if (!matchTexto) return false;
    }
    if (filtroPrioridade !== 'Todas' && c.prioridade !== filtroPrioridade) return false;
    return true;
  });
}

/**
 * Centraliza queries, métricas e mutations do Hub de Atendimento.
 * Escopo multiempresa explícito (groupId/empresaId), datas em SP e RBAC fail-closed.
 */
export function useHubAtendimentoData({
  filtroStatus = 'Todas',
  filtroCanal = 'Todos',
  filtroPrioridade = 'Todas',
  buscaTexto = '',
  conversaSelecionada = null,
  setConversaSelecionada,
  setMensagemAtendente,
} = {}) {
  const queryClient = useQueryClient();
  const { user, hasPermission, canEdit, isLoading: loadingPerms } = usePermissions();
  const { empresaAtual, grupoAtual, filterInContext, createInContext, updateInContext } = useContextoVisual();

  const empresaId = empresaAtual?.id || null;
  const groupId = grupoAtual?.id || empresaAtual?.group_id || null;
  const contextoValido = Boolean(empresaId || groupId);

  const podeAtenderTransbordo =
    !loadingPerms &&
    Boolean(hasPermission('chatbot', null, 'visualizar') || hasPermission('CRM', null, 'visualizar'));
  const podeEditarHub = !loadingPerms && Boolean(canEdit('HubAtendimento'));

  const { data: conversas = [], isLoading } = useQuery({
    queryKey: ['conversas-omnicanal', groupId, empresaId, filtroStatus, filtroCanal],
    queryFn: async () => {
      const filtros = {};
      if (filtroStatus !== 'Todas') filtros.status = filtroStatus;
      if (filtroCanal !== 'Todos') filtros.canal = filtroCanal;
      if (!hasPermission('chatbot', 'ver_todas_conversas') && user?.id) {
        filtros.$or = [{ atendente_id: user.id }, { atendente_id: { $exists: false } }];
      }
      return filterInContext('ConversaOmnicanal', filtros, '-data_ultima_mensagem', 50);
    },
    enabled: Boolean(contextoValido && podeAtenderTransbordo),
    refetchInterval: 5000,
  });

  const { data: mensagens = [] } = useQuery({
    queryKey: ['mensagens-conversa', groupId, empresaId, conversaSelecionada?.id],
    queryFn: async () => {
      if (!conversaSelecionada?.id) return [];
      return filterInContext('MensagemOmnicanal', { conversa_id: conversaSelecionada.id }, 'data_envio', 200);
    },
    enabled: Boolean(contextoValido && podeAtenderTransbordo && conversaSelecionada?.id),
    refetchInterval: 3000,
  });

  const { data: metricas } = useQuery({
    queryKey: ['metricas-atendimento', groupId, empresaId],
    queryFn: async () => {
      const todasConversas = await filterInContext('ConversaOmnicanal', {});
      return calcularMetricasAtendimento(todasConversas);
    },
    enabled: Boolean(contextoValido && podeAtenderTransbordo),
    refetchInterval: 10000,
  });

  const { data: botSla = { chats: 0, sla_ok: 0, sla_total: 0 } } = useQuery({
    queryKey: ['bot-sla-24h', groupId, empresaId],
    queryFn: async () => {
      const since = Date.now() - 24 * 60 * 60 * 1000;
      const items = await filterInContext('ChatbotInteracao', {}, '-created_date', 500);
      const within = (items || []).filter((i) => new Date(i?.created_date || Date.now()).getTime() >= since);
      const acc = within.reduce(
        (a, i) => {
          const ms = Number(i?.tempo_primeira_resposta_ms || 0);
          if (Number.isFinite(ms)) {
            a.total++;
            if (ms <= 60000) a.ok++;
          }
          return a;
        },
        { ok: 0, total: 0 }
      );
      return { chats: within.length, sla_ok: acc.ok, sla_total: acc.total };
    },
    enabled: Boolean(contextoValido && podeAtenderTransbordo),
    staleTime: 60000,
  });

  const enviarMensagemMutation = useMutation({
    mutationFn: async ({ mensagem, arquivo }) => {
      if (!conversaSelecionada?.id) throw new Error('Nenhuma conversa selecionada.');
      if (!podeEditarHub) throw new Error('Sem permissão para enviar mensagens.');

      let arquivoUrl = null;
      if (arquivo) {
        const result = await base44.integrations.Core.UploadFile({ file: arquivo });
        arquivoUrl = result?.file_url || null;
      }

      const novaMensagem = await createInContext('MensagemOmnicanal', {
        conversa_id: conversaSelecionada.id,
        empresa_id: conversaSelecionada.empresa_id || empresaId,
        group_id: groupId,
        sessao_id: conversaSelecionada.sessao_id,
        canal: conversaSelecionada.canal,
        tipo_remetente: 'Atendente',
        remetente_id: user?.id || null,
        remetente_nome: user?.full_name || user?.email || 'Atendente',
        mensagem,
        tipo_conteudo: arquivo ? 'documento' : 'texto',
        midia_url: arquivoUrl,
        data_envio: new Date().toISOString(),
        resposta_automatica: false,
      });

      await updateInContext('ConversaOmnicanal', conversaSelecionada.id, {
        data_ultima_mensagem: new Date().toISOString(),
        total_mensagens: (Number(conversaSelecionada.total_mensagens) || 0) + 1,
        mensagens_humano: (Number(conversaSelecionada.mensagens_humano) || 0) + 1,
        tipo_atendimento: 'Humano',
      });

      return novaMensagem;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mensagens-conversa'] });
      queryClient.invalidateQueries({ queryKey: ['conversas-omnicanal'] });
      setMensagemAtendente?.('');
    },
  });

  const assumirConversaMutation = useMutation({
    mutationFn: async (conversaId) => {
      if (!podeEditarHub) throw new Error('Sem permissão para assumir conversas.');
      if (!conversaId) throw new Error('ID da conversa obrigatório.');
      await updateInContext('ConversaOmnicanal', conversaId, {
        atendente_id: user?.id || null,
        atendente_nome: user?.full_name || user?.email || 'Atendente',
        status: 'Em Progresso',
        tipo_atendimento: 'Humano',
        transferido_em: new Date().toISOString(),
      });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['conversas-omnicanal'] }),
  });

  const resolverConversaMutation = useMutation({
    mutationFn: async (conversaId) => {
      if (!podeEditarHub) throw new Error('Sem permissão para resolver conversas.');
      if (!conversaId) throw new Error('ID da conversa obrigatório.');
      await updateInContext('ConversaOmnicanal', conversaId, {
        status: 'Resolvida',
        resolvido: true,
        data_finalizacao: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversas-omnicanal'] });
      setConversaSelecionada?.(null);
    },
  });

  const conversasFiltradas = filtrarConversasHub(conversas, { buscaTexto, filtroPrioridade });

  return {
    user,
    podeAtenderTransbordo,
    podeEditarHub,
    conversas,
    isLoading,
    conversasFiltradas,
    mensagens,
    metricas,
    botSla,
    enviarMensagemMutation,
    assumirConversaMutation,
    resolverConversaMutation,
    queryClient,
  };
}

export default useHubAtendimentoData;
