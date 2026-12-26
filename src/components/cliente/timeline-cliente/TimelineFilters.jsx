import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const selectClassName =
  "h-10 w-full sm:w-44 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500";

/**
 * Filtros da timeline (busca + módulo + tipo)
 * Extraído de TimelineCliente.jsx
 */
export default function TimelineFilters({
  busca,
  setBusca,
  filtroModulo,
  setFiltroModulo,
  filtroTipo,
  setFiltroTipo,
}) {
  return (
    <Card className="border-0 shadow-sm w-full">
      <CardContent className="p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <Input
              aria-label="Buscar na timeline"
              placeholder="Buscar na timeline..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="w-full"
            />
          </div>
          <select
            aria-label="Filtrar por módulo"
            className={selectClassName}
            value={filtroModulo}
            onChange={(e) => setFiltroModulo(e.target.value)}
          >
            <option value="todos">Todos Módulos</option>
            <option value="Comercial">Comercial</option>
            <option value="Producao">Produção</option>
            <option value="Expedicao">Expedição</option>
            <option value="Financeiro">Financeiro</option>
            <option value="Fiscal">Fiscal</option>
            <option value="CRM">CRM</option>
          </select>
          <select
            aria-label="Filtrar por tipo"
            className={selectClassName}
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value)}
          >
            <option value="todos">Todos Tipos</option>
            <option value="Criacao">Criação</option>
            <option value="Aprovacao">Aprovação</option>
            <option value="Envio">Envio</option>
            <option value="Pagamento">Pagamento</option>
            <option value="Entrega">Entrega</option>
            <option value="Comunicacao">Comunicação</option>
          </select>
        </div>
      </CardContent>
    </Card>
  );
}
