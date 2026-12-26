import React from 'react';
import { Card, CardContent } from '@/components/ui/card';

const MODULOS_OPCOES = [
  { value: 'todos', label: 'Todos Módulos' },
  { value: 'Comercial', label: 'Comercial' },
  { value: 'Producao', label: 'Produção' },
  { value: 'Expedicao', label: 'Expedição' },
  { value: 'Financeiro', label: 'Financeiro' },
  { value: 'Fiscal', label: 'Fiscal' },
  { value: 'CRM', label: 'CRM' },
];

const TIPOS_OPCOES = [
  { value: 'todos', label: 'Todos Tipos' },
  { value: 'Criacao', label: 'Criação' },
  { value: 'Aprovacao', label: 'Aprovação' },
  { value: 'Envio', label: 'Envio' },
  { value: 'Pagamento', label: 'Pagamento' },
  { value: 'Entrega', label: 'Entrega' },
  { value: 'Comunicacao', label: 'Comunicação' },
];

/**
 * Filtros da timeline (busca + módulo + tipo)
 * Extraído de TimelineCliente.jsx
 */
export default function TimelineFilters({
  busca = '',
  setBusca,
  filtroModulo = 'todos',
  setFiltroModulo,
  filtroTipo = 'todos',
  setFiltroTipo,
}) {
  return (
    <Card className="border-0 shadow-sm w-full" data-testid="timeline-filters-card">
      <CardContent className="p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <input
              type="text"
              data-testid="timeline-busca-input"
              placeholder="Buscar na timeline..."
              value={busca}
              onChange={(e) => setBusca?.(e.target.value)}
              className="w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
            />
          </div>

          <select
            data-testid="timeline-modulo-select"
            value={filtroModulo}
            onChange={(e) => setFiltroModulo?.(e.target.value)}
            className="w-full sm:w-44 h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
          >
            {MODULOS_OPCOES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            data-testid="timeline-tipo-select"
            value={filtroTipo}
            onChange={(e) => setFiltroTipo?.(e.target.value)}
            className="w-full sm:w-44 h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
          >
            {TIPOS_OPCOES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </CardContent>
    </Card>
  );
}
