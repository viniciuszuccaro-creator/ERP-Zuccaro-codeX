import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';
import { toast } from 'sonner';
import { base44 } from '@/api/base44Client';

const spIsoFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' });

export function calcularLeadTimeDias(dataEnvioStr, dataEntregaStr) {
  if (!dataEnvioStr || !dataEntregaStr) return 0;
  const d1 = new Date(dataEnvioStr);
  const d2 = new Date(dataEntregaStr);
  if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) return 0;
  return Math.max(0, Math.floor((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24)));
}

export function calcularMetricasFornecedorPosRecebimento(fornecedor = {}, oc = {}, leadTimeReal = 0) {
  const qtdCompras = Math.max(0, Number(fornecedor.quantidade_compras) || 0) + 1;
  const valorAnteriorCents = Math.round((Number(fornecedor.valor_total_compras) || 0) * 100);
  const valorOcCents = Math.round((Number(oc.valor_total) || 0) * 100);
  const valorTotalCompras = (valorAnteriorCents + valorOcCents) / 100;

  const ltAnterior = Number(fornecedor.lead_time_medio);
  const leadTimeMedio = Number.isFinite(ltAnterior) && ltAnterior > 0
    ? Math.round((ltAnterior * (qtdCompras - 1) + leadTimeReal) / qtdCompras)
    : Math.round(leadTimeReal);

  const prazoAcordado = Number(oc.prazo_entrega_acordado ?? fornecedor.prazo_entrega_padrao) || 0;
  const noPrazo = leadTimeReal <= prazoAcordado;
  const pctAnterior = Math.min(100, Math.max(0, Number(fornecedor.percentual_entregas_prazo) || 0));
  const entregasNoPrazoAntes = (pctAnterior / 100) * (qtdCompras - 1);
  const novoPercentual = Math.round(((entregasNoPrazoAntes + (noPrazo ? 1 : 0)) / qtdCompras) * 100);

  return {
    quantidade_compras: qtdCompras,
    valor_total_compras: valorTotalCompras,
    lead_time_medio: leadTimeMedio,
    percentual_entregas_prazo: novoPercentual,
  };
}

/**
 * Mutations de Ordem de Compra: criar, atualizar, aprovar (com segregação),
 * enviar, receber (idempotente) e avaliar fornecedor.
 */
