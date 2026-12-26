import React, { useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import useContextoVisual from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CheckCircle2, Package, Truck, Lock } from 'lucide-react';
import { toast } from 'sonner';
import TimelineEntregaVisual from '@/components/logistica/TimelineEntregaVisual';
import IAPrevisaoEntrega from '@/components/logistica/IAPrevisaoEntrega';
import ComprovanteDigital from '@/components/expedicao/ComprovanteDigital';

function formatarMoedaBRL(valor) {
  const num = Number(valor);
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
    Number.isFinite(num) ? num : 0
  );
}

/**
 * Dialog de detalhes da entrega extraído de PedidosEntregaTab
 */
export default function PedidosEntregaDetalhesDialog({
  open = false,
  onOpenChange,
  entregaSelecionada,
  permissoes = {},
  entregas = [],
  permitidoOverride,
}) {
  const queryClient = useQueryClient();
  const { updateInContext, empresaAtual, grupoAtual } = useContextoVisual();
  const { canEdit, isLoading: loadingPerm } = usePermissions();
  const emConfirmacaoRef = useRef(false);

  const permitido =
    typeof permitidoOverride === 'boolean'
      ? permitidoOverride
      : !loadingPerm && canEdit('Comercial');

  const pedido = entregaSelecionada?.pedido;
  const entrega = entregaSelecionada?.entrega;

  const escopoValido = Boolean(
    pedido?.id &&
      (!grupoAtual?.id || !pedido.group_id || String(pedido.group_id) === String(grupoAtual.id)) &&
      (!empresaAtual?.id || !pedido.empresa_id || String(pedido.empresa_id) === String(empresaAtual.id))
  );

  const atualizarStatusMutation = useMutation({
    mutationFn: async ({ pedidoId, novoStatus }) => {
      if (!permitido) throw new Error('Sem permissão para alterar o status do pedido.');
      if (!escopoValido) throw new Error('Pedido fora do escopo Grupo/Empresa ativo.');
      return updateInContext('Pedido', pedidoId, { status: novoStatus });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pedidos'] });
    },
    onError: (e) => toast.error(e?.message || 'Erro ao atualizar status do pedido'),
  });

  const handleConfirmarEntrega = async () => {
    if (!pedido || emConfirmacaoRef.current || atualizarStatusMutation.isPending) return;
    if (!permitido || !permissoes?.podeConfirmarEntrega) {
      toast.error('Sem permissão para confirmar entrega.');
      return;
    }
    if (!escopoValido) {
      toast.error('Pedido fora do escopo Grupo/Empresa ativo.');
      return;
    }

    emConfirmacaoRef.current = true;
    try {
      if (Array.isArray(pedido.itens_revenda) && pedido.itens_revenda.length > 0) {
        await base44.functions.invoke('applyOrderStockMovements', { pedido });
      }
      atualizarStatusMutation.mutate(
        { pedidoId: pedido.id, novoStatus: 'Entregue' },
        {
          onSuccess: () => {
            toast.success('✅ Entrega confirmada e estoque baixado automaticamente!');
            onOpenChange?.(false);
          },
        }
      );
    } catch (e) {
      toast.error('Erro ao baixar estoque: ' + (e?.message || ''));
    } finally {
      emConfirmacaoRef.current = false;
    }
  };

  if (!entregaSelecionada || !pedido) return null;

  const listaEntregas = Array.isArray(entregas) ? entregas : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-auto" data-testid="pedidos-entrega-detalhes-dialog">
        <DialogHeader>
          <DialogTitle>🚚 Detalhes da Entrega - {pedido.numero_pedido}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <TimelineEntregaVisual pedido={pedido} entrega={entrega} />

          <Card className="bg-slate-50">
            <CardContent className="p-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-600">Cliente</p>
                  <p className="font-semibold">{pedido.cliente_nome || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600">Valor Total</p>
                  <p className="font-bold text-green-600" data-testid="entrega-valor-total">
                    {formatarMoedaBRL(pedido.valor_total)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-600">Endereço</p>
                  <p className="text-sm">
                    {pedido.endereco_entrega_principal?.logradouro || '-'},{' '}
                    {pedido.endereco_entrega_principal?.numero || 'S/N'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-600">Status Atual</p>
                  <Badge className="mt-1">{pedido.status}</Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-blue-50">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                🤖 Ações Automáticas de Entrega
              </CardTitle>
              <p className="text-sm text-slate-600">Clique para atualizar o status automaticamente</p>
            </CardHeader>
            <CardContent className="space-y-3">
              {!permitido && (
                <div className="flex items-center gap-2 text-xs text-red-700 bg-red-50 p-2 rounded border border-red-200" data-testid="entrega-rbac-bloqueado">
                  <Lock className="w-4 h-4" />
                  Permissão de edição comercial necessária para alterar o status.
                </div>
              )}

              {(pedido.status === 'Aprovado' || pedido.status === 'Pronto para Faturar') && (
                <button
                  type="button"
                  data-testid="btn-iniciar-expedicao"
                  disabled={!permitido || !escopoValido || atualizarStatusMutation.isPending}
                  onClick={() => {
                    atualizarStatusMutation.mutate(
                      { pedidoId: pedido.id, novoStatus: 'Em Expedição' },
                      {
                        onSuccess: () => {
                          onOpenChange?.(false);
                          toast.success('📦 Pedido enviado para expedição!');
                        },
                      }
                    );
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-orange-600 hover:bg-orange-700 disabled:opacity-50 w-full py-2.5 px-4 text-sm font-medium text-white"
                >
                  <Package className="w-4 h-4" /> 📦 Iniciar Separação/Expedição
                </button>
              )}

              {(pedido.status === 'Em Expedição' || pedido.status === 'Faturado') && (
                <button
                  type="button"
                  data-testid="btn-confirmar-saida"
                  disabled={!permitido || !escopoValido || atualizarStatusMutation.isPending}
                  onClick={() => {
                    atualizarStatusMutation.mutate(
                      { pedidoId: pedido.id, novoStatus: 'Em Trânsito' },
                      {
                        onSuccess: () => {
                          onOpenChange?.(false);
                          toast.success('🚚 Pedido saiu para entrega!');
                        },
                      }
                    );
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-purple-600 hover:bg-purple-700 disabled:opacity-50 w-full py-2.5 px-4 text-sm font-medium text-white"
                >
                  <Truck className="w-4 h-4" /> 🚚 Confirmar Saída do Veículo
                </button>
              )}

              {pedido.status === 'Em Trânsito' && permissoes?.podeConfirmarEntrega && (
                <button
                  type="button"
                  data-testid="btn-confirmar-entrega"
                  disabled={!permitido || !escopoValido || atualizarStatusMutation.isPending}
                  onClick={handleConfirmarEntrega}
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-green-600 hover:bg-green-700 disabled:opacity-50 w-full py-2.5 px-4 text-sm font-medium text-white"
                >
                  <CheckCircle2 className="w-4 h-4" /> ✅ Confirmar Entrega (Baixa Estoque Automática)
                </button>
              )}

              {pedido.status === 'Entregue' && (
                <div className="bg-green-100 border border-green-300 rounded-lg p-4 text-center">
                  <CheckCircle2 className="w-8 h-8 text-green-600 mx-auto mb-2" />
                  <p className="font-semibold text-green-800">Pedido já foi entregue!</p>
                  <p className="text-sm text-green-700">Estoque baixado automaticamente.</p>
                </div>
              )}
            </CardContent>
          </Card>

          <IAPrevisaoEntrega
            pedido={pedido}
            historico={listaEntregas.filter((e) => e.status === 'Entregue').slice(0, 10)}
          />

          {entrega?.comprovante_entrega && (
            <Card className="border-green-300 bg-green-50">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-green-600" /> Comprovante de Entrega
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ComprovanteDigital entrega={entrega} readOnly windowMode />
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
