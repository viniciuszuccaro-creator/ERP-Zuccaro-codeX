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

## Notas preservadas da PR #742

## Legado — reversão de contatos em 13/12/2026 (#601, pedido 7683913503)
Nuvem — conferir CI e revisão desta composição antes de integrar. Inclui #741 (b5b7b946c), #740 e #739. Não reaplicar essas PRs. Manter também os testes independentes da #735 ao conciliar cliente-contatos-persistence.test.ts. HD Externo — sem operação neste lote. Sem carga, publicação ou aceite em HML.
## Legado — reversão da inscrição estadual em 13/12/2026 (#601, pedido 7682908400)
Nuvem — validar o CI e a revisão desta composição antes de integrar. Ela inclui #740 (37a024f2b) e #739, sem reaplicar as anteriores. Conferir a reversão de inscrição com UUID em outra grafia e o conflito sem gravação ao reutilizar o ID da aplicação. HD Externo — sem operação neste lote. Sem carga, publicação ou aceite em HML.
## Legado — preservação da correção de nome de cliente inativo em 13/12/2026 (#601, pedido 7681976192)
Nuvem — usar esta composição no lugar da #739 após confirmar revisão e CI. Conferir preservação histórica e regressão de correção e reversão nos dois bancos de teste. Não reaplicar a #739 nem sobrescrever o histórico das demais entregas. HD Externo — sem ação neste lote. Não houve carga, publicação ou aceite em HML.
