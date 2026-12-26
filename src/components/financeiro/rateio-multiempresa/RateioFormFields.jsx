import React from 'react';

const CATEGORIAS = ['Aluguel', 'Contabilidade', 'Internet', 'Energia', 'Impostos', 'Água', 'Telefone', 'Outros'];

export function parseValorRateioCents(raw) {
  const txt = String(raw ?? '').trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(txt)) return null;
  const [intStr, decStr = ''] = txt.split('.');
  const cents = Number(intStr) * 100 + Number(decStr.padEnd(2, '0'));
  return Number.isSafeInteger(cents) && cents >= 0 ? cents : null;
}

export function calcularDistribuicaoRateioCents(valorTotal, distribuicao = []) {
  const totalCents = parseValorRateioCents(valorTotal);
  if (totalCents === null) return Array.isArray(distribuicao) ? distribuicao : [];
  const lista = Array.isArray(distribuicao) ? distribuicao : [];

  return lista.map((d) => {
    const pctNum = Number(d?.percentual);
    const pctBps = Number.isFinite(pctNum) && pctNum >= 0 ? Math.round(pctNum * 100) : 0;
    const itemCents = Math.round((totalCents * pctBps) / 10000);
    return {
      ...d,
      valor: (itemCents / 100).toFixed(2),
    };
  });
}

const INPUT_CLS =
  'w-full mt-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100 disabled:cursor-not-allowed';

/**
 * Campos do formulário de rateio multiempresa.
 * Cálculo de distribuição em centavos inteiros e RBAC fail-closed (`podeEditar`).
 */
export default function RateioFormFields({ formRateio = {}, setFormRateio, podeEditar = false }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700" htmlFor="rateio-tipo">
            Tipo de Documento *
          </label>
          <select
            id="rateio-tipo"
            data-testid="select-rateio-tipo"
            disabled={!podeEditar}
            value={formRateio.tipo_documento || 'ContaPagar'}
            onChange={(e) => setFormRateio?.({ ...formRateio, tipo_documento: e.target.value })}
            className={INPUT_CLS}
          >
            <option value="ContaPagar">Conta a Pagar (Despesa)</option>
            <option value="ContaReceber">Conta a Receber (Receita)</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700" htmlFor="rateio-categoria">
            Categoria
          </label>
          <select
            id="rateio-categoria"
            data-testid="select-rateio-categoria"
            disabled={!podeEditar}
            value={formRateio.categoria || 'Outros'}
            onChange={(e) => setFormRateio?.({ ...formRateio, categoria: e.target.value })}
            className={INPUT_CLS}
          >
            {CATEGORIAS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700" htmlFor="rateio-descricao">
          Descrição *
        </label>
        <input
          id="rateio-descricao"
          data-testid="input-rateio-descricao"
          disabled={!podeEditar}
          value={formRateio.descricao || ''}
          onChange={(e) => setFormRateio?.({ ...formRateio, descricao: e.target.value })}
          placeholder="Ex: Aluguel Dezembro 2026"
          required
          className={INPUT_CLS}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700" htmlFor="rateio-valor">
            Valor Total *
          </label>
          <input
            id="rateio-valor"
            data-testid="input-rateio-valor"
            type="number"
            step="0.01"
            min="0"
            disabled={!podeEditar}
            value={formRateio.valor_total ?? 0}
            onChange={(e) => {
              const raw = e.target.value === '' ? '0' : e.target.value;
              const cents = parseValorRateioCents(raw);
              if (cents === null) return;
              const valor = cents / 100;
              setFormRateio?.({
                ...formRateio,
                valor_total: valor,
                distribuicao: calcularDistribuicaoRateioCents(valor, formRateio.distribuicao),
              });
            }}
            required
            className={INPUT_CLS}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700" htmlFor="rateio-vencimento">
            Data Vencimento *
          </label>
          <input
            id="rateio-vencimento"
            data-testid="input-rateio-vencimento"
            type="date"
            disabled={!podeEditar}
            value={formRateio.data_vencimento || ''}
            onChange={(e) => setFormRateio?.({ ...formRateio, data_vencimento: e.target.value })}
            required
            className={INPUT_CLS}
          />
        </div>
      </div>
    </>
  );
}
