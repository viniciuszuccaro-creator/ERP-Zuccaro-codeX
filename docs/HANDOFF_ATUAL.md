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

## Notas preservadas da PR #717

## Nuvem — #717 CI verde escopo freeze (12/12/2026, America/Sao_Paulo)
- [#717](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/717) `85fb871bd`: CI 13/13 verde (escopo congelado A→B no submit). Sem HML. SSH → HD.

## Nuvem — #717 escopo congelado A→B (12/12/2026, America/Sao_Paulo)
- [#601 7663453304](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7663453304): submit congela empresa; invalidate/audit/cancelQueries no escopo A; seletor desabilitado em pending. Sem HML.

## Nuvem — #717 CI verde 288a8a41a (12/12/2026, America/Sao_Paulo)
- [#717](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/717) 13/13 CI OK (KPIs amostra≠total + invalidate pós-criar). Aguarda review/merge. SSH → HD. Sem HML.

## Nuvem — #717 invalidate cartões pós-criar (12/12/2026, America/Sao_Paulo)
- [#601 7663336515](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7663336515): FormularioEntrega invalida `entregas`+`entregas-count` empresa/grupo (0→1 sem reabrir). Sem HML.

## Nuvem — #717 romaneio/parcial + count id (12/12/2026, America/Sao_Paulo)
- [#601 7663284002](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7663284002): EM_ROMANEIO/ENTREGUE_PARCIAL fora dos cartões; lista vazia+count 12 não zera; Entrega.count recusa filtro id. Sem HML.

## Nuvem — #717 count refreshing no teto (12/12/2026, America/Sao_Paulo)
- Bugbot: count `refreshing` no limit=100 não confirma universo (evita Entregue 0 stale). Sem HML.

## Nuvem — #717 CI: Entrega.count hunk + status_code (12/12/2026, America/Sao_Paulo)
- [#601 7663223293](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7663223293): hunk autorizado `Entrega.count`; `kpisUnavailable` restaurado; cartões priorizam `status_code` HTTP. Sem HML.

## Nuvem — #717 Bugbot + #716 CI (12/12/2026, America/Sao_Paulo)
- #717: count=100 confirma universo; count refreshing preserva KPIs; `Entrega.count` via `meta.total` no piloto HTTP.
- #716 `7c162380a` CI 13/13. Sem HML. SSH → HD.

## Nuvem — Expedição KPIs amostra + Fechamento 7d (12/12/2026, America/Sao_Paulo)
- Revisão Fechamento [7663118221](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7663118221): Pedidos Fechados (7d) em `283178ab0` → 0/100/0% sem sinalizar amostra.
- Branch `cursor/expedicao-kpis-amostra-total-3cfd`: count alimenta cartões; Entregue null sob cobertura parcial (101ª fora). Sem HML. SSH → HD.
