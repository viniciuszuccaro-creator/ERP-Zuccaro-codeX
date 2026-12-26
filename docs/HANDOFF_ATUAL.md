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

## Notas preservadas da PR #609

## Nuvem — composição de Preços na base 287437b7 (04/12/2026)

- PR #609, fonte `ec9fd019` sobre integração `287437b7`. O conflito ficou restrito a este HANDOFF. Os registros de ambas as linhas foram preservados.
- Prova local: 56 testes web, incluindo as quatro grades montadas em Chromium, e 16 testes de API passaram. A releitura HTTP após reiniciar preservou o código sintético `001` e a edição conjunta. O [CI de 3101f584](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/47333953086) passou. A atualização até d73af840 alterou somente documentação. O ensaio autenticado segue pendente. HD Externo mantém a comprovação do registro real em clone, sem atribuir Empresa por hipótese.

## Nuvem — correção da tipagem na PR #609

- O CI de `4dc4d02d` falhou na verificação de tipos do frontend. Nuvem anotou as opções e o sinal de cancelamento do cliente HTTP de Preços. Os 46 testes HTTP focados passaram após a correção.
- O build local HTTP com as duas opções de Preços habilitadas compilou. O empacotador oficial limpa variáveis Vite externas e ainda não habilita essas opções. A habilitação precisa ser incorporada ao pacote candidato após a prova de schema e permissões do HD Externo.

## Nuvem — código legado visível em Preços

- PR #609. A grade oficial mostra Código e Código legado em colunas distintas. O detalhe também mostra o código legado quando presente. O teste Chromium validou a exibição do código oficial sintético `000842` e do legado literal `001`, incluindo zeros à esquerda. Passaram os 23 testes locais.
- O CI de `04046aca` ainda executava frontend e backend na consulta anterior ao push. HML e origem da Tabela 001 real continuam pendentes de homologação autenticada.

## Nuvem — releitura HTTP da Tabela de Preço

- PR #609. Ensaio HTTP local com banco PGlite sintético criou cabeçalho e item, editou os dois em conjunto e recriou a aplicação sobre o mesmo banco. A releitura oficial confirmou preço com seis casas, ID do item, nome e código legado literal `001`. Outra Empresa obteve 404.
- O código oficial tem restrição de seis dígitos. O ensaio preserva `001` em `codigo_tabela_legado`, sem substituir o código oficial. A busca oficial passou a consultar também esse campo. A origem e o escopo do registro real seguem pendentes; o ensaio não usou a HML.
- Nuvem mantém a homologação autenticada em nova sessão após o gate de schema do HD Externo.

## Nuvem — inclusão de item de Preços pelo cadastro mestre

- PR #609. O detalhe oficial permite buscar produto por nome ou código e incluir um item com a unidade principal e o ID do produto mestre. A inclusão segue no mesmo PATCH que cabeçalho, reajustes e inativações, sob a opção de escrita oficial.
- Passaram 23 testes locais, incluindo o cenário montado em Chromium que envia as quatro alterações juntas e confere os dois IDs mestres e o preço decimal. O seletor consulta os primeiros 20 resultados por busca; a inclusão usa a unidade principal. A homologação com persistência em nova sessão da HML segue pendente.

## Nuvem — inativação de itens pelo detalhe de Preços

- PR #609. No modo de escrita oficial, o operador marca os itens a inativar e confirma junto com nome e preços no mesmo PATCH. Itens marcados não são enviados também para atualização. Após o salvamento, a tela relê a página de itens ativos.
- Passaram 23 testes locais, incluindo a grade Chromium com alteração de nome, atualização de um preço e inativação de outro item no mesmo comando. A gravação na HML e a inclusão de itens pela interface seguem pendentes.

## Nuvem — edição pelo detalhe oficial de Preços

- PR #609. Com leitura oficial e `VITE_ERP_HTTP_TABELA_PRECO_WRITE=true`, o detalhe permite editar o nome e o preço dos itens da página em um único PATCH. A API valida as permissões e a Empresa. O teste Chromium confirmou o envio conjunto, a preservação das seis casas decimais e a nova leitura do cabeçalho.
- Inclusão e inativação de itens pela interface, edição dos demais campos e homologação autenticada em nova sessão permanecem na fila da Nuvem. A opção de escrita segue desativada na HML. O recibo da Empresa `2f3eee8e` registra o runtime publicado preparado para ensaio de Pedidos no clone, com o HTTP ainda pendente.

## Nuvem — descrição de produto e unidade no detalhe de Preços

- PR #609. A API inclui a descrição do produto e a sigla da unidade na mesma consulta paginada dos itens. A descrição respeita Grupo e Empresa; a unidade pertence ao Grupo. Os IDs continuam disponíveis quando os rótulos não são resolvidos.
- Passaram os 15 testes locais de Preços, a verificação de tipos, o teste específico dos dois rótulos e os quatro testes de grade em Chromium. Ainda falta validar a consulta com o papel efetivo da API no clone da HML. Edição pela tela e aplicação na HML seguem pendentes.

