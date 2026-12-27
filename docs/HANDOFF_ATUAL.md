# Handoff atual

## Quadro de retomada

Atualize a linha da frente quando mudar a versão servida, o aceite, o
responsável ou a condição de desbloqueio. Confira o último recibo antes de
agir e vincule a evidência vigente na própria linha. Registre decisões e
recibos no [STATUS_DO_PROJETO](../STATUS_DO_PROJETO.md). O STATUS também indica onde consultar os repasses anteriores.

| Frente | Última evidência revisada | Próxima entrega |
| --- | --- | --- |
| VPS TESTE | Candidato da janela atual: `aabbdf09`, TAR conferido em staging. Última versão servida: API e web em `283178ab0`, com banco OK no `/ready`. O ensaio isolado em Windows confirmou os dois SHAs e o retorno, com `/health` 200. [Staging e versão servida](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/issues/1146#issuecomment-8129221837) · [Ensaio](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/issues/1146#issuecomment-8129258436) | HML designa o backup e entrega ao HD o executor Linux aprovado. HD registra a restauração isolada do backup real e o ensaio operacional de retorno antes da troca manual. O aceite autenticado de `aabbdf09` está pendente. Após a troca, conferir API, web, banco, login e Cadastros na URL TESTE. [Repasse vigente](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/issues/1146#issuecomment-8129625134) |
| Integração e pacote | Código integrado no SHA `4fd8883c7b45d9a171a687827d9d15ac3fc36bd4`, com #958, #1143, #1144 e #1145 na branch HML. CI `52162069266` concluído. O HD conferiu ZIP, TAR, 2.240 arquivos do manifesto e marcadores API/web do artefato `17997431180`. [CI e artefato](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/52162069266) · [Recibo HD](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/issues/1146#issuecomment-8129221837) | `4fd8883c` fica para a janela seguinte. Versão servida e aceite autenticado desse pacote estão pendentes. A janela atual segue com `aabbdf09`. |
| Legado | O HD cruzou 22.895 chaves EXETPS do lote `7959934841-clientes-01` em leitura isolada: 19.365 exclusivas do recorte fiscal de CPA, 66 compartilhadas em revisão e 3.464 fora do recorte fiscal. O laboratório PostgreSQL do HD comprovou restauração com dados sintéticos. [Triagem](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/issues/1146#issuecomment-8129486596) · [Laboratório](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/issues/1146#issuecomment-8129617840) | SQL/Financeiro confirma fonte, vínculo por estabelecimento, semântica de condição de pagamento e datas, corte com fuso e posição SCI. Operador do clone TESTE entrega extrato de mestres e vínculos no mesmo snapshot. Nuvem prepara a prévia. HD aplica e relê somente após aceite. [Prévia](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/issues/1146#issuecomment-8128687384) · [Campos pendentes](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/issues/1146#issuecomment-8129480947) |
| Base44 | A matriz de paridade de ERP Integra foi composta pela #1143 e integrada pela #1145. O repositório de referência está em `7f35614e`. [Matriz e inventário](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/1122) | Nuvem confirma a revisão publicada do Base44, compara com a versão servida e valida Cadastros, Comercial 360 e Dashboard por empresa, perfil e período. |
| Modo de execução | Repasse manual. A #601 preserva os recibos históricos. A #1146 concentra os repasses atuais. | Registrar entrega, execução e aceite separadamente. [Fila vigente](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/issues/1146) |

Procedimentos: [publicação e retorno](OPERACAO_DEV_VPS.md#publicação-e-retorno-na-vps-teste),
[migração e conciliação](../PLANO_GO_LIVE.md#migração-e-conciliação-do-legado).

Para consultar recortes anteriores, use o [histórico do projeto](../STATUS_DO_PROJETO.md).
