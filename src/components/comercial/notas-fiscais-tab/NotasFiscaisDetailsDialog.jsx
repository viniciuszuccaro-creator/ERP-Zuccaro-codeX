import React from 'react';
import { Download } from 'lucide-react';

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export function formatarValorNFBRL(valor) {
  const n = typeof valor === 'string' && valor.trim() !== '' ? Number(valor) : valor;
  if (typeof n !== 'number' || !Number.isFinite(n) || n < 0) return '—';
  return brlFormatter.format(n);
}

export function urlDanfeSegura(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export default function NotasFiscaisDetailsDialog({ viewingDetails, setViewingDetails }) {
  if (!viewingDetails) return null;

  const danfeHref = urlDanfeSegura(viewingDetails.danfe_url);
  const badgeCls =
    viewingDetails.status === 'Autorizada'
      ? 'bg-green-600 text-white'
      : viewingDetails.status === 'Cancelada'
        ? 'bg-red-600 text-white'
        : 'bg-yellow-600 text-white';

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-testid="nf-details-dialog"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-2xl rounded-lg bg-white p-6 shadow-xl space-y-4">
        <header className="flex items-center justify-between border-b pb-3">
          <h2 className="text-lg font-semibold">
            Detalhes NF-e {viewingDetails.numero || '—'}/{viewingDetails.serie || '—'}
          </h2>
        </header>

        <div className="grid grid-cols-2 gap-4 py-2">
          <div>
            <p className="text-xs text-slate-600">Cliente/Fornecedor</p>
            <p className="font-semibold">{viewingDetails.cliente_fornecedor || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-600">Status</p>
            <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${badgeCls}`}>
              {viewingDetails.status || '—'}
            </span>
          </div>
          <div>
            <p className="text-xs text-slate-600">Chave de Acesso</p>
            <p className="font-mono text-xs break-all">{viewingDetails.chave_acesso || '-'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-600">Protocolo</p>
            <p className="font-mono text-xs">{viewingDetails.protocolo_autorizacao || '-'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-600">Valor Produtos</p>
            <p data-testid="nf-detail-valor-produtos" className="text-lg font-bold text-green-600">
              {formatarValorNFBRL(viewingDetails.valor_produtos)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-600">Valor Total</p>
            <p data-testid="nf-detail-valor-total" className="text-lg font-bold text-blue-600">
              {formatarValorNFBRL(viewingDetails.valor_total)}
            </p>
          </div>
        </div>

        {viewingDetails.observacoes && (
          <div>
            <p className="text-xs text-slate-600 mb-1">Observações</p>
            <p className="text-sm p-3 bg-slate-50 rounded">{viewingDetails.observacoes}</p>
          </div>
        )}

        <div className="flex gap-2 pt-3 border-t">
          {danfeHref && (
            <button
              type="button"
              data-testid="btn-baixar-danfe"
              onClick={() => window.open(danfeHref, '_blank', 'noopener,noreferrer')}
              className="inline-flex items-center rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Download className="w-4 h-4 mr-2" /> Baixar DANFE
            </button>
          )}
          <button
            type="button"
            data-testid="btn-fechar-detalhes-nf"
            onClick={() => setViewingDetails?.(null)}
            className="inline-flex items-center rounded-md border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
