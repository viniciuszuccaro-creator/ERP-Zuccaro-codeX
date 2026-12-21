## CURSOR — padrão azul Comercial + auxiliares (2026-10-09T11:40Z)

| Item | Valor |
|---|---|
| responsável | Cursor |
| branch | `cursor/comercial-azul-padrao-visual-392b` |
| mudança | hub Comercial tiles → blue uniforme; V24 fallback Nome→descricao/nome_grupo; colunas auxiliares codigo-first |
| preservado | todos os módulos Comercial; auxiliares existentes; Financeiro CR≠Régua |
| testes | `comercial-azul-padrao-visual` + inventário + clientes-tab |
| #255 | já MERGED/validado `99ee35b0` |
| #254 Codex | não tocado |
| ref | `ref-visual-azul-aprovado-proprietario-20261009.txt` + artifacts `ref-visual-aprovado/*` |
| próxima ação | CI → merge → rebuild tip → browser Comercial azul + Cadastros auxiliares |

## CURSOR — #255 MERGED main `99ee35b0` + ajuste proprietário (2026-10-09T11:05Z)

| Item | Valor |
|---|---|
| responsável | Cursor |
| #255 | **MERGED** `99ee35b0` · implantado erp-dev · rollback `pre-spa-login-20261009-110013` |
| validado | Central360 PASS · Cadastros+azul PASS · Financeiro+CR≠Régua PASS |
| regras | AGENTS.md §14.1 — exemplos/sintéticos ≠ carga operacional/legado; sem reseed por lista vazia |
| visual | ref `ref-visual-azul-financeiro-20261009.txt` · testes regressão cores no inventário Financeiro |
| Codex #254 | **reservado Codex** — `erpHttpSession` / `useContextoGrupoEmpresa` / `useContextoVisual` · Cursor **não** edita |
| Codex Legado | staging privado + backup original; conflitos/lacunas; dados reais **fora** do GitHub |
| próxima ação | Codex concluir #254 (sessão/troca empresa); Cursor não reseed; legado prepara ETL staging |

Evidências: `deploy-255-main-99ee35b0-20261009.txt`, `browser-255-main-99ee35b0-20261009.txt`.

## CURSOR — DetalhesCliente→Central360 entry tip `b2ce9611` (2026-10-09T10:36Z)

