# Handoff atual

## Destino vigente

A homologação do ERP ocorre exclusivamente em `D:\ERP-Zuccaro-Homologacao-Local`.
O proprietário informou a migração do ambiente de teste para esse diretório.
A VPS final só recebe uma versão após autorização explícita do proprietário.
As versões e evidências antigas ficam registradas no histórico do projeto.

## Quadro de retomada

Atualize a linha da frente quando mudar a versão servida, o aceite, o
responsável ou a condição de desbloqueio. Confira o último recibo antes de
agir e vincule a evidência vigente na própria linha. Registre decisões e
recibos no [STATUS_DO_PROJETO](../STATUS_DO_PROJETO.md). O STATUS também indica onde consultar os repasses anteriores.

| Frente | Última evidência revisada | Próxima entrega |
| --- | --- | --- |
| Homologação local | Destino definido pelo proprietário em `D:\ERP-Zuccaro-Homologacao-Local`. A revisão em uso no Windows aguarda confirmação por SHA. | Receber a candidata no diretório local, preservar banco e anexos e verificar API, web, `/ready`, login, Cadastros, IA, RBAC e isolamento com duas empresas. Registrar a revisão aplicada e o ponto de retorno. |
| Integração e pacote | A revisão integrada e os resultados dos testes acompanham o pacote de código. | Conferir o SHA entregue e o SHA aplicado no Windows. A promoção da mesma revisão para a VPS final depende do aceite explícito. |
| Legado | EMP01/CPA restaurado em ambiente isolado e somente leitura. O lote `7959934841-clientes-01` tem cruzamento de 19.431 chaves de EMP01 com o cadastro histórico EXETPS, incluindo 66 em múltiplos códigos. O manifesto ainda não autoriza importação. Nenhuma carga comprovada. [Restauração](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8128135589) · [Proveniência](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8128221608) · [Conciliação](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8128233138) | SQL/Financeiro confirma a fonte, o vínculo por estabelecimento e o corte com fuso. HD e Nuvem fecham a prévia da fatia apta, preservam ambiguidades em revisão e, com o aceite, aplicam e releem o lote na homologação local. |
| Base44 | A matriz de paridade estática do ERP Integra em `7f35614e` foi integrada na [#1143](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/1143). | Nuvem confirma a referência publicada e os recortes presentes na candidata. HD confere as rotas efetivamente servidas na homologação local, por empresa, perfil e período. |
| Modo de execução | O proprietário solicitou instruções no chat para repasse manual após retirar o gatilho. | Respeitar o modo vigente. Registrar configurações, rodadas e resultados separadamente quando houver nova autorização. |

Para restauração e conciliação, consulte o [plano de migração](../PLANO_GO_LIVE.md#migração-e-conciliação-do-legado).

Para consultar recortes anteriores, use o [histórico do projeto](../STATUS_DO_PROJETO.md).
