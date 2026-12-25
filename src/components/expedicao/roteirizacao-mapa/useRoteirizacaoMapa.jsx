import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui/use-toast';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';

const spDateFmt = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' });
const spIsoFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' });

export function calcularDistanciaHaversineKm(p1, p2) {
  const lat1 = Number(p1?.latitude);
  const lon1 = Number(p1?.longitude);
  const lat2 = Number(p2?.latitude);
  const lon2 = Number(p2?.longitude);
  if (![lat1, lon1, lat2, lon2].every(Number.isFinite)) return 0;

  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function otimizarRotaNN(pontos, origem) {
  if (!Array.isArray(pontos) || pontos.length === 0) return [];
  if (pontos.length === 1) {
    return [
      {
        ...pontos[0],
        sequencia: 1,
        distancia_anterior_km: calcularDistanciaHaversineKm(origem, pontos[0]),
      },
    ];
  }

  const pontosRestantes = [...pontos];
  const rotaOtimizada = [];
  let pontoAtual = origem;

  while (pontosRestantes.length > 0) {
    let menorDistancia = Infinity;
    let indiceMaisProximo = -1;
    pontosRestantes.forEach((ponto, idx) => {
      const distancia = calcularDistanciaHaversineKm(pontoAtual, ponto);
      if (distancia < menorDistancia) {
        menorDistancia = distancia;
        indiceMaisProximo = idx;
      }
    });
    if (indiceMaisProximo === -1) break;
    const pontoMaisProximo = pontosRestantes.splice(indiceMaisProximo, 1)[0];
    rotaOtimizada.push({
      ...pontoMaisProximo,
      sequencia: rotaOtimizada.length + 1,
      distancia_anterior_km: menorDistancia,
    });
    pontoAtual = pontoMaisProximo;
  }
  return rotaOtimizada;
}

export function filtrarEntregasPendentesEscopo(entregas = [], { groupId, empresaId } = {}) {
  const lista = Array.isArray(entregas) ? entregas : [];
  return lista.filter((e) => {
    if (!e) return false;
    if (e.status !== 'Aguardando Separação' && e.status !== 'Pronto para Expedir') return false;
    if (groupId && (e.group_id ?? e.groupId) !== groupId) return false;
    if (empresaId && (e.empresa_id ?? e.empresaId) !== empresaId) return false;
    return true;
  });
}

export default function useRoteirizacaoMapa(entregas = [], motoristas = [], veiculos = []) {
  const [entregasSelecionadas, setEntregasSelecionadas] = useState([]);
  const [rotaOtimizada, setRotaOtimizada] = useState(null);
  const [motoristaSelecionado, setMotoristaSelecionado] = useState('');
  const [veiculoSelecionado, setVeiculoSelecionado] = useState('');
  const [isOptimizing, setIsOptimizing] = useState(false);
  const gerandoLockRef = useRef(false);

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { empresaAtual, grupoAtual, createInContext, updateInContext } = useContextoVisual();
  const { canCreate, isLoading: loadingPerms, user } = usePermissions();

  const empresaId = empresaAtual?.id || null;
  const groupId = grupoAtual?.id || empresaAtual?.group_id || null;
  const podeGerarRomaneio =
    !loadingPerms && Boolean(canCreate('Expedição') || canCreate('Expedicao'));

  const handleSelecionarEntrega = (entrega) => {
    if (!entrega?.id) return;
    if (entregasSelecionadas.some((e) => e.id === entrega.id)) {
      setEntregasSelecionadas(entregasSelecionadas.filter((e) => e.id !== entrega.id));
    } else {
      setEntregasSelecionadas([...entregasSelecionadas, entrega]);
    }
  };

  const handleOtimizarRota = async () => {
    if (entregasSelecionadas.length === 0) {
      toast({
        title: 'Nenhuma entrega selecionada',
        description: 'Selecione pelo menos uma entrega para otimizar',
        variant: 'destructive',
      });
      return;
    }

    setIsOptimizing(true);
    try {
      const origem = {
        latitude: Number(empresaAtual?.endereco?.latitude) || -23.55052,
        longitude: Number(empresaAtual?.endereco?.longitude) || -46.633308,
      };

      const pontosComCoordenadas = entregasSelecionadas
        .filter((e) => Number.isFinite(Number(e.endereco_entrega_completo?.latitude)) && Number.isFinite(Number(e.endereco_entrega_completo?.longitude)))
        .map((e) => ({
          ...e,
          latitude: Number(e.endereco_entrega_completo.latitude),
          longitude: Number(e.endereco_entrega_completo.longitude),
        }));

      if (pontosComCoordenadas.length === 0) {
        toast({
          title: 'Entregas sem coordenadas GPS',
          description: 'Cadastre latitude/longitude nos endereços das entregas.',
          variant: 'destructive',
        });
        return;
      }

      const rotaCalculada = otimizarRotaNN(pontosComCoordenadas, origem);
      const distanciaTotal = rotaCalculada.reduce((sum, p) => sum + (p.distancia_anterior_km || 0), 0);
      const velocidadeMediaKmH = 40;
      const tempoPorParadaMinutos = 15;
      const tempoEstimado = (distanciaTotal / velocidadeMediaKmH) * 60 + rotaCalculada.length * tempoPorParadaMinutos;

      setRotaOtimizada({
        pontos: rotaCalculada,
        distancia_total_km: Math.round(distanciaTotal * 100) / 100,
        tempo_estimado_minutos: Math.round(tempoEstimado),
        algoritmo: 'Nearest Neighbor',
        data_calculo: new Date().toISOString(),
      });

      toast({
        title: 'Rota otimizada!',
        description: `${rotaCalculada.length} entregas • ${distanciaTotal.toFixed(1)} km • ${Math.round(tempoEstimado)} min`,
      });
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleGerarRomaneio = async () => {
    if (gerandoLockRef.current) return;
    if (!rotaOtimizada || !motoristaSelecionado || !veiculoSelecionado) {
      toast({
        title: 'Dados incompletos',
        description: 'Selecione motorista, veículo e otimize a rota.',
        variant: 'destructive',
      });
      return;
    }

    gerandoLockRef.current = true;
    try {
      if (!podeGerarRomaneio) {
        throw new Error('Sem permissão para gerar romaneios.');
      }
      if (!empresaId && !groupId) {
        throw new Error('Sem contexto de grupo/empresa — operação bloqueada.');
      }

      const listaMotoristas = Array.isArray(motoristas) ? motoristas : [];
      const motoristaNome =
        listaMotoristas.find((m) => m.id === motoristaSelecionado)?.nome_completo || 'Motorista';
      const usuarioNome = user?.full_name || user?.email || 'Sistema';
      const agora = new Date();
      const dataCivilSp = spIsoFmt.format(agora);
      const dataPtBrSp = spDateFmt.format(agora);

      const rota = await createInContext('Rota', {
        empresa_id: empresaId,
        group_id: groupId,
        nome_rota: `Rota ${dataPtBrSp} - ${motoristaNome}`,
        data_rota: dataCivilSp,
        motorista_id: motoristaSelecionado,
        veiculo_id: veiculoSelecionado,
        pontos_entrega: rotaOtimizada.pontos.map((p) => ({
          sequencia: p.sequencia,
          entrega_id: p.id,
          cliente_nome: p.cliente_nome,
          endereco_completo: `${p.endereco_entrega_completo?.logradouro || ''}, ${p.endereco_entrega_completo?.numero || ''} - ${p.endereco_entrega_completo?.cidade || ''}`,
          latitude: p.latitude,
          longitude: p.longitude,
          status: 'Pendente',
          tempo_estimado_parada_minutos: 15,
          horario_previsto: null,
        })),
        distancia_total_km: rotaOtimizada.distancia_total_km,
        tempo_total_previsto_minutos: rotaOtimizada.tempo_estimado_minutos,
        otimizada: true,
        algoritmo_usado: 'Nearest Neighbor',
        status: 'Planejada',
        progresso_percentual: 0,
        entregas_concluidas: 0,
        entregas_frustradas: 0,
        criado_por: usuarioNome,
      });

      const romaneio = await createInContext('Romaneio', {
        empresa_id: empresaId,
        group_id: groupId,
        numero_romaneio: `ROM-${Date.now()}`,
        data_romaneio: dataCivilSp,
        motorista_id: motoristaSelecionado,
        veiculo_id: veiculoSelecionado,
        rota_id: rota.id,
        entregas_ids: rotaOtimizada.pontos.map((p) => p.id),
        quantidade_entregas: rotaOtimizada.pontos.length,
        distancia_total_km: rotaOtimizada.distancia_total_km,
        tempo_previsto_minutos: rotaOtimizada.tempo_estimado_minutos,
        status: 'Aberto',
        criado_por: usuarioNome,
      });

      for (const ponto of rotaOtimizada.pontos) {
        await updateInContext('Entrega', ponto.id, {
          rota_id: rota.id,
          romaneio_id: romaneio.id,
          status: 'Pronto para Expedir',
        });
      }

      try {
        await createInContext('AuditLog', {
          acao: 'Criação Romaneio',
          modulo: 'Expedição',
          entidade: 'Romaneio',
          registro_id: romaneio.id,
          descricao: `Rota ${rota.nome_rota} criada com ${rotaOtimizada.pontos.length} entregas`,
          data_hora: agora.toISOString(),
          usuario_email: user?.email || '',
        });
      } catch (auditErr) {
        console.error('[useRoteirizacaoMapa] falha ao auditar romaneio:', auditErr);
      }

      queryClient.invalidateQueries({ queryKey: ['entregas'] });
      queryClient.invalidateQueries({ queryKey: ['rotas'] });
      queryClient.invalidateQueries({ queryKey: ['romaneios'] });

      toast({
        title: 'Romaneio gerado!',
        description: `Rota "${rota.nome_rota}" com ${rotaOtimizada.pontos.length} entregas criada.`,
      });

      setEntregasSelecionadas([]);
      setRotaOtimizada(null);
      setMotoristaSelecionado('');
      setVeiculoSelecionado('');
    } catch (error) {
      toast({
        title: 'Erro ao gerar romaneio',
        description: error?.message || 'Ocorreu um erro ao salvar. Tente novamente.',
        variant: 'destructive',
      });
    } finally {
      gerandoLockRef.current = false;
    }
  };

  const entregasPendentes = filtrarEntregasPendentesEscopo(entregas, { groupId, empresaId });

  return {
    entregasSelecionadas,
    rotaOtimizada,
    motoristaSelecionado,
    veiculoSelecionado,
    veiculos,
    isOptimizing,
    entregasPendentes,
    podeGerarRomaneio,
    setMotoristaSelecionado,
    setVeiculoSelecionado,
    handleSelecionarEntrega,
    handleOtimizarRota,
    handleGerarRomaneio,
  };
}
