import React from 'react';
import { Send, Download } from 'lucide-react';
import { toast } from 'sonner';
import { formatarBRLCNAB } from './RemessaTab';

export default function RemessaDialog({
  open = false,
  onOpenChange,
  bancos = [],
  bancoSelecionado = '',
  setBancoSelecionado,
  titulosSelecionados = [],
  valorTotalSelecionado = 0,
  onConfirmar,
  isPending = false,
  contextoValido = false,
  podeGerarRemessa = false,
}) {
  if (!open) return null;

  const bloqueado = !contextoValido || !podeGerarRemessa || Boolean(isPending);

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-testid="remessa-dialog"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl space-y-4">
        <header>
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Send className="w-5 h-5 text-blue-600" />
            Gerar Arquivo de Remessa
          </h2>
        </header>

        <div className="rounded-lg bg-blue-50 p-4 grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-slate-600">Títulos Selecionados:</p>
            <p className="font-bold text-lg">{titulosSelecionados.length}</p>
          </div>
          <div>
            <p className="text-slate-600">Valor Total:</p>
            <p data-testid="dialog-remessa-valor" className="font-bold text-lg text-blue-600">
              {formatarBRLCNAB(valorTotalSelecionado)}
            </p>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="select-banco-remessa">
            Banco *
          </label>
          <select
            id="select-banco-remessa"
            data-testid="select-banco-remessa"
            value={bancoSelecionado}
            onChange={(e) => setBancoSelecionado?.(e.target.value)}
            disabled={bloqueado}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
          >
            <option value="">Selecione o banco...</option>
            {bancos.map((banco) => (
              <option key={banco.id} value={banco.id}>
                {banco.codigo} - {banco.nome}
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t">
          <button
            type="button"
            data-testid="btn-cancelar-remessa-dialog"
            onClick={() => onOpenChange?.(false)}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            data-testid="btn-confirmar-remessa-dialog"
            data-action="Financeiro.Remessa.gerar"
            data-sensitive="true"
            disabled={bloqueado}
            onClick={() => {
              if (bloqueado) return;
              if (!bancoSelecionado) {
                toast.error('Selecione um banco');
                return;
              }
              onConfirmar?.();
            }}
            className="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4 mr-2" />
            {isPending ? 'Gerando...' : 'Gerar e Baixar'}
          </button>
        </div>
      </div>
    </div>
  );
}
