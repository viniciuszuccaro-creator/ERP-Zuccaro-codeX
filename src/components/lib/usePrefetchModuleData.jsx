/**
 * usePrefetchModuleData — Fase 2
 * Prefetch inteligente por módulo (disparado no hover da sidebar).
 * Usa o queryClient para pré-popular o cache antes da navegação.
 */
import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import usePermissions from '@/components/lib/usePermissions';
import { useContextoVisual } from '@/components/lib/useContextoVisual';

// Mapa: título da sidebar → entidades para prefetch (limite leve, sem sobrecarregar)
const MODULE_PREFETCH = {
  'CRM - Relacionamento':      [{ e: 'Cliente', p: ['Cadastros', 'Pessoas'],        s: 'nome',         d: 'asc'  },
                                { e: 'Oportunidade', p: ['CRM', 'Oportunidade'],   s: 'updated_date', d: 'desc' }],
  'Comercial e Vendas':        [{ e: 'Pedido', p: ['Comercial', 'Pedido'],         s: 'data_pedido',  d: 'desc' }],
  'Estoque e Almoxarifado':    [{ e: 'Produto', p: ['Estoque', 'Produtos'],        s: 'descricao',    d: 'asc'  }],
  'Compras e Suprimentos':     [{ e: 'OrdemCompra', p: ['Compras', 'OrdemCompra'],    s: 'data_solicitacao', d: 'desc' },
                                { e: 'Fornecedor', p: ['Cadastros', 'Pessoas'],     s: 'nome',         d: 'asc'  }],
  'Financeiro e Contábil':     [{ e: 'ContaReceber', p: ['Financeiro', 'ContaReceber'],   s: 'data_vencimento', d: 'asc' },
                                { e: 'ContaPagar', p: ['Financeiro', 'ContaPagar'],     s: 'data_vencimento', d: 'asc' }],
  'Expedição e Logística':     [{ e: 'Entrega', p: ['Expedicao', 'Entrega'],        s: 'updated_date', d: 'desc' }],
  'Fiscal e Tributário':       [{ e: 'NotaFiscal', p: ['Fiscal', 'NotaFiscal'],     s: 'data_emissao', d: 'desc' }],
  'Recursos Humanos':          [{ e: 'Colaborador', p: ['Cadastros', 'Pessoas'],    s: 'nome_completo', d: 'asc' }],
};

// TTL do prefetch: não refaz se dado tiver menos de 60s
const PREFETCH_STALE_MS = 60_000;
// Limite de itens por entidade no prefetch (leve)
const PREFETCH_LIMIT = 20;

export function usePrefetchModuleData() {
  const queryClient = useQueryClient();
  const { contextoCanonico, contextoValido, isLoading: loadingContext } = useContextoVisual();
  const { user, hasPermission, isLoading: loadingPermissions } = usePermissions();
  const { groupId, empresaId, scopeType } = contextoCanonico;
  const actorId = user?.id;

  const prefetch = useCallback((moduleTitle) => {
    const specs = MODULE_PREFETCH[moduleTitle];
    if (!Array.isArray(specs)) return;

    if (loadingContext || loadingPermissions || !actorId || !contextoValido) return;
    const ctxFilter = scopeType === 'grupo' ? { group_id: groupId } : { group_id: groupId, empresa_id: empresaId };

    specs.forEach(({ e: entityName, s: sortField, d: sortDirection, p: [module, section] }) => {
      if (hasPermission(module, section, 'visualizar') !== true) return;
      const qKey = ['entityListSorted', entityName,
        JSON.stringify(ctxFilter), sortField, sortDirection,
        PREFETCH_LIMIT, 1, PREFETCH_LIMIT, actorId, scopeType];

      // Só prefetch se não houver dado fresco
      const existing = queryClient.getQueryState(qKey);
      if (existing?.dataUpdatedAt && Date.now() - existing.dataUpdatedAt < PREFETCH_STALE_MS) return;

      queryClient.prefetchQuery({
        queryKey: qKey,
        queryFn: async () => {
          const res = await base44.functions.invoke('entityListSorted', {
            entityName,
            filter: ctxFilter,
            sortField,
            sortDirection,
            limit: PREFETCH_LIMIT,
          });
          return Array.isArray(res?.data) ? res.data : [];
        },
        staleTime: PREFETCH_STALE_MS,
      });
    });
  }, [queryClient, groupId, empresaId, scopeType, contextoValido, actorId, loadingContext, loadingPermissions, hasPermission]);

  return { prefetch };
}

export default usePrefetchModuleData;