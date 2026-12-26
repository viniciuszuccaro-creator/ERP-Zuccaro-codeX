import React from 'react';
import { Building2, DollarSign, Percent } from 'lucide-react';

export function parsePercentualRateio(raw) {
  const txt = String(raw ?? '').trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(txt)) return null;
  const n = Number(txt);
  if (!Number.isFinite(n) || n < 0 || n > 100) return null;
  return n;
}

const INPUT_CLS =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:bg-slate-100 disabled:cursor-not-allowed';

/**
 * Cartão de distribuição de percentual e valor por empresa no rateio multiempresa.
 * Fail-closed: sem `podeEditar=true`, alteração de percentual fica bloqueada.
 */
export default function RateioDistribuicaoCard({ dist = {}, onPercentualChange, podeEditar = false }) {
  return (
    <div data-testid={`rateio-card-${dist.empresa_id ?? 'sem-id'}`} className="rounded-lg border bg-slate-50 p-4">
      <div className="grid grid-cols-4 gap-4 items-center">
        <div className="col-span-2 flex items-center gap-2">
          <Building2 className="w-5 h-5 text-purple-600" />
          <span className="font-semibold">{dist.empresa_nome || '—'}</span>
        </div>
        <div>
          <label className="block text-xs text-slate-600" htmlFor={`pct-${dist.empresa_id}`}>
            Percentual %
          </label>
          <div className="relative mt-1">
            <input
              id={`pct-${dist.empresa_id}`}
              data-testid={`input-rateio-pct-${dist.empresa_id}`}
              type="number"
              step="0.01"
              min="0"
              max="100"
              disabled={!podeEditar}
              value={dist.percentual ?? 0}
              onChange={(e) => {
                const parsed = parsePercentualRateio(e.target.value);
                if (parsed === null) return;
                onPercentualChange?.(dist.empresa_id, parsed);
              }}
              className={`${INPUT_CLS} pr-8`}
            />
            <Percent className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          </div>
        </div>
        <div>
          <label className="block text-xs text-slate-600" htmlFor={`val-${dist.empresa_id}`}>
            Valor R$
          </label>
          <div className="relative mt-1">
            <input
              id={`val-${dist.empresa_id}`}
              data-testid={`input-rateio-val-${dist.empresa_id}`}
              type="number"
              step="0.01"
              value={dist.valor ?? '0.00'}
              readOnly
              className={`${INPUT_CLS} bg-white font-semibold pr-8`}
            />
            <DollarSign className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          </div>
        </div>
      </div>
    </div>
  );
}
