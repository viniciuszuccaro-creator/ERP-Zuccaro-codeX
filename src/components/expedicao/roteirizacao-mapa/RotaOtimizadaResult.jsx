import React from 'react';
import { Zap, FileText } from 'lucide-react';
import usePermissions from '@/components/lib/usePermissions';

const nf1 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function formatarDistanciaKm(km) {
  const n = Number(km);
  if (!Number.isFinite(n) || n < 0) return '—';
  return `${nf1.format(n)} km`;
}

export function formatarDuracaoMin(minutos) {
  const n = Number(minutos);
  if (!Number.isFinite(n) || n < 0) return '—';
  const total = Math.round(n);
  return `${Math.floor(total / 60)}h ${total % 60}min`;
}

export default function RotaOtimizadaResult({
  rotaOtimizada,
  motoristaSelecionado,
  veiculoSelecionado,
  onGerarRomaneio,
  podeGerarRomaneio: podeGerarProp,
}) {
  const { hasPermission, canCreate, isLoading } = usePermissions();

  if (!rotaOtimizada) return null;

  const podeGerarHook =
    !isLoading &&
    Boolean(hasPermission('Expedição', 'rotas', 'criar') || canCreate('Expedição'));
  const podeGerar = podeGerarProp !== undefined ? Boolean(podeGerarProp) : podeGerarHook;
  const pontos = Array.isArray(rotaOtimizada.pontos) ? rotaOtimizada.pontos : [];
  const desabilitado = !podeGerar || !motoristaSelecionado || !veiculoSelecionado;

  return (
    <section data-testid="rota-otimizada-card" className="rounded-lg border border-green-300 bg-green-50 p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-3 bg-green-600 rounded-lg">
          <Zap className="w-6 h-6 text-white" />
        </div>
        <div>
          <p className="font-bold text-green-900">Rota Otimizada!</p>
          <p className="text-sm text-green-700">Algoritmo: {rotaOtimizada.algoritmo || '—'}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <p className="text-xs text-green-700">Entregas:</p>
          <p data-testid="rota-qtd-entregas" className="text-xl font-bold text-green-900">{pontos.length}</p>
        </div>
        <div>
          <p className="text-xs text-green-700">Distância:</p>
          <p data-testid="rota-distancia" className="text-xl font-bold text-green-900">
            {formatarDistanciaKm(rotaOtimizada.distancia_total_km)}
          </p>
        </div>
        <div>
          <p className="text-xs text-green-700">Tempo:</p>
          <p data-testid="rota-tempo" className="text-xl font-bold text-green-900">
            {formatarDuracaoMin(rotaOtimizada.tempo_estimado_minutos)}
          </p>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-green-300">
        <p className="font-semibold text-green-900 mb-3">Sequência Otimizada:</p>
        <div className="space-y-2 max-h-40 overflow-y-auto">
          {pontos.map((ponto) => (
            <div key={ponto.id} className="flex items-center gap-3 p-2 bg-white rounded">
              <span className="inline-flex items-center rounded bg-green-600 px-2 py-0.5 text-xs font-medium text-white">
                #{ponto.sequencia}
              </span>
              <div className="flex-1">
                <p className="font-medium text-sm">{ponto.cliente_nome || '—'}</p>
                <p className="text-xs text-slate-600">
                  {ponto.endereco_entrega_completo?.cidade || 'Cidade não informada'}
                </p>
              </div>
              <div className="text-right text-xs text-slate-600">
                {Number(ponto.distancia_anterior_km) > 0 && (
                  <span>+{formatarDistanciaKm(ponto.distancia_anterior_km)}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        data-testid="btn-gerar-romaneio"
        onClick={!desabilitado ? onGerarRomaneio : undefined}
        disabled={desabilitado}
        className="w-full mt-4 inline-flex items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <FileText className="w-4 h-4 mr-2" />
        Gerar Romaneio e Criar Rota
      </button>
    </section>
  );
}
