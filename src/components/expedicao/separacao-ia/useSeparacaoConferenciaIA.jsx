import { useState, useEffect } from 'react';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';

export function formatarTempoSegundos(segundos) {
  const sTot = Number.isFinite(Number(segundos)) && Number(segundos) >= 0 ? Math.floor(Number(segundos)) : 0;
  const h = Math.floor(sTot / 3600);
  const m = Math.floor((sTot % 3600) / 60);
  const s = sTot % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function calcularDesempenhoSeparacao(itensSeparadosCount, segundos, totalItensPedido) {
  const qtd = Number(itensSeparadosCount) || 0;
  const seg = Number(segundos) || 0;
  const total = Math.max(1, Number(totalItensPedido) || 1);
  if (qtd <= 0 || seg <= 0) {
    return { itensPorHora: 0, acuracia: 100 };
  }
  const horas = seg / 3600;
  const itensPorHora = Math.round((qtd / horas) * 10) / 10;
  const acuracia = Math.min(100, Math.round((qtd / total) * 100));
  return { itensPorHora, acuracia };
}

export default function useSeparacaoConferenciaIA(pedidoId, onClose) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { filterInContext, createInContext, empresaAtual, grupoAtual, contexto } = useContextoVisual();
  const { canEdit, isLoading: loadingPerms, user } = usePermissions();

  const empresaId = empresaAtual?.id || null;
  const groupId = grupoAtual?.id || empresaAtual?.group_id || null;
  const podeEditar = !loadingPerms && Boolean(canEdit('Expedição') || canEdit('Expedicao'));

  const [separacao, setSeparacao] = useState({
    pedido_id: pedidoId,
    separador_id: '',
    separador_nome: '',
    data_inicio: new Date().toISOString(),
    data_conclusao: '',
    tempo_total_minutos: 0,
    itens_separados: [],
    divergencias: [],
    status: 'Em Separação',
    localizacao_atual: '',
    rota_otimizada_ia: [],
    peso_conferido_kg: 0,
    foto_comprovacao_url: '',
    observacoes: '',
  });

  const [codigoBarras, setCodigoBarras] = useState('');
  const [cronometro, setCronometro] = useState({ ativo: true, segundos: 0 });
  const [desempenho, setDesempenho] = useState({ itensPorHora: 0, acuracia: 100 });

  const { data: pedido } = useQuery({
    queryKey: ['separacao-pedido', pedidoId, groupId, empresaId],
    queryFn: () =>
      filterInContext('Pedido', { id: pedidoId }, '-created_date', 1).then((ps) =>
        Array.isArray(ps) ? ps[0] || null : null
      ),
    enabled: Boolean(contexto && pedidoId),
  });

  const { data: produtos = [] } = useQuery({
    queryKey: ['separacao-produtos', groupId, empresaId],
    queryFn: () => filterInContext('Produto', {}, 'descricao', 999),
    enabled: Boolean(contexto),
  });

  const { data: colaboradores = [] } = useQuery({
    queryKey: ['separacao-colaboradores', groupId, empresaId],
    queryFn: () => filterInContext('Colaborador', {}, 'nome_completo', 999),
    enabled: Boolean(contexto),
  });

  const validarIAMutation = useMutation({
    mutationFn: async (item) =>
      base44.integrations.Core.InvokeLLM({
        prompt: `Analise a separação do item:\nItem: ${item.descricao}\nQtd Pedida: ${item.quantidade_pedida}\nQtd Separada: ${item.quantidade_separada || 0}\nPeso Esperado: ${item.peso_total_kg || 0} kg\nPeso Conferido: ${item.peso_conferido || 0} kg\nIdentifique divergências, sugira similares se em falta, classifique risco Baixo/Médio/Alto.`,
        response_json_schema: {
          type: 'object',
          properties: {
            divergencia_quantidade: { type: 'boolean' },
            divergencia_peso: { type: 'boolean' },
            produtos_similares: { type: 'array', items: { type: 'string' } },
            risco: { type: 'string' },
            acoes_sugeridas: { type: 'array', items: { type: 'string' } },
          },
        },
      }),
  });

  const otimizarRotaMutation = useMutation({
    mutationFn: async (itens) =>
      base44.integrations.Core.InvokeLLM({
        prompt: `Otimize a rota de picking para ${itens.length} itens.\nItens: ${JSON.stringify(
          itens.map((i) => ({ produto: i.produto_descricao, localizacao: i.localizacao || 'N/D' }))
        )}\nGere rota otimizada minimizando distância, agrupando por área.`,
        response_json_schema: {
          type: 'object',
          properties: {
            rota_otimizada: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  ordem: { type: 'number' },
                  produto: { type: 'string' },
                  localizacao: { type: 'string' },
                  distancia_estimada_m: { type: 'number' },
                },
              },
            },
            distancia_total_m: { type: 'number' },
            tempo_estimado_min: { type: 'number' },
          },
        },
      }),
  });

  useEffect(() => {
    if (!cronometro.ativo) return undefined;
    const interval = setInterval(() => {
      setCronometro((prev) => ({ ...prev, segundos: prev.segundos + 1 }));
    }, 1000);
    return () => clearInterval(interval);
  }, [cronometro.ativo]);

  useEffect(() => {
    if (separacao.itens_separados.length > 0 && cronometro.segundos > 0) {
      setDesempenho(
        calcularDesempenhoSeparacao(
          separacao.itens_separados.length,
          cronometro.segundos,
          pedido?.itens_revenda?.length || 1
        )
      );
    }
  }, [separacao.itens_separados, cronometro.segundos, pedido]);

  const handleScanCodigoBarras = async () => {
    if (!podeEditar) {
      toast({ title: 'Sem permissão para separar itens', variant: 'destructive' });
      return;
    }
    const codigo = String(codigoBarras || '').trim();
    if (!codigo) return;

    const produto = produtos.find((p) => p.codigo_barras === codigo || p.codigo === codigo);
    if (!produto) {
      toast({
        title: 'Código não encontrado',
        description: 'Produto não cadastrado',
        variant: 'destructive',
      });
      setCodigoBarras('');
      return;
    }

    const itemPedido = pedido?.itens_revenda?.find((i) => i.produto_id === produto.id);
    if (!itemPedido) {
      toast({
        title: 'Item não está no pedido',
        description: 'Código não encontrado neste pedido',
        variant: 'destructive',
      });
      setCodigoBarras('');
      return;
    }

    const novoItem = {
      produto_id: produto.id,
      descricao: produto.descricao,
      quantidade_pedida: itemPedido.quantidade,
      quantidade_separada: 1,
      peso_conferido: Number(produto.peso_liquido_kg) || 0,
      localizacao: produto.localizacao || 'N/A',
      data_hora_separacao: new Date().toISOString(),
    };

    setSeparacao((prev) => ({
      ...prev,
      itens_separados: [...prev.itens_separados, novoItem],
    }));

    try {
      const validacao = await validarIAMutation.mutateAsync(novoItem);
      if (validacao?.divergencia_quantidade || validacao?.divergencia_peso) {
        setSeparacao((prev) => ({
          ...prev,
          divergencias: [...prev.divergencias, { item: produto.descricao, validacao }],
        }));
        toast({
          title: 'Divergência detectada',
          description: `Verifique ${produto.descricao}`,
          variant: 'destructive',
        });
      } else {
        toast({ title: 'Item separado', description: produto.descricao });
      }
    } catch (err) {
      console.error('[useSeparacaoConferenciaIA] IA indisponível na validação:', err);
      toast({ title: 'Item separado (sem validação IA)', description: produto.descricao });
    }

    setCodigoBarras('');
  };

  const handleOtimizarRota = async () => {
    if (!podeEditar) {
      toast({ title: 'Sem permissão para otimizar rota', variant: 'destructive' });
      return;
    }
    if (!Array.isArray(pedido?.itens_revenda) || pedido.itens_revenda.length === 0) return;
    toast({ title: 'Otimizando rota...', description: 'IA processando...' });
    try {
      const resultado = await otimizarRotaMutation.mutateAsync(pedido.itens_revenda);
      setSeparacao((prev) => ({ ...prev, rota_otimizada_ia: resultado?.rota_otimizada || [] }));
      toast({
        title: 'Rota otimizada!',
        description: `${resultado?.distancia_total_m ?? 0}m • ${resultado?.tempo_estimado_min ?? 0} min`,
      });
    } catch (err) {
      console.error('[useSeparacaoConferenciaIA] erro ao otimizar rota:', err);
      toast({
        title: 'IA indisponível',
        description: 'Tente novamente mais tarde',
        variant: 'destructive',
      });
    }
  };

  const finalizarSeparacao = async () => {
    if (!podeEditar) {
      toast({ title: 'Sem permissão para finalizar separação', variant: 'destructive' });
      return;
    }
    const tempo_total_minutos = Math.floor(cronometro.segundos / 60);
    setCronometro((prev) => ({ ...prev, ativo: false }));
    setSeparacao((prev) => ({
      ...prev,
      data_conclusao: new Date().toISOString(),
      tempo_total_minutos,
      status: 'Concluída',
    }));

    try {
      await createInContext('AuditLog', {
        acao: 'Finalização Separação',
        modulo: 'Expedição',
        entidade: 'Pedido',
        registro_id: pedidoId || null,
        descricao: `Separação concluída com ${separacao.itens_separados.length} item(ns) em ${tempo_total_minutos} min`,
        data_hora: new Date().toISOString(),
        usuario_email: user?.email || '',
      });
    } catch (auditErr) {
      console.error('[useSeparacaoConferenciaIA] falha ao registrar auditoria:', auditErr);
    }

    toast({
      title: 'Separação concluída!',
      description: `${separacao.itens_separados.length} itens separados`,
    });
    queryClient.invalidateQueries({ queryKey: ['separacao-pedido'] });
    onClose?.();
  };

  return {
    separacao,
    codigoBarras,
    setCodigoBarras,
    cronometro,
    desempenho,
    pedido,
    colaboradores,
    podeEditar,
    handleScanCodigoBarras,
    handleOtimizarRota,
    finalizarSeparacao,
    formatarTempo: formatarTempoSegundos,
  };
}
