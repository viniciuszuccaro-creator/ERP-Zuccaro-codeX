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

## Notas preservadas da PR #716

## Nuvem — #716 localId com letras (12/12/2026, America/Sao_Paulo)
- [#601 7663058211](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7663058211): `localId` do teste passou a ter letras — `toUpperCase()` deixa de ser no-op e detecta regressão update×create. Sem HML.

## Nuvem — #716 create≠update UUID (12/12/2026, America/Sao_Paulo)
- [#601 7662937854](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7662937854): syncLocais rejeita create que reutiliza ID de update/alvo (case-insensitive); preserva [A,B] e update+purposes. Teste com UUID alfabético. Sem HML.

## Nuvem — #716 CI verde (12/12/2026, America/Sao_Paulo)
[#716](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/716) `5d4475791`: CI/push 13/13 verdes. syncLocais rejeita UUID duplicado em creates. Aguarda revalidação/integração. Sem HML.

## Nuvem — syncLocais UUID duplicado + revisão Expedição (12/12/2026, America/Sao_Paulo)
### syncLocais (#601 7662292860)
Branch `cursor/sync-locais-uuid-duplicado-3cfd` sobre `283178ab0`: `CLIENTE_LOCAIS_SYNC_INVALID` se duas `create` devolvem o mesmo UUID (case-insensitive). Preserva duas criações distintas e `update`+`purposes` no mesmo ID. Teste em `cliente-local-batch-http.test.js` (separado da #713). Sem HML.
### Revisão só leitura Expedição (#601 7662286377) — SHA `283178ab0`
- `Expedicao.jsx` L101–108: lista `Entrega` limite **100**.
- L110–128: `countEntities` em `entregas-count` **não é lido** (sem `data`); cartões L192–199 usam só `entregasFiltradas.length` / `.filter`.
- `KPIsExpedicao.jsx`: cartão **Entregue** = `statusCounts.entregue`; só mostra `—` se `unavailable`; **não** distingue amostra de total.
Simulação (valores exibidos):
| Caso | total (interno) | Entregue UI | unavailable |
| 101 entregas, única Entregue na pos. 101 | 100 | **0** | false |
| Grupo/lista vazia | 0 | **0** | false |
| Falha de leitura lista | null | **—** | true |
ID revisão: `7662286377`. Sem edição/HML.
### Coordenação #712–#715
CI verdes sobre `283178ab0`: #712 `dc0783a13`, #713 `edeafc44f`, #714 `a64720447`, #715 `248fb1f74` (+ tip `ee0d07db4`). Revalidar #714/#715 e composição antes de integrar.
