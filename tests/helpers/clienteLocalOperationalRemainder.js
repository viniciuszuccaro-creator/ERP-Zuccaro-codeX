import assert from 'node:assert/strict';

// Exact imported-client editable fields, read-only and save-error feedback layer.
export const clienteImportedEditableHunks = [
  [`import ClienteDadosImportadosSection, {
  prepareClienteImportedMasterFields,
  formatClienteSaveError,
} from "./ClienteDadosImportadosSection";
`, ''],
  ['import { resolveEnderecoPrincipalForDisplay } from "./clienteEnderecoPrincipalMirror";\n', ''],
  ['import { HTTP_CONTEXT_CHANGED, readErpHttpSession } from "@/api/erpHttpSession";\n',
    'import { readErpHttpSession } from "@/api/erpHttpSession";\n'],
  [
    '  /** Troca CPA↔3Z / grupo: descarta catálogo e rascunho de locais (espelho Cadastral incluso). */\n'
    + '  useEffect(() => {\n'
    + '    const discardLocaisOnContextChange = () => {\n'
    + '      setLocaisHttpView(undefined);\n'
    + '      locaisHttpBaselineRef.current = undefined;\n'
    + '      locaisCatalogClientIdRef.current = undefined;\n'
    + '      locaisDraftOwnedRef.current = false;\n'
    + '      formSurfaceKeyRef.current += 1;\n'
    + '      if (locaisPartialStampGateRef.current.allow) {\n'
    + '        locaisPartialStampGateRef.current.allow = false;\n'
    + '      }\n'
    + '      setFormData((prev) => {\n'
    + "        if (!Object.prototype.hasOwnProperty.call(prev, 'locais_entrega')) return prev;\n"
    + '        const next = { ...prev };\n'
    + '        delete next.locais_entrega;\n'
    + '        return next;\n'
    + '      });\n'
    + '    };\n'
    + '    window.addEventListener(HTTP_CONTEXT_CHANGED, discardLocaisOnContextChange);\n'
    + '    return () => window.removeEventListener(HTTP_CONTEXT_CHANGED, discardLocaisOnContextChange);\n'
    + '  }, []);\n\n',
    '',
  ],
  [
    '  /** HTTP: espelho CADASTRAL/FISCAL de cliente_locais nos campos visuais (sem gravar MASTER). */\n'
    + '  const enderecoPrincipalDisplay = resolveEnderecoPrincipalForDisplay({\n'
    + '    isHttp: isHttpBackendMode,\n'
    + '    formPrincipal: formData.endereco_principal,\n'
    + '    locais: locaisViewForUi,\n'
    + '  });\n\n',
    '',
  ],
  [
    'value={enderecoPrincipalDisplay?.',
    'value={formData.endereco_principal?.',
    'all',
  ],
  [
    '                  {isHttpBackendMode ? (\n'
    + '                    <p className="text-xs text-slate-600 mb-2" data-block="fiscal-cliente-local-canonico" role="note">\n'
    + '                      Endereço canônico = cliente_locais (CADASTRAL/FISCAL). Os campos abaixo espelham o local\n'
    + '                      cadastral/fiscal para leitura — HTTP rejeita gravação em MASTER.endereco_principal.\n'
    + '                      Edite Cadastral/Fiscal na aba Endereços ou em «Revisar fiscal» (activate:false).\n'
    + '                      ENTREGA ≠ CADASTRAL — finalidades permanecem separadas no sync.\n'
    + '                    </p>\n'
    + '                  ) : null}\n',
    '                  {isHttpBackendMode ? (\n'
    + '                    <p className="text-xs text-slate-600 mb-2" data-block="fiscal-cliente-local-canonico" role="note">\n'
    + '                      Fiscal canônico = ClienteLocal (revisão abaixo). Campos MASTER.endereco_principal\n'
    + '                      são legado/visual — HTTP rejeita gravação significativa; não copiam o fiscal operacional.\n'
    + '                      Use «Revisar fiscal» (activate:false) e ativação explícita autorizada.\n'
    + '                    </p>\n'
    + '                  ) : null}\n',
  ],
  [`  const [saveError, setSaveError] = useState(null);
  const isReadOnlyMode = Boolean(
    contextoValido
    && !isLoadingRecord
    && !loadIncomplete
    && (clienteBoundId ? !podeEditar : !podeCriar)
  );
  const formFieldsLocked = Boolean(isReadOnlyMode || isLoadingRecord || loadIncomplete);
  useEffect(() => {
    setSaveError(null);
  }, [clienteBoundId, cliente?.id]);

`, ''],
  ['        prepareClienteImportedMasterFields(payload, data, cliente);\n', ''],
  [`      const formattedSaveError = formatClienteSaveError(error, sameScope);
      setSaveError(partial ? {
        title: "Endereços parcialmente sincronizados — rascunho preservado",
        description: \`\${err?.message || String(error)} \${done}\${idsLabel} Catálogo operacional atualizado; edições pendentes no formulário foram mantidas.\`,
        code: CLIENTE_LOCAIS_SYNC_PARTIAL,
      } : formattedSaveError);
      toast({
        title: !sameScope
          ? "Contexto alterado"
          : (partial ? "Endereços parcialmente sincronizados — rascunho preservado" : formattedSaveError.title),
        description: !sameScope
          ? "A operação anterior falhou. Reabra o cadastro no contexto atual."
          : partial
            ? \`\${err?.message || String(error)} \${done}\${idsLabel} \`
              + 'Catálogo operacional atualizado; edições pendentes no formulário foram mantidas — revise e salve de novo (não repita às cegas).'
            : formattedSaveError.description,
        variant: "destructive"
      });`,
    `      toast({
        title: !sameScope
          ? "Contexto alterado"
          : (partial ? "Endereços parcialmente sincronizados — rascunho preservado" : "Erro ao salvar cliente"),
        description: !sameScope
          ? "A operação anterior falhou. Reabra o cadastro no contexto atual."
          : partial
            ? \`\${err?.message || String(error)} \${done}\${idsLabel} \`
              + 'Catálogo operacional atualizado; edições pendentes no formulário foram mantidas — revise e salve de novo (não repita às cegas).'
            : (err?.message || String(error)),
        variant: "destructive"
      });`],
  [`
  useEffect(() => {
    if (saveMutation.isPending || saveMutation.isSuccess) setSaveError(null);
  }, [saveMutation.isPending, saveMutation.isSuccess]);
`, ''],
  [`      {isReadOnlyMode && (
        <Alert
          className="mx-6 mt-3 border-slate-300 bg-slate-50 shrink-0"
          data-cliente-readonly="true"
          role="status"
        >
          <AlertCircle className="h-4 w-4 text-slate-600" />
          <AlertDescription className="text-xs text-slate-700">
            Modo somente leitura — seu perfil permite consultar este cadastro, mas não editar nem salvar alterações.
          </AlertDescription>
        </Alert>
      )}

      {saveError && (
        <Alert
          variant="destructive"
          className="mx-6 mt-3 shrink-0"
          data-cliente-save-error="true"
          data-error-code={saveError.code || ""}
          role="alert"
        >
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-xs">
            <p className="font-semibold">{saveError.title}</p>
            <p className="mt-0.5">{saveError.description}</p>
          </AlertDescription>
        </Alert>
      )}

`, ''],
  [`                <fieldset
                  disabled={isReadOnlyMode || isLoadingRecord || loadIncomplete}
                  className="col-span-2 grid grid-cols-2 gap-4 min-w-0 border-0 p-0 m-0"
                >
`, ''],
  [`
                <ClienteDadosImportadosSection
                  formData={formData}
                  setFormData={setFormData}
                  originalRecord={cliente}
                  readOnly={isReadOnlyMode || isLoadingRecord || loadIncomplete}
                  isHttpMode={isHttpBackendMode}
                />
                </fieldset>
`, ''],
  [`                <fieldset
                  disabled={formFieldsLocked}
                  className="col-span-2 grid grid-cols-2 gap-4 min-w-0 border-0 p-0 m-0"
                >
`, ''],
  ['                </fieldset>\n              </div>\n            </TabsContent>', '              </div>\n            </TabsContent>'],
  [`  const applyContatosDraft = (novosContatos) => {
    if (formFieldsLocked) return;`, `  const applyContatosDraft = (novosContatos) => {`],
  [`  const applyEnderecosDraft = (novosEnderecos) => {
    if (formFieldsLocked) return;`, `  const applyEnderecosDraft = (novosEnderecos) => {`],
  [`  const openLocalDraftFromReview = (payload) => {
    if (formFieldsLocked) return;`, `  const openLocalDraftFromReview = (payload) => {`],
  [`                  <fieldset
                    disabled={isHttpBackendMode || formFieldsLocked}
                    className="grid grid-cols-4 gap-4 min-w-0 border-0 p-0 m-0"
                    data-endereco-principal-fonte={String(enderecoPrincipalDisplay?._fonte || 'master')}
                    data-endereco-principal-local-id={String(enderecoPrincipalDisplay?._local_id || '')}
                  >`,
    `                  <div className="grid grid-cols-4 gap-4">`],
  [`                        maxLength={2}
                      />
                    </div>
                  </fieldset>
                </div>`,
    `                        maxLength={2}
                      />
                    </div>
                  </div>
                </div>`],
  [`              <fieldset
                disabled={formFieldsLocked}
                className="min-w-0 border-0 p-0 m-0"
              >
                <GerenciarContatosClienteForm
                  contatos={contatosViewForUi}
                  onChange={applyContatosDraft}
                  commitMode="draft"
                  assertScopeCurrent={assertFormScopeCurrent}
                  persistBusy={isSaving || saveMutation.isPending}
                />
              </fieldset>`,
    `              <GerenciarContatosClienteForm
                contatos={contatosViewForUi}
                onChange={applyContatosDraft}
                commitMode="draft"
                assertScopeCurrent={assertFormScopeCurrent}
                persistBusy={isSaving || saveMutation.isPending}
              />`],
  [`              <fieldset
                disabled={formFieldsLocked}
                className="min-w-0 border-0 p-0 m-0"
              >
                <GerenciarEnderecosClienteForm
                  enderecos={locaisViewForUi}
                  title={isHttpBackendMode ? "Endereços do cliente" : undefined}
                  onChange={applyEnderecosDraft}
                  commitMode="draft"
                  assertScopeCurrent={assertFormScopeCurrent}
                  persistBusy={isSaving || saveMutation.isPending}
                  loadStatus={locaisOperacionalLoadStatus}
                  reviewPendingHint={revisaoEntregaTotal}
                />
              </fieldset>
              {isHttpBackendMode && <ClienteLocaisRevisao clienteId={clienteBoundId || cliente?.id} groupId={groupId} empresaId={empresaAtual?.id} finalidade="ENTREGA" allowReviewEdit onOpenDraft={openLocalDraftFromReview} onReviewMeta={({ total, error }) => setRevisaoEntregaTotal(error ? null : total)} />}`,
    `              <GerenciarEnderecosClienteForm
                enderecos={locaisViewForUi}
                title={isHttpBackendMode ? "Endereços do cliente" : undefined}
                onChange={applyEnderecosDraft}
                commitMode="draft"
                assertScopeCurrent={assertFormScopeCurrent}
                persistBusy={isSaving || saveMutation.isPending}
                loadStatus={locaisOperacionalLoadStatus}
                reviewPendingHint={revisaoEntregaTotal}
              />
              {isHttpBackendMode && <ClienteLocaisRevisao clienteId={clienteBoundId || cliente?.id} groupId={groupId} empresaId={empresaAtual?.id} finalidade="ENTREGA" allowReviewEdit onOpenDraft={openLocalDraftFromReview} onReviewMeta={({ total, error }) => setRevisaoEntregaTotal(error ? null : total)} />}`],
  [`              <fieldset
                disabled={formFieldsLocked}
                className="grid grid-cols-2 gap-4 min-w-0 border-0 p-0 m-0"
              >
                <div>
                  <Label htmlFor="limite_credito">`,
    `              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="limite_credito">`],
  [`                  </>
                )}
              </fieldset>
            </TabsContent>

            <TabsContent value="fiscal"`,
    `                  </>
                )}
              </div>
            </TabsContent>

            <TabsContent value="fiscal"`],
  [`              <fieldset
                disabled={formFieldsLocked}
                className="grid grid-cols-2 gap-4 min-w-0 border-0 p-0 m-0"
              >
                <div>
                  <Label htmlFor="regime_tributario">`,
    `              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="regime_tributario">`],
  [`                    rows={3}
                  />
                </div>
              </fieldset>
            </TabsContent>`,
    `                    rows={3}
                  />
                </div>
              </div>
            </TabsContent>`],
  [`                <Button variant="outline" disabled={isHttpBackendMode || formFieldsLocked} title={isHttpBackendMode ? 'Anexos HTTP aguardam BFF' : formFieldsLocked ? 'Modo somente leitura' : undefined}>`,
    `                <Button variant="outline" disabled={isHttpBackendMode} title={isHttpBackendMode ? 'Anexos HTTP aguardam BFF' : undefined}>`],
  ['const ClienteHistoricoPedidosSection = React.lazy(() => import("@/components/comercial/ClienteHistoricoPedidosSection"));\n', ''],
  [`                  <Suspense fallback={<div className="h-24 rounded-xl bg-white/40 backdrop-blur animate-pulse" />}>
                    <ClienteHistoricoPedidosSection
                      clienteId={clienteBoundId || cliente?.id}
                      clienteNome={formData.nome || formData.razao_social || ""}
                      isOpen={activeTab === "historico"}
                    />
                  </Suspense>
`, ''],
];

