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

## Notas preservadas da PR #751

## Clientes do legado — recibos e Grupo em 14/12/2026
Nuvem — #601 (7692826613), base `283178ab0`. Esta composição inclui #732 (`e1341155c`). Integrar uma só vez após revisão e CI. O teste sintético cobre retomada após interrupção, reversão repetida, isolamento e revogação de permissão.
HD Externo — sem operação neste lote. HML e aceite pendentes.

## Clientes do legado — hashes por lote em 13/12/2026
Nuvem — #601 (7674411375), base `283178ab0`. Conferir no CI o teste de retomada 2+1 em PGlite. Para itens INSERTED, `payloadSha256` identifica o conteúdo aprovado e `appliedPayloadSha256` identifica o conteúdo com o ID do lote. O formato anterior só é convertido em memória após conferir o hash de lote. Conciliar as entradas de STATUS e HANDOFF na integração.
HD Externo — sem carga ou publicação neste lote. HML e aceite pendentes.
