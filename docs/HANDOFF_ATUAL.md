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

## Notas preservadas da PR #779

## Comercial 360 — reenvio entre parcelas em 14/12/2026
Nuvem — #601 (7706742730). Candidata cumulativa sobre 283178ab0 inclui até #775 1a2c819df. Não reaplicar os deltas de origem. Conferir no CI a perda de resposta na primeira parcela, falha na segunda e reenvio da primeira com o mesmo UUID, além da nova baixa após estorno. Prova local isolada dos handlers 5/5, sem Chromium local. O mapa é restrito ao componente montado e ao contexto atual. Sem publicação em HML ou aceite.

## Comercial 360 — nova baixa após estorno em 14/12/2026
Nuvem — contraprova da #601 (7705444477), sobre #773 em `b672ae54b`. Guardar o identificador na falha de leitura e encerrar a pendência após estorno confirmado do evento correspondente. Validar revisão e CI do recorte antes de compor a sequência #768 → #771 → #772 → #773 e a correção do estorno. HD Externo aguarda candidata integrada. R2 segue em decisão própria.

## Comercial 360 — reenvio da baixa após falha de consulta em 14/12/2026
Nuvem — contraprova da #601 (7704991271), sobre #772 em `d9c3d69f`. Preservar o identificador da baixa quando a leitura de títulos falhar, mantendo a limpeza da grade e a invalidação em troca de contexto. A regressão falhou antes e passou após a correção no Chromium com API simulada. Próximo passo da Nuvem é revisar e validar o CI da composição. HD Externo aguarda uma candidata integrada antes de operar na HML.

## Comercial 360 — estorno pelo formulário de títulos em 14/12/2026
Nuvem — estorno pela tela sobre o cliente #771 `def1aca3`. Chromium sintético cobriu baixa, repetição, releitura após estorno, ausência de permissão, troca de contexto e falha de releitura após confirmação. A API do teste é simulada. Próximo: integrar após revisão, verificar o DDL candidato e provar o percurso completo em clone autorizado antes do aceite HML. HD Externo — sem operação nesta rodada.

## Comercial 360 — cliente HTTP de baixas e estorno em 14/12/2026
Nuvem — base #768. Interface pode usar `pedidos.consultarBaixas(id, { parcela, limite, cursor, signal })` e `pedidos.estornarBaixa(id, { parcela, evento, valor, motivo }, { signal })`. O cursor pertence à parcela e ao contexto atual. Reconsultar `titulos` após o comprovante e preservar os deltas de interface da #601, inclusive as funções de estado financeiro. HD Externo — sem operação nesta entrega.

## Comercial 360 — regressão Unicode do estorno em 14/12/2026
Nuvem — #601, origem 7703717395. Composição cumulativa de #764 e #766 (`1caf0b4a6`) com correção no motivo. Conferir no CI o teste de composição com PostgreSQL, incluindo 422 sem UPDATE para `A😀`, saldo e auditoria intactos, aceite de `AB😀` e repetição no limite de 500 pontos. Integrar a composição uma única vez, sem reaplicar as duas PRs. HD Externo — sem operação nesta entrega.

## Comercial 360 — consulta das baixas da parcela em 14/12/2026
Nuvem — base #764 `52829c15`. GET `/api/v1/pedidos/:id/titulos/baixas` exige `parcela`, usa `limite` até 50 e aceita `cursor`. Devolve `baixas` com pedido, parcela, evento, valor decimal e indicação de estorno, além de `proximo_cursor`. Interface liga o seletor existente ao contrato, apresenta o motivo no comando de estorno e relê o saldo oficial pela consulta autorizada. HD Externo — sem operação nesta rodada.

## Comercial 360 — estorno de baixa em 14/12/2026
Nuvem — estorno de baixa no contrato oficial de Pedido. Em clone descartável, conferir o SQL candidato, actor/RBAC, motivo, resposta limitada e saldo reaberto. Próximo de backend/interface: leitura autorizada dos eventos da parcela e ligação pelo formulário oficial. HD Externo — sem operação ou aplicação de DDL nesta entrega.
