import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sparkles, TrendingUp, Target, Brain } from 'lucide-react';
import { toast } from 'sonner';
import { useUser } from '@/components/lib/UserContext';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import {
  assertIaUiContext,
  buildUpsellSuggestions,
} from '@/components/lib/iaTransversalPolicy';

/**
 * IA de Upsell e Precificação Dinâmica
 * Analisa histórico no contexto e apenas sugere (Gate 16).
 */
export default function IAUpsellPrecificacao({ clienteId, pedidoAtual, onApplySuggestion = null }) {
  const { user } = useUser();
  const { filterInContext, empresaAtual, grupoAtual, estaNoGrupo, filtroEmpresa, contextoValido, isLoading } = useContextoVisual();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  const scopeType = estaNoGrupo ? 'grupo' : 'empresa';

  if (!clienteId || !user?.id || isLoading || !contextoValido) return null;

  return (
    <AssistenteUpsell
      key={JSON.stringify([user.id, clienteId, groupId, empresaId, scopeType, filtroEmpresa])}
      clienteId={clienteId}
      pedidoAtual={pedidoAtual}
      onApplySuggestion={onApplySuggestion}
      scope={{ groupId, empresaId, scopeType }}
      filterInContext={filterInContext}
    />
  );
}

function AssistenteUpsell({ clienteId, pedidoAtual, onApplySuggestion, scope, filterInContext }) {
  const [pedidos, setPedidos] = useState(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    let ativo = true;

    async function analisarCliente() {
      try {
        assertIaUiContext(scope);
        const historico = await filterInContext('Pedido', {
          cliente_id: clienteId,
          status: 'Entregue',
        }, '-data_pedido', 20);
        if (ativo) setPedidos(historico ?? []);
      } catch {
        if (ativo) setErro('Não foi possível analisar o histórico do cliente.');
      }
    }

    analisarCliente();
    return () => { ativo = false; };
    // A chave do componente reinicia a consulta quando o escopo ou o cliente muda.
  }, []);

  const analisando = pedidos === null && !erro;
  const sugestoes = pedidos === null ? [] : buildUpsellSuggestions({ pedidos, pedidoAtual }).sugestoes.map((sug) => ({
    ...sug,
    icone: sug.tipo === 'reposicao' ? Target : sug.tipo === 'precificacao' ? TrendingUp : Sparkles,
    cor: sug.tipo === 'reposicao' ? 'green' : sug.tipo === 'precificacao' ? 'blue' : 'purple',
  }));

  const handleSuggestionAction = async (sug) => {
    if (typeof onApplySuggestion === 'function') {
      onApplySuggestion(sug);
      return;
    }
    const text = `${sug.titulo}: ${sug.descricao}`;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        toast.success(`Sugestão "${sug.acao}" copiada para o atendimento.`);
        return;
      }
    } catch {
      // Fallback para toast informativo
    }
    toast.message(`${sug.acao}: ${sug.descricao}`);
  };

  return (
    <Card className="border-0 shadow-md bg-gradient-to-br from-purple-50 to-blue-50 w-full">
      <CardHeader className="border-b bg-white/80">
        <CardTitle className="flex items-center gap-2 text-base">
          <Brain className="w-5 h-5 text-purple-600" />
          Assistente Inteligente
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4">
        {erro ? (
          <p className="text-sm text-amber-700">{erro}</p>
        ) : analisando ? (
          <div className="text-center py-8 text-slate-500">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-3"></div>
            <p className="text-sm">Analisando histórico do cliente...</p>
          </div>
        ) : sugestoes.length > 0 ? (
          <div className="space-y-3">
            {sugestoes.map((sug, idx) => {
              const Icon = sug.icone;
              const corClasses = {
                green: 'bg-green-50 border-green-200 text-green-900',
                blue: 'bg-blue-50 border-blue-200 text-blue-900',
                purple: 'bg-purple-50 border-purple-200 text-purple-900',
              };

              return (
                <div
                  key={idx}
                  className={`p-3 rounded-lg border ${corClasses[sug.cor]}`}
                >
                  <div className="flex items-start gap-3">
                    <Icon className="w-5 h-5 mt-0.5" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-sm">{sug.titulo}</p>
                        <Badge variant="outline" className="text-xs">
                          {sug.prioridade}
                        </Badge>
                      </div>
                      <p className="text-sm mt-1">{sug.descricao}</p>
                      <Button
                        size="sm"
                        className="mt-3"
                        variant="outline"
                        type="button"
                        onClick={() => { void handleSuggestionAction(sug); }}
                      >
                        {sug.acao}
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-slate-500 text-center py-4" role="status" aria-live="polite">Nenhuma sugestão no momento</p>
        )}
      </CardContent>
    </Card>
  );
}
