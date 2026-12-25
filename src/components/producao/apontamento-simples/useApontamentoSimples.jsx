import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';
import { useUser } from '@/components/lib/UserContext';

export function calcularPercentualConclusaoOP(itensAtualizados = []) {
  const lista = Array.isArray(itensAtualizados) ? itensAtualizados : [];
  if (lista.length === 0) return 0;
  const concluidos = lista.filter((i) => Boolean(i?.apontado)).length;
  return Math.round((concluidos / lista.length) * 100);
}

export function calcularCustosApontamento(custosAtuais = {}, pesoProduzidoKg = 0, tempoMinutos = 0) {
  const matAtualCents = Math.round((Number(custosAtuais?.material) || 0) * 100);
  const moAtualCents = Math.round((Number(custosAtuais?.mao_obra) || 0) * 100);
  const overCents = Math.round((Number(custosAtuais?.overhead) || 0) * 100);

  const peso = Number.isFinite(Number(pesoProduzidoKg)) && Number(pesoProduzidoKg) > 0 ? Number(pesoProduzidoKg) : 0;
  const min = Number.isFinite(Number(tempoMinutos)) && Number(tempoMinutos) > 0 ? Number(tempoMinutos) : 0;

  const matNovoCents = matAtualCents + Math.round(peso * 850);
  const moNovoCents = moAtualCents + Math.round((min / 60) * 5000);
  const totalCents = matNovoCents + moNovoCents + overCents;

  return {
    material: matNovoCents / 100,
    mao_obra: moNovoCents / 100,
    overhead: overCents / 100,
    total: totalCents / 100,
  };
}

