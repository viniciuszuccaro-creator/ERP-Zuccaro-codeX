import React from 'react';
import { AlertCircle } from 'lucide-react';
import KPIsComercial from '@/components/comercial/comercial-launchpad/KPIsComercial';

/**
 * Faixa de KPIs do módulo Comercial.
 * Reutiliza KPIsComercial existente e exibe alerta de pedidos externos pendentes.
 */
export default function ComercialKPIsStrip({
  derived = {},
  totalPedidosServer = 0,
  totalClientesServer = 0,
  onDrillDown,
}) {
  const pendentesExternos = Number(derived?.pedidosExternosPendentes) || 0;

  return (
    <>
      <KPIsComercial
        totalClientes={totalClientesServer}
        clientesAtivos={derived.clientesAtivos ?? 0}
        totalPedidos={totalPedidosServer}
        totalVendas={derived.totalVendas ?? 0}
        ticketMedio={derived.ticketMedio ?? 0}
        valorFaturado={derived.valorFaturado ?? 0}
        valorPendenteFaturamento={derived.valorPendenteFaturamento ?? 0}
        pesoTotalVendido={derived.pesoTotalVendido ?? 0}
        pesoFaturado={derived.pesoFaturado ?? 0}
        pesoPendenteFaturamento={derived.pesoPendenteFaturamento ?? 0}
        pedidosFaturados={derived.pedidosFaturados ?? 0}
        pedidosFaturamentoParcial={derived.pedidosFaturamentoParcial ?? 0}
        pedidosCancelados={derived.pedidosCancelados ?? 0}
        margemBruta={derived.margemBruta ?? 0}
        margemPercentual={derived.margemPercentual ?? 0}
        margemFaturada={derived.margemFaturada ?? 0}
        totalEtapasEntrega={derived.totalEtapasEntrega ?? 0}
        etapasFaturadas={derived.etapasFaturadas ?? 0}
        etapasPendentes={derived.etapasPendentes ?? 0}
        pedidosComProducao={derived.pedidosComProducao ?? 0}
        pedidosSomenteRevenda={derived.pedidosSomenteRevenda ?? 0}
        percentualFaturado={derived.percentualFaturado ?? 0}
        ticketFaturado={derived.ticketFaturado ?? 0}
        pedidosEmProducao={derived.pedidosEmProducao ?? 0}
        pedidosProntoFaturar={derived.pedidosProntoFaturar ?? 0}
        pedidosEmExpedicao={derived.pedidosEmExpedicao ?? 0}
        pedidosEmTransito={derived.pedidosEmTransito ?? 0}
        pedidosEntregues={derived.pedidosEntregues ?? 0}
        quantidadesPorTipo={derived.quantidadesPorTipo ?? {}}
        quantidadeTotalItens={derived.quantidadeTotalItens ?? 0}
        margemPorTipo={derived.margemPorTipo ?? {}}
        taxaEntregaSucesso={derived.taxaEntregaSucesso ?? 0}
        taxaCancelamento={derived.taxaCancelamento ?? 0}
        funilStatus={derived.funilStatus ?? {}}
        onDrillDown={onDrillDown}
      />
      {pendentesExternos > 0 && (
        <span
          data-testid="badge-pedidos-externos-pendentes"
          className="inline-flex items-center rounded-md bg-orange-100 text-orange-700 px-3 py-2 text-sm font-medium"
        >
          <AlertCircle className="w-3 h-3 mr-2" />
          {pendentesExternos} pedido(s) externo(s) a validar
        </span>
      )}
    </>
  );
}
