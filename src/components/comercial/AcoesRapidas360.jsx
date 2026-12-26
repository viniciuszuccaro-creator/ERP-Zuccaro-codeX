// Ações rápidas contextuais da Central 360 (recuperado do Base44: AcoesRapidas360.jsx)
// Exibidas sob a identificação do Cliente 360, com tema azul-claro e acessibilidade por teclado.
import React from 'react';

export default function AcoesRapidas360({ acoes = [], titulo = 'Ações rápidas' }) {
  if (!Array.isArray(acoes) || !acoes.length) return null;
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
