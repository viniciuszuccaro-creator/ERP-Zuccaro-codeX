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

## Notas preservadas da PR #661

## Produtos de Revenda — composição #620/#658 (08/12/2026)

Codex aplicou os recortes `4068f692` e `6f095a4e` sobre `3f407936`. Passaram 59/59 testes locais de grade no Chromium, edição HTTP e contratos de Produto. O CI inicial falhou na prova de igualdade de VisualizadorProdutos. A correção do teste reconhece apenas o delta revisado da grade da #620 e mantém o hash histórico para o restante. Passaram 30/30 testes focados após a correção. A escrita usa os campos existentes do mestre. Estoque inicial segue dependente do inventário nativo com Empresa, local, unidade e corte.

O Antigravity confirmou grade e edição de código de barras na composição autenticada `5ce8b0cf`. Próximo Codex: CI do SHA recomposto e conferência do aceite no pacote correspondente. Antigravity revisa a interface. HD Externo confirma o relatório SCI de estoque e o vínculo de origem Produto–Empresa.
