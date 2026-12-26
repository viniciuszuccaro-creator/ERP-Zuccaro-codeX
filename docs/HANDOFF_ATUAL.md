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

## Notas preservadas da PR #722

## Nuvem — #722 Abrir rascunho exige editar (13/12/2026, America/Sao_Paulo)
- `canDraft` só com `cliente_local.editar` (criar sozinho não habilita; evita 403 no save com UUID inativo).
- Ack [#601 7665866325](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7665866325). Sem HML.

## Nuvem — #722 reconcile tipo do persist (13/12/2026, America/Sao_Paulo)
- Carimbo parcial: `tipo_endereco` do listLocais vence o create provisório; retry do `reconciledCase` direto → 1 update + 1 create, FISCAL+ENTREGA.
- Ack [#601 7665620946](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7665620946). Sem HML.

## Nuvem — #722 peels ancestrais UUID (13/12/2026, America/Sao_Paulo)
- `clienteDocumentoHunks` peela normalize→`isClienteLocalCanonicalId` + preflight; restaura pins document/operational.
- CI frontend: 8 falhas de hunk; corrigido. Sem HML.

## Nuvem — #722 reconcile/preflight UUID case (13/12/2026, America/Sao_Paulo)
- `byId` e preflight do formulário usam `normalizeClienteLocalCanonicalId`; carimbo preserva codigo/FISCAL+ENTREGA; edit não exige principal/inativar indevido.
- Ack [#601 7665477137](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7665477137). Sem HML.

## Nuvem — UUID locais case-insensitive + revisão Produção (13/12/2026, America/Sao_Paulo)
- Sync locais: `normalizeClienteLocalCanonicalId` em validação/retenção (atômico+legado); duplicata por casing falha antes de escrita.
- Revisão Produção @ `283178ab0`: KPIs na amostra 100; cenário 101/1 → Total 100 / Finalizadas 0; sem badge; precisa PR amostra≠total.
- Ack [#601 7665423532](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7665423532) / [7665425415](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7665425415). Sem HML.
