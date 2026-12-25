import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/ui/use-toast";
import { mockCancelarNFe } from "@/components/integracoes/MockIntegracoes";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { sanitizeOnWrite } from "@/components/lib/sanitizeOnWrite";

const EMPTY_FORM = {
  tipo: "NF-e (Saída)", cliente_fornecedor: "", numero: "", serie: "1",
  data_emissao: new Date().toISOString().split('T')[0],
  valor_produtos: 0, valor_total: 0, observacoes: ""
};

/**
 * Hook: estado e mutations para NotasFiscaisTab
 * Multi-tenant (createInContext/updateInContext) + RBAC fail-closed
 */
export default function useNotasFiscaisTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { updateInContext, createInContext, empresaAtual } = useContextoVisual();
  const { hasPermission, isLoading: permissionsLoading } = usePermissions();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedNF, setSelectedNF] = useState(null);
  const [viewingDetails, setViewingDetails] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);

  const resetForm = () => { setFormData(EMPTY_FORM); };

  const createMutation = useMutation({
    mutationFn: (data) => {
      if (permissionsLoading || !hasPermission('Fiscal', 'NotaFiscal', 'criar')) {
        throw new Error('Sem permissão para criar Nota Fiscal.');
      }
      return createInContext('NotaFiscal', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['NotaFiscal'] });
      setIsDialogOpen(false); resetForm();
      toast({ title: "✅ Nota Fiscal criada!" });
    },
    onError: (err) => toast({ title: "Erro ao criar Nota Fiscal", description: err?.message || 'Tente novamente.', variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => {
      if (permissionsLoading || !hasPermission('Fiscal', 'NotaFiscal', 'editar')) {
        throw new Error('Sem permissão para editar Nota Fiscal.');
      }
      return updateInContext('NotaFiscal', id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['NotaFiscal'] });
      setIsDialogOpen(false); setSelectedNF(null); resetForm();
      toast({ title: "✅ Nota Fiscal atualizada!" });
    },
    onError: (err) => toast({ title: "Erro ao atualizar Nota Fiscal", description: err?.message || 'Tente novamente.', variant: "destructive" }),
  });

  const cancelarNFeMutation = useMutation({
    mutationFn: async ({ nfe, motivo }) => {
      if (permissionsLoading || !hasPermission('Fiscal', 'NotaFiscal', 'cancelar')) {
        throw new Error('Sem permissão para cancelar NF-e.');
      }
      const resultado = await mockCancelarNFe({ nfe_id: nfe.id, chave_acesso: nfe.chave_acesso, motivo });
      await updateInContext('NotaFiscal', nfe.id, {
        status: "Cancelada",
        cancelamento: { data_cancelamento: resultado.data_cancelamento, protocolo_cancelamento: resultado.protocolo_cancelamento, motivo, justificativa: motivo, usuario: "Sistema" },
        xml_cancelamento: resultado.xml_cancelamento_url,
        historico: [...(nfe.historico || []), { data_hora: new Date().toISOString(), evento: "NF-e Cancelada (Simulação)", usuario: "Sistema", detalhes: motivo }]
      });
      await createInContext('LogFiscal', {
        empresa_id: nfe.empresa_id || empresaAtual?.id,
        group_id: nfe.group_id || empresaAtual?.group_id || null,
        nfe_id: nfe.id, numero_nfe: nfe.numero, chave_acesso: nfe.chave_acesso,
        data_hora: new Date().toISOString(), acao: "cancelar", provedor: "Mock/Simulação",
        ambiente: nfe.ambiente, status: "sucesso", mensagem: resultado.mensagem_sefaz,
        retorno_recebido: resultado, usuario_nome: "Sistema"
      });
      return resultado;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['NotaFiscal'] });
      queryClient.invalidateQueries({ queryKey: ['notasFiscais'] });
      toast({ title: "✅ NF-e Cancelada (Simulação)" });
    },
    onError: (err) => toast({ title: "Erro ao cancelar NF-e", description: err?.message || 'Tente novamente.', variant: "destructive" }),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = sanitizeOnWrite(formData);
    if (selectedNF) { updateMutation.mutate({ id: selectedNF.id, data: payload }); }
    else { createMutation.mutate(payload); }
  };

  const handleEdit = (nota) => { setSelectedNF(nota); setFormData(nota); setIsDialogOpen(true); };
  const handleCancelarNFe = (nfe) => {
    const motivo = prompt("Digite o motivo do cancelamento:");
    if (!motivo) return;
    if (motivo.length < 15) { toast({ title: "⚠️ Motivo muito curto", description: "O motivo deve ter pelo menos 15 caracteres", variant: "destructive" }); return; }
    cancelarNFeMutation.mutate({ nfe, motivo });
  };

  return {
    isDialogOpen, setIsDialogOpen,
    selectedNF, setSelectedNF,
    viewingDetails, setViewingDetails,
    formData, setFormData,
    createMutation, updateMutation, cancelarNFeMutation,
    handleSubmit, handleEdit, resetForm, handleCancelarNFe,
  };
}