export default function useOrdensCompraActions({ fornecedores = [], authUser } = {}) {
  const { createInContext, updateInContext, filterInContext, grupoAtual, empresaAtual } = useContextoVisual();
  const { canApprove, canEdit, canCreate, isLoading: loadingPerms, user } = usePermissions();
  const [ocSelecionada, setOcSelecionada] = useState(null);

  const usuarioAtual = authUser || user;
  const podeCriar = !loadingPerms && Boolean(canCreate('Compras'));
  const podeEditar = !loadingPerms && Boolean(canEdit('Compras'));
  const podeAprovar = !loadingPerms && Boolean(canApprove('Compras'));

  const registrarAuditoria = async (payload) => {
    try {
      await base44.entities.AuditLog.create({
        ...payload,
        modulo: 'Compras',
        entidade: 'OrdemCompra',
        usuario: usuarioAtual?.email || '',
        usuario_id: usuarioAtual?.id || null,
        data_hora: new Date().toISOString(),
      });
    } catch (auditErr) {
      console.error('[ordens-compra] falha ao auditar:', auditErr);
    }
  };

  const createMutation = useMutation({
    mutationFn: async (data) => {
      if (!podeCriar) throw new Error('Sem permissão para criar ordens de compra.');
      return createInContext('OrdemCompra', data);
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      if (!podeEditar) throw new Error('Sem permissão para editar ordens de compra.');
      return updateInContext('OrdemCompra', id, data);
    },
  });

  const aprovarMutation = useMutation({
    mutationFn: async ({ id, oc }) => {
      if (!podeAprovar) throw new Error('Sem permissão para aprovar ordens de compra.');
      if (!oc?.group_id || !oc?.empresa_id) {
        throw new Error('Ordem de compra sem contexto de grupo/empresa — operação bloqueada.');
      }
      if (
        usuarioAtual?.id &&
        (oc.solicitante_id === usuarioAtual.id || oc.criado_por_id === usuarioAtual.id)
      ) {
        throw new Error('Segregação de funções: criador não pode aprovar a própria ordem de compra.');
      }
      const hoje = spIsoFmt.format(new Date());
      await updateInContext('OrdemCompra', id, {
        status: 'Aprovada',
        data_aprovacao: hoje,
        historico: [
          ...(Array.isArray(oc.historico) ? oc.historico : []),
          {
            data: new Date().toISOString(),
            status_anterior: oc.status,
            status_novo: 'Aprovada',
            usuario: usuarioAtual?.full_name || usuarioAtual?.email || 'Sistema',
            observacao: 'Ordem de compra aprovada',
          },
        ],
      });
      return { id, group_id: oc.group_id, empresa_id: oc.empresa_id, status_anterior: oc.status };
    },
    onSuccess: async ({ id, group_id, empresa_id, status_anterior }) => {
      await registrarAuditoria({
        acao: 'Aprovação',
        registro_id: id,
        group_id: group_id || grupoAtual?.id,
        empresa_id: empresa_id || empresaAtual?.id,
        descricao: 'OC aprovada',
        dados_anteriores: { status: status_anterior },
        dados_novos: { status: 'Aprovada' },
      });
    },
    onError: (error) => {
      toast.error(error?.message || 'Erro ao aprovar ordem de compra');
    },
  });

  const enviarFornecedorMutation = useMutation({
    mutationFn: async ({ id, oc }) => {
      if (!podeEditar) throw new Error('Sem permissão para enviar ordens de compra ao fornecedor.');
      if (!oc?.group_id || !oc?.empresa_id) {
        throw new Error('Ordem de compra sem contexto de grupo/empresa — operação bloqueada.');
      }
      const hoje = spIsoFmt.format(new Date());
      await updateInContext('OrdemCompra', id, {
        status: 'Enviada ao Fornecedor',
        data_envio_fornecedor: hoje,
        historico: [
          ...(Array.isArray(oc.historico) ? oc.historico : []),
          {
            data: new Date().toISOString(),
            status_anterior: oc.status,
            status_novo: 'Enviada ao Fornecedor',
            usuario: usuarioAtual?.full_name || usuarioAtual?.email || 'Sistema',
            observacao: 'Ordem enviada ao fornecedor',
          },
        ],
      });
      return { id, group_id: oc.group_id, empresa_id: oc.empresa_id, status_anterior: oc.status };
    },
    onSuccess: async ({ id, group_id, empresa_id, status_anterior }) => {
      await registrarAuditoria({
        acao: 'Edição',
        registro_id: id,
        group_id: group_id || grupoAtual?.id,
        empresa_id: empresa_id || empresaAtual?.id,
        descricao: 'OC enviada ao fornecedor',
        dados_anteriores: { status: status_anterior },
        dados_novos: { status: 'Enviada ao Fornecedor' },
      });
    },
    onError: (error) => {
      toast.error(error?.message || 'Erro ao enviar ordem ao fornecedor');
    },
  });

  const receberMutation = useMutation({
    mutationFn: async ({ id, oc, dados }) => {
      if (!podeEditar) throw new Error('Sem permissão para registrar recebimento de ordens de compra.');
      if (!oc?.group_id || !oc?.empresa_id) {
        throw new Error('Ordem de compra sem contexto de grupo/empresa — operação bloqueada.');
      }
      if (oc.status === 'Recebida') {
        throw new Error('Ordem de compra já recebida.');
      }

      const leadTimeReal = calcularLeadTimeDias(oc.data_envio_fornecedor, dados.data_entrega_real);
      const usuarioNome = usuarioAtual?.full_name || usuarioAtual?.email || 'Sistema';

      await updateInContext('OrdemCompra', id, {
        status: 'Recebida',
        data_entrega_real: dados.data_entrega_real,
        nota_fiscal_entrada: dados.nota_fiscal_entrada,
        lead_time_real: leadTimeReal,
        historico: [
          ...(Array.isArray(oc.historico) ? oc.historico : []),
          {
            data: new Date().toISOString(),
            status_anterior: oc.status,
            status_novo: 'Recebida',
            usuario: usuarioNome,
            observacao: `Recebida. Lead time: ${leadTimeReal} dias`,
          },
        ],
      });

      const fornecedor = fornecedores.find((f) => f.id === oc.fornecedor_id);
      if (fornecedor) {
        const metricas = calcularMetricasFornecedorPosRecebimento(fornecedor, oc, leadTimeReal);
        await updateInContext('Fornecedor', fornecedor.id, {
          ...metricas,
          ultima_compra: dados.data_entrega_real,
        });
      }

      if (Array.isArray(oc.itens) && oc.itens.length > 0) {
        for (const item of oc.itens) {
          await createInContext('MovimentacaoEstoque', {
            produto_id: item.produto_id,
            produto_descricao: item.descricao,
            tipo_movimentacao: 'Entrada',
            quantidade: item.quantidade_solicitada,
            data_movimentacao: dados.data_entrega_real,
            documento: `OC-${oc.numero_oc}`,
            motivo: 'Recebimento de Ordem de Compra',
            valor_unitario: item.valor_unitario,
            valor_total: item.valor_total,
            responsavel: usuarioNome,
            observacoes: dados.observacoes,
          });
          if (item.produto_id) {
            const produto = await filterInContext('Produto', { id: item.produto_id });
            if (Array.isArray(produto) && produto.length > 0) {
              const produtoAtual = produto[0];
              await updateInContext('Produto', item.produto_id, {
                estoque_atual: (Number(produtoAtual.estoque_atual) || 0) + (Number(item.quantidade_solicitada) || 0),
              });
            }
          }
        }
      }

      return {
        id,
        leadTimeReal,
        fornecedorNome: oc.fornecedor_nome,
        group_id: oc.group_id,
        empresa_id: oc.empresa_id,
        status_anterior: oc.status,
        nfe: dados.nota_fiscal_entrada,
      };
    },
    onSuccess: async ({ id, leadTimeReal, group_id, empresa_id, status_anterior, nfe }) => {
      await registrarAuditoria({
        acao: 'Edição',
        registro_id: id,
        group_id: group_id || grupoAtual?.id,
        empresa_id: empresa_id || empresaAtual?.id,
        descricao: 'Recebimento registrado',
        dados_anteriores: { status: status_anterior },
        dados_novos: { status: 'Recebida', lead_time_real: leadTimeReal, nota_fiscal_entrada: nfe },
      });
    },
    onError: (error) => {
      toast.error(error?.message || 'Erro ao registrar recebimento');
    },
  });

  const avaliarFornecedorMutation = useMutation({
    mutationFn: async ({ oc, avaliacao }) => {
      if (!podeEditar) throw new Error('Sem permissão para avaliar fornecedores.');
      if (!oc?.group_id || !oc?.empresa_id) {
        throw new Error('Ordem de compra sem contexto de grupo/empresa — operação bloqueada.');
      }
      const notaMedia =
        (Number(avaliacao.qualidade) +
          Number(avaliacao.prazo) +
          Number(avaliacao.preco) +
          Number(avaliacao.atendimento)) /
        4;

      await updateInContext('OrdemCompra', oc.id, {
        avaliacao_fornecedor: {
          realizada: true,
          data: new Date().toISOString(),
          nota: notaMedia,
          criterios: {
            qualidade: avaliacao.qualidade,
            prazo: avaliacao.prazo,
            preco: avaliacao.preco,
            atendimento: avaliacao.atendimento,
          },
          comentario: avaliacao.comentario,
        },
      });

      const fornecedor = fornecedores.find((f) => f.id === oc.fornecedor_id);
      if (fornecedor) {
        const novasAvaliacoes = [
          ...(Array.isArray(fornecedor.avaliacoes) ? fornecedor.avaliacoes : []),
          {
            data: new Date().toISOString(),
            nota: notaMedia,
            criterios: {
              qualidade: avaliacao.qualidade,
              prazo: avaliacao.prazo,
              preco: avaliacao.preco,
              atendimento: avaliacao.atendimento,
            },
            ordem_compra_id: oc.id,
            avaliador: usuarioAtual?.email || 'Sistema',
            comentario: avaliacao.comentario,
          },
        ];
        const somaNotas = novasAvaliacoes.reduce((sum, av) => sum + (Number(av.nota) || 0), 0);
        const notaMediaFornecedor = Math.round((somaNotas / novasAvaliacoes.length) * 100) / 100;
        await updateInContext('Fornecedor', fornecedor.id, {
          avaliacoes: novasAvaliacoes,
          nota_media: notaMediaFornecedor,
        });
      }

      return { id: oc.id, notaMedia, fornecedorNome: oc.fornecedor_nome, group_id: oc.group_id, empresa_id: oc.empresa_id };
    },
    onSuccess: async ({ id, notaMedia, group_id, empresa_id }) => {
      await registrarAuditoria({
        acao: 'Edição',
        registro_id: id,
        group_id: group_id || grupoAtual?.id,
        empresa_id: empresa_id || empresaAtual?.id,
        descricao: 'Fornecedor avaliado',
        dados_novos: { nota_media: notaMedia },
      });
    },
    onError: (error) => {
      toast.error(error?.message || 'Erro ao avaliar fornecedor');
    },
  });

  return {
    createMutation,
    updateMutation,
    aprovarMutation,
    enviarFornecedorMutation,
    receberMutation,
    avaliarFornecedorMutation,
    ocSelecionada,
    setOcSelecionada,
    podeCriar,
    podeEditar,
    podeAprovar,
  };
}