export default function useApontamentoSimples(opId, op, onApontamentoSalvo) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { empresaAtual, grupoAtual, filterInContext, createInContext, updateInContext } = useContextoVisual();
  const { canEdit, isLoading: loadingPerms } = usePermissions();
  const { user: authUser } = useUser();

  const empresaId = op?.empresa_id || empresaAtual?.id || null;
  const groupId = op?.group_id || grupoAtual?.id || empresaAtual?.group_id || null;
  const podeApontar = !loadingPerms && Boolean(canEdit('Produção') || canEdit('Producao'));

  const { data: colaboradores = [] } = useQuery({
    queryKey: ['apontamento-colaboradores', groupId, empresaId],
    queryFn: () => filterInContext('Colaborador', {}, '-created_date', 200),
    enabled: Boolean(empresaId || groupId),
  });

  const fallbackColab = Array.isArray(colaboradores) ? colaboradores[0] : null;
  const operadorNome = authUser?.full_name || authUser?.email || fallbackColab?.nome_completo || 'Operador';
  const operadorId = authUser?.id || fallbackColab?.id || null;

  const criarEstadoInicial = () => ({
    setor: op?.status || 'Em Corte',
    item_elemento: '',
    quantidade_produzida: 0,
    peso_produzido_kg: 0,
    quantidade_refugada: 0,
    peso_refugado_kg: 0,
    motivo_refugo: '',
    tempo_minutos: 0,
    hora_inicio: '',
    hora_fim: '',
    observacoes: '',
    tipo: 'Andamento',
  });

  const [formApontamento, setFormApontamento] = useState(criarEstadoInicial);
  const resetForm = () => setFormApontamento(criarEstadoInicial());

  const salvarApontamentoMutation = useMutation({
    mutationFn: async () => {
      if (!podeApontar) {
        throw new Error('Sem permissão para registrar apontamentos de produção.');
      }
      if (!op || (!empresaId && !groupId)) {
        throw new Error('Ordem de produção ou contexto Grupo/Empresa ausente.');
      }

      const ctx = { empresa_id: empresaId, group_id: groupId };
      const novoApontamento = {
        data_hora: new Date().toISOString(),
        operador: operadorNome,
        operador_id: operadorId,
        setor: formApontamento.setor,
        item_elemento: formApontamento.item_elemento,
        quantidade_produzida: Number(formApontamento.quantidade_produzida) || 0,
        peso_produzido_kg: Number(formApontamento.peso_produzido_kg) || 0,
        quantidade_refugada: Number(formApontamento.quantidade_refugada) || 0,
        peso_refugado_kg: Number(formApontamento.peso_refugado_kg) || 0,
        motivo_refugo: formApontamento.motivo_refugo || '',
        tempo_minutos: Number(formApontamento.tempo_minutos) || 0,
        hora_inicio: formApontamento.hora_inicio,
        hora_fim: formApontamento.hora_fim,
        observacoes: formApontamento.observacoes,
        tipo: formApontamento.tipo,
      };

      const apontamentosAtuais = Array.isArray(op.apontamentos) ? op.apontamentos : [];
      const itensAtualizados = (Array.isArray(op.itens_producao) ? op.itens_producao : []).map((item) => {
        if (item.elemento === formApontamento.item_elemento) {
          return {
            ...item,
            apontado: true,
            data_apontamento: new Date().toISOString(),
            operador_apontamento: operadorNome,
            peso_real_total: (Number(item.peso_real_total) || 0) + novoApontamento.peso_produzido_kg,
          };
        }
        return item;
      });

      const itensConcluidos = itensAtualizados.filter((i) => i.apontado).length;
      const percentual = calcularPercentualConclusaoOP(itensAtualizados);

      const refugosAtuais = Array.isArray(op.refugos) ? op.refugos : [];
      const novoRefugo =
        novoApontamento.quantidade_refugada > 0
          ? {
              data: new Date().toISOString(),
              item_elemento: formApontamento.item_elemento,
              bitola: itensAtualizados.find((i) => i.elemento === formApontamento.item_elemento)?.bitola_principal,
              quantidade_refugada: novoApontamento.quantidade_refugada,
              peso_refugado_kg: novoApontamento.peso_refugado_kg,
              motivo: formApontamento.motivo_refugo,
              operador: operadorNome,
              operador_id: operadorId,
              custo_perdido: Math.round(novoApontamento.peso_refugado_kg * 850) / 100,
              reaproveitavel: false,
            }
          : null;

      const custosReais = calcularCustosApontamento(
        op.custos_reais,
        novoApontamento.peso_produzido_kg,
        novoApontamento.tempo_minutos
      );

      const dadosAtualizados = {
        apontamentos: [...apontamentosAtuais, novoApontamento],
        itens_producao: itensAtualizados,
        peso_real_total_kg: (Number(op.peso_real_total_kg) || 0) + novoApontamento.peso_produzido_kg,
        perda_kg_real: (Number(op.perda_kg_real) || 0) + novoApontamento.peso_refugado_kg,
        itens_concluidos: itensConcluidos,
        percentual_conclusao: percentual,
        status: percentual === 100 ? 'Inspeção' : formApontamento.setor,
        data_inicio_real: op.data_inicio_real || new Date().toISOString(),
        custos_reais: custosReais,
        tempo_real_horas: (Number(op.tempo_real_horas) || 0) + novoApontamento.tempo_minutos / 60,
      };

      if (novoRefugo) {
        dadosAtualizados.refugos = [...refugosAtuais, novoRefugo];
        dadosAtualizados.perda_percentual_real =
          op.peso_teorico_total_kg > 0
            ? ((dadosAtualizados.peso_real_total_kg / op.peso_teorico_total_kg) - 1) * 100
            : 0;
        await base44.entities.AuditLog.create({
          ...ctx,
          usuario: operadorNome,
          usuario_id: operadorId,
          acao: 'Criação',
          modulo: 'Produção',
          tipo_auditoria: 'entidade',
          entidade: 'Refugo',
          registro_id: opId,
          descricao: `Refugo no item ${formApontamento.item_elemento} (${formApontamento.motivo_refugo || 'n/i'})`,
          dados_novos: novoRefugo,
          data_hora: new Date().toISOString(),
          sucesso: true,
        });
      }

      if (percentual === 100 && !op.estoque_baixado) {
        const config = await filterInContext('ConfiguracaoProducao', { empresa_id: empresaId }, undefined, 1);
        if (Array.isArray(config) && config.length > 0 && config[0]?.modo_integracao_estoque === 'reserva_baixa') {
          const baixas = [];
          for (const material of op.materia_prima_prevista || op.materiais_necessarios || []) {
            const quantidadeKg = Number(material.quantidade_prevista ?? material.quantidade_kg ?? 0);
            if (quantidadeKg <= 0) continue;
            const movBaixa = await createInContext('MovimentacaoEstoque', {
              ...ctx,
              tipo_movimento: 'saida',
              origem_movimento: 'producao',
              origem_documento_id: op.id,
              produto_id: material.produto_id,
              produto_descricao: material.produto_descricao || material.descricao,
              quantidade: quantidadeKg,
              unidade_medida: material.unidade,
              documento: op.numero_op,
              motivo: 'Consumo em produção',
              data_movimentacao: new Date().toISOString(),
              responsavel: operadorNome,
              responsavel_id: operadorId,
            });
            await base44.entities.AuditLog.create({
              ...ctx,
              usuario: operadorNome,
              usuario_id: operadorId,
              acao: 'Criação',
              modulo: 'Estoque',
              tipo_auditoria: 'entidade',
              entidade: 'MovimentacaoEstoque',
              registro_id: movBaixa.id,
              descricao: `Baixa de material na OP ${op.numero_op}`,
              dados_novos: movBaixa,
              data_hora: new Date().toISOString(),
              sucesso: true,
            });
            baixas.push(movBaixa.id);
            const produto = await filterInContext('Produto', { id: material.produto_id }, undefined, 1);
            if (Array.isArray(produto) && produto[0]) {
              await updateInContext('Produto', material.produto_id, {
                estoque_atual: Math.max(0, (Number(produto[0].estoque_atual) || 0) - quantidadeKg),
                estoque_reservado: Math.max(0, (Number(produto[0].estoque_reservado) || 0) - quantidadeKg),
              });
            }
          }
          dadosAtualizados.estoque_baixado = true;
          dadosAtualizados.baixa_estoque_ids = baixas;
        }
      }

      const opAtualizada = await updateInContext('OrdemProducao', opId, dadosAtualizados);
      await base44.entities.AuditLog.create({
        ...ctx,
        usuario: operadorNome,
        usuario_id: operadorId,
        acao: 'Edição',
        modulo: 'Produção',
        tipo_auditoria: 'entidade',
        entidade: 'OrdemProducao',
        registro_id: opId,
        descricao: `Apontamento no item ${formApontamento.item_elemento} (${formApontamento.setor})`,
        dados_novos: dadosAtualizados,
        data_hora: new Date().toISOString(),
        sucesso: true,
      });
      return opAtualizada;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ordens-producao'] });
      toast({ title: 'Apontamento registrado!' });
      onApontamentoSalvo?.();
      resetForm();
    },
    onError: (error) => {
      toast({
        title: 'Erro ao registrar apontamento',
        description: error?.message || 'Tente novamente.',
        variant: 'destructive',
      });
    },
  });

  return {
    formApontamento,
    setFormApontamento,
    salvarApontamentoMutation,
    itensDisponiveis: op?.itens_producao || [],
    podeApontar,
  };
}
