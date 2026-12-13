import assert from 'node:assert/strict';

// Remove only the reviewed cadastral address presentation before checking earlier deltas.
const cadastralAddressHunks = [
  [
    "                )}\n\n                {isHttpBackendMode && (\n                  <section className=\"col-span-2 space-y-2 border-t pt-4\" aria-labelledby=\"cliente-endereco-cadastral\">\n                    <h3 id=\"cliente-endereco-cadastral\" className=\"font-semibold\">Endereço cadastral</h3>\n                    {locaisViewForUi.filter(local => local._finalidades?.includes('CADASTRAL')\n                      || (locaisDraftOwnedRef.current && local.tipo_endereco === 'Cadastral')).map((local, index) => (\n                      <address key={local.id ?? index} className=\"text-sm not-italic\">\n                        {[local.logradouro, local.numero, local.complemento, local.bairro, local.cidade, local.estado, local.cep]\n                          .filter(Boolean).join(', ') || local.apelido || 'Endereço incompleto'}\n                      </address>\n                    ))}\n                    <Button type=\"button\" variant=\"outline\" onClick={() => setActiveTab('enderecos')}>\n                      Abrir endereços do cliente\n                    </Button>\n                  </section>\n                )}\n\n                <div className=\"col-span-2 pt-4 border-t\">\n                  {isHttpBackendMode ? (\n",
    "                )}\n\n                <div className=\"col-span-2 pt-4 border-t\">\n                  {isHttpBackendMode ? (\n"
  ],
  [
    "              {formData.locais_entrega === undefined && Array.isArray(locaisHttpView) && locaisHttpView.length > 0 && (\n                <p className=\"mb-2 text-xs text-slate-600\" data-fonte=\"cliente-locais-http\" role=\"status\">\n                  Edite o local pela finalidade cadastrada. As alterações são gravadas ao salvar o cliente.\n                </p>\n              )}\n              <GerenciarEnderecosClienteForm\n                enderecos={locaisViewForUi}\n                title={isHttpBackendMode ? \"Endereços do cliente\" : undefined}\n                onChange={applyEnderecosDraft}\n                commitMode=\"draft\"\n",
    "              {formData.locais_entrega === undefined && Array.isArray(locaisHttpView) && locaisHttpView.length > 0 && (\n                <p className=\"mb-2 text-xs text-slate-600\" data-fonte=\"cliente-locais-http\" role=\"status\">\n                  Endereços lidos de cliente_locais (canônico). Editar assume o rascunho;\n                  ao Salvar, grava via `/locais` (não no MASTER). Entrega ≠ cadastral.\n                </p>\n              )}\n              <GerenciarEnderecosClienteForm\n                enderecos={locaisViewForUi}\n                onChange={applyEnderecosDraft}\n                commitMode=\"draft\"\n"
  ]
];

