/**
 * CadastrosTableUniversal — tabela super otimizada para cadastros
 * Paginação server-side, ordenação rápida, busca debounced, real-time updates
 * Sem travamento, sem pulos, UI moderna com status colors
 */
import React, { useState, useEffect, useMemo } from "react";
import { formatarDataCadastro } from './formatarDataCadastro';
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { ChevronUp, ChevronDown, Search, Edit, Trash2, Eye } from "lucide-react";

const STATUS_COLORS = {
  Ativo: "bg-green-100 text-green-700 border-green-300",
  "Em Análise": "bg-blue-100 text-blue-700 border-blue-300",
  Inativo: "bg-slate-100 text-slate-700 border-slate-300",
  Prospect: "bg-yellow-100 text-yellow-700 border-yellow-300",
  Bloqueado: "bg-red-100 text-red-700 border-red-300",
};

export default function CadastrosTableUniversal({
  entityName,
  columns = [],
  pageSize = 20,
  onEdit = null,
  onDelete = null,
  onView = null,
}) {
  const queryClient = useQueryClient();
  const { filterInContext, empresaAtual, grupoAtual, contexto, contextoValido, isLoading: carregandoContexto } = useContextoVisual();
  const { canEdit, canDelete, hasPermission, user, isLoading: carregandoPermissoes } = usePermissions();
  const podeVisualizar = !carregandoPermissoes && (hasPermission("Cadastros", entityName, "visualizar") || hasPermission("Cadastros", null, "visualizar"));
  const podeConsultar = podeVisualizar && contextoValido && !carregandoContexto;
  const podeEditar = canEdit("Cadastros", entityName) || canEdit("Cadastros", null);
  const podeExcluir = canDelete("Cadastros", entityName) || canDelete("Cadastros", null);
  const permissaoVisualizar = `Cadastros.${entityName}.visualizar`;
  const permissaoEditar = `Cadastros.${entityName}.editar`;
  const permissaoExcluir = `Cadastros.${entityName}.excluir`;
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortField, setSortField] = useState("-updated_date");
  const scopeKey = JSON.stringify([entityName, grupoAtual?.id, empresaAtual?.id, contexto, user?.id]);
  const [pagination, setPagination] = useState({ scopeKey, page: 1 });
  const currentPage = pagination.scopeKey === scopeKey ? pagination.page : 1;

  useEffect(() => {
    setPagination({ scopeKey, page: 1 });
  }, [scopeKey]);

  const setCurrentPage = (nextPage) => {
    setPagination((previous) => {
      const page = previous.scopeKey === scopeKey ? previous.page : 1;
      return { scopeKey, page: typeof nextPage === "function" ? nextPage(page) : nextPage };
    });
  };

  // Debounce search 350ms
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 350);
    return () => clearTimeout(timer);
  }, [search]);

  // Build search filter
  const searchFilter = useMemo(() => {
    if (!debouncedSearch) return {};
    const term = debouncedSearch.toLowerCase();
    const searchableColumns = columns.filter(c => c.searchable !== false).map(c => c.field);
    if (searchableColumns.length === 0) return {};
    return { $or: searchableColumns.map(f => ({ [f]: { $regex: term, $options: "i" } })) };
  }, [debouncedSearch, columns]);

  const pageScopeKey = [entityName, "cadastros-table", empresaAtual?.id, grupoAtual?.id, contexto, user?.id];

  // Fetch data server-side
  const { data: pageData, isFetching, isError, isPaused } = useQuery({
    queryKey: [...pageScopeKey, sortField, currentPage, pageSize, debouncedSearch],
    queryFn: async ({ queryKey }) => {
      const skip = (currentPage - 1) * pageSize;
      try {
        const records = await filterInContext(entityName, searchFilter, sortField, pageSize + 1, undefined, skip);
        return { items: records.slice(0, pageSize), hasNext: records.length > pageSize };
      } catch (error) {
        const failure = /** @type {{status?: number, response?: {status?: number}} | null} */ (error);
        const status = failure?.status ?? failure?.response?.status;
        if (status !== 401 && status !== 403) throw error;

        const otherPages = {
          queryKey: pageScopeKey,
          predicate: (query) => query.queryKey !== queryKey,
        };
        await queryClient.cancelQueries(otherPages);
        queryClient.setQueriesData(otherPages, null);
        return null;
      }
    },
    enabled: podeConsultar,
    staleTime: (query) => query.state.data === null ? 0 : 45_000,
    gcTime: 120_000,
    refetchOnWindowFocus: false,
  });

  const paginaConfirmada = podeConsultar && Boolean(pageData);
  const items = paginaConfirmada ? pageData.items : [];
  const carregandoPagina = podeConsultar && !paginaConfirmada && isFetching;
  const aguardandoConexao = podeConsultar && !paginaConfirmada && isPaused;
  const hasNext = paginaConfirmada && pageData.hasNext;

  // Real-time updates
  useEffect(() => {
    if (!podeConsultar) return;
    const api = base44.entities?.[entityName];
    if (!api?.subscribe) return;
    const unsub = api.subscribe((evt) => {
      queryClient.invalidateQueries({ queryKey: [entityName] });
    });
    return unsub;
  }, [entityName, podeConsultar, queryClient]);

  const handleSort = (field) => {
    const isCurrentSort = sortField.replace(/^-/, "") === field;
    setSortField(isCurrentSort && sortField.startsWith("-") ? field : `-${field}`);
    setCurrentPage(1);
  };

  const formatValue = (value, column) => {
    if (value === null || value === undefined) return "—";
    if (column.type === "date") return formatarDataCadastro(value) ?? String(value);
    if (column.type === "boolean") return value ? "✓" : "—";
    if (column.type === "number") return Number(value).toLocaleString("pt-BR");
    return String(value).substring(0, 60);
  };

  const getStatusColor = (value) => {
    return STATUS_COLORS[value] || "bg-slate-50 text-slate-600 border-slate-200";
  };

  const renderLoading = () => (
    <div className="space-y-3 p-6">
      {[...Array(5)].map((_, i) => (
        <Skeleton key={i} className="h-10" />
      ))}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" aria-hidden />
        <Input
          type="search"
          autoComplete="off"
          spellCheck={false}
          aria-label={`Buscar registros de ${entityName}`}
          placeholder="Buscar…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setCurrentPage(1);
          }}
          className="pl-10 bg-white border-slate-200"
          data-permission={permissaoVisualizar}
          data-action={`Cadastros.${entityName}.buscar`}
        />
      </div>

      {/* Table */}
      <Card className="rounded-sm border-slate-200 shadow-sm overflow-hidden">
        <CardContent className="p-0">
          {paginaConfirmada && isError && !isFetching && (
            <div role="status" className="px-4 py-2 text-xs text-amber-800">Falha ao atualizar. Exibindo a última leitura.</div>
          )}
          {carregandoPermissoes ? (
            renderLoading()
          ) : !podeVisualizar ? (
            <div className="p-8 text-center text-slate-600">Sem permissão para visualizar os registros.</div>
          ) : carregandoContexto ? (
            renderLoading()
          ) : !contextoValido ? (
            <div role="status" className="p-8 text-center text-slate-600">Selecione um grupo ou empresa para consultar os registros.</div>
          ) : carregandoPagina ? (
            renderLoading()
          ) : aguardandoConexao ? (
            <div role="status" className="p-8 text-center text-slate-600">Aguardando conexão para carregar os registros.</div>
          ) : !paginaConfirmada ? (
            <div role="alert" className="p-8 text-center text-slate-600">Não foi possível carregar os registros.</div>
          ) : items.length === 0 ? (
            <div className="p-8 text-center text-slate-500" role="status">Nenhum registro encontrado</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm" aria-label="Tabela Cadastros Table Universal">
                <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
                  <tr>
                    {columns.map((col) => {
                      const ordenada = sortField.replace(/^-/, "") === col.field;
                      const descendente = sortField.startsWith("-");
                      const SortIcon = descendente ? ChevronDown : ChevronUp;

                      return (
                        <th
                          key={col.field}
                          scope="col"
                          aria-sort={ordenada ? (descendente ? "descending" : "ascending") : undefined}
                          className="text-left font-medium text-slate-700"
                        >
                          {col.sortable === false ? (
                            <span className="block px-4 py-3">{col.label}</span>
                          ) : (
                            <button
                              type="button"
                              className="flex min-h-11 w-full items-center justify-between gap-2 px-4 py-2 text-left hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2"
                              onClick={() => handleSort(col.field)}
                            >
                              {col.label}
                              {ordenada ? (
                                <SortIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                              ) : (
                                <span className="shrink-0 text-slate-500" aria-hidden="true">⟨⟩</span>
                              )}
                            </button>
                          )}
                        </th>
                      );
                    })}
                    <th className="px-4 py-3 text-center font-medium text-slate-700 w-24">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                      {columns.map((col) => (
                        <td key={col.field} className="px-4 py-3 text-slate-600">
                          {col.field === "status" ? (
                            <Badge
                              variant="outline"
                              className={`text-xs rounded-sm ${getStatusColor(item[col.field])}`}
                            >
                              {formatValue(item[col.field], col)}
                            </Badge>
                          ) : (
                            formatValue(item[col.field], col)
                          )}
                        </td>
                      ))}
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          {onView && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => onView(item)}
                              className="min-h-11 min-w-11 p-0 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-sm"
                              title="Visualizar" aria-label="Visualizar"
                              data-permission={permissaoVisualizar}
                              data-action={`Cadastros.${entityName}.visualizar`}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                          )}
                          {onEdit && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => onEdit(item)}
                              disabled={!podeEditar}
                              className="min-h-11 min-w-11 p-0 text-slate-600 hover:text-green-600 hover:bg-green-50 rounded-sm"
                              title="Editar" aria-label="Editar"
                              data-permission={permissaoEditar}
                              data-action={`Cadastros.${entityName}.editar`}
                              data-sensitive="true"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                          )}
                          {onDelete && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                if (window.confirm(`Regra-Mãe: confirma excluir este registro de ${entityName}? Esta ação será auditada.`)) {
                                  onDelete(item);
                                }
                              }}
                              disabled={!podeExcluir}
                              className="min-h-11 min-w-11 p-0 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-sm"
                              title="Deletar" aria-label="Excluir"
                              data-permission={permissaoExcluir}
                              data-action={`Cadastros.${entityName}.excluir`}
                              data-sensitive="true"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {podeConsultar && (currentPage > 1 || items.length > 0) && (
        <div className="flex items-center justify-between px-2">
          <span className="text-xs text-slate-500" aria-live="polite">
            Página {currentPage}
            {paginaConfirmada ? ` • ${items.length} registro(s)` : carregandoPagina ? " • Carregando…" : aguardandoConexao ? " • Aguardando conexão" : " • Indisponível"}
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="min-h-11 text-xs rounded-sm"
            >
              ← Anterior
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setCurrentPage(p => p + 1)}
              disabled={!hasNext}
              className="min-h-11 text-xs rounded-sm"
            >
              Próxima →
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