// Remove only the reviewed cadastral address presentation before checking earlier deltas.
const cadastralAddressHunks = [
  ["                {isHttpBackendMode && (\n                  <section className=\"col-span-2 space-y-2 border-t pt-4\" aria-labelledby=\"cliente-endereco-cadastral\">\n                    <h3 id=\"cliente-endereco-cadastral\" className=\"font-semibold\">Endereço cadastral</h3>\n                    {locaisViewForUi.filter(local => local._finalidades?.includes('CADASTRAL')\n                      || (locaisDraftOwnedRef.current && local.tipo_endereco === 'Cadastral')).map((local, index) => (\n                      <address key={local.id ?? index} className=\"text-sm not-italic\">\n                        {[local.logradouro, local.numero, local.complemento, local.bairro, local.cidade, local.estado, local.cep]\n                          .filter(Boolean).join(', ') || local.apelido || 'Endereço incompleto'}\n                      </address>\n                    ))}\n                    <Button type=\"button\" variant=\"outline\" onClick={() => setActiveTab('enderecos')}>\n                      Abrir endereços do cliente\n                    </Button>\n                  </section>\n                )}\n", ''],
  [
    "              {formData.locais_entrega === undefined && Array.isArray(locaisHttpView) && locaisHttpView.length > 0 && (\n                <p className=\"mb-2 text-xs text-slate-600\" data-fonte=\"cliente-locais-http\" role=\"status\">\n                  Edite o local pela finalidade cadastrada. As alterações são gravadas ao salvar o cliente.\n                </p>\n              )}\n              <GerenciarEnderecosClienteForm\n                enderecos={locaisViewForUi}\n                title={isHttpBackendMode ? \"Endereços do cliente\" : undefined}\n                onChange={applyEnderecosDraft}\n                commitMode=\"draft\"\n",
    "              {formData.locais_entrega === undefined && Array.isArray(locaisHttpView) && locaisHttpView.length > 0 && (\n                <p className=\"mb-2 text-xs text-slate-600\" data-fonte=\"cliente-locais-http\" role=\"status\">\n                  Endereços lidos de cliente_locais (canônico). Editar assume o rascunho;\n                  ao Salvar, grava via `/locais` (não no MASTER). Entrega ≠ cadastral.\n                </p>\n              )}\n              <GerenciarEnderecosClienteForm\n                enderecos={locaisViewForUi}\n                onChange={applyEnderecosDraft}\n                commitMode=\"draft\"\n"
  ]
];

// Exact document fix layer; historical pins and all non-document bytes stay unchanged.
export const clienteDocumentoHunks = [
  ['  hydrateClienteHttpRowForUi,\n', ''],
  ['  const [formData, setFormData] = useState(() => (cliente ? /** @type {typeof cliente} */ (hydrateClienteHttpRowForUi(cliente)) : {',
    '  const [formData, setFormData] = useState(cliente || {'],
  ['    group_id: groupId\n  }));', '    group_id: groupId\n  });'],
  [`        const documentField = data.tipo === 'Pessoa Física' ? 'cpf' : data.tipo === 'Pessoa Jurídica' ? 'cnpj' : null;
        // The visible edited field owns the document; the hydrated alias may be stale.
        if (documentField && typeof data[documentField] === 'string') {
          if (data[documentField].trim()) payload.documento = data[documentField];
          else if (data.documento) throw new Error('CPF/CNPJ vazio: documento anterior preservado. Corrija antes de salvar.');
        }
`, ''],
];

const inativacaoAnchor = '      const payload = buildPayload(data);\n      if (isHttpBackendMode) {\n';
const inativacaoHunk = `        if (clienteBoundId && data.status === 'Inativo' && cliente?.status !== 'Inativo') {
          payload.ativo = false;
        }
`;

export function clienteInativacaoRemainder(text) {
  const newline = text.includes('\r\n') ? '\r\n' : '\n';
  const anchor = inativacaoAnchor.replace(/\n/g, newline);
  const hunk = inativacaoHunk.replace(/\n/g, newline);
  if (!text.includes(hunk)) return text;
  assert.equal(text.split(hunk).length, 2, 'exact cliente inactivation hunk');
  assert.equal(text.split(anchor + hunk).length, 2, 'cliente inactivation hunk must stay at its anchor');
  return text.replace(anchor + hunk, anchor);
}

