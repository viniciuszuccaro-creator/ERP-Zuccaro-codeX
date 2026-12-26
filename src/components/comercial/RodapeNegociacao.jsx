// Rodapé fixo da negociação na Central 360 (recuperado do Base44: RodapeNegociacao.jsx).
// Reutiliza formatCentral360Money, aplica tema azul-claro, foco por teclado e menu
// de ações secundárias (duplicar, desmembrar, importar itens, histórico).
import React, { useState } from 'react';
import { Copy, History, Import, MoreHorizontal, Printer, Send, Split } from 'lucide-react';
import { formatCentral360Money } from './centralCliente360Money';

export default function RodapeNegociacao({
  totais = {},
  condicaoPagamento = '—',
  prazo = '—',
  editavel = false,
  sujo = false,
  salvando = false,
  acaoLabel = 'Fechar orçamento',
  acaoDescricao = '',
  acaoDesabilitada = false,
  onSalvar,
  onVoltar,
  onAvancar,
  onEnviar,
  enviando = false,
  enviarDesabilitado = false,
  onDuplicar,
  onDesmembrar,
  onImportar,
  onImprimir,
  onHistorico,
}) {
  const [menuAberto, setMenuAberto] = useState(false);
  const temMaisAcoes = Boolean(onDuplicar || onDesmembrar || onImportar || onHistorico);

  return (
    <footer
      data-testid="rodape-negociacao"
      className="w-full rounded-lg border border-sky-200 bg-white px-3 py-2 flex flex-wrap items-center gap-3"
    >
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
        <span>Produtos: <span className="font-semibold text-slate-800">{formatCentral360Money(totais?.produtos || 0)}</span></span>
        <span>Desconto: <span className="font-semibold text-slate-800">{formatCentral360Money(totais?.desconto || 0)}</span></span>
        <span>Frete: <span className="font-semibold text-slate-800">{formatCentral360Money(totais?.frete || 0)}</span></span>
        <span>Condição: <span className="font-semibold text-slate-800">{condicaoPagamento || '—'}</span></span>
        <span>Prazo: <span className="font-semibold text-slate-800">{prazo || '—'}</span></span>
      </div>

      <div className="ml-auto flex flex-wrap items-center gap-4">
        <div className="text-right">
          <p className="text-[10px] uppercase tracking-wide text-slate-500">Total da negociação</p>
          <p data-testid="rodape-total" className="text-lg font-bold text-sky-700 leading-none">
            {formatCentral360Money(totais?.total || 0)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 relative">
          {onVoltar && (
            <button
              type="button"
              data-testid="rodape-voltar"
              onClick={onVoltar}
              className="inline-flex h-8 items-center justify-center rounded-md border border-sky-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              Voltar
            </button>
          )}
          {onImprimir && (
            <button
              type="button"
              data-testid="rodape-imprimir"
              onClick={onImprimir}
              title="Imprimir / PDF"
              className="inline-flex h-8 items-center justify-center gap-1 rounded-md border border-sky-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden /> Imprimir
            </button>
          )}
          {onEnviar && (
            <button
              type="button"
              data-testid="rodape-enviar"
              onClick={onEnviar}
              disabled={Boolean(enviando || enviarDesabilitado || salvando)}
              title={enviarDesabilitado ? 'Salve as alterações antes de enviar a proposta' : 'Enviar a proposta ao cliente'}
              className="inline-flex h-8 items-center justify-center gap-1 rounded-md border border-emerald-300 bg-white px-3 text-xs font-medium text-emerald-700 hover:bg-emerald-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" aria-hidden /> {enviando ? 'Enviando…' : 'Enviar proposta'}
            </button>
          )}

          {temMaisAcoes && (
            <div className="relative">
              <button
                type="button"
                data-testid="rodape-mais-acoes"
                aria-expanded={menuAberto}
                aria-haspopup="menu"
                disabled={Boolean(salvando)}
                onClick={() => setMenuAberto((v) => !v)}
                className="inline-flex h-8 items-center justify-center gap-1 rounded-md border border-sky-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-50"
              >
                <MoreHorizontal className="w-3.5 h-3.5" aria-hidden /> Mais ações
              </button>
              {menuAberto && (
                <div
                  role="menu"
                  data-testid="rodape-menu-acoes"
                  className="absolute right-0 bottom-9 z-30 w-56 rounded-md border border-sky-200 bg-white p-1 shadow-md"
                >
                  {onDuplicar && (
                    <button
                      type="button"
                      role="menuitem"
                      data-testid="rodape-acao-duplicar"
                      onClick={() => { setMenuAberto(false); onDuplicar(); }}
                      className="w-full flex items-center gap-2 rounded px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                    >
                      <Copy className="w-3.5 h-3.5" aria-hidden /> Duplicar orçamento
                    </button>
                  )}
                  {onDesmembrar && (
                    <button
                      type="button"
                      role="menuitem"
                      data-testid="rodape-acao-desmembrar"
                      onClick={() => { setMenuAberto(false); onDesmembrar(); }}
                      className="w-full flex items-center gap-2 rounded px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                    >
                      <Split className="w-3.5 h-3.5" aria-hidden /> Desmembrar itens
                    </button>
                  )}
                  {onImportar && (
                    <button
                      type="button"
                      role="menuitem"
                      data-testid="rodape-acao-importar"
                      onClick={() => { setMenuAberto(false); onImportar(); }}
                      className="w-full flex items-center gap-2 rounded px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                    >
                      <Import className="w-3.5 h-3.5" aria-hidden /> Importar itens de pedido anterior
                    </button>
                  )}
                  {onHistorico && (
                    <button
                      type="button"
                      role="menuitem"
                      data-testid="rodape-acao-historico"
                      onClick={() => { setMenuAberto(false); onHistorico(); }}
                      className="w-full flex items-center gap-2 rounded px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                    >
                      <History className="w-3.5 h-3.5" aria-hidden /> Histórico do cliente
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {editavel && onSalvar && (
            <button
              type="button"
              data-testid="rodape-salvar"
              onClick={onSalvar}
              disabled={!sujo || Boolean(salvando)}
              className="inline-flex h-8 items-center justify-center rounded-md border border-sky-200 bg-sky-50 px-3 text-xs font-medium text-sky-900 hover:bg-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {salvando ? 'Salvando…' : 'Salvar'}
            </button>
          )}

          {onAvancar && (
            <button
              type="button"
              data-testid="rodape-avancar"
              title={acaoDescricao || acaoLabel}
              disabled={Boolean(acaoDesabilitada || salvando)}
              onClick={onAvancar}
              className="inline-flex h-8 items-center justify-center rounded-md bg-sky-600 px-3 text-xs font-medium text-white hover:bg-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {acaoLabel}
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
