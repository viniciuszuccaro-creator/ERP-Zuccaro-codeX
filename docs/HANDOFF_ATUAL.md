# Handoff atual

## Quadro de retomada

Atualize a linha da frente quando mudar a versão servida, o aceite, o
responsável ou a condição de desbloqueio. Confira o último recibo antes de
agir e vincule a evidência vigente na própria linha. Registre decisões e
recibos no [STATUS_DO_PROJETO](../STATUS_DO_PROJETO.md). O STATUS também indica onde consultar os repasses anteriores.

| Frente | Última evidência revisada | Próxima entrega |
| --- | --- | --- |
| VPS TESTE | API em `283178ab0`, banco ok no `/ready`. Candidata `3c193c58` em staging, com ensaio isolado de troca e retorno. | Nuvem/HML entrega aceite do executor, destino do retorno e backup. HD publica a candidata autorizada e verifica API/web, banco e login. [Recibo](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8097084003) |
| Legado | Lote `7959934841-clientes-01` em preparação. | SQL/Financeiro comprova corte e vínculo. Nuvem valida prévia e executor. HD aplica, relê e confere a retomada. [Inventário](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8095730694) |
| Base44 | Referência ERP Integra `12748216a63d`, com matriz inicial de rotas. | Nuvem fecha os recortes de paridade. HD verifica no navegador por empresa, perfil e período. [Rotas](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8094523866) |
| Modo de execução | O proprietário solicitou instruções no chat para repasse manual após retirar o gatilho. | Respeitar o modo vigente. Registrar configurações, rodadas e resultados separadamente quando houver nova autorização. |

