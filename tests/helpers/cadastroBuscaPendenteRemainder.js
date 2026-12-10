import assert from "node:assert/strict";

const hunks = [
  {
    "before": "\n  // Debounce busca\n  const debRef = useRef(null);\n  useEffect(function() {\n    clearTimeout(debRef.current);\n    if (search === debouncedSearch) return;\n    debRef.current = setTimeout(function() { setDebouncedSearch(search); setPage(1); }, 350);\n    return function() { clearTimeout(debRef.current); };\n  }, [search, debouncedSearch]);\n\n",
    "after": "\n  // Debounce busca\n  const debRef = useRef(null);\n  const searchPendingRef = useRef(false);\n  const pageChosenDuringSearchRef = useRef(false);\n  const changeSearch = function(value) {\n    searchPendingRef.current = value !== debouncedSearch;\n    pageChosenDuringSearchRef.current = false;\n    setSearch(value);\n  };\n  const markPendingPageChoice = function() {\n    if (searchPendingRef.current) pageChosenDuringSearchRef.current = true;\n  };\n  useEffect(function() {\n    clearTimeout(debRef.current);\n    if (search === debouncedSearch) { searchPendingRef.current = false; return; }\n    debRef.current = setTimeout(function() {\n      setDebouncedSearch(search);\n      if (!pageChosenDuringSearchRef.current) setPage(1);\n      searchPendingRef.current = false;\n      pageChosenDuringSearchRef.current = false;\n    }, 350);\n    return function() { clearTimeout(debRef.current); };\n  }, [search, debouncedSearch]);\n\n"
  },
  {
    "before": "  useEffect(function() {\n    lastGoodData.current = [];\n    everLoadedRef.current = false;\n    setPage(1);\n  }, [ENTITY, empresaId, groupId, debouncedSearch]);\n\n  // Subscribe para invalidar quando houver mudanças na entidade\n  useEffect(function() {\n",
    "after": "  useEffect(function() {\n    lastGoodData.current = [];\n    everLoadedRef.current = false;\n  }, [ENTITY, empresaId, groupId, debouncedSearch]);\n\n  useEffect(function() {\n    setPage(1);\n  }, [ENTITY, empresaId, groupId]);\n\n  // A busca pode tornar a página selecionada inexistente; só ajustar com total oficial.\n  useEffect(function() {\n    if (!scopedPageRead || isFetching || isError || !Number.isSafeInteger(rawItems?.total) || rawItems.total < 0) return;\n    const lastPage = Math.max(1, Math.ceil(rawItems.total / pageSize));\n    if (page > lastPage) setPage(lastPage);\n  }, [scopedPageRead, isFetching, isError, rawItems, page, pageSize]);\n\n  // Subscribe para invalidar quando houver mudanças na entidade\n  useEffect(function() {\n"
  },
  {
    "before": "          <Input\n            placeholder=\"Buscar...\"\n            value={search}\n            onChange={function(e) { setSearch(e.target.value); }}\n            className=\"pl-8 h-9 rounded-sm text-sm bg-white border-slate-200\"\n            data-permission={cadastroPerm(\"visualizar\")}\n            data-action={`Cadastros.${ENTITY}.buscar`}\n          />\n          {search && (\n            <button\n              onClick={function() { setSearch(\"\"); }}\n              className=\"absolute right-2 top-2.5 text-slate-400 hover:text-slate-600\"\n              data-permission={cadastroPerm(\"visualizar\")}\n              data-action={`Cadastros.${ENTITY}.limpar-busca`}\n",
    "after": "          <Input\n            placeholder=\"Buscar...\"\n            value={search}\n            onChange={function(e) { changeSearch(e.target.value); }}\n            className=\"pl-8 h-9 rounded-sm text-sm bg-white border-slate-200\"\n            data-permission={cadastroPerm(\"visualizar\")}\n            data-action={`Cadastros.${ENTITY}.buscar`}\n          />\n          {search && (\n            <button\n              onClick={function() { changeSearch(\"\"); }}\n              className=\"absolute right-2 top-2.5 text-slate-400 hover:text-slate-600\"\n              data-permission={cadastroPerm(\"visualizar\")}\n              data-action={`Cadastros.${ENTITY}.limpar-busca`}\n"
  },
  {
    "before": "        <div className=\"flex gap-1\">\n          <button\n            type=\"button\"\n            onClick={function() { setPage(1); }}\n            disabled={page === 1 || isFetching}\n            className=\"h-7 px-2 border border-slate-200 rounded-sm bg-white hover:bg-slate-50 disabled:opacity-40\"\n            data-action={`Cadastros.${ENTITY}.primeira-pagina`}\n          >«</button>\n          <button\n            type=\"button\"\n            onClick={function() { setPage(function(p) { return Math.max(1, p - 1); }); }}\n            disabled={page === 1 || isFetching}\n            className=\"h-7 px-2 border border-slate-200 rounded-sm bg-white hover:bg-slate-50 disabled:opacity-40\"\n            data-action={`Cadastros.${ENTITY}.pagina-anterior`}\n",
    "after": "        <div className=\"flex gap-1\">\n          <button\n            type=\"button\"\n            onClick={function() { markPendingPageChoice(); setPage(1); }}\n            disabled={page === 1 || isFetching}\n            className=\"h-7 px-2 border border-slate-200 rounded-sm bg-white hover:bg-slate-50 disabled:opacity-40\"\n            data-action={`Cadastros.${ENTITY}.primeira-pagina`}\n          >«</button>\n          <button\n            type=\"button\"\n            onClick={function() { markPendingPageChoice(); setPage(function(p) { return Math.max(1, p - 1); }); }}\n            disabled={page === 1 || isFetching}\n            className=\"h-7 px-2 border border-slate-200 rounded-sm bg-white hover:bg-slate-50 disabled:opacity-40\"\n            data-action={`Cadastros.${ENTITY}.pagina-anterior`}\n"
  },
  {
    "before": "          <span className=\"flex items-center justify-center h-7 px-2 border border-slate-200 rounded-sm bg-white font-semibold text-slate-700\">{page}</span>\n          <button\n            type=\"button\"\n            onClick={function() { setPage(function(p) { return p + 1; }); }}\n            disabled={(scopedPageRead ? !rawItems?.hasMore : items.length < pageSize) || isFetching}\n            className=\"h-7 px-2 border border-slate-200 rounded-sm bg-white hover:bg-slate-50 disabled:opacity-40\"\n            data-action={`Cadastros.${ENTITY}.proxima-pagina`}\n",
    "after": "          <span className=\"flex items-center justify-center h-7 px-2 border border-slate-200 rounded-sm bg-white font-semibold text-slate-700\">{page}</span>\n          <button\n            type=\"button\"\n            onClick={function() { markPendingPageChoice(); setPage(function(p) { return p + 1; }); }}\n            disabled={(scopedPageRead ? !rawItems?.hasMore : items.length < pageSize) || isFetching}\n            className=\"h-7 px-2 border border-slate-200 rounded-sm bg-white hover:bg-slate-50 disabled:opacity-40\"\n            data-action={`Cadastros.${ENTITY}.proxima-pagina`}\n"
  }
];

export function cadastroBuscaPendenteRemainder(source) {
  const deferred = "enabled: !!ENTITY && contextoValido && canViewCadastro && !clienteHttpSemPiloto && (!scopedPageRead || supplierMatches) && search === debouncedSearch,";
  const original = "enabled: !!ENTITY && contextoValido && canViewCadastro && !clienteHttpSemPiloto && (!scopedPageRead || supplierMatches),";
  if (source.includes(deferred)) {
    assert.equal(source.split(deferred).length, 2, "Exact deferred search query hunk");
    source = source.replace(deferred, () => original);
  }
  for (const { before, after } of hunks) {
    assert.equal(source.split(after).length, 2, "Exact cadastro search pagination hunk");
    source = source.replace(after, () => before);
  }
  return source;
}
