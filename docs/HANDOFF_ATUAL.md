# Handoff atual

## Quadro de retomada

Atualize a linha da frente quando mudar a versão servida, o aceite, o
responsável ou a condição de desbloqueio. Confira o último recibo antes de
agir e vincule a evidência vigente na própria linha. Registre decisões e
recibos no [STATUS_DO_PROJETO](../STATUS_DO_PROJETO.md). O STATUS também indica onde consultar os repasses anteriores.

| Frente | Última evidência revisada | Próxima entrega |
| --- | --- | --- |
| VPS TESTE | API e web em `283178ab0`, banco pronto no `/ready`. TAR de Cadastros `aabbdf099c369b47f3e1ee7cc272c5c064fe03b9` relido por SFTP, com 2.240 arquivos e SHA-256 `b849388fd3121c0ecaaf470fbe8bf5889d4b26f623d8b53022ffc1fbc0c043dc`. [Preflight do HD](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8103635414) | Nuvem/HML entrega executor aprovado para o par. HD comprova capacidade nos volumes, restauração isolada e retorno no destino. Com o aceite, publica manualmente e verifica os SHAs, banco, login e Cadastros. [Repasse vigente](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8103660309) |
| Integração e pacote | #1115 integrada à #601, que entrou na HML em `35c00224d`. O pacote oficial `f8a9f135` teve CI completo e conferência independente do ZIP, TAR e manifesto. [Recibo do artefato](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8107152696) | HD confirma o recebimento do novo artefato. A operação vigente do `aabbdf09` segue o repasse da linha VPS TESTE. |
| Legado | Acervo original de cinco pares MDF/LDF conferido. Lote `7959934841-clientes-01` sem gravação. A última tentativa encontrou a VM de legado parada e acesso negado à pasta isolada. [Inventário do HD](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8103770935) | SQL/Financeiro libera a sessão isolada para CPA ou Grupo CPA, confirma restauração, corte, vínculo e totais. Nuvem prepara a prévia da primeira empresa apta. HD aplica e relê após o aceite. [Pedido ao operador](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8104675090) |
| Base44 | A [matriz em rascunho](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/1122) registra paridade estática do ERP Integra em `7f35614e`. [Inventário inicial de rotas](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8094523866) | Nuvem confirma a revisão publicada e integra os recortes aceitos. HD verifica a revisão servida por empresa, perfil e período. |
| Modo de execução | O proprietário solicitou instruções no chat para repasse manual após retirar o gatilho. | Respeitar o modo vigente. Registrar configurações, rodadas e resultados separadamente quando houver nova autorização. |

Procedimentos: [publicação e retorno](OPERACAO_DEV_VPS.md#publicação-e-retorno-na-vps-teste),
[migração e conciliação](../PLANO_GO_LIVE.md#migração-e-conciliação-do-legado).

Para consultar recortes anteriores, use o [histórico do projeto](../STATUS_DO_PROJETO.md).
