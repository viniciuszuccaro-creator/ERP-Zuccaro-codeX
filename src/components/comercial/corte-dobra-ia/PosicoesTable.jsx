import React from 'react';
import { Trash2, Layers, Upload, ArrowRight, Lock, QrCode } from 'lucide-react';

const nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Peso em kg: aceita apenas número finito >= 0; caso contrário exibe "—". */
export function formatarPesoKg(valor) {
  const n = typeof valor === 'string' && valor.trim() !== '' ? Number(valor) : valor;
  if (typeof n !== 'number' || !Number.isFinite(n) || n < 0) return '—';
  return `${nf2.format(n)} kg`;
}

/** Posição produzida ou com qualquer quantidade faturada não pode ser removida. */
export function posicaoBloqueada(pos) {
  const faturada = Number(pos?.quantidade_faturada);
  return Boolean(pos?.produzido) || (Number.isFinite(faturada) && faturada > 0);
}

/**
 * Tabela de posições de corte e dobra (vínculo, QR e proteção de remoção).
 * Permissões fail-closed: sem `podeEditar` explícito, remover/consolidar ficam desabilitados.
 */
export default function PosicoesTable({
  itens,
  onRemover,
  onConsolidar,
  onSelecionar,
  posicaoSelecionada,
  onNext,
  podeEditar = false,
}) {
  const lista = Array.isArray(itens) ? itens : [];
  const count = lista.length;

  return (
    <>
      <section className="rounded-lg border bg-white">
        <header className="bg-slate-50 border-b p-4 flex items-center justify-between">
          <h3 className="text-base font-semibold">
            Planilha de Posições (<span data-testid="posicoes-count">{count}</span>)
          </h3>
          {count > 0 && (
            <button
              type="button"
              data-testid="btn-consolidar"
              disabled={!podeEditar}
              onClick={podeEditar ? onConsolidar : undefined}
              className="inline-flex items-center rounded-md border border-purple-300 px-3 py-1 text-sm text-purple-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Layers className="w-3 h-3 mr-2" />Consolidar
            </button>
          )}
        </header>

        {count > 0 ? (
          <div className="max-h-96 overflow-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left">
                  {['Pos', 'Etapa / Ponto', 'Pav / Pos', 'Bitola', 'Formato', 'Medidas', 'Qtd', 'Peso', 'QR', ''].map((h, i) => (
                    <th key={i} className="p-2 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lista.map((pos, index) => {
                  const bloqueado = posicaoBloqueada(pos);
                  const podeRemover = podeEditar && !bloqueado;
                  return (
                    <tr
                      key={pos?.id ?? pos?.codigo ?? index}
                      data-testid={`posicao-row-${index}`}
                      className={`cursor-pointer hover:bg-blue-50 ${posicaoSelecionada === index ? 'bg-blue-100' : ''}`}
                      onClick={() => onSelecionar?.(index)}
                    >
                      <td className="p-2 font-mono font-bold">{pos.codigo}</td>
                      <td className="p-2">
                        {pos.etapa_obra_nome ? (
                          <span className="rounded bg-purple-100 px-2 py-0.5 text-xs text-purple-700">{pos.etapa_obra_nome}</span>
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                        {pos.ponto && <p className="text-xs text-slate-500 mt-1">{pos.ponto}</p>}
                      </td>
                      <td className="p-2 text-xs">
                        {pos.pavimento && <p>{pos.pavimento}</p>}
                        {pos.posicao && <p>{pos.posicao}</p>}
                        {pos.revisao && <p className="text-slate-400">Rev: {pos.revisao}</p>}
                      </td>
                      <td className="p-2">
                        {pos.bitola}mm
                        {pos.origem_ia && <span className="ml-1 rounded bg-purple-600 px-1.5 text-xs text-white">IA</span>}
                      </td>
                      <td className="p-2"><span className="rounded border px-2 py-0.5 text-xs">{pos.formato}</span></td>
                      <td className="p-2 text-xs">
                        {Object.entries(pos.medidas || {}).map(([k, v]) => (
                          <span key={k} className="mr-2">{k}:{v}cm</span>
                        ))}
                        {pos.memoria_calculo && <p className="text-slate-400 italic mt-1">{pos.memoria_calculo}</p>}
                        {bloqueado && (
                          <span data-testid={`posicao-bloqueada-${index}`} className="mt-1 inline-flex items-center rounded bg-amber-100 px-2 py-0.5 text-amber-700">
                            <Lock className="w-3 h-3 mr-1" />
                            {pos.produzido ? 'Produzido' : 'Faturado'}
                          </span>
                        )}
                      </td>
                      <td className="p-2">{pos.quantidade}</td>
                      <td className="p-2 font-semibold">{formatarPesoKg(pos.peso_kg)}</td>
                      <td className="p-2">
                        {pos.qr_code ? (
                          <div className="flex items-center gap-1" title={pos.qr_code}>
                            <QrCode className="w-4 h-4 text-slate-400" />
                            <span className="font-mono text-xs text-slate-400">{String(pos.qr_code).slice(-8)}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-300">-</span>
                        )}
                      </td>
                      <td className="p-2">
                        <button
                          type="button"
                          data-testid={`btn-remover-${index}`}
                          disabled={!podeRemover}
                          onClick={(e) => { e.stopPropagation(); if (podeRemover) onRemover?.(index); }}
                          className={podeRemover ? 'text-red-600' : 'text-slate-300 cursor-not-allowed'}
                          title={bloqueado ? 'Bloqueado: posição produzida/faturada' : podeEditar ? 'Remover Posição' : 'Sem permissão para editar'}
                        >
                          {podeRemover ? <Trash2 className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12 text-slate-500">
            <Upload className="w-16 h-16 mx-auto mb-4 opacity-30" />
            <p>Nenhuma posição adicionada</p>
            <p className="text-sm mt-1">Use IA ou adicione manualmente</p>
          </div>
        )}
      </section>

      {count > 0 && (
        <button
          type="button"
          data-testid="btn-proximo-historico"
          onClick={() => onNext?.()}
          className="w-full inline-flex items-center justify-center rounded-md bg-green-600 py-3 text-white"
        >
          <ArrowRight className="w-5 h-5 mr-2" />Próximo: Histórico do Cliente
        </button>
      )}
    </>
  );
}
