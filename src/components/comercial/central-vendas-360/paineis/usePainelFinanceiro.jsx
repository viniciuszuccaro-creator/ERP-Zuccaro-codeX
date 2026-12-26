// Painéis Financeiro e Pagamento da Central 360° — recebíveis reais (ContaReceber)
import { useQuery } from '@tanstack/react-query';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';

import { estadoLeituraPainel } from './estadoLeituraPainel';

const LIMITE_TITULOS = 40;

export const ESTILO_TITULO = {
  Pendente: 'bg-amber-100 text-amber-800 border-amber-200',
  Parcial: 'bg-blue-100 text-blue-800 border-blue-200',
  Atrasado: 'bg-red-100 text-red-800 border-red-200',
  Recebido: 'bg-green-100 text-green-800 border-green-200',
  Cancelado: 'bg-slate-100 text-slate-600 border-slate-200',
  Suficiente: 'bg-green-100 text-green-800 border-green-200',
  'Saldo parcial': 'bg-amber-100 text-amber-800 border-amber-200',
  'Sem saldo': 'bg-red-100 text-red-800 border-red-200',
  'Sem cadastro': 'bg-slate-100 text-slate-600 border-slate-200',
  Hoje: 'bg-amber-100 text-amber-800 border-amber-200',
  Agendado: 'bg-blue-100 text-blue-800 border-blue-200',
  'Sem data': 'bg-slate-100 text-slate-600 border-slate-200',
};

const ABERTOS = ['Pendente', 'Atrasado', 'Parcial'];
const numero = (valor) => Number(valor || 0);

export function totaisTitulos(titulos = []) {
  return titulos.reduce(
    (acc, titulo) => {
      const valor = numero(titulo.valor);
      const recebido = numero(titulo.valor_recebido);
      acc.total += valor;
      acc.recebido += titulo.status === 'Recebido' ? valor : recebido;
      if (ABERTOS.includes(titulo.status)) {
        acc.aberto += Math.max(valor - recebido, 0);
        acc.abertos += 1;
      }
      return acc;
    },
    { total: 0, aberto: 0, recebido: 0, abertos: 0 }
  );
}

export default function useTitulosFinanceiros({ clienteId, pedidoId, modo = 'cliente', ativo = false }) {
  const { hasPermission, isLoading: carregandoPermissao } = usePermissions();
  const { filterInContext, grupoAtual, empresaAtual } = useContextoVisual();
  const permitido = !carregandoPermissao && hasPermission('Financeiro', null, 'ver');
  const porPedido = modo === 'pedido' && !!pedidoId;
  const filtro = porPedido ? { pedido_id: pedidoId } : { cliente_id: clienteId };
  const contextoKey = `${grupoAtual?.id || 'sem-grupo'}-${empresaAtual?.id || 'sem-empresa'}`;

  const consulta = useQuery({
    queryKey: ['ContaReceber-painel360', contextoKey, modo, pedidoId || null, clienteId || null],
    queryFn: () => filterInContext('ContaReceber', filtro, porPedido ? 'data_vencimento' : '-data_vencimento', LIMITE_TITULOS + 1),
    enabled: ativo && permitido && !!(porPedido ? pedidoId : clienteId),
    staleTime: 30000,
  });

  const estado = estadoLeituraPainel(consulta, LIMITE_TITULOS);
  const titulos = estado === 'completa' || estado === 'amostra'
    ? consulta.data.slice(0, LIMITE_TITULOS)
    : [];

  return {
    titulos,
    totais: estado === 'completa' ? totaisTitulos(titulos) : null,
    estado,
    isLoading: consulta.isLoading || carregandoPermissao,
    permitido,
    porPedido,
  };
}
