import { toast } from 'sonner';
import { useWindow } from '@/components/lib/useWindow';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import { useUser } from '@/components/lib/UserContext';
import usePermissions from '@/components/lib/usePermissions';
import PedidoFormCompleto from '@/components/comercial/PedidoFormCompleto';

const STATUS_EDITAVEIS = ['Rascunho', 'Aguardando Aprovação', 'Aprovado'];

export function pedidoPermiteEdicaoComercial(pedido) {
  return Boolean(pedido && STATUS_EDITAVEIS.includes(pedido.status));
}

/**
 * Handlers de criação e edição de pedido em janela multitarefa.
 * Fail-closed via usePermissions e idempotência contra duplo clique.
 */
export default function useComercialPedidoWindows({ clientes = [], refetchPedidos } = {}) {
  const { openWindow, closeWindow } = useWindow();
  const { createInContext, updateInContext } = useContextoVisual();
  const { user } = useUser();
  const { canCreate, canEdit, isLoading: loadingPerms } = usePermissions();

  const podeCriar = !loadingPerms && Boolean(canCreate('Comercial', 'Pedido'));
  const podeEditar = !loadingPerms && Boolean(canEdit('Comercial', 'Pedido'));

  const handleCreateNewPedido = (cliente = null) => {
    if (!podeCriar) {
      toast.error('Sem permissão para criar pedidos.');
      return null;
    }
    let pedidoCriado = false;
    const janela = openWindow(
      PedidoFormCompleto,
      {
        clientes,
        windowMode: true,
        onCancel: () => closeWindow(janela),
        pedido: {
          status: 'Rascunho',
          ...(cliente?.id
            ? {
                cliente_id: cliente.id,
                cliente_nome:
                  cliente.nome_fantasia ||
                  cliente.razao_social ||
                  cliente.nome ||
                  cliente.nome_completo ||
                  '',
              }
            : {}),
        },
        onSubmit: async (formData) => {
          if (pedidoCriado) return undefined;
          pedidoCriado = true;
          try {
            const created = await createInContext('Pedido', {
              ...formData,
              vendedor: formData.vendedor || user?.full_name || '',
              vendedor_id: formData.vendedor_id || user?.id || null,
            });
            toast.success('Pedido criado!');
            await refetchPedidos?.();
            return created;
          } catch (error) {
            pedidoCriado = false;
            toast.error(`Erro ao criar pedido: ${error?.message || 'Tente novamente.'}`);
            return undefined;
          }
        },
      },
      { title: 'Novo Pedido', width: 1400, height: 800 }
    );
    return janela;
  };

  const handleEditPedido = (pedido) => {
    if (!podeEditar) {
      toast.error('Sem permissão para editar pedidos.');
      return null;
    }
    if (!pedidoPermiteEdicaoComercial(pedido)) {
      toast.info('Os ajustes deste pedido pertencem à tela operacional de Produção, Entrega ou Retira.');
      return null;
    }
    let atualizacaoEmAndamento = false;
    const windowIdRef = openWindow(
      PedidoFormCompleto,
      {
        pedido,
        clientes,
        windowMode: true,
        onCancel: () => closeWindow(windowIdRef),
        onSubmit: async (formData) => {
          if (atualizacaoEmAndamento) return;
          atualizacaoEmAndamento = true;
          try {
            await updateInContext('Pedido', formData.id, formData);
            toast.success('Pedido atualizado!');
            await refetchPedidos?.();
            if (windowIdRef) closeWindow(windowIdRef);
          } catch (error) {
            atualizacaoEmAndamento = false;
            toast.error(`Erro ao atualizar pedido: ${error?.message || 'Tente novamente.'}`);
          }
        },
      },
      { title: `Editar: ${pedido.numero_pedido || ''}`, width: 1400, height: 800 }
    );
    return windowIdRef;
  };

  return { handleCreateNewPedido, handleEditPedido, podeCriar, podeEditar };
}
