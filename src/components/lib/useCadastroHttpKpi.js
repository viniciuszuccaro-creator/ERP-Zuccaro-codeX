import { getHttpProdutoApi } from '@/api/base44Client';
import { useEffect, useState } from 'react';
import { central360SessionKey, isHttpApiError } from '@/api/httpApiClient';
import { useQuery } from '@tanstack/react-query';
import { HTTP_CONTEXT_CHANGED, readErpHttpSession } from '@/api/erpHttpSession';

export function useCadastroHttpKpi(entity, { enabled, groupId, empresaId }, read) {
  const [generation, advance] = useState(0);
  useEffect(() => {
    const change = () => advance(value => value + 1);
    window.addEventListener(HTTP_CONTEXT_CHANGED, change);
    window.addEventListener('erp-cadastro-http-changed', change);
    return () => {
      window.removeEventListener(HTTP_CONTEXT_CHANGED, change);
      window.removeEventListener('erp-cadastro-http-changed', change);
    };
  }, []);
  const scope = readErpHttpSession();
  const sameSession = () => {
    const current = readErpHttpSession();
    return Boolean(scope?.token && scope.actorId && scope.groupId === groupId &&
      (scope.empresaId || null) === (empresaId || null) &&
      current?.token === scope.token && current.actorId === scope.actorId &&
      current.groupId === scope.groupId && current.empresaId === scope.empresaId);
  };
  const active = Boolean(enabled && sameSession());
  const result = useQuery({
    queryKey: ['cadastro-http-kpi', entity, scope?.actorId, central360SessionKey(scope?.token), groupId, empresaId, generation],
    enabled: active,
    retry: false,
    gcTime: 0,
    staleTime: 0,
    refetchOnWindowFocus: 'always',
    refetchInterval: 15000,
    queryFn: async ({ signal }) => {
      signal.throwIfAborted();
      if (!sameSession()) throw new Error('CONTEXT_CHANGED');
      const data = await read(signal);
      signal.throwIfAborted();
      if (!sameSession()) throw new Error('CONTEXT_CHANGED');
      return data;
    },
  });
  return {
    data: active && !result.error ? result.data : undefined,
    status: !active ? '—' : result.error
      ? (isHttpApiError(result.error) && [401, 403].includes(result.error.status) ? 'Acesso restrito' : 'Indisponível')
      : '…',
  };
}

export async function countHttpCatalogProdutos(signal) {
  const page = await getHttpProdutoApi().listCatalogPage({ limit: 0, offset: 0, signal });
  const total = page?.meta?.total;
  if (page?.meta?.limit !== 0 || !Number.isSafeInteger(total) || total < 0) {
    throw new Error("PRODUTO_TOTAL_INVALID");
  }
  return total;
}
