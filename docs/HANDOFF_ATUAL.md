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

## Notas preservadas da PR #748

## Legado — reversão de unidades parcialmente importadas em 14/12/2026
Nuvem — #601 (7689012844), base `283178ab0`. Composição cumulativa com #736 e #747. Validar CI e revisão antes de integrar uma única vez. O modo exclusivo de reversão preserva o hash original e só inativa unidades confirmadas e sem edição posterior. Nas novas aplicações a validação integral permanece obrigatória. Sem carga, ação do HD ou aceite novo.

## Legado — validação de unidades antes da primeira transação em 14/12/2026
Nuvem — #601 (7687956541), base `283178ab0`. Composição cumulativa com a #736. Em simulação, nome vazio, sigla ou código longos e booleano inválido nas duas posições foram rejeitados sem transação ou recibo. Conferir CI e retomada com PGlite antes de integrar uma única vez. A validação de formato não elimina falhas de banco durante a execução. Sem operação do HD ou aceite novo.

## Legado — retomada de unidades de medida em 13/12/2026
Nuvem — #601 (7678142322), base `283178ab0`. O importador recusa IDs compostos antes de processar o lote. Em isolamento, `0012` e `12` mantiveram destinos independentes nas duas ordens. Conferir CI e validar o teste PGlite na composição. Sem ação do HD, carga ou alteração na HML.
