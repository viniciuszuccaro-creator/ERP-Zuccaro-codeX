import React from 'react';
import { Card } from '@/components/ui/card';
import { Trash2 } from 'lucide-react';

/**
 * Canvas para desenho da assinatura eletrônica com botão de limpar.
 */
export default function AssinaturaCanvas({
  canvasRef,
  assinaturaVazia = true,
  onIniciarDesenho,
  onDesenhar,
  onPararDesenho,
  onLimpar,
}) {
  return (
    <div data-testid="assinatura-canvas-container">
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm font-medium text-slate-700">Desenhe sua assinatura *</span>
        <button
          type="button"
          data-testid="btn-limpar-assinatura"
          onClick={onLimpar}
          disabled={assinaturaVazia}
          className="inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
        >
          <Trash2 className="w-4 h-4" />
          Limpar
        </button>
      </div>
      <Card className="p-1 border-2 border-slate-300">
        <canvas
          ref={canvasRef}
          data-testid="assinatura-canvas"
          width={700}
          height={200}
          className="w-full cursor-crosshair touch-none"
          onMouseDown={onIniciarDesenho}
          onMouseMove={onDesenhar}
          onMouseUp={onPararDesenho}
          onMouseLeave={onPararDesenho}
          onTouchStart={onIniciarDesenho}
          onTouchMove={onDesenhar}
          onTouchEnd={onPararDesenho}
        />
      </Card>
      <p className="text-xs text-slate-500 mt-1">
        Use o mouse ou toque na tela para assinar
      </p>
    </div>
  );
}
