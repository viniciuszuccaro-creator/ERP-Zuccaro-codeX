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

## Notas preservadas da PR #124

## LOTE CURSOR — #123 ClienteLocal + Obra frontendHttp (2026-09-29T15:45Z)
| Etapa | Estado |
| --- | --- |
| Implementado | **SIM** — nested HTTP Local/Obra + Pedido delivery fail-closed; sem migration |
| Testado | **SIM** — 33 frontend + runtime06a/06b/07b 20/20 |
| Base | `#122` tip `d82c7096` (`cursor/comercial360-onda3-cliente-empresa-http-392b`) |
| Branch | `cursor/comercial360-onda3-cliente-local-obra-http-392b` @ `a2c59236` |
| Abrir PR | https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda3-cliente-empresa-http-392b...cursor/comercial360-onda3-cliente-local-obra-http-392b?expand=1 |
| Draft PR | **BLOCKED** — `gh pr create` → `Resource not accessible by integration` |
| Próximo | snapshot condição/parcelas (migration) |
Reservados: runtimeBackend, httpApiClient, router meta, comercialClienteLocalObraHttpUiPolicy, PedidoCanonicoPanel, testes client/policy/runtime06a/06b/07b, docs 06A/06B/05. Sem Codex/#104/#48, sem merge/VPS.
---

## Notas preservadas da PR #126

