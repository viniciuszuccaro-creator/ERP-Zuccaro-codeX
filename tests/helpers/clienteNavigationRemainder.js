import assert from 'node:assert/strict';

/** Approved integration/optional-contract hunks; every other V24 statement stays under the original invariant. */
export const clienteDocumentDisplayHunks = [
  ["  // Codigo e identidade de negocio, nunca um rotulo substituido pelo nome.\n  if (/^codigo(?:_|$)/i.test(String(col.field || ''))) return v;\n", ''],
  ["  // Only the unified column may use either document; CPF and CNPJ are not interchangeable.\n  if (/^(cpf_cnpj|documento)$/i.test(String(field || ''))) {",
    "  // HTTP MASTER Cliente: documento unificado ↔ colunas cpf/cnpj da grade.\n  if (/^(cpf|cnpj|cpf_cnpj|documento)$/i.test(String(field || ''))) {"],
  ['      status: "Status",\n      cidade: "Município",\n      uf: "UF",', '      status: "Status",'],
];
export function clienteNavigationRemainder(source) {
  const changes = [
    ...clienteDocumentDisplayHunks,
    // Layout fixo do modal de cliente aprovado na #1292.
    ["              className=\"bg-white rounded-xl w-full max-w-5xl h-[90vh] max-h-[92vh] overflow-hidden shadow-2xl pointer-events-auto flex flex-col\"\n", "              className=\"bg-white rounded-xl w-full max-w-4xl max-h-[92vh] overflow-auto shadow-2xl pointer-events-auto flex flex-col\"\n"],
    ["              <div className=\"p-6 flex-1 min-h-0 overflow-auto flex flex-col\">\n", "              <div className=\"p-6 flex-1 overflow-auto\">\n"],
    ["import useClienteCadastroNavigation from './hooks/useClienteCadastroNavigation';\n", ''],
    ['  initialRecordId = undefined,\n  navigationReceipt = undefined,\n  reopenRequestId = undefined,\n', ''],
    ['  windowMode, entityName = undefined, columns = undefined,\n  pageSize: pageSizeProp = undefined,\n  statusColors: extraColors = undefined,', '  windowMode, entityName, columns,\n  pageSize: pageSizeProp,\n  statusColors: extraColors,'],
    ['  const { canCreate, canEdit, canDelete, hasPermission, isLoading: permissionsLoading } = usePermissions();', '  const { canCreate, canEdit, canDelete, hasPermission } = usePermissions();'],
    ['  const handleEditItem = useCallback(async function(item, navigationIsCurrent = () => true) {\n    if (!navigationIsCurrent()) return false;', '  const handleEditItem = useCallback(async function(item) {'],
    ['      return navigationIsCurrent() && isEditRequestCurrent({', '      return isEditRequestCurrent({'],
    ['      setEditError(classified.message);\n      setFormKey(function(k) { return k + 1; });\n      return true;', '      setEditError(classified.message);\n      setFormKey(function(k) { return k + 1; });'],
    ['      setEditError(failed.message);\n      return false;\n    } finally {', '      setEditError(failed.message);\n    } finally {'],
    [`  const initialNavigation = useClienteCadastroNavigation({
    entityName: ENTITY, id: initialRecordId, requestId: reopenRequestId, receipt: navigationReceipt,
    groupId, empresaId, canView: canViewCadastro, canEdit: canEditCadastro, permissionsLoading,
    openRecord: handleEditItem, closeRecord: handleCloseForm,
  });

`, ''],
    [`      {initialNavigation.error && (
        <div role="alert" className="flex items-center gap-2 text-sm text-red-700" data-action="cliente-cadastro-navigation-error">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{initialNavigation.error}</span>
          <button type="button" onClick={initialNavigation.retry} title="Tentar abrir cadastro novamente" aria-label="Tentar abrir cadastro novamente" className="h-8 w-8 shrink-0 flex items-center justify-center">
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      )}
`, ''],
    // #591: documento/email/telefone variants + labels — peel back to golden e36231b3
    [
      "  if (/^(nome|titulo|label|descricao)/i.test(String(field || ''))) {\n"
      + "    variants = variants.concat(['nome', 'descricao', 'titulo']);\n"
      + "  }\n"
      + "  // HTTP MASTER Cliente: documento unificado ↔ colunas cpf/cnpj da grade.\n"
      + "  if (/^(cpf|cnpj|cpf_cnpj|documento)$/i.test(String(field || ''))) {\n"
      + "    variants = variants.concat(['documento', 'cpf_cnpj', 'cnpj', 'cpf']);\n"
      + "  }\n"
      + "  if (/^(telefone|fone|celular|whatsapp)$/i.test(String(field || ''))) {\n"
      + "    variants = variants.concat(['telefone', 'celular']);\n"
      + "  }\n"
      + "  if (/^(email|e_mail)$/i.test(String(field || ''))) {\n"
      + "    variants = variants.concat(['email']);\n"
      + "  }\n"
      + "  return variants;\n",
      "  if (/^(nome|titulo|label|descricao)/i.test(String(field || ''))) {\n"
      + "    variants = variants.concat(['nome', 'descricao', 'titulo']);\n"
      + "  }\n"
      + "  return variants;\n",
    ],
    [
      '      ativo: "Ativo",\n'
      + '      documento: "CPF/CNPJ",\n'
      + '      cpf: "CPF",\n'
      + '      cnpj: "CNPJ",\n'
      + '      email: "E-mail",\n'
      + '      telefone: "Telefone",\n'
      + '      celular: "Celular",\n'
      + '      razao_social: "Razão social",\n',
      '      ativo: "Ativo",\n'
      + '      razao_social: "Razão social",\n',
    ],
  ];
  let result = source.replace(/\r\n/g, '\n');
  for (const [before, after] of changes) {
    assert.equal(result.split(before).length, 2, 'Approved integration hunk must occur exactly once');
    result = result.replace(before, after);
  }
  return result;
}