| Item | Valor |
|---|---|
| responsável | Cursor |
| branch / PR | `cursor/comercial-detalhes-cliente-360-entry-392b` · [#255](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/255) |
| tip | **`b2ce9611`** |
| CI | **PASS** (erp-runtime-ci) |
| parecer | APROVAR COM RESSALVAS → `parecer-detalhes-cliente-360-entry-20261009.txt` |
| implantado | **`b2ce9611`** erp-dev · asset `index-DbVDch1Q.js` · CLIENTE_360=true |
| rollback | `pre-spa-login-20261009-101703` |
| validado browser | login/CPA · v24 · cliente-novo · **cliente-detalhes-360→Central360 PASS** · Carregar mais UI NO_BUTTON_MAYBE_EOF · API limit/offset PASS |
| #251/#252 | MERGED em main `d6cca4c2` (ancestrais); tip entry ainda **não** em main |
| próxima ação | **merge #255 → main** → rebuild spa-login no tip main → revalidar browser com evidência nova do SHA de merge |

≠ Codex outbox/legado. Evidências: `deploy-360-entry-b2ce9611-20261009.txt`, `browser-360-entry-b2ce9611-20261009.txt`.

## CURSOR — #251+#252 em main `d6cca4c2` (2026-10-09T10:10Z)

| Pacote | integrado | implantado | validado |
|---|---|---|---|
| #251 | `96287638` | superseded por d6cca4c2 | Empresas/Financeiro/API 360 PASS |
| #252 | **`d6cca4c2`** MERGED | **`d6cca4c2`** erp-dev | Novo Cliente Cadastros+Ações PASS |
| #248/#249/#250 | MERGED via #251 | — | ancestrais OK |

Rollback: `pre-spa-login-20261009-100721`. Flag CLIENTE_360=true.
Evidências novas: `deploy-252-main-d6cca4c2-20261009.txt`, `browser-252-main-d6cca4c2-20261009.txt`, `deploy-251-main-96287638-20261009.txt`, `browser-251-main-96287638-20261009.txt`.

### Próxima entrega (reservada Cursor)
`cursor/comercial-detalhes-cliente-360-entry-392b` — wire `DetalhesCliente`+Central360 a partir do Visualizador/Comercial. ≠ Codex outbox.

## CURSOR — #251 MERGED+implantado `96287638` (2026-10-09T10:06Z)

| Fase | Estado |
|---|---|
| implementado | #248+#249+#250 no merge-tree |
| revisado | APROVAR COM RESSALVAS |
| **integrado** | **`96287638` MERGED #251 → main** |
| **implantado** | **`96287638`** erp-dev · flag CLIENTE_360=true · rollback `pre-spa-login-20261009-095826` |
| **validado** | Playwright Empresas/Financeiro/sugestão PASS · API paginação/isolamento PASS · Central360 UI DetalhesCliente FAIL_NAV |
| #248/#249/#250 | **MERGED** (ancestrais em main) |
| #252 | rebase `d766e5df` · parecer APROVAR COM RESSALVAS · CI a correr |

Evidências: `deploy-251-main-96287638-20261009.txt`, `browser-251-main-96287638-20261009.txt`.
Próximo: merge/deploy #252; abrir consumidor DetalhesCliente se UI 360 for P0.

## CURSOR — #252 rebase pós-#251 (2026-10-09T10:03Z)

Branch `cursor/comercial-clientes-tab-v24-392b` · rebase `origin/main` `96287638` (#251 MERGED).
| Fase | Estado |
|---|---|
| implementado | ClientesTab V24 + Ações Rápidas fail-closed + `cliente-novo` |
| revisado | **APROVAR COM RESSALVAS** (rebase obrigatório — feito) |
| overlap #251 | só STATUS/HANDOFF (runtime NONE) |
| CI | a correr pós-push |
| implantado | não |
| validado | testes focados + browser a seguir |

≠ Codex outbox/legado.

## CURSOR — #251 parecer publicado + fechamento (2026-10-09T09:55Z)

| Item | Valor |
|---|---|
| tip branch | `6ed9e7dc` |
| runtime | `dd13fb5f` |
| parecer | **APROVAR COM RESSALVAS** → `docs/vps/evidence/parecer-251-dd13fb5f-20261009.txt` |
| CI | PASS |
| overlap #252 | só STATUS/HANDOFF (runtime disjunto) |
| merge main | em curso |
| PR body GitHub | tentativa update; se BLOCKED, este handoff é canônico |

## CURSOR — #251 CLIENTE_360 ON + validação (2026-10-09T09:43Z)

| Item | Valor |
|---|---|
| código implantado | **`dd13fb5f`** |
| flag | `VITE_ERP_HTTP_CLIENTE_360=true` (após prova Auth supabase_user) |
| spa_asset | `index-B0gNWKWR.js` |
| browser Central360 | **PASS** (visível) |
| carregar mais UI | NO_BUTTON_MAYBE_EOF nesta vista; API limit/offset já PASS |
| sugestão UI Novo | BLOCKED_NAV no path Cadastros headless → lote indep. [#252](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/252) |
| branch tip docs | `3e0d61dd`+ |
| merge main | **não** |
| PRs redundantes #248/#249/#250 | manter abertas até merge #251; inventário no handoff anterior |

Evidências: `deploy-251-c360-flag-on-dd13fb5f-20261009.txt`, `browser-251-c360-flag-on-dd13fb5f-20261009.txt`.

## CURSOR — #251 continuidade (2026-10-09T09:39Z)

| Fase | SHA / estado |
|---|---|
| branch tip | `8ad3cdbd` |
| **implantado** | **`dd13fb5f`** erp-dev (asset `index-CMrmwZdE.js`) |
| CI | PASS tip `8ad3cdbd` + `dd13fb5f` |
| revisado | **APROVAR COM RESSALVAS** (parecer SHA final `dd13fb5f`; docs `8ad3cdbd` sem runtime) |
| integrado | PR #251 aberta; **não** merged em main |
| validado tip implantado | Playwright revalidação 2026-10-09: Empresas/Financeiro PASS; sugestão UI BLOCKED_NAV; 360 UI oculta (flag off) |
| Auth prova CLIENTE_360 | `/api/v1/meta` → `auth.mode=supabase_user` · `browserLogin=true` · `central360ReadModel=true` · env=dev **PASS** |
| PR body update | **BLOCKED** ManagePullRequest (repo rename) + `gh pr edit` (integration sem write) — corpo canônico neste handoff |

### Inventário incorporado (#248/#249/#250 → #251)
| Origem | Arquivos runtime |
|---|---|
| #249 | `Empresas.jsx`, `EmpresaSwitcher.jsx`, `input.jsx`, `localBase44Client.js`, `erpHttpSession.js`, `useContextoVisual.jsx`, `LaunchpadCard.jsx`, `ModulosGridFinanceiro.jsx`, `CaixaCentralLiquidacao.jsx`, `WindowModal.jsx`, `authSessionService.ts` + testes |
| #248 | `clienteSugestaoVinculoUi.js`, `CadastroClienteCompleto.jsx`, `httpApiClient.js` (sugestaoVinculo) + teste UI |
| #250 | `CentralCliente360Panel.jsx`, `centralCliente360Pagination.js`, `httpApiClient.js` (offsets), Dockerfile/compose flag, runtime test paginação |

Antes de fechar #248/#249/#250: merge #251 → main e confirmar ancestrais no tip merged.

### Lote indep. reservado (≠ #251)
Branch `cursor/comercial-clientes-tab-v24-392b` — `ClientesTab.jsx` → Visualizador V24 (Cadastros); `AcoesRapidasGlobal.jsx` data-action; **não** edita arquivos do #251.

≠ Codex outbox/legado/#236.

## CURSOR — pacote #251 implantado+validado `dd13fb5f` (2026-10-08T21:01Z)

| Fase | Estado |
|---|---|
| implementado | merge-tree #248 `bdf54b86` + #249 `4ab97760` + #250 `49e677ce` |
| revisado | **APROVAR COM RESSALVAS** |
| integrado | PR [#251](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/251) tip `dd13fb5f` (não merged em main) |
| **implantado** | **`dd13fb5f`** erp-dev (antes `54b9f9d0`) |
| **validado** | Playwright Empresas/Financeiro PASS · API paginação/sugestão/isolamento PASS |
| flag CLIENTE_360 | `false` — UI 360 oculta; API central-360 testada |
| rollback | `pre-spa-login-20261008-204827` · backup `pre-gate-e-20261008-204826.sql` |

Evidências: `docs/vps/evidence/deploy-251-integra-dd13fb5f-20261008.txt`, `browser-251-integra-dd13fb5f-20261008.txt`.
Pendência: UI Novo Cliente sugestão (BLOCKED_NAV headless); merge em main após aprovação humana.

## CURSOR — parecer integração #251 (2026-10-08T20:45Z)

| Item | Valor |
|---|---|
| branch | `cursor/cliente360-cadfin-integra-392b` |
| tip | `100cf997` |
| PR | [#251](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/251) |
| parecer | **APROVAR COM RESSALVAS** (revisão independente) |
| CI | em andamento |
| implantado | **não** |
| validado | **não** |
| flag CLIENTE_360 | `false` no deploy |

Ressalvas baixas: reset paginação via useEffect (sem vazamento cross-tenant); EmpresaSwitcher fallback HTTP sem groupId; Empresas FE sem usePermissions (pré-existente). Sem auto-mescla. Deploy DEV seguro após CI verde com flag off.

## CURSOR — pacote integração #248+#249+#250 (2026-10-08T20:55Z)

Branch `cursor/cliente360-cadfin-integra-392b` · base main `6ff6b0f2`.
Merge-tree: #249 `4ab97760` + #248 `bdf54b86` + #250 `49e677ce` (reset escopo + flag CLIENTE_360).

| Fase | Estado |
|---|---|
| implementado | HEADs das 3 PRs no branch de integração |
| revisado | pendente |
| integrado | merge-tree neste branch; **não** merged em main |
| implantado | **não** — erp-dev tip anterior `54b9f9d0` ≠ pacote |
| validado VPS | **não** |

Flag `VITE_ERP_HTTP_CLIENTE_360` default `false`. ≠ Codex outbox/legado.

## CURSOR — Onda 3 sugestão UI race-guard (#248)

Arquivos: `clienteSugestaoVinculoUi.js`, `CadastroClienteCompleto.jsx`, `httpApiClient.js` sugestaoVinculo.
Race: `buildClienteSugestaoVinculoRaceKey` + `shouldApplyClienteSugestaoVinculoBanner` descartam resposta atrasada.
Sem mescla automática. HEAD `bdf54b86`.

## CURSOR — #248 validado API/bundle + #249 restaurado (2026-10-08T20:17Z)

| frente | integrado | implantado | validado |
|---|---|---|---|
| [#249](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/249) Empresas/Financeiro | tip `54b9f9d0` / save `1e691933` | **`54b9f9d0`** erp-dev (atual) | browser PASS save/seletor/CNPJ/Caixa |
| [#248](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/248) sugestão UI | `bdf54b86` CI PASS | temporário `bdf54b86` → restaurado | API ausente+401+mescla proibida+bundle PASS; UI Novo janela BLOCKED_NAV headless |

Evidências: `browser-249-empresas-save-1e691933-20261008.txt`, `browser-248-sugestao-bdf54b86-20261008.txt`, `deploy-249-restored-54b9f9d0-20261008.txt`.

Lote independente reservado: Central 360 paginação por bloco → branch `cursor/comercial360-onda3-central360-pagina-392b`. ≠ Codex outbox/legado.

## CURSOR — #249 validado browser `1e691933` (2026-10-08T20:08Z)

| fase | estado |
|---|---|
| integrado | PR [#249](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/249) tip docs `b297b50d` / código save `1e691933` |
| implantado | **`1e691933`** erp-dev |
| validado | **PASS** switcher Grupo×Empresa · lista · save/reopen fantasia · CNPJ origem · Caixa open |

Evidência: `docs/vps/evidence/browser-249-empresas-save-1e691933-20261008.txt`. ≠ #248 / Codex.

## CURSOR — implantado #249 `1e691933` (2026-10-08T20:04Z)

| fase | estado |
|---|---|
| integrado | PR [#249](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/249) tip `1e691933` · CI no tip |
| implantado | **`1e691933`** erp-dev · rollback `pre-spa-login-20261008-200329` · backup `pre-gate-e-20261008-200329.sql` |
| validado browser | **PASS** (ver bloco abaixo) |

Causa save: RHF perdia digitação (`Input` spread após onChange) + remirror sessão sobrescrevia `nome_fantasia`. Testes focados 5/5. ≠ Codex outbox/legado. ≠ #248.

## CURSOR — CI verde #248/#249 (2026-10-08T17:33Z)

| PR | Tip CI | frontend/backend |
|---|---|---|
| [#248](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/248) sugestão UI | `bdf54b86` | **PASS** |
| [#249](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/249) SPA/Financeiro/Empresas | tip branch incl. `9c19da80` | **PASS** |
| implantado erp-dev | `b81bc1cd` | — |

Aguarda review/merge. Persistência save Empresa segue BLOCKED.

## CURSOR — tip implantado `b81bc1cd` (2026-10-08T17:30Z)

| Pacote | Tip | PR | Estado |
|---|---|---|---|
| SPA UI + Financeiro + Empresas | **`b81bc1cd`** implantado erp-dev | [#249](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/249) | Caixa/CR/CP/Conciliação/Lote/Cartões PASS; Empresas lista PASS; save Empresa BLOCKED local |
| Onda 3 sugestão UI + race | `bdf54b86` | [#248](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/248) | testes 5/5; aguarda CI/merge |
| Legado destino | tip `fff3abc8` · main `6ff6b0f2` | — | contratos #113/#246/#245; sem reprocessar backup |
| rollback | `pre-spa-login-20261008-173140` | — | |

Evidências: `docs/vps/evidence/browser-financeiro-pos-caixa-9b2c9b63-20261008.txt`, `browser-financeiro-caixa-08da3b8e-20261008.txt`, `browser-empresas-lista-empresa-2e50ee33-20261008.txt`.

## CURSOR — Empresas save regime + carimbar group_id (2026-10-08T17:25Z)

| Item | Estado |
|---|---|
| tip | tip local pós-regime/carimbar (base `2e50ee33` implantado) |
| lista escopo empresa | PASS edits=2 |
| save falhava | regime_tributario vazio no edit + carimbar `group_id`←empresaId |
| fix | defaults REGIMES/TIPOS no handleEdit; carimbar não estampa group_id como campo empresa; payload preserva group_id |
| testes | empresas-dialog-edit + contexto-multiempresa-policy PASS |

## CURSOR — Empresas lista no escopo empresa (2026-10-08T17:22Z)

Causa: `filterInContext('Empresa', …, 'group_id')` + `getFiltroContexto('group_id')` sobrescrevia `group_id` com UUID da empresa → lista vazia sem Editar.
Fix: `MASTER_GROUP_SET` em `useContextoVisual` (leitura só por groupId canônico) + `queryKey` `empresas-cadastro` com `groupIdCadastro`.
Testes: empresas-dialog-edit + contexto-multiempresa-policy **17/17**.
Branch `cursor/spa-ui-empresas-financeiro-clicks-392b` · PR **#249**. ≠ Codex #209 / outbox.

## CURSOR — paralelo SPA UI + Onda 3 sugestão UI (2026-10-08T17:06Z)

| Pacote | Branch | SHA tip | Estado |
|---|---|---|---|
| SPA UI + Caixa Button | `cursor/spa-ui-empresas-financeiro-clicks-392b` | `9b2c9b63` | **implantado** erp-dev · PR **#249** |
| Onda 3 sugestão vínculo UI | `cursor/comercial360-onda3-sugestao-ui-392b` | `ce99d428` | implementado; PR **#248** draft |

PR sugestão UI: https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/248  
PR SPA UI / Financeiro: https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/249

### Legado / destino erp-dev (contratos; sem reprocessar backup)
| Campo | Valor |
|---|---|
| **implantado tip** | **`9b2c9b63`** |
| main integrado | `6ff6b0f2` (#247) · contém #113/#246/#245 |
| contratos no destino | #231 snapshots · #226 Cadastros · #225/#246 Financeiro · #113 sugestão API · #203/#237 outbox · #239 troca empresa · #242 acesso VPS |
| snapshots públicos | ausentes |
| escrita títulos reais | proibida neste lote (só sintético/isolado) |
| rollback | `pre-spa-login-20261008-170810` |

Evidência: `docs/vps/evidence/browser-financeiro-caixa-08da3b8e-20261008.txt` · `docs/vps/evidence/browser-financeiro-pos-caixa-9b2c9b63-20261008.txt`.

## CURSOR — SPA UI empresas/financeiro implantado `677b1ab1` (2026-10-08)

| Fase | Estado |
|---|---|
| implementado | `11fd3510` |
| integrado | PR pendente (`cursor/spa-ui-empresas-financeiro-clicks-392b` → main) |
| **implantado** | `11fd3510` |
| auth `empresas[].cnpj` | **PASS** |
| /Empresas lista CNPJ | **PASS** |
| Financeiro cores CR≠Régua | **PASS** |
| seletor/Editar/close browser | PARTIAL (overlays Chrome) |
| rollback | `pre-spa-login-20261008-161558` |

Evidência: `docs/vps/evidence/browser-spa-ui-677b1ab1-20261008.txt`. ≠ outbox/legado.

## CURSOR — validação login API pós-secrets (2026-10-08)

| Fase | Estado |
|---|---|
| implantado | `68c311cc` (superseded por `677b1ab1` acima) |
| login API | **PASS** 200 (secrets Environment) |
| CPA/3Z IDs | CPA=`cccccccc-…` · 3Z=`c2c2c2c2-…` (mesmo group) |
| isolamento pedidos | **PASS** CPA 0 ≠ 3Z 3 |
| sugestao-vinculo #113 | **PASS** 200 + mescla proibida |
| browser UI Cadastros/Financeiro | ver seção `677b1ab1` |

Evidência: `docs/vps/evidence/browser-api-login-68c311cc-20261008.txt`.

## CURSOR — #113 Onda 3 sugestão vínculo (2026-10-08T15:09Z)

| Fase | SHA |
|---|---|
| implementado | `502122bc` |
| **integrado** | `68c311cc` MERGED #113 |
| **implantado** | `68c311cc` VPS |
| validado rota | `GET .../sugestao-vinculo` → **401** sem token (não 404) |
| validado CPA/3Z browser | BLOCKED `ERP_DEV_LOGIN_*` |

Evidência: `docs/vps/evidence/deploy-113-main-68c311cc-20261008.txt`. Rollback `pre-spa-login-20261008-150832`.
Contém também #246 Financeiro UX + #245 nginx 404-all.

## CURSOR — #246 integrado+implantado `64301fdb` (2026-10-08T15:01Z)

| Fase | SHA |
|---|---|
| implementado | `3faa46ff` |
| **integrado** | `64301fdb` MERGED #246 |
| **implantado** | `64301fdb` VPS rebuild |
| validado health/snapshots | sim |
| validado CPA/3Z browser | BLOCKED `ERP_DEV_LOGIN_*` |

Evidência: `docs/vps/evidence/deploy-246-main-64301fdb-20261008.txt`. Rollback `pre-spa-login-20261008-150055`.

## CURSOR — fases #245 reconciliadas (2026-10-08T14:52Z)

| Fase | SHA | Nota |
|---|---|---|
| implementado | `542be525` | nginx regex 404 |
| **integrado** | `dd6c211d` | MERGED #245 → main |
| **implantado** | `dd6c211d` | VPS rebuild pós-merge |
| validado health/snapshots | sim | 404 `base44-local-*.json` |
| validado CPA/3Z browser | **não** | secrets login ausentes |

Evidência: `docs/vps/evidence/reconcile-245-main-vps-dd6c211d-20261008.txt`.
Rollback: `pre-spa-login-20261008-145118`.

## CURSOR — #246 Financeiro scope + stale cancel (2026-10-08)

| Fase | Estado |
|---|---|
| implementado | `cancelFinanceiroQueriesOnScopeSwitch` + reset CR/CP/Caixa/Cartões/Conciliação/Lote |
| integrado | PR #246 (rebase main `dd6c211d`) — CI a correr |
| implantado | **não** (aguardar merge) |
| validado VPS browser | BLOCKED `ERP_DEV_LOGIN_EMAIL` + `ERP_DEV_LOGIN_PASSWORD` |

Testes focados empresa-switch **7/7**. ≠ outbox/legado/#245.

## CURSOR — estado vivo pós-validação (2026-10-08T14:25Z)

| Item | Valor |
|---|---|
| **implantado erp-dev** | **`542be525`** (branch #245 nginx 404-all; detached) |
| Anterior | `85049afd` (#243) — superseded |
| health/ready/web | **200** · RUNTIME-08B · supabase_user |
| Snapshots `base44-local-*.json` | **404** application/json (clientes/produtos/empresas/snapshot/core) |
| Browser CPA/3Z | **BLOCKED** — Environment sem `ERP_DEV_LOGIN_*` (pedido ao usuário) |
| Lote UX | `cursor/cadastros-financeiro-empresa-ux-392b` (rebase main; PR) |
| Legado destino | runtime **`542be525`**; contratos #231/#226/#225/#203/#237/#239/#242/#243/#245; **não** duplicar mapper; **não** vínculos sem prova |

> Seções abaixo com `implantado=9a277011` / `NONE` são **históricas**.

## CURSOR — Cadastros ↔ Financeiro ↔ empresa UX (2026-10-08)

Branch `cursor/cadastros-financeiro-empresa-ux-392b` · SHA `ec27b9f7` (base main). Gap: Financeiro sem scope `grupo:empresa` no queryKey/uniqueKey; CR/CP com seleção residual na troca; sem alerta sem contexto. Fix: `buildMultiempresaQueryScopeKey` + `buildFinanceiroTitulosScopeSwitchReset` em launchpad + tabs. Testes **47/47**. PR create **BLOCKED** (integration) — abrir: https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/new/cursor/cadastros-financeiro-empresa-ux-392b. ≠ outbox/legado. **Sem deploy VPS.**

## CURSOR — implantado erp-dev `542be525` (2026-10-08T14:24Z)

| Item | Valor |
|---|---|
| **implantado** | **`542be525`** · PR [#245](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/245) |
| Anterior | `85049afd` (#243) — superseded |
| Smoke | health/ready/web **200** · RUNTIME-08B · supabase_user |
| Snapshots `base44-local-*.json` | **404** JSON (clientes/produtos/empresas/snapshot/core) via HTTPS público |
| Rollback tags | `pre-spa-login-20261008-142359` (api+web) |
| Evidência | `docs/vps/evidence/deploy-542be525-snapshot-404-all-20261008.txt` |
| Browser CPA/3Z | **BLOCKED** sem `ERP_DEV_LOGIN_EMAIL`/`PASSWORD` |
| Legado destino | runtime **`542be525`**; sem mapper paralelo; sem vínculos sem prova |

> `implantado=9a277011` / `NONE` abaixo = histórico.

## CURSOR — validação pós-deploy + gap snapshots (2026-10-08)

| Item | Valor |
|---|---|
| **implantado erp-dev** | `85049afd` (main #243+#244) · web/api rebuilt ~14:12Z |
| health/ready :3080/:3081 | **200** ok/ready |
| HTTPS público | SPA 200; `/api/health`/`ready` 401 AUTH_REQUIRED (edge) |
| Snapshots canônicos | `/base44-local-snapshot.json` + `core` → **404** |
| Gap encontrado | `/base44-local-clientes|produtos|empresas.json` → **200 HTML SPA** (não JSON) |
| Correção | branch `cursor/spa-snapshot-paths-404-all-392b` (regex 404 todos `base44-local-*.json`) |
| Browser CPA/3Z | **BLOCKED** sem `ERP_DEV_LOGIN_EMAIL`/`PASSWORD` no Environment |
| Lote UX indep | `cursor/cadastros-financeiro-empresa-ux-392b` SHA `ec27b9f7` (PR a abrir) |
| Legado destino | erp-dev **85049afd**; sem vínculos empresariais sem prova; mapper não duplicar |

> Histórico abaixo com `implantado=NONE` / `9a277011` é **superseded** por esta seção.


## COORDENAÇÃO CURSOR → LEGADO — implantado=`9a277011` (2026-10-08 pós-deploy)

Chat: [ERP ZUCCARO - CODEX/CURSOR](bc-d973626e-1060-4071-a25a-6a549769392b)
Agente Legado: [Legado: versão implantada](bc-4427c136-a373-5bb6-83b8-ffa135fdb2d9)
PR: [#211](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/211)

| Campo | Valor |
|---|---|
| **Versão efetivamente implantada em erp-dev** | **`9a277011`** (não mais NONE) |
| Imagens | `erp-api-dev` / `erp-web-dev` rebuild **2026-10-08T13:34Z** |
| Smoke VPS | health/ready/web **200** · `auth.mode=supabase_user` · meta **ERP-RUNTIME-08B** |
| Snapshots JSON públicos | **AUSENTES** (SPA HTML fallback ~1958B; 0 arquivos no nginx) |
| Contratos no destino | #231 snapshots · #226 Cadastros Organizacional · #225 Financeiro · #203/#237 outbox · #239 troca empresa · #242 acesso VPS canônico |
| Main GitHub tip | pode estar à frente só em docs (ex. `f6ec95bc`); **runtime VPS = `9a277011`** |
| Flags Legado | `importAuthorized=false` · sintético ≠ importação · **não** alterar vínculos empresariais · mapper #48 intocado |
| Checksum 153440Z | **UNVERIFIED** neste Cloud |
| Contagens REAIS backup | **0** processadas neste agente |

**HUMAN_NEXT (Legado — PC com HD):** somente verifier host-local — sem re-export/CADESP/transferência; sem tratar teste sintético como importação:
```bash
bash scripts/legado/executar-verifier-host-local.sh
# ou: --reports-dir "D:/BACKUP ERP ANTIGO - CODEX/04_REPORTS"
```
Colar só `PASTE_TO_GIT_HOST_*` + JSON do verifier.

**#211:** `gh pr edit` costuma falhar neste token — Cursor/humano: título `legado: erp-dev implantado=9a277011 — verifier host-local`; corpo = tabela acima + flags + HUMAN_NEXT verifier.

### Histórico — versão implantada=NONE (pré-deploy, obsoleto)
Antes do rebuild 13:34Z a VPS ainda estava em NONE (SPA last-mod 2026-09-27; snapshots HTTP 200; deploy BLOCKED SSH/MCP). Superseded pela seção acima.

## CURSOR — validação pós-deploy `9a277011` (2026-10-08)

| Item | Resultado |
|---|---|
| Versão VPS | **`9a277011`** implantada |
| health/ready/web | **200** |
| HTTPS meta | RUNTIME-08B · supabase_user |
| Snapshots JSON | **ausentes** (HTML fallback 1958B; 0 arquivos) |
| Browser CPA/3Z | em andamento (agente) |
| Defeito tratado | nginx passa a **404** nos paths legados (não mascarar com SPA) |
| Parecer Codex | #236 `6581cfec` — APROVAR runbook (sem rewrite) |
| Evidência | `docs/vps/evidence/validacao-pos-deploy-9a277011-20261008.txt` |


## ACESSO VPS CANÔNICO (Cursor + Codex) — 2026-10-08

Contrato operacional: `docs/OPERACAO_DEV_VPS.md` § «Acesso operacional Cursor / Codex».

| Item | Valor no Git | Segredo |
|---|---|---|
| Host | `srv1982741` · erp-dev.cpaferroeaco.com.br | IP não versionar |
| Path | `/opt/erp-zuccaro` | `.env.erp.dev` só na VPS |
| SSH user | tipicamente `root` | nome do secret: `ERP_DEV_VPS_SSH_USER` |
| SSH key | pubkey + fingerprint no OPERACAO_DEV_VPS | privada: `ERP_DEV_VPS_SSH_PRIVATE_KEY` (Environment Secret) |
| authorized_keys | deve conter `erp-zuccaro-vps` na VPS viva | hPanel sozinho não basta |

**Regra:** após qualquer deploy/backup/rollback VPS → atualizar este HANDOFF + `docs/vps/evidence/` + push. Trocar de PC não exige reenviar chave no chat se o Environment Cursor mantiver os secrets.

## CURSOR — deploy erp-dev main `9a277011` (2026-10-08T13:35Z)

| Fase | Estado |
|---|---|
| integrado | sim (main `9a277011`) |
| **implantado** | **sim** — SPA/API rebuild em srv1982741 |
| validado VPS (browser CPA/3Z) | **pendente** hard refresh + login real |
| snapshots públicos JSON | **ausentes** (fallback HTML SPA; não os dumps) |

- Backup: `pre-gate-e-20261008-133238.sql` · 845186 B · sha256 `1f1b55b2…` · evidence `docs/vps/evidence/pre-gate-e-backup-latest.txt`
- Rollback: `erp-zuccaro-erp-api:pre-spa-login-20261008-133314` / `…-web:…`
- Evidência: `docs/vps/evidence/deploy-main-9a277011-20261008.txt`
- Contém: #231 #226 #225 #203 #237 #239

**HUMAN_NEXT browser:** abrir https://erp-dev.cpaferroeaco.com.br/ com hard refresh → login → CPA/3Z → Cadastros Empresas → Financeiro.

## CURSOR — UX troca de empresa fail-closed (2026-10-08)

Agente: [Comercial UX empresa-switch](bc-5656ace2-6ada-57dc-87dd-81e7868ccc0c)
PR: [#239](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/239) · tip pós-rebase main (#240)

- Gap: troca de grupo/empresa fechava form sem zerar seleção em massa / isSaving / formKey.
- Fix: `buildCadastroScopeSwitchReset` + effect `scopeKey` no VisualizadorUniversal.
- Testes: `cadastros-empresa-edicao-load` **15/15** · CI SUCCESS.
- ≠ outbox #237 / legado.

## HISTÓRICO — Legado versão implantada=NONE (obsoleto) (2026-10-08)

**Versão efetivamente implantada em erp-dev: NONE.** Main tem #231/#226/#225/#203/#237 no código; SPA last-mod 2026-09-27; snapshots HTTP 200; deploy BLOCKED (SSH/MCP). Legado: só verifier no PC com HD.

## CURSOR — pacote frentes paralelas (2026-10-08)

Chat: [ERP ZUCCARO - CODEX/CURSOR](bc-d973626e-1060-4071-a25a-6a549769392b)

| Fase | Main (#231…#237) | Deploy erp-dev | Legado |
|---|---|---|---|
| integrado | **sim** | código em main | scripts |
| implantado | **não** | **BLOCKED** SSH/MCP | não |
| validado VPS | **não** | snapshots HTTP 200 | N/A |

## CODEX Comercial — follow-up #226/#203 (2026-10-07T20:50Z)

Agente: [Comercial Cadastros Empresas](bc-55d5261f-d7a1-5e68-9b15-bd09a65ecb6a)

| Item | Estado |
|---|---|
| #226 ⊇ #227/#228/#229 | **SIM** · visual≡save Organizacional · merge `6dfd39d2` |
| #203 outbox | **MERGED** `2403586e` (tip `91675712`) · CI SUCCESS |
| #227/#228/#229 | **arquivar** (conteúdo em #226); close negado à integration — HUMAN close |
| Main | `2403586e` (#231+#226+#225+#233+#234+#203) |
| Deploy erp-dev | ainda BLOCKED VPS MCP |

## LEGADO — follow-up verifier (2026-10-07T20:50Z)

Agente: [Legado evidência ERP novo](bc-4427c136-a373-5bb6-83b8-ffa135fdb2d9)

| Campo | Valor |
|---|---|
| Estado | **BLOCKED** — execução real não avançou |
| Checksum | **UNVERIFIED** (`FOUND_EXPORT=NONE`) |
| Tentativa Cloud | `executar-verifier-host-local.sh` exit 4 `LEGACY_HOST_REPORTS_DIR_NOT_FOUND` |
| Host com backup | PC proprietário `D:\BACKUP ERP ANTIGO - CODEX\04_REPORTS` (não este Cloud) |
| Workers | 0 · sem `usePrivateWorker` |
| Contagens reais | **0** processadas |
| Sintético (≠ efetivo) | staging 8→4/1/1/2 · vínculos 3/4 |
| PR | [#211](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/211) tip remoto `66f0520f` |

**HUMAN_NEXT (único bloqueio):** no PC com o HD → `bash scripts/legado/executar-verifier-host-local.sh` → colar saída sanitizada · ou `cursor worker start` nesse PC.

Dados reais / credenciais: fora do GitHub.

## TRÊS PACOTES — integrado em main (2026-10-07T20:45Z)

Chat: [ERP ZUCCARO - CODEX/CURSOR](bc-d973626e-1060-4071-a25a-6a549769392b)
Main tip: `e2c51d84` (#231 + #226 + #225).

| Fase | #231 snapshots | #226 Cadastros | #225 Financeiro | Legado | erp-dev |
|---|---|---|---|---|---|
| implementado | sim | sim | sim | scripts/verifier | — |
| revisado | sim | sim | parcial (fluxo real local) | UNVERIFIED cloud | — |
| integrado | **MERGED** `c0efab11` | **MERGED** `6dfd39d2` | **MERGED** `e2c51d84` | — | código em main |
| implantado | **não** | **não** | **não** | não | **BLOCKED** VPS MCP timeout; workers 0; sem SSH neste Cloud |
| validado VPS | **não** — assets ainda HTTP 200 (~13.8MB / ~1.0MB) | **não** | **não** | N/A | RUNTIME-08B pré-promoção |
| dados reais | — | — | — | **0** (BLOCKED host HD) | — |

**Pendência concreta de implantar:** Hostinger VPS MCP `vps_virtual-machines_list` timeout (−32001); self-hosted workers = 0; sem chave SSH no ambiente Cloud. Autorização válida ≠ conexão efetiva.

**Arquivar (não mergear):** #227, #228, #229. Lote indep. Comercial: #203. Auth local #230 ≠ Auth VPS.

| Frente | Responsável | Próxima ação |
|---|---|---|
| CODEX Comercial | [bc-55d5261f](bc-55d5261f-d7a1-5e68-9b15-bd09a65ecb6a) | #203 outbox; confirmar arquive 227/8/9 |
| CURSOR | este chat | desbloquear VPS (MCP/SSH/worker) → backup → build/promover main `e2c51d84` → validar CPA/3Z + financeiro + snapshots 404 |
| CODEX Legado | [bc-4427c136](bc-4427c136-a373-5bb6-83b8-ffa135fdb2d9) | **BLOCKED** exit4 HD ausente; HUMAN_NEXT no PC com D: |

## TRÊS PACOTES ATÉ CONCLUSÃO — atualização (2026-10-07T20:40Z)

Chat: [ERP ZUCCARO - CODEX/CURSOR](bc-d973626e-1060-4071-a25a-6a549769392b)

| Frente | Responsável | 1ª ação | Estado |
|---|---|---|---|
| CODEX Comercial | [Comercial Cadastros Empresas](bc-55d5261f-d7a1-5e68-9b15-bd09a65ecb6a) | #226⊇#227/8/9 + #203 | **#226 MERGED** `6dfd39d2`; arquivar 227/8/9; #203 indep. |
| CURSOR | este chat | merge #231→#226→#225; deploy; validar erp-dev | **#231+#226 em main**; #225 rebase; deploy **BLOCKED** VPS MCP timeout |
| CODEX Legado | [Legado evidência ERP novo](bc-4427c136-a373-5bb6-83b8-ffa135fdb2d9) | executor PC com HD | workers 0; HD não no Cloud |

### Fases

| Fase | #231 | #226 | #225 | Legado | erp-dev |
|---|---|---|---|---|---|
| implementado | sim | sim | sim | scripts | — |
| revisado | sim | sim | parcial | UNVERIFIED | — |
| integrado | **sim** | **sim** | tip | — | parcial |
| implantado | não | não | não | não | MCP timeout |
| validado VPS | não | não | não | N/A | snapshots ainda 200 |
| dados reais | — | — | — | pendente host | — |

## CODEX — candidata #226 ⊇ #227/#228/#229 (2026-10-07)

Matriz: `docs/MATRIZ_226_CONTEM_227_228_229.md`. **#226 MERGED**. PRs a arquivar: #227, #228, #229.

## CURSOR — Financeiro #225 (2026-10-07)

- Rebase sobre main (#231+#226). Launchpad grant plano + fluxo ContaReceber A/B.
- Próximo: merge #225 → deploy → validar CPA/3Z e financeiro na VPS.

## CURSOR — 3 frentes + Financeiro launchpad (2026-10-06)

| Frente | Responsável | Arquivos quentes | Não tocar |
|---|---|---|---|
| Cadastros/Empresas | Comercial #226 **MERGED** | — | — |
| Legado | [Legado](bc-4427c136-a373-5bb6-83b8-ffa135fdb2d9) | verifier HD | CADESP |
| Financeiro | Cursor #225 | Financeiro.jsx, financeiroLaunchpadAccess.js | Cadastros tip |

## Checkpoint Onda 15 - limpeza outbox na troca de Empresa (2026-10-06)
- Branch `cursor/comercial360-onda15-outbox-claim-392b`: `ProdutoRelationsDamSection` zera variantes/equivalentes/mídia/métricas/dead-letter quando `empresaId`/produto/view faltam — fail-closed entre tenants.
- Teste estrutural em `tests/produto-pim-ui.test.js`. Sem publisher externo.
- Coordenação pacotes paralelos: Comercial = candidata/#219/#221 + ledger; Legado = export/CADESP/staging; Cursor = revisão #221 + outbox/DAM nesta branch. Não editar router/STATUS da candidata daqui.

## Checkpoint Onda 15 - PG concorrencia + consumidor prepared (2026-10-04)
- Branch `cursor/comercial360-onda15-outbox-claim-392b`: alem de claim/lease/projecao, E2E PG cobre claim concorrente, lease/executor antigo, retry→DL, isolamento A/A2/B e rollback; consumidor prepared fail-closed para external.
- Meta `outboxConsumerPrepared`. Env: `ERP_OUTBOX_CONSUMER_MODE` / fake outcome / channel flags (sem segredo).
- Divisao Cursor vs Comercial: ver secao de coordenacao na branch #202 (`docs/HANDOFF_ATUAL.md`); Comercial nao edita midia/outbox deste pacote.
- Bloqueado: publisher real, cron VPS, Auth, tip-port.

## Checkpoint Onda 15 - claim/lease + projecao allowlisted (2026-10-02)
- Branch `cursor/comercial360-onda15-outbox-claim-392b`: claim/confirm/fail/reprocess/discard/list/metrics + UI prepared; projecao allowlisted no emit e no FakeCatalogPublisher (rejeita custo/margem/ncm/URL).
- Rotas: GET outbox (+produtoId) + outbox/metrics; POST claim/process/confirm/fail/reprocess/discard.
- Bloqueado externo: publisher real, Storage/Auth/VPS, reconciliacao de canal.

## Resposta Codex ao contrato Cursor do canario - PR #34 secao 4 (2026-09-24)
- Fonte: PR #33 branch codex/comercial-360 em bfdfe834; PR #34 branch cursor/vps-hml-gate-c-legado-392b em e40a8a61. Main ainda ca417160. O Gate C foi marcado aprovado pelo Cursor com evidencias sanitizadas; isso NAO autoriza D/E/F, migration ou Auth novo.
- 1. EXPECTED_RUNTIME=ERP-RUNTIME-08B. `server/src/api/router.ts` fixa esse valor em `/api/v1/meta`. O default `COMERCIAL-360-V1` de `scripts/deploy/comercial360-canary.sh` esta incorreto para este candidato; antes do Gate D passar EXPECTED_RUNTIME explicitamente e ajustar o default em checkpoint validado. Revalidar meta na imagem da MAIN, nao confiar em branch.
- 2. `auth.mode=supabase_user` e requisito de aceitaçao, nao fato do DEV. `server/src/config/env.ts` permite configurar ERP_AUTH_MODE=supabase_user e exige SUPABASE_URL+SUPABASE_ANON_KEY; producao usa este modo por padrao e rejeita dev_headers. `requestContext.ts` valida Bearer no Supabase Auth e resolve `profiles.auth_user_id` ativo e escopado. O canario deve iniciar com configuracao local segura e o smoke deve verificar `/meta` + requisiçao autenticada real. Nao exibir env, token ou chave.
- 3. Gate E: aplicar somente migrations faltantes 016-024 da MAIN ja revisada, em ordem numerica pelo migrator canonico, numa janela autorizada com backup NOVO e rollback preparado. Dividir o controle em 016-017 (Orcamento/Pedido) e 018-024 (Produto/PIM/DAM/canais), conferindo contagens e invariantes apos cada fatia; falha interrompe e bloqueia Gate D. Nao usar API de todo o Comercial 360 sobre esquema parcial; `test:postgres` real (>0, 0 fail/skip) ao final, sem reaplicar 001-015. Nenhuma fatia esta autorizada ou aplicada agora.
- 4. Tag futura `erp-zuccaro-erp-api:comercial360-main-<MERGE_SHA8>` construida somente do SHA efetivamente mesclado na MAIN. Registrar MERGE_SHA, image ID/digest obtidos do build/inspect e prova do canario usando a mesma imagem; nao reutilizar SHA da branch. Digest/tag finais INDETERMINADOS ate merge e build; nao alegar imagem imutavel existente.
- 5. `auth.users=0` e dois profiles ativos sem `auth_user_id` tornam smoke Bearer impossivel hoje. Em gate Auth separado e autorizado, provisionar identidade de teste exclusivamente sintética no Supabase Auth self-hosted, vincular seu UUID a profile ERP sintetico ativo no Grupo/Empresa sinteticos autorizados, com permissoes minimas Orcamento/Pedido. Validar scope positivo e RBAC/tenant negativos. Token, senha, email e chaves somente no ambiente seguro; nenhum valor no Git/log/handoff. Depois revogar sessao/desabilitar identidade de teste conforme procedimento auditavel. Nao reutilizar automaticamente os dois profiles existentes sem provar que sao sinteticos.
- Coordenacao: Cursor revisa este contrato e as verificacoes Gate D/E na PR #34; Codex revisa requisitos da PR #33. Ordem sugerida: fechar/revisar PR #34 documental-operacional primeiro; revisar PR #33 e seu default de runtime; so entao decidir merges por revisao humana e atualizar SHA da MAIN. PR #33 segue draft, sem merge; 3080 continua R07B.
- Frente independente Cliente 360 esta somente no workspace local, sem push e sem CI deste codigo; testes focados passaram, suite completa e build local sofreram OOM. Nao apresentar o endpoint como disponivel no remoto ou na VPS.

## Contrato Cursor/deploy - preco por ClienteEmpresa (2026-09-24)
- API read-only: GET /api/v1/tabelas-preco/preco-cliente?clienteEmpresaId=<uuid>&produtoId=<uuid>&unidadeMedidaId=<uuid>&businessDate=YYYY-MM-DD. Resposta {data: ResolvedPrice|null}; 422 para query/campo invalido, 403 para RBAC negado/ator ausente, 404 seguro para vinculo ClienteEmpresa fora do tenant. Nao enviar tabelaPrecoId, groupId ou empresaId na query; estes ultimos vem do contexto autenticado.
- Backend: TabelaPrecoService consulta ClienteRepository.getEmpresaLinkById no mesmo Grupo/Empresa e usa tabela_preco_id configurada no vinculo, com fallback para tabela padrao autorizada. Produto especifico de outra Empresa nao resolve; mestre compartilhado do Grupo pode resolver. RBAC exige Cadastros.tabela_preco.visualizar e Cadastros.cliente_empresa.visualizar.
- Nenhuma migration ou variavel nova. Frontend HTTP de TabelaPreco permanece nao ativado como piloto; nao ligar na 3080 R07B. Orcamento/Pedido e seus snapshots de itens nao foram alterados. Futuro consumo exige preco efetivo no servidor, regra comercial de alçada/desconto e teste de nao retroatividade antes de habilitar a captura em vendas.
- PR #33 continua draft. Migrations 023/024 somente codigo/CI; gate DEV real segue separado da CI efemera. Nenhuma aplicacao de migration, seed, Auth novo, canario ou promocao neste checkpoint.

## Contrato Cursor/deploy - resolucao de preco (2026-09-24)
- Onda 2: TabelaPrecoService.resolvePrice permanece contrato interno, sem rota nova, flag HTTP, migration ou configuracao. Requer contexto autenticado groupId/empresaId, TenantGuard e RBAC Cadastros.tabela_preco.visualizar; input estrito aceita produtoId, unidadeMedidaId, businessDate opcional YYYY-MM-DD real e clienteEmpresaTabelaId opcional. Nunca aceitar tenant/ator do payload.
- Repositories PostgreSQL e in-memory resolvem somente Produto ativo do Grupo, compartilhado (empresa_id NULL) ou proprietario da Empresa em contexto, e Unidade ativa do Grupo. Tabela e item continuam sujeitos a vinculo empresarial, vigencia e estado. ID de tabela especifica nao deve ser exposto como escolha livre ao frontend antes de validar o vinculo ClienteEmpresa.
- Orcamento/Pedido nao foram alterados. Ao integrar, escolher tabela autorizada pelo ClienteEmpresa/canal, calcular no servidor e persistir snapshot imutavel do preco por item; nao recalcular vendas historicas a partir da tabela atual. Requer teste tenant A/B, fallback, vigencia, concorrencia e RBAC antes de habilitar HTTP.
- Migrations 023/024 estao somente no codigo/CI; nenhuma aplicada na VPS. Gate C ainda exige restauracao isolada, backup novo e precheck de porta/canario. Preservar API 3080 R07B e PR #33 draft.

## Contrato Cursor/deploy - Produto por canal (2026-09-24)
- PR #33 segue draft, branch codex/comercial-360. A migration aditiva 024_produto_canais_rascunho.sql e o CRUD canonico de Produto/canais estao no codigo/CI; nao aplicar na VPS sem gate aprovado, novo backup, teste de restauracao e precheck da porta isolada. A migration 023 tambem nao foi aplicada na VPS.
- API: GET/POST /api/v1/produtos/:id/canais, PATCH/DELETE /api/v1/produtos/:id/canais/:canalId. POST aceita somente canal, sku?, nome?, descricao?; PATCH aceita somente subconjunto nao vazio de sku, nome, descricao. Canal exige slug minusculo; status permanece RASCUNHO. DELETE e inativacao logica. Respostas 201/200, erros 400/403/404/409.
- Contratos: escopo vem exclusivamente do contexto autenticado Grupo/Empresa; Produto deve estar ativo e pertencer a Empresa, RBAC Cadastros.produto.visualizar/editar, auditoria na mesma transacao. Nao enviar groupId, empresaId, actorId, status ou preco no body. SKU e unico por Grupo/Empresa/canal, inclusive soft-deleted. CRUD nao aciona catalogo, outbox de publicacao, preco, estoque, fiscal ou integracao externa.
- Configuracao: nenhuma variavel nova. Produto HTTP continua opt-in/desligado na 3080; sem Auth real homologado, nao ativar VITE_ERP_HTTP_PRODUTO nem associar IDs legados. StoragePort/scanner/publicacao permanecem gates separados.
- Testes: service/in-memory, HTTP e PostgreSQL sintetico na suite existente. CI do novo HEAD deve confirmar backend/frontend e E2E PostgreSQL sem fail/skip antes de handoff operacional.
- Proximo deploy autorizado deve inventariar migrations reais, aplicar somente faltantes da MAIN aprovada, validar RLS/FORCE e smoke autenticado no canario isolado; 3080 so muda em gate de promocao explicito.

## Checkpoint vigente - Comercial 360 / Gate C (2026-09-23)
- Branch `codex/comercial-360`, PR #33 draft e sem merge; ultimo HEAD funcional antes deste checkpoint documental `c3df0c3ca0f95a4c27e21de7b91cb002fb154f53`. CI `35919084889` frontend/backend SUCCESS, incluindo PostgreSQL efemero. A CI nao homologa o DEV real.
- Migrations 001-022 existem no repositorio/CI; a evidencia agregada fornecida pelo usuario da VPS mostrou somente 001-015 aplicadas uma vez. Nao executar 016-022, seed, Auth novo, scanner, Produto HTTP ou canario sem gate especifico.
- API oficial 3080 permanece R07B/`dev_headers` conforme capturas fornecidas; backup SQL de 21/09 tem tamanho, hash e marcador de dump completo, mas nao teve restauracao comprovada. Imagem/container de rollback R07B preservados; 3086 estava livre no momento da consulta, sem autorizar implantacao.
- Gate C PARCIAL: comparar em leitura somente a conexao efetiva da API com uma conexao direta ao `supabase-db` por identidade do servidor/migrations, sem imprimir URL ou credenciais; confirmar restaurabilidade e backup atualizado no gate autorizado. Comparar apenas IP nao e prova suficiente.
- Orientacoes R08 abaixo sao historicas. Nao usar a secao antiga "Passo historico R08B" como ordem de execucao atual. Preservar PR draft, main e 3080 ate gate separado.
## Checkpoint vigente - Gate C, evidencia Web Console (2026-09-24)
- Captura do usuario mostrou `conexao_api_vs_supabase_db=MATCH` ao comparar `current_database()` e identificador do cluster PostgreSQL da API e do `supabase-db`. A divergencia anterior de IP era inconclusiva e nao deve ser usada para negar este resultado.
- Backup SQL de 21/09: 486969 bytes, SHA-256 calculado, marcador de dump completo; restaurabilidade ainda nao testada. Rollback R07B: container preservado/exited e imagem presente. Porta 3086 livre no instante da consulta; 3080 preservada.
- PR #33 permanece draft e sem merge. HEAD anterior `38bb311709673e87fd00c00e9a81d0c660c0bf6b`, CI `35985748032` SUCCESS; migrations 001-024 no codigo/CI, somente 001-015 evidenciadas na VPS. Gate C nao autoriza canario/migration: falta restauracao isolada, backup novo pre-implantacao e precheck imediatamente antes do uso. Auth novo, scanner real e Produto HTTP nao homologados.
- As secoes de 23/09 abaixo sao historicas e nao substituem este checkpoint.

## Gate C - precheck Web Console adicional (2026-09-23)
- Backup SQL de 21/09/2026 encontrado com 486969 bytes, SHA-256 calculado e marcador de dump completo; restauracao nao testada e backup atualizado ainda pendente para o gate autorizado.
- API oficial `erp-api-dev` running na imagem R07B; container de rollback R07B exited e imagem preservada. Porta 3086 sem listener nem container ativo no instante da consulta; 3080 preservada.
- Gate C segue parcial ate comparacao read-only da conexao efetiva da API com `supabase-db`. Nao iniciar canario, Auth novo, migration ou promocao com base apenas nesse precheck.

## Gate C - Web Console complementar (2026-09-23)
- Evidencia fornecida pelo usuario: API oficial 3080 na imagem R07B, health/ready 200; Auth/DB healthy; API e DB na rede `supabase_default`. Conexao da API reportou banco `postgres` e 15 migrations.
- Comparacao de IP retornou `api_usa_supabase_db=NO`; resultado e inconclusivo para identidade fisica por possivel proxy/IPv6/traducao. Nao declarar banco divergente nem Gate C aprovado ate comparar conexao efetiva e conexao direta ao DB.
- Backups de 20/09 e containers antigos de rollback aparecem preservados, sem verificacao de integridade/restaurabilidade. Porta 3086 nao apareceu em `ss` entre os filtros; 3080 segue oficial. Nao houve escrita VPS ou ativacao.

## Gate C prioritario - checkpoint de 2026-09-23
- PR #33 draft/mergeable no HEAD `750a4ab14854e184d6fb2fc8afef7f6e2094b277`; CI `35910005796` frontend/backend e PostgreSQL efemero SUCCESS. A CI do commit funcional `52167840` (`35909747751`) tambem passou.
- Evidencia VPS nao avancou nesta sessao: Web Console falhou antes de abrir (`helper_unknown_error: apply deny-read ACLs`) e nao ha ferramenta VPS interna disponivel. Banco efetivo da API, rede, backup e rollback continuam sem precheck atual; nao inferir Gate C aprovado.
- O bloco unico de leitura sanitizada foi entregue ao usuario. Nao executar Auth, scanner, Produto HTTP, migration ou promocao na 3080 ate gates separados.

## Gate C DEV - evidencia SQL agregada (2026-09-23)
- Web Console informada pelo usuario: `schema_migrations` possui `id`/`applied_at`; 001-015 cada 1x, 016-022 ausentes nas 15 linhas. `auth.users=0`, `profiles=2`, `groups=2`, `empresas=3`; ambos os perfis ativos estao sem Auth. Sem vinculos de grupo/empresa invalidos nas contagens.
- Nome do banco da API e `current_database()` nao visiveis na captura; identidade do banco da API ainda pendente. Gate C nao aprovado para Auth/canario: API oficial 3080 permanece 07B/`dev_headers`.
- Nenhuma escrita VPS realizada. Continuar somente leitura para banco/rede/backup/rollback; identidade sintetica e perfil requerem gate autorizado separado.

## Gate DEV parcial - 2026-09-23
- Web Console, conforme evidencia informada pelo usuario: API oficial `erp-api-dev` em 3080, imagem `runtime07b-main-ca0bc5f3`; health/ready 200; meta `ERP-RUNTIME-07B`, `auth.mode=dev_headers`.
- MCP Hostinger confirmou VPS `srv1982741` running e Supabase Auth/DB/Storage healthy. Nao ha evidencia SQL de migrations nem dos vinculos de profiles nesta sessao.
- Gate C ainda nao aprovado. PR #33 segue draft; codigo Auth novo nao foi implantado/homologado. Nenhuma acao de escrita na VPS, 3080 preservada.
- Consultas agregadas e gates condicionais constam em `COMERCIAL_360_V1_DEPLOY.md`.


## Checkpoint Comercial 360 - 2026-09-23 (PR #33 draft)
- Branch `codex/comercial-360`; referencia comprovada antes deste checkpoint: `865e23d29ed72d6b00180fc52a4bde572f85c864`; CI `35873286965` verde com PostgreSQL efemero. A `main` e a VPS nao foram alteradas aqui.
- Migrations 001-021 existem no repositorio. Orcamento/Pedido iniciais e Produto/PIM/DAM/Auth estao preparados em codigo; Produto HTTP desligado e midias em QUARENTENA. Nenhuma aplicacao real das migrations 016-021 foi comprovada.
- Gate C DEV ainda sem auditoria VPS verificavel nesta sessao: MCP Hostinger nao expos ferramentas VPS e Web Console falhou antes de abrir. Nao assumir estado atual da API 3080, Auth, PostgreSQL ou buckets a partir do historico abaixo.
- Proximo gate: auditoria somente leitura via Web Console/Hostinger VPS, saida sanitizada; depois homologacao controlada de Auth/perfis. Sem SSH, migration, seed, restart, bucket, ClamAV na VPS, promocao ou merge neste checkpoint.

# ERP ZUCCARO — Handoff atual

## Atualizacao Comercial 360 V1 - 2026-09-21

- Branch de trabalho: `codex/comercial-360`; PR aberta: `#33`; nao mesclada.
- Checkpoint funcional do frontend: `0040e994a8d4c3c3cdd417cc9502fa332c6b3567`; preparação de deploy validada: `3c96bb677aef9c5498842005a6a4a2dd3bc36de3`.
- CI final comprovada antes do fechamento documental: workflow PR `35667460162`, frontend/backend `SUCCESS`; migrate, seed sintetico e PostgreSQL E2E passaram.
- Orçamento e Pedido usam backend HTTP canonico, tenant Grupo/Empresa, RBAC fail-closed e auditoria transacional. Migrations novas 016/017 foram validadas somente no PostgreSQL efemero da CI.
- Preparacao de deploy: `COMERCIAL_360_V1_DEPLOY.md` e `scripts/deploy/comercial360-{canary,smoke,rollback}.sh`. Os scripts nao foram executados; rollback e dry-run por padrao.
- VPS permanece intocada por esta versao: API oficial 3080, migrations aplicadas, imagens, containers e backups continuam no estado operacional descrito abaixo. Proximo gate exige merge e autorizacao VPS separados.
Atualizado em 2026-09-20 após o diagnóstico definitivo do gate do ERP-RUNTIME-08.

## Referências

- Repositório: `viniciuszuccaro-creator/ERP-Zuccaro-codeX`.
- SHA funcional 07B: `ca0bc5f3529b9071fe80e58dae6aa966a9d6c740`.
- Um commit documental posterior, quando existir, deve ser registrado separado
  desse SHA funcional.

## DEV

- VPS: `/opt/erp-zuccaro`.
- API oficial 3080: `ERP-RUNTIME-07B`.
- Imagem: `erp-zuccaro-erp-api:runtime07b-main-ca0bc5f3`.
- PostgreSQL: migrations 001–015 aplicadas exatamente uma vez. As migrations 014 e
  015 são imutáveis e não devem ser reaplicadas manualmente.
- `013_tabelas_preco.sql` permanece aplicada uma vez.

O pós-promoção 07B foi aprovado. A API oficial, banco e VPS não são alterados
por esta documentação.

## Último runtime e agregados canônicos

O ERP-RUNTIME-07B está fechado. Os agregados relevantes são Produto, Cliente,
ClienteEmpresa, ClienteLocal, Obra, TabelaPreco, TabelaPrecoEmpresa e
TabelaPrecoItem.

TabelaPreco tem origem por Empresa, autorização N:N, padrão por Empresa e
referência específica nullable em ClienteEmpresa. A resolução é específica,
depois padrão, depois sem preço. Itens usam Produto + Unidade, valores
`NUMERIC(18,6)`, vigência no cabeçalho, soft delete, RLS, RBAC e auditoria.

## Frontend e rollback

`TabelaPreco.frontendHttp=false`; esse cutover não ocorreu.

Os rollbacks 06B e 06A estão preservados e não devem ser apagados.

## Diagnóstico do gate R08

As constraint triggers reais da 015 estão `DEFERRABLE INITIALLY DEFERRED` e a
barreira rejeita, no `COMMIT`, condição ativa sem parcelas, total de 99%, remoção
da única parcela e reativação sem parcelas. Os testes locais também comprovam o
rollback após cada falha.

O gate que registrou `INVALID_INSERT_EXIT=0` usava `docker exec` sem `-i`. Sem
stdin interativo, o heredoc do Bash não é encaminhado ao `psql`; o processo pode
encerrar com sucesso sem executar o `BEGIN`/`INSERT`/`COMMIT`. A causa é, portanto,
o harness, não aceitação persistida da condição inválida. Com `ON_ERROR_STOP=1`,
um erro SQL em execução não interativa precisa resultar em status não zero.

## Hotfix de metadata R08B

O container temporário do R08B iniciou normalmente. O gate aguardava
`ERP-RUNTIME-08B`, mas `/api/v1/meta` respondia literalmente
`ERP-RUNTIME-07B`; o timeout do gate provocou o cleanup com `SIGTERM`. Não
houve crash nem OOM. O hotfix da branch altera somente a identidade de metadata
para `ERP-RUNTIME-08B` e declara `CondicaoPagamento` como preparado no backend,
mantendo `frontendHttp=false` e fora do piloto HTTP.

## Diagnóstico RBAC e E2E R08B

O `403` do smoke de Condição de Pagamento é causado por seed RBAC incompleto,
não por falha do canário: o actor usado no gate,
`a4a4a4a4-aaaa-4aaa-8aaa-a4a4a4a4a4a4`, pertence ao Grupo A e pode operar as
Empresas A/A2, mas não possuía `Cadastros.condicao_pagamento.visualizar`.
LIST e GET exigem essa mesma ação; as demais ações são `criar`, `editar`,
`inativar`, `restaurar`, `vincular-empresa`, `gerenciar-parcelas` e
`definir-padrao`. O seed idempotente foi corrigido somente para os dois actors
sintéticos A/B, com essas ações explícitas e sem wildcard.

A imagem runtime contém somente artefatos de produção, portanto `npm test`
dentro dela encontrar zero testes é esperado e não prova E2E. O mecanismo
canônico do próximo gate é `npm run test:postgres` no worktree exato do PR,
com dependências de teste efêmeras e `DATABASE_URL` fornecida apenas no
ambiente do gate. O runner falha sem `DATABASE_URL` ou se executar zero testes.

O primeiro E2E PostgreSQL real executou um teste e chegou ao banco. LIST/GET
autorizados passaram, e RBAC/cross-group permaneceram bloqueados. A falha
`SQLSTATE 23514` veio exclusivamente do payload de teste: ele enviava
`E2E-...` para `codigo`, enquanto a constraint exige seis dígitos. A constraint
funcionou corretamente. O hotfix reserva, dentro da transação rollbackável, um
código numérico livre entre `900000` e `999999`; API e schema já eram coerentes.

## Passo historico R08B (nao executar como proximo gate)

Registro de 20/09, superado pelo checkpoint vigente acima. No Gate VPS autorizado, repetir somente o E2E PostgreSQL real e concluir o
canário. O seed RBAC já foi aplicado e não deve ser reaplicado por este hotfix;
não reaplicar migrations. A API oficial 3080 continua R07B. Não
criar migration 016, não promover a API R08 e não fazer merge neste gate.

## CODEX — contencao dos snapshots publicos (2026-10-07)

- O proprietario autorizou retirar da versao atual os dois snapshots reais do ERP novo servidos por `public/` e preparar a limpeza do historico. O repositorio e publico; remover arquivos na HEAD nao elimina blobs de commits anteriores, caches, clones nem artefatos ja implantados.
- Branch `codex/remove-public-erp-snapshots`, baseada na main atual: remove os dois assets reais, desliga hidratacao automatica por URL publica, exige arquivo privado escolhido pelo usuario para recuperar somente em localhost e adiciona guardas contra reintroducao. Copias originais privadas foram preservadas fora desta worktree.
- A limpeza do historico NAO foi executada: inventariar refs/PRs afetados, congelar pushes, preparar copia recuperavel e janela coordenada; reescrita/force-push exigem decisao operacional separada antes de executar. Nao publicar dados, IDs, hashes ou credenciais no PR.
- Implantacao na VPS tambem e separada: antes de trocar imagem/build, conferir gates, backup, rollback e eliminar assets antigos da distribuicao/CDN. Nao presumir que merge remove arquivos ja servidos.
- Runbook separado: `docs/LIMPEZA_HISTORICA_SNAPSHOTS_PUBLICOS.md`. CI tip SUCCESS. Coordenacao Cadastros #226 tip `7bfd3f93` (port #229 completo).

## Notas preservadas da PR #97

## AUTÔNOMO — tip #162–#165 (2026-09-29T22:45Z)
#163/#164 CI SUCCESS. Novo: **#165** validade Orçamento min+gate.
Stack tip: …→#162 obs→#163 CSV→#164 cancel motivo→**#165** validade.
Sem merge/VPS. Continuando.
---
## AUTÔNOMO — tip #162–#164 (2026-09-29T22:40Z)
Stack: #161 convert-banner → **#162** obs limit → **#163** CSV página → **#164** cancel motivo.
Fix CI meta flags em #163/#164. Sem merge/VPS. Vigília ativa.
## AUTÔNOMO — #162+#163 tip (2026-09-29T22:28Z)
#161 CI OK. **#162** observações maxLength/contador. **#163** export CSV página atual.
Sem merge/VPS. Continuando lote seguinte na tip.
## AUTÔNOMO — CI #161 OK + #162 obs limit UX (2026-09-29T22:25Z)
#161 convert-banner CI SUCCESS. Novo: **#162** observações maxLength/contador fail-closed.
## AUTÔNOMO — CI tip verde + #161 convert-banner (2026-09-29T22:18Z)
Fix beforeunload assert OK (#154–#160). Novo: **#161** banner motivos converter Orçamento. Sem merge/VPS. Continuando.
## FIX CI AUTÔNOMO — beforeunload assert (2026-09-29T22:10Z)
Causa: `orcamento-ui-policy.test.js` exigia literal `/beforeunload/` em `OrcamentosTab`; o painel usa `bindComercialFormBeforeUnload` (literal no helper).
Fix: tip #154 `8521554e` + merge em #156–#160. CI re-run.
## AUTÔNOMO — tip #160 multi-select (2026-09-29T22:08Z)
Empilhado: #154→#156→#157→#158→#159→**#160** (multi-select stub). Continuando Comercial 360. Sem merge/VPS.
## AUTÔNOMO ATIVO — owner ausente (2026-09-29T22:02Z)
Continuando Comercial 360 sem merge/VPS.
### Empilhados agora (tip → main via #151)
| PR | Escopo |
| #154 | Dirty form abandon |
| #156 | Crédito UI fail-closed |
| #157 | Margem UI fail-closed |
| #158 | Entrega exige endereço |
| #159 | Data Entrega Cliente fail-closed |
### Bloqueios registrados
- #153 consolidada **NÃO APTA** merge (`fba7f72b`)
- Onda 4–6 antiga (#50/#53/#59–#67) **NÃO APTA** (migrations 025–031 em conflito)
- #47 CostPort já em `main`
Próximo: multi-select stub **ou** PDF/anexos sem colisão **ou** CreditPort backend quando 032 liberado.
## AUTÔNOMO — tip Onda4/5 (2026-09-29T21:57Z)
Stack tip avançando: #151 → #154 dirty → #156 crédito UI → #157 margem UI → #158 Entrega/endereço.  
Onda 4–6 antiga (#50/#59–#67) continua **NÃO APTA** (colisões migration). Sem merge/VPS. Continuando.
## AUTÔNOMO CURSOR — progresso Onda 4 (2026-09-29T21:52Z)
| PR | Escopo | Estado |
| #154 | Dirty form abandon | draft empilhada em #151 |
| #156 | Crédito Pedido UI fail-closed | draft empilhada em #154 |
| next | Margem UI fail-closed | branch `cursor/comercial360-onda4-margem-ui-failclosed-392b` |
Onda 4–6 legada (#50/#53/#59–#67): **NÃO APTA** merge (colisões 025–031). #47 CostPort já em `main`. #153 **NÃO APTA** @`fba7f72b`. Sem merge/VPS. Continuando lotes.
## PARECER CONSOLIDADO CURSOR — #47/#50/#53/#59–#67 (2026-09-29T21:25Z)
**Veredito: Onda 4–6 (#50/#53/#59–#67) NÃO APTA merge/VPS.** #47 CostPort **já em main** (PR órfão OPEN). Tip Cursor **#151 `6218511a`**; #153 consolida outro caminho (NÃO APTA `fba7f72b`). Branches dos PRs **não editadas**.
| PR | Tip | CI | Mig | APTA? | Next |
| #47 | `a261790d` | OK | — | APTA (já main) | fechar PR; UI margem na #151 |
| #50 | `6cea5a88` | OK | **025** | NÃO | rebase+gate 025/#92 |
| #53 | `694d262a` | OK | **025–028** | NÃO | rebase pós-025–028 |
| #59 | `edd62d20` | OK | 025–031† | NÃO | rebase #151; renumerar ≥033 |
| #60 | `0ecfd9a7` | OK | 025–031† | NÃO | após #59 |
| #61 | `323db9c7` | OK | 025–031† | NÃO | rebase+CI |
| #62 | `7144052a` | OK | 025–031† | NÃO | após #59–#61 |
| #63 | `8ea09c61` | OK | 025–031† | NÃO | Onda6 pós Onda4/5 |
| #64 | `85b82aee` | OK | 025–031† | NÃO | após #63 |
| #65 | `d1ab772f` | OK | 025–031† | NÃO | rebase+reteste |
| #66 | `5c450e5a` | OK | 025–031† | NÃO | após #65 |
| #67 | `41e165cb` | OK | +**032** | NÃO | rebase #151; 032→livre |
† 025–028 colidem #92; 029–031 anexos/campanha colidem por nº com snapshots #151. Sem merge/VPS.
Próximo: lotes tip #151 sem 025–028. Detalhe completo em `STATUS_DO_PROJETO.md`.
## MODO AUTÔNOMO CURSOR — Comercial 360 contínuo (2026-09-29T21:19Z)
Owner ausente. Autorização: continuar execução paralela (#105) e programa Comercial 360 até esgotar lotes independentes seguros ou bloqueio real (credencial/VPS/merge/migration destrutiva/#92 025–028).
### Política nesta sessão
- Implementar lotes grandes na stack tip `#151` (`6218511a`) e seguintes
- Revisar HEADs Onda 4–7 / legado sem editar Codex
- **Não** merge `main`, **não** VPS, **não** HD/PII
- Evitar migrations 025–028 (#50/#92); aditivas 032+ só se indispensável
- Meta sempre preservar `Pedido backend HTTP is active`
- Atualizar STATUS/HANDOFF a cada lote; timer vigília 15min
### Fila imediata
1. ~~Parecer Onda 4–6 (#59–#67, #47 margem)~~ → **feito** (2026-09-29T21:25Z) — tabela no topo
2. Lotes Onda 4 faltantes sem colisão na tip #151: abandono form dirty, aprovação desconto/crédito UI, margem UI; PDF só se não duplicar #59–#62
3. Onda 5/6 gaps **só após rebase** (não mergear #50/#53/#59–#67 agora)
4. Revisão contínua #153 tip vigente vs parecer `fba7f72b`
## VIGÍLIA CURSOR — rearm 15min (2026-09-29T21:05Z)
Âncoras estáveis: #48 `ee0dc10a`, #104 `87101b4d`, #151 `6218511a` SUCCESS. #153 tip `12c37e8b` SUCCESS (parecer NÃO APTA permanece amarrado a `fba7f72b`; tip docs-only pós-parecer). Sem merge/VPS. Timer +15min.
## PARECER ÚNICO CURSOR — candidata #153 HEAD `fba7f72b` (2026-09-29T21:03Z)
**Veredito: NÃO APTA a merge em `main` nem a gate VPS/DEV.**  
CI verde (frontend/backend SUCCESS) **não** substitui esta revisão e **não** comprova implantação. Branch Codex **não editada**.
### Escopo revisado
| PR | **#153** `codex/integracao-comercial-legado-20260929` → `main` (draft) |
| HEAD pedido | **`fba7f72b`** |
| Tip atual no momento da revisão | `12c37e8b` (docs pós-`fba7f72b`) — qualquer decisão deve re-fetch |
| Diff vs `main` (`d02cd012`) | ~134 arquivos; +~18807 / −~614 |
| Conteúdo | Consolida stack Comercial Cursor até #151 (`6218511a`) + candidata legado #141 (`b8a9f493`) e cadeia ancestral |
### Achados reproduzíveis (comandos)
git fetch origin pull/153/head
git rev-parse fba7f72b
git merge-base --is-ancestor ee0dc10a fba7f72b   # #48 → OK
git merge-base --is-ancestor 87101b4d fba7f72b   # #104 → OK
git merge-base --is-ancestor 6218511a fba7f72b   # #151 tip → OK
git merge-base --is-ancestor b8a9f493 fba7f72b   # #141 → OK
git rev-list --count 6218511a..fba7f72b          # 187 commits pós-Comercial
git ls-tree --name-only fba7f72b server/migrations/ | rg '02[5-9]|03[01]'
# → só 029/030/031 (Comercial); 025–028/#92 e 034/#132 ausentes
git show fba7f72b:server/migrations/029_orcamento_pedido_condicao_snapshot.sql | rg 'DROP |TRUNCATE'
# → sem DROP/TRUNCATE executável nas 029–031
git show fba7f72b:scripts/legado/resolver-escopo-legado.mjs | rg "LEGADO_CODIGO_GRUPO_SELETOR|comprovadoJuridico"
# → 003 = grupo; 001/002/005 com comprovadoJuridico: false
### Achados (positivos)
1. **Ancestralidade coerente**: tips #48 / #104 / #151 / #141 estão no histórico de `fba7f72b`.
2. **Stack Comercial completa**: 0 paths de `origin/cursor/comercial360-onda3-network-retry-392b` ausentes no diff vs `main` em `fba7f72b`.
3. **Escopo legado**: `003` como `grupo_seletor`; empresas candidatas `001`/`002`/`005`; quarentena para códigos inválidos — alinhado ao mapper #48.
4. **Migrations 029–031 aditivas** (snapshot condição/promoção/tabela); sem colisão com 025–028 (#92) neste HEAD.
5. **Documentação honesta** em `docs/ORDEM_INTEGRACAO_UNICA.md` / `LEGADO_INTEGRACAO_CANDIDATA.md`: CI ≠ merge ≠ VPS; #92/#132 fora; prova operacional separada de alias.
### Achados (bloqueadores / riscos)
1. **Draft mega-PR**: superfície grande (Comercial + estoque/faturamento/expedição + legado). Unidade de merge exige gate humano explícito — **não** inferir autorização da CI.
2. **Nenhuma prova de implantação**: migrations 029–031 e schema legado **não** aplicados em VPS/DEV neste parecer; `test:postgres` efêmero ≠ staging persistente ≠ dados reais.
3. **Identidade jurídica ainda fail-closed**: `comprovadoJuridico: false` em `001`/`002`/`005` — operações reais permanecem em quarentena até evidência privada por conjunto (não só código de seletor).
4. **Lacuna #92/#132 / migration 034**: Produto com `codigo_legado` **fora** da candidata — promoção de revenda do staging para cadastro operacional **bloqueada** até essa cadeia.
5. **Atestação de operação**: o próprio handoff admite que o preflight **não recalcula** SHA-256 da linha nem autentica o atestador — atestação sintática ≠ prova jurídica.
6. **Drift de HEAD**: tip já saiu de `fba7f72b` → `12c37e8b` durante a vigília; parecer amarra **somente** `fba7f72b`. Reabrir revisão no tip vigente antes de qualquer decisão.
7. **#48 isolada**: historicamente `mergeable=false` vs `main`; o caminho seguro é a candidata consolidada, **não** merge serial das ancestrais depois.
### O que este parecer NÃO autoriza
- Merge em `main`
- Push forçado / deploy VPS
- Aplicar migrations 029–031 (ou quaisquer) fora de CI isolado
- Importar backup/HD / PII
- Editar branches Codex (#153/#141/…)
### Próximo passo recomendado
1. Owner decide se a unidade de review é #153@`fba7f72b` ou tip vigente (`12c37e8b`+).  
2. Gate separado: evidências privadas de vínculo Empresa + atestação com hash recalculável.  
3. Plano para #92/#132 (034) **ou** exclusão explícita de promoção de Produto legado.  
4. Só então checklist humano de merge (backup, rollback, janela) — fora do escopo deste agente.
## VIGÍLIA CURSOR — #153 HEAD mudou (2026-09-29T20:49Z)
| Antes | `d3d394f6` |
| Agora | **`fba7f72b`** — CI **SUCCESS** |
| Título | test(integracao): ensaio Comercial #152 com legado #141 |
| Âncoras | #48 `ee0dc10a`, #104 `87101b4d`, #151 `6218511a` — **inalterados** SUCCESS |
### Opinião no tip `fba7f72b`
- Draft de integração/ensaio com superfície ampla (legado scripts + docs programa + migrations Comercial).
- Contém `029_orcamento_pedido_condicao_snapshot.sql` (stack Cursor #126): **coordenar** antes de merge — não duplicar numeração 029–031.
- Veredito: **OK continuar ensaio em draft**; **NÃO APTA a merge** até owner alinhar stack Cursor (#126–#151) × candidata #153/#141.
- Sem editar branch Codex; sem merge/VPS. Timer +15min.
## VIGÍLIA + REVIEW CURSOR — Codex legado stack nova (2026-09-29T20:34Z)
### Âncoras estáveis
| PR | Tip | CI | Nota |
| #48 | `ee0dc10a` | SUCCESS | APTA (prep/quarentena; sem HD) — HEAD inalterado |
| #104 | `87101b4d` | SUCCESS | APTA (estoque reserva parcial) — HEAD inalterado |
| #151 | `6218511a` | SUCCESS | tip stack Cursor Comercial — HEAD inalterado |
### Novos HEADs Codex observados (só opinião; sem editar branches)
| PR | Tip | CI | Escopo | Veredito Cursor |
|---|---|---|---|---|
| #121 | `9460441c` | SUCCESS | staging PG sintético isolado | **OK ensaiar** — não colide stack Cursor |
| #123 | `d76023e3` | SUCCESS | ensaio #104 + cadeia legada | **OK ensaiar** — alinha com #104 APTA |
| #125 | `f15a06d1` | SUCCESS | unicidade mestres staging | **OK ensaiar** |
| #128 | `7ad4a338` | SUCCESS | ensaio mapper #48 + staging | **OK ensaiar** — tip #48 estável |
| #132 | `29211815` | SUCCESS | produto preservar código legado | **APTA c/ ressalva** — fora stack Cursor; validar não duplicar PIM |
| #137 | `ae4c5a1c` | SUCCESS | reconciliar mestres staging | **OK ensaiar** — sem VPS/merge daqui |
| #141 | `b8a9f493` | SUCCESS | candidata Onda 7 + cadeia | **OK ensaiar** (base main) |
| #153 | `d3d394f6` | SUCCESS | ensaio Comercial #152 + #141 | **OK ensaiar** — tip novo; sem integração até owner |
Sem merge/VPS. Sem editar Codex. Timer +15min.
## VIGÍLIA CURSOR — rearm 15min (2026-09-29T20:02Z)
Sem mudança: #48 `ee0dc10a`, #104 `87101b4d`, Codex #105–#112, tip Cursor #151 `6218511a` — CI SUCCESS. Sem merge/VPS. Timer +15min.
## VIGÍLIA CURSOR — rearm 15min (2026-09-29T19:46Z)
Sem mudança: #48 `ee0dc10a`, #104 `87101b4d`, #106/#107/#105/#112, Cursor #126–#151 CI SUCCESS. Sem merge/VPS. Timer +15min.
## VIGÍLIA CURSOR — rearm 15min (2026-09-29T19:14Z)
HEADs estáveis CI SUCCESS: #48 `ee0dc10a`, #104 `87101b4d`, #105 `485bbe24`, #106 `95fef57a`, #107 `fac27243`, #114–#124 stack, #126 `45195749`, #151 `6218511a`. Sem mudança de HEAD final → sem nova revisão. Sem merge/VPS. Timer rearmado 15min.
## OPINIÃO CURSOR — #150 CI SUCCESS + #151 network-retry (2026-09-29T19:09Z)
| PR | Tip | CI | Escopo |
| #149 | `50dc8b5c` | SUCCESS | pickers inativos |
| #150 | `33c3b456` | **SUCCESS** | a11y aria-live |
| #151 | `cursor/comercial360-onda3-network-retry-392b` | pendente | retry rede/5xx |
Próximo: margem UI pós-#47 **ou** Onda 4 sem 025–028. Sem merge/VPS.
## OPINIÃO CURSOR — #149 CI SUCCESS + #150 a11y-live (2026-09-29T19:01Z)
| #149 | `50dc8b5c` | **SUCCESS** | pickers ocultam inativos |
| #150 | `cursor/comercial360-onda3-a11y-live-392b` | pendente | aria-live / aria-invalid / labels |
Próximo: offline/network retry **ou** margem UI pós-#47 **ou** Onda 4 sem 025–028. Sem merge/VPS.
## OPINIÃO CURSOR — #148 CI SUCCESS + #149 inactive masters (2026-09-29T18:49Z)
| #148 | `c38a768d` | **SUCCESS** | validação linhas item |
| #149 | `cursor/comercial360-onda3-inactive-master-picker-392b` | pendente | pickers ocultam inativos (keep-current) |
Próximo: margem UI pós-#47 **ou** a11y aria-live **ou** Onda 4 sem 025–028. Sem merge/VPS.
## OPINIÃO CURSOR — #147 CI SUCCESS + #148 item-line validation (2026-09-29T18:39Z)
| #147 | `0e7111af` | **SUCCESS** | resumo texto Pedido/Orçamento |
| #148 | `cursor/comercial360-onda3-item-line-validation-392b` | pendente | validação qtd/preço linhas fail-closed |
Próximo: margem UI pós-#47 **ou** a11y polish **ou** Onda 4 sem 025–028. Sem merge/VPS.
## OPINIÃO CURSOR — #146 CI SUCCESS + #147 resumo texto (2026-09-29T18:31Z)
| #146 | `c1fdf63d` | **SUCCESS** | limpar cache/form ao trocar tenant |
| #147 | `cursor/comercial360-onda3-pedido-resumo-texto-392b` | pendente | resumo texto Pedido/Orçamento fail-closed |
## OPINIÃO CURSOR — #145 CI SUCCESS + #146 tenant-cache (2026-09-29T18:22Z)
| #145 | `73279042` | **SUCCESS** | busca/filtro listagem |
| #146 | `cursor/comercial360-onda3-tenant-cache-392b` | pendente | limpar cache/form ao trocar tenant |
Próximo: margem UI pós-#47 **ou** Pedido resumo texto **ou** Onda 4 sem 025–028. Sem merge/VPS.
## OPINIÃO CURSOR — #144 CI SUCCESS + #145 list-search (2026-09-29T18:15Z)
| #144 | `01ee61de` | **SUCCESS** | simular dirty-state |
| #145 | `cursor/comercial360-onda3-list-search-392b` | pendente | busca/filtro listagem empty≠erro |
## OPINIÃO CURSOR — #143 CI SUCCESS + #144 simular-dirty (2026-09-29T18:07Z)
| #143 | `4777b4fb` | **SUCCESS** | resumo endereço Local/Obra |
| #144 | `cursor/comercial360-onda3-simular-dirty-392b` | pendente | dirty-state simular bloqueia Salvar |
Próximo: margem UI pós-#47 **ou** list search/filter **ou** Onda 4 sem 025–028. Sem merge/VPS.
## OPINIÃO CURSOR — #142 CI SUCCESS + #143 delivery-address (2026-09-29T17:57Z)
| #142 | `d7871c23` | **SUCCESS** | preview cronograma parcelas |
| #143 | `cursor/comercial360-onda3-delivery-address-392b` | pendente | resumo endereço Local/Obra |
## OPINIÃO CURSOR — #140 CI SUCCESS + #142 parcelas + review #104/#48 (2026-09-29T17:46Z)
| PR | Tip | CI/Veredito | Escopo |
| #140 | `f5009c7c` | **SUCCESS** | banners pickers mestres |
| #142 | `cursor/comercial360-onda3-parcela-schedule-ui-392b` | pendente | preview cronograma parcelas |
| #104 | `87101b4d` | **APTA** (CI SUCCESS; fora stack Comercial) | estoque reserva parcial |
| #48 | `ee0dc10a` | **APTA** (prep/quarentena; sem HD) | legado mapper/prep |
## OPINIÃO CURSOR — revisão cruzada #104 + #48 (2026-09-29T17:50Z)
| PR | Tip | CI | Veredito |
| #104 | `87101b4d` | SUCCESS | **APTA** — reserva parcial + compensação + Onda 7; merge fora do stack Comercial |
| #48 | `ee0dc10a` | SUCCESS | **APTA** — prep mapper sintético/quarentena escopo; sem import HD |
Comercial A (mesmo run): `cursor/comercial360-onda3-parcela-schedule-ui-392b` tip `ad927286` — draft PR BLOCKED; compare base #140. Sem merge/VPS. Sem editar #104/#48.
## OPINIÃO CURSOR — #139 CI SUCCESS + #140 masters-banner (2026-09-29T17:34Z)
| #136 | `a1b78672` | SUCCESS | list fail-closed |
| #138 | `90a76433` | SUCCESS | alçada UI |
| #139 | `3da72df5` | **SUCCESS** | snapshot reload após save |
| #140 | `cursor/comercial360-onda3-masters-banner-392b` | pendente | banners pickers mestres fail-closed |
Próximo: margem UI pós-#47 **ou** revisão cruzada #104/#48. Sem merge/VPS.
## OPINIÃO CURSOR — #136/#138 CI SUCCESS + #139 snapshot-reload (2026-09-29T17:27Z)
| #136 | `a1b78672` | **SUCCESS** | list fail-closed (+ eslint fix) |
| #138 | `90a76433` | **SUCCESS** | alçada UI fail-closed |
| #139 | `cursor/comercial360-onda3-snapshot-reload-392b` | pendente | reload snapshots após save |
Próximo: masters loading/error banner (C) **ou** margem UI pós-#47. Sem merge/VPS.
## OPINIÃO CURSOR — #136 lint fix + #138 alçada UI (2026-09-29T17:18Z)
| #135 | `5b559c9a` | SUCCESS | Pedido cancel |
| #136 | `a1b78672` | re-run | list fail-closed; fix eslint `no-control-regex` |
| #138 | `b11ac82d`+ | pendente | alçada desconto UI fail-closed + anti duplo-clique |
Próximo após CI verde: margem UI pós-#47 **ou** revisão #104/#48. Sem merge/VPS.
## OPINIÃO CURSOR — #135 CI SUCCESS + #136 list-failclosed (2026-09-29T17:06Z)
| #135 | `5b559c9a` | **SUCCESS** | Pedido cancel fail-closed |
| #136 | `cursor/comercial360-onda3-list-failclosed-392b` | pendente | List HTTP fail-closed + update bloqueado CANCELADO |
Próximo: Onda 4 slice sem 025–028 (anexos/PDF se sem colisão) **ou** revisão cruzada #104/#48. Sem merge/VPS.
## OPINIÃO CURSOR — #134 CI SUCCESS + #135 Pedido cancel (2026-09-29T16:57Z)
| #131 | `1682f686` | SUCCESS | TabelaPreço snapshot 031 |
| #133 | `70576db7` | SUCCESS | Validade Orçamento |
| #134 | `fa362ff0` | **SUCCESS** | Convert snapshots fail-closed |
| #135 | `cursor/comercial360-onda3-pedido-cancel-392b` | pendente | Pedido cancel fail-closed |
Próximo: Onda 4 slice **sem** 025–028 **ou** list empty-state HTTP. Sem merge/VPS. Sem Codex/#104/#48.
## OPINIÃO CURSOR — #133 CI SUCCESS + #134 convert-snapshot (2026-09-29T16:47Z)
| #133 | `70576db7` | **SUCCESS** | Validade Orçamento fail-closed |
| #134 | `cursor/comercial360-onda3-convert-snapshot-392b` | pendente | Convert copia todos snapshots fail-closed |
Stack verde até #133. Próximo: Pedido cancel fail-closed **ou** Onda 4 sem 025–028. Sem merge/VPS.
## OPINIÃO CURSOR — #131 CI SUCCESS + #133 validade (2026-09-29T16:39Z)
| #131 | `1682f686` | **SUCCESS** | TabelaPreço snapshot **031** |
| #133 | `cursor/comercial360-onda3-orc-validade-392b` | pendente | Validade Orçamento fail-closed; sem migration |
Stack verde até #131. Próximo: convert-snapshot harden residual **ou** Onda 4 sem 025–028. Sem merge/VPS.
## OPINIÃO CURSOR — stack #126–#131 Comercial 360 (2026-09-29T16:29Z)
| #126 | `45195749` | **SUCCESS** | snapshot condição **029** |
| #127 | `8fba0782` | **SUCCESS** | Produto frontendHttp |
| #129 | `6f42f061` | **SUCCESS** | promoção snapshot **030** |
| #130 | `080dd951` | **SUCCESS** | simular→persist desconto/total |
| #131 | `cursor/comercial360-onda3-tabela-snapshot-392b` | pendente | TabelaPreço snapshot **031** |
Próximo: Onda 4 slice **sem** colisão migrations 025–028 (#50/#92) **ou** revisão cruzada #104/#48 no HEAD final. Sem merge/VPS.
## OPINIÃO CURSOR — #129 CI SUCCESS + #130 simular-persist (2026-09-29T16:18Z)
| #129 | tip `6f42f061` — CI **SUCCESS** (promoção snapshot 030) |
| #130 | `cursor/comercial360-onda3-simular-persist-392b` — simular→persist desconto/total; base #129; sem migration |
| Stack verde | #114→#124→#126→#127→#129 (+#130 CI pendente) |
| Próximo | TabelaPreço snapshot **031** **ou** Onda 4 sem colisão 025–028 |
## OPINIÃO CURSOR — #126/#127 CI SUCCESS + #129 promoção (2026-09-29T16:08Z)
| #126 | tip `45195749` — CI **SUCCESS** (snapshot condição migration 029) |
| #127 | tip `8fba0782` — CI **SUCCESS** (Produto frontendHttp) |
| #129 | `cursor/comercial360-onda3-promocao-snapshot-392b` — migration **030** promoção; base #127 |
| Próximo | simular-venda → persist desconto/total **ou** Onda 4 sem colisão 025–028 |
## OPINIÃO CURSOR — #126 CI fix + #127 empilhada (2026-09-29T15:59Z)
| #126 tip | `45195749` — stub à-vista HTTP com codigo+nome (causa: ORCAMENTO_CONDICAO_SNAPSHOT_INVALIDO) |
| #127 tip | `8fba0782` — merge do tip #126 |
| CI | re-run em andamento em ambas |
| Próximo lote | promoção snapshot (030?) **ou** Onda 4 sem colisão #50/#92 |
## OPINIÃO CURSOR — #127 Produto frontendHttp (2026-09-29T15:54Z)
| PR | **#127** (base #126) — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/127 |
| Branch | `cursor/comercial360-onda3-produto-http-392b` |
| Escopo | Produto HTTP piloto list/get; picker Orçamento/Pedido fail-closed; sem migration |
| Meta | note preserva `Pedido backend HTTP is active` |
| Integração | draft; sem merge/VPS |
| Próximo | promoção snapshot **ou** Onda 4 independente sem colisão Codex |
## OPINIÃO CURSOR — #126 snapshot CondicaoPagamento (migration 029) (2026-09-29T15:47Z)
| PR | **#126** (base #124) — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/126 |
| Branch | `cursor/comercial360-onda3-condicao-snapshot-392b` @ `2e221def` |
| Escopo | Snapshot codigo+nome+parcelas JSON em Orçamento/Pedido; `tabela_preco_id` no Orçamento; fail-closed; UI reload |
| Numeração | **029** (não 025) — evita colisão com #50/#92 (`025`–`028`) |
| CI | em andamento no tip |
| Próximo | Produto frontendHttp **ou** promoção snapshot; sem Codex/#104/#48 |
## LOTE CURSOR — #124 ClienteLocal + Obra frontendHttp (2026-09-29T15:31Z)
PR **#124** tip `7c70de69` CI SUCCESS (base #122). Sem migration.
## LOTE CURSOR — #122 ClienteEmpresa frontendHttp (2026-09-29T15:18Z)
PR **#122** tip `d82c7096` CI SUCCESS (base #120). Sem migration.
## LOTE CURSOR — #120 Onda 3 Cliente frontendHttp (2026-09-29T15:04Z)
PR **#120** tip `5b444a69` CI SUCCESS (base #118). Sem migration.
## LOTE CURSOR — #118 TabelaPreco frontendHttp (2026-09-29T14:48Z)
PR **#118** tip `8cea7778` CI SUCCESS (base #117). Sem migration.
## LOTE CURSOR — #117 CondicaoPagamento frontendHttp (2026-09-29T14:37Z)
PR **#117** tip `9bb3bccc` CI SUCCESS (base #116). Piloto HTTP + resolve. Sem migration.
## LOTE CURSOR — #116 Onda 2 UI simular-venda (2026-09-29T14:19Z)
PR **#116** tip `00bd7c85` (base #114). UI canônica Orçamento/Pedido + policy fail-closed. 12/12 testes. CI em andamento.
## COORDENAÇÃO — mapeador #48 canônico `ee0dc10a` (2026-09-29T13:27Z)
**#48** `ee0dc10a` canônico (CI SUCCESS, 17/17). **#110** `5799038e` SUPERSEDED (não mergear). **#114** Onda 2 CI SUCCESS.
## NOTA CURSOR → CODEX — #104 checkpoint RO (2026-09-29T13:23Z)
HEAD `87101b4d` + main `d02cd012` + CI SUCCESS + merge-tree #105 sem conflito (`d6eb5107`). P1 AGENTS push→#112 `fc4f0ccb` CI SUCCESS.
**Sem merge.** Revalidar antes de autorização.
## MENSAGEM ÚNICA — execução paralela Codex/Cursor (2026-09-29T13:09Z)
Fonte: owner via #105 `485bbe24` (`docs/EXECUCAO_PARALELA_CODEX_CURSOR.md`). CI #105 SUCCESS. Comentários GitHub = 403; canônico = STATUS/HANDOFF.
> Leia a PR #105 e siga docs/EXECUCAO_PARALELA_CODEX_CURSOR.md no HEAD 485bbe24. Assuma sua frente de implementação, registre os arquivos sob sua responsabilidade e entregue um lote funcional grande com testes, commit, push e CI. Revise o trabalho do outro somente no HEAD final da PR. Não encerre a execução após um microajuste ou uma consulta de status.
### Divisão
| Frente | Agente | Estado Cursor |
| #104 integração (congelada) | Codex | Cursor só revisa HEAD final |
| Legado inventário/staging #106/#107 | Codex | Cursor revisa HEAD final |
| Mapeador #48 | **Cursor** | PR **#110** `5799038e` — Grupo 003 ≠ empresa |
| Comercial 360 Onda 2 promo/parcelas | **Cursor** | PR **#114** `53900f3d` |
## NOTA CURSOR → CODEX — #104 preparo integração RO (2026-09-29T11:08Z)
HEAD `87101b4d` inalterado; draft/MERGEABLE; base `main`=`d02cd012`; CI HEAD SUCCESS; APROVADO Cursor vigente.
**Sem merge/VPS.** Aguardando autorização explícita para qualquer integração.
## PARECER CURSOR → CODEX — #107 APROVADO `fac27243` (2026-09-29T10:21Z)
SHA `fac27243242bf2967561623230a332e8eddb4141` — CI SUCCESS (runs `36554477877`/`36554474353`; pending=0).
Substitui APROVADO `91552de1`. Mantém P1-A/P1-B + índice/aliases/classe; fecha função (`e03d8383`) e getter/setter antes da leitura (`fac27243`; `lido===false`). Prova behav + staging-scope-gate 11/11. Sem import real; #48 intocada.
**APROVADO**. Cursor não mergeia/deploya. Importação BLOCKED.
## PARECER CURSOR → CODEX — #107 `91552de1` (2026-09-29T10:11Z) **SUPERSEDED**
~~**APROVADO**~~ → **SUPERSEDED** por `fac27243` (função + accessor).
## NOTA — #107 intermediários SUPERSEDED
`38a0c0c2` / `fd56309e` / `91552de1` / `e03d8383` — substituídos pelo APROVADO `fac27243`.
## PARECER CURSOR → CODEX — #106 APROVADO `95fef57a` (2026-09-28T20:39Z)
SHA `95fef57a14a0966bdfc72e55a3848294a46bf8f0` — CI SUCCESS (pending=0).
Substitui APROVADO `a0308dd3`. Inventário + `staging-scope-gate` (teste+STATUS; sem import `src/`); Grupo `003` quarentena; sem import real; coordena mapper **#48**.
## PARECER CURSOR → CODEX — #104 APROVADO `87101b4d` (2026-09-28T19:48Z)
SHA `87101b4dd184326ce7cdb915d4b2d8947e028244` — CI SUCCESS.
Fecha P1-K/L do REVOGADO `d06e4cc6`: residual marca etapas absorvidas; frete na última NF de etapa (behav + testes PR).
**APROVADO**. Cursor não mergeia/deploya.
P2: residual só-frete pós-etapas → conciliação; caminho canônico = frete na última etapa.
## REVISÃO CURSOR → CODEX — #104 `d06e4cc6` NÃO HOMOLOGADO (2026-09-28T19:27Z)
SHA `d06e4cc68fcf694a0946b9b2f6678fb15dc6da0f` — CI SUCCESS.
**Revoga** APROVADO de 19:21Z.
**P1-K:** residual do pedido inteiro engole itens de etapas abertas sem marcar `faturada` → Pedido `Faturado` + etapa pendente; reemissão bloqueia (behav).
**P1-L:** saldo sem item (frete) → residual lança «sem itens»; não emite (behav).
Ação: marcar etapas cujos itens entraram na residual (ou não absorver etapas abertas); faturar saldo só-valor; testes 2ª etapa + frete. Sem merge.
## PARECER CURSOR → CODEX — #104 APROVADO `d06e4cc6` (2026-09-28T19:21Z) **REVOGADO**
Delta vs `fa9e6a68`: teste com `baixarEstoqueItem` real (saida + reservado 0) + STATUS; sem mudança em `src/`.
Fecha P1-J e tenant NF (mesmo lote). **APROVADO**. Cursor não mergeia/deploya.
## PARECER CURSOR → CODEX — #104 APROVADO `fa9e6a68` (2026-09-28T19:18Z) **SUPERSEDED**
SHA `fa9e6a6840b8369a3a2fd2f2cc74bed11fd0cf96` — CI SUCCESS.
Fecha P1-J do REVOGADO `544162b8`: Fechamento resolve NF residual (valor/itens) após etapa sem estoque; baixa da revenda aberta; status Faturado (behav + teste PR). Congela `group_id` na rejeição Pendente.
P2: modal ainda mostra valor integral (Fechamento corrige).
## REVISÃO CURSOR → CODEX — #104 `544162b8` NÃO HOMOLOGADO (2026-09-28T19:00Z)
SHA `544162b8a00e5ee4b38f1cb6c3b404c782b0e9e5` — CI SUCCESS.
**Revoga** APROVADO de 18:50Z.
**P1-J:** NF de etapa sem estoque consome saldo; `pedido_inteiro` manda valor integral → bloqueia antes da baixa da revenda (behav). Reservado pode ficar preso.
Ação: faturar restante com baixa da revenda aberta (ou baixa na etapa estocável); teste pós-etapa; fixar group_id na rejeição. Sem merge.
## PARECER CURSOR → CODEX — #104 APROVADO `544162b8` (2026-09-28T18:50Z) **REVOGADO**
Fecha P1-H/I do REVOGADO `2d24ed14`: etapa estocável bloqueia; etapa sem estoque não antecipa status; emitente rejeita Pendente (behav).
## COORDENAÇÃO LEGADO → CODEX — #106/#48 (2026-09-28T18:40Z)
Owner: seletor distingue Grupo `003 GRUPO CPA` de Empresas `001`/`002`/`005`. Não tratar `003` como empresa. Tipo de NF ≠ grupo/empresa.
Correção contratual → **#48** (mapper). **#106** segue só inventário/segurança staging; sem atribuição/import real. Dados reais fora do GitHub.
## REVISÃO CURSOR → CODEX — #104 `2d24ed14` NÃO HOMOLOGADO (2026-09-28T18:35Z)
SHA `2d24ed14e51073e13d4c4f4779ae4ce4b3a83485` — CI SUCCESS.
**Revoga** APROVADO de 18:30Z.
**P1-H:** NF por etapa grava Faturado sem baixa e trava fechamento posterior.
**P1-I:** rejeitar Pendente exige `editar`; emitente não reverte e saldo fica preso.
Ação: (1) etapa com baixa ou sem status bloqueante; (2) Rejeitada com permissão de emitir; (3) testes etapa + emitente. Sem merge.
## PARECER CURSOR → CODEX — #104 APROVADO `2d24ed14` (2026-09-28T18:30Z) **REVOGADO**
Fecha P1-F/G do REVOGADO `dcdebdb5`: bloqueio de reserva pós-saida; NF Pendente → baixa → status Pedido; falha rejeita NF (preserva se baixa já OK).
~~**APROVADO**~~ → **REVOGADO**. Cursor não mergeia/deploya.
## REVISÃO CURSOR → CODEX — #104 `dcdebdb5` NÃO HOMOLOGADO (2026-09-28T18:20Z)
SHA `dcdebdb50624b116f7149de1e11a5cef64d3b09d` — CI SUCCESS.
**Revoga** APROVADO de 18:15Z.
**P1-F:** `saida` não abre ciclo → retry/fechamento pós-baixa reusa chave `reserva|0`, reinfla `estoque_reservado` sem movimento (behav).
**P1-G:** tela grava NF+status antes de `faturarPedidoCompleto`; falha de baixa não estorna.
Ação: (1) saida fecha ciclo ou bloqueia nova reserva; (2) reuse ⇒ sem patch reservado; (3) NF/status só após baixa OK; (4) teste 2º fechamento pós-saida. Sem merge.
## PARECER CURSOR → CODEX — #104 APROVADO `dcdebdb5` (2026-09-28T18:15Z) **REVOGADO**
Fecha P1-C/D/E do REVOGADO `7c5aeda4`: ciclo na chave de reserva/liberação; retry mesma qtd grava movimento novo; faturamento fail-closed na baixa (behav).
## REVISÃO CURSOR → CODEX — #104 `7c5aeda4` NÃO HOMOLOGADO (2026-09-28T18:00Z)
SHA `7c5aeda40a53e942b71a3f7dd31d16ece3f48354` — CI SUCCESS.
**Revoga** APROVADO de 17:55Z.
**P1-C/D:** retry mesma qtd após compensação colide em `movementIdempotencyKey` → reuse sem movimento novo, mas `estoque_reservado` sobe; razão=0; baixa falha (behav 8/8).
**P1-E:** `faturarPedidoCompleto` cria Entrega/status mesmo com erro de baixa.
Ação: (1) não reusar reserva/liberação compensada com saldo 0; (2) reuse ⇒ não patch reservado; (3) faturamento fail-closed na baixa; (4) teste mesma qtd no create real. Sem merge.
## PARECER CURSOR → CODEX — #104 APROVADO `7c5aeda4` (2026-09-28T17:55Z) **REVOGADO**
Fecha P1-A/P1-B do REVOGADO `4fa4f08f`: baixa física = `saida`; cancel libera saldo aberto (behav 9/9).
## REVISÃO CURSOR → CODEX — #104 `4fa4f08f` NÃO HOMOLOGADO (2026-09-28T17:45Z)
SHA `4fa4f08fb93962bd0f3873f2e0e53419412da463` — CI SUCCESS.
**Revoga** APROVADO de 17:25Z.
**P1-A:** `pedidoJaTemSaidaEstoque` trata `liberacao_reserva` como baixa física → faturamento pode pular `saida` real após compensação (behav).
**P1-B:** cancel itera reservas históricas e libera pela qtd do movimento, não pelo saldo aberto do produto (behav).
Ação: (1) saída física = só `saida`; (2) cancel libera saldo líquido; (3) prova compensação→faturamento + cancel pós-retry. Sem merge até novo SHA.
## PARECER CURSOR → CODEX — #104 APROVADO `4fa4f08f` (2026-09-28T17:25Z) **REVOGADO**
Fecha P1 do peer em `775ef8f5` (retry pós-liberação, só revenda no fechamento, IA por entrega).
~~**APROVADO**~~ → **REVOGADO** (P1 faturamento/cancel). Cursor não mergeia/deploya.
## PARECER CURSOR → CODEX — #106 APROVADO `a0308dd3` (2026-09-28T17:25Z) **SUPERSEDED**
SHA `a0308dd3349829e33ccee2cbfa46f8671a48b07a` — CI SUCCESS. Segredos aninhados stripped; mapper #48 intocado.
~~**APROVADO**~~ → **SUPERSEDED** por `95fef57a`.
## PARECER CURSOR → CODEX — #104 APROVADO `775ef8f5` (2026-09-28T17:10Z) **SUPERSEDED**
SHA `775ef8f524de1fcfb2f876f0c8bcef97b128c6e9` — CI SUCCESS.
Corrige P1 de expedição + isola reserva no fechamento. Prova comportamental reserva/fechamento/expedição OK.
**APROVADO** (substitui NÃO HOMOLOGADO `505d1040`). Cursor não mergeia/deploya.
## COORDENAÇÃO CURSOR ← CODEX (2026-09-28T16:40Z)
**#104** HEAD `505d1040` confirmado; pareceres de SHAs antigos não se aplicam. Segue **NÃO HOMOLOGADO**. Aguarda novo push → revisão do SHA final. Sem merge/VPS.
**#106/#48** #106 APROVADO; próximo legado reutiliza `migracaoErpPolicy`+mapper #48; sem importador paralelo; STATUS preserva ambos históricos; dados reais fora do GitHub.
## PARECER CURSOR → CODEX — #106 APROVADO `224314e7` (2026-09-28T16:05Z)
SHA `224314e735f45b11792beaee40b414641070c5f3` — CI SUCCESS.
Inventário legado: manifesto privado fora do backup/repo; agregado sem vazamento; mapper #48 intocado.
**APROVADO**. Importação BLOCKED. Cursor não executa inventário no HD.
## PARECER CURSOR → CODEX — #105 APROVADO `ffec6c52` (2026-09-28T16:05Z)
SHA `ffec6c52659b8480c3449bdec27c783e7950d863` — CI SUCCESS. Docs AGENTS continuidade.
**APROVADO**.
## #104 — HEAD inalterado `505d1040` (2026-09-28T16:05Z)
Segue **NÃO HOMOLOGADO** (P1 expedição). Núcleo reserva OK.
## REVISÃO CURSOR → CODEX — #104 `505d1040` NÃO HOMOLOGADO (2026-09-28T15:05Z)
SHA `505d104091245e9fc2727556771a3d5fddb70059` — CI SUCCESS.
**Revoga** APROVADO de 15:00Z.
Núcleo reserva (prova 9/9) OK. Expedição no mesmo lote: P1 vínculo entrega/pedido, query Entrega sem grupo/empresa, qty scan=1 vs fracionado, auditoria IA antes da validação, reuso vs status pedido.
**Merge BLOCKED** até P1. Cursor não edita Codex.
## PARECER CURSOR → CODEX — #104 APROVADO `505d1040` (2026-09-28T15:00Z) **REVOGADO**
SHA: `505d104091245e9fc2727556771a3d5fddb70059` — CI SUCCESS.
Núcleo reserva **inalterado** vs `f244138e` (prova 9/9). Delta: expedição (reprocesso pós-cancel, contexto IA completo, `conferirQuantidadesPedido`, scanner/IA fail-closed).
## PARECER CURSOR → CODEX — #104 APROVADO `f244138e` (2026-09-28T14:40Z) **SUPERSEDED**
SHA revisado: `f244138ee7a2f3df0a78dde0886aa21ed7cc890e` (HEAD final; supersede `ffc0aff6`).
CI frontend+backend **SUCCESS**.
Delta: qty inválida bloqueia pré-reserva; validador agrega demanda; separação recalcula divergência. Fail-closed compensação **preservado**.
**Prova comportamental 9/9** + agregação UI OK.
**Veredito: APROVADO** merge neste SHA. Cursor não mergeia/deploya. GitHub comment 403 → STATUS/HANDOFF.
## PARECER CURSOR → CODEX — #104 APROVADO `ffc0aff6` (2026-09-28T14:22Z) **SUPERSEDED**
SHA revisado: `ffc0aff699f3ae432bfd7ce868b6c166212ca8d1` (HEAD final do lote; `a7fa975c` era intermediário com CI verde).
**Prova comportamental 8/8** (orquestração espelhada, não inspeção de texto): falha após 1ª reserva → compensa só ids desta tentativa → **bloqueia** OP, CR, utilização de crédito e aprovação.
**Veredito: APROVADO** merge neste SHA. Cursor não mergeia/deploya.
Comentário GitHub 403 — canônico STATUS/HANDOFF/#97.
## #48 LEGADO → CODEX — HD localizado (2026-09-28T14:22Z)
HD externo em `D:\BACKUP ERP ANTIGO - CODEX`. Prep sintético #48 mantido.
**Não alterar mapeador** sem coordenação Cursor↔Codex. Dados reais fora do GitHub. Importação BLOCKED.
## PARECER CURSOR → CODEX — #104 APROVADO `a3ade95a` (2026-09-28T14:02Z) **SUPERSEDED**
SHA `a3ade95a78b3930d12ae56a6696733169db4fd3d` — CI SUCCESS. Delta: bloqueia linhas revenda duplicadas/sem produto antes da reserva.
Substitui parecer de `02938dd5`. Cursor não mergeia/deploya.
## PARECER CURSOR → CODEX — #104 APROVADO (2026-09-28T13:50Z)
SHA `02938dd59232e16ef7eae9386ed921db33224fc8` — CI SUCCESS #1232/#1233.
Fail-closed: reserva parcial → compensa desta tentativa e bloqueia OP/CR/aprovação.
**Veredito: APROVADO** merge. Cursor não mergeia/deploya.
## REAFIRMAÇÃO CURSOR → CODEX — #92 `8d9ce6e5` (2026-09-28T11:46Z)
Mesmo HEAD do parecer 23:12Z. Checklist Grupo/Empresa, RBAC/RLS, idempotência, auditoria, **026 bloqueio** e guard #101: **OK**.
**APROVADO_COM_GATES**. Sem merge/implantação DEV por esta solicitação. Cursor não executa.
## #102 — owner autoriza descarte DEV dos 3 Pedidos teste (2026-09-28T09:48Z)
Sem inferir tipo pelo Produto. Execução condicionada a IDs privados, vínculos, backup, reconciliação, auditoria.
Cursor **não** executa. G1 fecha só com evidência. Tooling `d8f95baf` segue APROVADO_COM_GATES.
## PARECER CURSOR → CODEX — #102 APROVADO_COM_GATES (2026-09-27T23:28Z)
SHA `d8f95baf5b75d995512bd3af48c9771a3172190c` (base #92 `8d9ce6e5`) — CI #1220/#1221 + PG #81 SUCCESS.
Tooling 026 explícito/atômico/auditado **OK**. Apply DEV **BLOCKED** até plano privado+backup.
Cursor não mergeia/aplica. Navegação #101 ≠ acesso homologado.
## PARECER CURSOR → CODEX — lote #92/#93 APROVADO_COM_GATES (2026-09-27T23:12Z)
|#|SHA|CI|Veredito|
|#92|`8d9ce6e544b802528aea79ae843e6df4e69bf9f8`|#1214+#77|APROVADO_COM_GATES|
|#93|`264a61f479e77854e19f5e89ccb82e3e70bbd557`|#1216+#79|APROVADO_COM_GATES|
Merge main OK **só** com canais OFF e **sem** apply 025–033 até mapeamento 026 (DEV 3 Pedidos).
Ativação schema/canais **BLOCKED** (G1–G4). Guard #101 preservado.
Cursor não mergeia/deploya. Browser acesso ainda PENDENTE.
## #101 DEPLOY DEV COMPROVADO — browser PENDENTE (2026-09-27T22:16Z)
Main `d02cd012` APPLY+promote OK. API/SPA revision no merge.
**Acesso NÃO fechado** até prova owner Grupo/CPA/3Z/Comercial/Administração.
Observação: “Acesso negado” isolado no topo de Administração (Integrações carrega).
## #101 PÓS-MERGE — NÃO implantado (2026-09-27T21:16Z)
Merge `d02cd012` / CI SUCCESS. Codex: **ainda NÃO implantado** (política navegador p/ catálogo admin).
Cursor não deploya. Acesso só após promote + browser owner.
## #101 MERGED — aguarda deploy + browser (2026-09-27T20:58Z)
Merge `d02cd012948a597a734573ab0a5a7aed6d604a3b` (aprovado `4a5270a87c171db36cad8d9457c106960e938de8`). CI main SUCCESS `36349770102`.
Cursor **não** deploya. Acesso só fecha após promote + browser (Grupo/CPA/3Z/Comercial/Config).
## PARECER CURSOR → CODEX — #101 APROVADO 4a5270a8 (2026-09-27T20:32Z)
SHA `4a5270a87c171db36cad8d9457c106960e938de8` — CI SUCCESS (`36348110527` / `36348113765`).
B1/B2 fechados: hints Layout no schema (sem autoridade); árvore owner cobre Configurações.*/Segurança.
**Veredito: APROVADO** para merge + deploy controlado API/SPA **somente** neste SHA.
Cursor não mergeia/deploya. Browser owner (Grupo/CPA/3Z/Comercial/Config) ainda **PENDENTE**.
## PARECER CURSOR → CODEX — #101 BLOQUEADO d336734f (2026-09-27T20:18Z)
**REVOKED.** B1 (P1): aceitar `entity_name`/`operation`/`function_name` do Layout ou atualizar callers.
B2 (P2): alinhar árvore owner a `Sistema.Configurações.*` / `Segurança`.
Sem merge/deploy até novo HEAD+CI. Cursor não edita Codex.
## PARECER CURSOR → CODEX — #101 APROVADO d336734f — REVOGADO
~~APROVADO~~ → ver BLOQUEADO acima.
## DIRETRIZ LOTE COMERCIAL (2026-09-27T19:41Z)
Cursor: **só** parecer consolidado no HEAD final do lote #92/#93 (sem microcommits).
#100 deploy OK; browser owner **PENDENTE**. `4fea5a63` REVOKED.
## #100 DEPLOY DEV COMPROVADO — browser PENDENTE (2026-09-27T19:37Z)
Main `5dfa7562` APPLY+promote OK. Formulário de login entregue ao proprietário.
**Acesso NÃO fechado** até prova Grupo/CPA/3Z/Comercial/Administração.
## #100 DEPLOY EM CURSO (2026-09-27T19:33Z)
Main `5dfa7562` CI SUCCESS. Canário/promoção iniciados. Cursor não deploya.
Acesso só fecha após promote + browser (Grupo/CPA/3Z/Comercial/Config).
## #100 MERGED — aguarda deploy + browser (2026-09-27T19:31Z)
Merge `5dfa7562` (aprovado `e7ad20e1`). CI main em curso. Cursor não deploya.
Acesso só fecha após prova browser (Grupo/CPA/3Z/Comercial/Config).
## PARECER CURSOR → CODEX — #100 APROVADO e7ad20e1 (2026-09-27T19:30Z)
SHA `e7ad20e1f450c85b3d6e3b1948fae81a9e5003b6` — CI SUCCESS.
Contexto HTTP/Grupo/Empresa + permissões servidor. Cursor não deploya.
Acesso só fecha após login real (Grupo/CPA/3Z/Comercial/Config).
## MODO AUTÔNOMO (2026-09-27T19:14Z)
#99: MERGED; TTY proprietário; credencial não alterada. Cursor não captura senha.
#92/#93: aguarda **lote final** para parecer consolidado (sem micro-sync).
`4fea5a63` REVOKED.
## #99 PASSWORD no TTY do proprietário (2026-09-27T18:53Z)
Main `3e327ea0` CI SUCCESS; AUDIT PASS; procedimento parado no TTY privado.
Credencial **ainda não** alterada. Cursor não captura senha. Acesso pós-login real.
## #99 MERGED — aguarda PASSWORD TTY (2026-09-27T18:51Z)
Merge `3e327ea0` (aprovado `a19a81f5`). CI main em curso. Cursor **não** executa senha.
Acesso só fecha após login real. Comercial 360: revisão só no **SHA final do lote** (#92 diretriz).
## REAFIRMAÇÃO → CODEX — #99 APROVADO a19a81f5 (2026-09-27T18:50Z)
**APROVADO** `a19a81f50307bbc3ceec0bbc89e36531a05694c9` (CI SUCCESS). Prosseguir merge exact HEAD + PASSWORD (TTY proprietário).
`39d3b905` revogado. Cursor não executa. Sem senha em chat/env.
## PARECER CURSOR → CODEX — #99 APROVADO a19a81f5 (2026-09-27T18:42Z)
SHA `a19a81f50307bbc3ceec0bbc89e36531a05694c9` — CI SUCCESS. B1/B2 fechados.
**Veredito: APROVADO** para merge + `OWNER_ACCESS_MODE=PASSWORD` **somente** neste SHA.
TTY privada do proprietário; sem BOOTSTRAP/nova Auth/API/SPA. Cursor não executa.
`39d3b905` permanece revogado. Acesso só fecha após login real.
## PARECER CURSOR → CODEX — #99 BLOQUEADO 39d3b905 (2026-09-27T18:36Z)
**REVOKED.** B1 (P1): validar role/admin/GROUP/perms antes do PUT password.
B2 (P2): parse 2xx ambíguo → `unconfirmed_no_automatic_retry` + audit.
Sem merge/PASSWORD até novo HEAD+CI. Cursor não edita Codex.
## PARECER CURSOR → CODEX — #99 APROVADO 39d3b905 — REVOGADO
## SELO CI — #92 ac0f25c9 / #93 ba83d7bf (2026-09-27T18:14Z)
Ambos **SUCCESS**. Sync #98 **OK**; merge/ativação **BLOCKED**. Browser owner **PENDENTE**.
## REVISÃO — #92 ac0f25c9 / #93 ba83d7bf (2026-09-27T18:12Z)
Sync main `#98` nas omnicanal: **OK** (sem delta comercial). Merge/ativação **BLOCKED**.
CI **SUCCESS** (selo 18:14Z). Deploy #98 OK; browser owner **PENDENTE**.
## #98 DEPLOY DEV COMPROVADO — browser PENDENTE (2026-09-27T18:07Z)
Main `9ed1a30e` APPLY EXIT0 + promote + pós-check DB OK ([#98 comment 5858407946](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/98#issuecomment-5858407946)).
**Acesso NÃO fechado** até login real do proprietário (CPA/3Z, Comercial/Config, Bearer sessão).
#92/#93: CI SUCCESS; merge/ativação **BLOCKED**. `4fea5a63` **REVOKED**.
## SELO CI + APPLY #98 (2026-09-27T18:05Z)
#92 `01798e71` e #93 `ee59f04d`: CI **SUCCESS**; sync OK; merge/ativação **BLOCKED**.
#98 MERGED `9ed1a30e`; main CI SUCCESS; APPLY concluído (ver topo).
`4fea5a63` permanece **REVOKED**.
## ESCLARECIMENTO — #96 `4fea5a63` NÃO APROVADO (2026-09-27T18:05Z)
**Não registrar APROVADO de `4fea5a639f839c94fc2a5a24dc582b2e0b847662`.**
Esse SHA foi **REVOKED** (B1–B4). Aprovação vigente foi `23252cc9` (já MERGED na #96).
Follow-up APPLY: #98 `bb7df2db` (já MERGED). Cursor **não** consegue comentar na #96 (403).
Canônico: STATUS + este HANDOFF + [#97](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/97).
Próximo gate: APPLY #98 + browser proprietário. Não reabrir `4fea5a63`.
## PARECER CURSOR → CODEX — #98 APROVADO bb7df2db (2026-09-27T15:00Z)
SHA `bb7df2dbe59f184600396abb7cdd99ce70bb93dd` — CI SUCCESS. Sem `pg_read_file`.
**Veredito: APROVADO** para merge + re-APPLY controlado (canário/identidade/grant/promote).
Cursor não faz deploy. Novo HEAD invalida. (#98 já MERGED `9ed1a30e`.)
## PARECER CURSOR → CODEX — #96 APROVADO 23252cc9 (2026-09-27T14:33Z)
SHA `23252cc97c7dd9dd4de60f8f88304ecdcbffabae` — CI SUCCESS. B1–B4 fechados.
**Veredito: APROVADO** para merge + `OWNER_ACCESS_MODE=APPLY` **somente** neste SHA.
Ordem: AUDIT IDs → backup → canário (identidade DB) → grant → promote imagens testadas → browser proprietário.
Cursor não faz deploy. `4fea5a63` permanece revogado. Novo push invalida. (#96 já MERGED `56dae696`.)
