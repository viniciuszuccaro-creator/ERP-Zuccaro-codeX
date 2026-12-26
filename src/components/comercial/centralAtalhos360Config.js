// Configuração e política RBAC fail-closed dos atalhos laterais da Central 360
// (recuperado do Base44: paineis/paineisConfig.jsx).
import {
  Box,
  CalendarClock,
  CreditCard,
  DollarSign,
  Factory,
  FileText,
  History,
  MapPinned,
  MessageSquare,
  Sparkles,
  Target,
  Truck,
  User,
} from 'lucide-react';

export const ATALHOS_360 = Object.freeze([
  { id: 'copiloto', label: 'Copiloto', icon: Sparkles },
  { id: 'atendimento', label: 'Atendimento', icon: MessageSquare },
  { id: 'cliente', label: 'Cliente', icon: User },
  { id: 'historico', label: 'Histórico', icon: History },
  { id: 'vendedor', label: 'Vendedor', icon: Target },
  { id: 'retornos', label: 'Retornos', icon: CalendarClock },
  { id: 'financeiro', label: 'Financeiro', icon: DollarSign },
  { id: 'estoque', label: 'Estoque', icon: Box },
  { id: 'producao', label: 'Produção', icon: Factory },
  { id: 'entregas', label: 'Entregas', icon: Truck },
  { id: 'mapa', label: 'Mapa', icon: MapPinned },
  { id: 'fiscal', label: 'Fiscal', icon: FileText },
  { id: 'pagamento', label: 'Pagamento', icon: CreditCard },
]);

export const PERMISSOES_PAINEL_360 = Object.freeze({
  copiloto: ['Comercial', 'Pedidos'],
  cliente: ['Comercial', 'Pedidos'],
  vendedor: ['Comercial', 'Pedidos'],
  atendimento: ['HubAtendimento', null],
  historico: ['CRM', null],
  retornos: ['CRM', null],
  financeiro: ['Financeiro', 'Contas a Receber'],
  pagamento: ['Financeiro', 'Contas a Receber'],
  estoque: ['Estoque', 'Produtos'],
  producao: ['Produção', 'Ordens de Produção'],
  entregas: ['Expedição', 'Entregas'],
  mapa: ['Expedição', 'Entregas'],
  fiscal: ['Fiscal', 'Notas Fiscais'],
});

const CHAVES_SECAO = Object.freeze({
  'Contas a Receber': ['contas_receber'],
  Produtos: ['Produto', 'produtos'],
  'Ordens de Produção': ['ordens_producao'],
  Entregas: ['Entrega', 'entregas'],
  'Notas Fiscais': ['notas_fiscais'],
});

/** Fail-closed: exige função hasPermission explícita e não libera enquanto carrega. */
export function podeVerPainel360(hasPermission, painel, carregando = false) {
  if (carregando || typeof hasPermission !== 'function') return false;
  const permissao = PERMISSOES_PAINEL_360[painel];
  if (!permissao) return false;
  const chaves = [permissao[1], ...(CHAVES_SECAO[permissao[1]] || [])];
  return chaves.some((secao) => Boolean(hasPermission(permissao[0], secao, 'visualizar')));
}

export function filtrarAtalhosPermitidos360(hasPermission, carregando = false) {
  return ATALHOS_360.filter((atalho) => podeVerPainel360(hasPermission, atalho.id, carregando));
}
