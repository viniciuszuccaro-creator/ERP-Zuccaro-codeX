// Painel lateral Cliente 360° da Central 360 (recuperado do Base44: Cliente360Lateral.jsx).
// Recolhível, redimensionável (280..560px), com suporte a janela destacada (2º monitor),
// faixa de ações rápidas logo abaixo do cabeçalho e tema azul-claro.
import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, Users } from 'lucide-react';

export const LARGURA_MINIMA_CLIENTE_360 = 280;
export const LARGURA_MAXIMA_CLIENTE_360 = 560;

export default function Cliente360Lateral({
  titulo = 'Cliente 360°',
  subtitulo = '',
  recolhido = false,
  onToggle,
  largura = 360,
  onRedimensionar,
  destacado = false,
  onDestacar = null,
  acoesRapidas = null,
  atalhos = null,
  children = null,
}) {
  const [larguraLocal, setLarguraLocal] = useState(null);
  const larguraBase = Number.isFinite(Number(largura))
    ? Math.min(LARGURA_MAXIMA_CLIENTE_360, Math.max(LARGURA_MINIMA_CLIENTE_360, Number(largura)))
    : 360;
  const larguraEfetiva = larguraLocal ?? larguraBase;

  const redimensionar = (evento) => {
    evento.preventDefault();
    const inicioX = evento.clientX;
    const inicial = larguraEfetiva;
    let ultima = inicial;

    const mover = (movimento) => {
      ultima = Math.round(
        Math.min(LARGURA_MAXIMA_CLIENTE_360, Math.max(LARGURA_MINIMA_CLIENTE_360, inicial + (inicioX - movimento.clientX)))
      );
      setLarguraLocal(ultima);
    };
    const soltar = () => {
      document.removeEventListener('mousemove', mover);
      document.removeEventListener('mouseup', soltar);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      setLarguraLocal(null);
      if (ultima !== inicial) onRedimensionar?.(ultima);
    };

    document.addEventListener('mousemove', mover);
    document.addEventListener('mouseup', soltar);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  if (recolhido && !destacado) {
    return (
      <aside
        data-testid="cliente-360-lateral-recolhido"
        className="shrink-0 w-9 rounded-lg border border-sky-200 bg-white flex flex-col items-center min-h-0"
      >
        <button
          type="button"
          data-testid="cliente-360-abrir"
          onClick={onToggle}
          title="Abrir Cliente 360°"
          aria-label="Abrir Cliente 360°"
          className="w-full py-2 text-sky-700 hover:bg-sky-50 border-b border-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <ChevronLeft className="w-4 h-4 mx-auto" aria-hidden />
        </button>
        <div className="flex-1 py-2 text-[10px] font-semibold uppercase tracking-wide text-slate-500 [writing-mode:vertical-rl]">
          {titulo}
        </div>
      </aside>
    );
  }

  return (
    <aside
      data-testid="cliente-360-lateral"
      style={destacado ? undefined : { width: `${larguraEfetiva}px` }}
      className={
        destacado
          ? 'relative w-full h-full rounded-lg border border-sky-200 bg-white flex flex-col min-h-0 overflow-hidden'
          : 'relative shrink-0 w-full rounded-lg border border-sky-200 bg-white flex flex-col min-h-0 overflow-hidden'
      }
    >
      {!destacado && (
        <span
          role="separator"
          aria-orientation="vertical"
          onMouseDown={redimensionar}
          title="Arrastar para redimensionar o painel"
          className="hidden lg:block absolute left-0 top-0 h-full w-1.5 cursor-col-resize select-none rounded-l-lg hover:bg-sky-400/60"
        />
      )}

      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-sky-100 bg-sky-50/70 shrink-0">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-900 inline-flex items-center gap-1.5">
            <Users className="w-4 h-4 text-sky-600 shrink-0" aria-hidden />
            <span className="truncate">{titulo}</span>
          </h3>
          {Boolean(subtitulo) && (
            <p data-testid="cliente-360-subtitulo" className="text-[11px] text-slate-600 truncate">
              {subtitulo}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {typeof onDestacar === 'function' && !destacado && (
            <button
              type="button"
              data-testid="cliente-360-destacar"
              onClick={onDestacar}
              title="Abrir em janela separada (2º monitor)"
              aria-label="Abrir em janela separada (2º monitor)"
              className="p-1 rounded text-sky-700 hover:bg-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden />
            </button>
          )}
          {!destacado && typeof onToggle === 'function' && (
            <button
              type="button"
              data-testid="cliente-360-recolher"
              onClick={onToggle}
              title="Recolher Cliente 360°"
              aria-label="Recolher Cliente 360°"
              className="p-1 rounded text-slate-600 hover:bg-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <ChevronRight className="w-4 h-4" aria-hidden />
            </button>
          )}
        </div>
      </div>

      {acoesRapidas}

      <div className="flex-1 min-h-0 flex overflow-hidden">
        {atalhos}
        <div data-testid="cliente-360-corpo" className="flex-1 min-w-0 min-h-0 overflow-auto p-3">
          {children}
        </div>
      </div>
    </aside>
  );
}