// Exact document fix layer; historical pins and all non-document bytes stay unchanged.
export const clienteDocumentoHunks = [
  ['  hydrateClienteHttpRowForUi,\n', ''],
  // UUID + assert pré-MASTER (f6cbd): restaura prepare ao pin documental 98ecfb6e.
  [
    '  buildClienteLocaisSyncOperations,\n'
    + '  assertClienteLocaisOperationalDraft,\n'
    + '  reconcileClienteLocaisDraftAfterPartial,\n'
    + '  filterClienteLocaisBaselineAfterPartialRead,\n'
    + '  preserveClienteLocaisBaselineAfterPartialReadFailure,\n'
    + '  canPublishClienteLocaisPartialReconcile,\n'
    + '  canApplyClienteLocalReviewDraftToForm,\n'
    + '  normalizeClienteLocalCanonicalId,\n',
    '  buildClienteLocaisSyncOperations,\n'
    + '  reconcileClienteLocaisDraftAfterPartial,\n'
    + '  canPublishClienteLocaisPartialReconcile,\n'
    + '  canApplyClienteLocalReviewDraftToForm,\n'
    + '  prepareClienteLocaisHttpDraft,\n'
    + '  isClienteLocalCanonicalId,\n',
  ],
  // assert+baselineIds+normalize (f6cbd) → prepare do pin documental 98ecfb6e (String/isCliente).
  [
    '          const baseline = locaisHttpBaselineRef.current;\n'
    + '          // Pré-MASTER: rascunho de inativo (revisão) / UUID fora do catálogo ativo → 422, sem MASTER.\n'
    + '          const baselineIdsPlan = Array.isArray(baseline)\n'
    + '            ? baseline\n'
    + '              .map((row) => (row && typeof row === \'object\'\n'
    + '                ? String(/** @type {{ id?: unknown }} */ (row).id || \'\').trim()\n'
    + '                : \'\'))\n'
    + '              .filter(Boolean)\n'
    + '            : null;\n'
    + '          const localPlan = assertClienteLocaisOperationalDraft(locaisDraft, baselineIdsPlan);\n'
    + '          const required = new Set(/** @type {string[]} */ (localPlan.map(step => step.kind === \'create\' ? \'criar\' : \'editar\')));\n'
    + '          for (const step of localPlan) {\n'
    + '            const original = locaisDraft.find(\n'
    + '              (row) => normalizeClienteLocalCanonicalId(row?.id) === step.localId,\n'
    + '            );\n'
    + '            const previous = original?._finalidades_detalhadas;\n'
    + '            const next = Array.isArray(step.fins) ? step.fins : [];\n'
    + '            if (step.kind === \'create\' ? next.some(row => row.principal === true)\n'
    + '              : !Array.isArray(previous) || next.some(row => !previous.some(before => before.finalidade === row.finalidade && before.principal === row.principal))\n'
    + '                || previous.some(before => before.principal && !next.some(row => row.finalidade === before.finalidade))) required.add(\'principal\');\n'
    + '          }\n'
    + '          const keptIds = new Set(localPlan.map(step => step.localId).filter(Boolean));\n'
    + '          if (Array.isArray(baseline) && baseline.some(row => {\n'
    + '            const id = row && typeof row === \'object\'\n'
    + '              ? normalizeClienteLocalCanonicalId(/** @type {{id?: unknown}} */ (row).id)\n'
    + '              : \'\';\n'
    + '            return Boolean(id) && !keptIds.has(id);\n'
    + '          })) required.add(\'inativar\');\n'
    + '          for (const action of required) if (!hasPermission(\'Cadastros\', \'cliente_local\', action)) {\n'
    + '            throw Object.assign(new Error(`Permissao de locais ausente: ${action}. MASTER nao enviado; rascunho preservado.`), { code: \'PERMISSION_DENIED\', status: 403 });\n'
    + '          }\n'
    + '          // Overflow (>50 ops): escolhe path legado. MASTER ainda grava antes do sync\n'
    + '          // (não é atomicidade MASTER+locais) — evita sync atômico que falharia após MASTER.\n'
    + '          const atomicPlan = buildClienteLocaisSyncOperations(locaisDraft, baselineIdsPlan);\n'
    + '          if (atomicPlan.overflow) locaisPreferLegacyRef.current = true;\n',
    '          const localPlan = prepareClienteLocaisHttpDraft(locaisDraft);\n'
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
    + '          if (atomicPlan.overflow) locaisPreferLegacyRef.current = true;\n',
  ],
  // [] owned não recarrega catálogo ao Abrir rascunho → pin 98ecfb6e (só length > 0).
  [
    '    // Captura owned antes de marcar — [] owned (ex.: excluiu o único) não pode recarregar o catálogo.\n'
    + '    const draftOwnedBeforeOpen = locaisDraftOwnedRef.current;\n'
    + '    locaisDraftOwnedRef.current = true;\n'
    + '    setFormData((prev) => {\n'
    + '      // Revalida id vivo + superfície (create vazio / ABA) — sem prevId não aplica.\n'
    + '      const prevId = String(prev?.id || \'\').trim();\n'
    + '      if (!prevId || String(reviewClienteId) !== prevId\n'
    + '        || reviewDraftSurfaceAtRender !== formSurfaceKeyRef.current || !isFormScopeCurrent()) return prev;\n'
    + '      // Base = draft com itens ou [] owned; senão catálogo HTTP confirmado (view ou baseline).\n'
    + '      const httpList = Array.isArray(locaisHttpView)\n'
    + '        ? locaisHttpView\n'
    + '        : (Array.isArray(locaisHttpBaselineRef.current) ? locaisHttpBaselineRef.current : null);\n'
    + '      const draftList = Array.isArray(prev.locais_entrega) ? prev.locais_entrega : null;\n'
    + '      const list = (draftList && (draftList.length > 0 || draftOwnedBeforeOpen))\n'
    + '        ? [...draftList]\n'
    + '        : (httpList ? [...httpList] : []);\n',
    '    locaisDraftOwnedRef.current = true;\n'
    + '    setFormData((prev) => {\n'
    + '      // Revalida id vivo + superfície (create vazio / ABA) — sem prevId não aplica.\n'
    + '      const prevId = String(prev?.id || \'\').trim();\n'
    + '      if (!prevId || String(reviewClienteId) !== prevId\n'
    + '        || reviewDraftSurfaceAtRender !== formSurfaceKeyRef.current || !isFormScopeCurrent()) return prev;\n'
    + '      // Base = draft com itens, senão catálogo HTTP confirmado (view ou baseline).\n'
    + '      const httpList = Array.isArray(locaisHttpView)\n'
    + '        ? locaisHttpView\n'
    + '        : (Array.isArray(locaisHttpBaselineRef.current) ? locaisHttpBaselineRef.current : null);\n'
    + '      const draftList = Array.isArray(prev.locais_entrega) ? prev.locais_entrega : null;\n'
    + '      const list = (draftList && draftList.length > 0)\n'
    + '        ? [...draftList]\n'
    + '        : (httpList ? [...httpList] : []);\n',
  ],
  // Bloqueio Abrir rascunho durante save → ausente no pin 98ecfb6e.
  [
    '    // Bloqueia durante Salvar/sync — Abrir rascunho no meio do lote troca o draft do carimbo.\n'
    + '    if (isSaving || saveMutation.isPending) return;\n',
    '',
  ],
  [
    ' allowReviewEdit persistBusy={isSaving || saveMutation.isPending} onOpenDraft={openLocalDraftFromReview}',
    ' allowReviewEdit onOpenDraft={openLocalDraftFromReview}',
  ],
  // Cópia Abrir rascunho (UUID strip / principal false) → cópia simples do pin 98ecfb6e.
  [
    '      // Sem UUID/código; sem principal/envelope do inativo (não demove principal ativo).\n'
    + '      // Um slot de cópia: reabrir substitui a cópia anterior (sem duplicar creates).\n'
    + '      // Persistência do inativo: «Revisar entrega» (activate:false).\n'
    + '      const {\n'
    + '        id: _omitInactiveId,\n'
    + '        codigo: _omitInactiveCodigo,\n'
    + '        principal: _omitPrincipal,\n'
    + '        _finalidades: _omitFins,\n'
    + '        _finalidades_detalhadas: _omitFinsDet,\n'
    + '        ...uiRest\n'
    + '      } = ui && typeof ui === \'object\' ? ui : {};\n'
    + '      // Só remove cópia ainda sem UUID; create já carimbado permanece (não inativar no save).\n'
    + '      const withoutPriorReviewCopies = list.filter((row) => {\n'
    + '        const isUnsavedReviewCopy = (\n'
    + '          (row?._rascunho_revisao === true || row?._fonte === \'cliente_locais_revisao\')\n'
    + '          && !normalizeClienteLocalCanonicalId(row?.id)\n'
    + '        );\n'
    + '        return !isUnsavedReviewCopy;\n'
    + '      });\n'
    + '      return {\n'
    + '        ...prev,\n'
    + '        locais_entrega: [...withoutPriorReviewCopies, {\n'
    + '          ...uiRest,\n'
    + '          principal: false,\n'
    + '          tipo_endereco: \'Entrega\',\n'
    + '          _tipo_endereco_original: \'Entrega\',\n'
    + '          _finalidades: [\'ENTREGA\'],\n'
    + '          _finalidades_detalhadas: [{ finalidade: \'ENTREGA\', principal: false }],\n'
    + '          _rascunho_revisao: true,\n'
    + '          _fonte: \'cliente_locais_revisao\',\n'
    + '        }],\n'
    + '      };\n'
    + '    });\n'
    + '    toast({\n'
    + '      title: \'Rascunho de entrega no formulário\',\n'
    + '      description: \'Cópia sem identidade/principal do inativo — Salvar cria endereço novo (exige criar). Persistência do inativo: «Revisar entrega» (activate:false).\',\n'
    + '    });\n',
    '      const id = String(ui.id || \'\').trim();\n'
    + '      const without = id ? list.filter((row) => String(row?.id || \'\') !== id) : list;\n'
    + '      return {\n'
    + '        ...prev,\n'
    + '        locais_entrega: [...without, { ...ui, _rascunho_revisao: true, _fonte: \'cliente_locais_revisao\' }],\n'
    + '      };\n'
    + '    });\n'
    + '    toast({\n'
    + '      title: \'Rascunho de entrega no formulário\',\n'
    + '      description: \'Local de revisão copiado para o rascunho operacional. Não foi ativado nem gravado — complete e Salve para validar.\',\n'
    + '    });\n',
  ],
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
              catalogReadOk?: boolean,
              ops?: Array<{ op?: string, localId?: string }>,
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
            let catalogReadOk = false;
            const baselineBeforeRead = locaisHttpBaselineRef.current;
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
                  // View pode mostrar peer C; baseline de exclusão só IDs conhecidos.
                  locaisHttpBaselineRef.current = filterClienteLocaisBaselineAfterPartialRead({
                    mapped,
                    previousBaseline: baselineBeforeRead,
                    draft: locaisDraft,
                    summary: partialErr.summary,
                  });
                  catalogReadOk = true;
                }
              }
            } catch (readErr) {
              const readCode = /** @type {Error & { code?: string }} */ (readErr)?.code;
              if (readCode === 'CONTEXT_CHANGED' || !isFormScopeCurrent() || !publishStillAllowed()) {
                scopeRevoked = true;
                lastLocaisSyncSummaryRef.current = null;
              } else {
                // listLocais 503: preservar baseline + UUIDs confirmados no PARTIAL
                // (excluir B carimbado antes do reenvio deve inativar B).
                mapped = null;
                catalogReadOk = false;
                locaisHttpBaselineRef.current = preserveClienteLocaisBaselineAfterPartialReadFailure({
                  previousBaseline: baselineBeforeRead,
                  summary: partialErr.summary,
                });
              }
            }
            if (!scopeRevoked) {
              const annotated = {
                ...(lastLocaisSyncSummaryRef.current && typeof lastLocaisSyncSummaryRef.current === 'object'
                  ? lastLocaisSyncSummaryRef.current
                  : (partialErr.summary || {})),
                catalogReadOk,
                reconcileRequired: true,
              };
              lastLocaisSyncSummaryRef.current = annotated;
              if (partialErr.summary && typeof partialErr.summary === 'object') {
                Object.assign(partialErr.summary, annotated);
              } else {
                partialErr.summary = annotated;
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
              + (summary && /** @type {{ catalogReadOk?: boolean }} */ (summary).catalogReadOk === false
                ? 'Catálogo NÃO relido após falha parcial — exclusões explícitas preservadas na baseline; reconcilie via listLocais antes de tratar como sucesso. '
                : 'Catálogo operacional atualizado; ')
              + 'edições pendentes no formulário foram mantidas — revise e salve de novo (não repita às cegas).'
            : (err?.message || String(error)),
        variant: "destructive"
      });
      if (partial) lastLocaisSyncSummaryRef.current = null;
    }
`,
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
  ],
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

export function clienteDocumentoRemainder(text) {
  text = clienteInativacaoRemainder(text);
  let source = text.replace(/\r\n/g, '\n');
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
      // Após clienteDocumentoRemainder: assert já virou prepare (pin 98ecfb6e).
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
      +       '        if (omitPristineEmpty) {\n'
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
      // Após documento: persistBusy já removido (pin 98ecfb6e).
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
