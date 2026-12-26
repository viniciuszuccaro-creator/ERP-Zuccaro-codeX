import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44, isLocalOnlyMode } from '@/api/base44Client';
import { useUser } from '@/components/lib/UserContext';

const SEARCH_FIELDS_POR_ENTIDADE = {
  Pedido: ['numero_pedido', 'cliente_nome', 'vendedor', 'origem_pedido', 'obra_destino_nome', 'forma_pagamento'],
  OrcamentoCliente: ['numero_orcamento', 'cliente_nome', 'vendedor_responsavel', 'descricao', 'observacoes'],
  PedidoExterno: ['numero_pedido_externo', 'cliente_nome', 'cliente_cpf_cnpj', 'cliente_email', 'cliente_telefone', 'id_externo'],
  Produto: ['descricao', 'codigo', 'codigo_barras', 'grupo_produto_nome', 'marca_nome'],
  Cliente: ['nome', 'razao_social', 'nome_fantasia', 'cpf', 'cnpj'],
  Fornecedor: ['nome', 'razao_social', 'nome_fantasia', 'cnpj', 'cpf'],
  Transportadora: ['razao_social', 'nome_fantasia', 'cnpj'],
  Colaborador: ['nome_completo', 'cpf', 'email', 'cargo'],
};

const SEARCH_FIELDS_PADRAO = [
  'nome', 'razao_social', 'nome_fantasia', 'nome_completo', 'descricao', 'titulo', 'codigo',
  'nome_cargo', 'nome_departamento', 'nome_turno', 'nome_rota', 'nome_modelo',
  'nome_perfil', 'nome_do_grupo', 'nome_condicao', 'nome_grupo',
  'nome_marca', 'nome_conta', 'sigla', 'placa', 'codigo_banco', 'cpf_cnpj',
];

function buildSearchFilter(filter, search, entityName) {
  const term = String(search || '').trim();
  if (!term) return filter || {};
  const campos = SEARCH_FIELDS_POR_ENTIDADE[entityName] || SEARCH_FIELDS_PADRAO;
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const or = campos.map(f => ({ [f]: { $regex: escaped, $options: 'i' } }));
  return { $and: [filter || {}, { $or: or }] };
}

const UNSORTABLE_BACKEND = new Set(['contatos', 'documentos', 'locais_entrega', 'lotes', 'itens']);

export default function useVisualizadorQuery({
  ENTITY, readFilter, sortField, sortDir, page, pageSize, debouncedSearch,
  empresaId, groupId, contextoValido, canViewCadastro, lastGoodData, everLoadedRef,
}) {
  const { user } = useUser();
  const sort = `${sortDir === 'desc' ? '-' : ''}${UNSORTABLE_BACKEND.has(sortField) ? 'updated_date' : sortField === 'id' ? 'created_date' : sortField}`;
  const filter = buildSearchFilter(readFilter, debouncedSearch, ENTITY);
  const scope = JSON.stringify([ENTITY, empresaId, groupId, user?.id, filter, sort, pageSize]);
  const cursorsRef = useRef({ scope, positions: new Map([[0, undefined]]) });
  if (cursorsRef.current.scope !== scope) cursorsRef.current = { scope, positions: new Map([[0, undefined]]) };
  const queryKey = ['viz-v33', ENTITY, scope, page];
  const { data, isFetching, isError, status } = useQuery({
    queryKey,
    queryFn: async () => {
      if (isLocalOnlyMode) {
        const res = await base44.functions.invoke('entityListSorted', {
          entityName: ENTITY, filter, sortField: sort.replace(/^-/, ''), sortDirection: sortDir,
          limit: pageSize, skip: (page - 1) * pageSize,
        });
        return { items: res.data, has_more: res.data.length === pageSize };
      }
      const api = base44.entities[ENTITY];
      const positions = cursorsRef.current.positions;
      const target = (page - 1) * pageSize;
      if (target === 0) { positions.clear(); positions.set(0, undefined); }
      let offset = Math.max(...[...positions.keys()].filter(n => n <= target));
      let cursor = positions.get(offset);
      while (offset < target) {
        const skipped = await api.filter(filter, { sort, limit: Math.min(1000, target - offset), cursor, fields: ['id'] });
        if (!skipped.items.length || !skipped.has_more) return { items: [], has_more: false };
        offset += skipped.items.length;
        cursor = skipped.next_cursor;
        positions.set(offset, cursor);
      }
      const result = await api.filter(filter, { sort, limit: pageSize, cursor });
      if (result.has_more) positions.set(target + result.items.length, result.next_cursor);
      return result;
    },
    staleTime: 120_000, gcTime: 600_000, retry: 0,
    refetchOnWindowFocus: false,
    enabled: !!ENTITY && contextoValido && canViewCadastro,
  });
  const items = data?.items || [];
  useEffect(() => {
    lastGoodData.current = data?.items || [];
    everLoadedRef.current = data !== undefined;
  }, [data, scope, page, lastGoodData, everLoadedRef]);
  return { items, isFetching, isError, status, queryKey, hasMore: data?.has_more };
}
