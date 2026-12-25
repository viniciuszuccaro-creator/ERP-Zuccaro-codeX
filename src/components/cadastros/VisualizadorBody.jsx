import React from "react";
import { RefreshCw, AlertCircle } from "lucide-react";
import VisualizadorToolbar from "@/components/cadastros/VisualizadorToolbar";
import VisualizadorTableBody from "@/components/cadastros/VisualizadorTableBody";
import VisualizadorModal from "@/components/cadastros/VisualizadorModal";

export default function VisualizadorBody({
  ENTITY,
  TITULO,
  COLUMNS,
  IconeProp,
  windowMode = false,
  totalCount,
  countsLoading = false,
  countError = false,
  hasMore,
  search = "",
  setSearch,
  pageSize = 20,
  setPageSize,
  setPage,
  sortField,
  sortDir,
  handleSortDropdown,
  isFetching = false,
  items = [],
  onRefresh,
  FormComponent,
  onNew,
  contextoValido = false,
  canCreateCadastro = false,
  canExportCadastro = true,
  effSelectedCount = 0,
  onDeleteSelected,
  canDeleteCadastro = false,
  showCrossPageBanner = false,
  crossPageAll = false,
  selectedIds,
  deselectedIds,
  handleActivateCrossPage,
  handleCancelSelection,
  isError = false,
  everLoadedRef,
  lastGoodData,
  debouncedSearch,
  handleSort,
  isItemSelected,
  handleItemCheck,
  allPageSelected = false,
  somePageSelected = false,
  handleToggleSelectPage,
  canEditCadastro = false,
  onEdit,
  onDelete,
  queryClient,
  invalidateAll,
  extraColors,
  page = 1,
  formProps,
  formKey,
  editItem,
  editError,
  isSaving = false,
  onClose,
}) {
  const semContexto = !contextoValido;
  const totalPages = Number.isFinite(totalCount)
    ? Math.max(1, Math.ceil(totalCount / pageSize))
    : null;
  const hasNext =
    hasMore ?? (items.length >= pageSize && (totalPages === null || page < totalPages));

  const content = (
    <div className="flex flex-col h-full gap-2 min-h-0 w-full">
      {semContexto && (
        <div className="bg-amber-50 border border-amber-200 rounded-sm px-3 py-2 text-xs text-amber-800 flex items-center gap-2 shrink-0">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-500" />
          <span>
            Selecione uma empresa ou grupo para filtrar os registros por contexto multiempresa.
          </span>
        </div>
      )}

      <VisualizadorToolbar
        ENTITY={ENTITY}
        TITULO={TITULO}
        COLUMNS={COLUMNS}
        totalCount={totalCount}
        countsLoading={countsLoading}
        search={search}
        setSearch={setSearch}
        pageSize={pageSize}
        setPageSize={setPageSize}
        setPage={setPage}
        sortField={sortField}
        sortDir={sortDir}
        handleSortDropdown={handleSortDropdown}
        isFetching={isFetching}
        items={items}
        onRefresh={onRefresh}
        FormComponent={FormComponent}
        onNew={onNew}
        contextoValido={contextoValido}
        canCreateCadastro={canCreateCadastro}
        canExportCadastro={canExportCadastro}
        effSelectedCount={effSelectedCount}
        onDeleteSelected={onDeleteSelected}
        canDeleteCadastro={canDeleteCadastro}
      />

      {showCrossPageBanner && (
        <div className="bg-amber-50 border border-amber-200 rounded-sm px-3 py-1.5 text-xs text-amber-800 flex items-center gap-2 flex-wrap shrink-0">
          <span className="font-medium">
            {selectedIds?.size || 0} selecionados nesta página.
          </span>
          <button
            type="button"
            onClick={handleActivateCrossPage}
            className="text-blue-600 hover:text-blue-800 underline font-semibold"
          >
            Selecionar todos os {totalCount} registros
          </button>
          <button
            type="button"
            onClick={handleCancelSelection}
            className="ml-auto text-slate-500 underline"
          >
            Cancelar
          </button>
        </div>
      )}

      {crossPageAll && (
        <div className="bg-blue-50 border border-blue-200 rounded-sm px-3 py-1.5 text-xs text-blue-700 flex items-center gap-2 flex-wrap shrink-0">
          <span>
            {(deselectedIds?.size || 0) > 0
              ? `✓ ${Math.max(0, totalCount - deselectedIds.size)} de ${totalCount} selecionados (${deselectedIds.size} desmarcado${deselectedIds.size > 1 ? "s" : ""})`
              : `✓ Todos os ${totalCount} registros selecionados`}
          </span>
          <button
            type="button"
            onClick={handleCancelSelection}
            className="ml-auto text-blue-500 underline"
          >
            Cancelar seleção
          </button>
        </div>
      )}

      {countError && (
        <div
          role="alert"
          className="w-full rounded-sm border border-slate-200 bg-slate-50 p-2 text-xs text-slate-600"
        >
          Não foi possível atualizar a contagem; a lista continua disponível.
          <button
            type="button"
            onClick={onRefresh}
            className="ml-2 underline text-blue-600"
          >
            Tentar novamente
          </button>
        </div>
      )}

      <div className="flex-1 overflow-auto rounded-sm border border-slate-200 bg-white min-h-0 relative">
        {isFetching && items.length > 0 && (
          <div className="absolute top-0 right-0 z-20 bg-blue-500/10 text-blue-600 text-[10px] px-2 py-0.5 flex items-center gap-1 rounded-bl">
            <RefreshCw className="w-2.5 h-2.5 animate-spin" /> atualizando…
          </div>
        )}
        {isError && items.length > 0 && (
          <div className="absolute top-0 right-0 z-20 bg-red-500/10 text-red-600 text-[10px] px-2 py-0.5 flex items-center gap-1 rounded-bl">
            <AlertCircle className="w-2.5 h-2.5" /> erro — exibindo cache
          </div>
        )}
        <VisualizadorTableBody
          ENTITY={ENTITY}
          TITULO={TITULO}
          COLUMNS={COLUMNS}
          items={items}
          isFetching={isFetching}
          isError={isError}
          everLoadedRef={everLoadedRef}
          lastGoodData={lastGoodData}
          debouncedSearch={debouncedSearch}
          sortField={sortField}
          sortDir={sortDir}
          onSort={handleSort}
          isItemSelected={isItemSelected}
          handleItemCheck={handleItemCheck}
          allPageSelected={allPageSelected}
          somePageSelected={somePageSelected}
          handleToggleSelectPage={handleToggleSelectPage}
          canDeleteCadastro={canDeleteCadastro}
          FormComponent={FormComponent}
          isLoadingEdit={false}
          canEditCadastro={canEditCadastro}
          onEdit={onEdit}
          onDelete={onDelete}
          queryClient={queryClient}
          invalidateAll={invalidateAll}
          extraColors={extraColors}
        />
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 shrink-0 flex-wrap gap-1">
        <span className="tabular-nums">
          {items.length}
          {Number.isFinite(totalCount) ? ` de ${totalCount.toLocaleString("pt-BR")}` : ""} registros
          {!Number.isFinite(totalCount)
            ? countsLoading
              ? " · contando…"
              : " · total indisponível"
            : ""}
          {totalPages > 1 ? ` · pág. ${page} / ${totalPages}` : ""}
        </span>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setPage?.(1)}
            disabled={page === 1 || isFetching}
            className="h-7 px-2 border border-slate-200 rounded-sm bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            title="Primeira página"
          >
            «
          </button>
          <button
            type="button"
            onClick={() => setPage?.((p) => Math.max(1, p - 1))}
            disabled={page === 1 || isFetching}
            className="h-7 px-2 border border-slate-200 rounded-sm bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            ‹ Ant.
          </button>
          <span className="flex items-center justify-center h-7 px-2 border border-blue-300 rounded-sm bg-blue-50 font-semibold text-blue-700 tabular-nums">
            {page}
          </span>
          <button
            type="button"
            onClick={() => setPage?.((p) => p + 1)}
            disabled={!hasNext || isFetching}
            className="h-7 px-2 border border-slate-200 rounded-sm bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Próx. ›
          </button>
          {totalPages > 1 && (
            <button
              type="button"
              onClick={() => setPage?.(totalPages)}
              disabled={page === totalPages || isFetching}
              className="h-7 px-2 border border-slate-200 rounded-sm bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
              title="Última página"
            >
              »
            </button>
          )}
        </div>
      </div>

      {FormComponent && onClose && formProps?.isOpen && (
        <VisualizadorModal
          ENTITY={ENTITY}
          TITULO={TITULO}
          FormComponent={FormComponent}
          formProps={formProps}
          formKey={formKey}
          editItem={editItem}
          editError={editError}
          isSaving={isSaving}
          isLoadingEdit={false}
          onClose={onClose}
        />
      )}
    </div>
  );

  if (windowMode) {
    const IconComp = IconeProp;
    return (
      <div className="w-full h-full flex flex-col p-4 bg-white overflow-hidden">
        {IconComp && (
          <div className="flex items-center gap-2 mb-3 shrink-0">
            <IconComp className="w-5 h-5 text-slate-500" />
            <h2 className="text-base font-semibold text-slate-800">{TITULO}</h2>
          </div>
        )}
        <div className="flex-1 min-h-0">{content}</div>
      </div>
    );
  }

  return <div className="flex flex-col flex-1 min-h-0 h-full w-full">{content}</div>;
}
