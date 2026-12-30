import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import usePermissions from '@/components/lib/usePermissions';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import { summarizePropagation } from './propagacaoEvidencia';

export default function DashboardPropagacaoMonitor() {
  const { filterInContext, contextoCanonico, contextoValido } = useContextoVisual();
  const { user, isLoading, hasPermission } = usePermissions();
  const { groupId, scopeType, empresaId } = contextoCanonico;
  const canRead = !isLoading && Boolean(user?.id) && contextoValido && (
    hasPermission('Sistema', 'Auditoria', 'visualizar') || hasPermission('Sistema', 'Logs', 'visualizar')
  );

  const query = useQuery({
    queryKey: ['propagacoes', user?.id, groupId, scopeType, empresaId],
    queryFn: async () => {
      const rows = await filterInContext('AuditLog', {
        entidade: 'PropagacaoAutomatica',
        tipo_auditoria: 'sincronizacao',
      }, '-data_hora', 20);
      if (!Array.isArray(rows)) throw new Error('Histórico de sincronizações inválido');
      return rows;
    },
    enabled: canRead,
    staleTime: 30000,
  });

  const summary = canRead && query.isSuccess
    ? summarizePropagation(query.data, contextoCanonico)
    : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Propagação Automática por Eventos</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {!canRead && <p role="status">A consulta requer um contexto autorizado e acesso à auditoria.</p>}
        {canRead && query.isPending && <p role="status">Carregando histórico…</p>}
        {canRead && query.isError && (
          <div className="space-y-2">
            <p role="alert">Não foi possível consultar o histórico de sincronizações.</p>
            <Button type="button" variant="outline" disabled={query.isFetching} onClick={() => void query.refetch()}>
              Tentar novamente
            </Button>
          </div>
        )}
        {summary && (summary.rows.length ? (
          <>
            <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div><dt>Sucessos confirmados</dt><dd>{summary.success}</dd></div>
              <div><dt>Erros confirmados</dt><dd>{summary.errors}</dd></div>
              <div><dt>Sem confirmação</dt><dd>{summary.unknown}</dd></div>
              <div><dt>Taxa entre confirmados</dt><dd>{summary.rate === null ? 'Indisponível' : `${summary.rate}%`}</dd></div>
            </dl>
            <ul aria-label="Sincronizações registradas" className="divide-y">
              {summary.rows.map((row) => (
                <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span>{row.descricao || 'Sincronização registrada'}</span>
                  <Badge variant="outline">
                    {row.dados_novos?.sucesso === true ? 'Sucesso' : row.dados_novos?.sucesso === false ? 'Erro' : 'Sem confirmação'}
                  </Badge>
                </li>
              ))}
            </ul>
          </>
        ) : <p role="status">Nenhuma sincronização registrada para este contexto.</p>)}
      </CardContent>
    </Card>
  );
}
