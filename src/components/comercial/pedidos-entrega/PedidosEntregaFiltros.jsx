import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Search } from 'lucide-react';

const STATUS_OPCOES = [
  { value: 'todos', label: 'Todos os Status' },
  { value: 'Aprovado', label: 'Aprovado' },
  { value: 'Pronto para Faturar', label: 'Pronto para Faturar' },
  { value: 'Faturado', label: 'Faturado' },
  { value: 'Em Expedição', label: 'Em Expedição' },
  { value: 'Em Trânsito', label: 'Em Trânsito' },
];

/**
 * Filtros extraídos de PedidosEntregaTab
 */
export default function PedidosEntregaFiltros({
  busca = '',
  setBusca,
  regiaoFiltro = 'todas',
  setRegiaoFiltro,
  statusFiltro = 'todos',
  setStatusFiltro,
  pedidosPorRegiao = {},
}) {
  const regioes =
    pedidosPorRegiao && typeof pedidosPorRegiao === 'object' ? pedidosPorRegiao : {};

  return (
    <Card className="border-0 shadow-md w-full" data-testid="pedidos-entrega-filtros">
      <CardContent className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              data-testid="entrega-busca-input"
              value={busca}
              onChange={(e) => setBusca?.(e.target.value)}
              placeholder="Buscar por pedido ou cliente..."
              className="w-full h-10 rounded-md border border-slate-300 bg-white pl-10 pr-3 text-sm"
            />
          </div>

          <select
            data-testid="entrega-regiao-select"
            value={regiaoFiltro}
            onChange={(e) => setRegiaoFiltro?.(e.target.value)}
            className="w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
          >
            <option value="todas">Todas as Regiões</option>
            {Object.keys(regioes).map((regiao) => (
              <option key={regiao} value={regiao}>
                {regiao} ({Array.isArray(regioes[regiao]) ? regioes[regiao].length : 0})
              </option>
            ))}
          </select>

          <select
            data-testid="entrega-status-select"
            value={statusFiltro}
            onChange={(e) => setStatusFiltro?.(e.target.value)}
            className="w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
          >
            {STATUS_OPCOES.map((opt) => (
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