// Reviewed presentation edits layered over the imported-client and address contracts.
const clientePresentationHunks = [
  [
    "      if (targetId) {\n        if (!podeEditar) throw new Error(\"Seu perfil não permite editar clientes.\");\n        saved = await updateInContext('Cliente', targetId, payload);\n      } else {\n        if (!podeCriar) throw new Error(\"Seu perfil não permite criar clientes.\");\n        saved = await createInContext('Cliente', payload);",
    "      if (targetId) {\n        if (!podeEditar) throw new Error(\"Seu perfil nao permite editar clientes.\");\n        saved = await updateInContext('Cliente', targetId, payload);\n      } else {\n        if (!podeCriar) throw new Error(\"Seu perfil nao permite criar clientes.\");\n        saved = await createInContext('Cliente', payload);",
  ],
  [
    "      if (!contextoValido) throw new Error(\"Selecione um grupo ou empresa antes de excluir clientes.\");\n      if (!podeExcluir) throw new Error(\"Seu perfil não permite excluir clientes.\");\n      return deleteInContext('Cliente', id);",
    "      if (!contextoValido) throw new Error(\"Selecione um grupo ou empresa antes de excluir clientes.\");\n      if (!podeExcluir) throw new Error(\"Seu perfil nao permite excluir clientes.\");\n      return deleteInContext('Cliente', id);",
  ],
  [
    "    if (!podeEditar) {\n      toast({ title: \"Seu perfil não permite alterar status de clientes.\", variant: \"destructive\" });\n      return;",
    "    if (!podeEditar) {\n      toast({ title: \"Seu perfil nao permite alterar status de clientes.\", variant: \"destructive\" });\n      return;",
  ],
  [
    "      <Tabs value={activeTab} onValueChange={setActiveTab} className=\"flex-1 flex flex-col overflow-hidden\">\n        <TabsList className=\"grid w-full grid-cols-7 flex-shrink-0 px-6 bg-slate-50\" aria-label=\"Abas do cadastro de cliente\">\n            <TabsTrigger value=\"dados-gerais\" className=\"text-xs\">",
    "      <Tabs value={activeTab} onValueChange={setActiveTab} className=\"flex-1 flex flex-col overflow-hidden\">\n        <TabsList className=\"grid w-full grid-cols-7 flex-shrink-0 px-6 bg-slate-50\">\n            <TabsTrigger value=\"dados-gerais\" className=\"text-xs\">",
  ],
  [
    "                    <SelectTrigger id=\"tipo\">\n                      <SelectValue placeholder=\"Selecione o tipo…\" />\n                    </SelectTrigger>",
    "                    <SelectTrigger id=\"tipo\">\n                      <SelectValue placeholder=\"Selecione o tipo...\" />\n                    </SelectTrigger>",
  ],
  [
    "                    <SelectTrigger id=\"status\">\n                      <SelectValue placeholder=\"Selecione a situação…\" />\n                    </SelectTrigger>",
    "                    <SelectTrigger id=\"status\">\n                      <SelectValue placeholder=\"Selecione a situação...\" />\n                    </SelectTrigger>",
  ],
  [
    "                    id=\"nome\"\n                    type=\"text\"\n                    autoComplete=\"name\"\n                    spellCheck={false}\n                    value={formData.nome}",
    "                    id=\"nome\"\n                    value={formData.nome}",
  ],
  [
    "                    required={formData.tipo !== \"Pessoa Jurídica\"}\n                    placeholder={formData.tipo === \"Pessoa Jurídica\" ? \"Nome de exibição…\" : \"Nome completo…\"}\n                  />",
    "                    required={formData.tipo !== \"Pessoa Jurídica\"}\n                  />",
  ],
  [
    "                        id=\"razao_social\"\n                        type=\"text\"\n                        autoComplete=\"organization\"\n                        spellCheck={false}\n                        value={formData.razao_social}",
    "                        id=\"razao_social\"\n                        value={formData.razao_social}",
  ],
  [
    "                        required\n                        placeholder=\"Razão social…\"\n                      />",
    "                        required\n                      />",
  ],
  [
    "                        id=\"nome_fantasia\"\n                        type=\"text\"\n                        autoComplete=\"organization\"\n                        spellCheck={false}\n                        value={formData.nome_fantasia}\n                        onChange={(e) => setFormData({ ...formData, nome_fantasia: e.target.value })}\n                        placeholder=\"Nome fantasia…\"\n                      />",
    "                        id=\"nome_fantasia\"\n                        value={formData.nome_fantasia}\n                        onChange={(e) => setFormData({ ...formData, nome_fantasia: e.target.value })}\n                      />",
  ],
  [
    "                        id=\"cnpj\"\n                        type=\"text\"\n                        inputMode=\"numeric\"\n                        autoComplete=\"off\"\n                        spellCheck={false}\n                        value={formData.cnpj}",
    "                        id=\"cnpj\"\n                        value={formData.cnpj}",
  ],
  [
    "                        onBlur={(e) => { void consultarSugestaoVinculo(e.target.value); }}\n                        placeholder=\"00.000.000/0000-00…\"\n                        data-action=\"cliente-cnpj\"",
    "                        onBlur={(e) => { void consultarSugestaoVinculo(e.target.value); }}\n                        placeholder=\"00.000.000/0000-00\"\n                        data-action=\"cliente-cnpj\"",
  ],
  [
    "                        id=\"cpf\"\n                        type=\"text\"\n                        inputMode=\"numeric\"\n                        autoComplete=\"off\"\n                        spellCheck={false}\n                        value={formData.cpf}",
    "                        id=\"cpf\"\n                        value={formData.cpf}",
  ],
  [
    "                        onBlur={(e) => { void consultarSugestaoVinculo(e.target.value); }}\n                        placeholder=\"000.000.000-00…\"\n                        data-action=\"cliente-cpf\"",
    "                        onBlur={(e) => { void consultarSugestaoVinculo(e.target.value); }}\n                        placeholder=\"000.000.000-00\"\n                        data-action=\"cliente-cpf\"",
  ],
  [
    "                        id=\"cep\"\n                        type=\"text\"\n                        inputMode=\"numeric\"\n                        autoComplete=\"postal-code\"\n                        spellCheck={false}\n                        value={enderecoPrincipalDisplay?.cep || \"\"}",
    "                        id=\"cep\"\n                        value={enderecoPrincipalDisplay?.cep || \"\"}",
  ],
  [
    "                        })}\n                        placeholder=\"00000-000…\"\n                      />",
    "                        })}\n                        placeholder=\"00000-000\"\n                      />",
  ],
  [
    "                        id=\"logradouro\"\n                        type=\"text\"\n                        autoComplete=\"address-line1\"\n                        spellCheck={false}\n                        value={enderecoPrincipalDisplay?.logradouro || \"\"}",
    "                        id=\"logradouro\"\n                        value={enderecoPrincipalDisplay?.logradouro || \"\"}",
  ],
  [
    "                        })}\n                        placeholder=\"Logradouro…\"\n                      />",
    "                        })}\n                      />",
  ],
  [
    "                        id=\"numero\"\n                        type=\"text\"\n                        inputMode=\"text\"\n                        autoComplete=\"address-line2\"\n                        spellCheck={false}\n                        value={enderecoPrincipalDisplay?.numero || \"\"}",
    "                        id=\"numero\"\n                        value={enderecoPrincipalDisplay?.numero || \"\"}",
  ],
  [
    "                        })}\n                        placeholder=\"Nº…\"\n                      />",
    "                        })}\n                      />",
  ],
  [
    "                        id=\"bairro\"\n                        type=\"text\"\n                        autoComplete=\"address-level3\"\n                        spellCheck={false}\n                        value={enderecoPrincipalDisplay?.bairro || \"\"}",
    "                        id=\"bairro\"\n                        value={enderecoPrincipalDisplay?.bairro || \"\"}",
  ],
  [
    "                        })}\n                        placeholder=\"Bairro…\"\n                      />",
    "                        })}\n                      />",
  ],
  [
    "                        id=\"cidade\"\n                        type=\"text\"\n                        autoComplete=\"address-level2\"\n                        spellCheck={false}\n                        value={enderecoPrincipalDisplay?.cidade || \"\"}",
    "                        id=\"cidade\"\n                        value={enderecoPrincipalDisplay?.cidade || \"\"}",
  ],
  [
    "                        })}\n                        placeholder=\"Cidade…\"\n                      />",
    "                        })}\n                      />",
  ],
  [
    "                        id=\"estado\"\n                        type=\"text\"\n                        autoComplete=\"address-level1\"\n                        spellCheck={false}\n                        value={enderecoPrincipalDisplay?.estado || \"\"}",
    "                        id=\"estado\"\n                        value={enderecoPrincipalDisplay?.estado || \"\"}",
  ],
  [
    "                        maxLength={2}\n                        placeholder=\"UF…\"\n                      />",
    "                        maxLength={2}\n                      />",
  ],
  [
    "                    <SelectTrigger id=\"regiao_atendimento_id\">\n                      <SelectValue placeholder=\"Selecione a região…\" />\n                    </SelectTrigger>",
    "                    <SelectTrigger id=\"regiao_atendimento_id\">\n                      <SelectValue placeholder=\"Selecione a região\" />\n                    </SelectTrigger>",
  ],
  [
    "                    <SelectTrigger id=\"vendedor_responsavel_id\" className={!cliente?.id && formData.vendedor_responsavel_id ? 'border-green-300 bg-green-50' : ''}>\n                      <SelectValue placeholder=\"Selecione…\" />\n                    </SelectTrigger>",
    "                    <SelectTrigger id=\"vendedor_responsavel_id\" className={!cliente?.id && formData.vendedor_responsavel_id ? 'border-green-300 bg-green-50' : ''}>\n                      <SelectValue placeholder=\"Selecione...\" />\n                    </SelectTrigger>",
  ],
  [
    "                    <SelectTrigger id=\"indicador_id\" className=\"w-full\">\n                      <SelectValue placeholder=\"Quem indicou este cliente?…\" />\n                    </SelectTrigger>",
    "                    <SelectTrigger id=\"indicador_id\" className=\"w-full\">\n                      <SelectValue placeholder=\"Quem indicou este cliente?\" />\n                    </SelectTrigger>",
  ],
  [
    "                    id=\"limite_credito\"\n                    type=\"number\" inputMode=\"decimal\"\n                    step=\"0.01\"",
    "                    id=\"limite_credito\"\n                    type=\"number\"\n                    step=\"0.01\"",
  ],
  [
    "                    id=\"limite_utilizado\"\n                    type=\"number\" inputMode=\"decimal\"\n                    step=\"0.01\"",
    "                    id=\"limite_utilizado\"\n                    type=\"number\"\n                    step=\"0.01\"",
  ],
  [
    "                    <SelectTrigger id=\"tabela_preco_id\">\n                      <SelectValue placeholder=\"Selecione…\" />\n                    </SelectTrigger>",
    "                    <SelectTrigger id=\"tabela_preco_id\">\n                      <SelectValue placeholder=\"Selecione...\" />\n                    </SelectTrigger>",
  ],
  [
    "                    <SelectTrigger id=\"forma_pagamento_padrao_id\">\n                      <SelectValue placeholder=\"Selecione…\" />\n                    </SelectTrigger>",
    "                    <SelectTrigger id=\"forma_pagamento_padrao_id\">\n                      <SelectValue placeholder=\"Selecione...\" />\n                    </SelectTrigger>",
  ],
  [
    "                    id=\"percentual_desconto\"\n                    type=\"number\" inputMode=\"decimal\"\n                    step=\"0.01\"",
    "                    id=\"percentual_desconto\"\n                    type=\"number\"\n                    step=\"0.01\"",
  ],
  [
    "      <DialogContent className=\"max-w-[95vw] max-h-[95vh] w-full h-full flex flex-col p-0 overflow-hidden\">\n        <DialogTitle className=\"sr-only\">Cadastro completo de cliente</DialogTitle>\n        {content}",
    "      <DialogContent className=\"max-w-[95vw] max-h-[95vh] w-full h-full flex flex-col p-0 overflow-hidden\">\n        {content}",
  ],
];

