import React from 'react';
import { useQueries } from '@tanstack/react-query';
import { useUser } from '@/components/lib/UserContext';
import useContextoVisual from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';
import { Card, CardContent } from '@/components/ui/card';
import { AlertTriangle, CheckCircle2, Clock, DollarSign } from 'lucide-react';

export default function AlertasFinanceirosEmpresa({ windowMode = false }) {
  const { user } = useUser();
  const { hasPermission } = usePermissions();
  const { filterInContext, contextoCanonico, contextoValido, isLoading, filtroEmpresa } = useContextoVisual();
  const { groupId, empresaId, scopeType } = contextoCanonico;
  const podeConsultar = Boolean(user?.id && contextoValido && !isLoading);
  const scopeKey = [user?.id, groupId, empresaId, scopeType, filtroEmpresa];
  const fontes = [
    { entity: 'ContaPagar', allowed: hasPermission('Financeiro', 'ContaPagar', 'visualizar') },
    { entity: 'ContaReceber', allowed: hasPermission('Financeiro', 'ContaReceber', 'visualizar') },
    {
      entity: 'ConciliacaoBancaria',
      allowed: hasPermission('Financeiro', 'conciliacao', 'visualizar')
        && hasPermission('Financeiro', 'conciliacao', 'dados-sensiveis.visualizar'),
      criteria: { status: 'Pendente' },
    },
    {
      entity: 'Pedido',
      allowed: hasPermission('Comercial', 'pedido', 'visualizar'),
      criteria: { status_aprovacao: 'pendente' },
    },
  ];
  const consultas = useQueries({
    queries: fontes.map(({ entity, allowed, criteria = {} }) => ({
      queryKey: ['alertas-financeiros', entity, ...scopeKey],
      queryFn: () => filterInContext(entity, criteria),
      enabled: podeConsultar && allowed,
    })),
  });

  const ativas = consultas.filter((_, index) => podeConsultar && fontes[index].allowed);
  const carregando = isLoading || ativas.some(consulta => consulta.isPending);
  const falha = ativas.some(consulta => consulta.isError);
  const podeExibir = podeConsultar && ativas.length > 0;
  const [contasPagar, contasReceber, conciliacoes, pedidosAprovacao] = consultas.map((consulta, index) =>
    podeConsultar && fontes[index].allowed && consulta.isSuccess ? consulta.data ?? [] : []
  );

  const hoje = new Date();
  const pagarVencendo = contasPagar.filter(c => {
    const venc = new Date(c.data_vencimento);
    const diffDias = Math.ceil((venc.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));
    return c.status === 'Pendente' && diffDias >= 0 && diffDias <= 3;
  });

  const pagarVencidas = contasPagar.filter(c => 
    c.status === 'Atrasado' || (c.status === 'Pendente' && new Date(c.data_vencimento) < hoje)
  );

  const receberVencendo = contasReceber.filter(c => {
    const venc = new Date(c.data_vencimento);
    const diffDias = Math.ceil((venc.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));
    return c.status === 'Pendente' && diffDias >= 0 && diffDias <= 3;
  });

  const receberVencidas = contasReceber.filter(c => 
    c.status === 'Atrasado' || (c.status === 'Pendente' && new Date(c.data_vencimento) < hoje)
  );

  const alertas = [
    {
      tipo: 'Pagar Vencidas',
      quantidade: pagarVencidas.length,
      valor: pagarVencidas.reduce((acc, c) => acc + (c.valor || 0), 0),
      cor: 'red',
      icon: AlertTriangle
    },
    {
      tipo: 'Pagar Vencendo (3 dias)',
      quantidade: pagarVencendo.length,
      valor: pagarVencendo.reduce((acc, c) => acc + (c.valor || 0), 0),
      cor: 'orange',
      icon: Clock
    },
    {
      tipo: 'Receber Vencidas',
      quantidade: receberVencidas.length,
      valor: receberVencidas.reduce((acc, c) => acc + (c.valor || 0), 0),
      cor: 'red',
      icon: AlertTriangle
    },
    {
      tipo: 'Receber Vencendo (3 dias)',
      quantidade: receberVencendo.length,
      valor: receberVencendo.reduce((acc, c) => acc + (c.valor || 0), 0),
      cor: 'yellow',
      icon: Clock
    },
    {
      tipo: 'Conciliações Pendentes',
      quantidade: conciliacoes.length,
      valor: conciliacoes.reduce((acc, c) => acc + Math.abs(c.valor_diferenca || 0), 0),
      cor: 'blue',
      icon: CheckCircle2
    },
    {
      tipo: 'Aprovações de Desconto',
      quantidade: pedidosAprovacao.length,
      valor: pedidosAprovacao.reduce((acc, p) => acc + (p.valor_total || 0), 0),
      cor: 'purple',
      icon: DollarSign
    }
  ];

  return (
    <div className={windowMode ? "w-full h-full flex flex-col overflow-auto" : "space-y-4"}>
      <div className={windowMode ? "p-6 space-y-4 flex-1" : "space-y-4 p-6"}>
      <div className="flex items-center gap-3 mb-4">
        <AlertTriangle className="w-6 h-6 text-orange-600" />
        <h2 className="text-2xl font-bold text-slate-900">Alertas Financeiros</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {alertas.map((alerta, idx) => {
          const Icon = alerta.icon;
          const corClasses = {
            red: 'border-red-200 bg-red-50',
            orange: 'border-orange-200 bg-orange-50',
            yellow: 'border-yellow-200 bg-yellow-50',
            blue: 'border-blue-200 bg-blue-50',
            purple: 'border-purple-200 bg-purple-50'
          };

          const corTexto = {
            red: 'text-red-700',
            orange: 'text-orange-700',
            yellow: 'text-yellow-700',
            blue: 'text-blue-700',
            purple: 'text-purple-700'
          };

          if (alerta.quantidade === 0) return null;

          return (
            <Card key={idx} className={`border-2 ${corClasses[alerta.cor]}`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className={`text-sm font-medium ${corTexto[alerta.cor]}`}>{alerta.tipo}</p>
                    <p className={`text-3xl font-bold ${corTexto[alerta.cor]} mt-2`}>{alerta.quantidade}</p>
                    <p className="text-xs text-slate-600 mt-1">
                      R$ {alerta.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                  <Icon className={`w-8 h-8 ${corTexto[alerta.cor]} opacity-50`} />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {carregando && <p role="status">Carregando alertas financeiros…</p>}
      {falha && <p role="alert">Não foi possível consultar todas as fontes autorizadas.</p>}
      {!carregando && !podeExibir && <p role="status">Alertas financeiros indisponíveis no contexto atual.</p>}
      {podeExibir && !carregando && !falha && alertas.every(a => a.quantidade === 0) && (
        <Card className="border-2 border-green-200 bg-green-50">
          <CardContent className="p-8 text-center" role="status" aria-live="polite">
            <CheckCircle2 className="w-16 h-16 text-green-600 mx-auto mb-4" aria-hidden />
            <p className="text-lg font-semibold text-green-800">Tudo em ordem!</p>
            <p className="text-sm text-green-700 mt-2">Nenhum alerta pendente nas fontes que você pode consultar.</p>
          </CardContent>
        </Card>
      )}
    </div></div>
  );
}
