import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { AlertCircle, DollarSign, Zap, Rocket, CheckCircle2, XCircle } from 'lucide-react';
import ValidadorEstoquePedido from '../ValidadorEstoquePedido';

function formatarMoedaBRL(valor) {
  const num = Number(valor);
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
    Number.isFinite(num) ? num : 0
  );
}

export default function AnalisePedidoResumoFinanceiro({
  pedido = {},
  totais = {},
  comentarios = '',
  setComentarios,
  fecharAutomatico = false,
  setFecharAutomatico,
  onAprovar,
  onNegar,
  temEstoqueInsuficiente = false,
  permitido = true,
}) {
  const margemMedia = Number.isFinite(Number(totais.margemMedia)) ? Number(totais.margemMedia) : 0;
  const valorFinal = Number.isFinite(Number(totais.valorFinal)) ? Number(totais.valorFinal) : 0;
  const podeAprovar = permitido && !temEstoqueInsuficiente && valorFinal >= 0;

  return (
    <div className="space-y-4" data-testid="analise-resumo-financeiro">
      <Card className="border-orange-200 bg-orange-50">
        <CardContent className="p-4">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <span className="block text-xs text-orange-700">Margem Mínima</span>
              <p className="text-2xl font-bold text-orange-900">
                {pedido.margem_minima_produto || 0}%
              </p>
            </div>
            <div>
              <span className="block text-xs text-orange-700">Margem Média Atual</span>
              <p
                className={`text-2xl font-bold ${
                  margemMedia < 5
                    ? 'text-red-600'
                    : margemMedia < 10
                      ? 'text-yellow-600'
                      : 'text-green-600'
                }`}
              >
                {margemMedia.toFixed(2)}%
              </p>
            </div>
            <div>
              <span className="block text-xs text-orange-700">Valor Final</span>
              <p className="text-2xl font-bold text-green-600" data-testid="analise-valor-final">
                {formatarMoedaBRL(valorFinal)}
              </p>
            </div>
          </div>
          {margemMedia < 5 && (
            <div className="mt-4 p-3 bg-red-100 border border-red-300 rounded-lg">
              <div className="flex items-center gap-2 text-red-800">
                <AlertCircle className="w-5 h-5" />
                <span className="font-semibold">Atenção: Margem abaixo de 5% - Risco Alto</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <ValidadorEstoquePedido pedido={pedido} empresaId={pedido.empresa_id} />

      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="p-4">
          <h3 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
            <DollarSign className="w-5 h-5" /> Resumo Financeiro
          </h3>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-700">Subtotal (itens):</span>
              <span className="font-semibold">{formatarMoedaBRL(totais.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-700">Desc. nos Itens:</span>
              <span className="font-semibold text-red-600">
                - {formatarMoedaBRL(totais.descontoItensTotal)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-700">Desc. Geral:</span>
              <span className="font-semibold text-red-600">
                - {formatarMoedaBRL(totais.descontoGeral)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-700">Frete:</span>
              <span className="font-semibold">+ {formatarMoedaBRL(pedido.valor_frete)}</span>
            </div>
            <div className="col-span-2 border-t border-blue-300 pt-2 mt-2">
              <div className="flex justify-between text-lg">
                <span className="font-bold text-blue-900">VALOR FINAL:</span>
                <span className="font-bold text-blue-900">{formatarMoedaBRL(valorFinal)}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div>
        <label htmlFor="analise-comentarios" className="block text-sm font-medium text-slate-700">
          Comentários da Aprovação/Negação
        </label>
        <textarea
          id="analise-comentarios"
          data-testid="analise-comentarios-input"
          value={comentarios}
          onChange={(e) => setComentarios?.(e.target.value)}
          placeholder="Informe o motivo da decisão..."
          rows={4}
          className="mt-1 w-full rounded-md border border-slate-300 bg-white p-3 text-sm"
        />
      </div>

      <Card className="border-blue-200 bg-gradient-to-r from-blue-50 to-purple-50">
        <CardContent className="p-4">
          <h3 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
            <Zap className="w-5 h-5" /> Previsão de Impacto (IA)
          </h3>
          <div className="grid grid-cols-3 gap-3 text-sm">
            <div>
              <p className="text-slate-600">Impacto no Lucro</p>
              <p className={`font-bold ${margemMedia < 5 ? 'text-red-600' : 'text-green-600'}`}>
                {margemMedia < 5 ? '🔴 Alto Risco' : margemMedia < 10 ? '🟡 Médio' : '🟢 Baixo'}
              </p>
            </div>
            <div>
              <p className="text-slate-600">Probabilidade Pagamento</p>
              <p className="font-bold text-green-700">87%</p>
            </div>
            <div>
              <p className="text-slate-600">Score do Cliente</p>
              <p className="font-bold text-blue-700">A+</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-blue-300 bg-gradient-to-r from-blue-50 to-purple-50">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Rocket className="w-6 h-6 text-blue-600" />
              <div>
                <p className="font-semibold text-slate-900">🚀 Fechamento Automático</p>
                <p className="text-xs text-slate-600">
                  Após aprovação: Baixa Estoque + Gera Financeiro + Cria Logística
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              id="auto-close-approval"
              data-testid="auto-close-approval-toggle"
              checked={Boolean(fecharAutomatico)}
              onChange={(e) => setFecharAutomatico?.(e.target.checked)}
              className="h-5 w-5 rounded border-slate-300"
            />
          </div>
          {fecharAutomatico && (
            <div className="mt-3 p-2 bg-blue-100 rounded-lg border border-blue-300">
              <p className="text-xs text-blue-800">
                ✅ Após aprovar, o sistema executará automaticamente todo o fluxo de fechamento (~10s)
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3 pt-4 border-t">
        <button
          type="button"
          data-testid="btn-negar-desconto"
          disabled={!permitido}
          onClick={() => onNegar?.(comentarios)}
          className="inline-flex items-center gap-2 rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
        >
          <XCircle className="w-4 h-4" /> Negar Desconto
        </button>
        <button
          type="button"
          data-testid="btn-aprovar-pedido"
          disabled={!podeAprovar}
          onClick={() => onAprovar?.()}
          className={
            fecharAutomatico
              ? 'inline-flex items-center gap-2 rounded-md bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 px-4 py-2 text-sm font-medium text-white shadow-lg disabled:opacity-50'
              : 'inline-flex items-center gap-2 rounded-md bg-green-600 hover:bg-green-700 px-4 py-2 text-sm font-medium text-white shadow-lg disabled:opacity-50'
          }
        >
          <CheckCircle2 className="w-4 h-4" />
          {fecharAutomatico ? '✅ Aprovar e 🚀 Fechar' : '✅ Aprovar Pedido'}
        </button>
      </div>
      {temEstoqueInsuficiente && (
        <p className="text-xs text-red-600 text-right" data-testid="alerta-estoque-insuficiente">
          ⚠️ Aprovação desabilitada - Estoque insuficiente em alguns itens
        </p>
      )}
    </div>
  );
}