// A #1292 alterou apenas as classes do modal e dos contêineres de rolagem.
const clienteModalLayoutHunks = [
  ["      <Tabs value={activeTab} onValueChange={setActiveTab} className=\"flex-1 min-h-0 flex flex-col overflow-hidden\">\n", "      <Tabs value={activeTab} onValueChange={setActiveTab} className=\"flex-1 flex flex-col overflow-hidden\">\n"],
  ["        <ScrollArea className=\"flex-1 min-h-0\">\n", "        <ScrollArea className=\"flex-1\">\n"],
  ["    return <div className=\"w-full h-full min-h-0 flex flex-col bg-white overflow-hidden\">{content}</div>;\n", "    return <div className=\"w-full h-full flex flex-col bg-white\">{content}</div>;\n"],
  ["      <DialogContent className=\"w-full max-w-5xl h-[90vh] max-h-[92vh] flex flex-col p-0 overflow-hidden\">\n", "      <DialogContent className=\"max-w-[95vw] max-h-[95vh] w-full h-full flex flex-col p-0 overflow-hidden\">\n"],
];

export function clienteDocumentoRemainder(text) {
  text = clienteInativacaoRemainder(text);
  let source = text.replace(/\r\n/g, '\n');
  if (clienteModalLayoutHunks.some(([after]) => source.includes(after))) {
    for (const [after, before] of clienteModalLayoutHunks) {
      assert.equal(source.split(after).length, 2, 'exact client modal layout change');
      source = source.replace(after, () => before);
    }
  }
  if (source.includes('aria-label="Abas do cadastro de cliente"')) {
    for (const [after, before] of clientePresentationHunks) {
      assert.equal(source.split(after).length, 2, `exact client presentation: ${after.slice(0, 130)}`);
      source = source.replace(after, () => before);
    }
  }
  if (clienteImportedEditableHunks.some(([after]) => source.includes(after))) {
    for (const [after, before, mode] of clienteImportedEditableHunks) {
      if (mode === 'all') {
        assert.ok(source.includes(after), 'exact imported-client replace-all hunk');
        source = source.split(after).join(before);
        continue;
      }
      if (after === `                <fieldset
                  disabled={isReadOnlyMode || isLoadingRecord || loadIncomplete}
                  className="col-span-2 grid grid-cols-2 gap-4 min-w-0 border-0 p-0 m-0"
                >
`) {
        assert.ok(source.includes(after), 'exact imported-client fieldset hunk');
        source = source.replace(after, () => before);
      } else {
        assert.equal(source.split(after).length, 2, 'exact imported-client editable hunk');
        source = source.replace(after, () => before);
      }
    }
  }
  if (source.includes('cliente-endereco-cadastral')) {
    for (const [after, before] of cadastralAddressHunks) {
      assert.equal(source.split(after).length, 2, 'exact cadastral address presentation');
      source = source.replace(after, () => before);
    }
  }
  if (!clienteDocumentoHunks.some(([after]) => source.includes(after))) return text;
  for (const [after, before] of clienteDocumentoHunks) {
    assert.equal(source.split(after).length, 2, 'exact document hydration/save hunk');
    source = source.replace(after, () => before);
  }
  return text.includes('\r\n') ? source.replace(/\n/g, '\r\n') : source;
}

