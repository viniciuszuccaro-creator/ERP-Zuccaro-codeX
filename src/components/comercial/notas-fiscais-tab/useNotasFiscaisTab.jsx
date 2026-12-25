import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui/use-toast';
import { mockCancelarNFe } from '@/components/integracoes/MockIntegracoes';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import { sanitizeOnWrite } from '@/components/lib/sanitizeOnWrite';
import usePermissions from '@/components/lib/usePermissions';

export function getDataHojeSP() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}

export function criarFormInicialNF() {
  return {
    tipo: 'NF-e (Saída)',
    cliente_fornecedor: '',
    numero: '',
    serie: '1',
    data_emissao: getDataHojeSP(),
    valor_produtos: 0,
    valor_total: 0,
    observacoes: '',
  };
}

export function validarMotivoCancelamentoNFe(motivo) {
  const texto = String(motivo ?? '').trim();
  if (texto.length < 15) {
    return { valido: false, erro: 'O motivo deve ter pelo menos 15 caracteres válidos.' };
  }
  return { valido: true, motivo: texto, erro: null };
}

/**
 * Hook de estado e mutations para NotasFiscaisTab.
 * Substitui useRLS por useContextoVisual (createInContext/updateInContext) e aplica RBAC fail-closed.
 */
export default function useNotasFiscaisTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { empresaAtual, grupoAtual, updateInContext, createInContext } = useContextoVisual();
  const { hasPermission, canCreate, canEdit, canCancel, isLoading: loadingPerms, user } = usePermissions();

  const podeCriar =
    !loadingPerms && Boolean(hasPermission('Fiscal', 'nfe', 'criar') || canCreate('Fiscal', 'nfe'));
  const podeEditar =
    !loadingPerms && Boolean(hasPermission('Fiscal', 'nfe', 'editar') || canEdit('Fiscal', 'nfe'));
  const podeCancelar =
    !loadingPerms && Boolean(hasPermission('Fiscal', 'nfe', 'cancelar') || canCancel('Fiscal', 'nfe'));

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedNF, setSelectedNF] = useState(null);
  const [viewingDetails, setViewingDetails] = useState(null);
  const [formData, setFormData] = useState(criarFormInicialNF);

  const resetForm = () => {
    setFormData(criarFormInicialNF());
  };

  const createMutation = useMutation({
    mutationFn: async (data) => {
      if (!podeCriar) throw new Error('Sem permissão para criar Nota Fiscal.');
      return createInContext('NotaFiscal', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['NotaFiscal'] });
      setIsDialogOpen(false);
      resetForm();
      toast({ title: 'Nota Fiscal criada!' });
    },
    onError: (err) =>
      toast({
        title: 'Erro ao criar Nota Fiscal',
        description: err?.message || 'Tente novamente.',
        variant: 'destructive',
      }),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      if (!podeEditar) throw new Error('Sem permissão para editar Nota Fiscal.');
      return updateInContext('NotaFiscal', id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['NotaFiscal'] });
      setIsDialogOpen(false);
      setSelectedNF(null);
      resetForm();
      toast({ title: 'Nota Fiscal atualizada!' });
    },
    onError: (err) =>
      toast({
        title: 'Erro ao atualizar Nota Fiscal',
        description: err?.message || 'Tente novamente.',
        variant: 'destructive',
      }),
  });

  const cancelarNFeMutation = useMutation({
    mutationFn: async ({ nfe, motivo }) => {
      if (!podeCancelar) {
        throw new Error('Sem permissão para cancelar NF-e.');
      }
      if (nfe?.status === 'Cancelada') {
        throw new Error('Esta NF-e já está cancelada.');
      }
      const checkMotivo = validarMotivoCancelamentoNFe(motivo);
      if (!checkMotivo.valido) {
        throw new Error(checkMotivo.erro);
      }

      const usuarioNome = user?.full_name || user?.email || 'Sistema';
      const resultado = await mockCancelarNFe({
        nfe_id: nfe.id,
        chave_acesso: nfe.chave_acesso,
        motivo: checkMotivo.motivo,
      });

      await updateInContext('NotaFiscal', nfe.id, {
        status: 'Cancelada',
        cancelamento: {
          data_cancelamento: resultado.data_cancelamento,
          protocolo_cancelamento: resultado.protocolo_cancelamento,
          motivo: checkMotivo.motivo,
          justificativa: checkMotivo.motivo,
          usuario: usuarioNome,
        },
        xml_cancelamento: resultado.xml_cancelamento_url,
        historico: [
          ...(Array.isArray(nfe.historico) ? nfe.historico : []),
          {
            data_hora: new Date().toISOString(),
            evento: 'NF-e Cancelada (Simulação)',
            usuario: usuarioNome,
            detalhes: checkMotivo.motivo,
          },
        ],
      });

      await createInContext('LogFiscal', {
        empresa_id: nfe.empresa_id || empresaAtual?.id || null,
        group_id: nfe.group_id || empresaAtual?.group_id || grupoAtual?.id || null,
        nfe_id: nfe.id,
        numero_nfe: nfe.numero,
        chave_acesso: nfe.chave_acesso,
        data_hora: new Date().toISOString(),
        acao: 'cancelar',
        provedor: 'Mock/Simulação',
        ambiente: nfe.ambiente,
        status: 'sucesso',
        mensagem: resultado.mensagem_sefaz,
        retorno_recebido: resultado,
        usuario_nome: usuarioNome,
      });

      return resultado;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['NotaFiscal'] });
      queryClient.invalidateQueries({ queryKey: ['notasFiscais'] });
      toast({ title: 'NF-e Cancelada (Simulação)' });
    },
    onError: (err) =>
      toast({
        title: 'Erro ao cancelar NF-e',
        description: err?.message || 'Tente novamente.',
        variant: 'destructive',
      }),
  });

  const handleSubmit = (e) => {
    e?.preventDefault?.();
    const payload = sanitizeOnWrite(formData);
    if (selectedNF) {
      if (!podeEditar) {
        toast({ title: 'Sem permissão para editar Nota Fiscal', variant: 'destructive' });
        return;
      }
      updateMutation.mutate({ id: selectedNF.id, data: payload });
    } else {
      if (!podeCriar) {
        toast({ title: 'Sem permissão para criar Nota Fiscal', variant: 'destructive' });
        return;
      }
      createMutation.mutate(payload);
    }
  };

  const handleEdit = (nota) => {
    if (!podeEditar) {
      toast({ title: 'Sem permissão para editar Nota Fiscal', variant: 'destructive' });
      return;
    }
    setSelectedNF(nota);
    setFormData(nota);
    setIsDialogOpen(true);
  };

  const handleCancelarNFe = (nfe) => {
    if (!podeCancelar) {
      toast({ title: 'Sem permissão para cancelar NF-e', variant: 'destructive' });
      return;
    }
    const motivo = window.prompt('Digite o motivo do cancelamento:');
    if (!motivo) return;
    const check = validarMotivoCancelamentoNFe(motivo);
    if (!check.valido) {
      toast({
        title: 'Motivo muito curto',
        description: check.erro,
        variant: 'destructive',
      });
      return;
    }
    cancelarNFeMutation.mutate({ nfe, motivo: check.motivo });
  };

  return {
    isDialogOpen,
    setIsDialogOpen,
    selectedNF,
    setSelectedNF,
    viewingDetails,
    setViewingDetails,
    formData,
    setFormData,
    createMutation,
    updateMutation,
    cancelarNFeMutation,
    handleSubmit,
    handleEdit,
    resetForm,
    handleCancelarNFe,
    podeCriar,
    podeEditar,
    podeCancelar,
  };
}
