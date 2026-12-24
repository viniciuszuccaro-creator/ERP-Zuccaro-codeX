import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle2, AlertTriangle, ArrowRight, Loader2 } from 'lucide-react';

export default function FluxoActions({
  executando = false,
  progresso = 0,
  permitido = false,
  onExecutar,
}) {
  const bloqueado = executando || progresso === 100 || !permitido;

  return (
    <Card data-testid="fluxo-actions-card">
      <CardContent className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="font-semibold text-slate-900">Pronto para executar?</p>
            <p className="text-sm text-slate-600">
              Este processo irá: baixar estoque, gerar financeiro, criar logística e atualizar status
            </p>
            {!permitido && (
              <p className="text-xs text-red-600 mt-1">
                ⚠️ Você não tem permissão para executar esta ação
              </p>
            )}
          </div>
          <button
            type="button"
            data-testid="btn-executar-fluxo"
            onClick={() => onExecutar?.()}
            disabled={bloqueado}
            data-action="Comercial.Pedido.fechamento"
            data-sensitive="true"
            className="inline-flex items-center justify-center gap-2 rounded-md bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 disabled:opacity-50 px-8 py-3 text-sm font-medium text-white shadow-lg"
          >
            {executando ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Executando...
              </>
            ) : progresso === 100 ? (
              <>
                <CheckCircle2 className="w-5 h-5" />
                Concluído
              </>
            ) : (
              <>
                <ArrowRight className="w-5 h-5" />
                🚀 Executar Fluxo Completo
              </>
            )}
          </button>
        </div>

        {progresso === 100 && (
          <Alert className="mt-4 border-green-300 bg-green-50" data-testid="fluxo-alerta-concluido">
            <CheckCircle2 className="w-4 h-4 text-green-600" />
            <AlertDescription>
              <p className="font-semibold text-green-900">✅ Fluxo concluído com sucesso!</p>
              <p className="text-sm text-green-700 mt-1">
                Pedido pronto para faturamento. Próximo passo: Gerar NF-e
              </p>
            </AlertDescription>
          </Alert>
        )}

        {!permitido && (
          <Alert className="mt-4 border-red-300 bg-red-50" data-testid="fluxo-alerta-negado">
            <AlertTriangle className="w-4 h-4 text-red-600" />
            <AlertDescription>
              <p className="font-semibold text-red-900">🔒 Acesso Negado</p>
              <p className="text-sm text-red-700 mt-1">
                Apenas <strong>Administradores</strong> e <strong>Gerentes</strong> podem executar o fechamento automático.
              </p>
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
