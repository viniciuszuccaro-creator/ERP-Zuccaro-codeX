/**
 * CadastrosTableUniversal — tabela sob demanda para Cadastros Gerais
 * Zero fetch até activated=true; busca/paginação server-side; estados distintos
 * (permissão / contexto / carregando / erro / vazio / ok); descarta stale ao trocar empresa.
 */
import React, { useState, useEffect, useMemo, useRef } from "react";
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
import { resolveCadastroListGateState } from "@/components/cadastros/cadastrosSearchFilter";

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
  /** Só consulta após o clique/ativação explícita. */
  activated = false,
}) {
  const queryClient = useQueryClient();
  const { filterInContext, empresaAtual, grupoAtual, contexto } = useContextoVisual();
  const { canEdit, canDelete, hasPermission, user, isLoading: permissionsLoading } = usePermissions();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  const contextoValido = Boolean(groupId || empresaId);
  const podeVisualizar = !permissionsLoading && (
    hasPermission("Cadastros", entityName, "visualizar") || hasPermission("Cadastros", null, "visualizar")
  );
  const podeEditar = canEdit("Cadastros", entityName) || canEdit("Cadastros", null);
  const podeExcluir = canDelete("Cadastros", entityName) || canDelete("Cadastros", null);
  const permissaoVisualizar = `Cadastros.${entityName}.visualizar`;
  const permissaoEditar = `Cadastros.${entityName}.editar`;
  const permissaoExcluir = `Cadastros.${entityName}.excluir`;
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortField, setSortField] = useState("-updated_date");
  const requestSeq = useRef(0);
  const scopeKey = JSON.stringify([entityName, groupId, empresaId, contexto, user?.id]);
  const [pagination, setPagination] = useState({ scopeKey, page: 1 });
  const currentPage = pagination.scopeKey === scopeKey ? pagination.page : 1;

  const setCurrentPage = (nextPage) => {
    setPagination((previous) => {
      const page = previous.scopeKey === scopeKey ? previous.page : 1;
      return { scopeKey, page: typeof nextPage === "function" ? nextPage(page) : nextPage };
    });
  };

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 350);
    return () => clearTimeout(timer);
  }, [search]);

  // Troca de empresa/grupo: reseta página e invalida lista anterior.
  useEffect(() => {
    setPagination({ scopeKey, page: 1 });
    requestSeq.current += 1;
    queryClient.removeQueries({ queryKey: [entityName], exact: false });
  }, [scopeKey, entityName, queryClient]);

  const searchFilter = useMemo(() => {
    if (!debouncedSearch) return {};
    const term = debouncedSearch.toLowerCase();
    const searchableColumns = columns.filter(c => c.searchable !== false).map(c => c.field);
    if (searchableColumns.length === 0) return {};
    return { $or: searchableColumns.map(f => ({ [f]: { $regex: term, $options: "i" } })) };
  }, [debouncedSearch, columns]);

  const canFetch = activated && contextoValido && podeVisualizar;
  const pageScopeKey = useMemo(
    () => [entityName, "cadastros-table", empresaAtual?.id, grupoAtual?.id, contexto, user?.id],
    [entityName, empresaAtual?.id, grupoAtual?.id, contexto, user?.id],
  );

  const { data: pageData, isFetching, isError, error, refetch, isPaused } = useQuery({
    queryKey: [...pageScopeKey, sortField, currentPage, pageSize, debouncedSearch, groupId, empresaId],
    queryFn: async ({ queryKey, signal }) => {
      const seq = ++requestSeq.current;
      const skip = (currentPage - 1) * pageSize;
      try {
        const records = await filterInContext(entityName, searchFilter, sortField, pageSize + 1, undefined, skip);
        if (signal?.aborted || seq !== requestSeq.current) {
          const stale = new Error("STALE_CADASTROS_LIST");
          stale.name = "StaleCadastrosList";
          throw stale;
        }
        const rows = Array.isArray(records) ? records : [];
        return { items: rows.slice(0, pageSize), hasNext: rows.length > pageSize };
      } catch (caught) {
        if (caught?.name === "StaleCadastrosList") throw caught;
        const failure = /** @type {{status?: number, response?: {status?: number}} | null} */ (caught);
        const status = failure?.status ?? failure?.response?.status;
        if (status !== 401 && status !== 403) throw caught;

        const otherPages = {
          queryKey: pageScopeKey,
          predicate: (query) => query.queryKey !== queryKey,
        };
        await queryClient.cancelQueries(otherPages);
        queryClient.setQueriesData(otherPages, null);
        return null;
      }
    },
    enabled: canFetch,
    staleTime: (query) => query.state.data === null ? 0 : 45_000,
    gcTime: 120_000,
    refetchOnWindowFocus: false,
    retry: (failureCount, err) => err?.name !== "StaleCadastrosList" && failureCount < 1,
  });

  const paginaConfirmada = canFetch && Boolean(pageData);
  const items = paginaConfirmada ? pageData.items : [];
  const carregandoPagina = canFetch && !paginaConfirmada && isFetching;
  const aguardandoConexao = canFetch && !paginaConfirmada && isPaused;
  const hasNext = paginaConfirmada && pageData.hasNext;
  const leituraAnteriorVisivel = paginaConfirmada && isError && !isFetching && error?.name !== "StaleCadastrosList";

  useEffect(() => {
    if (!canFetch) return undefined;
    const api = base44.entities?.[entityName];
    if (!api?.subscribe) return undefined;
    const unsub = api.subscribe(() => {
      queryClient.invalidateQueries({ queryKey: pageScopeKey });
    });
    return unsub;
  }, [entityName, queryClient, canFetch, pageScopeKey]);

  const listState = resolveCadastroListGateState({
    activated,
    contextoValido,
    permitido: podeVisualizar,
    isLoading: carregandoPagina || permissionsLoading,
    isError: !paginaConfirmada && isError && error?.name !== "StaleCadastrosList",
    itemCount: items.length,
  });

  const handleSort = (field) => {
    const isCurrentSort = sortField.replace(/^-/, "") === field;
    setSortField(isCurrentSort && sortField.startsWith("-") ? field : `-${field}`);
    setCurrentPage(1);
  };

  const formatValue = (value, column) => {
    if (value === null || value === undefined) return "—";
    if (column.type === "date") return new Date(value).toLocaleDateString("pt-BR");
    if (column.type === "boolean") return value ? "✓" : "—";
    if (column.type === "number") return Number(value).toLocaleString("pt-BR");
    return String(value).substring(0, 60);
  };

  const getStatusColor = (value) => {
    return STATUS_COLORS[value] || "bg-slate-50 text-slate-600 border-slate-200";
  };

  const renderGate = () => {
    if (aguardandoConexao) {
      return (
        <div role="status" className="p-8 text-center text-slate-600" data-list-state="carregando">
          Aguardando conexão para carregar os registros.
        </div>
      );
    }
    switch (listState) {
      case "idle":
        return (
          <div className="p-8 text-center text-slate-500" role="status" data-list-state="idle">
            Clique em uma entidade para carregar a listagem.
          </div>
        );
      case "sem_contexto":
        return (
          <div className="p-8 text-center text-amber-700" role="alert" data-list-state="sem_contexto">
            Selecione grupo ou empresa antes de listar registros.
          </div>
        );
      case "sem_permissao":
        return (
          <div className="p-8 text-center text-red-700" role="alert" data-list-state="sem_permissao">
            Sem permissão para visualizar este cadastro.
          </div>
        );
      case "carregando":
        return (
          <div className="space-y-3 p-6" role="status" aria-busy="true" data-list-state="carregando">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-10" />
            ))}
          </div>
        );
      case "erro":
        return (
          <div className="p-8 text-center space-y-3" role="alert" data-list-state="erro">
            <p className="text-red-700">Não foi possível carregar os registros.</p>
            <Button type="button" size="sm" variant="outline" onClick={() => refetch()}>
              Tentar novamente
            </Button>
          </div>
        );
      case "vazio":
        return (
          <div className="p-8 text-center text-slate-500" role="status" data-list-state="vazio">
            Nenhum registro encontrado neste contexto.
          </div>
        );
      default:
        return null;
    }
  };

  const mostrarTabela = listState === "ok" || (listState === "vazio" && currentPage > 1);
  const mostrarPaginacao = canFetch && (currentPage > 1 || items.length > 0);

  return (
    <div className="space-y-4" data-cadastros-table={entityName} data-list-state={listState}>
      <div className="relative">
        <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" aria-hidden />
        <Input
          type="search"
          autoComplete="off"
          spellCheck={false}
          aria-label={`Buscar registros de ${entityName}`}
          placeholder="Buscar…"
          value={search}
          disabled={!canFetch}
          onChange={(e) => {
            setSearch(e.target.value);
            setCurrentPage(1);
          }}
          className="pl-10 bg-white border-slate-200"
          data-permission={permissaoVisualizar}
          data-action={`Cadastros.${entityName}.buscar`}
        />
      </div>

      <Card className="rounded-sm border-slate-200 shadow-sm overflow-hidden">
        <CardContent className="p-0">
          {leituraAnteriorVisivel && (
            <div role="status" className="px-4 py-2 text-xs text-amber-800">Falha ao atualizar. Exibindo a última leitura.</div>
          )}
          {!mostrarTabela ? (
            renderGate()
          ) : items.length === 0 ? (
            <div className="p-8 text-center text-slate-500" role="status" data-list-state="vazio">
              Nenhum registro encontrado neste contexto.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm" aria-label={`Tabela de ${entityName}`}>
                <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
                  <tr>
                    {columns.map((col) => (
                      <th
                        key={col.field}
                        className="px-4 py-3 text-left font-medium text-slate-700 cursor-pointer hover:bg-slate-100 transition-colors"
                        onClick={() => col.sortable !== false && handleSort(col.field)}
                      >
                        <div className="flex items-center gap-2 w-full justify-between">
                          <span>{col.label}</span>
                          {col.sortable !== false && (
                            <span className="text-xs">
                              {sortField.replace(/^-/, "") === col.field ? (
                                sortField.startsWith("-") ? (
                                  <ChevronDown className="w-4 h-4 inline" />
                                ) : (
                                  <ChevronUp className="w-4 h-4 inline" />
                                )
                              ) : (
                                <span className="w-4 h-4 inline opacity-20">⟨⟩</span>
                              )}
                            </span>
                          )}
                        </div>
                      </th>
                    ))}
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
                              className="h-8 w-8 p-0 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-sm"
                              title="Visualizar"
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
                              className="h-8 w-8 p-0 text-slate-600 hover:text-green-600 hover:bg-green-50 rounded-sm"
                              title="Editar"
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
                                if (window.confirm(`Regra-Mae: confirma excluir este registro de ${entityName}? Esta acao sera auditada.`)) {
                                  onDelete(item);
                                }
                              }}
                              disabled={!podeExcluir}
                              className="h-8 w-8 p-0 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-sm"
                              title="Deletar"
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

      {mostrarPaginacao && (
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
              className="h-8 text-xs rounded-sm"
            >
              ← Anterior
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setCurrentPage(p => p + 1)}
              disabled={!hasNext}
              className="h-8 text-xs rounded-sm"
            >
              Próxima →
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
