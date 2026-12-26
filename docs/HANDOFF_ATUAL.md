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

## Notas preservadas da PR #718

## Nuvem — #718 CI verde lista settled (12/12/2026, America/Sao_Paulo)
- [#718](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/718) `29f13ddce`: CI **13/13** verde. Sem HML. SSH → HD.

## Nuvem — #718 lista settled + página curta (12/12/2026, America/Sao_Paulo)
- Ack [7664458800](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7664458800): coverage só com lista settled; selagem só no teto; 2/3 parcial. Sem HML. SSH → HD.

## Nuvem — #718 sentinela só com lista settled (12/12/2026, America/Sao_Paulo)
- Ack [7664407531](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7664407531): list refreshing + count 101 ≠ 0% via linha antiga. Sem HML. SSH → HD.

## Nuvem — #718 CI verde count↔lista (12/12/2026, America/Sao_Paulo)
- [#718](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/718) `f1b525b2b`: CI **13/13** verde. Sem HML. SSH → HD.

## Nuvem — #718 count↔lista + kpiLabel (12/12/2026, America/Sao_Paulo)
- Ack [7664286439](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7664286439): count keyed por `pedidosListUpdatedAt`; auxiliares não bloqueiam com `pedidos7d.unavailable`. Sem HML. SSH → HD.

## Nuvem — #718 teto exige count settled (12/12/2026, America/Sao_Paulo)
- Ack [7664220243](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7664220243): stale 100 refreshing no teto ≠ 0%; undated/HTTP sem fonte não confirmam. Sem HML. SSH → HD.

## Nuvem — #718 CI verde (12/12/2026, America/Sao_Paulo)
- [#718](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/718) `f687c730a`: CI **13/13** verde (Pedidos Fechados 7d amostra≠total). Sem HML. SSH → HD.

## Nuvem — #718 undated≠selagem + count refreshing (12/12/2026, America/Sao_Paulo)
- Bugbot: data inválida não sela semana; `countOk`/refreshing preserva cobertura. Sem HML. SSH → HD.

## Nuvem — #718 Bugbot escopo count + janela 7d (12/12/2026, America/Sao_Paulo)
- Count alinhado a `scopeCriteria` (empresa prop); cobertura 7d por sentinela de idade (all-time ≠ truncamento). Sem HML. SSH → HD.

## Nuvem — #718 cobertura obrigatória + TS2339 (12/12/2026, America/Sao_Paulo)
- Ack [7663977534](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7663977534): tipagem `created_date`; vazio/taxa exigem count settled; Pedido fora do piloto HTTP ≠ fonte oficial. Sem HML. SSH → HD.

## Nuvem — #718 Pedidos Fechados 7d amostra≠total + revisão Fiscal (12/12/2026, America/Sao_Paulo)
- Fila [#601 7663895240](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7663895240): `deriveFechamentoPedidos7dKpis` + `countEntities`; 101/1 faturado não afirma 0%; vazio confirmado e falha cobertos.
- Revisão Fiscal [#601 7663913303](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7663913303): Total/Rejeitadas amostra; erro→[]. Sem HML. SSH → HD.
