// Diálogo para reaproveitar itens de pedido anterior na Central 360
// (recuperado do Base44: ImportarItensDialog.jsx).
// Recebe lista já filtrada no escopo (grupo/empresa/cliente); erro nunca vira lista vazia.
import React from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatCentral360Money } from './centralCliente360Money';

const totalItens = (pedido) =>
  (pedido?.itens_revenda?.length || 0)
  + (pedido?.itens_armado_padrao?.length || 0)
  + (pedido?.itens_corte_dobra?.length || 0);

const dataCurta = (valor) => {
  if (!valor) return '—';
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? String(valor) : d.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
};

export default function ImportarItensDialog({
  aberto = false,
  onOpenChange,
  pedidos = [],
  carregando = false,
  erro = '',
  importando = false,
  onImportar,
}) {
  const lista = Array.isArray(pedidos) ? pedidos : [];

  return (
    <Dialog open={Boolean(aberto)} onOpenChange={onOpenChange}>
      <DialogContent className="w-full max-w-2xl border-sky-200 bg-white" data-testid="importar-itens-dialog">
        <DialogHeader>
          <DialogTitle className="text-slate-900">Importar itens de pedido anterior</DialogTitle>
          <DialogDescription className="text-slate-600">
            Os itens entram como base da negociação e o preço é recalculado pelo cadastro oficial de Produto.
            Desconto, estoque, limite e condição são revalidados no fechamento.
          </DialogDescription>
        </DialogHeader>

        <div className="w-full max-h-80 overflow-auto rounded-md border border-sky-200 divide-y divide-slate-100">
          {carregando && (
            <p data-testid="importar-itens-carregando" className="px-3 py-4 text-center text-xs text-slate-600">
              Carregando pedidos…
            </p>
          )}
          {!carregando && Boolean(erro) && (
            <p role="alert" data-testid="importar-itens-erro" className="px-3 py-4 text-center text-xs font-medium text-red-700 bg-red-50">
              {erro}
            </p>
          )}
          {!carregando && !erro && !lista.length && (
            <p data-testid="importar-itens-vazio" className="px-3 py-4 text-center text-xs text-slate-500">
              Nenhum pedido anterior deste cliente.
            </p>
          )}
          {!carregando && !erro && lista.map((pedido) => (
            <button
              key={pedido.id}
              type="button"
              data-pedido-id={pedido.id}
              disabled={Boolean(importando)}
              onClick={() => !importando && onImportar?.(pedido)}
              className="w-full flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-left text-xs transition-colors hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-60"
            >
              <span className="font-semibold text-sky-700">{pedido.numero_pedido || 'Sem número'}</span>
              <span className="text-slate-500">{dataCurta(pedido.data_pedido || pedido.created_date)}</span>
              <span className="text-slate-500">{totalItens(pedido)} item(ns)</span>
              <span className="text-slate-500">{pedido.status || '—'}</span>
              <span className="ml-auto font-semibold text-slate-800">{formatCentral360Money(pedido.valor_total || 0)}</span>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
