import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock } from 'lucide-react';

function formatarHoraSP(ts) {
  if (!ts) return '-';
  const dt = ts instanceof Date ? ts : new Date(ts);
  if (Number.isNaN(dt.getTime())) return 'Horário indisponível';
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    timeStyle: 'medium',
  }).format(dt);
}

export default function FluxoLogs({ logs = [] }) {
  const lista = Array.isArray(logs) ? logs : [];

  return (
    <Card data-testid="fluxo-logs-card">
      <CardHeader>
        <CardTitle className="text-base">Logs de Execução</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {lista.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8" data-testid="fluxo-logs-vazio">
              Nenhuma ação executada ainda
            </p>
          ) : (
            lista.map((log, index) => (
              <div
                key={index}
                data-testid="fluxo-log-item"
                className={`flex items-start gap-2 p-2 rounded ${
                  log.tipo === 'error'
                    ? 'bg-red-50'
                    : log.tipo === 'success'
                      ? 'bg-green-50'
                      : log.tipo === 'warning'
                        ? 'bg-orange-50'
                        : 'bg-slate-50'
                }`}
              >
                <Clock className="w-4 h-4 text-slate-400 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm">{log.mensagem}</p>
                  <p className="text-xs text-slate-500">{formatarHoraSP(log.timestamp)}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
