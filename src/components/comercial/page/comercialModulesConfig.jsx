import React from 'react';
import { Users, ShoppingCart, FileText, TrendingUp, ShieldCheck, Truck, Package } from 'lucide-react';

const ClientesTab = React.lazy(() => import('../ClientesTab'));
const CentralVendas360 = React.lazy(() => import('../CentralVendas360Shell'));
const ComissoesTab = React.lazy(() => import('../ComissoesTab'));
const NotasFiscaisTab = React.lazy(() => import('../NotasFiscaisTab'));
const TabelasPrecoTab = React.lazy(() => import('../TabelasPrecoTab'));
const CentralAprovacoesManager = React.lazy(() => import('../CentralAprovacoesManager'));
const PedidosEntregaTab = React.lazy(() => import('../PedidosEntregaTab'));
const PedidosRetiradaTab = React.lazy(() => import('../PedidosRetiradaTab'));
const MonitoramentoCanaisRealtime = React.lazy(() => import('../MonitoramentoCanaisRealtime'));

function formatarBadgeContador(valor, sufixo = '') {
  const n = Number(valor);
  if (!Number.isSafeInteger(n) || n <= 0) return null;
  return sufixo ? `${n} ${sufixo}` : `${n}`;
}

export function buildComercialModules({
  clientes = [],
  pedidos = [],
  empresas = [],
  comissoes = [],
  notasFiscais = [],
  tabelasPreco = [],
  pedidosEntrega = 0,
  pedidosRetirada = 0,
  pedidosPendentesAprovacao = 0,
  onCreatePedido,
  onEditPedido,
} = {}) {
  return [
    {
      title: 'Clientes',
      sectionKey: 'Clientes',
      description: 'Cadastro e gestão',
      icon: Users,
      color: 'blue',
      component: ClientesTab,
      windowTitle: 'Clientes',
      width: 1500,
      height: 850,
      props: { clientes },
    },
    {
      title: 'Central de Vendas 360°',
      sectionKey: 'Pedidos',
      description: 'Atendimento, orçamento e acompanhamento',
      icon: ShoppingCart,
      color: 'purple',
      component: CentralVendas360,
      windowTitle: 'Central de Vendas 360°',
      width: 1650,
      height: 900,
      props: { pedidos, clientes, empresas, onCreatePedido, onEditPedido },
    },
    {
      title: 'Logística Entrega',
      sectionKey: 'Pedidos Entrega',
      description: 'CIF e FOB',
      icon: Truck,
      color: 'blue',
      component: PedidosEntregaTab,
      windowTitle: 'Logística de Entrega',
      width: 1400,
      height: 800,
      badge: formatarBadgeContador(pedidosEntrega),
    },
    {
      title: 'Pedidos Retirada',
      sectionKey: 'Pedidos Retirada',
      description: 'Cliente retira',
      icon: Package,
      color: 'green',
      component: PedidosRetiradaTab,
      windowTitle: 'Pedidos p/ Retirada',
      width: 1400,
      height: 800,
      badge: formatarBadgeContador(pedidosRetirada),
    },
    {
      title: 'Comissões',
      sectionKey: 'Comissões',
      description: 'Vendedores e indicadores',
      icon: TrendingUp,
      color: 'green',
      component: ComissoesTab,
      windowTitle: 'Comissões',
      width: 1400,
      height: 800,
      props: { comissoes, pedidos, empresas },
    },
    {
      title: 'Notas Fiscais',
      sectionKey: 'Notas Fiscais',
      description: 'NF-e emitidas',
      icon: FileText,
      color: 'indigo',
      component: NotasFiscaisTab,
      windowTitle: 'Notas Fiscais',
      width: 1500,
      height: 850,
      props: { notasFiscais, pedidos, clientes },
    },
    {
      title: 'Aprovações',
      sectionKey: 'Aprovações',
      description: 'Descontos hierárquicos',
      icon: ShieldCheck,
      color: 'orange',
      component: CentralAprovacoesManager,
      windowTitle: 'Central de Aprovações',
      width: 1400,
      height: 800,
      badge: formatarBadgeContador(pedidosPendentesAprovacao, 'pendentes'),
    },
    {
      title: 'Tabelas de Preço',
      sectionKey: 'Tabelas de Preço',
      description: 'Gestão de preços',
      icon: TrendingUp,
      color: 'indigo',
      component: TabelasPrecoTab,
      windowTitle: 'Tabelas de Preço',
      width: 1400,
      height: 800,
      props: { tabelasPreco },
    },
    {
      title: 'Canais Realtime',
      sectionKey: 'Canais Realtime',
      description: 'Monitoramento de origem',
      icon: TrendingUp,
      color: 'cyan',
      component: MonitoramentoCanaisRealtime,
      windowTitle: 'Canais em Tempo Real',
      width: 1300,
      height: 750,
      props: { autoRefresh: true },
    },
  ];
}
