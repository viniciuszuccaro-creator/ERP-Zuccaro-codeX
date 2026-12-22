// Linha de item da grade de negociação da Central 360 (recuperado do Base44: ItemNegociacaoLinha.jsx).
// Reutiliza formatCentral360Money, aplica tema azul-claro, inclusão via Enter e limite fail-closed de desconto.
import React from 'react';
import { Trash2 } from 'lucide-react';
import { formatCentral360Money } from './centralCliente360Money';

const INPUT_CLS = 'w-full rounded-md border border-sky-200 bg-white px-2 py-1 text-xs text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:bg-slate-50 disabled:text-slate-500';

export default function ItemNegociacaoLinha({
  item = {},
  editavel = false,
  permiteDesconto = false,
  limiteDescontoSemAprovacao = null,
  alterar,
  incluir,
  remover,
}) {
  const maxDesconto = permiteDesconto
    ? 100
    : (Number.isFinite(limiteDescontoSemAprovacao) ? Math.max(0, Number(limiteDescontoSemAprovacao)) : 0);

  const badgeTipo = item?.tipo === 'fabricacao' ? 'FAB' : item?.tipo === 'servico' ? 'SER' : 'REV';

  return (
    <div
      data-item-linha={item?.id}
      className="grid grid-cols-[1fr_70px_64px_100px_70px_100px_32px] gap-2 px-3 py-1.5 border-b border-sky-100 items-center text-xs hover:bg-sky-50/40"
    >
      <div className="flex items-center gap-1.5 min-w-0">
        <span className="shrink-0 rounded bg-sky-100 text-sky-800 px-1.5 py-0.5 text-[10px] font-semibold">
          {badgeTipo}
        </span>
        {editavel ? (
          <input
            aria-label="Descrição do item"
            data-campo="descricao"
            className={INPUT_CLS}
            value={item?.descricao || ''}
            placeholder="Descrição do item"
            onChange={(e) => alterar?.(item.id, 'descricao', e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') incluir?.(); }}
          />
        ) : (
          <span className="truncate text-slate-800" title={item?.descricao}>{item?.descricao}</span>
        )}
      </div>

      {editavel ? (
        <>
          <input
            aria-label="Quantidade"
            data-campo="quantidade"
            type="number"
            min="0"
            className={INPUT_CLS}
            value={item?.quantidade ?? 0}
            onChange={(e) => alterar?.(item.id, 'quantidade', e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') incluir?.(); }}
          />
          <input
            aria-label="Unidade"
            data-campo="unidade"
            className={INPUT_CLS}
            value={item?.unidade || 'UN'}
            onChange={(e) => alterar?.(item.id, 'unidade', e.target.value)}
          />
          <input
            aria-label="Valor unitário"
            data-campo="valor_unitario"
            type="number"
            min="0"
            step="0.01"
            className={INPUT_CLS}
            value={item?.valor_unitario ?? 0}
            onChange={(e) => alterar?.(item.id, 'valor_unitario', e.target.value)}
          />
          <input
            aria-label="Desconto percentual"
            data-campo="desconto_percentual"
            type="number"
            min="0"
            max={maxDesconto}
            step="0.01"
            disabled={maxDesconto <= 0}
            className={INPUT_CLS}
            value={item?.desconto_percentual ?? 0}
            title={permiteDesconto
              ? 'Desconto do item'
              : maxDesconto > 0
                ? `Limite sem aprovação: ${maxDesconto}%`
                : 'Desconto não autorizado para este perfil'}
            onChange={(e) => {
              const lim = Math.max(0, Math.min(maxDesconto, Number(e.target.value) || 0));
              alterar?.(item.id, 'desconto_percentual', lim);
            }}
          />
        </>
      ) : (
        <>
          <span>{item?.quantidade ?? 0}</span>
          <span>{item?.unidade || 'UN'}</span>
          <span>{formatCentral360Money(item?.valor_unitario || 0)}</span>
          <span>{item?.desconto_percentual ?? 0}%</span>
        </>
      )}

      <span data-testid={`item-total-${item?.id}`} className="text-right font-semibold text-slate-900">
        {formatCentral360Money(item?.valor_total || 0)}
      </span>

      {editavel ? (
        <button
          type="button"
          data-remover-item={item?.id}
          onClick={() => remover?.(item.id)}
          className="text-slate-400 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded"
          title="Remover item"
          aria-label={`Remover ${item?.descricao || 'item'}`}
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden />
        </button>
      ) : <span />}
    </div>
  );
}
