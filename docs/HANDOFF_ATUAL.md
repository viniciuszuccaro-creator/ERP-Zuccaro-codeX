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

## Notas preservadas da PR #648

## Comercial 360 — próxima ação alinhada à parametrização (05/12/2026)
- Nuvem, [PR #648](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/648): Revisar sob parametrização; live IDs; review limpa CPA↔3Z. `initialReviewEdit` edita só EM_ABERTO; senão detalhe com histórico limpo. `proposalMode` bloqueia Revisar/GET. 17/17. Sem V24/server/Clientes.

## Comercial 360 — reset de filtros do shell no CPA↔3Z (05/12/2026)
- Nuvem, [PR #647](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/647) `e11adf698`: `liveGroupId`/`liveEmpresaId`, zera busca/responsável/período/situação; teclado setas/Home/End. Incorporada na #648 via rebase. Roteiro HML: CPA → PRODUCAO+busca → 3Z → filtros limpos.
