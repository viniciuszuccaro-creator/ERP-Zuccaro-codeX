import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent } from '@/components/ui/card';
import { CheckCircle2, AlertCircle } from 'lucide-react';

function formatarMoedaBRL(valor) {
  const num = Number(valor);
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
    Number.isFinite(num) ? num : 0
  );
}

export default function RetiradaConfirmDialog({
  detalhesOpen = false,
  setDetalhesOpen,
  pedidoSelecionado,
  nomeRecebedor = '',
  setNomeRecebedor,
  docRecebedor = '',
  setDocRecebedor,
  observacoes = '',
  setObservacoes,
  handleConfirmarRetirada,
  confirmarRetiradaMutation = { isPending: false },
  permitido = true,
}) {
  const podeConfirmar =
    permitido &&
    Boolean(String(nomeRecebedor || '').trim()) &&
    !confirmarRetiradaMutation?.isPending;

  return (
    <Dialog open={detalhesOpen} onOpenChange={setDetalhesOpen}>
      <DialogContent className="max-w-2xl" data-testid="retirada-confirm-dialog">
        <DialogHeader>
          <DialogTitle>📦 Confirmar Retirada - {pedidoSelecionado?.numero_pedido}</DialogTitle>
        </DialogHeader>
        {pedidoSelecionado && (
          <div className="space-y-4">
            <Card className="bg-blue-50">
              <CardContent className="p-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-slate-600">Cliente</p>
                    <p className="font-semibold">{pedidoSelecionado.cliente_nome || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-600">Valor Total</p>
                    <p className="font-bold text-green-600" data-testid="retirada-valor-total">
                      {formatarMoedaBRL(pedidoSelecionado.valor_total)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <div className="space-y-3">
              <div>
                <label htmlFor="retirada-nome" className="block text-sm font-medium text-slate-700">
                  Nome de Quem Retirou *
                </label>
                <input
                  id="retirada-nome"
                  type="text"
                  data-testid="retirada-input-nome"
                  value={nomeRecebedor}
                  onChange={(e) => setNomeRecebedor?.(e.target.value)}
                  placeholder="Nome completo"
                  className="mt-1 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="retirada-doc" className="block text-sm font-medium text-slate-700">
                  CPF/RG de Quem Retirou
                </label>
                <input
                  id="retirada-doc"
                  type="text"
                  data-testid="retirada-input-doc"
                  value={docRecebedor}
                  onChange={(e) => setDocRecebedor?.(e.target.value)}
                  placeholder="Documento"
                  className="mt-1 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="retirada-obs" className="block text-sm font-medium text-slate-700">
                  Observações da Retirada
                </label>
                <textarea
                  id="retirada-obs"
                  data-testid="retirada-input-obs"
                  value={observacoes}
                  onChange={(e) => setObservacoes?.(e.target.value)}
                  placeholder="Ex: Retirado pessoalmente pelo responsável..."
                  rows={3}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white p-3 text-sm"
                />
              </div>
            </div>
            <div className="bg-orange-50 border border-orange-300 rounded-lg p-3">
              <div className="flex items-start gap-2 text-orange-800 text-sm">
                <AlertCircle className="w-5 h-5 mt-0.5" />
                <div>
                  <p className="font-semibold">Atenção:</p>
                  <p>
                    Ao confirmar a retirada, o estoque será baixado automaticamente e não poderá ser desfeito.
                  </p>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t">
              <button
                type="button"
                data-testid="btn-cancelar-retirada"
                onClick={() => setDetalhesOpen?.(false)}
                className="inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                data-testid="btn-confirmar-retirada"
                onClick={() => handleConfirmarRetirada?.()}
                disabled={!podeConfirmar}
                className="inline-flex items-center gap-2 rounded-md bg-green-600 hover:bg-green-700 disabled:opacity-50 px-4 py-2 text-sm font-medium text-white"
              >
                <CheckCircle2 className="w-4 h-4" />
                {confirmarRetiradaMutation?.isPending ? 'Confirmando...' : 'Confirmar Retirada'}
              </button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