## LOTE CURSOR — snapshot CondicaoPagamento Orçamento/Pedido (2026-09-29T15:46Z)
| Implementado | **SIM** — choice A: migration `029` aditiva + wire create/update/get/convert + UI reload |
| Testado | **SIM** — 94/94 focados PASS; typecheck PASS |
| Base | `#124` tip `7c70de69` (`cursor/comercial360-onda3-cliente-local-obra-http-392b`) |
| Branch | `cursor/comercial360-onda3-condicao-snapshot-392b` |
| Draft PR | **#126** — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/126 |
| Coordenação | Renumerado **025→029** (colisão com #50/#92 025–028) |
| Próximo | Produto frontendHttp piloto **ou** promoção snapshot; sem CRM paralelo |
Reservados: migration 029, comercialCondicaoSnapshot, orcamento/pedido services+repos+types, router meta, comercialCondicaoHttpUiPolicy, OrcamentosTab, PedidoCanonicoPanel, testes snapshot/UI/stubs. Sem Codex/#104/#48, sem merge/VPS. Meta preserva Pedido backend HTTP is active.

## Notas preservadas da PR #127

## LOTE CURSOR — Produto frontendHttp piloto (pós-#126) (2026-09-29T15:55Z)
| Implementado | **SIM** — piloto HTTP Produto + picker Orçamento/Pedido fail-closed; sem migration |
| Testado | **SIM** — client/policy + http-api-client + runtime03/04/07b PASS; typecheck PASS |
| Base | `#126` tip `2e221def` (`cursor/comercial360-onda3-condicao-snapshot-392b`) |
| Branch | `cursor/comercial360-onda3-produto-http-392b` |
| Draft PR | **#127** — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/127 — `gh pr create` → `Resource not accessible by integration` |
| Abrir PR | https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda3-condicao-snapshot-392b...cursor/comercial360-onda3-produto-http-392b?expand=1 |
| Próximo | promoção snapshot **ou** pickers legados; sem Codex/#104/#48 |
Reservados: runtimeBackend, httpApiClient (`produtos`), router meta (Pedido backend HTTP is active), comercialProdutoHttpUiPolicy, OrcamentosTab, PedidoCanonicoPanel, testes client/policy/runtime03/07b, docs R03. Sem merge/VPS.

## Notas preservadas da PR #129

## LOTE CURSOR — promoção snapshot Orçamento/Pedido (pós-#127) (2026-09-29T16:15Z)
| Choice | **A** — persist refs promoção fail-closed |
| Branch | `cursor/comercial360-onda3-promocao-snapshot-392b` |
| Base | `#127` tip `8fba0782` (`cursor/comercial360-onda3-produto-http-392b`) |
| Escopo | migration **030** + wire create/update/get/convert + UI save refs; reusa `comercialPromocaoPolicy` |
| Meta | note preserva `Pedido backend HTTP is active` |
| Tip | `7dbfe5cf` |
| Draft PR | **#129** — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/129 — `gh pr create` → `Resource not accessible by integration`; ManagePullRequest indisponível |
| Abrir PR | https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda3-produto-http-392b...cursor/comercial360-onda3-promocao-snapshot-392b?expand=1 |
| Integração | draft; sem merge/VPS; sem Codex/#104/#48 |
| Próximo | choice B (simular→persist desconto) **ou** Onda 4 sem colisão #50/#92 |

## Notas preservadas da PR #130

## LOTE CURSOR — simular→persist desconto/total (pós-#129) (2026-09-29T16:30Z)
| Choice | **B** — applyPromocaoOnPersist no create/update |
| Branch | `cursor/comercial360-onda3-simular-persist-392b` |
| Base | `#129` tip `6f42f061` (`cursor/comercial360-onda3-promocao-snapshot-392b`) |
| Escopo | sem migration; servidor aplica promo/desconto/total; UI merge+preview servidor; meta preserva `Pedido backend HTTP is active` |
| Tip | `eef875b7` (feat `f51f021c`) |
| Draft PR | **#130** — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/130 — `gh pr create` → `Resource not accessible by integration`; ManagePullRequest indisponível |
| Abrir PR | https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda3-promocao-snapshot-392b...cursor/comercial360-onda3-simular-persist-392b?expand=1 |
| Próximo | tabela preço code/nome snapshot (**031**) **ou** Onda 4 sem colisão 025–028 |

## Notas preservadas da PR #131

## LOTE CURSOR — TabelaPreço snapshot codigo+nome (pós-#130) (2026-09-29T16:45Z)
| Branch | `cursor/comercial360-onda3-tabela-snapshot-392b` |
| Base | `#130` tip `080dd951` (`cursor/comercial360-onda3-simular-persist-392b`) |
| Escopo | migration **031** + wire create/update/get/convert + UI reload; espelha condição 029 |
| Meta | note preserva `Pedido backend HTTP is active` + `tabelaSnapshot` |
| Tip | `07561d2d` |
| Draft PR | **#131** — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/131 — `gh pr create` createPullRequest 403; ManagePullRequest indisponível |
| Abrir PR | https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda3-simular-persist-392b...cursor/comercial360-onda3-tabela-snapshot-392b?expand=1 |
| Próximo | Onda 4 slice sem colisão 025–028 |

## Notas preservadas da PR #133

## LOTE CURSOR — Validade Orçamento fail-closed (pós-#131) (2026-09-29T16:50Z)
| Choice | **B** — validade_em fail-closed create/update/convert |
| Branch | `cursor/comercial360-onda3-orc-validade-392b` |
| Base | `#131` tip `1682f686` (`cursor/comercial360-onda3-tabela-snapshot-392b`) |
| Escopo | sem migration; policy + UI hint; meta `validadeFailClosed`; note preserva `Pedido backend HTTP is active` |
| Testes | validade 8/8 + UI 10/10 + regressões 35/35; typecheck PASS |
| Tip | `de369c4b` (feat `53aeda8d`) |
| Draft PR | **#133** — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/133 — ManagePullRequest indisponível; `gh pr create` → `Resource not accessible by integration (createPullRequest)` |
| Abrir PR | https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda3-tabela-snapshot-392b...cursor/comercial360-onda3-orc-validade-392b?expand=1 |
| Próximo | Onda 4 sem colisão 025–028 **ou** harden convert snapshot legado |

## Notas preservadas da PR #134

## LOTE CURSOR — Convert snapshot harden residual (pós-#133) (2026-09-29T16:45Z)
| Choice | **A residual** — convert Orçamento→Pedido copy/verify ALL snapshots fail-closed pós-031 |
| Branch | `cursor/comercial360-onda3-convert-snapshot-392b` |
| Base | `#133` tip `70576db7` (`cursor/comercial360-onda3-orc-validade-392b`) |
| Escopo | sem migration; policy convert; UI hint; meta `convertSnapshotFailClosed`; note preserva `Pedido backend HTTP is active`; validade #133 intacta |
| Testes | convert-snapshot 8/8 + regressões 60/60 + UI 11/11 + 07b 13/13; typecheck PASS |
| Tip | `01521a92` (feat) |
| Draft PR | **#134** — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/134 — ManagePullRequest indisponível; `gh pr create` → `Resource not accessible by integration (createPullRequest)` |
| Abrir PR | https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda3-orc-validade-392b...cursor/comercial360-onda3-convert-snapshot-392b?expand=1 |
| Próximo | Onda 4 sem colisão 025–028 **ou** Pedido cancel fail-closed / list empty-state HTTP |

## Notas preservadas da PR #135

## LOTE CURSOR — Pedido cancel fail-closed symmetry (pós-#134) (2026-09-29T17:05Z)
| Choice | **Pedido cancel** — simetria fail-closed com Orçamento cancel |
| Branch | `cursor/comercial360-onda3-pedido-cancel-392b` |
| Base | `#134` tip `fa362ff0` (`cursor/comercial360-onda3-convert-snapshot-392b`) |
| Escopo | sem migration; RBAC+estado+audit; UI disable; meta `cancelByState`; note preserva `Pedido backend HTTP is active` |
| Testes | 09 security/http/service 13/13 + 08c 12/12 + convert/preco 13/13 + UI 15/15 + typecheck PASS |
| Tip | `c2bfb17c` (feat) |
| Draft PR | **#135** — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/135 — ManagePullRequest indisponível; `gh pr create` → `Resource not accessible by integration (createPullRequest)` |
| Abrir PR | https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda3-convert-snapshot-392b...cursor/comercial360-onda3-pedido-cancel-392b?expand=1 |
| Próximo | Onda 4 sem colisão 025–028 **ou** list empty-state HTTP Pedido |

## Notas preservadas da PR #136

## LOTE CURSOR — tip list-failclosed (draft PR #136) (2026-09-29T17:06Z)
| Tip | `3880793b` (`3880793be2e741e2320fd25469d3c59ce3b7063f`) |
| Branch | `cursor/comercial360-onda3-list-failclosed-392b` |
| Base | `#135` `5b559c9a` (`cursor/comercial360-onda3-pedido-cancel-392b`) |
| Draft PR | **#136** — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/136 — ManagePullRequest indisponível; `gh pr create` → `Resource not accessible by integration (createPullRequest)` |
| Abrir PR | https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda3-pedido-cancel-392b...cursor/comercial360-onda3-list-failclosed-392b?expand=1 |
| Meta | note preserva **Pedido backend HTTP is active** |
| Push | `origin/cursor/comercial360-onda3-list-failclosed-392b` |
> CI fix 2026-09-29T17:18Z: `sanitizeObservacoesText` sem regex C0 (eslint `no-control-regex`).
## OPINIÃO CURSOR — #135 tip + list fail-closed A+C (pós-#135) (2026-09-29T17:05Z)
| PR | Tip / Branch | CI | Escopo |
| --- | --- | --- | --- |
| #134 | `fa362ff0` | **SUCCESS** | Convert snapshots fail-closed |
| #135 | `5b559c9a` | pendente | Pedido cancel fail-closed |
| este | `cursor/comercial360-onda3-list-failclosed-392b` | pendente | List HTTP fail-closed + update CANCELADO |
Próximo após este: Onda 4 slice **sem** 025–028. Sem merge/VPS. Sem Codex/#104/#48.

## Notas preservadas da PR #138

## LOTE CURSOR — tip alçada UI fail-closed (pós-#136) (2026-09-29T17:16Z)
| Tip | `dcde4ceff12c9e027d57a282b27d5b571c7f07c7` |
| Branch | `cursor/comercial360-onda3-alcada-ui-failclosed-392b` |
| Base | `#136` tip `2db1a38d` |
| Draft PR | **#138** — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/138 — compare: https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda3-list-failclosed-392b...cursor/comercial360-onda3-alcada-ui-failclosed-392b?expand=1 |
| Escopo | Desconto alçada UI fail-closed + save idempotency; sem migration |
| Colisão | Anexos/PDF #52–#62 — não duplicar |

## Notas preservadas da PR #139

## LOTE CURSOR — snapshot reload pós-save (pós-#138) (2026-09-29T17:25Z)
| Choice | **B** reload after save prova snapshots condição/promo/tabela |
| Branch | `cursor/comercial360-onda3-snapshot-reload-392b` |
| Base | `#138` tip `90a76433` (`cursor/comercial360-onda3-alcada-ui-failclosed-392b`) |
| Tip | `953ca272e365dbd22aff22d823065c67425e9b67` (feat `0acbec43`) |
| Draft PR | BLOCKED createPullRequest — compare: https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda3-alcada-ui-failclosed-392b...cursor/comercial360-onda3-snapshot-reload-392b?expand=1 |
| Colisão | Margem UI adiada (#47 OPEN); anexos/PDF #52–#62 |
| Draft PR | **#139** — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/139 — `gh pr create` → `Resource not accessible by integration` |

## Notas preservadas da PR #142

## LOTE CURSOR — parcela schedule preview fail-closed (pós-#140) (2026-09-29T17:45Z)
| Choice | **A** agenda parcelas read-only pós simular/condição; fail-closed se ausente |
| Branch | `cursor/comercial360-onda3-parcela-schedule-ui-392b` |
| Base | `#140` tip `f5009c7c` (`cursor/comercial360-onda3-masters-banner-392b`) |
| Tip | `ad927286f533379abd7c7aa5abe70a2ac4354193` |
| Draft PR | BLOCKED createPullRequest — compare: https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda3-masters-banner-392b...cursor/comercial360-onda3-parcela-schedule-ui-392b?expand=1 |
| Abrir PR | https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda3-masters-banner-392b...cursor/comercial360-onda3-parcela-schedule-ui-392b?expand=1 |
| Meta | `parcelaSchedulePreviewFailClosed` + **Pedido backend HTTP is active** |
| Colisão | Convert UX já #133/#134; margem #47; anexos/PDF #52–#62 |

## Notas preservadas da PR #143

## LOTE CURSOR — delivery Local/Obra address summary fail-closed (pós-#142) (2026-09-29T17:55Z)
| Choice | **B** resumo endereço Local/Obra pós-seleção; fail-closed se HTTP get falhar |
| Branch | `cursor/comercial360-onda3-delivery-address-392b` |
| Base | `#142` tip `d7871c23` (`cursor/comercial360-onda3-parcela-schedule-ui-392b`) |
| Tip | `d65d9618` feat / docs tip `207c26cc`+ |
| Draft PR | BLOCKED createPullRequest — compare: https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda3-parcela-schedule-ui-392b...cursor/comercial360-onda3-delivery-address-392b?expand=1 |
| Abrir PR | https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda3-parcela-schedule-ui-392b...cursor/comercial360-onda3-delivery-address-392b?expand=1 |
| Meta | `deliveryAddressSummaryFailClosed` + **Pedido backend HTTP is active** |
| Colisão | A/C já cobertos no stack; margem #47; anexos/PDF #52–#62 |

## Notas preservadas da PR #144

## LOTE CURSOR — simular-venda dirty-state fail-closed (pós-#143) (2026-09-29T18:05Z)
| Choice | **A** dirty-state simular-venda: limpa preview + exige re-simular antes de salvar |
| Branch | `cursor/comercial360-onda3-simular-dirty-392b` |
| Base | `#143` tip `4777b4fb` (`cursor/comercial360-onda3-delivery-address-392b`) |
| Tip | `9d5235bf` feat / docs tip `1eee761b` |
| Draft PR | **#144** — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/144 createPullRequest — compare: https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda3-delivery-address-392b...cursor/comercial360-onda3-simular-dirty-392b?expand=1 |
| Abrir PR | https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda3-delivery-address-392b...cursor/comercial360-onda3-simular-dirty-392b?expand=1 |
| Meta | `simulacaoDirtyFailClosed` + **Pedido backend HTTP is active** |
| Colisão | B/C já no stack; margem #47; anexos/PDF #52–#62 |

## Notas preservadas da PR #145

## LOTE CURSOR — list search/filter fail-closed (pós-#144) (2026-09-29T18:20Z)
| Choice | **A** list search/filter: empty busca ≠ erro; queryKey tenant+filters; sanitize na policy |
| Branch | `cursor/comercial360-onda3-list-search-392b` |
| Base | `#144` tip `01ee61de` (`cursor/comercial360-onda3-simular-dirty-392b`) |
| Tip | `dbe72104` (`dbe7210426534a2f6571b2a1dfaf25d68d712648`) |
| Draft PR | BLOCKED createPullRequest — compare: https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda3-simular-dirty-392b...cursor/comercial360-onda3-list-search-392b?expand=1 |
| Abrir PR | https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda3-simular-dirty-392b...cursor/comercial360-onda3-list-search-392b?expand=1 |
| Meta | `listSearchFilterFailClosed` + **Pedido backend HTTP is active** |
| Colisão | #136 base; dirty #144; margem #47; anexos/PDF #52–#62 |

## Notas preservadas da PR #146

## LOTE CURSOR — tenant cache fail-closed (pós-#145) (2026-09-29T18:30Z)
| Choice | **C** tenant switch limpa form/list cache comercial fail-closed |
| Branch | `cursor/comercial360-onda3-tenant-cache-392b` |
| Base | `#145` tip `73279042` (`cursor/comercial360-onda3-list-search-392b`) |
| Tip | `c484194d` (`c484194df2ea9c3a115dcbc5ad11383114086962`) |
| Draft PR | **#146** — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/146 |
| Abrir PR | https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda3-list-search-392b...cursor/comercial360-onda3-tenant-cache-392b?expand=1 |
| Meta | `tenantCacheFailClosed` + **Pedido backend HTTP is active** |
| Colisão | A/B fracos; margem #47; anexos/PDF #52–#62; stack #126–#145 |

## Notas preservadas da PR #147

## OPINIÃO CURSOR — pós-#146 + resumo texto draft BLOCKED (2026-09-29T18:30Z)
| PR/Branch | Tip | CI | Escopo |
| #146 | `c1fdf63d` | stack | tenant cache |
| `cursor/comercial360-onda3-pedido-resumo-texto-392b` | `2a76c8cc` | — | resumo texto fail-closed |
Próximo: margem UI pós-#47 **ou** Onda 4 sem 025–028. Sem merge/VPS.
## LOTE CURSOR — Pedido/Orçamento resumo texto fail-closed (pós-#146) (2026-09-29T18:29Z)
| Choice | **A** resumo texto Pedido/Orçamento + snapshots fail-closed (painel/janela; sem PDF novo) |
| Branch | `cursor/comercial360-onda3-pedido-resumo-texto-392b` |
| Base | `#146` tip `c1fdf63d` (`cursor/comercial360-onda3-tenant-cache-392b`) |
| Tip | `b9bcbc00` (`b9bcbc005e7f818ff3c176544a336353103657a1`) · docs `2a76c8cc` (`2a76c8cc831b91ce3447eaff47f857beb4406674`) |
| Draft PR | **#147** — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/147 createPullRequest — [compare](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda3-tenant-cache-392b...cursor/comercial360-onda3-pedido-resumo-texto-392b?expand=1) base `#146` |
| Abrir PR | https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda3-tenant-cache-392b...cursor/comercial360-onda3-pedido-resumo-texto-392b?expand=1 |
| Meta | `textoResumoPreviewFailClosed` + **Pedido backend HTTP is active** |
| Colisão | margem #47; anexos/PDF #52–#62; stack #126–#146 |

## Notas preservadas da PR #148

| Draft PR | **#148** — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/148 |

## Notas preservadas da PR #149

| Draft PR | **#149** — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/149 |

## Notas preservadas da PR #150

## LOTE CURSOR — a11y aria-live Comercial 360 (pós-#149) (2026-09-29T18:57Z)
| Choice | **A** a11y aria-live / aria-invalid+describedby / action labels |
| Branch | `cursor/comercial360-onda3-a11y-live-392b` |
| Base | `#149` tip `50dc8b5c` (`cursor/comercial360-onda3-inactive-master-picker-392b`) |
| Tip | `291164d5` (`291164d53711245f67f311f0d80daf059b22d21c`) · feat `aaa96026` |
| Draft PR | **#150** — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/150 createPullRequest 403 — [compare](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda3-inactive-master-picker-392b...cursor/comercial360-onda3-a11y-live-392b?expand=1) base `#149` |
| Meta | a11y + **Pedido backend HTTP is active** |
| Colisão | margem #47; PDF/anexos #52–62; stack #126–#149 |
Próximo: offline retry polish **ou** margem UI pós-#47 **ou** Onda 4 sem 025–028. Sem merge/VPS.

## Notas preservadas da PR #151

## LOTE CURSOR — offline/network retry Comercial 360 (pós-#150) (2026-09-29T19:06Z)
| Choice | **B** Offline/network retry — list/masters/simular rede/5xx + banner Retry |
| Branch | `cursor/comercial360-onda3-network-retry-392b` |
| Base | `#150` tip `33c3b456` (`cursor/comercial360-onda3-a11y-live-392b`) |
| Tip | `050e8eff` (`050e8eff3a8d854995c97ef35e7f1c114c5145e1`) · feat `93bf4b56` |
| Draft PR | **#151** — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/151 |
| Meta | retry rede/5xx + **Pedido backend HTTP is active** |
| Colisão | margem #47; PDF/anexos #52–62; stack #126–#150 |

## Notas preservadas da PR #154

## LOTE CURSOR — dirty form abandon fail-closed (pós-#151) (2026-09-29T21:40Z)
| Choice | **Onda 4** Dirty form abandon — beforeunload + confirm dialog/navegar |
| Branch | `cursor/comercial360-onda4-dirty-abandon-392b` |
| Base | `#151` tip `6218511a` (`cursor/comercial360-onda3-network-retry-392b`) |
| Tip | `089795f1` (`089795f1438cb35f6902b91385d24825883f1141`) · feat `b7352fa8` |
| Draft PR | **#154** — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/154 |
| Meta | form dirty abandon fail-closed + **Pedido backend HTTP is active** |
| Testes | `comercial-list-http-ui-policy` **25/25** |
| Colisão | #138 alçada já completa; margem #47; PDF/anexos #52–62; sem merge/VPS |
Próximo Onda 4: PDF/anexos só se não duplicar #59–#62 **ou** crédito UI. Sem merge/VPS.

## Notas preservadas da PR #156

## LOTE CURSOR — Pedido crédito UI fail-closed (pós dirty-abandon) (2026-09-29T21:50Z)
| Choice | **A** Pedido crédito UI fail-closed — ValidacaoCredito + gate Salvar |
| Branch | `cursor/comercial360-onda4-credito-ui-failclosed-392b` |
| Tip | `641d04f8` |
| Draft PR | **#156** — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/156 |
| Meta | UI crédito Pedido fail-closed + **Pedido backend HTTP is active** |
| Testes | pedido-faturamento + frontend-integration + pedido-ui-policy **20/20** |
| Colisão | sem mig 032/#67; sem anexos #59–62; sem merge/VPS |
Próximo: CreditPort backend (#63/#67) com mig autorizada **ou** margem UI com cost snapshot **ou** PDF/anexos sem colidir.

## Notas preservadas da PR #157

## LOTE CURSOR — margem mínima UI fail-closed (pós #156 crédito) (2026-09-29T22:00Z)
| Choice | **A** Margem mínima UI fail-closed — CostPort snapshot; sem inventar custo |
| Branch | `cursor/comercial360-onda4-margem-ui-failclosed-392b` |
| Base | `#156` tip `9e342c32` (`cursor/comercial360-onda4-credito-ui-failclosed-392b`) |
| Tip | `bf901ddc` (feat `a5de9c28`) |
| Draft PR | **#157** (abrir compare → draft) — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda4-credito-ui-failclosed-392b...cursor/comercial360-onda4-margem-ui-failclosed-392b?expand=1 |
| Meta | `margemAlcadaUiFailClosed` + **Pedido backend HTTP is active** |
| Testes | margem-ui-policy + runtime08c/09 meta PASS |
| Colisão | sem mig; sem anexos #59–62; sem merge/VPS |
Próximo: CostPort BFF real **ou** CreditPort/#63–67 com mig 032 **ou** PDF/anexos sem colidir.

## Notas preservadas da PR #158

## LOTE CURSOR — Pedido Entrega endereço fail-closed (pós #157 margem) (2026-09-29T22:15Z)
| Choice | **A** Entrega vs Retirada — endereço obrigatório na Entrega (fail-closed) |
| Branch | `cursor/comercial360-onda5-entrega-address-failclosed-392b` |
| Base | `#157` tip `3e668170` (`cursor/comercial360-onda4-margem-ui-failclosed-392b`) |
| Tip | feat `aad233b1` · branch HEAD após docs |
| Draft PR | **pendente** — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda4-margem-ui-failclosed-392b...cursor/comercial360-onda5-entrega-address-failclosed-392b?expand=1 |
| Meta | `entregaAddressRequiredFailClosed` + **Pedido backend HTTP is active** |
| Testes | local-obra + integration + runtime07b/08c/09 **PASS** |
Próximo: Data entrega UI gate (B) **ou** multi-select stub (C) **ou** CostPort/PDF sem colidir.

## Notas preservadas da PR #159

## LOTE CURSOR — Pedido Data entrega cliente fail-closed (pós entrega-address) (2026-09-29T22:30Z)
| Choice | **B** Data entrega cliente — ENTREGA exige hoje+ (fail-closed UI+server) |
| Branch | `cursor/comercial360-onda5-data-entrega-failclosed-392b` |
| Base | tip `6d171316` (`cursor/comercial360-onda5-entrega-address-failclosed-392b`) |
| Tip | feat `1170251f` · branch HEAD após docs |
| Draft PR | **#159** — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda5-entrega-address-failclosed-392b...cursor/comercial360-onda5-data-entrega-failclosed-392b?expand=1 |
| Meta | `dataEntregaClienteFailClosed` + **Pedido backend HTTP is active** |
| Testes | UI 14+2 · onda5 data-entrega 6 · runtime07b/08c/09 **PASS** |
Próximo: multi-select stub (C) **ou** CostPort BFF **ou** PDF/anexos sem colidir.
| Draft PR | **#159** — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/compare/cursor/comercial360-onda4-margem-ui-failclosed-392b...cursor/comercial360-onda5-entrega-address-failclosed-392b?expand=1 |
| #135 | `5b559c9a` | #159 | Pedido cancel fail-closed |
| este | `cursor/comercial360-onda3-list-failclosed-392b` | #159 | List HTTP fail-closed + update CANCELADO |
- Frente inde#159 Cliente 360 esta somente no workspace local, sem push e sem CI deste codigo; testes focados passaram, suite completa e build local sofreram OOM. Nao apresentar o endpoint como disponivel no remoto ou na VPS.
- Backup SQL de 21/09/2026 encontrado com 486969 bytes, SHA-256 calculado e marcador de dump completo; restauracao nao testada e backup atualizado ainda #159 para o gate autorizado.
- Nome do banco da API e `current_database()` nao visiveis na captura; identidade do banco da API ainda #159. Gate C nao aprovado para Auth/canario: API oficial 3080 permanece 07B/`dev_headers`.

## Notas preservadas da PR #160

## LOTE CURSOR — multi-select stub fail-closed (pós data-entrega) (2026-09-29T22:07Z)
| Choice | **C** Multi-select Pedido/Orçamento — checkboxes; bulk DISABLED |
| Branch | `cursor/comercial360-onda5-multiselect-stub-392b` |
| Base | tip `6e45a27d` (`cursor/comercial360-onda5-data-entrega-failclosed-392b`) |
| Tip | feat `7a6e6a8b` · `7a6e6a8b9765cd3fd7fcdcb0597b73e35e2d96f5` |
| Draft PR | **#160** — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/160 |
| Meta | `listMultiSelectStubFailClosed` + **Pedido backend HTTP is active** |
| Testes | list-http-ui-policy + integration + runtime07b/08c/09 **PASS** |
| Colisão | sem mig; sem API bulk; sem merge/VPS |
Próximo: CostPort BFF **ou** PDF/anexos sem colidir **ou** CreditPort quando 032 liberado.

## Notas preservadas da PR #161

## LOTE CURSOR — Orçamento convert banner consolidado (pós multi-select) (2026-09-29T22:20Z)
| Choice | **C** Convert disabled reasons — banner único (validade+snapshot+dirty+simular) |
| Branch | `cursor/comercial360-onda5-convert-banner-392b` |
| Base | tip `84e17c88` (`cursor/comercial360-onda5-multiselect-stub-392b` #160) |
| Tip | feat `cc74f381` |
| Draft PR | **#161** — https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/161 |
| Meta | `convertDisabledReasonsBannerFailClosed` + **Pedido backend HTTP is active** |
| Testes | orcamento-ui-policy 18 + integration 2 + runtime07b/08c/09 23 **PASS** |
| Colisão | sem mig; sem anexos #59–67; sem CreditPort 032; sem merge/VPS |
Próximo: Observações counter **ou** export CSV stub toolbar **ou** CostPort BFF / PDF-anexos.
## AUTÔNOMO — tip #160 multi-select → convert banner (2026-09-29T22:20Z)
Empilhado: #154→#156→#157→#158→#159→#160→**(este) convert banner**. Continuando Comercial 360. Sem merge/VPS.

## Notas preservadas da PR #162

## AUTÔNOMO — tip #162 observações limit (2026-09-29T22:25Z)
Draft PR **#162** empilhada em #161. Contador/maxLength 1000 Observações. CI em curso.
Próximo: export CSV stub lista **ou** PDF/anexo sem colisão. Sem merge/VPS.
## AUTÔNOMO — #162 observações limit UX (2026-09-29T22:25Z approx → 2026-09-29T22:23Z)
Tip empilhada em #161: gate fail-closed Observações (max 1000 + contador) Orçamento/Pedido.
Sem migration. Sem merge/VPS. Continuando Comercial 360.

## Notas preservadas da PR #163

## AUTÔNOMO — #163 export CSV página (2026-09-29T22:30Z)
Tip empilhada em #162: CSV da página atual Orçamento/Pedido (fail-closed; não é export server-side).
#162 observações limit CI SUCCESS. Sem merge/VPS. Continuando.

## Notas preservadas da PR #164

## AUTÔNOMO — #164 cancel motivo Pedido (2026-09-29T22:35Z)
Tip empilhada em #163: cancel Pedido exige motivo UI fail-closed (3–500).
Sem merge/VPS. Continuando.

## Notas preservadas da PR #165

## AUTÔNOMO — #165 validade min UX (2026-09-29T22:45Z)
Tip empilhada em #164: Orçamento validade obrigatória + min=hoje fail-closed.
#163/#164 CI SUCCESS. Sem merge/VPS.

## Notas preservadas da PR #166

## RE-REVISÃO CURSOR — #153 HEAD `12c37e8b` (2026-09-29T22:55Z)
| Antes | `fba7f72b` — **NÃO APTA** |
| Agora | `12c37e8b` (docs/governança; CI SUCCESS; MERGEABLE) |
| Escopo real vs main | ~134 files / +18k (ensaio #152+#141); migrations **029–031**; UI Comercial atrás do tip Cursor #154–#166 |
| Parecer | **NÃO APTA** merge |
| Motivos | (1) PR declara ensaio sem auth de merge/VPS; (2) 029–031 na main colidiriam com tip Cursor empilhada (#154–#166) em `PedidoCanonicoPanel`/`orcamentoUiPolicy`/etc.; (3) #92 excluída — integração incompleta; (4) EXECUCAO_PARALELA: Cursor não merge Codex |
| Ação | Sem merge/comentário no PR; tip Cursor segue independente |
## AUTÔNOMO — tip Pedido Imprimir/PDF (2026-09-29T22:50Z)
Draft PR **#166** empilhada em #165: Pedido Imprimir/PDF canônico fail-closed.
#165 CI SUCCESS. CI #166 em curso. Sem merge/VPS.

## Notas preservadas da PR #167

## AUTÔNOMO — tip Pedido share (2026-09-29T23:00Z)
Draft PR **#167** empilhada em #166: Pedido WhatsApp/e-mail texto revisável fail-closed.
CI #166/#167 em curso. Sem merge/VPS.

## Notas preservadas da PR #168

## AUTÔNOMO — tip Pedido detalhe summary (2026-09-29T23:10Z)
Draft PR **#168** empilhada em #167: detalhe Pedido summary fail-closed.
CI tip em curso. Sem merge/VPS.

## Notas preservadas da PR #169

## AUTÔNOMO — tip Orçamento print/share gate (2026-09-29T23:20Z)
Draft PR **#169** empilhada em #168: Orçamento print/share fail-closed.
#166–#168 CI SUCCESS. Sem merge/VPS.

## Notas preservadas da PR #170

## AUTÔNOMO — tip Orçamento detalhe snapshot (2026-09-29T23:30Z)
Draft PR **#170** empilhada em #169: Orçamento detalhe snapshot gap fail-closed.
#169 CI SUCCESS. CostPort BFF BLOCKED sem inventar custo. Sem merge/VPS.

## Notas preservadas da PR #171

## AUTÔNOMO — tip Orçamento cancel motivo (2026-09-29T23:45Z)
Draft PR **#171** empilhada em #170 (`cursor/comercial360-onda5-orcamento-cancel-motivo-392b`):
Orçamento cancel exige motivo 3–500 fail-closed (paridade Pedido #164).
Testes UI 44/44 + runtime HTTP 23/23. Sem merge/VPS.

## Notas preservadas da PR #172

## AUTÔNOMO — tip Pedido filtro data entrega (2026-09-29T23:55Z)
Draft PR **#172** empilhada em #171 (`cursor/comercial360-onda5-pedido-entrega-filter-392b`):
listagem Pedido filtra `data_entrega_solicitada` De/Até fail-closed. Sem merge/VPS.

## Notas preservadas da PR #173

## AUTÔNOMO — tip Pedido status confirm (2026-09-30T00:10Z)
Draft PR **#173** empilhada em #172 (`cursor/comercial360-onda5-pedido-status-confirm-392b`):
avanço de status com confirmação + motivo opcional fail-closed. Sem merge/VPS.

## Notas preservadas da PR #174

## AUTÔNOMO — BLOCKED tip #174 (2026-09-30T00:25Z)
Tip **#174** CI SUCCESS. Polish Onda 4/5 seguro sem migration **esgotado**.
BLOCKED: CostPort real / CreditPort+032 / anexos pós-Codex.
Sem merge/VPS. Vigília ativa.
## AUTÔNOMO — tip Pedido histórico UI (2026-09-30T00:20Z)
Draft PR **#174** empilhada em #173 (`cursor/comercial360-onda5-pedido-history-ux-392b`):
histórico Pedido loading/empty/error fail-closed. CI SUCCESS. Sem merge/VPS.

## Notas preservadas da PR #180

## AUTÔNOMO — tip CreditPort + mig 032 (2026-09-30T11:05Z)
Branch `cursor/comercial360-onda6-credit-port-tip-392b` empilhada em #174:
Draft PR **#180** — CreditPort Pedido fail-closed (ClienteEmpresa.limite_*; mig 032 tip; create/convert/update;
CREDITO_ALCADA_DENIED; RBAC aprovar-credito). Patterns #67 sem editar Codex.
Sem merge/VPS. CostPort invent ainda BLOCKED. CI em curso.

## Notas preservadas da PR #181

## AUTÔNOMO — tip EnviarParaCaixa fail-closed (2026-09-30T11:20Z)
Branch `cursor/comercial360-onda6-caixa-envio-tip-392b` empilhada em #180:
Draft PR **#181** — EnviarParaCaixa exige groupId/empresaId; bloqueia título liquidado/cross-tenant.
Patterns #65 sem editar branch antiga. Sem merge/VPS. CI em curso.

## Notas preservadas da PR #182

## AUTÔNOMO — tip ContaReceber↔Pedido (2026-09-30T11:25Z)
Branch `cursor/comercial360-onda6-cr-pedido-tip-392b` empilhada em #181:
Draft PR **#182** — vínculo Pedido no ContaReceber fail-closed (mesmo group/empresa). Patterns #66.
Sem merge/VPS. CI em curso.

## Notas preservadas da PR #183

## AUTÔNOMO — BLOCKED tip #183 (2026-09-30T11:32Z)
Tip **#183** CI SUCCESS. Stack Onda 6 tip #180→#183.
BLOCKED: CostPort real / anexos pós-Codex / provedor pagamento.
Sem merge/VPS. Vigília ativa. #153 HEAD=12c37e8b.
## AUTÔNOMO — tip LiquidarReceberPagar caixa policy (2026-09-30T11:30Z)
Branch `cursor/comercial360-onda6-caixa-liquidar-tip-392b` empilhada em #182:
Draft PR **#183** — LiquidarReceberPagar exige group+empresa via assertTitulosProntosParaCaixa.
Sem merge/VPS. Após CI: Onda 6 tip-seguro esgotado (CostPort/anexos BLOCKED). CI em curso.

## Notas preservadas da PR #184

## AUTÔNOMO — BLOCKED tip #184 (2026-09-30T12:14Z)
Tip **#184** CI SUCCESS (port #177 margem). Stack #180→#184.
BLOCKED: CostPort real / anexos pós-Codex / provedor / tip-port #178 autorizado.
#153 HEAD=`12c37e8b`. Sem merge/VPS. Vigília 15min.
## AUTÔNOMO — tip margem/custo contrato fail-closed (2026-09-30T12:10Z)
Branch `cursor/comercial360-margem-custo-contrato-tip-392b` empilhada em #183:
Draft PR **#184** — port tip #177 (`toMicros` ≤6; `validateMinimaBps` → COST_POLICY_INVALID; sem inventar CostPort).
Testes margem 14/14. CI SUCCESS. Sem merge/VPS.
BLOCKED: CostPort real / anexos pós-Codex / provedor pagamento (desbloqueado por port #177 margem).

## Notas preservadas da PR #186

## AUTÔNOMO — tip crédito precisão + revisão implantações (2026-09-30T12:30Z)
Revisão tip #154–#184: **APTA_TIP** (Onda 4/5 polish + Onda 6 #180–#184). Ressalvas: CostPort null ok; #178 não tip-port; anexos colisão; sem merge/VPS.
Draft PR **#186** — CreditPort `toMicros` ≤6 (paridade #184). Base tip #184. Testes crédito 9/9.
#153 HEAD=`12c37e8b`. CI em curso.
BLOCKED: CostPort real / anexos pós-Codex / provedor / tip-port #178 autorizado (parcialmente desbloqueado por crédito precisão na revisão).
#153 HEAD=`12c37e8b`. Sem merge/VPS.

## Notas preservadas da PR #187

## AUTÔNOMO — tip wire caixa tabs CR/CP (2026-09-30T12:35Z)
#186 CI SUCCESS. Branch `cursor/comercial360-onda6-caixa-tabs-wire-tip-392b` empilhada em #186:
Draft PR **#187** — tabs CR/CP + `assertTitulosProntosParaCaixa` + `groupId&&empresaId`; vínculo exige `pedido.group_id`.
Revisão: [Onda6](bc-fae4c456-1c96-5a07-9431-a8f8d0f217f3) · [Onda4-5](bc-2b47b46d-a810-5eed-87a4-557c40ec6f36). Sem merge/VPS. CI em curso.
Revisão tip #154–#184: atualizada pós-exploradores. Draft PR **#186** CI SUCCESS — CreditPort `toMicros` ≤6.
#153 HEAD=`12c37e8b`.

## Notas preservadas da PR #188

## AUTÔNOMO — tip Pedido data entrega local+RETIRADA (2026-09-30T12:42Z)
#187 CI SUCCESS. Branch `cursor/comercial360-pedido-entrega-local-tip-392b` empilhada em #187:
Draft PR **#188** — calendário local + `min=` ENTREGA; RETIRADA exige data (schema/payload). Testes 25/25.
#186 CI SUCCESS. Draft PR **#187** CI SUCCESS — tabs CR/CP + assertTitulosProntosParaCaixa.
Revisão: [Onda6](bc-fae4c456-1c96-5a07-9431-a8f8d0f217f3) · [Onda4-5](bc-2b47b46d-a810-5eed-87a4-557c40ec6f36).

## Notas preservadas da PR #189

## AUTÔNOMO — tip print/share snapshot_gap (2026-09-30T12:48Z)
#188 CI SUCCESS. Draft PR **#189** — print/share Pedido+Orçamento bloqueiam em snapshot_gap.
Testes ui-policy 49/49. Sem merge/VPS. CI em curso.
Draft PR **#188** CI SUCCESS — calendário local + RETIRADA presença.

## Notas preservadas da PR #190

## AUTÔNOMO — tip audit crédito override (2026-09-30T12:55Z)
#189 CI SUCCESS. Draft PR **#190** — audit `credito_alcada_override` (paridade margem).
Testes crédito 9/9. Sem merge/VPS. CI em curso.
Draft PR **#189** CI SUCCESS — print/share bloqueiam snapshot_gap.

## Notas preservadas da PR #191

## AUTÔNOMO — BLOCKED tip #191 vigília (2026-09-30T15:32Z)
#191 ok. #153=`12c37e8b`. #178 Codex `90533c2c` (mig 035) — **sem** tip-port.
Sem CostPort/anexos/provedor → **BLOCKED**. Sem merge/VPS. Vigília 15min.
## AUTÔNOMO — BLOCKED tip #191 vigília (2026-09-30T15:17Z)
#191 ok. #153=`12c37e8b`. Sem desbloqueio → **BLOCKED**. Sem merge/VPS. Vigília 15min.
## AUTÔNOMO — BLOCKED tip #191 vigília (2026-09-30T15:01Z)
## AUTÔNOMO — BLOCKED tip #191 vigília (2026-09-30T14:45Z)
## AUTÔNOMO — BLOCKED tip #191 vigília (2026-09-30T14:29Z)
## AUTÔNOMO — BLOCKED tip #191 vigília (2026-09-30T14:14Z)
## AUTÔNOMO — BLOCKED tip #191 vigília (2026-09-30T13:58Z)
#191 ok. #153=`12c37e8b`. Sem CostPort/anexos/#178/provedor → **BLOCKED**.
Sem merge/VPS. Vigília 15min.
## AUTÔNOMO — PROXIMO = BLOCKED (2026-09-30T13:41Z)
Pedido **PROXIMO**: tip-seguros esgotados pós-#191. Sem CostPort/anexos/#178/provedor.
#153=`12c37e8b`. Sem merge/VPS. Vigília 15min.
## AUTÔNOMO — BLOCKED tip #191 vigília (2026-09-30T13:38Z)
#191 ok. #153=`12c37e8b`. #178 Codex avançou (`1243190f`) — **sem** tip-port.
## AUTÔNOMO — BLOCKED tip #191 vigília (2026-09-30T13:23Z)
#191 CI ok. #153=`12c37e8b`. Sem CostPort/anexos/#178/provedor → **BLOCKED** mantido.
## AUTÔNOMO — BLOCKED tip #191 (2026-09-30T13:06Z)
#191 CI SUCCESS — RBAC print/share sem soft→canView. Stack tip #180→#191.
**BLOCKED:** CostPort real / anexos pós-Codex / provedor / tip-port #178.
## AUTÔNOMO — tip RBAC print/share sem canView (2026-09-30T13:05Z)
#190 CI SUCCESS. Draft PR **#191** CI SUCCESS — print/share sem soft→canView.
Pedido+Orçamento helpers + wire painéis. Sem merge/VPS.
#189 CI SUCCESS. Draft PR **#190** CI SUCCESS — audit `credito_alcada_override`.
