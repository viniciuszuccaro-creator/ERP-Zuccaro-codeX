import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function HistoricoListaCard({
  icon: Icon,
  title,
  items = [],
  bgColor = 'bg-slate-50',
  badgeColors = {},
  getPrimaryText = () => '',
  getSecondaryText = () => '',
  getBadgeValue = () => '',
  emptyMessage = 'Nenhum registro encontrado.',
}) {
  const listaSegura = Array.isArray(items) ? items : [];

  return (
    <Card className="w-full" data-testid="historico-lista-card">
      <CardHeader className={`${bgColor} border-b`}>
        <CardTitle className="flex items-center gap-2 text-base">
          {Icon ? <Icon className="w-5 h-5" /> : null}
          <span>
            {title} ({listaSegura.length})
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4">
        {listaSegura.length > 0 ? (
          <div className="space-y-2">
            {listaSegura.slice(0, 10).map((item, idx) => {
              const badgeValue = getBadgeValue(item);
              const badgeClass = badgeColors[badgeValue] || 'bg-orange-600 text-white';
              return (
                <div
                  key={item.id || `${idx}-${badgeValue}`}
                  data-testid="historico-lista-item"
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div>
                    <p className="font-semibold text-sm">{getPrimaryText(item)}</p>
                    <p className="text-xs text-slate-600">{getSecondaryText(item)}</p>
                  </div>
                  <Badge className={badgeClass}>{badgeValue}</Badge>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-center text-slate-500 py-4" data-testid="historico-lista-vazio">
            {emptyMessage}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