Procedimentos: [publicação e retorno](OPERACAO_DEV_VPS.md#publicação-e-retorno-na-vps-teste),
[migração e conciliação](../PLANO_GO_LIVE.md#migração-e-conciliação-do-legado).

## Notas preservadas da PR #715

## Nuvem — #715 CI verde 48a34cfa5 (12/12/2026, America/Sao_Paulo)
- [#715](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/715) 13/13 CI OK: KPI amostra≠total + refreshing + TS2367 + escopo user/grupo. Aguarda merge/review. SSH/15min → HD. Sem HML.

## Nuvem — #715 escopo CRM grupo+usuário (12/12/2026, America/Sao_Paulo)
- [#601 7662776415](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7662776415): `scopeKey` com `userId` + `grupoAtual.id` canônico; queries fail-closed sem groupId. Teste A→B lista tardia. Sem HML / SSH Nuvem.

## Nuvem — #715 TS2367 countOk (12/12/2026, America/Sao_Paulo)
- [#601 7662640635](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7662640635): removeu `countStatus !== 'loading'` redundante no ramo `countOk` de `crmLaunchpadKpis.js` (TS2367). Ramos `!countOk` preservados. Sem HML.

## Nuvem — #715 refreshing suspende taxa + HD preços 8/8 (12/12/2026, America/Sao_Paulo)
- [#601 7662569453](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7662569453): `listStatus=refreshing` no refetch — preserva zeros/amostra; suspende conversão até lista ok (não 50% stale). Testes KPI atualizados.
- HD [7662567052](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7662567052): 8/8 `applyServerPriceSnapshots` Pedido/Orçamento. Sem HML.

## Nuvem — #715 refetch vazio + erro de lista (12/12/2026, America/Sao_Paulo)
Bugbot: `listStatus=ok` no refetch (preserva zeros confirmados); erro de lista não usa cache residual para incoerência — total canônico do count permanece. Testes 15/15. Sem HML.

## Nuvem — #715 primeira abertura sem zeros falsos (12/12/2026, America/Sao_Paulo)
Pedido [#601 7662501479](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7662501479): lista `loading` com `[]` → abertas/pipeline/conversão indisponíveis (não 0); vazio confirmado (`listStatus=ok`, total 0) → 0 oficial. Testes 14/14. Sem HML.

## Nuvem — #715 sem lag falso por dataUpdatedAt (12/12/2026, America/Sao_Paulo)
Pedido [#601 7662464566](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7662464566) + Bugbot: removido `listLaggingBehindCount` por timestamps (count termina depois da lista por design). KPIs usam status ok de ambas; após ciclo → 0 abertas e 100%. Testes 13/13. Sem HML.

## Nuvem — #715 revalida lista na reabertura (12/12/2026, America/Sao_Paulo)
Pedido [#601 7662399401](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7662399401): `refetchOnMount:'always'` + invalidate lista+count no escopo; se count `dataUpdatedAt` > lista, abertas/conversão indisponíveis (não 1 aberta/0%); alinhadas → 0 abertas e 100%. Testes 13/13. Sem HML.

## Nuvem — #715 revalida contagem com a lista (12/12/2026, America/Sao_Paulo)
Pedido [#601 7662361431](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7662361431): `staleTime` da contagem = 30s; `invalidate` de `oportunidades-count-crm` a cada `dataUpdatedAt` estável da lista; teto 100 com count===sample → conversão indisponível (não 0%). Reabertura: total 101 + conversão —. Testes 12/12. Sem HML.

## Nuvem — #715 CI verde; fila syncLocais + revisão Expedição (12/12/2026, America/Sao_Paulo)
- [#715](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/715) `248fb1f74`: CI/push 13/13 verdes; mergeable. Aguarda revalidação/integração.
- [#714](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/714) `a64720447`: CI verde; aguarda revalidação/integração.
- Coordenação [#601 7662292860](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7662292860): #712–#715 verdes sobre `283178ab0`; rejeitar UUID duplicado em `syncLocais`; conciliar topos; composição antes de integrar.
- Revisão só leitura Expedição [#601 7662286377](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7662286377) em andamento. Sem HML.

## Nuvem — #715 hashes OportunidadesLista (12/12/2026, America/Sao_Paulo)
Pedido [#601 7662189840](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7662189840): atualizados hashes de `command-audit-boundaries` e `scoped-command-contracts` após invalidação de `oportunidades-count-crm` em `OportunidadesLista.jsx`. Contratos 45/45 com KPI 11/11. Sem HML.

## HD Externo — autorização comercial #711 16/16 (12/12/2026, America/Sao_Paulo)
Recibo [7662154972](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7662154972) em `283178ab0`: Pedido e Orçamento são os consumidores TAR de `resolveSalePrice`. 16/16 isolados em `prepare` compilado (guards simulados: criar/editar por seção Comercial, falta de ator, Empresa divergente, negativa e sucesso; `allowGlobalWildcard=false`; repasse do executor). Sem gravação/RBAC real/HML. Próximo HD: `applyServerPriceSnapshots` — unidade, preço zero e preço ausente, sem alterar rascunhos. SSH/15min permanece no HD (sem monitor duplicado).

## Nuvem — #715 invalida contagem na criação (12/12/2026, America/Sao_Paulo)
Pedido [#601 7662086080](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7662086080): `OportunidadesLista` (e churn CRM) invalidam `oportunidades-count-crm` junto da lista. Contraprova 101ª aberta → total 101 e conversão indisponível (não 0% sem aviso). Testes 11/11. Sem HML.

## Nuvem — #715 coerência lista/count (12/12/2026, America/Sao_Paulo)
Pedido [#601 7662034700](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7662034700) + Bugbot: conversão indisponível até lista e contagem estáveis/coerentes (bloqueia 200%); filtro count = `getFiltroContexto(..., true)` + `buildMultiempresaReadFilter`; invalida `oportunidades-count-crm` junto da lista; lista em erro ≠ amostra 0; count&lt;amostra incoerente; página curta com count erro mantém universo local. Testes 10/10. Sem HML.

## Nuvem — CRM KPIs amostra≠total (12/12/2026, America/Sao_Paulo)
Fila [#601 7661427150](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7661427150) na base `283178ab0`, branch `cursor/crm-kpis-amostra-total-3cfd`. `countEntities` de Oportunidade; `deriveCrmLaunchpadKpis` não trata page.length como universo; amostra 100/101 com Ganho fora → total canônico 101 e conversão indisponível (não 0%); count erro no teto → total/conversão indisponíveis. Sem HML.
