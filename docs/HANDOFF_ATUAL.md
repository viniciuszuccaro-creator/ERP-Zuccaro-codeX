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

## Notas preservadas da PR #719

## Nuvem — #719 unavailable sobre valor (13/12/2026, America/Sao_Paulo)
- Rótulo fiscal: `unavailable` → `—` mesmo com cache numérico; `ready` 0 e `amostra` positivos preservados.
- Ack [#601 7665226350](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7665226350). Sem HML.

## Nuvem — #719 query desabilitada → — (13/12/2026, America/Sao_Paulo)
- Sem contexto/permissão: `queriesEnabled: false` → indisponível (`—`), não `…`.
- Bugbot thread disabled queries. Sem HML. SSH → HD.

## Nuvem — #719 rótulos fiscais loading/erro/—/0 (13/12/2026, America/Sao_Paulo)
- `resolveFiscalKpiDisplayState` + `resolveFiscalKpiLabel`: count pendente → `…`; erro → `Erro`; HTTP off → `—`; vazio confirmado → `0`.
- Ack [#601 7665047421](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7665047421). Sem HML. SSH → HD.

## HD Externo — recibo SSH/15 min (13/12/2026 00h09 America/Sao_Paulo)
Prova [#601 7664921888](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7664921888) (pedido 7664787936, base `283178ab0`):
- Retomada nativa **ACTIVE / 15 min** comprovada; **um único** monitor Windows (sem duplicata).
- Diagnóstico local adicional: agente SSH parado; consulta de identidades indisponível; nenhuma chave pública local corresponde à referência; identidade de runtime ausente; nenhuma conexão TCP com destino/porta do alias.
- Agente parado sozinho não explica a recusa. Sem nova tentativa, mudança de serviços, permissões ou deploy.
- Próximo HD: retomar leitura autenticada após disponibilizar no executor o perfil previamente autorizado ou sessão privada verificável; repetir diagnóstico remoto só com mudança comprovada.
- Nuvem: não opera SSH/VPS; independente frontend (#718/#719/#720) segue.

## Nuvem — #719 typecheck KPIsFiscal props (12/12/2026, America/Sao_Paulo)
- TS2463: destructuring opcional → `props = {}`. Sem HML. SSH → HD.

## Nuvem — #719 falso zero no teto + boundary test (12/12/2026, America/Sao_Paulo)
- Teto 100/100: cobertura parcial até a lista revalidar (lista stale + count fresco ≠ Rejeitadas 0).
- `refetchOnMount: 'always'` na listagem; `context-read-boundaries` injeta `FISCAL_NOTAS_LIST_LIMIT`.
- Ack [#601 7664804805](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7664804805). Sem HML. SSH → HD.

## PRIORIDADE MÁXIMA — SSH / 15 min → HD Externo (12/12/2026, America/Sao_Paulo)
Encaminhado ao Codex HD Externo pela [#601 7664787936](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7664787936).
1. Diagnosticar a conexão SSH anteriormente autorizada.
2. Verificar identidade configurada e sessão privada.
3. Verificar retomada automática a cada 15 minutos.
4. Não instalar monitores duplicados.
5. Registrar prova de funcionamento no GitHub (sem credenciais).
6. Não alterar permissões e não fazer deploy.
Nuvem mantém desenvolvimento independente (frontend Gate/fail-closed). Sem HML nesta ponta.

## Nuvem — #719 Bugbot count scope + refresh (12/12/2026, America/Sao_Paulo)
- Count via `buildMultiempresaReadFilter` (mesmo escopo da lista); refreshing sob o teto preserva zeros. Sem HML. SSH → HD.

## Nuvem — #719 Fiscal KPIs amostra≠total + revisão Widget (12/12/2026, America/Sao_Paulo)
- Fila [#601 7664670097](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7664670097): `deriveFiscalStatusCounts` + count; 101/1 rejeitada não afirma 0.
- Revisão Widget [#601 7664678476](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7664678476): limit 50, Fechados=automação. Sem HML. SSH → HD.