// Only the reviewed transport wiring is peeled; all ancestral pins remain intact.
export function clienteLocalOperationalRemainder(file, text) {
  if (file === 'src/api/httpApiClient.js' && /baixarTitulo\(|titulos\/baixa/.test(text)) {
    const approved = "    /** @param {string} id @param {{signal?: AbortSignal}} options */\n    titulos(id, { signal } = {}) { return request(`/api/v1/pedidos/${encodeURIComponent(id)}/titulos`, { signal }); },\n    /** @param {string} id @param {unknown} body @param {{signal?: AbortSignal}} options */\n    faturar(id, body, { signal } = {}) { return request(`/api/v1/pedidos/${encodeURIComponent(id)}/faturar`, { method: 'POST', body, signal }); },\n    /** @param {string} id @param {unknown} body @param {{signal?: AbortSignal}} options */\n    baixarTitulo(id, body, { signal } = {}) { return request(`/api/v1/pedidos/${encodeURIComponent(id)}/titulos/baixa`, { method: 'POST', body, signal }); },\n    /** @param {string} id @param {{signal?: AbortSignal}} options */\n    vinculosContabeis(id, { signal } = {}) { return request(`/api/v1/pedidos/${encodeURIComponent(id)}/vinculos-contabeis`, { signal }); },\n";
    const exact = text.includes('\r\n') ? approved.replace(/\n/g, '\r\n') : approved;
    const anchor = '  const pedidos = {' + (text.includes('\r\n') ? '\r\n' : '\n');
    assert.equal(text.split(anchor + exact).length, 2, 'exact HTTP billing client delta');
    text = text.replace(anchor + exact, anchor);
  }
  if (file === 'src/components/cadastros/CadastroClienteCompleto.jsx') text = clienteDocumentoRemainder(text);
  let source = text.replace(/\r\n/g, '\n');
  const changes = file === 'src/api/httpApiClient.js' ? [
    ["import { createClienteLocalBatchHttpApi } from './clienteLocalBatchHttp.js';\n", ''],
    ['    ...createClienteLocalBatchHttpApi({ request, getScope, createHttpError }),\n', ''],
  ] : file === 'server/src/api/router.ts' ? [
    ['service.snapshot(ctxFromReq(req), req.params.clienteId, req.query.include_review === \'true\')',
      'service.snapshot(ctxFromReq(req), req.params.clienteId)'],
  ] : file === 'src/components/cadastros/CadastroClienteCompleto.jsx' ? [
    // Atomic syncLocais (Cursor) — peel before ENTREGA onOpenDraft.
    [
      '  syncClienteLocaisViaHttp,\n  syncClienteLocaisAtomicViaHttp,\n  buildClienteLocaisSyncOperations,\n  reconcileClienteLocaisDraftAfterPartial,\n  canPublishClienteLocaisPartialReconcile,\n  canApplyClienteLocalReviewDraftToForm,\n  prepareClienteLocaisHttpDraft,\n',
      '  syncClienteLocaisViaHttp,\n  prepareClienteLocaisHttpDraft,\n',
    ],
    [
      `        try {
          // Preferir POST /locais/sync (batchAtomic:true). Overflow/legado pré-MASTER ou fallback.
          /** @param {Record<string, unknown>|null|undefined} summary @param {string|null} reason */
          const annotateLocaisSummary = (summary, reason) => {
            if (!summary || typeof summary !== 'object') return summary;
            return {
              ...summary,
              syncPath: summary.batchAtomic === true ? 'atomic' : 'legacy',
              fallbackReason: reason || null,
            };
          };
          let locaisSummary;
          if (locaisPreferLegacyRef.current) {
            locaisSummary = annotateLocaisSummary(await syncClienteLocaisViaHttp({
              clienteId: frozenScope.clienteId,
              draft: locaisDraft,
              baselineIds,
              assertScope: assertLocaisScope,
              api: api.clientes,
            }), 'ATOMIC_OVERFLOW_PREFLIGHT');
          } else {
            try {
              locaisSummary = annotateLocaisSummary(await syncClienteLocaisAtomicViaHttp({
                clienteId: frozenScope.clienteId,
                draft: locaisDraft,
                baselineIds,
                assertScope: assertLocaisScope,
                api: api.clientes,
              }), null);
            } catch (atomicErr) {
              const atomicCode = /** @type {Error & { code?: string, message?: string }} */ (atomicErr)?.code
                || String(/** @type {Error} */ (atomicErr)?.message || '');
              const canFallback = atomicCode === 'CLIENTE_LOCAIS_SNAPSHOT_INVALID'
                || atomicCode === 'CLIENTE_LOCAIS_ATOMIC_UNAVAILABLE'
                || atomicCode === 'CLIENTE_LOCAIS_INPUT_INVALID'
                || atomicCode === 'CLIENTE_LOCAIS_ATOMIC_OVERFLOW'
                || /SNAPSHOT_INVALID|ATOMIC_UNAVAILABLE|ATOMIC_OVERFLOW|CLIENTE_LOCAIS_INPUT_INVALID/.test(atomicCode);
              // Conflito de versão / sync inválido: fail-closed (não escrever path parcial).
              if (!canFallback) throw atomicErr;
              locaisSummary = annotateLocaisSummary(await syncClienteLocaisViaHttp({
                clienteId: frozenScope.clienteId,
                draft: locaisDraft,
                baselineIds,
                assertScope: assertLocaisScope,
                api: api.clientes,
              }), atomicCode || 'ATOMIC_FALLBACK');
            }
          }
          // Summary no ref: mutation continua retornando o MASTER (contrato AST/consumidores).
          lastLocaisSyncSummaryRef.current = locaisSummary;
`,
      `        try {
          const locaisSummary = await syncClienteLocaisViaHttp({
            clienteId: frozenScope.clienteId,
            draft: locaisDraft,
            baselineIds,
            assertScope: assertLocaisScope,
            api: api.clientes,
          });
          // Summary no ref: mutation continua retornando o MASTER (contrato AST/consumidores).
          lastLocaisSyncSummaryRef.current = locaisSummary;
`,
    ],
    [
      `      if (
        locaisSummary
        && locaisSummary.skipped !== true
        && locaisSummary.batchAtomic === true
      ) {
        toast({
          title: \`Cliente \${verb}\`,
          description: 'Endereços gravados atomicamente via /locais/sync (batchAtomic:true). Cliente MASTER + locais = lote atômico só dos endereços.',
        });
      } else if (
        locaisSummary
        && locaisSummary.skipped !== true
        && locaisSummary.batchAtomic === false
      ) {
        const ops = Number(locaisSummary.created || 0)
          + Number(locaisSummary.updated || 0)
          + Number(locaisSummary.deleted || 0);
        const reason = String(/** @type {{ fallbackReason?: unknown }} */ (locaisSummary).fallbackReason || '');
        const overflow = /OVERFLOW/i.test(reason);
        const recover = locaisSummary.reconcileRequired === true
          ? ' Reabra o cliente e confira o catálogo antes de repetir o save.'
          : ' Rascunho reconciliável — reabra se a lista operacional divergir.';
        // Fallback legado / overflow: NÃO declarar salvamento integral nem esconder em toast genérico.
        toast({
          title: overflow
            ? \`Cliente \${verb} — locais via legado (overflow >50 ops)\`
            : \`Cliente \${verb} — locais via fallback não atômico\`,
          description: (ops > 0
            ? \`MASTER gravado; \${ops} operação(ões) de endereço em path legado (BATCH_ATOMIC=false)\`
              + (reason ? \` (\${reason})\` : '')
              + '. não é salvamento integral nem atomicidade MASTER+locais.'
            : \`MASTER gravado; sync de endereços sem operações no path legado (BATCH_ATOMIC=false)\`
              + (reason ? \` (\${reason})\` : '')
              + '. não é salvamento integral.')
            + recover,
          variant: 'default',
        });
      } else {
        toast({ title: \`Cliente \${verb}\`, description: 'Cadastro MASTER confirmado. Sync de endereços omitido ou sem operações.' });
      }
`,
      `      if (
        locaisSummary
        && locaisSummary.skipped !== true
        && locaisSummary.batchAtomic === false
      ) {
        const ops = Number(locaisSummary.created || 0)
          + Number(locaisSummary.updated || 0)
          + Number(locaisSummary.deleted || 0);
        // BATCH_ATOMIC=false = limitação BFF — não declarar salvamento integral/atômico.
        toast({
          title: \`Cliente \${verb}\`,
          description: ops > 0
            ? \`Endereços sincronizados em \${ops} operação(ões). Lote não atômico no BFF (BATCH_ATOMIC=false) — não é salvamento integral.\`
            : 'Cliente gravado. Sync de endereços sem operações (lote não atômico no BFF).',
        });
      } else {
        toast({ title: \`✅ Cliente \${verb} com sucesso!\` });
      }
`,
    ],
    // ENTREGA onOpenDraft (Cursor) — peels before FISCAL allowReviewEdit (Codex).
    [
      '  /** Contagem de entrega em revisão — null se falhou/desconhecido (≠ zero). */\n  const [revisaoEntregaTotal, setRevisaoEntregaTotal] = useState(/** @type {number|null} */ (null));\n  const reviewClienteId = clienteBoundId || cliente?.id || null;\n  useEffect(() => { setRevisaoEntregaTotal(null); }, [reviewClienteId]);\n',
      '',
    ],
    [
      `  /**
   * ENTREGA: revisão → rascunho operacional (não ativa/grava).
   * FISCAL: não copia para MASTER.endereco_principal — revisão in-place via allowReviewEdit.
   */
  const reviewDraftSurfaceAtRender = formSurfaceKeyRef.current;
  const openLocalDraftFromReview = (payload) => {
    const {
      finalidade,
      ui,
      local,
      clienteId: reviewClienteId,
      groupId: reviewGroupId,
      empresaId: reviewEmpresaId,
      session: reviewSession,
    } = payload && typeof payload === 'object' ? payload : {};
    if (!ui || typeof ui !== 'object') return;
    if (finalidade === 'FISCAL') {
      toast({
        title: 'Fiscal não abre rascunho MASTER',
        description: 'Use «Revisar fiscal» no painel de revisão (activate:false). Nada foi copiado para endereco_principal.',
        variant: 'destructive',
      });
      return;
    }
    if (finalidade !== 'ENTREGA') return;
    // Sem fallback ao render antigo quando a superfície virou create vazio / outro cliente.
    if (reviewDraftSurfaceAtRender !== formSurfaceKeyRef.current || !isFormScopeCurrent()) return;
    const liveCliente = formClienteIdLiveRef.current || null;
    const liveSession = readErpHttpSession();
    if (!canApplyClienteLocalReviewDraftToForm({
      reviewClienteId,
      liveFormClienteId: liveCliente,
      reviewGroupId,
      liveGroupId: groupId,
      reviewEmpresaId,
      liveEmpresaId: empresaAtual?.id ?? null,
      reviewSession,
      liveSession,
      localClienteId: local?.cliente_id ?? ui?.cliente_id ?? null,
    })) {
      toast({
        title: 'Revisão de outro contexto',
        description: 'Rascunho não aplicado — cliente/grupo/empresa/sessão da revisão não coincidem com o formulário atual. Rascunho e permissões preservados.',
        variant: 'destructive',
      });
      return;
    }
    // Fail-closed: sem catálogo HTTP confirmado, owned+review-only soft-deleta o restante no save.
    if (isHttpBackendMode) {
      if (locaisHttpBaselineRef.current === null) {
        toast({
          title: 'Catálogo operacional indisponível',
          description: 'Falha na leitura de locais — rascunho não aberto. Reabra o cliente e tente de novo.',
          variant: 'destructive',
        });
        return;
      }
      if (!Array.isArray(locaisHttpView) && !Array.isArray(locaisHttpBaselineRef.current)) {
        toast({
          title: 'Aguarde o catálogo operacional',
          description: 'Locais HTTP ainda carregando — rascunho não aberto para não apagar outros endereços no save.',
          variant: 'destructive',
        });
        return;
      }
    }
    setActiveTab('enderecos');
    locaisDraftOwnedRef.current = true;
    setFormData((prev) => {
      // Revalida id vivo + superfície (create vazio / ABA) — sem prevId não aplica.
      const prevId = String(prev?.id || '').trim();
      if (!prevId || String(reviewClienteId) !== prevId
        || reviewDraftSurfaceAtRender !== formSurfaceKeyRef.current || !isFormScopeCurrent()) return prev;
      // Base = draft com itens, senão catálogo HTTP confirmado (view ou baseline).
      const httpList = Array.isArray(locaisHttpView)
        ? locaisHttpView
        : (Array.isArray(locaisHttpBaselineRef.current) ? locaisHttpBaselineRef.current : null);
      const draftList = Array.isArray(prev.locais_entrega) ? prev.locais_entrega : null;
      const list = (draftList && draftList.length > 0)
        ? [...draftList]
        : (httpList ? [...httpList] : []);
      const id = String(ui.id || '').trim();
      const without = id ? list.filter((row) => String(row?.id || '') !== id) : list;
      return {
        ...prev,
        locais_entrega: [...without, { ...ui, _rascunho_revisao: true, _fonte: 'cliente_locais_revisao' }],
      };
    });
    toast({
      title: 'Rascunho de entrega no formulário',
      description: 'Local de revisão copiado para o rascunho operacional. Não foi ativado nem gravado — complete e Salve para validar.',
    });
  };

`,
      '',
    ],
    // Clear-before-fetch + loadStatus operacional (Bugbot) — peel após onOpenDraft.
    [
      '    // Limpa visão anterior antes do fetch — loading ≠ catálogo vazio confirmado.\n'
      + '    setLocaisHttpView(undefined);\n'
      + '    locaisHttpBaselineRef.current = undefined;\n',
      '',
    ],
    [
      '  /** true só após edição explícita do rascunho (apply/openDraft) — [] inicial ≠ owned. */\n'
      + '  const locaisDraftOwnedRef = useRef(false);\n'
      + '  /** Cliente efetivo do catálogo — ownership só zera quando este id muda (não em reopen rejeitado). */\n'
      + '  const locaisCatalogClientIdRef = useRef(/** @type {string|null|undefined} */ (undefined));\n',
      '',
    ],
    // Owned reset + create [] confirmado + skip refetch no mesmo cliente.
    [
      '    const id = clienteBoundId || cliente?.id || null;\n'
      + '    const clientChanged = locaisCatalogClientIdRef.current !== id;\n'
      + '    if (clientChanged) {\n'
      + '      locaisCatalogClientIdRef.current = id;\n'
      + '      locaisDraftOwnedRef.current = false;\n'
      + '      formSurfaceKeyRef.current += 1;\n'
      + '      // Qualquer troca de identidade (inclui A→novo create) desarma publish do save anterior.\n'
      + '      if (locaisPartialStampGateRef.current.allow) {\n'
      + '        locaisPartialStampGateRef.current.allow = false;\n'
      + '      }\n'
      + '    }\n'
      + '    // Create HTTP: sem id = catálogo vazio confirmado (permite rascunho no 1º save).\n'
      + '    if (!id) {\n'
      + '      if (isHttpBackendMode) {\n'
      + '        setLocaisHttpView([]);\n'
      + '        locaisHttpBaselineRef.current = [];\n'
      + '      } else {\n'
      + '        setLocaisHttpView(undefined);\n'
      + '        locaisHttpBaselineRef.current = undefined;\n'
      + '      }\n'
      + '      return undefined;\n'
      + '    }\n'
      + '    if (!isHttpBackendMode) {\n'
      + '      setLocaisHttpView(undefined);\n'
      + '      locaisHttpBaselineRef.current = undefined;\n'
      + '      return undefined;\n'
      + '    }\n'
      + '    // Mesmo cliente efetivo com baseline já materializado — não limpa owned nem refetch.\n'
      + '    if (!clientChanged && Array.isArray(locaisHttpBaselineRef.current)) {\n'
      + '      return undefined;\n'
      + '    }\n',
      '    const id = clienteBoundId || cliente?.id || null;\n'
      + '    if (!id || !isHttpBackendMode) {\n'
      + '      setLocaisHttpView(undefined);\n'
      + '      locaisHttpBaselineRef.current = undefined;\n'
      + '      return undefined;\n'
      + '    }\n',
    ],
    [
      '  /** Id do formulário vivo (ref) — mutation PARTIAL não usa formData fechado do render do save. */\n'
      + '  const formClienteIdLiveRef = useRef(/** @type {string|null} */ (null));\n'
      + '  formClienteIdLiveRef.current = String(formData?.id || \'\').trim() || null;\n'
      + '  /**\n'
      + '   * Gate do carimbo PARTIAL: surfaceKey capturada antes do MASTER; desarmado ao trocar identidade.\n'
      + '   * Evita publicar baseline/view/owned/ids de A em B (mesmo tenant / create vazio).\n'
      + '   */\n'
      + '  const formSurfaceKeyRef = useRef(0);\n'
      + '  const locaisPartialStampGateRef = useRef(/** @type {{\n'
      + '    clienteId: string|null,\n'
      + '    allow: boolean,\n'
      + '    surfaceKey: number,\n'
      + '  }} */ ({\n'
      + '    clienteId: null,\n'
      + '    allow: false,\n'
      + '    surfaceKey: 0,\n'
      + '  }));\n',
      '',
    ],
    [
      '        // Arma gate com surfaceKey do início do save (pré-MASTER) — troca durante await desarma.\n'
      + '        locaisPartialStampGateRef.current = {\n'
      + '          clienteId,\n'
      + '          allow: true,\n'
      + '          surfaceKey: saveSurfaceKey,\n'
      + '        };\n',
      '',
    ],
    [
      '      // Antes de qualquer await MASTER: superfície do formulário no início do save.\n'
      + '      const saveSurfaceKey = formSurfaceKeyRef.current;\n',
      '',
    ],
    [
      '  const applyEnderecosDraft = (novosEnderecos) => {\n'
      + '    // Mesma guarda do openDraft: owned parcial antes do catálogo soft-deleta o restante no save.\n'
      + '    // Throw: Gerenciar trata onChange rejeitado como falha e mantém o diálogo aberto.\n'
      + '    if (isHttpBackendMode) {\n'
      + '      if (locaisHttpBaselineRef.current === null) {\n'
      + '        const err = new Error(\'Catálogo operacional indisponível — edição não aplicada. Reabra o cliente.\');\n'
      + '        toast({ title: \'Catálogo operacional indisponível\', description: err.message, variant: \'destructive\' });\n'
      + '        throw err;\n'
      + '      }\n'
      + '      if (!Array.isArray(locaisHttpView) && !Array.isArray(locaisHttpBaselineRef.current)) {\n'
      + '        const err = new Error(\'Locais HTTP ainda carregando — edição não aplicada para não apagar outros endereços no save.\');\n'
      + '        toast({ title: \'Aguarde o catálogo operacional\', description: err.message, variant: \'destructive\' });\n'
      + '        throw err;\n'
      + '      }\n'
      + '    }\n'
      + '    locaisDraftOwnedRef.current = true;\n'
      + '    setFormData((prev) => ({ ...prev, locais_entrega: novosEnderecos }));\n'
      + '  };\n',
      '  const applyEnderecosDraft = (novosEnderecos) => {\n'
      + '    setFormData((prev) => ({ ...prev, locais_entrega: novosEnderecos }));\n'
      + '  };\n',
    ],
    [
      '      locaisPreferLegacyRef.current = false;\n'
      + '      if (isHttpBackendMode && locaisDraft !== undefined) {\n'
      + '        locaisDraft = data.locais_entrega;\n'
      + '        // [] inicial do form ≠ remoção explícita — omissão preserva operacionais HTTP.\n'
      + '        const omitPristineEmpty = Array.isArray(locaisDraft)\n'
      + '          && locaisDraft.length === 0\n'
      + '          && !locaisDraftOwnedRef.current;\n'
      + '        if (omitPristineEmpty) {\n'
      + '          locaisDraft = undefined;\n'
      + '        } else {\n'
      + '          const localPlan = prepareClienteLocaisHttpDraft(locaisDraft);\n'
      + '          const required = new Set(/** @type {string[]} */ (localPlan.map(step => step.kind === \'create\' ? \'criar\' : \'editar\')));\n'
      + '          for (const step of localPlan) {\n'
      + '            const original = locaisDraft.find(row => String(row?.id || \'\') === step.localId);\n'
      + '            const previous = original?._finalidades_detalhadas;\n'
      + '            const next = Array.isArray(step.fins) ? step.fins : [];\n'
      + '            if (step.kind === \'create\' ? next.some(row => row.principal === true)\n'
      + '              : !Array.isArray(previous) || next.some(row => !previous.some(before => before.finalidade === row.finalidade && before.principal === row.principal))\n'
      + '                || previous.some(before => before.principal && !next.some(row => row.finalidade === before.finalidade))) required.add(\'principal\');\n'
      + '          }\n'
      + '          const keptIds = new Set(localPlan.map(step => step.localId).filter(Boolean));\n'
      + '          const baseline = locaisHttpBaselineRef.current;\n'
      + '          if (Array.isArray(baseline) && baseline.some(row => {\n'
      + '            const id = row && typeof row === \'object\' ? String(/** @type {{id?: unknown}} */ (row).id || \'\') : \'\';\n'
      + '            return isClienteLocalCanonicalId(id) && !keptIds.has(id);\n'
      + '          })) required.add(\'inativar\');\n'
      + '          for (const action of required) if (!hasPermission(\'Cadastros\', \'cliente_local\', action)) {\n'
      + '            throw Object.assign(new Error(`Permissao de locais ausente: ${action}. MASTER nao enviado; rascunho preservado.`), { code: \'PERMISSION_DENIED\', status: 403 });\n'
      + '          }\n'
      + '          // Overflow (>50 ops): escolhe path legado. MASTER ainda grava antes do sync\n'
      + '          // (não é atomicidade MASTER+locais) — evita sync atômico que falharia após MASTER.\n'
      + '          const baselineIdsPlan = Array.isArray(baseline)\n'
      + '            ? baseline\n'
      + '              .map((row) => (row && typeof row === \'object\'\n'
      + '                ? String(/** @type {{ id?: unknown }} */ (row).id || \'\').trim()\n'
      + '                : \'\'))\n'
      + '              .filter(Boolean)\n'
      + '            : null;\n'
      + '          const atomicPlan = buildClienteLocaisSyncOperations(locaisDraft, baselineIdsPlan);\n'
      + '          if (atomicPlan.overflow) locaisPreferLegacyRef.current = true;\n'
      + '        }\n'
      + '        // Nunca empurrar locais no MASTER — sync canônico ou omissão explícita.\n'
      + '        delete payload.locais_entrega;\n'
      + '      }\n',
      '      if (isHttpBackendMode && locaisDraft !== undefined) {\n'
      + '        locaisDraft = data.locais_entrega;\n'
      + '        const localPlan = prepareClienteLocaisHttpDraft(locaisDraft);\n'
      + '        const required = new Set(/** @type {string[]} */ (localPlan.map(step => step.kind === \'create\' ? \'criar\' : \'editar\')));\n'
      + '        for (const step of localPlan) {\n'
      + '          const original = locaisDraft.find(row => String(row?.id || \'\') === step.localId);\n'
      + '          const previous = original?._finalidades_detalhadas;\n'
      + '          const next = Array.isArray(step.fins) ? step.fins : [];\n'
      + '          if (step.kind === \'create\' ? next.some(row => row.principal === true)\n'
      + '            : !Array.isArray(previous) || next.some(row => !previous.some(before => before.finalidade === row.finalidade && before.principal === row.principal))\n'
      + '              || previous.some(before => before.principal && !next.some(row => row.finalidade === before.finalidade))) required.add(\'principal\');\n'
      + '        }\n'
      + '        const keptIds = new Set(localPlan.map(step => step.localId).filter(Boolean));\n'
      + '        const baseline = locaisHttpBaselineRef.current;\n'
      + '        if (Array.isArray(baseline) && baseline.some(row => {\n'
      + '          const id = row && typeof row === \'object\' ? String(/** @type {{id?: unknown}} */ (row).id || \'\') : \'\';\n'
      + '          return isClienteLocalCanonicalId(id) && !keptIds.has(id);\n'
      + '        })) required.add(\'inativar\');\n'
      + '        for (const action of required) if (!hasPermission(\'Cadastros\', \'cliente_local\', action)) {\n'
      + '          throw Object.assign(new Error(`Permissao de locais ausente: ${action}. MASTER nao enviado; rascunho preservado.`), { code: \'PERMISSION_DENIED\', status: 403 });\n'
      + '        }\n'
      + '        delete payload.locais_entrega;\n'
      + '      }\n',
    ],
    [
      '  /** true se o lote atomico overflow (>50 ops) — legado antes do MASTER, sem órfãos. */\n'
      + '  const locaisPreferLegacyRef = useRef(false);\n',
      '',
    ],
    [
      '    reconcileRequired?: boolean,\n'
      + '    syncPath?: string,\n'
      + '    fallbackReason?: string|null,\n'
      + '    ops?: Array<{ op?: string, localId?: string }>,\n',
      '',
    ],
    [
      '                  {isHttpBackendMode ? (\n'
      + '                    <p className="text-xs text-slate-600 mb-2" data-block="fiscal-cliente-local-canonico" role="note">\n'
      + '                      Fiscal canônico = ClienteLocal (revisão abaixo). Campos MASTER.endereco_principal\n'
      + '                      são legado/visual — HTTP rejeita gravação significativa; não copiam o fiscal operacional.\n'
      + '                      Use «Revisar fiscal» (activate:false) e ativação explícita autorizada.\n'
      + '                    </p>\n'
      + '                  ) : null}\n',
      '',
    ],
    [
      '                        readOnly={isHttpBackendMode}\n'
      + '                        disabled={isHttpBackendMode}\n',
      '',
      'all',
    ],
    [
      '                        disabled={isHttpBackendMode || !formData.endereco_principal?.cep || formData.endereco_principal.cep.replace(/\\D/g, \'\').length < 8}\n',
      '                        disabled={!formData.endereco_principal?.cep || formData.endereco_principal.cep.replace(/\\D/g, \'\').length < 8}\n',
    ],
    [
      `        } catch (syncErr) {
          const partialErr = /** @type {Error & {
            code?: string,
            summary?: {
              skipped?: boolean,
              batchAtomic?: boolean,
              created?: number,
              updated?: number,
              deleted?: number,
              reconcileRequired?: boolean,
              ops?: Array<{ op: string, localId?: string }>,
            },
          }} */ (syncErr);
          const code = partialErr?.code;
          // Preserva summary parcial para toast/retry — não anula progresso conhecido.
          if (code === CLIENTE_LOCAIS_SYNC_PARTIAL && partialErr.summary) {
            lastLocaisSyncSummaryRef.current = {
              ...partialErr.summary,
              syncPath: 'legacy',
              fallbackReason: 'SYNC_PARTIAL',
            };
          } else {
            lastLocaisSyncSummaryRef.current = null;
          }
          if (code === CLIENTE_LOCAIS_SYNC_PARTIAL) {
            // IDs confirmados no summary.ops devem ser carimbados mesmo se listLocais falhar
            // (senão retry recria o create já OK). Baseline só quando a leitura confirma.
            // P1/Bugbot: CONTEXT_CHANGED e A→B (mesmo tenant / create vazio) NÃO publicam
            // baseline/view/owned/carimbo de A no formulário B.
            const stampClienteId = frozenScope.clienteId;
            const publishStillAllowed = () => {
              const gate = locaisPartialStampGateRef.current;
              return canPublishClienteLocaisPartialReconcile({
                stampClienteId,
                liveFormClienteId: formClienteIdLiveRef.current,
                catalogClientId: locaisCatalogClientIdRef.current,
                stampGateClienteId: gate.clienteId,
                stampGateAllow: gate.allow,
                stampGateSurfaceKey: gate.surfaceKey,
                liveSurfaceKey: formSurfaceKeyRef.current,
                scopeCurrent: isFormScopeCurrent(),
              });
            };
            /** @type {Array<Record<string, unknown>>|null} */
            let mapped = null;
            let scopeRevoked = false;
            try {
              assertLocaisScope();
              if (!publishStillAllowed()) {
                scopeRevoked = true;
                lastLocaisSyncSummaryRef.current = null;
              } else {
                const rows = await api.clientes.listLocais(frozenScope.clienteId, {
                  limit: 50, ativo: true,
                });
                // Guard após await — antes de refs/setState (sessão + identidade A).
                assertLocaisScope();
                if (!publishStillAllowed()) {
                  scopeRevoked = true;
                  lastLocaisSyncSummaryRef.current = null;
                } else {
                  mapped = (Array.isArray(rows) ? rows : []).map((row) => mapClienteLocalToUiEndereco(
                    /** @type {Record<string, unknown>} */ (row),
                  ));
                  setLocaisHttpView(mapped);
                  locaisHttpBaselineRef.current = mapped;
                }
              }
            } catch (readErr) {
              const readCode = /** @type {Error & { code?: string }} */ (readErr)?.code;
              if (readCode === 'CONTEXT_CHANGED' || !isFormScopeCurrent() || !publishStillAllowed()) {
                scopeRevoked = true;
                lastLocaisSyncSummaryRef.current = null;
              } else {
                // Baseline desconhecida — sem deletes no próximo save; carimbo só se A intacto.
                locaisHttpBaselineRef.current = null;
                mapped = null;
              }
            }
            if (!scopeRevoked) {
              try { assertLocaisScope(); }
              catch {
                scopeRevoked = true;
                lastLocaisSyncSummaryRef.current = null;
              }
              if (!publishStillAllowed()) {
                scopeRevoked = true;
                lastLocaisSyncSummaryRef.current = null;
              }
            }
            if (!scopeRevoked) {
              locaisDraftOwnedRef.current = true;
              const stampMapped = mapped;
              const stampSummary = partialErr.summary;
              const stampSaveDraft = locaisDraft;
              // Carimba sobre o rascunho VIVO (prev), não o snapshot do save — Abrir rascunho
              // durante sync legado lento não pode ser descartado pelo catch PARTIAL.
              setFormData((prev) => {
                const gate = locaisPartialStampGateRef.current;
                const prevId = String(prev?.id || '').trim() || null;
                if (!canPublishClienteLocaisPartialReconcile({
                  stampClienteId,
                  liveFormClienteId: prevId,
                  catalogClientId: locaisCatalogClientIdRef.current,
                  stampGateClienteId: gate.clienteId,
                  stampGateAllow: gate.allow,
                  stampGateSurfaceKey: gate.surfaceKey,
                  liveSurfaceKey: formSurfaceKeyRef.current,
                  scopeCurrent: isFormScopeCurrent(),
                })) {
                  return prev;
                }
                try { assertLocaisScope(); }
                catch { return prev; }
                // Sem array vivo: só reutiliza snapshot do save A se o gate ainda é A (já checado).
                const live = Array.isArray(prev.locais_entrega) ? prev.locais_entrega : stampSaveDraft;
                const reconciled = reconcileClienteLocaisDraftAfterPartial(
                  live,
                  stampMapped,
                  stampSummary,
                );
                if (reconciled === live) return prev;
                return { ...prev, locais_entrega: reconciled };
              });
            }
          }
          throw syncErr;
        }
`,
      `        } catch (syncErr) {
          lastLocaisSyncSummaryRef.current = null;
          const code = /** @type {Error & { code?: string }} */ (syncErr)?.code;
          if (code === CLIENTE_LOCAIS_SYNC_PARTIAL) {
            // Estado real: reconcilia baseline/rascunho com listLocais (reexecução segura).
            try {
              assertLocaisScope();
              const rows = await api.clientes.listLocais(frozenScope.clienteId, {
                limit: 50, ativo: true,
              });
              const mapped = (Array.isArray(rows) ? rows : []).map((row) => mapClienteLocalToUiEndereco(
                /** @type {Record<string, unknown>} */ (row),
              ));
              setLocaisHttpView(mapped);
              locaisHttpBaselineRef.current = mapped;
              setFormData((prev) => ({ ...prev, locais_entrega: mapped }));
            } catch {
              locaisHttpBaselineRef.current = null;
            }
          }
          throw syncErr;
        }
`,
    ],
    [
      `    onError: (error) => {
      const sameScope = isFormScopeCurrent();
      const err = /** @type {Error & {
        code?: string,
        summary?: {
          reconcileRequired?: boolean,
          created?: number,
          updated?: number,
          deleted?: number,
          ops?: Array<{ op?: string, localId?: string }>,
        },
      }} */ (error);
      const partial = err?.code === CLIENTE_LOCAIS_SYNC_PARTIAL;
      // MASTER pode ter gravado; sync parcial ≠ sucesso. Baseline atualizada; rascunho preservado.
      if (partial) {
        queryClient.invalidateQueries({ queryKey: ['clientes'] });
      }
      const summary = err?.summary || lastLocaisSyncSummaryRef.current;
      const done = summary
        ? \`Progresso: criados=\${Number(summary.created || 0)}, atualizados=\${Number(summary.updated || 0)}, removidos=\${Number(summary.deleted || 0)}.\`
        : '';
      const ids = Array.isArray(summary?.ops)
        ? summary.ops.map((op) => op?.localId).filter(Boolean).slice(0, 8)
        : [];
      const idsLabel = ids.length ? \` IDs gravados (amostra): \${ids.join(', ')}.\` : '';
      toast({
        title: !sameScope
          ? "Contexto alterado"
          : (partial ? "Endereços parcialmente sincronizados — rascunho preservado" : "Erro ao salvar cliente"),
        description: !sameScope
          ? "A operação anterior falhou. Reabra o cadastro no contexto atual."
          : partial
            ? \`\${err?.message || String(error)} \${done}\${idsLabel} \`
              + 'Catálogo operacional atualizado; edições pendentes no formulário foram mantidas — revise e salve de novo (não repita às cegas).'
            : (err?.message || String(error)),
        variant: "destructive"
      });
      if (partial) lastLocaisSyncSummaryRef.current = null;
    }
`,
      `    onError: (error) => {
      const sameScope = isFormScopeCurrent();
      const err = /** @type {Error & { code?: string, summary?: { reconcileRequired?: boolean } }} */ (error);
      const partial = err?.code === CLIENTE_LOCAIS_SYNC_PARTIAL;
      // MASTER pode ter gravado; sync parcial ≠ sucesso — invalida; UI já reconciliou se possível.
      if (partial) {
        queryClient.invalidateQueries({ queryKey: ['clientes'] });
      }
      toast({
        title: !sameScope
          ? "Contexto alterado"
          : (partial ? "❌ Endereços parcialmente sincronizados" : "❌ Erro ao salvar cliente"),
        description: sameScope
          ? (err?.message || String(error))
          : "A operação anterior falhou. Reabra o cadastro no contexto atual.",
        variant: "destructive"
      });
    }
`,
    ],
    [
      '  /**\n'
      + '   * [] inicial do form ≠ catálogo HTTP confirmado.\n'
      + '   * Draft só manda com itens ou ownership explícita (apply/openDraft) — baseline sozinho não assume [].\n'
      + '   */\n'
      + '  const locaisDraftAssumed = Array.isArray(formData.locais_entrega)\n'
      + '    && (formData.locais_entrega.length > 0 || locaisDraftOwnedRef.current);\n'
      + '  const locaisViewForUi = locaisDraftAssumed\n'
      + '    ? formData.locais_entrega\n'
      + '    : (Array.isArray(locaisHttpView) ? locaisHttpView : (Array.isArray(formData.locais_entrega) ? formData.locais_entrega : []));\n'
      + '\n'
      + '  /** Operacional: create sem id = loaded ([]); rascunho não confirma catálogo HTTP. */\n'
      + '  const locaisOperacionalLoadStatus = (() => {\n'
      + '    if (!isHttpBackendMode) {\n'
      + "      return Array.isArray(formData.locais_entrega) ? 'loaded' : 'unknown';\n"
      + '    }\n'
      + '    // Create: baseline [] confirmado — permite adicionar antes do 1º save.\n'
      + '    if (!(clienteBoundId || cliente?.id)) {\n'
      + '      return Array.isArray(locaisHttpBaselineRef.current) ? \'loaded\' : \'unknown\';\n'
      + '    }\n'
      + "    if (locaisHttpBaselineRef.current === null) return 'failed';\n"
      + '    if (Array.isArray(locaisHttpView) || Array.isArray(locaisHttpBaselineRef.current)) {\n'
      + "      return 'loaded';\n"
      + '    }\n'
      + "    return 'loading';\n"
      + '  })();\n\n',
      '  const locaisViewForUi = Array.isArray(formData.locais_entrega)\n'
      + '    ? formData.locais_entrega\n'
      + '    : (Array.isArray(locaisHttpView) ? locaisHttpView : []);\n\n',
    ],
    [
      '                loadStatus={locaisOperacionalLoadStatus}\n',
      '',
    ],
    [
      '                reviewPendingHint={revisaoEntregaTotal}\n',
      '',
    ],
    [
      'finalidade="ENTREGA" allowReviewEdit onOpenDraft={openLocalDraftFromReview} onReviewMeta={({ total, error }) => setRevisaoEntregaTotal(error ? null : total)} />',
      'finalidade="ENTREGA" />',
    ],
    ['finalidade="FISCAL" allowReviewEdit />', 'finalidade="FISCAL" />'],
  ] : [];
  // Exige o pacote operacional completo; se faltar um hunk (ex.: allowReviewEdit
  // adulterado no teste), devolve o texto sem peel — não inventa ancestral parcial.
  if (!changes.every(([after]) => source.includes(after))) return text;
  for (const [after, before, mode] of changes) {
    if (mode === 'all') {
      assert.ok(source.includes(after), file + ': operational replace-all present');
      source = source.split(after).join(before);
      continue;
    }
    assert.equal(source.split(after).length, 2, file + ': exact operational wiring');
    source = source.replace(after, () => before);
  }
  return text.includes('\r\n') ? source.replace(/\n/g, '\r\n') : source;
}
