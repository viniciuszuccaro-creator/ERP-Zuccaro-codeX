// Ações rápidas contextuais da Central 360 (recuperado do Base44: AcoesRapidas360.jsx)
// Exibidas sob a identificação do Cliente 360, com tema azul-claro e acessibilidade por teclado.
import React from 'react';

export default function AcoesRapidas360({ acoes = [], titulo = 'Ações rápidas', layout = 'toolbar', nota = null }) {
  if (!Array.isArray(acoes) || !acoes.length) return null;
  if (layout === 'grid') {
    return (
      <div
        role="toolbar"
        aria-label={titulo}
        data-testid="central360-acoes-rapidas"
        className="w-full p-2.5 border-t border-sky-100 bg-white space-y-2"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-sky-950 flex items-center gap-1.5">
            {titulo}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-1.5">
          {acoes.map(({ id, label, icon: Icone, onClick, disabled = false, title, destaque = false }) => (
            <button
              key={id}
              type="button"
              data-acao-id={id}
              onClick={onClick}
              disabled={Boolean(disabled)}
              title={title || label}
              aria-label={title || label}
              className={`flex flex-col items-center justify-center gap-1 rounded-md border px-1.5 py-2 text-center text-[11px] leading-tight font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-45 ${
                destaque
                  ? 'border-sky-600 bg-sky-600 text-white hover:bg-sky-700'
                  : 'border-sky-100 bg-slate-50/70 text-slate-700 hover:bg-sky-50 hover:border-sky-300 hover:text-sky-950'
              }`}
            >
              {Icone && <Icone className={`w-4 h-4 shrink-0 ${destaque ? 'text-white' : 'text-sky-700'}`} aria-hidden />}
              <span className="line-clamp-2">{label}</span>
            </button>
          ))}
        </div>
        {nota ? <p className="text-[10px] text-slate-500">{nota}</p> : null}
      </div>
    );
  }
  return (
    <div
      role="toolbar"
      aria-label={titulo}
      data-testid="central360-acoes-rapidas"
      className="w-full flex flex-wrap items-center gap-1.5 px-2.5 py-1.5 border-b border-sky-200 bg-sky-50/70"
    >
      <span className="text-[10px] font-semibold uppercase tracking-wide text-sky-800 mr-1">
        {titulo}
      </span>
      {acoes.map(({ id, label, icon: Icone, onClick, disabled = false, title, destaque = false }) => (
        <button
          key={id}
          type="button"
          data-acao-id={id}
          onClick={onClick}
          disabled={Boolean(disabled)}
          title={title || label}
          aria-label={title || label}
          className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50 ${
            destaque
              ? 'border-sky-600 bg-sky-600 text-white hover:bg-sky-700'
              : 'border-sky-200 bg-white text-slate-700 hover:bg-sky-100 hover:text-sky-950'
          }`}
        >
          {Icone && <Icone className="w-3 h-3" aria-hidden />}
          {label}
        </button>
      ))}
    </div>
  );
}
