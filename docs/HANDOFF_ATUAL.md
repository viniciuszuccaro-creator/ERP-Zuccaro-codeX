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

## Notas preservadas da PR #647

## Comercial 360 — reset de filtros do shell no CPA↔3Z (05/12/2026)
- Nuvem, branch `cursor/comercial-360-filtro-contexto-3cfd` (base Casa `a8a3f7e19`): o efeito de segurança da `CentralVendas360Shell` que já limpava seleção/Cliente360 ao mudar `groupId`/`empresaId`/`actorId`/`sessionIdentity` passa a zerar também `universalSearch`, `responsavelFilter`, `periodoFilter` e `situacaoId` (default `ORCAMENTOS_ABERTOS`, salvo `proposalMode`). Evita herdar busca/aba PRODUCAO de CPA ao abrir 3Z. Hooks de HML: `central360-filtro-busca`, `central360-filtro-empresa`, `data-situacao-ativa`. 14/14 testes do layout v6. Sem tocar V24, `server/*`, Clientes #640/#643 nem a #599 stale.
- Roteiro HML curto (login Vinícius): (1) Comercial → Central 360 em CPA; (2) filtrar PRODUCAO + busca de nº CPA + responsável; (3) trocar para 3Z via header ou `central360-filtro-empresa`; (4) confirmar busca vazia, período `todos`, situação default e `data-situacao-ativa=ORCAMENTOS_ABERTOS`; (5) seleção anterior sumida. Browser-testável. Baixa CR / jornada API continuam Codex/HD. Cadastros lazy permanece na #646.
