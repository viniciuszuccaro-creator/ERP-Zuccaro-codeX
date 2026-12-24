import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Package, Plus, CheckCircle } from 'lucide-react';

function formatarMoedaBRL(valor) {
  const num = Number(valor);
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
    Number.isFinite(num) ? num : 0
  );
}

function formatarDataPrevistaSP(valor) {
  if (!valor) return '-';
  const str = String(valor).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const [y, m, d] = str.split('-');
    return `${d}/${m}/${y}`;
  }
  const dt = new Date(str);
  if (Number.isNaN(dt.getTime())) return 'Data indisponível';
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'short',
  }).format(dt);
}

export default function EtapasEntregaCard({
  etapas = [],
  totalItens = 0,
  totalItensAlocados = 0,
  onCriarEtapa,
  onRemoverEtapa,
  permitido = true,
}) {
  const lista = Array.isArray(etapas) ? etapas : [];
  const total = Number.isFinite(Number(totalItens)) ? Number(totalItens) : 0;
  const alocados = Number.isFinite(Number(totalItensAlocados)) ? Number(totalItensAlocados) : 0;

  return (
    <Card className="border-2 border-blue-200 w-full" data-testid="etapas-entrega-card">
      <CardHeader className="bg-blue-50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Package className="w-5 h-5 text-blue-600" />
            Etapas de Entrega / Faturamento Parcial
          </CardTitle>
          <button
            type="button"
            data-testid="btn-criar-etapa"
            disabled={!permitido}
            onClick={() => onCriarEtapa?.()}
            className="inline-flex items-center gap-2 rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-3 py-1.5 text-xs font-medium text-white"
          >
            <Plus className="w-4 h-4" />
            Criar Nova Etapa
          </button>
        </div>
        <p className="text-xs text-blue-700 mt-1">
          💡 Divida o pedido em etapas para: produção, faturamento e entrega separados
        </p>
      </CardHeader>
      <CardContent className="p-4">
        {lista.length === 0 ? (
          <Alert className="border-slate-200 bg-slate-50" data-testid="etapas-vazio">
            <AlertDescription className="text-sm text-slate-600">
              Nenhuma etapa criada. Clique em &quot;Criar Nova Etapa&quot; para dividir o pedido.
            </AlertDescription>
          </Alert>
        ) : (
          <div className="space-y-3">
            {lista.map((etapa) => {
              const peso = Number(etapa.peso_total_etapa_kg);
              const pesoFmt = Number.isFinite(peso) ? peso.toFixed(2) : '0.00';
              return (
                <div
                  key={etapa.id}
                  data-testid={`etapa-item-${etapa.id}`}
                  className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border-2 border-blue-200"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Badge className="bg-blue-600 text-white">Etapa {etapa.sequencia}</Badge>
                        <h3 className="font-bold text-slate-900">{etapa.nome_etapa}</h3>
                      </div>
                      {etapa.descricao_etapa && (
                        <p className="text-xs text-slate-600">{etapa.descricao_etapa}</p>
                      )}
                    </div>
                    <Badge
                      className={
                        etapa.status_etapa === 'Faturada'
                          ? 'bg-green-600 text-white'
                          : etapa.status_etapa === 'Em Produção'
                            ? 'bg-orange-600 text-white'
                            : 'bg-slate-600 text-white'
                      }
                    >
                      {etapa.status_etapa}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
                    <div className="bg-white p-2 rounded border text-center">
                      <p className="text-xs text-slate-600">Itens</p>
                      <p className="text-lg font-bold text-blue-600">
                        {etapa.quantidade_total_itens || 0}
                      </p>
                    </div>
                    <div className="bg-white p-2 rounded border text-center">
                      <p className="text-xs text-slate-600">Peso (KG)</p>
                      <p className="text-lg font-bold text-purple-600">{pesoFmt}</p>
                    </div>
                    <div className="bg-white p-2 rounded border text-center">
                      <p className="text-xs text-slate-600">Valor</p>
                      <p className="text-lg font-bold text-green-600">
                        {formatarMoedaBRL(etapa.valor_total_etapa)}
                      </p>
                    </div>
                    <div className="bg-white p-2 rounded border text-center">
                      <p className="text-xs text-slate-600">Previsão</p>
                      <p className="text-sm font-semibold text-slate-700" data-testid={`etapa-prev-${etapa.id}`}>
                        {formatarDataPrevistaSP(etapa.data_prevista_entrega)}
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      data-testid={`btn-remover-etapa-${etapa.id}`}
                      disabled={!permitido}
                      onClick={() => onRemoverEtapa?.(etapa.id)}
                      className="inline-flex items-center rounded-md border border-red-300 bg-white px-3 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      Remover
                    </button>
                  </div>
                </div>
              );
            })}

            <div className="p-3 bg-green-50 rounded border border-green-200 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-green-800" data-testid="etapas-alocacao-resumo">
                  ✅ {alocados} de {total} itens alocados em etapas
                </span>
                {total > 0 && alocados === total && (
                  <Badge className="bg-green-600 text-white" data-testid="etapas-100-alocado">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    100% Alocado
                  </Badge>
                )}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
