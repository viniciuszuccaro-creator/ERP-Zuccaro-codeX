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

## Notas preservadas da PR #713

## HD Externo — SSH / 15 min / pacote #711 (12/12/2026, America/Sao_Paulo)
- 18h53 [7660646608](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7660646608): monitor único ACTIVE/15 min; SSH bloqueado (perfil ≠ referência); sem retry.
- 19h09 [7660877801](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7660877801): **retomada nativa pós-ajuste comprovada**. #711 `283178ab0`: marcadores + manifesto; `fornecedorRead`/`tabelaPrecoHttp` true; `dataInBuild=false`; package-hml-runtime.
- Contratos locais [7661101905](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7661101905): **11/11** in-memory. Fornecedores 401/403; preço-cliente 422/zero.
- Inicialização [7661305607](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7661305607): **10/10** — marcador/SHA; serviço só com leitura on e memória off; bootstrap estático. Sem API/banco. Próximo HD: contexto/paginação preços sintéticos no artefato. SSH sem retry. Sem HML.

## #601 — syncLocais 50 + revisão ConverterOportunidade (12/12/2026)
Nuvem: teste sintético do limite de `syncLocais` (50 ok / 51 e zero rejeitam sem request) no tip Casa `283178ab0`, branch `cursor/sync-locais-limite-teste-3cfd`. Cursor: revisão só leitura de `ConverterOportunidade.jsx` — Escape/fora/X fecham durante pending; reabrir permite segundo envio. Detalhe no comentário da #601. Sem HML.
