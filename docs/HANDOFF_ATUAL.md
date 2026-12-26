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

## Notas preservadas da PR #646

## Cadastros Gerais — lazy estados / openTiming (05/12/2026)
- Nuvem, [PR #646](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/646) `cursor/cadastros-lazy-estados-3cfd`: tiles dos 6 blocos usam `resolveCadastroTileState` (`carregando` / `sem_contexto` / `sem_permissao` / `liberado`) com `data-tile-state`, botão “Carregando…” e aria distintos; abertura bloqueada enquanto contexto/RBAC hidrata. `openCadastroEntityWindow` mede `openTimingKind`/`openTimingMs`/`openCount` como latência begin→retorno de `openWindow` (não intervalo entre cliques; P2 Codex) e passa `refreshPropsOnReuse: true` para a reabertura atualizar a barra (Bugbot). Typecheck: JSDoc sem em-dash/seta unicode. `CadastrosTableUniversal` só consulta com `activated`. Sem V24/#640/#643. Provas focadas de timing/uniqueKey verdes.
- Roteiro HML curto (login Vinícius): (1) Cadastros Gerais abre sem listagem até o clique; (2) expandir bloco e observar tile `data-tile-state`; (3) trocar CPA↔3Z e confirmar “Carregando…” (não “sem permissão”); (4) Abrir Marca — `openTimingKind=primeira` e `openTimingMs` = latência da janela; esperar e reabrir → `reabertura` com latência própria (não o tempo de espera); (5) sem contexto / sem permissão → mensagens distintas. Clientes só via #640/#643.
