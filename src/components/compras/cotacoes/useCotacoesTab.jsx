import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui/use-toast';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';

const spIsoFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' });

export function criarFormCotacaoInicial() {
  return {
    descricao: '',
    data_limite_resposta: '',
    itens: [{ produto_descricao: '', quantidade: 0, unidade: 'UN', observacoes: '' }],
    fornecedores_selecionados: [],
    observacoes_gerais: '',
  };
}

export function getStatusColorCotacao(status) {
  const cores = {
    'Aguardando Propostas': 'bg-yellow-100 text-yellow-700 border-yellow-300',
    'Em Análise': 'bg-blue-100 text-blue-700 border-blue-300',
    Aprovada: 'bg-green-100 text-green-700 border-green-300',
    'OC Gerada': 'bg-purple-100 text-purple-700 border-purple-300',
    Cancelada: 'bg-red-100 text-red-700 border-red-300',
  };
  return cores[status] || 'bg-slate-100 text-slate-700';
}

export default function useCotacoesTab({ cotacoes = [], setCotacoes } = {}) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [comparativoModal, setComparativoModal] = useState(null);
  const [formCotacao, setFormCotacao] = useState(criarFormCotacaoInicial);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { createInContext, grupoAtual, empresaAtual } = useContextoVisual();
  const { canCreate, hasPermission, isLoading: loadingPerms, user } = usePermissions();

  const groupId = grupoAtual?.id || empresaAtual?.group_id || null;
  const empresaId = empresaAtual?.id || null;
  const podeCriarCotacao = !loadingPerms && Boolean(canCreate('Compras'));
  const podeGerarOC =
    !loadingPerms && Boolean(hasPermission('Compras', 'Cotacao', 'gerar_oc') || canCreate('Compras'));

  const registrarAuditoria = async ({ acao, entidade, descricao, dados_novos }) => {
    try {
      await base44.entities.AuditLog.create({
        usuario: user?.full_name || user?.email || 'Sistema',
        usuario_id: user?.id || null,
        acao,
        modulo: 'Compras',
        tipo_auditoria: 'entidade',
        entidade,
        descricao,
        empresa_id: empresaId,
        group_id: groupId,
        dados_novos,
        data_hora: new Date().toISOString(),
      });
    } catch (auditErr) {
      console.error('[cotacoes] falha ao auditar:', auditErr);
    }
  };

  const criarCotacaoMutation = useMutation({
    mutationFn: async (data) => {
      if (!podeCriarCotacao) {
        throw new Error('Sem permissão para criar cotações.');
      }
      if (!groupId && !empresaId) {
        throw new Error('Contexto de Grupo/Empresa obrigatório.');
      }
      const listaAtual = Array.isArray(cotacoes) ? cotacoes : [];
      const novaCotacao = {
        id: Date.now().toString(),
        numero_cotacao: `COT-${String(listaAtual.length + 1).padStart(3, '0')}`,
        descricao: data.descricao,
        data_criacao: spIsoFmt.format(new Date()),
        data_limite: data.data_limite_resposta,
        status: 'Aguardando Propostas',
        fornecedores_convidados: (data.fornecedores_selecionados || []).length,
        propostas_recebidas: 0,
        itens: data.itens || [],
        propostas: [],
        ...(groupId ? { group_id: groupId } : {}),
        ...(empresaId ? { empresa_id: empresaId } : {}),
      };
      setCotacoes?.([novaCotacao, ...listaAtual]);
      await registrarAuditoria({
        acao: 'Criação',
        entidade: 'Cotacao',
        descricao: `Cotação criada: ${novaCotacao.numero_cotacao}`,
        dados_novos: novaCotacao,
      });
      return novaCotacao;
    },
    onSuccess: () => {
      setDialogOpen(false);
      setFormCotacao(criarFormCotacaoInicial());
      toast({ title: 'Cotação Criada!', description: 'Cotação criada e enviada aos fornecedores' });
    },
    onError: (err) => {
      toast({ title: 'Erro ao criar cotação', description: err?.message || 'Tente novamente.', variant: 'destructive' });
    },
  });

  const gerarOrdemCompraMutation = useMutation({
    mutationFn: async (proposta) => {
      if (!podeGerarOC) {
        throw new Error('Sem permissão para gerar ordem de compra.');
      }
      if (!groupId && !empresaId) {
        throw new Error('Contexto de Grupo/Empresa obrigatório.');
      }
      const result = await createInContext('OrdemCompra', {
        fornecedor_id: proposta.fornecedor_id,
        fornecedor_nome: proposta.fornecedor_nome,
        data_solicitacao: spIsoFmt.format(new Date()),
        valor_total: proposta.valor_total,
        status: 'Aprovada',
        itens: (proposta.itens || []).map((item) => ({
          descricao: item.produto_descricao,
          quantidade_solicitada: item.quantidade || 1,
          valor_unitario: item.preco_unitario,
          valor_total: item.valor_total,
        })),
        condicao_pagamento: proposta.forma_pagamento,
        prazo_entrega_acordado: proposta.prazo_entrega,
      });
      await registrarAuditoria({
        acao: 'Criação',
        entidade: 'OrdemCompra',
        descricao: `OC gerada de cotação para ${proposta.fornecedor_nome}`,
        dados_novos: { fornecedor: proposta.fornecedor_nome, valor: proposta.valor_total },
      });
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ordensCompra'] });
      setComparativoModal(null);
      toast({ title: 'Ordem de Compra Gerada!', description: 'OC criada com sucesso a partir da cotação' });
    },
    onError: (err) => {
      toast({ title: 'Erro ao gerar OC', description: err?.message || 'Tente novamente.', variant: 'destructive' });
    },
  });

  const resetForm = () => setFormCotacao(criarFormCotacaoInicial());

  const adicionarItem = () =>
    setFormCotacao((prev) => ({
      ...prev,
      itens: [...prev.itens, { produto_descricao: '', quantidade: 0, unidade: 'UN', observacoes: '' }],
    }));

  const removerItem = (index) =>
    setFormCotacao((prev) => ({
      ...prev,
      itens: prev.itens.filter((_, i) => i !== index),
    }));

  const toggleFornecedor = (fornecedorId) =>
    setFormCotacao((prev) => {
      const selecionados = prev.fornecedores_selecionados.includes(fornecedorId)
        ? prev.fornecedores_selecionados.filter((id) => id !== fornecedorId)
        : [...prev.fornecedores_selecionados, fornecedorId];
      return { ...prev, fornecedores_selecionados: selecionados };
    });

  const handleSubmit = (e) => {
    e?.preventDefault?.();
    if (!podeCriarCotacao) {
      toast({ title: 'Sem permissão para criar cotações.', variant: 'destructive' });
      return;
    }
    criarCotacaoMutation.mutate(formCotacao);
  };

  return {
    dialogOpen,
    setDialogOpen,
    comparativoModal,
    setComparativoModal,
    formCotacao,
    setFormCotacao,
    criarCotacaoMutation,
    gerarOrdemCompraMutation,
    resetForm,
    adicionarItem,
    removerItem,
    toggleFornecedor,
    handleSubmit,
    getStatusColor: getStatusColorCotacao,
    podeCriarCotacao,
    podeGerarOC,
  };
}