## Nuvem — detalhe oficial de Tabelas de Preço

- PR #609. A grade oficial abre o cabeçalho e os itens ativos em páginas de 20, com sessão autenticada e fechamento do detalhe ao trocar de contexto. O teste Chromium leu o cabeçalho, avançou à página 2 de itens e confirmou o fechamento ao sair da Empresa. Quatro grades montadas e 235 regressões passaram.
- O detalhe exibe IDs de produto e unidade fornecidos pelo contrato. Nuvem mantém a ligação da edição ao contrato oficial e a resolução dos rótulos como próximos recortes. A flag de leitura ainda está desativada na HML.
- Empresa registrou isolamento SQL de Pedidos no clone em `f2fba443` e os marcadores de prova HTTP do CI em `591688d0`. Falta combinar o runtime publicado com o schema e as permissões específicas do clone. Nenhuma carga da Tabela 001.

## Nuvem — grade oficial de Tabelas de Preço

- PR #609. A entrada existente em Cadastros usa a API oficial quando `VITE_ERP_HTTP_TABELA_PRECO_READ=true` no build HTTP. A grade exige Empresa, usa busca e paginação do servidor e bloqueia comandos de escrita legados neste modo. A flag segue sem ativação na HML.
- O teste montado em Chromium com dados sintéticos validou página 2, busca pelo código literal 001, troca CPA → Grupo → 3Z e bloqueio de escrita. Passaram as quatro grades montadas e os 235 testes relacionados ao visualizador e ao bloco Produtos.
- Nuvem mantém o detalhe e a integração do formulário como próximos recortes. O HD Externo mantém o ensaio do schema e das permissões da HML.

## Nuvem — isolamento de contexto em Preços

- PR #609. O cliente de Preços cancela a requisição ao receber um evento de mudança de sessão ou contexto. O teste CPA → 3Z → CPA confirmou o descarte da resposta antiga mesmo quando o transporte retorna após o cancelamento. Suítes HTTP de Preços e Fornecedores em 46/46.
- A entrada existente é Cadastros Gerais → Produtos & Serviços → Tabelas de Preço. O próximo recorte da Nuvem é conectar essa entrada à lista oficial por Empresa e encaminhar ao formulário somente registros identificados como oficiais. O formulário legado ainda usa o armazenamento anterior.
- Recibo da Empresa `0d09e54e`: as migrations 012/013/016/017 passaram no clone com caminho restrito ao schema HML e pg_catalog; a 014 já estava presente. O rollback encerrou o ensaio. HD Externo mantém a validação de leitura e isolamento pelo papel da API. Sem publicação ou carga da 001.

## Nuvem — cliente HTTP de Tabelas de Preço

- PR #609. O cliente HTTP expõe listagem paginada, detalhe, itens, criação e edição conjunta no contrato oficial. Exige Empresa na sessão, reaproveita o transporte autenticado e rejeita resposta após mudança de contexto detectada. Os testes HTTP de Preços e Fornecedores passaram em 45/45.
- O formulário legado usa campos sem correspondência direta na API, incluindo tipo, custo, margem e desconto por item. A API exige ID da unidade de medida. Nuvem mantém a ligação do formulário como próximo recorte, com mapeamento explícito desses campos e leitura paginada. A fonte da 001 continua em verificação.

## Nuvem — edição conjunta de Tabela de Preço

- A API aceita inclusão, atualização de preço e inativação explícita de itens junto com a edição do cabeçalho. Reutiliza as permissões, o escopo e a auditoria existentes. O modo sem armazenamento transacional rejeita o comando conjunto antes de gravar.
- A suíte local runtime07b passou em 15/15. Após a inclusão da guarda de armazenamento, os dois cenários conjuntos e a verificação de tipos passaram novamente. A edição com falha preservou cabeçalho e item original; a tentativa válida manteve o ID do item.
- Nuvem mantém a ligação do formulário ao contrato oficial como próximo recorte. HD Externo mantém o ensaio do schema da HML. Nenhuma carga da tabela 001 ou publicação.

## Nuvem — criação conjunta de Tabela de Preço

- Base `a5fdef79`. A criação oficial aceita itens no mesmo comando, na mesma transação do cabeçalho e da auditoria, com a permissão existente de gerenciar itens. O teste sintético reproduz conflito no segundo item, verifica que o cabeçalho não ficou gravado e confirma a leitura após tentativa válida.
- Próximo, Nuvem: edição conjunta e ligação do formulário ao contrato oficial. HD Externo mantém o ensaio de schema da HML, incluindo a cadeia de dependências de Pedidos registrada em `a5fdef79`. Sem carga da 001 ou publicação.
