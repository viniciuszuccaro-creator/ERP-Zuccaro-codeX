# Handoff atual

## Quadro de retomada

Atualize a linha da frente quando mudar a versão servida, o aceite, o
responsável ou a condição de desbloqueio. Confira o último recibo antes de
agir e vincule a evidência vigente na própria linha. Registre decisões e
recibos no [STATUS_DO_PROJETO](../STATUS_DO_PROJETO.md). O STATUS também indica onde consultar os repasses anteriores.

| Frente | Última evidência revisada | Próxima entrega |
| --- | --- | --- |
| VPS TESTE | Última versão observada: API e web em `283178ab0`, banco pronto. TAR `aabbdf09` conferido em staging por SFTP e cópia de retorno conferida pelo HD. [Staging](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8103635414) · [Retorno disponível](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8121810206) | HD reconfirma a versão servida e compartilha os candidatos revisáveis pelo canal privado. Nuvem/HML entrega o executor aprovado. HD valida capacidade, restaura o backup real da HML em ambiente isolado e ensaia o retorno antes da troca. Após publicar, confirma SHAs, /ready, login e Cadastros. [Repasse vigente](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8127287762) |
| Integração e pacote | [#1145 integrada](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/1145), com pré-voo, Legado/Base44 e Dashboard/Financeiro. | Nuvem registra candidato, CI e manifesto de cada publicação. A janela de `aabbdf09` segue pelo repasse da linha VPS TESTE. |
| Legado | EMP01/CPA restaurado em ambiente isolado e somente leitura. O lote `7959934841-clientes-01` tem cruzamento de 19.431 chaves de EMP01 com o cadastro histórico EXETPS, incluindo 66 em múltiplos códigos. O manifesto ainda não autoriza importação. Nenhuma carga comprovada. [Restauração](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8128135589) · [Proveniência](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8128221608) · [Conciliação](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8128233138) | SQL/Financeiro confirma a fonte, o vínculo por estabelecimento e o corte com fuso. HD e Nuvem fecham a prévia da fatia apta, preservam ambiguidades em revisão e, com o aceite, aplicam e releem o lote em TESTE. |
| Base44 | A matriz de paridade estática do ERP Integra em `7f35614e` foi integrada na [#1143](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/1143). | Nuvem confirma a referência publicada e os recortes presentes na candidata. HD confere as rotas efetivamente servidas em TESTE, por empresa, perfil e período. |
| Modo de execução | O proprietário solicitou instruções no chat para repasse manual após retirar o gatilho. | Respeitar o modo vigente. Registrar configurações, rodadas e resultados separadamente quando houver nova autorização. |

Procedimentos: [publicação e retorno](OPERACAO_DEV_VPS.md#publicação-e-retorno-na-vps-teste),
[migração e conciliação](../PLANO_GO_LIVE.md#migração-e-conciliação-do-legado).

Para consultar recortes anteriores, use o [histórico do projeto](../STATUS_DO_PROJETO.md).
