import React from 'react';
import { Send, FileText } from 'lucide-react';

const brlFmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const spDateFmt = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' });

export function formatarDataCNAB(valor) {
  if (!valor) return '—';
  const txt = String(valor).trim();
  const civil = txt.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (civil) return `${civil[3]}/${civil[2]}/${civil[1]}`;
  const dt = new Date(txt);
  if (Number.isNaN(dt.getTime())) return '—';
  return spDateFmt.format(dt);
}

export function formatarBRLCNAB(valor) {
  const n = typeof valor === 'string' && valor.trim() !== '' ? Number(valor) : valor;
  if (typeof n !== 'number' || !Number.isFinite(n) || n < 0) return '—';
  return brlFmt.format(n);
}

export default function RemessaTab({
  titulosAptosRemessa = [],
  titulosSelecionados = [],
  setTitulosSelecionados,
  valorTotalSelecionado = 0,
  onGerarRemessa,
  contextoValido = false,
  podeGerarRemessa = false,
}) {
  const bloqueado = !contextoValido || !podeGerarRemessa;
  const todosSelecionados =
    titulosAptosRemessa.length > 0 && titulosSelecionados.length === titulosAptosRemessa.length;

  return (
    <div className="space-y-4">
      {titulosSelecionados.length > 0 && (
        <div role="status" className="rounded-lg border border-blue-300 bg-blue-50 p-4 flex items-center justify-between">
          <div>
            <p className="font-semibold text-blue-900">{titulosSelecionados.length} título(s) selecionado(s)</p>
            <p data-testid="remessa-total-selecionado" className="text-xs text-blue-700">
              Total: {formatarBRLCNAB(valorTotalSelecionado)}
            </p>
          </div>
          <button
            type="button"
            data-testid="btn-gerar-remessa"
            data-action="Financeiro.Remessa.gerar"
            disabled={bloqueado}
            onClick={!bloqueado ? onGerarRemessa : undefined}
            className="inline-flex items-center rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4 mr-2" />
            Gerar Remessa
          </button>
        </div>
      )}

      <section className="rounded-lg border bg-white">
        <header className="bg-slate-50 border-b p-4">
          <h3 className="text-base font-semibold">
            Títulos Aptos para Remessa ({titulosAptosRemessa.length})
          </h3>
        </header>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left border-b">
                <th className="p-3 w-12">
                  <input
                    type="checkbox"
                    data-testid="checkbox-remessa-todos"
                    checked={todosSelecionados}
                    disabled={bloqueado || titulosAptosRemessa.length === 0}
                    onChange={(e) =>
                      setTitulosSelecionados?.(e.target.checked ? titulosAptosRemessa.map((t) => t.id) : [])
                    }
                  />
                </th>
                <th className="p-3">Cliente</th>
                <th className="p-3">Descrição</th>
                <th className="p-3">Vencimento</th>
                <th className="p-3">Valor</th>
                <th className="p-3">Canal Origem</th>
              </tr>
            </thead>
            <tbody>
              {titulosAptosRemessa.map((titulo) => (
                <tr key={titulo.id} data-testid={`remessa-row-${titulo.id}`} className="border-b">
                  <td className="p-3">
                    <input
                      type="checkbox"
                      checked={titulosSelecionados.includes(titulo.id)}
                      disabled={bloqueado}
                      onChange={() =>
                        setTitulosSelecionados?.((prev) =>
                          prev.includes(titulo.id) ? prev.filter((id) => id !== titulo.id) : [...prev, titulo.id]
                        )
                      }
                    />
                  </td>
                  <td className="p-3 font-medium">{titulo.cliente || '—'}</td>
                  <td className="p-3 max-w-xs truncate">{titulo.descricao || '—'}</td>
                  <td className="p-3">{formatarDataCNAB(titulo.data_vencimento)}</td>
                  <td className="p-3 font-bold">{formatarBRLCNAB(titulo.valor)}</td>
                  <td className="p-3">
                    <span className="inline-flex items-center rounded border px-2 py-0.5 text-xs">
                      {titulo.canal_origem || 'Manual'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {titulosAptosRemessa.length === 0 && (
            <div className="text-center py-12 text-slate-500">
              <FileText className="w-16 h-16 mx-auto mb-4 opacity-30" />
              <p>Nenhum título apto para remessa</p>
              <p className="text-xs mt-2">Títulos devem ter forma de cobrança &quot;Boleto&quot;</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
