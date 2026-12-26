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

## Notas preservadas da PR #630

- **Preços históricos, montagem para revisão:** a fixture usa o middleware Supabase do ERP com provedor e lookup de perfil sintéticos. Sem token e com token inválido retornaram 401. Cabeçalho de ator divergente retornou 403. A rota segue montada só no ensaio. A proposta operacional é montar o router candidato em `server/src/app.ts` após autenticação, escopo e contexto de banco e antes de `createApiRouter`, para que `/historico` seja resolvido antes de `/:tabelaId`. A revisão do canal deve conferir o delta exato da montagem e os guardas históricos. HD Externo verifica schema e SELECT efetivo no clone antes da habilitação.

- **Preços históricos, guardas do canal:** o CI de `a635d12b` rejeitou mudanças no router operacional protegido. A rota foi isolada em `precosHistoricosCandidate.ts` e o router e a configuração operacionais foram restaurados. A montagem oficial requer revisão do canal de publicação. O ensaio HTTP e 22 testes de integridade passaram localmente.

- **Preços históricos, candidata da Nuvem:** projeção em `server/schema-candidates/precos_ajustes_historicos.sql`, rota candidata GET `/api/v1/tabelas-preco/historico` montada apenas no ensaio Express. Em Express + PGlite, oito eventos em duas páginas, 403 sem permissão, 400 sem Empresa e outra Empresa vazia. Preço oficial, snapshot do Pedido e contagens iguais após a leitura. Corrigida a falha do catálogo canônico movendo o DDL para schema candidato. A validação remota de `a635d12b` está no run `46934222676`. A composição atual requer CI próprio. HD Externo: validar conexão autenticada, contexto e SELECT efetivo no clone antes de habilitar a rota.
