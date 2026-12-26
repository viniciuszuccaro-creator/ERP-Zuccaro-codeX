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

## Notas preservadas da PR #745

## Legado — arquivamento da revisão de clientes em 13/12/2026 (#601, pedido 7685917722)
Nuvem — composição sobre `283178ab0` com #744, #743 e #738. Conferir `LEGACY_CLIENT_REVIEW` no CI e preservar o diário da #737 ao compor a integração. HD Externo — sem ação neste lote. Sem carga, publicação em HML ou aceite.
## Legado — origem da revisão de clientes em 13/12/2026 (#601, pedido 7684918253)
Nuvem — esta composição inclui #743 e #738. Preservar separadamente o diário da #737, compatível na simulação local. Conferir a etapa PostgreSQL do CI e validar a composição antes de integrar. HD Externo — sem ação neste lote. Sem carga, publicação ou aceite.
## Legado — CPF e CNPJ na revisão por lote em 13/12/2026 (#601, pedido 7684297503)
Nuvem — conferir no CI a regressão PostgreSQL com 14 combinações inválidas e a retomada válida. Integrar a composição uma única vez, sem reaplicar a #738. HD Externo — sem ação nesta etapa. Sem carga, publicação ou aceite.
## Legado — revisão de clientes por lote em 13/12/2026 (601, pedido 7680089586)
Nuvem — conferir no CI a regressão PostgreSQL com lotes de uma linha, hash válido, situação desconhecida e motivo desconhecido ou incompatível. A retomada após perda do recibo permanece coberta. HD Externo — sem ação neste lote. Sem carga, publicação ou aceite.
