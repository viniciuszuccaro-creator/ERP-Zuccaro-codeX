# Handoff atual

## Quadro de retomada

Atualize a linha da frente quando mudar a versão servida, o aceite, o
responsável ou a condição de desbloqueio. Confira o último recibo antes de
agir e vincule a evidência vigente na própria linha. Registre decisões e
recibos no [STATUS_DO_PROJETO](../STATUS_DO_PROJETO.md). O STATUS também indica onde consultar os repasses anteriores.

| Frente | Última evidência revisada | Próxima entrega |
| --- | --- | --- |
| Homologação local (`D:\ERP-Zuccaro-Homologacao-Local`) | Projeto de teste retirado da VPS TESTE e consolidado na branch `codex/casa-fechamento-hml-20261114` (`50d4302f`), incluindo todas as PRs de restauração Base44 e paridade já mergeadas (`#1104`–`#1184`, `#1231`, `#1236`–`#1238`). | Atualizar e validar exclusivamente em `D:\ERP-Zuccaro-Homologacao-Local` (`git pull --ff-only origin codex/casa-fechamento-hml-20261114`). A VPS (`srv1982741`) fica reservada para o **ERP final** e só receberá publicação após OK explícito do proprietário. |
| Integração e pacote | [#1145 integrada](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/1145), com pré-voo, Legado/Base44 e Dashboard/Financeiro. | Nuvem registra candidato, CI e manifesto de cada publicação; entregas em homologação seguem para `D:\ERP-Zuccaro-Homologacao-Local`. |
| Legado | Backup oficial e fonte única de 28/12/2026. Inventário conferido na VPS TESTE com 1.377 arquivos e 4.655 tabelas em nove bases. [Evidência](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/issues/1146#issuecomment-8195015913) | Use a [referência oficial e o plano de transferência](LEGADO_OFICIAL_2026-12-28.md) em `D:\ERP-Zuccaro-Homologacao-Local`. Restaurar e validar toda a homologação local antes de liberar o ERP final na VPS. Comparar contagens totais e ativas. |
| Base44 | A matriz de paridade estática do ERP Integra em `7f35614e` foi integrada na [#1143](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/1143) e as PRs de restauração (`#1104`–`#1184`) já estão na `codex/casa-fechamento-hml-20261114`. | Validar as rotas, perfis, Cadastros Gerais e Dashboard diretamente em `D:\ERP-Zuccaro-Homologacao-Local` com dados locais antes da publicação final na VPS. |
| Modo de execução | O proprietário solicitou instruções no chat para repasse manual após retirar o gatilho. | Respeitar o modo vigente. Registrar configurações, rodadas e resultados separadamente quando houver nova autorização. |

Procedimentos: [publicação e retorno](OPERACAO_DEV_VPS.md#publicação-e-retorno-na-vps-teste),
[migração e conciliação](../PLANO_GO_LIVE.md#migração-e-conciliação-do-legado).

Para consultar recortes anteriores, use o [histórico do projeto](../STATUS_DO_PROJETO.md).
