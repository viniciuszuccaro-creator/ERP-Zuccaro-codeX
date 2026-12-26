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

## Cursor — merge #598 com Casa tip c9a67d08 (21/12/2026 America/Sao_Paulo)
Conflito só em `STATUS_DO_PROJETO.md` e `docs/HANDOFF_ATUAL.md`. O histórico vigente da Casa `c9a67d082` foi mantido no topo. Os prepends da retomada bc-d973 da #598 seguem depois desse histórico, sem apagar nenhum dos dois lados. `HANDOFF.md` continua o handoff da retomada. Sem conflito de código.

## Cursor — merge #598 com Casa tip 0ee16ad62 (2026-11-23 America/Sao_Paulo)
Conflitos só STATUS/HANDOFF — prepends HANDOFF #598 + CPA3 Casa `0ee16ad62`.
Sem conflito de código.

## Cursor — merge #598 com Casa tip 56222f6cc (2026-11-23 America/Sao_Paulo)
Conflitos só STATUS/HANDOFF — prepends Cursor handoff + CPA3 Casa.
Sem conflito de código. Tip Casa `56222f6cc`.

## Cursor — transcript bc-d973 lido + HANDOFF enriquecido (2026-11-23 America/Sao_Paulo)
`HANDOFF.md` atualizado com cronologia Bugbot do transcript, §4.6 da
instrução 15/11, trilha #350 separada e §13. Tip Casa `bf2f02810`; tip
Cursor PR596 `1a5bc05ea`. Próximo código: branch a partir da PR596.

## Cursor — retomada bc-d973626e (2026-11-23 America/Sao_Paulo)
Handoff canônico de retomada: **`HANDOFF.md`** (raiz). Tip Casa base
`bf2f02810`. Tip Cursor PR596 preservado `1a5bc05ea`. Escopo Cursor:
frontend/Central360; Completo/endereços/HML/deploy = Casa. Contrato
financeiro clone documentado no HANDOFF §7; UI HTTP permanece indisponível
até promote. P1 #598: lote 5.423 = encerrado (5384 revisão + 39 histórico);
**não reaplicar** — alinhado ao recibo deste tip.
