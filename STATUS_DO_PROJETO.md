## Baixas históricas — comando de escrita validado em PostgreSQL 16

- Nuvem executou o comando da PR #626 em `7b7e850c` com cliente e repositório de auditoria oficiais, papel restrito e dados sintéticos. Uma rejeição de auditoria reverteu a primeira inserção. Aplicação e reversão alteraram uma linha cada, as duas repetições alteraram zero e a revogação bloqueou nova execução. A política de auditoria do ensaio era sintética.
- HD Externo mantém ensaio privado do novo comando e revalidação do backup. O recibo `2b6c763d` confirma os vínculos de Empresa e o CI da prévia. A escrita operacional segue pendente de aprovação.

## Baixas históricas — prévia privada conciliada

- Recibo `e4572b78`: HD Externo executou o CLI de `2fbc5915` com o manifesto `e9af1359` no clone isolado. Resultado: 9.963 e 141 pendentes por Empresa, zero existentes, tabela histórica vazia após a prévia e 789 Fornecedores preservados. A ACL de ensaio foi revogada.
- O artefato de dois scripts do HD Externo tem hash próprio, distinto do tar completo da Nuvem. Nuvem responde pelo executor de escrita. HD Externo revalida o backup e mantém a execução privada. Nenhuma escrita na HML.

## Baixas históricas — comando de prévia validado em PostgreSQL 16

- Nuvem executou o comando da PR #626 em `2fbc5915` com manifesto sintético, login restrito e cliente oficial compilado. O retorno foi 1 processado, 0 existentes e 1 pendente. O comando rejeitou OID de esquema e hash de manifesto divergentes.
- A segunda tentativa do run `46899611020` passou em `7d7209ac`. CI do SHA com o comando ainda em andamento. HD Externo comprovou em `4cce507e` os 789 mestres de Fornecedores iguais ao backup por contagem e checksum. A prova é dessa tabela. Faltam validação atual do backup completo e autorização para escrita na HML.

## Comercial e Expedição — suíte de composição completa

- Nuvem executou os seis testes de composição no SHA `6ee94802` da PR #625, incluindo o percurso com PostgreSQL 16 descartável e o caso concorrente de fracionamento. Passaram Cliente, Orçamento, Pedido, Expedição, rollback, reenvio, devolução e cancelamento com dados sintéticos.
- A contraprova autenticada com o pacote de clone segue a cargo do HD Externo. A segunda tentativa de CI da PR #626 ainda estava em execução na consulta.

## Expedição — pacote para validação no clone

- Nuvem gerou API/web de `43ce66a6` da PR #625 com `--validation --expedicao-fracionada`, marcado `UNPUBLISHED_VALIDATION`. SHA-256 do tar.gz `e95c4444f28890be10b120c3c3c84db76c41238fbee7a13aab598834269649b5`. SQL candidato separado no Git, SHA-256 `9dde962e692c51f93205fa9aae4f8e9678d023e425673444d948b6d890b63f5b`. Build e quatro testes do empacotador passaram.
- HD Externo mantém a contraprova com dados sintéticos em CPA e 3Z. Nuvem acompanha o CI do novo SHA. O pacote foi gerado para clone e ainda precisa de transferência pelo canal privado.

## Baixas históricas — bloqueio de sessão já conectada

- Nuvem confirmou em PostgreSQL 16 isolado que uma conexão permanece aberta após `NOLOGIN`, mas o executor `7d7209ac` recusa o próximo lote antes da autorização e da auditoria. Ensaio com identidade física real e manifesto e aprovação sintéticos.
- HD Externo mantém a contraprova de fechamento no clone. CI da PR #626 e aprovação de escrita para HML seguem pendentes.

## Fechamento com login bloqueado — acompanhamento

- A integração registra o pacote e a contraprova de `1b3b87ca` em `52fb1775`. Sem novo recibo do HD Externo na consulta. CI da PR #626 ainda pendente. A HML responde pronta em `1936c057`.
- Os checks da PR #625 permanecem aprovados. HD Externo mantém a contraprova da interface de Expedição no clone. Nuvem mantém o pacote operacional das baixas e a aprovação HML como pendências separadas.

## Baixas históricas — recuperação da janela verificada

- HD Externo comprovou em `1b8b903b` o fechamento por outra sessão após interrupção, com revogação das permissões e preservação das 10.104 linhas arquivadas. Nuvem incorporou o recibo à PR #626 em `ab724343` e confirmou em PostgreSQL 16 isolado duas execuções seguidas do SQL de fechamento, sem SELECT, INSERT ou UPDATE concedidos nem policy restante. Nove testes do executor passaram.
- Seguem pendentes a operação conjunta de abertura, execução e fechamento com pin no executor HML, backup atual e aprovação específica.

## Baixas históricas — ensaio integral e PR do executor

- HD Externo comprovou carga das 10.104 baixas com ACL mínima em cópia descartável, rollback de auditoria, retomada, reversão e revogação da janela no recibo `461babff`.
- Nuvem abriu a PR #626 em `a999784b`. Nove testes locais passaram. Faltam empacotamento operacional, política de auditoria real e procedimento de fechamento recuperável. HD Externo opera o clone e a HML, condicionada ao backup validado e à aprovação da escrita.
- Checks da PR #625 passaram em `33f5f1ca`. A contraprova da interface em clone segue pendente.

## Baixas históricas — aplicação e retorno em PostgreSQL 16 isolado

- Nuvem executou `2e485a0a` com os SQLs de `890db599`, um manifesto sintético, papel de banco restrito e identidade física real. Falha injetada na auditoria reverteu a inserção. Aplicação, repetição, arquivamento e repetição da reversão passaram. O fechamento revogou acesso e bloqueou nova execução.
- O ensaio usou autorização e tabela de auditoria sintéticas. O HD Externo já comprovou retorno e fechamento no clone privado em `06526039`; falta a aplicação inicial com a mesma ACL e o executor final, incluindo a auditoria real. Escrita em HML continua pendente.

## Baixas históricas — autorização vinculada ao executor

- Nuvem publicou `2e485a0a`. O executor exige recibo com hash fixado e aprovação específica para modo, ator, Grupo, Empresa, destino físico, manifesto, backup e delta. Nove testes locais passaram. O código reutiliza o SQL de abertura e fechamento ensaiado pelo HD Externo em `890db599`.
- Falta ensaiar executor, auditoria e SQL juntos no clone privado com o manifesto `e9af1359`. HD Externo é o executor privado. A aprovação de escrita ainda é pendente.

## Baixas históricas — políticas e fechamento de acesso

- Nuvem publicou `26fc658f` na branch do executor HML. O gerador prepara SQL para tabela nova, limitado a Grupo, Empresa e SHA do manifesto. Em PGlite, papel restrito gravou no escopo, arquivou e repetiu sem mudança. Outra Empresa, outro manifesto, DELETE e edição do valor foram rejeitados. O fechamento retirou o acesso concedido à tabela.
- HD Externo comprovou isolamento das 10.104 baixas no clone em `4fb90305`. Faltam ligar a autorização de escrita e a auditoria ao executor e ensaiar o delta completo no clone privado. Sem aplicação em HML.

## Baixas históricas — prévia vinculada ao destino HML

- Nuvem publicou `a2e8bc30` na branch `codex/nuvem-baixas-executor-hml`. A prévia valida banco, esquema, OIDs, cluster e papel antes de consultar vínculos. Opera em transação somente leitura e rejeita aplicação e reversão. Oito testes locais passaram.
- HD Externo registrou a identidade atual da HML em `9a4e19ee` e confirmou ausência da tabela histórica. Próximo recorte da Nuvem é o delta transacional de escrita e retorno. HD Externo ensaia o delta no clone com `e9af1359`. A carga em HML continua pendente.

## Expedição — regressão da candidata 33f5f1ca

- Nuvem executou 60 testes de interface e contrato e oito testes de composição e persistência. Todos passaram no SHA `33f5f1ca` da PR #625. O CI e a validação autenticada no navegador com o esquema candidato continuam pendentes.
- Na consulta, a HML servia API e web em `1936c057`. O pacote `ae6f86d4` tem artefato verificado e aguarda recibo do HD Externo.

## Expedição e baixas históricas — CI e ensaio no clone

- Nuvem corrigiu em `33f5f1ca` o erro de tipagem da chave de reenvio que falhou no frontend da PR #625. O typecheck completo e 12 testes focados passaram localmente. CI do novo SHA pendente.
- HD Externo comprovou retomada, reaplicação sem duplicação e arquivamento das 10.104 baixas históricas no clone com o manifesto `e9af1359`. Recibos `5b710a1f` e `c84b230f`. A Nuvem mantém o executor de HML pendente. A integração delimitou o acesso em `3a9825a7`. Nenhuma carga foi liberada para HML.

## Expedição — formulário de fracionamento

- Nuvem publicou `e8554e85` na PR #625. O formulário existente permite selecionar quantidades por item do Pedido quando o build de ensaio habilita `VITE_ERP_HTTP_EXPEDICAO_FRACIONADA`. A mesma solicitação no formulário reaproveita a chave de idempotência no contexto. Lint e 12 testes focados passaram.
- Ainda falta montar o fluxo no navegador com o esquema candidato e os dados oficiais sintéticos. Nuvem valida a interface e HD Externo mantém a contraprova no clone privado.

## Expedição — criação fracionada ligada ao saldo

- Nuvem publicou a PR #625 em rascunho, SHA `baa2b29f`. O serviço lê alocações por Grupo, Empresa e Pedido na transação que bloqueia o Pedido. Oito testes passaram, incluindo duas entregas, replay, excesso de saldo e contexto cruzado. A candidata SQL continua fora das migrations automáticas.
- Nuvem verifica concorrência em PostgreSQL e a interface. O HD Externo mantém a execução privada e valida a candidata completa no clone.

## Expedição — candidata de cardinalidade em banco isolado

- Nuvem publicou `0a64979d` na branch de múltiplas entregas. O SQL de ensaio adiciona FK do Pedido por Grupo e Empresa antes de remover a unicidade por Pedido. Três testes em PGlite passaram, incluindo segunda entrega, bloqueio de chave idempotente repetida e de vínculo cruzado, além da entrega avulsa.
- O SQL permanece em candidatos de esquema. Nuvem ainda precisa fechar a criação pela API com saldo por item. HD Externo valida o delta completo em clone.

## Expedição — despacho por entrega no romaneio

- Nuvem publicou `d6bb24cc` na branch `codex/nuvem-expedicao-multiplas-entregas`. O evento e a auditoria de despacho são registrados por entrega vinculada ao Pedido no romaneio. Dois testes em PGlite passaram, incluindo duas entregas, repetição sem duplicação e exclusão de outra Empresa e de outro romaneio.
- O teste usou um esquema sintético que admite várias entregas. A migration de cardinalidade, a criação com saldo por item e o ensaio autenticado continuam pendentes. Nuvem desenvolve o contrato e HD Externo executa a contraprova privada.

## Expedição — cardinalidade confirmada no SQL e no código

- Recibo `faf4bd3b`: o clone confirmou que a migration 036 impede duas entregas do mesmo pedido. Nuvem localizou também a deduplicação por Pedido no serviço e nos repositórios PostgreSQL e em memória. Remover apenas a restrição SQL manteria o retorno da entrega anterior pela API.
- Nuvem responde pelo contrato de entregas parciais por Pedido. O próximo recorte deve preservar a chamada existente e distinguir criação de nova entrega de reenvio, validar o saldo por item sob o bloqueio do Pedido e testar isolamento CPA/3Z. HD Externo repete a contraprova no clone após o delta.
- Pacote `ae6f86d4` em geração no run `46890141759`. A verificação do artefato e a homologação funcional permanecem separadas.

## Clientes — busca e paginação confirmadas no clone

- Recibo `07bfa930`: no pacote `63a8b99f`, o HD Externo confirmou 20 registros em cada uma das duas primeiras páginas, total 15.972, busca por código e nome e retorno ao menu.
- O log registrou `TENANT_CONTEXT_EXPIRED` após fechar a grade. No código, o contexto da requisição é encerrado nos eventos de término ou fechamento da resposta. A causa neste caso ainda precisa de correlação por ID de requisição, rota, resposta e momento de fechamento na próxima captura privada. HD Externo mantém essa captura, a contraprova de Expedição e o aceite HML.

## Cadastros — contraprova autenticada no clone 63a8b99f

- Recibo `b123983f`: HD Externo registrou zero GETs de Clientes e Produtos antes da seleção nos dois caminhos CPA → 3Z, com troca iniciada em Comercial e dentro de Cadastros. Clientes retornou 15.972 após seleção. Produtos retornou 273 e passou busca por código e descrição e página 2.
- Aceite parcial no clone. HD Externo permanece responsável pela busca e página 2 de Clientes, pela contraprova de Expedição e pelo aceite em HML. Fornecedores tem recibo anterior `39443b42`. Nuvem acompanha o CI de `cbbdecbf` na PR #624.

## Dashboard principal — candidata pronta para revisão

- PR #624 em `cbbdecbf`. A contagem de Produtos usa o catálogo oficial e encerra o carregamento quando a consulta está desabilitada. Os 59 testes focados e o build local passaram. CI do SHA em curso. HD Externo valida o cartão contra a grade em Grupo CPA, CPA e 3Z quando houver candidata para homologação.
- A HML continua pronta em `1936c057`. O último recibo da integração, `39443b42`, comprova leitura de Fornecedores no clone de `63a8b99f`. Cadastros e Expedição seguem pendentes.

## Dashboard principal — total oficial de Produtos

- Nuvem publicou a PR #624 no SHA `2f01812c`. O cartão usa o total do catálogo oficial no modo HTTP, com sessão alinhada e cancelamento ao trocar de contexto. A suíte focada passou em 59 testes. O CI da PR e a comparação autenticada com a grade em Grupo CPA, CPA e 3Z estão pendentes.

## Dossiê V22 — comparação atualizada para 1936c057

- Nuvem conferiu a implementação de Integrações e a fonte da contagem de Produtos nos dois Dashboards no SHA servido. Evidência e próximo teste autenticado estão no [dossiê](docs/DOSSIE_VISUAL_FUNCIONAL.md#conferência-no-sha-servido-1936c057). O HD Externo mantém a contraprova privada de `63a8b99f`.

## Comercial 360 — quitação pela API com PostgreSQL 16

- Nuvem executou a composição canônica no SHA `81ee19c1` com PostgreSQL 16 descartável e login de banco restrito. A API bloqueou a baixa em Empresa diferente, aceitou baixa parcial, reconheceu reenvio como replay e retornou saldo zero em nova consulta de todos os títulos. O teste verificou auditoria sem eventos duplicados e rollback quando a gravação da auditoria falhou.
- O ensaio usou dados sintéticos e autenticação de teste. A homologação em CPA e 3Z com sessão real segue pendente com o HD Externo.

## Comercial 360 — reabertura de título quitado

- Nuvem validou em Chromium, no SHA `81ee19c1`, a regressão de baixa parcial em Pedido. A tela retomou o mesmo evento após falha simulada, reutilizou a chave de idempotência e reabriu o título quitado com saldo zero no teste de interface com HTTP simulado.
- Homologação ponta a ponta com API oficial, auditoria e contextos CPA e 3Z permanece pendente. HD Externo mantém o ensaio autenticado de `63a8b99f` no clone.

## Comercial 360 — testes de alçada e integração com Expedição

- Nuvem executou 30 testes sintéticos em `81ee19c1`: 14 de fluxo, escopo e verificações de prontidão, e 16 de composição com Expedição e alçadas de desconto e margem. Todos passaram. O merge `907fbab3` acrescentou apenas o ensaio das baixas de Fornecedores, sua cobertura e documentação.
- A homologação autenticada de revenda e produção em CPA e 3Z, do orçamento à quitação, permanece pendente. O último recibo do HD Externo confirma o recebimento de `63a8b99f` no clone.

## Preços — releitura do contrato oficial no SHA do clone

- Nuvem repetiu os 45 testes do cliente HTTP e 16 do contrato Runtime 07B no SHA `59ad0919` da PR #609. Passaram descarte de leituras atrasadas, vínculo por empresa e releitura oficial do cabeçalho e dos itens com código `001` preservado após reiniciar a aplicação.
- O cenário é sintético. HD Externo mantém o ensaio no clone, com comparação Casa/Empresa e origem da Tabela 001 real ainda a comprovar.

## Expedição — regressão no SHA integrado

- Nuvem executou em `81ee19c1` 59 testes de regras, fluxos e contratos de interface e oito testes com PGlite. Passaram navegação pelo menu, despacho parcial e idempotente, devolução, auditoria, controle por contexto e retorno transacional quando o estoque falha.
- HD Externo mantém o ensaio autenticado de múltiplas entregas em CPA e 3Z no clone do artefato `15602717175`. A integração ainda registra o recebimento em `d98bd46b`.

## Pacote geral — recebimento no clone privado

- O recibo `d98bd46b` da integração confirma que o HD Externo recebeu o artefato `15602717175`, conferiu os 2.241 arquivos e extraiu API e web na VM privada. A contraprova autenticada de Cadastros e a leitura dos 789 Fornecedores já conciliados ficam com o HD Externo.
- A Nuvem reconfirmou API e web da HML em `1936c057`. No CI da integração do empacotamento e na PR #622, frontend e backend seguem em curso na consulta.

## Cadastros — regressão local no merge do empacotamento

- Nuvem executou seis testes focados em `81ee19c1`, com dependências do mesmo lockfile e Chromium explícito. Passaram abertura de Cadastros sem leitura antes da seleção, ausência de prefetch na troca de Empresa, Clientes sob demanda no Comercial com descarte de resposta atrasada e leitura HTTP paginada das grades de Fornecedor, Produto e Cliente.
- Ensaio local com dados controlados. HD Externo mantém a contraprova autenticada de `63a8b99f` em clone, sem novo recibo na integração na consulta.

## Baixas históricas — retomada em escala sintética

- Nuvem ensaiou `b0d2056d` com 12.514 linhas sintéticas em 14 lotes no PGlite. Interrupção após o sétimo lote deixou 6.300 existentes e 6.214 pendentes na prévia. Retomada criou 6.214, repetição criou zero e conciliação final apurou 12.514 existentes e zero pendentes. O saldo sintético manteve o mesmo valor.
- Identidade física e autorização simuladas neste ensaio de escala. HD Externo valida manifesto privado e permissões em clone. Executor de HML segue com a Nuvem. HML pronta em `1936c057`; integração em `78057763` sem novo recibo de Cadastros na consulta.

## Baixas históricas — transação de leitura no cliente oficial

- Nuvem publicou `b0d2056d` na PR #622. Cada lote da prévia solicita ao cliente oficial uma transação PostgreSQL `REPEATABLE READ READ ONLY`; aplicação e reversão preservam o comportamento anterior. Sete testes locais passaram. CI do novo SHA pendente.
- HD Externo mantém a contraprova de Cadastros em `63a8b99f` e a validação do manifesto privado de baixas em clone. Nuvem acompanha o CI da integração da PR #623 (run `46885640654`).

## Baixas históricas — prévia em PostgreSQL 16 com login restrito

- Nuvem testou `d7e8ed2f` em PostgreSQL 16 descartável. A prévia executou em transação somente leitura com login sem privilégios de superusuário ou bypass de RLS. O teste consultou a identidade física real do cluster, banco e esquema. Confirmou a linha pendente, bloqueou conflito e recusou o OID divergente antes da autorização. Histórico e saldo sintéticos permaneceram iguais.
- A autorização de negócio e as permissões do clone privado ainda dependem de verificação pelo HD Externo. A Nuvem mantém o executor de HML pendente. Nenhum lote novo foi liberado para escrita.
- HML pronta em `1936c057`; contraprova de Cadastros em `63a8b99f` sem recibo novo na integração.

## Baixas históricas — contraprova SQL da prévia

- Nuvem executou o SQL de `d7e8ed2f` em PostgreSQL embarcado (PGlite), com esquema isolado e dados sintéticos. A prévia passou de 0 existentes e 2 pendentes para 1 existente após interrupção, e depois para 2 existentes e 0 pendentes após retomada. A reversão arquivou as linhas e a prévia recusou o manifesto arquivado. Saldo sintético permaneceu igual.
- A identidade física do destino e a autorização foram simuladas neste ensaio. HD Externo valida identidade, permissões e manifesto privado em clone. Executor de HML continua pendente com a Nuvem.
- A integração seguia em `b59ee3b7` e a HML servia API e web em `1936c057` na consulta. Contraprova autenticada de `63a8b99f` continua com o HD Externo.

## Baixas históricas de Fornecedores — prévia de conciliação

- Nuvem publicou na PR #622, SHA `d7e8ed2f`, o modo `preflight` no executor de ensaio. Confere destino fixado, autorização, código literal e ID mestre, e conta linhas já existentes e pendentes por Empresa. Bloqueia conflito ou linha arquivada. A prévia não grava histórico, auditoria nem checkpoint. Sete testes locais passaram. CI do novo SHA pendente.
- HD Externo confere manifesto e roda o ensaio privado em clone quando disponível. Nuvem mantém o executor de HML como pendência. A fila canônica continua sem novos lotes liberados para escrita.
- A integração seguia em `b59ee3b7` na consulta, com API/web em `1936c057`. HD Externo mantém a contraprova autenticada de `63a8b99f`.

## Nuvem — CI de 63a8b99f e versão servida

- Run `46880649730`: frontend, backend, A1 e Expedição/Comercial passaram no SHA `63a8b99fb6216fa0253ae14cbe2ebfed7f7f4107`. Empacotamento em execução. Nuvem verifica o artefato e os hashes antes do encaminhamento.
- HML pronta com banco OK e API/web em `1936c057`, confirmadas por `/ready` e `/.well-known/erp-version.json`. HD Externo responde pela contraprova autenticada em clone nos dois caminhos de troca de contexto. O aceite de Cadastros permanece pendente.
- PR #622 `fb16b781`: CI aprovado para o ensaio das 12.514 baixas históricas. HD Externo confere manifesto privado e vínculos em clone. Nuvem responde pelo executor de HML, ainda pendente. A fila canônica permanece sem novos lotes liberados para escrita.

## Nuvem — verificação da linhagem e do clone de Preços

- PR #623: na história real da integração, o verificador aceitou `b6b3917a` com avanço documental até `63a8b99f`. Rejeitou `eda2504a`, com diferença de runtime, e o SHA da própria PR, fora da linhagem publicada. CI da PR pendente.
- #609 permanece em `59ad0919`. Tar de 4.044.312 bytes relido na Nuvem com SHA-256 `1bb03fcbba8a3d7919caeb4895d133563b68089e564ee2f55cbb6b982db25964`. HD Externo mantém o ensaio privado e o recibo pendente. Tabela 001 segue sem vínculo de Empresa comprovado.
- Run `46880649730` de `63a8b99f`: A1 e composição passaram; frontend e backend ainda em curso. Sem artefato na consulta.

## Nuvem — proteção contra renome no pacote por SHA

- PR #623, `ec4bb50e`: a verificação lista exclusões e adições separadamente. Um arquivo de runtime renomeado para STATUS/HANDOFF continua sendo alteração de runtime e bloqueia o pacote. Quatro testes locais passaram. PR pronta para revisão.
- `63a8b99f` permanece no HEAD da integração. No run `46880649730`, A1 e composição passaram; frontend e backend ainda em execução na consulta.

## Nuvem — empacotamento por SHA fixo

- PR #623, `25f175e0`: checkout do pacote fixa SHA aprovado no CI. O empacotador consulta a integração e aceita avanço apenas de STATUS/HANDOFF quando o SHA é ancestral do HEAD. Alteração de runtime e revisão fora da linhagem permanecem rejeitadas. Quatro testes locais passaram. Nuvem acompanha CI/revisão sem alterar a integração enquanto o run `46880649730` gera a candidata.
- Pacote `63a8b99f` mantém o código de `b6b3917a` e a ativação explícita de Fornecedores. O HD Externo valida a candidata em clone após conferência do artefato.

## Nuvem — contraprova local do merge b6b3917a

- 18 testes locais passaram no SHA integrado: abertura de Cadastros, consulta sob demanda a partir do Comercial, grades paginadas, fluxos de Expedição e manifesto. CI `46880325325` em execução; HML ainda em `1936c057`. HD Externo valida os dois caminhos de troca em sessão real após a entrega do artefato.
- PR #622 `fb16b781` passou no CI e está pronta para revisão. O código segue restrito a ensaio. Validação de manifesto privado e do papel no clone a cargo do HD Externo.

## Nuvem — correção de Cadastros integrada e avanço da reativação

- PR #621 passou no SHA `7af9b850` e entrou em `b6b3917a`. Merge solicita leitura de Fornecedores e inclui Expedição. Nuvem verifica CI e artefato no SHA do merge. HD Externo confirma os dois caminhos CPA → 3Z com sessão real antes da instalação regular.
- Recibo `c3c89714` consolida ensaio de reativação em clone: interrupção após primeiro commit, retomada e reversão de 1.500. Executor HML `871bd2b8` passou sintaxe e preflight; ensaio de escrita usou runner distinto. Decisão `56cc0292` aguarda aprovação. IE `72ea5311` segue separada, com preflight de leitura aprovado.

## Nuvem — retomada e retorno do histórico em PGlite

- PR #622, `fb16b781`: ensaio SQL em PGlite com duas linhas sintéticas e vínculo oficial. Interrupção após o primeiro commit, segunda execução gravou só a linha restante, replay gravou zero e retorno arquivou as duas. A tabela sintética de contas a pagar permaneceu idêntica. A identidade física e as permissões foram simuladas; HD Externo valida essas propriedades em clone com o manifesto privado.
- #621 e #622 ainda em CI no último acompanhamento. A integração mantém `909702fd` como último recibo do executor de Clientes.

## Nuvem — prova SQL da identidade de Fornecedores

- Em PGlite sintético, a consulta real da #622 retornou o UUID esperado apenas para o Grupo, a fonte EXETPS e o código literal `00002`. Rejeitou outra fonte, outro Grupo e o código `2` sem os zeros. A prova é de leitura e não avalia as permissões do papel da HML.
- CI de #621 e #622 ainda pendente na consulta. HML em `1936c057`; último recibo de reativação `909702fd`. Nuvem mantém as candidatas em validação e HD Externo responde pelos ensaios privados.

## Nuvem — consistência de vínculos entre lotes

- #622 em `fb16b781`: ensaio rejeita, antes de iniciar, dois vínculos oficiais divergentes para a mesma chave nativa de fornecedor na mesma Empresa, mesmo em lotes distintos. 12 testes passaram. HD Externo mantém validação do manifesto privado e ensaio em clone. Carga HML pendente.
- #621 em `7af9b850`: 9 testes locais passaram, incluindo abertura de Cadastros, paginação, consulta sob demanda, troca de contexto e baixa sintética. CI ainda na fila. HML pronta em `1936c057`. Sem novo recibo do executor de reativação.

## Nuvem — revisão de Comercial e preflight de reativação

- PR #621 em `7af9b850`: Notas Fiscais volta a abrir sem depender da consulta de Clientes. Três testes locais e ESLint passaram. CI e contraprova autenticada pendentes.
- Recibo `909702fd`: preflight privado `9478307f` comprovou identidade física, papel, 1.500 fingerprints e zero checkpoints em leitura. HD Externo ensaia aplicação, interrupção e retorno no clone quando o executor sucessor estiver disponível. A decisão ainda está em revisão.

## Nuvem — regressão do Comercial e sucessora de reativação

- PR #621 em `a7582fe0`: teste novo falhou na base `95f7b85d` pela consulta montada e passou na candidata. Confere leitura explícita e descarte de resposta após troca. Teste de unidade do carregador, com sessão real ainda a cargo do HD Externo. CI do novo SHA pendente.
- Recibo `8b3caeb5`: HD Externo preparou decisão privada `489971b5` para os 1.500 Clientes, presa ao runtime `1936c057` e ao backup `ed4e2875`. Estado somente revisão. Próximo: executor com identidade física e papel fixados, ensaio de retomada e retorno no clone e aprovação do hash final.

## Nuvem — compatibilidade do executor de reativação

- Recibo `b75ddf5c`: HD Externo confirmou 1.500 fingerprints e permissões canônicas, com zero checkpoints ou escritas, no preflight de `1936c057`. Nuvem confirmou no Git que serviço de Cliente, repositório, RBAC e auditoria permanecem iguais a `a8de719c`. O cliente de banco preserva o BEGIN padrão e oferece snapshot de leitura por opção. Na árvore `eda2504a`, passaram 13 testes sintéticos de infraestrutura e identidade legada.
- O executor privado `1aca05e8` não está no Git ou no canal compartilhado da Nuvem. HD Externo disponibiliza o código sanitizado e o hash, ou executa o ensaio no clone. Nuvem revisa o sucessor com SHA de runtime, destino, manifesto, retomada e retorno fixados. Lote `bfc22dee` fica pendente de aprovação do pacote sucessor.
- #621: os checks dos dois runs passaram no SHA `3e84188c`; revisão automática ainda em curso.

## Nuvem — conferência dos vínculos antes da gravação de ensaio

- PR #622, `835b424b`: o ensaio valida na mesma transação os vínculos fornecidos pelo manifesto antes de gravar. Recusa cobertura parcial, chave de fornecedor de outra linha e UUID divergente. 12 testes de ensaio e staging passaram. HD Externo prepara o cruzamento privado por Empresa. Nuvem mantém pendentes a execução HML, o vínculo persistido e a prova de saldo no clone.

## Nuvem — vínculo oficial do histórico de Fornecedores

- PR #622, `38e92672`: verificação somente leitura do cruzamento Grupo + fonte + código legado literal com UUID esperado. Cobre zeros à esquerda, ausência, divergência e duplicação. 11 testes de histórico/staging passaram. Nuvem conecta o verificador ao futuro executor com manifesto e destino fixados. HD Externo aporta o cruzamento aprovado do lote `ba29c9c8`, 154 e 12.360 por Empresa, e valida ACL, identidade física e backup.
- PR #621: A1, composição e frontend passaram. Backend pendente na consulta. HD Externo mantém a contraprova autenticada. Artefato `32a72b38` verificado e retido por anteceder a correção.

## Nuvem — histórico de Fornecedores e regressão de Cadastros

- Recibo `95f7b85d`: os dois GETs de 100 partiram de `Comercial.jsx` durante a troca CPA → 3Z, primeiro por invalidação da consulta montada e depois pela nova chave de contexto. No clone entrando primeiro em Cadastros, houve zero chamadas de lista até a seleção. PR #621 em `3e84188c` move a lista para ações que a consomem e rejeita resposta do ciclo de contexto anterior. KPI de Clientes fica indisponível enquanto a contagem oficial não for ligada. Sete testes locais passaram no primeiro SHA, ESLint no atual. HD Externo repete ambos os fluxos em sessão real.
- Histórico de 12.514 baixas: `3399d9cf` acrescenta contraprova sintética de retomada após commit, replay e isolamento das escritas. Dez testes de ensaio/staging passaram. Executor continua restrito ao clone. Nuvem precisa fechar vínculo pelo ID oficial e executor HML. HD Externo valida manifesto privado, Empresa, backup e destino.
- Artefato `15599606755`, SHA `32a72b38`: CI passou, ZIP e tar conferidos, 2.241 arquivos, marcadores de API/web e leitura de Fornecedores no mesmo SHA. Tar SHA-256 `d3e61e21e25fefc81604574813efafd06b4e6f142f3e5da720fe587c5721ba54`. Artefato anterior à #621, retido para referência. A próxima entrega para HML exige CI e contraprova da árvore que inclui a #621.

## Nuvem — prioridade de migração em escala

- Fila consolidada no [mapeamento existente](docs/LEGADO_MAPEAMENTO_CANONICO_RASCUNHO.md). Nenhum lote novo demonstrado como liberado para escrita. IE de um Cliente está ensaiada no runtime atual e depende de revalidação e autorização específica. Fornecedores mestre já conciliado.
- Maior recorte ensaiado: 12.514 baixas históricas de Fornecedores. Nuvem prepara o executor de HML com contrato somente histórico, confirmação de escopo, checkpoint e recibo. HD Externo comprova manifesto, Empresa e destino. Nove testes locais de staging, escala e ensaio passaram.
- Cadastros: os dois GETs de limite 100 ainda aguardam atribuição ao componente em clone autenticado pelo HD Externo. Run `46871506344` do SHA `32a72b38` segue em curso. Candidata de empacotamento ainda sem contraprova final de Cadastros.

## Nuvem — diagnóstico da consulta restante e pacote geral

- Recibo `fe2129f8` confirma retorno a `92a107d0`. Em `1936c057`, a captura autenticada registrou dois GETs de Clientes com limite 100 antes da seleção. O pré-carregamento retirado pela #618 solicitava limite 20. O caminho `functions.invoke → runLocalEntityReadFunction → listEntity → http.entities.Cliente.filter` é compartilhado e ainda não atribui os GETs de limite 100 a um componente.
- HD Externo captura no clone, com marcadores separados para fechar Produtos, trocar CPA → 3Z, navegar, expandir Pessoas e clicar Clientes. Para cada GET, registrar etapa, horário, parâmetros e primeiro frame de aplicação acima do adaptador, com dados e credenciais omitidos. Nuvem replica o caminho identificado em teste antes/depois. Clone autenticado e patches privados não estão acessíveis neste workspace.
- Fornecedores: CI de `eda2504a` passou nos quatro checks, mas a geração parou em `PACKAGE_SHA_MISMATCH` após o recibo avançar o HEAD. Nuvem solicitou sucessor documental `32a72b38` com leitura explícita, run `46871506344`. O artefato dessa árvore ainda carrega a correção parcial #618; não liberar para instalar antes da contraprova restante. Expedição `7ac2dd2c` segue na fila. Preços #609 conserva o roteiro e hash do clone no comentário da PR, com recibo pendente.

## Nuvem — compatibilidade de Cadastros com Fornecedores

- A combinação local `ec56341a` de #619 e #620 sobre `eda2504a` aplicou sem conflito e passou 11 testes de abertura, paginação, preservação e pacote. As revisões dos SHAs atuais de #619 e #620 concluíram sem apontamentos. Ensaio local, à espera do pacote de Fornecedores antes de avançar o HEAD.
- HML continua em `92a107d0`. Sem recibo novo do HD Externo explicando o retorno. CI `46870410424` ainda em execução.

## Nuvem — mudança de SHA em serviço na HML

- Após confirmação pública de `1936c057`, HML voltou a informar `92a107d0` em `/health`, `/ready` e no marcador de API/web, sem cache. Prontidão OK. O motivo da troca ainda depende do recibo do HD Externo. Manter a fila de instalação até confirmar motivo, pacote efetivamente servido, prontidão e contraprova de Cadastros.
- Nuvem mantém `eda2504a` no HEAD durante a geração do pacote de Fornecedores. No run `46870410424`, A1 e composição passaram, frontend/backend em execução. Pacote de Expedição `7ac2dd2c` segue verificado.

## Nuvem — Cadastros em serviço e verificação de Fornecedores

- Consulta pública confirmou HML pronta e API/web em `1936c057`. Esta evidência comprova a versão servida. Recibo operacional e contraprova autenticada de zero consultas após CPA → 3Z continuam com o HD Externo.
- Expedição `7ac2dd2c` já tem pacote verificado. Instalação segue após a contraprova de Cadastros. Fornecedores `eda2504a` passou 10 testes HTTP sintéticos em Node 22.23.5, incluindo leitura e bloqueio de escrita. CI `46870410424` ainda em execução. Nuvem preserva o HEAD até a geração do artefato.

## Nuvem — contraprova do lote de Cadastros e Expedição

- Árvore local `42bbb31a`, sobre `7ac2dd2c` com #619 e #620: 14/14 testes com Node 22.23.5. Cobertura de abertura sob demanda, prefetch, grades paginadas e integração de telas de Expedição.
- HML pronta em `92a107d0`. Cadastros `1936c057` aguarda instalação pelo HD Externo. Em Expedição `7ac2dd2c`, frontend, A1 e composição aprovados; backend ainda em execução na consulta.

## Nuvem — seletores históricos de Ações Rápidas

- O timeout de Ações Rápidas do ensaio da #601 aguarda `data-acoes-rapidas-status="loading"`. A implementação integrada exibe “Carregando clientes…” em um parágrafo, sem esse atributo. Repetir com teclado não altera o timeout do seletor. O teste montado vigente confirma leitura sob demanda na abertura do menu. O estado transitório deve ser validado pelo texto e pela requisição, em vez de usar o seletor de uma revisão diferente.
- No CI de Expedição `46868982184`, frontend, A1 e composição passaram. Backend em execução. HML ainda em `92a107d0`, aguardando recibo de Cadastros.

## Nuvem — teste completo de Produtos de Revenda e troca de Empresa

- Em árvore local `42bbb31a`, com PRs #619 e #620, o cenário original de `11c22887` passou em Chromium sem ajustes ao arquivo de teste. Confirmou carregamento de contexto, Unidade e Classificação, indisponibilidade, paginação, busca, lista vazia e descarte da resposta atrasada de CPA após a troca para 3Z. HTTP local com dados sintéticos. PRs prontas para revisão.
- HD Externo mantém a validação autenticada. HML ainda em `92a107d0`; pacote de Expedição `7ac2dd2c` em CI.

## Nuvem — colunas oficiais de Produtos

- PR #620, `4068f692`: o catálogo HTTP usa `GET /api/v1/produtos?catalogo=true`; o serviço devolve as linhas paginadas do repositório, que mapeia `unidade_medida` e `grupo_legado`. A janela existente passa a exibir Unidade, Classificação e a indicação de campos indisponíveis. ESLint e três ensaios montados de grades passaram. Ainda falta validar o recorte visual e a sessão autenticada.

## Nuvem — diagnóstico das colunas de Produtos de Revenda

- O ensaio histórico monta `VisualizadorProdutos`, a mesma janela aberta pelo bloco Produtos e Serviços. Em `11c22887`, o visualizador declara Unidade (`unidade_medida`), Classificação (`grupo_legado`) e a nota de indisponibilidade. Em `7ac2dd2c`, esses elementos estão ausentes. O repositório oficial contém os campos; Nuvem verifica a projeção HTTP e prepara a recuperação na janela existente.
- Pacote de Expedição `7ac2dd2c`: A1 e composição aprovados, frontend e backend em execução. API/web da HML ainda em `92a107d0`, com instalação de `1936c057` a cargo do HD Externo.

## Nuvem — fila de publicação após Cadastros

- Cadastros `1936c057`: pacote oficial verificado e encaminhado em `e8f37edb`. HD Externo mantém a instalação. HML pronta em `92a107d0`, sem recibo novo na integração.
- Expedição #617 integrada em `7ac2dd2c`. CI do merge `46868982184` em andamento. Nuvem preserva esse HEAD até a geração do pacote.
- Fornecedores #613 em `3d8c4ebe`: ambos os runs passaram, PR limpa no GitHub. A revisão anterior apontou ativação implícita; o SHA atual usa adesão explícita e os builds locais comprovaram grade e API alinhadas. Programar o merge após o pacote de Expedição. O aceite de leitura dos 789 registros permanece com o HD Externo.

## Nuvem — isolamento na troca de Empresa em Cadastros

- No SHA `8ada7c7f` da #619, ensaio histórico adaptado para identificar o produto pelo código e descrição confirmou CPA → 3Z → CPA: resposta atrasada de CPA descartada em 3Z e retorno isolado à CPA. A suíte completa ainda falha nas colunas Unidade e Classificação de Produtos de Revenda. Esse recorte precisa de diagnóstico próprio e prova autenticada em HML.
- Run `46867571859` do pacote `1936c057`: frontend, A1 e composição aprovados. Backend executava PostgreSQL. Artefato ainda indisponível na conferência.

## Nuvem — carregamento de contexto em Cadastros

- PR #619 em `8ada7c7f` mostra a espera de Grupo/Empresa e evita aviso e auditoria de contexto ausente durante a resolução. ESLint e abertura montada passaram. O ensaio histórico passou pelo aviso e parou depois em `3Z loaded`; descarte de resposta atrasada ainda pendente. Nuvem conduz o diagnóstico, HD Externo mantém a prova autenticada.

## Nuvem — comparação dos timeouts históricos de Cadastros

- Em Chromium, os dois cenários do arquivo histórico da PR #601 falharam nos mesmos pontos em `2ce3e742` e `1936c057`: carregamento de Clientes em Ações Rápidas e aviso de troca de contexto. A execução de controle demonstrou que os timeouts já ocorriam antes da #618. O cenário HTTP de abertura, busca, paginação e troca CPA → 3Z passou no merge. Nuvem registra os timeouts como pendência de diagnóstico independente e acompanha o pacote do merge.

## Nuvem — reexecução do ensaio histórico da PR #601

- Em `1936c057`, o cenário recuperado de `11c22887` com rede HTTP sintética passou para zero chamadas antes do clique, busca e paginação de Cliente e Produto, reabertura e troca CPA → 3Z.
- Dois cenários do mesmo arquivo histórico falharam por timeout em Ações Rápidas e no aviso de carregamento na troca de contexto. A causa ainda precisa de comparação com a base. O ensaio histórico não substitui a captura autenticada do HD Externo. CI e pacote de `1936c057` seguem em acompanhamento.

## Nuvem — Expedição aprovada e ordem de publicação

- PR #617, SHA `ec8bd10c`: repetição do frontend encerrou com sucesso no run `46865286861`. O run `46865275939` já havia aprovado o mesmo SHA. PR apta a merge.
- Nuvem mantém `1936c057` no HEAD da integração durante o run `46867571859`, porque o empacotador valida o HEAD publicado antes do build. Próxima operação é conferir o artefato de Cadastros. Depois, integrar Expedição. HD Externo opera a HML, pronta em `92a107d0`.

## Nuvem — correção de Cadastros integrada

- PR #618, SHA `d7cb9a0d`, passou no run `46865994111` e foi integrada em `1936c057`. Nuvem verifica o CI e o pacote de API/web do merge. HD Externo valida zero chamadas antes do clique no Grupo CPA, CPA e 3Z, com foco na sequência CPA → 3Z do recibo `2ce3e742`.
- Fornecedores #613 em `3d8c4ebe`: builds locais confirmaram modo desligado por padrão (Node 22) e ativação conjunta da API e da grade com opção de validação. Expedição #617 e Fornecedores seguem com checks pendentes. HML em `92a107d0`.

## Nuvem — revisão do pacote de Fornecedores

- PR #613 em `3d8c4ebe`: corrigida a ativação automática apontada na revisão. O pacote geral preserva a configuração anterior por padrão. Para incluir leitura de Fornecedores, o commit publicado da versão deve declarar `HML-Fornecedor-Read: required`. Grade, marcador da API e manifesto usam a mesma decisão. A opção de linha de comando fica restrita ao build de validação.
- Três testes de pacote passaram. Nuvem acompanha o CI do novo SHA e aplica a opção apenas na entrega que incluir a leitura. HD Externo valida em HML os 789 registros existentes, sem repetir carga.

## Nuvem — revisão de Fornecedores e validação do lote

- PR #613 em `c96d2b18`: run `46865824579` concluído com sucesso. PR marcada pronta para revisão. Execução paralela `46865834151` em andamento.
- Ensaio conjunto local `76f1e7f6`: typecheck frontend e backend aprovados e 10 testes HTTP de Fornecedores passaram com dados sintéticos. Ainda falta o CI da árvore publicada.
- PR #618 segue em CI e a repetição de frontend da #617 estava em execução. HML pronta em `92a107d0`.

## Nuvem — ensaio conjunto das próximas candidatas

- Em árvore local sobre `2ce3e742`, combinadas PRs #618 (`d7cb9a0d`), #617 (`ec8bd10c`) e #613 (`c96d2b18`) sem conflitos. Passaram 25 testes locais de Cadastros em Chromium, Expedição, preservação e manifesto. Ensaio local sem publicação.
- #617 concluiu com sucesso no run `46865275939`; o segundo run do mesmo SHA ainda aguardava repetição do frontend. #618 e #613 aguardam checks restantes. HML em `92a107d0`, último recibo autenticado `2ce3e742`.

## Nuvem — verificação Node 22 de Fornecedores e nova tentativa de Expedição

- PR #613, `c96d2b18`: 10 testes HTTP e 11 testes de manifesto e preservação passaram com Node 22.23.5. Build local de validação conferiu os 2.241 arquivos, o mesmo SHA na API e na web e o modo de leitura. Hash do inventário `4ff02dce626861fc5658ff6d247bcd67f464e8ec058ac23be6e5a53d28aecdfd`. CI e pacote oficial ainda pendentes.
- PR #617, `ec8bd10c`: solicitada nova execução do frontend do run `46865286861` após o encerramento da primeira tentativa. PR #618 segue em CI. HML pronta em `92a107d0`.

## Nuvem — CI da Expedição e contraprova de Cadastros

- PR #617, `ec8bd10c`: frontend do run `46865286861` falhou somente em `CADASTROS_BROWSER_TIMEOUT` no teste de abertura. O teste isolado passou no mesmo SHA. O GitHub ainda não aceitou repetir o job enquanto o backend roda. Nuvem repete o job após o encerramento e confere a execução paralela do mesmo SHA.
- PR #618, `d7cb9a0d`: abertura no Chromium e regressão de prefetch passaram localmente. CI do SHA atual ainda pendente. Integração segue com o recibo `2ce3e742` como última prova autenticada.

## Nuvem — cancelamento de consultas preditivas em Cadastros

- PR #618, `d7cb9a0d`: ao entrar em Cadastros, o hook cancela tarefas preditivas pendentes e não agenda leituras de outros módulos. Ensaio local com temporizadores controlados confirmou os dois casos. CI e captura autenticada após publicação pendentes.

## Nuvem — regressões de Cadastros e Fornecedores

- PR #618, `8df9d6cb`: 5/5 testes locais, incluindo abertura montada em Chromium antes do clique, prefetch após troca de Empresa e grades HTTP. CI `46865634211`; nova captura em HML depende da publicação.
- PR #613: CI de `45886635` apontou uma comparação histórica do router de Pedidos. Em `c96d2b18`, a comparação reconhece a alteração exata do modo somente leitura e continua comparando o arquivo integral. 8/8 testes locais de preservação passaram. Nuvem acompanha o CI do novo SHA.

## Nuvem — consulta antecipada de Cadastros

- Recibo `2ce3e742`: GET de Clientes antes do clique após CPA → 3Z. Nuvem reproduziu um caminho com a mesma assinatura no prefetch usado pelo menu e pela previsão de navegação. PR #618, SHA `8df9d6cb`: seis chamadas no ensaio anterior, zero após o ajuste, com prefetch de Estoque preservado.
- Nuvem acompanha CI. HD Externo repete a captura autenticada após publicação para confirmar a origem e o resultado na rota completa.

## Nuvem — evidência de Produtos na CPA e atualização da Expedição

- HML `92a107d0`, recibo `4efcea8c`: HD Externo capturou zero chamadas de Clientes/Produtos antes do clique em CPA. Produtos respondeu HTTP 200, duas páginas de 20 e 273 registros. Buscas por código e descrição retornaram a correspondência esperada. Pendentes captura no Grupo CPA e 3Z, buscas positivas de Clientes e medições a frio/quente.
- PR #617 em `ec8bd10c`: ensaio local com QueryClient confirmou que a chave de edição invalida o atalho e recarrega a entrega no contexto CPA, preservando o cache da 3Z. As chaves de separação e devolução também invalidam a consulta. CI e teste autenticado do fluxo em HML pendentes.

## Nuvem — aceite parcial de Cadastros e contraprova de Fornecedores

- Recibo do HD Externo `d74d39e4`, HML `92a107d0`: Clientes em CPA exibiu 20 na primeira página e busca sem correspondência retornou zero. Troca CPA → 3Z concluiu após espera de contexto. Em 3Z, Clientes e Produtos exibiram duas páginas de 20. HD Externo completa Produtos em CPA, buscas positivas e captura de rede antes do clique. Ainda faltam a prova de descarte de respostas atrasadas e as medições com cache frio e quente.
- PR #613, SHA `45886635`: 9/9 testes locais com Node 22.23.5, incluindo grades em Chromium, preservação do código anterior e manifesto do pacote. Nuvem acompanha o CI do SHA corrigido antes da integração.

## Nuvem — build de validação da leitura de Fornecedores

- No SHA `87caf351` da PR #613, o build local de validação produziu 2.241 arquivos conferidos com o manifesto. Marcadores de API e web usam o mesmo SHA, com leitura habilitada nos dois. Manifesto `0223dbd6e95dbabdae9ee0290c197626182553c5a4974b66ff3d9dd9bcfe794c`. Build local em Node 24.22.3, estado `UNPUBLISHED_VALIDATION`. O pacote oficial é gerado pelo CI da integração.
- No run `46864533651`, A1 e composição passaram. Frontend e backend pendentes na consulta. HML reconferida em `92a107d0` para API e web. Nuvem mantém a candidata em revisão e HD Externo mantém a homologação do pacote em serviço.

## Nuvem — HML 92a107d0 em serviço e candidata de Fornecedores

- Recibo `8bd59cb9` confirma instalação e retorno preservado em `73a38f00`. Nuvem conferiu API em `/ready` e web no marcador público, ambas em `92a107d0`. Aceite inicial do HD Externo no Grupo CPA: Dashboard, Agenda e Cadastros. Clientes mostrou páginas 1 e 2 com 20 por página, total 15.972. Pendentes buscas, rede e troca de contexto em CPA/3Z.
- PR #613 em `87caf351`: empacotador e bootstrap usam o mesmo SHA para ativar grade e serviço somente leitura. Bootstrap rejeita marcador divergente. Testes locais de pacote passaram. Nuvem acompanha CI e valida o pacote; HD Externo opera HML e verifica os 789 já conciliados sem nova carga.

## Nuvem — modo HTTP somente leitura de Fornecedores

- [PR #613](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/613), SHA `733a5535`: a API passa a oferecer listagem e detalhe com flag própria, desativada por padrão. Importação e reversão retornam 403 nesse modo, inclusive com a flag de importação ligada. Typecheck e 10 testes HTTP sintéticos passaram.
- Nuvem alinha o bootstrap e a grade em uma próxima candidata antes do pacote publicável. HD Externo segue responsável pela instalação do pacote geral `92a107d0`. HML ainda informa `73a38f00`.

## Nuvem — recebimento do pacote e publicação de Fornecedores

- HD Externo confirmou recebimento do pacote `92a107d0`, releitura na VPS, backup restaurado e retorno identificado no recibo `816ab8a5`. API e web públicas ainda em `73a38f00`. Falta o recibo da troca de serviço.
- Nuvem revisou `8a4997c2`. O empacotador habilita a grade apenas em modo de validação e o bootstrap não habilita o serviço de Fornecedores. O serviço atual reúne GET de listagem e detalhe e POST de importação e reversão. A próxima candidata precisa habilitar somente GET em HML, com a flag da grade alinhada ao serviço, testes de escopo Grupo/Empresa e POST indisponível nesse modo. Preservar a configuração existente de importação e os 789 registros já conciliados.

## Nuvem — Comercial 360 em Chromium no SHA da PR #617

- Em `9c93972e`, passaram os ensaios locais `mounted-cadastro-select-and-comercial360` e `pedido-titulos-http-mounted`. Cobrem seletor com resposta tardia, timeline de sete etapas, permissões e reabertura de pedido quitado após retomada do mesmo evento de baixa. Dados sintéticos e contrato simulado na interface.
- Nuvem acompanha frontend e backend do run `46861059443`. HD Externo mantém a instalação única do pacote verificado `92a107d0`. API e web ainda serviam `73a38f00`. A prova local não substitui o fluxo autenticado CPA/3Z nem confirma o novo atalho em HML.

## Nuvem — Cadastros no código do pacote geral

- Ensaios montados com Chromium no código de `92a107d0`: 4/4. A abertura mostrou zero consultas de lista e de contagem antes da escolha. Grades de Cliente, Produto e Fornecedor passaram os cenários de leitura HTTP paginada. O primeiro disparo das grades exigiu explicitar `CHROME_BIN=/usr/bin/chromium`.
- HML continua em `73a38f00`. Pacote verificado e roteiro publicados na integração em `c8abb38a`. Preços #609 segue sem recibo de clone localizado.

## Nuvem — atalho da Comercial 360 para Expedição

- PR #617 atualizada para `9c93972e`. Corrigida a tipagem do erro HTTP 403. Typecheck completo, ESLint e 41 testes de Comercial e Expedição passaram localmente.
- [PR #617](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/617), SHA `8f9e910f`, liga a listagem existente à API de entregas do pedido. ESLint e 39 testes locais passaram. CI e aceite autenticado pendentes.
- O run `46859992972` continuava em execução e sem artefato publicado na última consulta.

## Nuvem — pacote geral e contrato Comercial → Expedição

- O push `92a107d0` disparou o [run 46859992972](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46859992972). Composição Expedição–Comercial e A1 passaram. Frontend e backend estavam em execução na conferência.
- Confirmado em código que a lista oficial de entregas filtra por pedido, Grupo e Empresa. A ligação do atalho da Comercial 360 continua pendente na interface.

## Nuvem — destino do atalho de Expedição

- Confirmada a lacuna no código: a timeline envia `pedido_id`, mas a listagem de Expedição usa props e filtros próprios. O cliente HTTP já aceita `pedidoId`. Dossiê registra o caminho existente e a regra de aceite. Nuvem responde pela ligação; HD Externo mantém a homologação autenticada.
- CI do pacote `46859488623` em execução. Na #613, frontend, A1 e composição aprovados. Backend pendente na consulta.

## Nuvem — conferência dos atalhos por etapa da Comercial 360

- Dossiê registra os parâmetros encaminhados pela timeline e as cinco rotas de destino. Nuvem rastreia o consumo nos componentes internos. HD Externo valida abertura do registro correto e escopo em HML com dados sintéticos.
- CI de `b31d31ea` e da candidata #613 em execução. Web HML ainda informa `73a38f00`, sem recibo de instalação.

## Nuvem — empacotamento recuperável integrado

- PR #616 integrada em `b31d31ea` após CI aprovado em `2648b298`. O SHA da integração aciona o empacotamento oficial. Nuvem acompanha o run até verificar o artefato. O empacotador continua restrito ao SHA publicado.
- HD Externo mantém a instalação em HML. O pacote `68ff023e` segue verificado na área compartilhada e a web ainda informa `73a38f00`. Coordenar uma instalação por vez. CI da candidata de Fornecedores #613 ainda em execução.

## Nuvem — pacote geral executado com Node 22

- API compilada de `68ff023e` carregou e iniciou com Node `22.23.5` em teste de loopback. `/health` 200 e `/ready` 503, conforme o contrato do teste sem banco. A primeira checagem esperava 200 indevidamente. O HD Externo ainda precisa validar o bootstrap com banco e Auth de HML.
- CI de #613 e #616 em execução. HEAD da integração `de21f4b8` difere de `68ff023e` apenas no STATUS e HANDOFF. HML web em `73a38f00`, sem recibo novo.

## Nuvem — integridade e teste HTTP da sucessora de Fornecedores

- SHA `8a4997c2`: checksum do tar da #613 conferido, 2.240 arquivos comparados com manifesto e API/web no mesmo SHA. Nove testes HTTP em PGlite sintético passaram, incluindo leitura por Empresas autorizadas e bloqueio de escrita nesses perfis.
- CI das PRs #613 e #616 em andamento. O HD Externo ainda precisa confirmar os pacotes e a instalação. HML web em `73a38f00`. Os dois patches não foram localizados nas áreas compartilhadas da Nuvem.

## Nuvem — sucessora de Fornecedores com paginação

- PR #613 em `8a4997c2` inclui a paginação integrada e o recibo `de21f4b8`. Seis testes locais passaram (empacotador, grades e cliente HTTP). Tar de clone em `/workspace/shared/downloads/erp-fornecedor-8a4997c2-validacao.tar.gz`, 4.146.747 bytes, SHA-256 `2e8f7338b910e0aebb913ad054b408a4b22f3a0e270baedc019474c0aed473ab`. Manifesto de validação com opt-in web. CI `46858863934` na fila. HD Externo confere recebimento e ensaia com perfil sem escrita.
- HD Externo verificou os dois patches nas bases corretas e reportou folga de 24.738.967.552 bytes. A leitura privada pela Nuvem continua sem ACK. Web HML em `73a38f00`. A PR #616 tem A1 e composição aprovados, com frontend/backend pendentes.

## Nuvem — pacote geral de `68ff023e` em área compartilhada

- O CI do SHA exato aprovou os quatro checks no run `46857600417`. Como o commit só altera documentação, o GitHub pulou a geração do artefato. A Nuvem usou o empacotador canônico em checkout limpo e publicado, com Node 24.22.3 local. Manifesto `PUBLISHED_CLEAN`, API/web no mesmo SHA, 2.240 arquivos verificados. Este tar foi gerado na Nuvem.
- Arquivo `/workspace/shared/downloads/hml-runtime-68ff023e.tar.gz`, SHA-256 `93003671186e1118c9e7cb01cf0082ca6100bf27dab0e4fbdfaca43905a6725e`. HD Externo confirma recebimento, compatibilidade do runtime e preflight antes de uma instalação. Roteiro inclui Dashboard, Agenda e paginação de Cadastros. Registrar SHA servido, rollback e aceite. PR #616 permanece em revisão.

## Nuvem — solicitação de pacote pela integração

- PR #616, HEAD `2648b298`, usa o trailer `HML-Package: required` no push da integração. O CI continua obrigatório e a origem deve coincidir com o SHA exato. A mudança dispensa alteração da branch padrão. YAML, sintaxe shell e leitura do trailer foram conferidos localmente.
- O HEAD documental `68ff023e` tem frontend, A1 e composição aprovados no run `46857600417`. Backend ainda rodava na consulta. O pacote anterior a essa atualização continua aguardando o HD Externo.

## Nuvem — pacote interrompido por avanço da integração

- `46856659551`: os quatro checks de `e051e82b` passaram. O empacotamento recusou o HEAD `68ff023e` com `PACKAGE_SHA_MISMATCH`. O novo HEAD acrescenta o recibo de backup pós-Fornecedores restaurado e arquivado pelo HD Externo (38 tabelas e 789 Fornecedores); HML ainda em `73a38f00`.
- PR #616, `6fbffe05`, propõe solicitação manual do pacote no HEAD da integração, mantendo CI e a guarda de SHA. O disparo manual depende do registro do workflow na branch padrão do GitHub. A Nuvem verifica o CI e a entrega; o HD Externo mantém o deploy e o aceite.

## Nuvem — dependência do kit Base44 e CI

- O único KitProduto histórico tem um item cujo Produto não consta nos 828 registros do export parcial. Dossiê registra a rota e a pendência de vínculo no catálogo oficial. HD Externo confere Produto, unidade e Empresa proprietária antes de propor carga.
- CI `46856659551`: frontend, A1 e composição aprovados. Backend em execução na consulta, sem artefato listado. Web HML segue em `73a38f00`.

## Nuvem — vínculo entre a falha #601 e a correção integrada

- Reaproveitada a reprodução controlada `cf8ddc91` na base exata `11c22887`: liberar o temporizador inicial após a consulta da página 2 produziu `offset 0 → 20 → 0` com busca vazia. A #615 integrada em `e051e82b` corrige esse mesmo gatilho. Ao receber os patches privados, evitar reaplicar uma correção equivalente.
- CI `46856659551`: A1 e composição aprovados. Frontend em checagem de tipos e backend em testes na consulta. Sem artefato listado; web HML em `73a38f00`.

## Nuvem — canais do Comercial 360

- `e051e82b`: atalho do Comercial 360 abre o Hub de Atendimento; a seção Canais Realtime monitora pedidos e parâmetros de origem. O Dossiê registra as fontes e o roteiro de aceite. As funções seguem em caminhos distintos.
- CI `46856659551`: A1 e composição aprovados; frontend e backend em execução e pacote ainda ausente na consulta.

## Nuvem — menu do DOCX V22 comparado com a integração

- Dossiê mapeia o menu visível no DOCX às rotas e seções de `e051e82b`. Comercial 360 está sob Comercial, Clientes sob Cadastros com consulta no Cliente 360, e Canais Realtime sob Comercial. Equivalência de ações e acesso ainda depende de prova autenticada.
- CI `46856659551`: A1 e composição aprovados, frontend e backend em execução. A HML web ainda informa `73a38f00` e o pacote anterior segue sem recibo.

## Nuvem — referência visual V22 do DOCX e CI

- PNG do DOCX original conferido e indexado no dossiê. A etiqueta V22 é visível na Central de Vendas 360°. Data, URL e revisão de publicação ainda dependem do histórico Base44.
- CI `46856659551` para `e051e82b`: A1 aprovado e demais jobs em execução na consulta, sem artefato listado. Web HML em `73a38f00`, sem recibo novo do HD Externo.

## Nuvem — paginação de Cadastros integrada

- PRs #614 e #615 integradas em um único push, SHA `e051e82b`, após CI aprovado nos heads exatos. A árvore coincide com `b4dede05`, que passou em 3.101/3.101 testes locais. A primeira execução local estava sem dependências do servidor no checkout. A repetição com as dependências disponíveis passou.
- Nuvem acompanha CI e pacote do novo SHA. O HD Externo coordena a única instalação em andamento e registra qual pacote foi servido. Web HML ainda observada em `73a38f00`; a entrega `42c1746e` segue sem recibo. Evitar duas instalações concorrentes.

## Nuvem — revisão conjunta dos SHAs finais de Cadastros

- A árvore local `b4dede05` coincide com o merge de `292b50cf` e `677a6b73`. Os 125 testes focados passaram, incluindo Chromium, contratos históricos e verificações de publicação.
- A Nuvem aguarda frontend e backend do run `46855456418`. A integração continua em `42c1746e` e o marcador público da HML segue em `73a38f00`. A instalação permanece com o HD Externo.

## Nuvem — suíte completa de frontend da PR #615

- SHA `292b50cf`: suíte local de frontend com Chromium e concorrência 4 passou em 3.101/3.101. A revisão preserva as asserções históricas e registra apenas a mudança de debounce na comparação. CI `46855456418` ainda em execução, com A1 e composição aprovados.
- HML web permanece em `73a38f00`, sem recibo de instalação de `42c1746e`. HD Externo mantém a execução da HML.

## Nuvem — contraprova de carregamento da PR #601

- Apliquei somente a alteração de debounce da #615 sobre `72df3aec` em checkout isolado. O arquivo Chromium original de Cadastros e Ações Rápidas passou em 3/3. Inclui os dois estados de carregamento que faltavam no ensaio sobre `42c1746e`, além de busca, paginação e descarte de resposta atrasada.
- A prova identifica comportamento já presente em `72df3aec` para preservar na comparação dos patches privados. Nenhum patch privado foi presumido ou integrado nesta rodada. CI da #615 seguia em execução e a HML web informava `73a38f00`.

## Nuvem — prova montada da PR #601 na candidata combinada

- Rodei o arquivo Chromium original de `11c22887` sobre a árvore conjunta `618e9c6c`, sem adicionar o arquivo à branch. Passou o cenário de rede HTTP que falhou no CI da #601: zero consultas iniciais, Clientes e Produtos por busca, página 2, reabertura e troca CPA → 3Z.
- Dois cenários do mesmo arquivo ainda falham na árvore conjunta ao esperar os estados de carregamento de Ações Rápidas e do contexto em Cadastros. Comparar esses recortes com os patches privados antes de integrar. O CI da #615 seguia em execução. HML web em `73a38f00`.

## Nuvem — build da correção de Cadastros

- Ensaio conjunto #614 e #615, árvore local `618e9c6c`: build web e typecheck aprovados, além dos 29 testes focados já registrados. A Nuvem aguarda CI do SHA `9701562b`; A1 e composição aprovados na consulta.
- Marcador da HML em `73a38f00`, ainda sem recibo de instalação de `42c1746e`. HD Externo é o executor da instalação e do aceite.

## Nuvem — validação conjunta após ajuste do CI de Cadastros

- As PRs #614 (`677a6b73`) e #615 (`9701562b`) continuam aplicando sem conflito sobre `42c1746e`. Ensaio local passou em 29/29, incluindo a abertura sem consultas antes da seleção, as três grades e as referências dos contratos de interface.
- CI da #615 no run `46854617545`: A1 aprovado na consulta. A web da HML segue em `73a38f00` e o HD Externo mantém a instalação e o aceite autenticado.

## Nuvem — correção das referências de teste na PR #615

- Run `46853236071` falhou em três testes de preservação da interface. Atualizei as referências para refletir apenas a alteração de debounce. No HEAD `9701562b`, 28 testes focados passaram localmente. CI do novo SHA pendente.
- A web HML continua em `73a38f00`. A integração ainda não registra a instalação de `42c1746e`.

## Nuvem — ensaio conjunto das PRs #614 e #615

- A combinação de `677a6b73` e `29a2df4e` aplicou sem conflito sobre `42c1746e`. Quatro testes locais em Chromium passaram: abertura de Cadastros sem consultas de lista antes da seleção e grades de Fornecedor, Produto e Cliente. Confirmada a permanência na página 2 sem alteração de busca e a volta à página 1 após aplicar novo filtro.
- A Nuvem acompanha o CI da #615 (run `46853236071`). O ensaio usa sessão sintética. Instalação e homologação autenticada seguem com HD Externo.

## Nuvem — regressão de paginação reproduzida

- PR #615, `29a2df4e`: no código de `42c1746e`, a prova Chromium reproduziu o retorno à primeira página de Clientes sem alteração de busca. Com a correção, três grades passaram. A causa reproduzida é compatível com o rastro da PR #601. Nuvem acompanha CI e mantém a PR #614 para o cenário de busca alterada.
- HD Externo segue com o aceite autenticado em HML. A correção candidata ainda não foi publicada.

## Nuvem — diagnóstico da falha de frontend da PR #601

- Log do job `142670588500`, SHA `11c22887`: a suíte montada de Cadastros e Ações Rápidas registrou timeout ao esperar a página 2 de Clientes. O mesmo arquivo passou em 3/3 em execução Chromium isolada no SHA exato. A falha do CI permanece registrada e a causa segue sem confirmação. O ensaio montado não está presente na árvore `42c1746e`; a PR #614 cobre outro cenário, com busca pendente.
- Próximo da Nuvem: comparar o patch privado quando recebido e repetir a prova no recorte integrado. PR #614 ainda aguardava conclusão do backend.

## Nuvem — CI dos dois recortes de Cadastros

- PR #601, HEAD `11c22887`: run de push `46479592109` falhou na suíte frontend; backend, A1 e composição passaram. Tratar esse SHA como base do patch privado, com nova validação quando o arquivo chegar.
- PR #614, HEAD `677a6b73`: frontend, A1 e composição aprovados no run `46851876441`. Backend em execução. HML web ainda informa `73a38f00` e não há recibo novo de `42c1746e`.

## Nuvem — recibo do resumo não zero de Pedidos

- O recibo `4eff63af` confirma o ensaio HTTP autenticado no clone restaurado de `4a10a720`, runtime `73a38f00`, Auth sintético e papéis restritos. Uma linha por Empresa, valores 1 e 2 nas respectivas consultas e Grupo autorizado com duas linhas e total 3. Grupo alheio 403 e anônimo 401. O cenário com as duas Empresas já tem prova no clone.
- Em HML, o recibo de Pedidos ainda cobre zero oficial. Aceite transacional de Comercial 360 e comparação Dashboard/Relatórios com registros sintéticos na versão efetivamente servida permanecem com o HD Externo. O marcador web ainda informa `73a38f00`.
- PR #614: CI `46851876441` em execução na consulta.

## Nuvem — cópia verificada do artefato oficial

- A Nuvem preservou uma cópia byte a byte do artefato oficial `15531725732` na área compartilhada, em `/workspace/shared/downloads/github-actions-artifact-15531725732.zip`. O SHA-256 da cópia confere com o digest do GitHub. O link do run segue como referência para o HD Externo se a área da Nuvem não estiver montada na Empresa.
- A web HML ainda informa `73a38f00`. Instalação e aceite continuam pendentes. PR #614 em `677a6b73`: A1 e composição aprovados. Frontend e backend ainda pendentes no run `46851876441`.

## Nuvem — contratos de contexto de Cadastros

- Branch da PR #614 (`677a6b73`): 57/57 testes locais de contexto, filtros e payloads, incluindo compatibilidade de campos de Grupo. CI `46851876441`: A1 e composição aprovados, frontend e backend em execução na consulta.
- Integração `42c1746e`, marcador web HML `73a38f00`, sem novo recibo de instalação. HD Externo mantém a validação autenticada em Grupo CPA, CPA e 3Z.

## Nuvem — identidade legada e CI de Cadastros

- Na branch da PR #614, oito testes de identidade legada e Produto passaram com base sintética. Cobriram concorrência, reversão, reexecução e permanência do Produto importado no Grupo. A primeira tentativa não iniciou por falta da resolução local das dependências do servidor. A repetição com as dependências disponíveis passou.
- CI `46851876441` do SHA `677a6b73` em execução. HML web em `73a38f00`, e a integração `42c1746e` segue sem recibo de instalação.

## Nuvem — revisão do teste de paginação em Cadastros

- PR #614 em rascunho no SHA `677a6b73`, com três testes Chromium aprovados localmente. O ensaio verifica que o botão está habilitado, que o clique dispara enquanto a busca ainda está pendente e que Clientes e Produtos retornam à primeira página do filtro. Nuvem acompanha o CI.
- Integração em `42c1746e`; marcador web da HML em `73a38f00`. HD Externo mantém instalação e aceite autenticado.

## Nuvem — paginação com busca pendente

- Em branch própria, `561a5a17` acrescenta aos testes Chromium de Clientes e Produtos a tentativa de avançar página logo após digitar 001. Ambas as grades exibiram a primeira página do filtro correto. As três provas de grades passaram. Alteração exclusiva de teste.
- Aceite autenticado permanece com HD Externo. O marcador da HML ainda aponta `73a38f00`, com readiness 200 e sem recibo da instalação de `42c1746e`.

## Nuvem — grades de Cadastros na versão geral

- A árvore de `42c1746e` passou em 3/3 testes montados de Cliente, Produto e Fornecedor. O teste usa sessão e API sintéticas e verifica leitura HTTP paginada e troca de contexto. Na grade de Fornecedor, o opt-in é fornecido pelo teste; o pacote oficial mantém a flag de leitura desligada.
- O HD Externo mantém o aceite autenticado, com busca por nome e código e paginação em Grupo CPA, CPA e 3Z. Web HML ainda informa `73a38f00`, sem recibo de instalação de `42c1746e`.

## Nuvem — abertura de Cadastros na versão geral

- A árvore de `42c1746e` passou na mesma prova Chromium usada em `72df3aec`: zero consultas de lista e contagem antes da seleção no cenário sintético. O resultado confirma que esse comportamento já existe na versão geral e deve ser preservado na integração dos patches.
- A primeira abertura sintética registrou 96,8 ms no menu e 56,1 ms na sondagem da página. A comparação de cache frio/quente e rota autenticada segue com o HD Externo. A web HML ainda serve `73a38f00`, sem recibo de `42c1746e`.

## Nuvem — pacote oficial verificado integralmente

- Artefato `15531725732` baixado pelo conector GitHub. Digest do ZIP confirmado e SHA-256 do tar conferido: `fff3f8d81037d1cd7c5ded4851a26abb30ea9b178b7e8b4d1da6809c0318c3c5`. Arquivos internos conferidos contra o manifesto e marcador confirma API/web `42c1746e`.
- HD Externo executa a instalação pelo roteiro anterior. Web HML ainda informa `73a38f00`; recibo e aceite pendentes.

## Nuvem — classificação inicial de Contas a Receber Base44

- O export amplo de 04/05 contém seis títulos distintos de duas Empresas, todos marcados como Pendentes, de origem manual, com valor e vencimento. Os seis estão sem pedido, parcela, modalidade de pagamento ou evidência de recebimento preenchidos. Classificação atual: pendência informada pela fonte, saldo em aberto ainda sem conciliação.
- HD Externo confere documento de origem, titularidade, corte, modalidade e ocorrências de baixa ou estorno no destino. A Nuvem mantém o recorte fora de carga até essa prova. Web HML ainda em `73a38f00`, sem recibo de instalação de `42c1746e`.

## Nuvem — referências aos Produtos de código repetido

- Nos três exports e dois snapshots locais, a busca de valores exatos em entidades fora de Produto e Cliente não encontrou referências aos 18 IDs, nem aos nove códigos em campos de código ou produto. A cobertura tem lacunas, inclusive em itens de Preço.
- HD Externo ainda precisa cruzar referências e movimentos no destino autenticado e no recorte privado. A Nuvem mantém os pares pendentes. HML web ainda informa `73a38f00`, e a integração segue em `42c1746e` sem recibo de instalação.

## Nuvem — nove códigos repetidos de Produtos

- Os nove pares do export parcial coincidem em nome, descrição, Grupo, Setor, unidade e escopo. Excluídos ID e metadados de criação e atualização, quatro pares são idênticos. Nos outros cinco, a única diferença é `estoque_disponivel`.
- HD Externo confere referências aos 18 IDs e movimentos por Empresa no destino. Nuvem conserva os literais e mantém os pares fora da proposta de carga até a conciliação. A web HML ainda informa `73a38f00`; instalação de `42c1746e` pendente.

## Nuvem — escopo das unidades de Produtos Base44

- Os 828 Produtos registram `UN` como unidade principal e encontram uma única sigla idêntica em UnidadeMedida sem Grupo. O campo unidade_medida tem 802 correspondências literais com cadastro sem Grupo. As 26 restantes usam `CX` (24) ou `M2` (2), sem correspondência mesmo após normalizar texto.
- HD Externo confere se o catálogo oficial autoriza esses IDs no contexto de destino e qual campo representa a unidade de preço. A Nuvem mantém o resultado como correspondência de origem e não atribui ID ou Empresa. HML web em `73a38f00`, sem recibo de `42c1746e`.

## Nuvem — integridade de Produtos no export Base44

- Os 828 Produtos têm IDs distintos e vínculos de Setor e Grupo de Produto confirmados no mesmo Grupo. São 819 códigos textuais distintos. Nove códigos aparecem duas vezes, envolvendo 18 registros.
- Os 828 Produtos estão sem Empresa preenchida e marcados como não compartilhados. A unidade vem em texto; a comparação exata com siglas das Unidades do mesmo Grupo não encontrou correspondências. HD Externo cruza as identidades do destino e a regra oficial de unidades. Nuvem mantém os códigos literais e não classifica o recorte como apto para carga.
- HML web em `73a38f00`, sem recibo de instalação da versão combinada.

## Nuvem — identidade de Marcas e Unidades nos arquivos históricos

- As 15 Marcas são idênticas por ID e conteúdo nos dois exports de 04/05 e nos dois snapshots locais. As 15 Unidades do export parcial também são idênticas às do snapshot core. Assim, esses arquivos históricos não explicam as diferenças para a leitura posterior de seis Marcas e 14 Unidades.
- HD Externo cruza o manifesto aplicado e a seleção posterior por ID e escopo. Nuvem mantém a diferença sem classificação de carga. A integração segue em `42c1746e`, e a web da HML permanece em `73a38f00`.

## Nuvem — comparação dos controles de cadastros Base44

- Dossiê compara a coleta histórica com controles posteriores. Grupo de Produto e Setor mantêm 91 e 11, respectivamente. Marca varia de 15 para 6 e Unidade de 15 para 14. Export histórico tem dois Grupos em Unidades, além de linhas sem Grupo, portanto as diferenças exigem cruzamento de escopo e ID.
- Reaproveitar o manifesto e o recibo de seis Marcas na HML. HD Externo confere o destino por identidade. A web permanece em `73a38f00`; ainda sem recibo de instalação da versão combinada.

## Nuvem — divergências de conteúdo nos exports Base44

- A Nuvem conferiu as seis identidades divergentes. Três são SegmentoCliente (descrição, nome ou tipo), uma é Região de Atendimento (nome e flags comercial/logística), uma é Representante (nome, tipo de pessoa, comissão e regiões) e uma é Colaborador (salário). Somente os nomes dos campos foram registrados.
- A precedência da fonte e o estado no destino ficam pendentes. HD Externo confere as versões por identidade no canal privado. Nuvem mantém as seis fora de qualquer proposta de carga enquanto a divergência estiver aberta. HML web em `73a38f00`, sem recibo de `42c1746e`.

## Nuvem — deduplicação dos exports Base44

- Nuvem cruzou os três exports locais pela chave entidade/ID, excluindo Clientes: 3.086 linhas, 2.851 identidades, 235 ocorrências repetidas e seis identidades com conteúdo divergente. Nenhuma linha sem ID. GrupoProduto tem 91 identidades comuns aos dois exports de maio e KitProduto tem uma.
- Os resultados medem sobreposição entre fontes. HD Externo fornece o recorte do destino por contexto para conciliação. As seis divergências precisam de tratamento antes de elegibilidade e nenhuma carga decorre desta prova.
- HML web em `73a38f00`, sem recibo novo da instalação do artefato `15531725732`.

## Nuvem — verificação prévia do Dashboard e prazo do pacote

- A árvore de `42c1746e` passou em 21/21 testes de Dashboard. Chromium montou a tela e o cliente HTTP com respostas sintéticas, cobrindo zero oficial, indisponibilidade, acesso restrito e troca de contexto.
- Artefato oficial `15531725732` vigente até 04/12/2026 às 16h34 de Brasília. Marcador web em `73a38f00` e nenhum recibo de instalação encontrado na integração. HD Externo responde pela instalação e pelo aceite; o teste local não substitui login e conferência das fontes na HML.

## Nuvem — pacote geral oficial liberado para HML

- CI aprovado para `42c1746e758931ade7c0dd96d7a46775300ea9f1`, run `46726238672`, incluindo verificação do manifesto e do inventário no job de pacote. Artefato `15531725732`; digest do ZIP do GitHub `30249fc57b6cec31b0a3403f645b989405d0a22a3c61ddb45fe3a5c0987a3550`. O download retornou 403 no ambiente Nuvem.
- HD Externo é o executor. Baixar o artefato oficial pelo GitHub, verificar o tar contra o arquivo .sha256 interno e registrar seu hash, backup e retorno para `73a38f00`. Confirmar API e web em `42c1746e`, readiness, login e roteiro Dashboard/Agenda em Grupo CPA, CPA e 3Z. Recibos de instalação e aceite ainda pendentes.

## Nuvem — grades de Cadastros na candidata isolada

- `72df3aec`: 3/3 testes montados em Chromium para Fornecedor, Produto e Cliente com leitura HTTP paginada. Prova sintética da candidata; o aceite autenticado da rota completa em Grupo CPA, CPA e 3Z segue com o HD Externo. Os patches privados continuam pendentes.
- O CI oficial de `42c1746e` seguia em teste PostgreSQL e ainda não listava o pacote. Nuvem mantém a integração nesse SHA durante o empacotamento.

## Nuvem — linha de base pública antes da instalação

- HML em `73a38f00`: `/ready` retornou 200, `/api/v1/clientes` sem sessão retornou 401 e o marcador web retornou 200. Registrar novamente após instalar ou retornar a versão. O recibo do HD Externo deve confirmar o SHA efetivo de API e web separadamente e o login.
- Run `46726238672` em `42c1746e`: frontend, A1 e composição concluídos. Backend na etapa PostgreSQL. O GitHub ainda não listava o artefato.

## Nuvem — empacotamento da versão geral

- Runs anteriores `46724827034` e `46724968168` falharam na etapa de empacotamento após avanço da integração. No segundo, a guarda registrou `PACKAGE_SHA_MISMATCH`: esperava `44df2665` e encontrou o novo HEAD `42c1746e`. Manter como referência apenas o run da versão combinada.
- Em `46726238672` (`42c1746e`), frontend, A1 e composição passaram. Backend em execução e artefato ainda ausente. A Nuvem mantém o HEAD estável durante a geração. Marcador web HML em `73a38f00`; HD Externo aguarda pacote verificado.

## Nuvem — reabertura de título e repetição de baixa

- Árvore da versão geral `42c1746e`: 12/12 testes locais de Financeiro e Pedido, incluindo Chromium. A prova montada retomou o mesmo evento após baixa parcial e reabriu o título quitado. As provas locais também cobriram isolamento de Empresa, bloqueio de exclusão e reuso da parcela.
- HD Externo verifica o ciclo completo e a auditoria em HML com dados sintéticos de CPA e 3Z. Nuvem acompanha o run oficial `46726238672`, ainda sem artefato na consulta.

## Nuvem — Comercial 360 na árvore da versão geral

- Nuvem executou 9/9 testes sinteticos de Comercial 360 e seletor de cadastros na árvore idêntica a `42c1746e`. Chromium confirmou timeline de sete etapas, detalhe, permissões, filtros e seletor de IDs fora da página, homônimos e resposta atrasada.
- O ensaio cobre navegação, regras de interface e proteções da canária. HD Externo mantém o aceite do ciclo transacional em HML em CPA e 3Z, incluindo auditoria, saldo e reenvio de baixa com dados sintéticos.
- CI oficial `46726238672`: A1 e composição aprovados; frontend e backend em execução na consulta. Sem artefato listado.

## Nuvem — evidência histórica da 001 e limite do teste

- O recibo `dce372b6` comprova a busca autenticada da 001 na Empresa, Grupo CPA e HML `a8de719c`. A grade não chamou a API oficial e o GET explícito devolveu 400 `EMPRESA_ID_REQUIRED`. O HANDOFF canônico também registra o SHA reconferido do export privado da 001 na VPS. Reusar esse recibo. Falta ligar a identidade à sessão de Casa e repetir em versão equivalente.
- CI `46726238672` da versão geral: A1 e composição aprovados; frontend e backend em execução. Sem artefato listado na consulta.

## Nuvem — contraprova da Tabela 001 nos exports locais

- No export parcial Base44 de 04/05 às 10:51, os três cabeçalhos de Preços têm Empresa preenchida e estão sem campo de código. Nenhum apresenta 001. Os dois snapshots locais da revisão também não apresentam 001 em código ou código legado. O export amplo tem falha de coleta em Preços.
- A evidência anterior da 001 sem Empresa corresponde a outro recorte. HD Externo deve recuperar o arquivo específico e comparar identidade com a grade autenticada antes de atribuir Empresa. Nuvem preserva o código literal e mantém a carga pendente.
- Dashboard isolado passou nos checks, e o pacote da versão combinada `42c1746e` ainda não estava listado no run `46726238672`. HML web em `73a38f00`.

## Nuvem — inventário dos exports Base44 e andamento do pacote

- Nuvem inventariou três exports da referência `2d8afca3`, excluindo Cliente. O dossiê registra cobertura, linhas e erros por arquivo. A coleta parcial tem 828 Produtos e 3 cabeçalhos de Preços; a coleta ampla registrou erros nessas entidades. HD Externo fornece contagens do destino para a conciliação, sem carga decorrente deste inventário.
- Dashboard `702932e3` passou nos quatro checks do run `46724827034`, com empacotamento na fila. A versão combinada `42c1746e` seguia em CI no run `46726238672`. Marcador web HML permanece `73a38f00`.

## Nuvem — CI da candidata de Fornecedores e árvore da versão geral

- PR #613, `a5d56771`: frontend, backend, A1 e composição aprovados nos runs `46725070470` e `46725018370`. O tar continua exclusivo para validação. HD Externo confirma recebimento e testa no clone com login e escrita bloqueada; sem recibo novo na integração.
- Nuvem confirmou que a árvore de `42c1746e` coincide integralmente com o ensaio local da Agenda e do Dashboard aprovado em 36 testes. O run oficial `46726238672` ainda não listava artefato na consulta.

## Nuvem — Agenda integrada com o Dashboard

- PR #612 integrada em `42c1746e` após sucesso do run `46724304388` no HEAD exato `1d12ae34`. O merge inclui o Dashboard já integrado. Nuvem acompanha o CI e o pacote geral do SHA combinado. Evitar duas instalações sucessivas para os runs anteriores de Dashboard.
- A web da HML ainda retorna `73a38f00`. HD Externo confere manifesto, hash, retorno e SHA de API/web antes do aceite. Roteiro: Dashboard Corporativo compara o total do catálogo em Grupo CPA, CPA e 3Z; Agenda troca os mesmos contextos com consulta pendente e valida compromissos sintéticos.

## Nuvem — bases dos patches e conflito de documentação

- As bases `a10733ac` e `11c22887` estão disponíveis no checkout. A PR #601 permanece em `11c22887` e o GitHub indica conflito com a integração. Os arquivos `integracao-produtos.patch` e `pr601-correcoes.patch` não apareceram na busca da área compartilhada. HD Externo confirma a entrega privada; Nuvem valida hashes e aplica cada patch à sua base em seguida.
- A simulação de merge da candidata `72df3aec` com a integração `44df2665` apontou conflito apenas no STATUS e no HANDOFF. A candidata também inclui recortes de Dashboard e Comercial, então a integração de Cadastros deve selecionar as mudanças pertinentes após a comparação dos patches.
- CI de Dashboard e Agenda seguia em execução; sem pacote confirmado nesta consulta.

## Nuvem — abertura de Cadastros em Chromium

- Candidata `72df3aec`: a prova montada `cadastros-abertura-mounted.test.js` passou em Chromium com zero consultas de lista e de contagem antes da seleção. Menu levou 163,4 ms e a sondagem da página 75,9 ms nesta execução com sessão sintética. Os valores não medem a HML nem a reabertura.
- Nuvem preserva a candidata para comparação dos patches privados. HD Externo verifica a rota autenticada completa, cache frio/quente e troca Grupo CPA → CPA → 3Z assim que o recorte estiver publicado.
- Runs `46724827034` e `46724304388` seguiam em execução; o Dashboard ainda não listava artefato e o backend da Agenda estava pendente.

## Nuvem — ensaio de integração da Agenda com o Dashboard

- PR #612, `1d12ae34`, combinada localmente com `44df2665`: merge sem conflito e 36/36 testes focados em Agenda e contratos de interface, incluindo o Dashboard. Frontend, A1 e composição passaram no run `46724304388`; backend ainda rodava na consulta.
- Run oficial `46724827034` do Dashboard ainda sem artefato listado. Nuvem acompanha o pacote e mantém uma publicação por vez. HD Externo valida SHA servido e aceite na HML depois de receber o pacote.

## Nuvem — versão web servida e ensaio HTTP da candidata

- Marcador web público da HML conferido por HTTPS. Continua em `73a38f00`. O run `46724827034` do Dashboard ainda estava em execução, sem artefato listado. A integração `44df2665` e a PR #612 continuam em CI; sem recibo novo de instalação.
- PR #613, SHA `a5d56771`: nove testes canônicos de Fornecedores passaram no servidor em PGlite sintético, incluindo leitura das Empresas autorizadas e negativa de escrita. A Nuvem validou o contrato no código do pacote; o HD Externo ainda precisa confirmar recebimento e executar o aceite autenticado no clone.

## Nuvem — verificação do pacote de Fornecedores

- Recalculados diretamente do tar os hashes e tamanhos dos 2.240 arquivos. Manifesto e marcador web confirmam API/web `a5d56771`, opt-in de leitura e classificação `UNPUBLISHED_VALIDATION`. O recebimento privado pelo HD Externo ainda não consta no HANDOFF da integração.
- HD Externo registrou em `91a52c11` nove testes de servidor e quatro de cliente/preservação com dados sintéticos em `73a38f00`. O ensaio antecede o pacote da PR #613. Próximo passo do HD Externo: conferir o tar recebido e executar o aceite da grade autenticada no clone.
- Integração `44df2665` contém o Dashboard `702932e3` e acrescenta apenas o recibo de Fornecedores ao STATUS e HANDOFF. CI da integração `46724968168` na fila. O run `46724827034` e o CI da Agenda `46724304388` ainda não haviam concluído.

## Nuvem — pacote de validação da consulta de Fornecedores

- PR #613, SHA `a5d56771`: opt-in web explícito apenas em validação. Dois testes do empacotador passaram; a chamada sem modo de validação foi recusada. API/web no mesmo SHA; o manifesto marca `UNPUBLISHED_VALIDATION`.
- Tar para clone em `/workspace/shared/downloads/erp-fornecedor-a5d56771-validacao.tar.gz`, 4.149.961 bytes, SHA-256 `e49be754bde8bdcfa8e9222224ead6b88d50278d695d27f4dc20aac0c3d5d98f`. HD Externo confirma recebimento e ensaia GET autenticado e grade em Grupo CPA, CPA e 3Z com perfil e papel sem escrita. A flag da API monta o serviço que também tem rotas de importação e reversão; manter as permissões de escrita fechadas. Confirmar negativas com dados sintéticos no clone. Sem carga ou publicação nesta rodada.
- Dashboard `702932e3`: run `46724827034` ainda na fila. Agenda `1d12ae34`: run `46724304388` em execução na consulta.

## Nuvem — Dashboard integrado e leitura de Fornecedores comprovada

- PR #610 integrada em `702932e3`, após quatro checks aprovados no HEAD `97e83465` (run `46723383344`). Run da integração `46724827034` na fila. Nuvem acompanha CI e artefato único; HD Externo valida SHA servido e compara o cartão de Produtos com o catálogo no mesmo contexto, incluindo zero e paginação.
- Integração `67286753`: HD Externo comprovou leitura pelo serviço, busca por código e detalhe, com os mesmos 789 IDs em Grupo CPA, CPA e 3Z. Rota HTTP e grade autenticada continuam pendentes de candidata somente leitura. Nenhuma repetição de carga.
- PR #612 em `1d12ae34` aplica sem conflito em `702932e3` e aguarda CI. Avaliar integração após o pacote do Dashboard.

## Nuvem — leitura de Fornecedores e candidatas de versão

- Integração `969b70df`: o HD Externo confirmou a carga conciliada e encontrou a API servida com `ENABLE_FORNECEDOR_HTTP` desligado. A web depende de `VITE_ERP_HTTP_FORNECEDOR_READ`, ausente da configuração do empacotador oficial atual. A Nuvem deve preparar candidata de leitura com os dois opt-ins verificáveis. HD Externo executa a publicação autorizada e o aceite em Grupo CPA, CPA e 3Z. Não repetir a carga.
- Testes locais com `CHROME_BIN=/usr/bin/chromium`: 4/4. Incluem grades de Fornecedor, Produto e Cliente e cliente HTTP de Fornecedor com descarte de resposta atrasada. A execução inicial sem o caminho explícito não localizou o navegador padrão.
- PR #610 `97e83465`: CI em execução; PR #612 `1d12ae34`: CI na fila. Simulação de merge com `969b70df` sem conflito para ambas.

## Nuvem — carga de Fornecedores e correção do CI da Agenda

- Integração `0f7008ff`: HD Externo concluiu e conciliou 789 Fornecedores ativos do Grupo CPA, sem Empresa proprietária, sem duplicatas e com a janela temporária de escrita encerrada. A carga não deve ser repetida. Consulta autenticada ainda depende de disponibilidade da função na HML.
- PR #612: o frontend falhou no run `46722932096`. A Nuvem reproduziu uma referência duplicada do hash da Agenda e a atualizou no HEAD `1d12ae34`. As duas suítes locais passaram, 35/35. Novo CI pendente.
- Preços: Orçamentos e Pedidos já usam o ID da unidade principal vindo do cadastro oficial de Produto. Reusar esse vínculo no formulário. A API de Preços valida também unidades secundárias cadastradas. Item existente deve manter seu ID e unidade; produto sem unidade oficial requer correção no cadastro antes de ser incluído.

## Nuvem — Preços no PostgreSQL sintético

- PR #609, SHA `59ad0919`: `runtime07b.test.ts` passou em 16/16. A releitura HTTP após reiniciar a aplicação preservou o código sintético 001 e a edição conjunta. A suíte também provou reversão em falha de item. O HD Externo segue responsável pela 001 real e pelo ensaio do clone privado.
- No formulário de Preços, custo e margem alimentam recálculo e aparecem na grade de itens, e markup de IA aparece após a aplicação de sugestões. A Nuvem segue responsável pela adaptação da interface. O dossiê registra os pontos a preservar.

## Nuvem — contrato do formulário oficial de Preços

- Comparação de `TabelaPrecoFormCompleto.jsx` com a API da PR #609 (`59ad0919`) identificou duas diferenças que impedem trocar o cliente diretamente. O formulário carrega até 1.000 itens e grava em etapas, enquanto a API usa operações explícitas por ID e requer unidade oficial em cada inclusão. O [dossiê](docs/DOSSIE_VISUAL_FUNCIONAL.md#ligação-do-formulário-ao-contrato-oficial) registra o mapeamento e o aceite.
- Nuvem responde pelo formulário e pela prova sintética. HD Externo responde pelo ensaio privado do pacote e pela procedência da 001. Até esta consulta, a integração `ea821a97` ainda não registrava recebimento. CI da Agenda em execução; CI do Dashboard na fila.

## Nuvem — contraprova do catálogo e localização do pacote de Preços

- PR #610, SHA `97e83465`: 17/17 na suíte HTTP do catálogo (`runtime03.test.ts`), incluindo total estável sob paginação. CI exato no run `46723383344` ainda na fila na consulta.
- PR #609: pacote de clone localizado em `/workspace/shared/downloads/erp-zuccaro-59ad0919-precos-clone.tar.gz`, 4.044.312 bytes, SHA-256 `1bb03fcbba8a3d7919caeb4895d133563b68089e564ee2f55cbb6b982db25964` reconferido. Disponível na Nuvem. HD Externo confirma recebimento privado antes do ensaio de listagem, detalhe, gravação de cabeçalho e itens, nova sessão e contraprova da 001.
- A Nuvem simulou a integração da PR #609 em `ea821a97`. Os conflitos se limitam ao STATUS e ao HANDOFF. A PR e o SHA do pacote foram preservados enquanto se aguarda a contraprova no clone.

## Nuvem — preparação da próxima versão geral

- Dashboard, PR #610 em `97e83465`, sincronizada com `ea821a97`. A candidata usa STATUS e HANDOFF da integração; os registros técnicos da Nuvem ficam nesta branch de coordenação. Iniciar avaliação pelo CI do novo HEAD.
- Agenda, PR #612 em `5269ffbe`, aplica sem conflito em `ea821a97`. Frontend iniciou no run `46722932096`; demais checks estavam na fila na consulta.
- O GitHub ainda lista o artefato `15488949393` do run `46650741023` como vigente para `73a38f00`. A Nuvem confirmou os metadados, porém o armazenamento do GitHub recusou o download neste ambiente. A conferência do arquivo e do retorno usa a cópia do HD Externo. O pacote novo só nasce no push da integração após o CI aprovar seu SHA; conferir manifesto, SHA único de API/web, hash do tar e recibo da versão servida.

## Nuvem — verificação das candidatas e recibo da VPS

- Dashboard, PR #610 em `cf02bc45`: suíte local de contratos da interface 28/28. CI da PR enfileirado no run `46722988515`.
- Agenda, PR #612 em `5269ffbe`: build web e typecheck locais aprovados após a combinação dos recortes. CI da PR enfileirado no run `46722932096`. A Nuvem controla a integração; o HD Externo valida as rotas publicadas. Pacote oficial, SHA servido e aceite permanecem pendentes.
- Fornecedores, integração `ea821a97`: HD Externo registrou remoção autorizada do clone descartável e 22.908.317.696 bytes livres após a operação. A carga depende de ligar o executor ao destino HML com fechamento recuperável e revalidar a margem no ato.

## Nuvem — integração das candidatas de Dashboard e Agenda

- PR #610: frontend, backend, A1 e composição aprovados no run `46721397401`, SHA `34bd8e1d`. A integração avançou e os conflitos de documentação foram resolvidos preservando os registros do HD Externo. Novo HEAD `cf02bc45` aguarda CI do SHA exato.
- PR #612: HEAD `5269ffbe` combina o cache da PR #611 e a retirada da sincronização simulada. Oito testes locais passaram no conjunto. Nuvem acompanha CI e mantém uma única integração da Agenda. Aceite da rota autenticada segue com o HD Externo após publicação.

## Nuvem — Agenda operacional e espaço da HML

- PR #612 em rascunho, `1c31dd70`, base `2691830e`. Retira a ação simulada de Google Calendar e a indicação derivada da flag de Maps. Sete testes locais passaram. Nuvem revisará em sequência com a PR #611 e repetirá os testes no SHA combinado.
- HD Externo confirma em HML, após publicação, que a Agenda mantém os compromissos e que Maps não apresenta estado de sincronização na rota.
- Fornecedores: `2691830e` registra déficit inicial de 1.793.609.728 bytes. O executor identificou um volume descartável de ensaio, com 2.958.761.984 bytes medidos. Operação local permanece com o HD Externo, condicionada à autorização específica registrada no HANDOFF da integração e à nova medição.

## Nuvem — build da Agenda e verificação do Google Calendar

- PR #611, SHA `99683fca`: build web local concluído. Checks do GitHub ainda em execução na consulta. Nuvem acompanha o CI antes da integração e o HD Externo mantém o aceite da rota na HML.
- O dossiê registra que o botão de sincronização da Agenda em `73a38f00` usa uma flag de Maps e grava um evento de demonstração. A verificação da integração real com Google Calendar permanece pendente.
- Integração `0d3d2ef1`: HD Externo comprovou recuperação da janela de escrita em processos independentes no clone de Fornecedores. A validação prévia no destino HML e a execução da carga permanecem com o HD Externo.

## Nuvem — cache da Agenda por contexto

- Nuvem abriu a PR #611 em rascunho no SHA `99683fca`, base `8c291771`. Eventos, clientes e pedidos passam a usar Grupo, modo e Empresa na chave. Oito testes locais passaram, incluindo resposta atrasada e contexto inválido.
- Próximo passo: CI e revisão da Nuvem. Quando a versão estiver em serviço, o HD Externo verifica a rota completa com alternância Grupo CPA → CPA → 3Z. Aceite autenticado e publicação pendentes.

## Nuvem — Agenda e CRM na recuperação V22

- Revisões comparadas: Base44 `2d8afca3` e código HML `73a38f00`. A análise do [dossiê](docs/DOSSIE_VISUAL_FUNCIONAL.md#agenda-e-crm) confirmou funções distintas. A Agenda mantém compromissos em `Evento` e o CRM mantém relacionamento em `Oportunidade`, `Interacao` e `Campanha`.
- Nuvem: preservar as duas rotas e avaliar a chave de cache da Agenda após a conferência de contexto. HD Externo: conferir permissões, registro e contagens sintéticas por Grupo CPA, CPA e 3Z na HML.
- Integração `5c60c620`: preflight somente leitura de Fornecedores confirmado pelo executor. A carga ainda depende do orquestrador auditado e da recuperação persistente. PR #610, run `46721397401` em `34bd8e1d`: A1 e composição aprovados, frontend e backend pendentes na consulta.

## Nuvem — percurso Chatbot e Hub de Atendimento

- O dossiê registra as fontes e permissões do Chatbot e do Hub, com 13 testes locais aprovados. O encaminhamento já existe. Falta prova autenticada de continuidade em CPA e 3Z e conferência do alcance das contagens.
- Integração `7e2297ed`: Empresa comprovou carga e fechamento integrados de Fornecedores no clone, com 789 registros conciliados e zero inserções na repetição. Execução HML permanece com o HD Externo. CI da PR #610 em `34bd8e1d`: A1 e composição aprovados; frontend e backend seguiam em execução na consulta.

## Nuvem — fonte de Produtos no Dashboard principal

- Em `73a38f00`, `countEntities(Produto)` do Dashboard consulta armazenamento local. A grade HTTP de Produtos consulta catálogo oficial quando habilitada. O dossiê registra a divergência e o roteiro para comparar as fontes; o zero observado em Grupo CPA ainda precisa da evidência de rede da sessão.
- PR #610 em `34bd8e1d`: A1 aprovado; demais checks em execução na consulta. A Nuvem mantém a correção de fontes em recortes separados e o HD Externo mantém a conferência autenticada. Sem alteração na HML.

## Nuvem — indicadores comuns dos dois Dashboards

- No código de `73a38f00`, Dashboard usa resumo oficial de Pedidos; Corporativo agrega a lista de Pedidos e tem ranking, ordens e estoque por Empresa. Contagens corporativas de Clientes/Produtos recorrem ao tamanho da lista, inclusive após zero retornado pela API. O dossiê registra as fontes e o plano de validação.
- Nuvem: unificar a fonte dos indicadores comuns preservando as visões corporativas. HD Externo: comparar filtros, totais, permissões e troca de contexto na HML. Suíte local do Dashboard aprovada em 25/25. Sem mudança de runtime.

## Nuvem — caminhos de Integrações

- A aba da Administração e a rota direta montam o mesmo índice em `73a38f00`. O dossiê registra oito abas, filtro da configuração por Grupo/Empresa e diferença dos controles de acesso. A rota direta preserva a entrada granular para a função.
- HD Externo: confirmar o acesso efetivo de administrador, perfil exclusivo de Integrações e perfil restrito. Nuvem: manter o índice compartilhado e condicionar eventual redirecionamento ao teste de equivalência. Sem alteração de código ou publicação neste lote.

## Nuvem — recuperação V22 e unificação de módulos

- **Nuvem, identificação e matriz.** ERP Integra main ativa, revisão Base44 `2d8afca3`, status ready. V22.1 identificada na página Documentação, V22.0 nos campos de liquidação de ContaReceber. Publicação histórica pendente de registro com revisão, data e ambiente. A matriz das seções e a primeira duplicação de navegação comprovada estão no [dossiê](docs/DOSSIE_VISUAL_FUNCIONAL.md).
- **HD Externo, conferência autenticada.** Na HML `73a38f00`, confirmar as entradas da matriz com perfil autorizado e restrito em Grupo CPA, CPA e 3Z. Registrar rota, perfil, contexto, flag, fonte, filtro, contagem e motivo de ausência quando demonstrável. Recuperar também o histórico de publicação Base44 e as capturas azul-claro datadas, se disponíveis no acervo local. Somente leitura.
- **Nuvem, unificação.** Tabelas de Preço é a primeira duplicação de entrada. Cadastros fica como gestor oficial; Comercial preserva o consumo e o atalho para a grade oficial. Implementação depende de validar navegação e disponibilidade do contrato da PR #609. A regra de revisão para novos módulos consta em AGENTS.md.
- **Nuvem, frentes independentes.** Cadastros continua aguardando a leitura privada dos dois patches. Comercial 360 tem provas sintéticas parciais, com ciclo completo por modalidade e Empresa ainda pendente. Excluir Clientes da importação Base44. Nenhuma carga ou publicação nesta revisão.

## Nuvem — CI da candidata sincronizada de Cadastros

- Run `46711569781` concluiu com frontend, backend (incluindo PostgreSQL), A1 e composição aprovados no SHA `72df3aec69ebb9484ed9bdf6fcd0b2bf18876a3a`. O empacotamento oficial só roda na integração. A candidata segue isolada.
- Próxima operação de Cadastros: ler os dois patches no canal privado, conferir hashes e bases e validar o resultado. Os arquivos continuam indisponíveis no workspace da Nuvem. Sem publicação.

## Nuvem — CI da candidata de Cadastros aprovado

- Run `46709605872` concluiu com sucesso no SHA `ee1cd0f6e9386209f4039904b6714ab9bee325aa`: frontend, backend, A1 e composição aprovados. O job de pacote oficial só roda após push na integração e foi ignorado nesta branch.
- A integração remota continua em `9d25f336`. A candidata segue isolada. A validação dos dois patches aguarda leitura dos arquivos privados pela Nuvem. Depois, conferir hash, base e diff, rodar CI no SHA resultante e só então preparar a publicação HML para o HD Externo.

## Nuvem — contratos de Cadastros na pré-integração

- Em `ee1cd0f6`, passaram 49 testes de contratos de Cadastros e 13 testes locais do servidor. A suíte do servidor cobriu reserva de código, preservação de identidade na reabertura e no replay, atomicidade da auditoria e negativas de escopo e perfil.
- A candidata segue em CI. Os dois patches ainda estão no canal privado da VPS, sem acesso de leitura pela Nuvem. A conferência de hash e a aplicação nas bases indicadas continuam como a próxima etapa de Cadastros.

## Nuvem — tempos da candidata de Cadastros

- Pré-integração `ee1cd0f6` em branch isolada. Em três execuções Chromium com HTTP local sintético, medianas do clique à grade em CPA: Clientes primeira abertura 84,0 ms, Produtos primeira abertura 65,2 ms e reabertura 38,4 ms. As três execuções confirmaram zero consultas iniciais. Em três execuções adicionais com o mesmo cenário, a mediana de reabertura de Clientes foi 49,8 ms (42,0 a 53,5 ms). As medições usam HTTP local sintético e não incluem latência da HML.
- CI `46709605872`: A1 e composição concluídos com sucesso; frontend e backend em execução na consulta. Os dois patches privados continuam pendentes de leitura pela Nuvem. Cadastros permanece a etapa atual.

## Nuvem — execução na ordem Cadastros, Preços e Comercial

- Cadastros: o recibo `76abb0e6` confirma o diretório privado com os dois patches. Nuvem não tem acesso a esse destino e os arquivos não estão no workspace. ACK por arquivo, confronto das bases e integração seguem pendentes.
- Preços: o HD Externo informou em `76abb0e6` que o tar não estava no HD. O arquivo e o SHA-256 conferido estão na área compartilhada da Nuvem; referência, hash e roteiro constam na PR #609. O acesso ao tar pelo executor e o recibo de leitura ainda precisam ser confirmados. Repositório público, pacote permanece na área privada.
- Comercial: Nuvem executou 19 testes sintéticos de títulos por pedido e movimentos HTTP. Em Chromium, passou o cenário de baixa parcial que retoma o mesmo evento e reabre quitada. Falta a execução consecutiva de revenda CPA, produção CPA e os recortes 3Z com dados sintéticos em ambiente autorizado.
- Backup posterior ao delta de Pedidos: HD Externo registrou em `9d25f336` restauração isolada, comparação de 37 tabelas e cópia externa conferida. HML servindo `73a38f00` conforme recibo anterior.

## Nuvem — aceite parcial da HML e retomada de Cadastros

- HML: manifesto externo confirma API e web em `73a38f00`. Empresa comprovou navegação, período e contexto em `6a74ad36` e, após aplicar o delta somente leitura, registrou Pedidos no Período como **zero confirmado, oficial** em Grupo CPA, CPA e 3Z em `9440bfde`. Dados de Pedidos e fluxo Comercial seguem pendentes de homologação.
- Cadastros: PR #601 em `11c22887`, check frontend falho e estado de integração com conflitos. Nuvem repetiu quatro testes em Chromium no SHA exato, incluindo a rota montada com rede HTTP sintética. Confirmou zero listas antes da escolha, Clientes e Produtos com busca por código/nome, paginação, erro/reabertura, Grupo CPA/CPA/3Z e descarte de resposta atrasada. Comparativo local anterior com três execuções: Produtos CPA 40,8 ms na abertura e 27,7 ms na reabertura; Clientes CPA 96,5 ms na abertura. Falta medição autenticada da HML.
- Patches: os recibos da Empresa confirmam as bases e hashes registrados para `integracao-produtos.patch` e `pr601-correcoes.patch`. Nuvem ainda sem leitura dos bytes do canal privado, portanto integrabilidade não conferida. Aguardar acesso aos dois arquivos para hash e aplicação contra as bases exatas.
- Preços: Nuvem encaminhou referência, hash e roteiro do clone ao HD Externo no [comentário da PR #609](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/609#issuecomment-7319739319). Recibo pendente. A Tabela 001 real permanece em conciliação de origem e escopo.
- Frente independente Comercial 360: passaram nove testes sintéticos de frontend, incluindo Chrome montado, timeline, escopo e RBAC, e quinze testes locais de composição e alçadas HTTP. Essa evidência cobre os recortes testados. A homologação por Empresa de revenda e produção, incluindo expedição, faturamento de teste e quitação, segue pendente.

## Nuvem — CI de Preços aprovado e prova de Pedidos no clone

- CI da PR #609 no SHA exato `59ad091930c07d848f715c54b4838f9c557a2efb`, run `46696653075`: frontend, backend, A1 e composição aprovados. O job de pacote HML foi ignorado pelo workflow da PR. O tar existente segue exclusivo de validação no clone.
- A Empresa registrou em `4eff63af` a rota real de resumo de Pedidos do runtime `73a38f00` no clone restaurado, com autenticação sintética e sem `public` no caminho. Login 200; Empresas retornaram uma linha cada, consolidação retornou duas, Grupo alheio recebeu 403 e anônimo 401.
- HD Externo mantém o delta e a reversão específicos do schema HML para Pedidos. Preços na PR #609 ainda aguarda prova própria no clone e recibo do tar. Nenhuma instalação ou carga da 001.

## Nuvem — arquivo de validação de Preços conferido

- Arquivo `erp-zuccaro-59ad0919-precos-clone.tar.gz`, 4.044.312 bytes, SHA-256 `1bb03fcbba8a3d7919caeb4895d133563b68089e564ee2f55cbb6b982db25964`. A Nuvem releu o manifesto dentro do arquivo e verificou o hash do tar. Uso exclusivo em clone (`UNPUBLISHED_VALIDATION`). Arquivo disponível na área compartilhada do workspace Nuvem; recebimento pelo HD Externo pendente.
- CI do SHA `59ad0919`, run `46696653075`: frontend, A1 e composição aprovados. Backend ainda em execução na consulta. Último recibo da Empresa `2f3eee8e`.

## Nuvem — pacote de validação de Preços para o clone

- Nuvem implementou `--validation-precos` em `e288bb60`, branch `codex/nuvem-pacote-validacao-precos-20261201`. O modo exige validação e marca manifesto e marcador web como `UNPUBLISHED_VALIDATION`, com leitura e escrita de Preços habilitadas. O modo padrão mantém o contrato anterior.
- Ensaio local com runtime `59ad0919` e empacotador de validação gerou API/web com 2.240 arquivos conferidos. SHA-256 do inventário `20dae73c89a799eb1d658448dc85a1454ea48e899968786ae93019c75ab2fbc5`. Duas verificações de empacotamento passaram. O comando rejeitou habilitar Preços fora do modo de validação.
- Artefato local para ensaio em clone, sem instalação. A PR #609 mantém o SHA em CI. O HD Externo conserva a execução do ensaio com schema e permissões da HML.

## Nuvem — roteiro de aceite autenticado de Preços

- Nuvem consolidou no dossiê os critérios de schema, pacote, leitura, gravação, recarga e procedência da 001. PR #609 em `59ad0919`: checks A1 e composição aprovados, suítes frontend e backend em execução na consulta.
- Último recibo do HD Externo continua em `2f3eee8e`, com runtime publicado preparado no clone. O pacote padrão conferido tem as opções de Preços desativadas. O ensaio de permissões no clone e o CI do SHA candidato precedem a habilitação.

## Nuvem — verificação do pacote API/web da PR #609

- Nuvem gerou o pacote local de `59ad091930c07d848f715c54b4838f9c557a2efb` pelo empacotador oficial e recalculou os hashes de 2.240 arquivos, 18.135.670 bytes. SHA-256 do inventário: `a05eedbd530d82529461f43d006068c7cda08c69787359b9c268eec0b1949f9a`. Marcador web confirma o mesmo SHA para API e web.
- O pacote padrão não habilita as opções de Preços. Serve à verificação de empacotamento. CI do SHA ainda em execução na consulta, com A1 e composição aprovados. HML segue em `73a38f00`.
- HD Externo mantém o ensaio autenticado com schema e permissões do clone, último recibo `2f3eee8e`. Nuvem mantém o fechamento da PR #609 e o empacotamento com a configuração de Preços após essa evidência.

## Nuvem — recibo de Relatórios e reprodução da gravação parcial em Preços

- Recibo da Empresa `6a74ad36`: em `73a38f00`, o período Este Ano (01/01/2026 a 01/12/2026) e o contexto foram preservados em Dashboard → Relatórios → Dashboard nos três contextos. O indicador de Pedidos exibiu indisponibilidade em CPA. Estado: navegação aceita; totais e fluxo Comercial pendentes. Promoção final aguarda decisão do proprietário.
- HD Externo confirmou a migration 013 e as três relações de Preços em `public`, ausentes no schema HML. O papel da API não tem SELECT em `public.tabelas_preco`. HD Externo conduz o ensaio da migration e das permissões mínimas no clone.
- Nuvem executou o handler de salvamento do SHA `73a38f00` isoladamente com dependências em memória. Na falha injetada no segundo item, o cabeçalho já estava alterado, o item anterior removido e apenas o primeiro novo item persistido. Nuvem assume a correção da gravação conjunta em branch própria; a procedência e o escopo da Tabela 001 continuam pendentes de contraprova. O ensaio não acessou HML.

## Nuvem — Tabela 001 e seletores comerciais

- A árvore de código foi comparada com a versão servida `73a38f00`. Os seletores canônicos de Orçamentos e Pedidos carregam Preços junto aos outros cadastros oficiais. Uma falha da rota de Preços interrompe esse carregamento. O dossiê registra o teste necessário em CPA e 3Z e o risco de gravação parcial do formulário atual.
- Nuvem executou os testes `runtime07b` e `runtime-onda2-preco-snapshot`: 22/22 em ambiente local, com PGlite e dados sintéticos. Próximo, HD Externo: verificar o schema e o papel efetivo da API pelo roteiro de metadados existente. A origem da `001` e seu escopo continuam pendentes de evidência autenticada em Casa e na Empresa.

## Nuvem — inventário da Documentação Base44

- Nuvem conferiu `/Documentacao` em `2d8afca3`. A página se identifica como V22.1 e tem quatro abas. O dossiê mapeia os assuntos e as referências atuais, com critério de aceite pelo perfil do módulo Sistema. Publicação e aparência da versão azul ainda dependem de evidência.
- A integração permanece em `41964f3f`. A nova tentativa de conectar ao navegador falhou antes de alcançar a sessão autenticada. Aceite HML pendente.

## Nuvem — conferência do lote de Fornecedores

- A integração remota está em `41964f3f`, que registra a inspeção do destino pelo HD Externo. O manifesto privado `4905483e` contém 789 registros candidatos e segue sem liberação para execução. A leitura da Empresa confirmou que o destino ainda não contém fornecedores.
- Nuvem conferiu 23/23 testes locais de cadastro mestre, preservação do roteamento e leitura autenticada de Fornecedor, incluindo descarte de resultados após mudança de escopo. Essa evidência cobre o código, sem homologar a carga. HD Externo mantém a execução privada. A decisão pendente é compartilhar o cadastro no Grupo CPA com as Empresas autorizadas, preservando a ausência de Empresa de origem.
- O manifesto público da HML reconfirmou API e web em `73a38f00`. PR #601 permanece em `11c22887`. O controle remoto do navegador voltou a falhar antes de acessar a sessão autenticada.

## Nuvem — período de Dashboard em Relatórios

- Responsável pela validação: Codex Nuvem. A árvore de `src` e `tests` é idêntica à do SHA HML `73a38f00`. A suíte `node --test tests/dashboard-overhaul-contracts.test.js` passou em 25/25. A leitura do código confirmou que as abas Vendas e Financeiro também inicializam seus próprios filtros com os parâmetros da URL e aplicam o intervalo aos registros.
- Proprietário informou que já entrou na HML. A ferramenta de controle falhou antes de listar as abas. O aceite funcional segue pendente de acesso à sessão para comparar períodos e totais em Grupo CPA, CPA e 3Z e verificar o retorno ao Dashboard.

## Nuvem — verificação externa da publicação 73a38f00

- Nuvem confirmou API e web no SHA `73a38f0086faf14fe74c7763747fbe0d116b9d50`. Saúde, Dashboard e Relatórios responderam HTTP 200 externamente. Recibo de instalação do HD Externo em `ce23dae2`, com retorno conjunto para `a8de719c`.
- CI, pacote verificado e SHA servido comprovados. Aceite funcional autenticado pendente: login do proprietário, ida e volta Dashboard → Relatórios com período e escopo mantidos em Grupo CPA, CPA e 3Z. Nenhuma promoção ao ambiente final.

## HML: 73a38f00 em servico, aceite autenticado pendente

- Codex Empresa, base 2b81c109. Precheck e publicacao somente API/web passaram com backup 5769b0e7 restaurado e ACK externo, 2.240 arquivos conferidos, executor privado SHA 382548d8 e retorno a8de719c preservado em dois containers parados. HTTP externo confirmou API/web 73a38f00 e health ok. Sem ajuste de acesso, DDL ou carga.
- Chrome abriu Entrar no ERP, sem sessao autenticada disponivel. Proximo: proprietario entrar, devolver controle, conferir Dashboard/Relatorios/Dashboard com periodo e contexto em Grupo CPA, CPA e 3Z. Falha do aceite aciona retorno conjunto para a8de719c e nova prova de saude e login. Sem promocao final ou mudanca operacional.

## Nuvem — revisão da troca API/web 73a38f00

- HD Externo comprovou limpeza das nove árvores, ganho de 1.974.345.728 bytes, backup fresco com 26 tabelas restauradas e ACK externo. Tar do pacote já está verificado no staging privado. HML ainda serve `a8de719c`.
- A PR #606 altera Relatórios, mas o pacote é geral: o diff entre `a8de719c` e `73a38f00` também inclui Cadastros, Dashboard, Comercial e API de pedidos/sessão. Nenhum arquivo de migration mudou. A troca deve manter configuração e flags vigentes, sem executar migrations, seed, ajustes de catálogo ou permissões.
- Próximo, HD Externo: revisar o procedimento de retorno conjunto API/web em `a8de719c`; na troca, conferir login, escopo de sessão, leitura de Cadastros e Pedidos e o período Dashboard → Relatórios em Grupo CPA, CPA e 3Z. Somente depois registrar SHA servido e aceite funcional separadamente.

## HML: margem liberada, backup fresco confirmado e pacote em staging

- Codex Empresa, base 572d6f91. Autorizacao cc2357e9 conferida; backup anterior 4a10a720 confirmado no HD e na VPS por SHA, bytes, restore e ACK. Removidas somente as nove arvores recriaveis de b350a8c3 apos checar realpath, montagens, handles, lockfiles e ZIP Chrome. Livre de 20.981.305.344 para 22.955.651.072 bytes (+1.974.345.728). Backups, par EMP03, leitor, volumes e retornos preservados.
- Backup oficial hml-20261201T155659Z-5769b0e7: servico saiu 0, restore verificado de 26 tabelas, 47.790.080 bytes, SHA ca004a94; copia no HD relida e ACK oficial EXTERNAL_ACK_VERIFIED. Tar 73a38f00 enviado ao staging privado hml-runtime-73a38f00-15488949393, 4.151.915 bytes, SHA 8aaf8a90 conferido na VPS.
- Sem troca: API/web a8de719c e retorno a preservar. Proximo: preparar e revisar procedimento exclusivo API/web 73a38f00 com rollback a8de719c e sem o ajuste catalog do executor anterior; confirmar destino/identidade/saude antes da troca e aceite autenticado Dashboard/Relatorios em Grupo CPA, CPA e 3Z. Sem DDL, grants, cargas ou operacional. Nuvem ainda sem recibo observado dos patches.

## Nuvem — identidade dos cadastros mestres

- Prova adicional no PostgreSQL 16 descartável: 8/8, sem skips. Cobriu sequências organizacionais concorrentes, replay e reversão, autenticação com papel restrito, leitura consolidada de pedidos, isolamento entre empresas e reuso seguro de conexão. Nenhum banco HML usado.
- Nuvem validou a árvore de código e testes equivalente à integração `572d6f91`: 26/26 testes do frontend sobre contratos de Cadastros e escopo de Grupo, e 27/27 do backend sobre persistência, sequência de códigos, identidade legada, importação de Fornecedores e atomicidade. Sem skips. Dados sintéticos.
- Aceite ainda pendente na HML: comprovar o mesmo ID no Grupo e nas Empresas autorizadas, nos dois sentidos, inclusive em seletores e relatórios. HML ainda serve `a8de719c`; instalação depende do recibo do HD Externo para a limpeza autorizada e o backup.

## Autorização do proprietário — limpeza delimitada da VPS, 01/12/2026

- **Executor: HD Externo.** O proprietário autorizou remover as nove árvores recriáveis inventariadas em `b350a8c3`, desde que o backup já esteja no HD Externo. Confirmar a cópia externa e sua integridade antes de remover, e reconfirmar que cada árvore está fora de uso e pode ser recriada. Se a condição do backup não puder ser comprovada, manter os arquivos.
- Escopo: as quatro árvores de dependências e as cinco árvores de dependências, cache e Chromium desse checkpoint. Preservar backups, volumes, arquivos de retorno e o par EMP03. Após a limpeza, medir a margem real, gerar e restaurar um backup novo e confirmar a cópia externa antes de instalar `73a38f00`. Registrar os recibos conforme o procedimento abaixo.
- Nuvem publicou este repasse pelo GitHub. A execução na VPS e o recibo continuam a cargo do HD Externo.

## HML: pacote 73a38f00 recebido, instalacao bloqueada pelo backup

- **Recibo de instalação a preencher pelo HD Externo:** após decisão explícita sobre a limpeza, registrar espaço em bytes antes/depois no filesystem do backup, tamanho do banco, piso efetivo e margem. Registrar ID e SHA do backup novo, resultado da restauração e ACK externo. Se a reserva falhar, manter a HML atual. Com gates cumpridos, registrar hash do pacote, SHA de retorno `a8de719c`, SHA de API/web após a instalação e resultado do aceite Dashboard → Relatórios nos três contextos.

- Codex Empresa, base b6b36310: medicao READ ONLY pelo guard canonico identificou banco de 422.878.231 bytes; minimo real 22.743.471.174, livre 20.982.222.848, deficit 1.761.248.326 bytes (807.343.174 ainda faltariam apos quatro dependencias). Cinco candidatos adicionais sob /root/erp-private/supplier-linux.sVx6oH: code/node_modules, code/server/node_modules, cache/_cacache, tmp/node-compile-cache e browser/chrome-linux64. Somam 1.020.440.576 bytes, sem mount Docker ou PID observado; lockfiles presentes e chrome.zip passou integridade. Total potencial das nove arvores: 1.974.345.728 bytes; margem estimada 213.097.402 bytes, nao medida. Sem exclusao: consolidar autorizacao exata e reconferir uso antes de agir, depois medir, gerar/restaurar backup fresco e confirmar externo. Os dois SHA do par EMP03 da VPS divergem da variante EMP03-PROVENANCE no HD, embora tamanhos coincidam; preservar par e leitor. Sem deploy ou carga.

- **Nuvem, revisão do gate `b6b36310`:** o ganho estimado de 953.905.152 bytes deixaria 21.936.168.960 bytes livres, 192.897.024 acima do piso estático. O script também exige espaço estritamente maior que 20 GiB + max(256 MiB, 3 × `pg_database_size`). Com esse ganho integral e sem outro consumo, o tamanho máximo do banco seria 153.777.493 bytes. O tamanho do dump comprimido não substitui essa medida. HD Externo deve medir banco e filesystem efetivos e validar margem antes de decidir sobre as quatro árvores. Nuvem não executou limpeza.

- Codex Empresa, base ce347fba: medidos 20.982.263.808 bytes livres; deficit de 761.008.129 bytes para o primeiro limite. Inventario somente leitura identificou quatro arvores node_modules em legacy-importer-candidate-20261013 (397.672.448 + 81.416.192 bytes) e legacy-code-validation (397.500.416 + 77.316.096 bytes), raiz e server em ambos. Nenhum arquivo rastreado nessas arvores, lockfiles presentes, nenhum mount Docker ou PID observado pelo lsof. Soma 953.905.152 bytes, estimativa antes da margem dinamica. Sem remocao; confirmar escopo e revalidar uso antes de limpar. EMP03 segue referenciada pelo container parado; preservar, assim como backups, volumes e retornos. ACK dos patches ainda nao observado.

- Codex Empresa, base 1fa6dd09. Artefato 15488949393 recebido do GitHub autenticado no HD; ZIP SHA 6c601a5e conferido com digest remoto, tar SHA 8aaf8a90 conferido com recibo e334abc6. Manifesto do SHA 73a38f00 teve 2.240 arquivos conferidos, sem dados/segredos ou migracoes executadas. Run 46650741023 e cinco checks verdes. PR 607 aberta, sem sucessor integrado encontrado nesta verificacao.
- HML segue saudavel, API/web a8de719c (versao de retorno a preservar), sem troca. Backup 4a10a720 ja restaurado no clone e copia local conferida, mas o agendado atual falhou FREE_SPACE_RESERVE. Medidos 20.982.329.344 bytes livres, pelo menos 760.942.593 bytes abaixo do primeiro limite, antes da margem de recuperacao. Nao reduzir a reserva nem remover arquivos sem verificar equivalencia e uso. Proximo: liberar margem comprovada, gerar/restaurar backup fresco, copiar ao HD e confirmar ACK, fixar retorno API/web e executar aceite Dashboard/Relatorios nos tres contextos.
- Patches reconferidos na VPS: integracao-produtos base a10733ac SHA 6fbf3ff2 e pr601-correcoes base 11c22887 SHA 320fad30. Recebimento do pacote comunicado a Nuvem; solicitado recibo individual de leitura dos patches. Sem retransmissao, ACK dos patches ainda pendente nesta verificacao.
- Entregas: insumos addresses99/100/10 do piloto anterior nao trazem a chave tripla no objeto de origem ou em campo explicito. Nao usar como mapa dos 117 locais. Proximo: recuperar entrada ou recibo por registro da carga real. Fornecedores 4905483e segue com 789 no manifesto nao executavel; compartilhar sem Empresa de origem e escrita exigem decisoes proprias. Nenhuma carga, acesso ou deploy nesta rodada.

## Empresa: recepcao da Nuvem e retomada do legado

- Base 1487a44e, Codex Empresa. HML respondeu health ok e API/web a8de719c no endpoint oficial de versao. Pacote 73a38f00 ou sucessor identificado pela Nuvem nao localizado na area privada de entrada consultada; sem manifesto/hash de entrega, nao instalar. Proximo: Nuvem indicar artefato e recibo no canal privado existente; Empresa revalidar pacote, backup externo e retorno.
- Patches no destino privado conferem: integracao-produtos (base a10733ac, SHA 6fbf3ff2) e pr601-correcoes (base 11c22887, SHA 320fad30); sem retransmissao. O ultimo retorno da Nuvem ainda informa que nao recebeu os patches. O HANDOFF ja esta acessivel via GitHub; nao publicar o WIP nem ampliar acesso SSH.
- Entregas: localizados insumos do piloto de outubro (99, 100 e 10 linhas) e revisao de origem 611002d0 (99 aprovadas na revisao, uma falha, 100 chaves de piloto isolado, import_authorized=false). Os insumos contem key, fingerprint e payload. Proximo: verificar se ha chave nativa e pos-imagem por registro correspondentes ao lote que gerou os 117 locais; os logs resumidos nao sao mapa de destino. Sem repetir SQL anterior.
- Lote independente: manifesto Fornecedores 4905483e ainda indica 789 payloads e executable=false. Falta decisao de compartilhamento no Grupo sem Empresa de origem, perfil/policies/flag exatos, backup revalidado e autorizacao do manifesto. Sem nova transferencia, ensaio, escrita, deploy ou mudanca operacional.

## Clientes: recorte de conciliacao de entregas existentes

- Codex Empresa, base 3b0d8af7: export ClientesObras de 18 e 25/11 tem SHA identico 6a8e2a64. Cruzamento da chave tripla com plano af4003dc: 117 unicos, zero ausentes/ambiguos, zero alteracoes nos campos brutos comparados, inclusive CEP. O export nao tem coluna explicita de numero/pais. O contrato 8cedd3c6 distingue caixa postal e CEP de cobranca, que nao provam endereco de entrega. Nao reextrair snapshots iguais; buscar documento/export nativo de entrega ligado pela chave, sem promover sufixos ou defaults. Zero complemento elegivel, carga ou ativacao.

- Codex Empresa, base 8f116ec2: consulta READ ONLY no clone 4a10a720 comparou mapa e4595fa5 com 117 UUIDs encontrados, 117 Grupo/Cliente corretos, 117 procedencias iguais, 117 finalidades Entrega e todos inativos/incompletos. Nove campos de endereco comparados sem divergencias; updated_at posterior nos 117, nao prova edicao manual. Plano original sem numero/pais para todos e um CEP invalido preservado em bruto. Nenhum complemento comprovado nessa fonte; buscar fonte nativa adicional e, se elegivel, usar CAS fresco e reversao por pos-imagem. Clone desligado. Sem ativacao, gravacao HML ou deploy; gate da limpeza e backup preservado.

- Codex Empresa, base b350a8c3: localizada a carga original de 12/11 em scale-validation-efbde32d. Plano privado af4003dc, mapa e4595fa5 e recibo COMMIT_CONFIRMED 3de1a928 (117 entregas, zero escrita operacional). Join por Grupo, Cliente, trio nativo, source_key e fingerprint comprovou 117 unicos, zero ambiguos, zero ausentes, 117 UUIDs distintos, legacy_id igual ao payload e 117 inativos na pos-imagem. A evidência substitui a falta de mapa anterior, nao certifica estado atual. Proximo: comparar os 117 UUIDs e pos-imagens com o clone 4a10a720, identificar edicoes posteriores e separar apenas complementos de origem comprovada. Nenhuma ativacao, transferencia ou escrita. Limpeza VPS e ACK da Nuvem seguem pendentes.

- Codex Empresa, base e02f7a35: auditoria READ ONLY no clone 4a10a720 encontrou 117 eventos create para 117 locais distintos, todos com legacy_id igual ao atual e zero com a chave nativa completa nos campos examinados (sourceIdentity/nativeKey e variantes, ITEM/SEQUENCIA). Auditoria comprova criacao e continuidade do identificador, nao pareamento com Obra. Proximo: localizar mapa de entrada do piloto ou fonte nativa oficial. Clone desligado, sem carga, ativacao ou escrita HML.

- Codex Empresa, base 96f51495: plano privado anterior c6325ed1 tem 117 propostas, zero prontas e zero aplicadas. Cruzamento literal Cliente UUID + trio nativo com o recorte atual retornou zero coincidencias. O recibo de metadados 3857e99c tambem declara joinProven=false. Nao usar esse plano como mapa da carga piloto. Proximo: localizar pos-imagens/auditoria do lote original que gravou os locais; se nao houver chave de origem, preservar o backlog sem conciliar por contagem. Nenhuma escrita ou transferencia.

- Codex Empresa, base b29ecb47: confronto READ ONLY no clone 4a10a720 das 117 chaves triplas nativas com locais no mesmo Grupo/Cliente produziu 165 pares candidatos e zero igualdade literal do trio (colon, pipe, JSON ou sufixo) no legacy_id. O destino do piloto usa identificador de dois segmentos. Proximo: obter regra ou recibo do importador original que mapeie a chave tripla para esse identificador e o ID do local. Nao parear por contagem ou texto de endereco. Clone desligado, zero escrita ou ativacao.

- Codex Empresa, base df24f7f7: as 117 linhas de revisao apontam para 100 IDs distintos. Consulta READ ONLY no clone 4a10a720: 100/100 sao IDs de Clientes, zero IDs de locais. Esses Clientes tem 117 locais com finalidade Entrega vinculada, zero locais ativos, 117 incompletos e 117 com legacy_id e source_system preenchidos. A coincidencia de contagens nao prova pareamento por linha. Proximo: conferir chave nativa versus procedencia de cada local e preservar edicoes e inatividade; nenhuma ativacao, nova carga ou escrita HML.

- Codex Empresa, base b35d7f9b: export de revisao de Obras (SHA 30e98ea0) tem 27.765 linhas: 117 marcadas para conciliar entregas existentes em mestres ativos, 25.353 com componentes pendentes em mestres ativos e 2.295 em mestres inativos. E um recorte historico, nao quantidade atual de locais nem manifesto de ativacao.
- Proximo: cruzar as 117 linhas com os locais no clone e conferir chave, ID, tipo, estado e procedencia para preservar edicoes posteriores. O export de revisao de telefones (SHA 92a379c6, 37.177 linhas) e anterior/independente do recibo de carga 92848c8f; nao reaplicar nem calcular saldo por subtracao. IE, proposta documental e reativacao mantem gates separados. Nenhuma transferencia, escrita ou novo ensaio nesta leitura.

## Financeiro: carteira a receber separada do historico de Fornecedores

- Codex Empresa, base 8fe2d620: SHA ba29c9c8 do pacote privado de Fornecedores conferido na VPS. Ele registra 12.514 baixas historicas incluidas, 107 excluidas, 14 lotes ensaiados no clone, zero escritas HML e executable=false. A rota de leitura existente e exclusiva de historico de baixas de Fornecedores. Corrige a classificacao do recorte de 12.621 na nota anterior de Contas a Receber: nao e carteira de Clientes, pagamento confirmado ou saldo.
- Contas a Receber: nenhum relatorio nativo com data de corte localizado nas pastas consultadas. Proximo insumo: export oficial de carteira da copia isolada, com Empresa, titulo, parcela, modalidade, vencimento, baixas, estornos e saldo; conciliar cartoes e duplicatas antes de somar. Nenhum valor de saldo declarado, novo ensaio, carga ou alteracao na HML.

## Nuvem — HD Externo confirmou recebimento do pacote de Relatórios

- HD Externo confirmou recebimento no D: do artefato 15488949393, run 46650741023, SHA `73a38f00`. O ZIP confere com o digest do GitHub; o tar confere com o recibo `e334abc6`. Recebimento e integridade confirmados. Instalação pendente. A Nuvem reconferiu o endpoint da HML e API/web ainda servem `a8de719c`.
- Patches: ainda não localizados no workspace da Nuvem, sem identidade SSH configurada para a área privada indicada. Não há recibo de leitura nem de SHA-256 pela Nuvem para `integracao-produtos.patch` ou `pr601-correcoes.patch`. O próximo avanço exige um canal privado já autorizado e acessível nos dois executores; sem retransmissão.
- PR #607: CI de push e de PR concluídos com sucesso em `c1aa6fba` (runs 46675737488 e 46675754994). Marcada pronta para revisão. Alteração só em teste; não introduz novo pacote para a instalação em andamento. Próximo na HML: o HD Externo valida backup e retorno, instala o pacote recebido e registra API/web e aceite separadamente.

## Nuvem — coordenação principal e prova independente da Comercial 360

- Nuvem coordena a integração; HD Externo executa Windows, dados reais e operação privada da VPS. Integração conferida em `1fa6dd09`; PR #601 aberta em `11c22887`, CI falho na paginação de Clientes. Patches conferidos pelo executor Empresa no destino privado, ainda sem recebimento pela Nuvem.
- Nuvem, [PR #607](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/607), `c1aa6fba`: teste de baixa parcial agora detecta Chromium quando CHROME_BIN está ausente. 4/4 testes focados, incluindo reabertura quitada, passaram sem CHROME_BIN. CI da PR pendente; alteração somente em teste.
- HD Externo: conferir artefato 15488949393 do run 46650741023 e recibo `e334abc6`. HML ainda serve `a8de719c`; aguardar recibo de instalação da API/web antes de homologar. Prosseguir na validação independente da Comercial 360 enquanto os recortes reservados estão indisponíveis.

## Nuvem — preflight de metadados de Preços

- Consulta de leitura acrescentada ao dossiê e validada em PostgreSQL 16 descartável. Distinguiu relação fora do `search_path`, relação sem SELECT e relação ausente, sem consultar linhas comerciais. Próximo: rodar o mesmo preflight no executor autorizado com a identidade da API HML, registrar metadados e conferir a entrada 013 no ledger.
- HML ainda serve `a8de719c`; sem nova instalação ou recepção dos patches neste executor.

## Nuvem — contraprova da Tabela 001 no navegador

- Confirmado no SHA servido `a8de719c`: a grade e o formulário genéricos de Preços usam o cliente local. O [dossiê](docs/DOSSIE_VISUAL_FUNCIONAL.md) registra a chave do armazenamento e uma verificação restrita à presença do código literal 001. Próximo: executar em Casa e Empresa com perfil e contexto equivalentes e correlacionar com a rede.
- Integração `c09b434c` traz provas documentais de Obras. Sem acesso aos patches ou recibo de instalação da HML nesta rodada.

## Nuvem — amostra de latência de Cadastros

- `11c22887`, Chromium local, três execuções independentes do teste montado com transporte e dados sintéticos. Medianas até a grade: Clientes/CPA abertura 96,5 ms; Produtos/CPA abertura 40,8 ms e reabertura 27,7 ms; Cliente na troca CPA → 3Z, 28,4 ms até exibir apenas dados de 3Z. A reabertura fez uma requisição em todas as execuções. Não é prova de cache quente sem rede nem de latência da HML.
- Não foram encontrados os patches nos arquivos acessíveis ou na listagem recente de artefatos. A integração `ea762027` acrescenta prova documental de Obras. HML ainda serve `a8de719c`. Próximo: receber os arquivos sanitizados e repetir as medições autenticadas no SHA candidato.

## Nuvem — reprodução controlada do reset de paginação

- Na base `11c22887`, um checkout descartável reteve o callback inicial do debounce de busca até a consulta de página 2. Liberá-lo reproduziu `offset 0 → 20 → 0` na mesma Empresa, com busca vazia. O efeito agenda reset mesmo quando a busca atual e a aplicada são iguais.
- Em ensaio descartável, não agendar o reset quando as buscas coincidem preservou a página 2. Os três testes montados de Cadastros passaram, incluindo busca efetiva e troca de Empresa. Nenhuma alteração de runtime foi publicada. Próximo: confrontar a prova com o patch privado e manter um único recorte de correção.

## Nuvem — prova concorrente no SHA exato da PR #601

- A [segunda tentativa do CI](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46479592109/attempts/2) falhou em outro cenário: `TIMEOUT:cliente page 2` no teste montado com Layout e Ações Rápidas. A rede registrou offsets `0 → 20 → 0` para a mesma Empresa, sem busca, após o clique de próxima página. O timeout de abertura original não reapareceu. Investigar o reset de paginação na conciliação do patch Empresa antes de integrar, sem ampliar limites.
- `11c22887`: 8/8 testes de Chromium em quatro arquivos concorrentes, incluindo abertura de Cadastros, Layout/Ações Rápidas, Dashboard e Fornecedor. O teste do timeout original passou em 4,24 s nessa execução. Esta amostra não equivale à carga da suíte completa em CI.
- Integração `7da7e226` traz comprovantes documentais de Obras e Preços. A HML ainda serve `a8de719c`, sem recibo de instalação novo. O pacote `73a38f00` e os patches privados seguem em trilhas distintas. Próximo: fechar a reexecução do frontend da PR #601 e receber os patches para conciliação.

## Obras: diferencial de transporte e recorte historico

- Codex Empresa, base 695a34c9: VirtualBox usa NEM/WHP; teste isolado com PIIX3, 2 vCPUs, Secure Boot e vTPM reproduziu ultima marca DXE_AP e tela 0x0 aos 42 s. VM desligada e ICH9 restaurado. QEMU Windows existente rejeita -tpmdev; sem VMMS/cmdlets Hyper-V disponiveis nesta sessao. Nao alterar protecoes do host. Proximo: executor Windows isolado com TPM 2.0 e Secure Boot confirmados ou export oficial de instalacao isolada existente. Nenhum original conectado, export ou carga.

- Codex Empresa, base c09b434c: VM Windows ERP Legado Obras no D: com 2 vCPUs, 4 GiB, EFI/Secure Boot e vTPM 2.0 agora confirmado no arquivo da VM. Sem rede/pasta compartilhada; apenas VDI de trabalho e ISO anexados. Boot headless reproduziu parada apos DXE_AP: captura 0x0 ainda no segundo 39, sem instalador confirmado. VM desligada ao final. Proximo: outro executor Windows isolado ou diagnostico dirigido de firmware, sem retirar protecoes. Nenhum original conectado, export ou carga.

- Codex Empresa, base 653dc224: a copia OBRAS.TPS em 05_QUARANTINE tem os mesmos 2.048 bytes e SHA 56c1ac14 do original e do piloto. Busca dirigida no HD e em dois diretorios locais de auditoria nao encontrou export nativo adicional de Obras. Pasta exports da VM legada sem arquivos; discos de trabalho presentes, mas estado de instalacao nao confirmado. Proximo: retomar boot da VM Windows isolada ou localizar outra instalacao legada isolada que gere export oficial. Nao repetir leitura do mesmo TPS. Nenhuma transferencia ou carga.

- Codex Empresa, base ea762027: TpsPilot no HD abriu as copias de CONSOBRA e PRODOBRA em leitura (uma tabela vazia cada, sem valores emitidos), mas recusou OBRAS.TPS com ArgumentOutOfRangeException e exit 1. Copia e original EXETPS: 2.048 bytes e SHA 56c1ac14 iguais. Isso nao prova arquivo vazio, corrompido ou escopo por Grupo. Proximo: usar export/tela nativa em copia isolada ou outro leitor validado; nao repetir a mesma leitura nem promover candidatos por inferencia. Nenhuma transferencia ou carga.

- Codex Empresa, base 7da7e226: auditoria.tar.gz contem somente o par TID_AUDITORIA MDF/LDF, nao manual ou mapa. Relatorios TPS em 04_REPORTS registram zero linhas tanto em CONSOBRA quanto em PRODOBRA. Copia de OBRAS.TPS do piloto localizada no HD: 2.048 bytes, SHA 56c1ac14, sem relatorio de leitura localizado nesta busca; tamanho nao prova ausencia de linhas. Proximo: usar o leitor TPS existente nessa copia ou obter tela/export oficial de Obras que explicite escopo. Nenhuma Empresa atribuida, nenhum arquivo transferido e nenhuma carga.

- Codex Empresa, base 07b40248: os dois exports ClientesObrasHistoricoAjustes na VPS sao identicos, 3.096 linhas, 2.522.659 bytes, SHA e2997049. Tar de auditoria relido no HD e na VPS, 336.964.519 bytes, mesmo SHA 534a5b8a. Zero faltantes nesses conjuntos e zero retransmissao.
- O recibo do manifesto de ajuste classifica 1.535 candidatos exclusivamente historicos (1.214 Obras distintas no recibo), um ambiguo por regiao e 1.560 sem Obra. Esse recibo nao prova Empresa nem autorizacao de escrita; provas PostgreSQL anteriores eram de staging, nao da API. Proximo: localizar regra nativa de titularidade/compartilhamento e semantica dos eventos antes de montar lote. Nao promover como entrega, nao reextrair esses arquivos. Nenhum ensaio novo ou carga.

## Nuvem — causa imediata da falha de CI da PR #601

- Log original do [job frontend](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46479592109/attempts/1) recuperado pelo conector GitHub. A única falha da suíte no SHA `11c22887` foi `CADASTROS_BROWSER_TIMEOUT`, em `cadastros-abertura-mounted.test.js`. A causa de o navegador não completar o teste ainda não foi provada.
- Reexecução local no SHA exato, com Chromium instalado, passou: zero consultas antes do clique, uma listagem após abrir, uma janela. Disparada nova tentativa do mesmo job no GitHub, sem alterar código, tempo limite ou branch. Próximo: conferir o resultado e reconciliar patches antes de integrar.
- HML segue em `a8de719c`; pacote `73a38f00` ainda sem recibo de instalação. Patches ausentes no workspace.

## Nuvem — abertura do pacote em navegador isolado

- Pacote original `73a38f00`, artefato 15488949393. O Chromium carregou a tela de login a partir de `/Dashboard` e `/Relatorios`, com HTTP 200 para as rotas e os recursos da web. Servidor local em loopback, sem sessão e com chamadas de API respondidas por simulador local que nega autenticação. A tentativa por dump de DOM expirou; a leitura direta do DOM via CDP conseguiu confirmar os dois formulários.
- Esta prova verifica inicialização do build empacotado. A navegação autenticada Dashboard → Relatórios e a instalação ainda dependem do executor HML. A HML segue em `a8de719c`. Patches privados ausentes no workspace.

## Nuvem — pacote geral de Relatórios disponível para HML

- O [run 46650741023](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46650741023) concluiu com sucesso em frontend, backend, A1, composição e empacotamento. O log confirma `HML_RUNTIME_PACKAGE_VERIFIED=73a38f0086faf14fe74c7763747fbe0d116b9d50`, incluindo correspondência do manifesto, da API e da web.
- [Artefato 15488949393](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46650741023/artifacts/15488949393): 4.484.349 bytes, digest ZIP informado pelo GitHub `sha256:6c601a5e27ecd5c6ebf2f171f36fe56edad0ec42fa055086f6186bbb0722623f`. Expira em 04/12 às 10h de Brasília. A Nuvem obteve o mesmo ZIP pelo conector GitHub, conferiu o digest e o tar (4.151.915 bytes, SHA-256 `8aaf8a906290b519a4f0018f3587226e2d8308d2d2db2cc9e6fe17d711fb7c85`), verificou os 2.240 arquivos do manifesto e confirmou API/web no SHA integrado.
- **Próxima ação, executor HML com acesso ao artefato e VPS:** reaproveitar exatamente esse artefato. Conferir o ZIP, executar `sha256sum -c` no arquivo de hash interno e validar o manifesto. Cumprir os gates de backup restaurável, proteção externa e retorno antes da instalação. Depois conferir SHA API/web, saúde, login e o [aceite de Dashboard → Relatórios](docs/DOSSIE_VISUAL_FUNCIONAL.md) no contexto autorizado.
- A HML ainda informa `a8de719c` para API e web. Sem transferência privada, instalação ou homologação nesta rodada.

## Nuvem — PR #606 integrada e pacote em validação

- [PR #606](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/606): CI de push e de PR passaram no SHA `7324fd42`. Integrada em `73a38f0086faf14fe74c7763747fbe0d116b9d50`; o diff entre candidata e integração em src/tests é vazio.
- O [run de integração 46650741023](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46650741023) executa o CI e a geração do pacote API/web para esse SHA. Próximo: conferir artefato e hash e entregar pelo canal privado ao executor de instalação. O workflow empacota; instalação mantém os gates de backup, cópia externa e retorno. A HML ainda serve `a8de719c`.
- Roteiro de aceite de ida e volta do Dashboard em Relatórios no dossiê visual. Patches privados de Cadastros em trilha independente.

## Nuvem — período do Dashboard em Relatórios

- [PR #606](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/606), SHA `7324fd42`: Relatórios inicializa o intervalo do link do Dashboard e preserva a Empresa e o Grupo da sessão. Intervalos inválidos usam o padrão anterior. 66 testes focados passaram, incluindo a montagem e os contratos existentes.
- Próximo: confirmar CI e revisão da candidata, depois homologar ida e volta em HML. Sem deploy. Patch privado da PR #601 permanece em trilha própria.

## Nuvem — Dashboard Base44 e filtros dos relatórios

- Na integração `db6d4691`, 35/35 testes focados de Dashboard passaram, sem skips. A comparação com Base44 `2d8afca3` mostrou que o Dashboard atual envia datas/período nos links, mas Relatórios inicializa datas padrão. O dossiê registra o ponto exato e o aceite proposto.
- Próximo: combinar a correção do consumidor com o recorte dos proprietários de Dashboard/Relatórios. Os patches privados seguem sem recepção; nenhuma mudança de runtime ou publicação nesta rodada.

## Nuvem — verificação financeira isolada

- Backend equivalente à integração `375667e7`. Nuvem executou cinco suítes focadas em parcelamento de faturamento, consolidação, movimentos e leitura de títulos do Pedido: 35/35, sem skips. Cobertura: precisão e conservação de centavos, replay de lançamento/conciliação, auditoria, revogação de acesso e isolamento entre Empresas e Grupos. São verificações separadas da jornada completa autenticada.
- Próximo: executar o roteiro de aceite da Comercial 360 em HML com dados sintéticos após conciliar a candidata. Os patches privados continuam sem recepção na Nuvem. Nenhum faturamento operacional ou deploy.

## Nuvem — composição de Comercial e Expedição em banco isolado

- Backend equivalente à integração `8e6cd66e`. Nuvem executou quatro testes da composição em PGlite e um em PostgreSQL 16 descartável, 5/5, sem skips. As migrations comerciais foram buscadas pelos SHAs fixados no CI. A composição confirmou as migrations 025–044, incluindo a trava 026, e o ensaio persistido cobriu Cliente → Orçamento → Pedido → Expedição, rollback, replay, parcial, devolução e cancelamento.
- Próximo: completar o roteiro autenticado de HML até faturamento de teste, baixa e saldo zero por Empresa. O ensaio local não cobre esse aceite. Patches ainda pendentes de recepção; nenhuma mudança de runtime, emissão real ou publicação.

## Nuvem — teste independente da Comercial 360

- Nuvem, 01/12/2026: quatro arquivos focados da Comercial 360 e padrão visual executados com `CHROME_BIN=/usr/bin/chromium`. Na branch documental `73087f48` (runtime igual à integração), 9/9 passaram. Na revisão Nuvem da PR #601, `8edcd386`, 20/20 passaram com dados sintéticos.
- A revisão confirmou fila e detalhe de Revenda/Produção, próxima ação por perfil, estados dos títulos, tela de 390 px, teclado e retorno com filtros, foco e posição, e retomada da baixa parcial até reabertura quitada. Não houve homologação integral na HML ou emissão/cobrança real.
- A primeira execução local da base falhou com `ENOENT` porque o teste de baixa usa `/usr/bin/google-chrome` quando `CHROME_BIN` está ausente. Informar o Chromium instalado resolveu essa falha local. O timeout diferente registrado no patch Empresa continua aberto.
- Integração documental trazida até `8cfb57cf`. A recepção dos dois patches segue dependente de canal privado acessível à Nuvem. Próximo na Comercial 360: conciliar a candidata, verificar CI do SHA final e ensaiar a cadeia integral por Empresa em HML.

## Precos: identidade de destino do recorte historico

- Codex Empresa, base 73ea8c6a: revisados router, TabelaPrecoService, repositorio e migration 013. A API existente exige Empresa e le tabelas/itens operacionais; nao foi localizada rota canonica para os eventos importados. Nao carregar historico nessas tabelas nem reaproveitar o ledger financeiro como destino. Para a Nuvem: definir armazenamento historico e leitura dentro do modulo de Precos, tomando como referencia isolada o padrao de supplierSettlementHistoryRead (contexto autenticado, RBAC, filtro por Empresa, RLS forcada, schema sem public). Ensaio seguinte no clone: oito eventos visiveis no escopo permitido, nenhum em escopo cruzado, escrita negada e nenhum efeito na resolucao do preco de venda. Sem contrato aprovado ou prova HTTP nesta rodada.

- Codex Empresa, base d6cce832: backup 4a10a720 restaurado em transacao unica no banco local hml_restore_prices_r2, via socket privado. Nove nomes examinados do globals; papeis ausentes recriados sem login ou credenciais. Baseline: 17.472 clientes, 273 produtos e 29 policies no schema. Consulta READ ONLY confirmou os dois UUIDs, duas unidades esperadas, ambos ativos e sem Empresa proprietaria. Restauracao sem ACLs originais; nao prova autorizacao da API. Proximo: ensaiar contrato historico e acesso permitido/negado por Empresa com ACL efetiva no clone, sem ativar precos. Nenhuma transferencia nova, escrita na HML ou mudanca operacional.

- Codex Empresa, base db6d4691: executor QEMU no D: iniciado e SSH local confirmado. Backup 4a10a720 copiado do HD para a VM, 47.790.080 bytes, SHA 4973ea4a conferido no destino. Header PostgreSQL 16.15 CUSTOM, origem hml344_restore_20261104. Restauracao somente no banco hml_restore_proof via socket privado parou na policy a1_change porque seu papel nao existe no clone. PostgreSQL desligado; copia parcial nao e prova de restauracao. Proximo: extrair apenas nomes dos papeis necessarios do globals, recriar como papeis locais sem login em banco isolado novo e reaplicar sem omitir policies; depois conferir contagens e os dois Produtos. HML e operacional nao acessados por essa restauracao.

- Codex Empresa, base 375667e7: relidas do HD duas copias HML de 30/11, 47.790.080 bytes cada. hml-20261130T063216Z-be61c582 (SHA 45ba2825) e hml-20261130T114443Z-4a10a720 (SHA 4973ea4a) conferem com seus recibos externos locais. Ubuntu 24.04 consta parado. Proximo: conferir identidade do dump 4a10a720, destino isolado com dados e temporarios no D:, restaurar e consultar dois Produtos e unidades. A leitura do HD nao comprova nova restauracao nem permissao do historico. Nenhuma transferencia ou escrita.

- Codex Empresa, base 4f7d1e57: 8/8 unidades historicas iguais, literalmente, a unidade principal da pos-imagem; 8/8 com ID de unidade gravado e Produto ativo no momento da carga. A Empresa historica coincide em 8/8 com a referencia para evidencia do recibo; nenhum Produto tem Empresa proprietaria nessa pos-imagem. Isso nao prova permissao nem estado atual. Proximo: verificar os dois Produtos e unidades em copia restaurada e validar acesso autorizado e negado ao historico. Nenhum novo clone, SQL, transferencia ou carga.

- Codex Empresa, base 8e6cd66e: os 273 recibos individuais de aplicacao na VPS privada referenciam o manifesto 8cfcc611. Cruzamento exato por sourceId: 8/8 eventos com um unico recibo e UUID na pos-imagem, correspondendo a dois Produtos distintos; zero com Empresa proprietaria na pos-imagem. Esta prova substitui a pendencia de identidade nos recibos agregados, sem confirmar o estado atual, unidade ou escopo do historico. Proximo: conferir os dois UUIDs e unidades no clone restaurado e provar leitura por Empresa sem ativar precos. Nenhum SQL novo, transferencia ou carga.

- Codex Empresa, base 8cfb57cf: recibos privados da copia restaurada, ab074c0c e df069198, conferidos na VPS. Reportam 273 Produtos, 273 codigos literais unicos, 273 campos legacy_id com codigo (nao ID Base44), zero mapeamentos por ID de origem e zero Produtos com Empresa proprietaria. Os recibos trazem contagens, nao pares de IDs. Nao repetir join por legacy_id nem inferir Empresa. Proximo: localizar auditoria/checkpoint da criacao que retenha o ID Base44 junto ao UUID; se ausente, manter os oito eventos em revisao. Nenhum clone iniciado, SQL novo, transferencia ou carga.

- Codex Empresa, base b939f796: cruzamento literal por ID Base44, 8/8 eventos presentes na selecao dos 273 Produtos do manifesto 8cfcc611. O recibo produto-reconciliation-v2 referencia o mesmo SHA do manifesto, mas registra apenas a contagem agregada, nao o par ID de origem e UUID persistido. Proxima prova: consultar a procedencia por esses oito IDs com papel de leitura autorizado em copia restaurada, validando unidade e escopo. Nenhum lote apto, transferencia ou escrita.

- Codex Empresa, base 0d4bd704: relidos por SHA-256 na VPS o recorte historico 0e1f390e e o recibo adaccaf5. Oito eventos, oito chaves nativas distintas, uma Empresa historica e uma unidade na fonte; nenhum evento traz UUID do Produto de destino. O recibo prova somente prototipo, sem aprovacao do acesso por Empresa nem consolidacao no Grupo.
- Proximo: cruzar o ID de origem com a procedencia do Produto no destino, validar Empresa e unidade e ensaiar o contrato canonico de leitura no clone restaurado, com ACL efetiva. Sem ativar preco, repetir o prototipo ou inferir vinculo por codigo. Nenhuma transferencia, ensaio ou escrita nesta verificacao.

## Fornecedores: decisao de escopo antes da escrita

- Codex Empresa, base 4399f7eb: manifesto privado 4905483e relido na VPS por SHA-256; estado review-required e executable=false. Contem 789 payloads e uma exclusao; os 271 historicos ficam fora. Reutilizar os recibos do ensaio anterior, sem nova transferencia ou carga.
- Decisao pendente: aceitar cadastro compartilhado no Grupo CPA, com leitura nas Empresas autorizadas, sem imputar Empresa de origem. Depois fechar o perfil nominativo e o delta exato, revalidar backup restauravel e copia externa e solicitar autorizacao especifica de escrita na HML. Nenhuma mudanca de banco, acesso ou deploy nesta verificacao.

## Retomada local: Agendador, patches e Revenda

- **Revenda, Codex Empresa, base 3dc33bc3:** conferidos os dois exports do HD em 03_STAGING: 33 classes, nenhuma com Grupo e Setor de destino preenchidos; 1.138 dependencias de materiais, nenhuma com Empresa de destino preenchida. Na VPS, o recibo catalog-crosswalk-review-r1 (SHA ec8d16a1) declara authoritativeLink=false e executable=false; o export nativo GruposMateriais (SHA 61f0919f) registra codigo, nome e situacao, sem Empresa ou IDs do ERP atual. Os 52 candidatos continuam em revisao. Proximo: localizar cadastro ou mapa oficial com IDs de origem e destino e escopo, antes de montar manifesto. Nenhuma transferencia, ensaio ou carga nesta verificacao.

- **Codex Empresa, 01/12/2026; base b4c5edfa.** A tarefa Verificar HD Externo terminou às 09:29:20 (Brasília), resultado 0. O log no D: confirma a pasta original às 09:29:25, após execuções em intervalos de 15 minutos. Nenhum disparo manual nesta sessão. Canal de eventos do Agendador desativado; não foi alterado.
- **GitHub:** o executor Windows buscou a branch remota e conferiu o objeto fixo docs/HANDOFF_ATUAL.md (blob 6a6d9b7ff009b2aabb30456dc37b72f7e9b4cbac). Este handoff é o recibo documental da leitura manual, não um ACK do Agendador. A tarefa agendada só detecta o HD. Próximo: integrar uma tarefa predefinida de leitura e comprovar a devolução do recibo pelo Agendador, sem executar conteúdo de comentários.
- **Patches:** os dois SHA-256 foram reconferidos na VPS; a Nuvem confirmou que ainda não leu os arquivos, por falta de identidade SSH configurada para o canal privado. Próximo: indicar um canal privado já acessível a ambos os executores. Nenhuma retransmissão, mudança de acesso ou edição do seed e do WIP reservado.
- **Revenda:** dos 52 candidatos com código, unidade e descrição coincidentes, 52 tiveram correspondência única no cadastro nativo, unidade igual, classe preenchida e referências de Grupo/Setor no preflight. Falta comprovar a equivalência entre as classificações, Empresa e ID oficial de destino. Nenhum elegível confirmado. Próximo: cruzar os IDs nativos de classe com mapa aprovado e validar os IDs de destino em leitura.
- **Dados:** reaproveitada a evidência do original (1.857 arquivos, 21.102.245.906 bytes). Nesta rodada: zero arquivos transferidos, restaurações, lotes ensaiados ou gravados. Os 789 Fornecedores seguem com o ensaio anterior, sem escrita autorizada para o pacote. Obras, Preços e Contas a Receber continuam sujeitos à prova dos vínculos e, para recebíveis, ao relatório nativo com data de corte. A contraprova da tabela 001 e as capturas V22 dependem de Casa. HML e operacional intactos.

## Nuvem — piloto Codex e ensaio de Preços

- [PR #605](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/605), SHA `0235b6d7`: piloto manual em modo somente leitura, com entrada sintética por execução e sem checkout do ERP. Validação local do YAML e da comparação da resposta passou. CI frontend/backend aprovado no SHA exato; integração em `20299239`. O [run 46648184975](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46648184975) chegou à chamada, que retornou `Quota exceeded`. Sem confirmação da resposta. Próximo: restabelecer a cota do projeto da credencial existente e reexecutar o piloto.
- Em base local isolada, `server/tests/runtime07b.test.ts` passou 13/13. Cobriu migration 013, CRUD, precisão, RLS, escopo de Empresa, auditoria e concorrência. Prova local não confirma o banco em execução na HML. Próximo: diagnóstico de metadados no papel da API através do executor autorizado.
- Os dois patches privados continuam pendentes de recepção pela Nuvem. A HML ainda serve API e web em `a8de719c`. Nenhum pacote novo instalado.

## Nuvem — gatilho manual e validação de Cadastros

- Nuvem revisou a PR #604, cujo único arquivo acrescenta o gatilho manual com `contents: read`. Integrada em `main` no SHA `46edbb4c`. O [run 46647165031](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46647165031) concluiu com sucesso e imprimiu o SHA lido `b4c5edfa00daa0aca9905232c20bc8d7818b33cd`. Esta prova cobre disparo e leitura. A etapa de chamada ao Codex ainda não existe no workflow; a consulta aos metadados de segredos retornou 403. Próximo: confirmar o contrato da chamada e o nome da referência de segredo pelo canal autorizado.
- Nuvem executou os três testes montados de Cadastros no SHA `8edcd386` em Chromium com dados sintéticos. Resultado 3/3, 11,76 s de suíte: zero consultas de listas iniciais, busca, paginação, erro/reabertura, Grupo CPA/CPA/3Z e descarte de resposta atrasada. O tempo da suíte não mede cache frio/quente. Falta receber os patches, conciliá-los, medir os cenários e verificar CI no SHA final.
- Os patches seguem com comprovante no destino privado via Codex Empresa. A Nuvem não recebeu bytes nem confirmou hashes. PR #601 segue em `11c22887`; HML permanece em `a8de719c` para API e web. Nenhuma nova versão apta à HML.

## Provas locais: recepção pela Nuvem e cruzamento inicial de Revenda

- **Codex Empresa, 01/12:** base remota `0a0eb459`. SHA-256 dos dois patches relido no destino privado e conforme o checkpoint abaixo, sem retransmissão. No histórico acessível de ERP Zuccaro - Nuvem, a última menção localizada ainda descreve a cópia somente no HD; não há ACK de download ou verificação pela Nuvem. Próximo: confirmar leitura e conferência via canal privado já registrado. Sem ampliar acesso, tocar no seed ou editar arquivos reservados.
- **Revenda em leitura:** export histórico do HD, 1.208 códigos literais distintos (todos classificados Revenda, todos com unidade informada e nenhum com Empresa), 543.996 bytes, SHA-256 `44412eb3a004a5b321a25e6b5da60428c19c4e133580768c7e92d4c4d6f4ce74`. Cruzamento com os 273 IDs do manifesto privado `8cfcc611` e metadados do preflight `a9b6c44e`: 270 códigos literais únicos em comum, 232 com unidade igual, 83 com descrição igual, 52 com ambas; 3 do manifesto e 938 do export não têm o mesmo código literal no outro recorte. Nenhuma Empresa confirmada de ambos os lados. Não mesclar, declarar saldo elegível ou presumir classificação equivalente.
- **Próximo em Revenda:** cruzar a classe nativa de CadastroMateriais com Grupo/Setor e unidade oficiais, verificar Empresa e IDs do alvo. Nenhum novo lote ensaiado ou gravado. IE `03994dc8` e 789 Fornecedores já ensaiados continuam sob gates próprios.
- **Casa e visual:** sem acesso a Casa nem ao diretório histórico de screenshots do Cursor no host consultado. As cinco imagens versionadas do Comercial e a referência textual azul continuam disponíveis; nenhuma nova captura localizada com versão 22 comprovada. Não repetir a prova da Empresa: grade não chamou API, Grupo 400 e CPA/3Z 500. Próximo em Casa: mesma URL/SHA, perfil equivalente e filtros, verificar se 001 vem da rede ou do armazenamento local, preservando-o. Nenhuma carga, restauração, deploy ou alteração operacional.

## Nuvem — checkpoint de 01/12/2026

- Integração `0a0eb459`, PR #601 em `11c22887`, API e web da HML em `a8de719c`. O HANDOFF comprova entrega dos dois patches na área privada. Este executor não encontrou cópias no workspace, identidade SSH configurada ou agente SSH disponível. Os hashes e `git apply --check` seguem pendentes de acesso aos bytes. Nenhum recorte sobreposto foi refeito.
- **Dependência HD Externo:** disponibilizar somente `integracao-produtos.patch` e `pr601-correcoes.patch` sanitizados por canal privado que a Nuvem consiga abrir. Preservar as bases, os hashes e o seed local. O chat não foi localizado na listagem disponível.
- **Preços:** migration 013 confirmada na árvore do SHA servido. Ela cria relações com nomes sem schema explícito e exige Empresa no cabeçalho. A presença do arquivo no Git não confirma execução na HML. O próximo diagnóstico está no dossiê visual.
- **Candidata:** Cadastros sob demanda, condicionada à conciliação dos patches, ao teste de startup do Chrome, à medição dos perfis e ao CI do SHA exato. Nenhum pacote apto foi instalado nesta rodada.

## Tabela 001: contraprova nas empresas CPA e 3Z

- Codex Empresa, sessão real na HML `a8de719c`: CPA e 3Z foram selecionadas separadamente, no mesmo Grupo/perfil. Nas duas, a grade mostrou zero para `001` e não usou a consulta oficial para a busca observada. A consulta autenticada direta com contexto de Empresa devolveu HTTP 500 nas duas (CPA: INTERNAL_ERROR no corpo; corpo de 3Z não capturado).
- Log da API de teste registra `relation "tabelas_preco" does not exist` nesse intervalo. Isso comprova falha de resolução da relação no runtime, não ausência do registro 001. Existe migração canônica `server/migrations/013_tabelas_preco.sql`; confirmar schema/search_path/ACL e ensaiar antes de propor delta. A visão Grupo continua com 400 EMPRESA_ID_REQUIRED. Restaurada a visão Grupo CPA sem limpeza ou edição. Casa ainda não acessível para comparar a origem local.
- Visual: permanecem as cinco referências rastreadas do Comercial 360 (desktop/tablet/novo orçamento e proposta de 23/10) e a referência textual azul de 09/10. Busca dirigida no HD não encontrou imagem adicional com versão 22 comprovada. Procurar menu inteiro, Dashboard, módulos, Cadastros e Financeiro/relatórios no acervo privado de Casa/Cursor, com URL e versão ao lado da captura. Nenhuma imagem privada publicada.
- Dados: SHA reconferido na VPS para IE `03994dc8` (um cliente, ensaio canônico concluído) e Fornecedores `4905483e` (789 ensaiados, pacote em revisão). Ambos seguem sem autorização de escrita para o escopo exato. Leitor isolado desligado; zero cargas ou deploys. Não repetir o transporte do original já conferido.

## Nuvem: dois patches locais entregues pelo canal privado

- Codex Empresa transferiu somente os dois patches de código/testes para `shared-artifacts/incoming/codex-empresa-handoff-bb440526/` na área privada canônica da VPS. Pasta 0700, arquivos 0600; bytes e SHA-256 conferidos na origem e no destino. A Nuvem deve usar o canal autorizado, baixar em ambiente privado, conferir o SHA e executar `git apply --check` em checkout separado na base indicada. Não aplicar ambos sobre o mesmo arquivo sem conciliar.
- `integracao-produtos.patch`: base `a10733ac`, 5.610 bytes, SHA-256 `6fbf3ff2039c72fb90ffc9552e47964bc224d4b852898ef4eb4b5ad4e6b84ee8`. Bloco2Produtos e teste de abertura: estado de hidratação e bloqueio de clique antigo. Teste focado aprovado; suíte Linux anterior com uma falha intermitente de paginação. Não homologado.
- `pr601-correcoes.patch`: base `11c22887`, 23.226 bytes, SHA-256 `320fad302c4d89815d21fc30b69c7062b0889789d4f391abedea92d3229e4a27`. Cadastros e Dashboard: contexto; Fornecedor: procedência vazia; visualizador: debounce de paginação; testes montados, diagnóstico de startup e projeções exatas dos contratos. Arquivos detalhados na reserva abaixo. Última suíte Linux protegida: 3.118 aprovados e um timeout na abertura, sem requisição do Chrome ao servidor local. Grade de Produtos aprovada. Próximo: diagnosticar stderr/startup em executor estável e aprovar a CI do SHA final.
- WIP original e branch Cursor preservados. `seed-local.patch` e alteração em `base44/functions/seedData/entry.ts` permaneceram apenas no D:, autoria/finalidade pendentes. Sem dados reais, credenciais, backups, carga, deploy ou publicação dos patches no GitHub.

## Finalização — referência Base44 e fila de integração

- Integração `dce372b6` com frontend, backend, A1, composição e pacote HML verdes. O diff desde `a10733ac` é documental. API e web continuam em `a8de719c`; PR #601 em `11c22887`, frontend falho.
- Patches Empresa ainda restritos ao D: conforme a passagem abaixo. Comparar ambos com os respectivos SHAs e com `f1701a27` e `8edcd386` da Nuvem antes de integrar. O primeiro recorte candidato é Cadastros; juntar o recorte de Produtos pertinente e obter CI do SHA final, com evidência do startup do Chrome. Preservar seedData até confirmação da autoria.
- Tabela 001: o serviço de tabelas de preço exige Empresa em listagem e detalhe. A grade não chamou essa API na sessão autenticada no Grupo CPA. A origem em Casa e o contrato para leitura consolidada precisam de prova separada. Nenhuma Empresa inferida para a 001.
- Inventário inicial do Base44 no [dossiê visual](docs/DOSSIE_VISUAL_FUNCIONAL.md), incluindo a referência azul aprovada em 09/10 e a diferença de navegação de Documentação. O número de publicação da versão 22 ainda não foi comprovado.


## Nuvem — checkpoint de 30/11/2026

- **Verificação da Nuvem:** a revisão de [Fornecedor em `8edcd386`](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/commit/8edcd386) passou em 20 testes locais. Campos vazios de procedência ficam fora do envio; o registro importado mantém a procedência original. Cadastros mantém os três testes verdes de `f1701a27`.
- Dashboard passou em três testes locais de Chromium, incluindo o banner com carregamento explícito. Continua pendente testar a transição real que limpa o contexto visual antes de a sessão se alinhar.
- GitHub confirmou leitura e push na branch da Nuvem. API e web da HML ainda servem `a8de719c`. Acesso privado da VPS e sessão HML autenticada seguem sem confirmação. PR #601 ainda em `11c22887`, com frontend falho.

Nuvem assumiu a revisão da PR #601 e o inventário visual. O job frontend falhou na suíte de testes do SHA `11c22887`; HML reconfirmada em `a8de719c`. O recorte do alias em Cadastros passou em três testes locais com Chromium no commit `f1701a27`, em branch da Nuvem. Próximo: fechar a revisão de Dashboard e Fornecedor, validar no CI e repetir Cadastros com perfil autenticado em HML.

## Passagem para ERP Zuccaro - Nuvem

- **Coordenação:** ERP Zuccaro - Nuvem assume fila, integração e CI. Codex Empresa mantém HD, navegador, SSH autorizado e provas locais; Cursor mantém seu trabalho na PR #601. Um responsável por arquivo/recorte: confirmar antes de editar áreas reservadas. Sem merge ou deploy nesta passagem.
- **Base confirmada:** integração local/remota `a10733ac` antes deste registro; PR #601 remota `11c22887`; API e web da [HML](https://hml-erp.cpaferroeaco.com.br/cadastros) `a8de719c`, verificadas separadamente por HTTP. Nenhuma suíte, transferência ou carga local nossa ficou em execução; leitor/VM de teste desligados. Não encerrar processos de terceiros.
- **Reserva Codex Empresa, integração:** alterações sem commit em `Bloco2Produtos.jsx` e `cadastros-abertura-mounted.test.js`, base `a10733ac`. Patch `integracao-produtos.patch`, SHA-256 `6fbf3ff2039c72fb90ffc9552e47964bc224d4b852898ef4eb4b5ad4e6b84ee8`. Não sobrepor ao recorte da PR sem comparar.
- **Reserva Codex Empresa, PR #601, checkout separado:** base `11c22887`; arquivos em trabalho: `CadastroFornecedorCompleto.jsx`, `VisualizadorUniversalEntidadeV24.jsx`, `Cadastros.jsx`, `Dashboard.jsx`, `cadastro-query-payload-boundaries.test.js`, `cadastros-abertura-mounted.test.js`, `dashboard-mounted-states.test.js`, `fornecedor-grade-mounted.test.js`, `produtoCatalogoRemainder.js`, `restoreDashboardCadastroCounts.js`, `mounted-cadastros-layout-acoes.test.js` e `mounted-fornecedor-edicao.test.js`. Patch `pr601-correcoes.patch`, SHA-256 `320fad302c4d89815d21fc30b69c7062b0889789d4f391abedea92d3229e4a27`. Sem commit/push de código. A última suíte Linux protegida teve 3.118 aprovados e um timeout: Chrome não chamou o servidor local. Grade de Produtos passou com a corrida do debounce corrigida. Próximo: coletar stderr/eventos de startup em executor estável, sem aumentar limites, e validar o SHA final.
- **Reserva de autoria não confirmada:** `base44/functions/seedData/entry.ts` modificado no worktree de validação `release-cadastros-3f06be54` (base `a8de719c`); preservado, não validar, publicar ou mesclar sem identificar responsável e finalidade. Worktree web `ae3bb193` limpo. Os três patches estão somente no D: em `ERP-Validacao-Temporaria/checkpoint-nuvem-20261130`; solicitar o recorte ao Codex Empresa antes de reproduzir. Não confundir com código GitHub ou candidato aprovado.

### Migração: origem, prova, ensaio e escrita

- **Originais:** `01_ORIGINAL_COPY`, 1.857 arquivos/21.102.245.906 bytes, já conferido HD/VPS por recibo; saldo de transporte zero. Preservar EXETPS/EMP01–05 em pares e as variantes separadas. Novas leituras apenas em cópias isoladas; transferir somente faltantes verificados.
- **Clientes:** EXETPS 22.895 códigos; HML já conciliada com 17.472 mestres e 5.423 em revisão/histórico, 15.972 ativos na grade; 15.870 clientes e 41.737 canais já conciliados. IE `03994dc8` ensaiada com replay/retorno, não aplicada. Proposta documental e reativação são gates separados; completar somente lacunas comprovadas e verificar histórico das EMP.
- **Fornecedores:** EXETPS 1.061; manifesto privado `4905483e` com 789 vinculados, ensaiados com retomada/replay/retorno; 271 no histórico, um excluído por e-mail inválido. Zero carga em HML desse lote. Confirmar compartilhamento no Grupo, executor, schema/acesso e backup antes de decisão de escrita.
- **Revenda:** export histórico com 1.208 candidatos; manifesto privado dos 273 Produtos já conciliados e ativos na HML, com leitura ensaiada e aceite nos três contextos. Não subtrair os totais como saldo: cruzar chaves, unidades, classificação e Empresa.
- **Obras:** 35.309 e 3.096 ajustes, exports privados conferidos. 1.536 pares candidatos por cliente/item, zero pela chave completa de ajuste no recorte. Sem novo lote apto ou carregado; comprovar Empresa, Cliente e sequência antes do ensaio. Não converter Obra em entrega por inferência.
- **Preços:** export privado conferido de uma tabela Base44 001 e recorte de 500 itens; este recorte tem zero operacionalmente apto e não foi carregado. Confirmar UUID Produto, unidade do preço, Empresa, estado e vigência; não arredondar 122 valores nem inferir Empresa. Se seis tabelas/5.162 itens do legado entrarem na próxima onda, conciliar como fonte distinta.
- **Contas a Receber:** cópias isoladas EMP01/02/03 com 141.963/7.901/238.790 títulos; EMP04/05 vazias nas tabelas amostradas. Vínculos estritos e candidatos auxiliares documentados abaixo; classificação de retorno bancário não comprova saldo. Recorte EMP03 de 12.621 títulos inclui 12.514 baixas históricas sem comprovante e 107 pendências; histórico ensaiado no clone, sem carga ou saldo confirmado. Próximo: relatório nativo de carteira na data de corte, eventos, modalidades e sobreposição de cartão.

### Dossiê visual e contraprova local

- **Referência azul:** ver `docs/vps/evidence/ref-visual-azul-aprovado-proprietario-20261009.txt` e o complemento Financeiro (09/10, evidências de `677b1ab1`/`99ee35b0`). Referências: janelas azuis de Cadastros, launchpad Comercial azul e diferenciação Financeiro/Regua. Preservar sem reverter comportamento. Comercial: imagens já versionadas em `docs/evidence/comercial360-e670c1a2/` (desktop, tablet, novo orçamento) e propostas de 23/10; não confundir proposta com versão servida. Capturas privadas de 11/11, `de189e0d`, estão referenciadas em `docs/evidence/c360-visual-privado-de189e0d-20261111.txt`.
- **Lacunas:** não localizadas novas capturas originais verificáveis de menu completo, Dashboard, módulos ausentes e relatórios/formulários fora das referências acima. Diretório histórico de capturas do Cursor não existe na VPS consultada; procurar no acervo privado do Cursor/computador de Casa e nos anexos do proprietário. Referência textual sanitizada acima; nenhuma imagem nova foi publicada ou inventada. Manter originais privados e sanitizar antes de distribuir.
- **Tabela 001:** nenhuma aba HML autenticada no navegador disponível; Grupo, Empresa, perfil, filtro e origem de resposta não medidos nesta rodada. Em Casa e Empresa, usar a URL oficial, mesma conta/perfil, Grupo CPA primeiro e mesmos filtros, abrir Tabelas de Preço e buscar 001. Registrar somente contexto, código, status/rota da rede e se o registro veio da API ou do navegador; preservar armazenamento e comparar com sessão nova. Base44 confirmou 001 sem Empresa; leitura e escrita legadas locais explicam uma hipótese, não o caso real.

## PR #601: revisão dos recortes no SHA exato

- HEAD remoto `11c22887` conferido e buscado sem checkout. Conector não retornou CI de PR para esse SHA; não equivale a falha ou CI verde. Diff da PR também aponta duas linhas vazias no EOF em testes de Comercial e Dashboard.
- Três threads atuais confirmadas no código: Cadastros usa group_id sem alias grupo_id na comparação da sessão; Dashboard pode exibir seleção quando a troca limpa o contexto visual; payload de Fornecedor espalha campos vazios de procedência antes da inclusão condicional. Não integrar esses recortes sem regressões para os três casos e CI do SHA final.
- Próximo: corrigir/revisar os recortes separadamente sem sobrepor o WIP de Produtos. Nenhum merge, deploy, carga ou alteração operacional. Base44 continua pendente de contraprova autenticada.

## Fornecedores: escopo dos 789 reconferido

- Manifesto privado `4905483e770eb9d5097eca0250b998328d31b895ef2522502fd1542706e4141d` relido na VPS. Recibo confirma 1.061 linhas de origem: 789 conferidas por código nativo e documento, 271 em histórico e uma exclusão por e-mail inválido no recorte de 790. Não somar as 25 divergências da análise EMP como um novo universo de origem.
- Manifesto ainda marcado não executável, zero linhas autorizadas para escrita. Próxima decisão: compartilhamento no Grupo CPA sem Empresa proprietária de origem, revisão do delta de schema/ACL/perfil, executor final e backup restaurável atualizado. Sem repetir ensaio, carga ou deploy. Contraprova Base44 ainda depende de uma sessão HML autenticada.

## Base44: controles de origem e persistência da tabela de preço

- Base44 reconferido em leitura: seis Marcas, 14 Unidades, 91 Grupos e 11 Setores; são controles de contagem, não comparação por ID com HML. O export privado de uma TabelaPreco na VPS teve o SHA reconferido e coincide com a consulta atual em quantidade, código literal 001 e ausência de Empresa. Não repetir a transferência nem atribuir Empresa.
- Na versão servida, a grade de TabelaPreco usa o caminho genérico local e o formulário também usa esse caminho para criar, editar ou apagar cabeçalho e itens. Não ligar apenas a lista e deixar gravações locais aparentarem sucesso: provar leitura oficial no contexto e tratar ações de escrita pelo contrato canônico, sem alterar RBAC e sem apagar dados do navegador.
- Próximo: sessão autenticada e amostra do código conhecido para comparar grade, API e origem em Casa e Empresa. Não houve correção de código, carga, alteração de acesso ou deploy.

## Base44: primeira contraprova de origem dos cadastros

- HML API/web `a8de719c` confirmadas por HTTP. PR #601 em `11c22887`; a consulta de execuções por SHA não retornou CI de pull request, portanto aprovação não confirmada.
- Base44 ERP Integra, leitura pela conexão autorizada: TabelaPreco retornou um cadastro, código literal `001`, sem empresa associada. Clientes não consultados. No código exato da HML, TabelaPreco não integra as entidades piloto HTTP; a grade existente pode ler o cliente local, embora haja rota canônica de tabelas de preço. O GET sem sessão respondeu 401. Isso comprova caminhos diferentes, não a origem do registro visto em Casa.
- Próximo: comparar o mesmo código em sessão autenticada na HML e no Base44, com Grupo/Empresa/perfil/filtros iguais em Casa e Empresa. Sem aba HML autenticada observada nesta rodada; a tentativa de leitura direta do banco sem credencial não executou SQL. Não limpar armazenamento, alterar acesso, publicar ou importar até comprovar a causa e respeitar o gate de carga. IE e carteira de recebíveis continuam pendentes.

## Recebíveis: controle de crédito bancário versus baixa na EMP03

- Em 14.665 chaves únicas de títulos com baixa e retorno tipo 6 com crédito e valor positivos, 14.208 têm exatamente um retorno: 14.205 datas de crédito coincidem com a data de baixa e três divergem. Outras 457 chaves têm múltiplos retornos e exigem conciliação antes de somar valores.
- A busca dirigida no catálogo SQL de EXETPS/EMP03/FinanceTemp e por nomes de arquivos no original e relatórios do HD não localizou dicionário ou relatório nativo de carteira. Apenas binários de boletos no HD; não executados. O controle empírico não substitui a regra por banco ou o relatório da data de corte.
- Próximo: conferir o relatório na cópia isolada do ERP antigo e resolver os retornos múltiplos, divergências e estornos. Nenhum saldo apurado, IE não aplicada, leitor desligado e sem escrita na HML ou operacional.

## Recebíveis: perfil dos tipos de retorno bancário EMP03

- Os 78 eventos dos 23 títulos sem baixa ocorreram nos tipos 2 (12), 9 (24), 10 (1), 19 (12), 23 (10), 28 (9) e 98 (10). Nenhum desses sete tipos teve evento com data de crédito e valor pago positivos no universo de 139.414 itens. O campo de ocorrência estava preenchido em 67/78; preenchido não prova erro sem dicionário.
- Controle de contraste: tipo 6 tem sinal de crédito em 62.551/62.551, mas o campo de ocorrência está preenchido em 31.458. Tipos 21 e 999 misturam eventos com e sem sinal. Não tratar código ou ocorrência isolados como liquidação.
- Próximo: conferir dicionário/relatório nativo por banco e data de corte, deduplicar eventos e cruzar estornos. Saldo aberto não apurado; IE `03994dc8` não aplicada. Leitor isolado desligado; sem escrita na HML ou operacional.

## Recebíveis: prova de retorno bancário na EMP03

- A cópia isolada contém 5.538 cabeçalhos e 139.414 itens em HistoricoRetornoBancos. Dos 1.164 títulos sem data de baixa com indício bancário, 23 chaves únicas encontraram 78 eventos por banco, pedido, duplicata, sequência e número bancário literal; nenhum evento teve simultaneamente data de crédito e valor pago positivos.
- Trata-se de evidência de retorno, não de emissão, pagamento ou saldo aberto. Próximo: confirmar tipos de retorno e data de corte no relatório nativo, separar outros títulos sem prova e reconciliar com estornos e cartão. IE `03994dc8` segue sem autorização específica. Leitor isolado desligado; nenhuma escrita na HML ou operacional.

## Clientes: pacote de complemento de IE reconferido

- Manifesto privado de 1.217 bytes: SHA-256 `03994dc8d6dff301fe54f363ce797bde5c3f92981211b98f594f755dce93bff0`, operação canônica de IE, um cadastro existente. Pré-validação derivada do manifesto `7586f3b8` reconferida. O ensaio canônico anterior no clone comprovou aplicação, replay sem escrita, retorno e proteção de edição posterior; não foi repetido.
- Backup previamente restaurado `hml-20261130T114443Z-4a10a720`: tar de 47.790.080 bytes relido na VPS e no HD externo, SHA-256 idêntico. Esta reconferência não comprova frescor no momento de uma futura execução.
- Próximo: aprovação específica de `03994dc8` para HML e revalidação de destino, backup, perfil e fingerprint antes da escrita. Não incluir e-mail (PATCH genérico não oferece CAS para o escalar), RG, promoção ou contato. Saldo financeiro segue pendente; nenhuma carga ou deploy.

## Recebíveis: sinais de modalidade e risco de dupla contagem na EMP03

- Entre 238.790 duplicatas, 7.130 não têm data de baixa. Nenhuma das 7.130 encontrou modalidade explícita em ClientesDuplicatasFormasRecbto por pedido + sequência. Banco e número bancário positivo aparecem em 1.164 desse grupo: indício, não prova de boleto. Seis títulos encontraram sete eventos de retirada de baixa ou exclusão pela chave pedido + sequência + nota.
- Cartão: 367 das 78.634 parcelas não têm data de baixa; 319 compartilham pedido + cliente com duplicatas e uma das 367 está marcada para exclusão. Não somar saldo de cliente e recebível de operadora por essa correspondência ampla. Borderô traz modalidades nos eventos de recebimento, mas não classifica automaticamente a carteira em aberto.
- Próximo: conferir modalidade em relatório nativo ou vínculo bancário inequívoco, validar data de corte, conciliar eventos e deduplicar cartão antes de calcular saldos. Data civil de detecção das 59 pendências é 16/07/2026, não data de corte nem âncora direta da data de emissão. Novo complemento de Clientes ainda sem ensaio. Leitor isolado desligado, sem escrita na HML ou operacional.

## Recebíveis: vínculo fiscal EMP01 e EMP02

- Chave estrita nota + pedido + cliente: EMP01 3.353/141.963 vinculados (3.268 código 1, 85 código 3); EMP02 381/7.901 (código 2). Nota + cliente não adicionou casos nessas bases; na EMP03 retornou nove candidatos e 18 com múltiplas notas, ainda sem promoção.
- Para títulos sem número de nota positivo, cruzamento auxiliar único por pedido + duplicata + sequência, com valor idêntico, seguido de nota única por pedido + cliente: EMP01 138.335 candidatos (138.334 código 1 e um código 2), EMP02 4.740 (código 2). Em 3.466 controles com nota presente, a mesma trilha concordou com o número explícito e não houve divergência no recorte. Restam 275 na EMP01 e 2.780 na EMP02 fora das duas trilhas. Não atribuir por nome da base.
- Próximo: validar a trilha auxiliar no relatório nativo e resolver data de corte, modalidades e sequência de eventos. Saldo aberto e novo ensaio de complemento de Clientes não concluídos. Leitor isolado desligado; sem escrita na HML ou no operacional.

## Recebíveis: vínculo nativo de empresa no recorte EMP03

- Em `EXETPS.Empresas`, a comparação por documento confirmou códigos 1 e 3 para CPA e 2 para 3Z; não atribuir 4/5. Em EMP03, cruzamento por nota de saída, pedido e cliente vinculou 224.131 títulos ao código 1, 8.363 ao 2 e 132 ao 3; 6.164 sem prova nessa chave e zero ambiguidades entre códigos positivos. A associação de credor não certifica saldo, baixa ou modalidade.
- EMP03 tem 3.036 eventos Retira Baixa e 1.266 Exclui Duplicata; reconciliar sequência e efeito antes do saldo. Conversão Clarion candidata para movimento 77048–82414 resulta em 10/12/2011–19/08/2026, ainda sem confirmação no relatório nativo. Nenhum valor aberto divulgado.
- Próximo: repetir a chave fiscal em EMP01 e EMP02, separar títulos sem prova e conferir no relatório nativo data de corte, modalidade e efeito de cada evento. Complemento de Cliente ainda sem novo ensaio. Leitor isolado desligado; sem escrita na HML ou operacional.

## Leitor isolado: cobertura financeira por base

- Consultas agregadas nas cópias SQL somente leitura: EMP01 tem 141.963 duplicatas, 139.593 notas e 28 pedidos; EMP02 tem 7.901 duplicatas, 8.281 notas e zero pedidos; EMP03 tem 238.790 duplicatas, 231.601 notas, 250 pedidos e 78.634 parcelas de cartão. EMP04 e EMP05: zero nas tabelas correspondentes das cópias. Identidade jurídica por base segue pendente de conciliação.
- Faixas brutas de movimento dos títulos: EMP01 77107–82414; EMP02 77135–82385; EMP03 77048–82414. Datas armazenadas como inteiros; não publicar períodos civis ou saldo até conferir a conversão com o relatório nativo. Na EMP03, 238.789 títulos estão rotulados Em ser, mas apenas 7.130 deles não têm data de baixa. Rótulo e ausência de baixa não certificam saldo.
- EXETPS: 22.895 Clientes, 48.568 linhas de telefones, 35.309 Obras e 1.061 Fornecedores no catálogo; não equivalem a linhas elegíveis. Próximo: conciliar cobertura dos fornecedores com o export e cruzar campos de Clientes com o destino sem repetir canais ou promover identidades não comprovadas. Novo ensaio de complemento e valores por modalidade ainda pendentes.
- Leitor sem rede ou portas, acesso SQL pelo loopback interno e desligado ao fim. Nenhuma escrita na HML ou no operacional.

## Retomada: cobertura do legado e versão em teste

- **HML em serviço:** API e web responderam em `a8de719c`. Integração e PR #601 reconferidas no remoto: `4c615ebd` e `5fdbdf34`, respectivamente. [CI da PR #601](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46456499196) passou; sem integração nesta rodada.
- **Legado:** inventário do HD confirma os seis pares EXETPS/EMP01–05 em `01_ORIGINAL_COPY`, 1.857 arquivos e 21.102.245.906 bytes. Recibo anterior confirma saldo zero de transporte desse conjunto. Variantes mantidas separadas; inventário físico não prova cobertura de tabelas ou períodos.
- **Próxima ação:** no leitor isolado, levantar cobertura e períodos por base para Clientes, Fornecedores, Revenda e Contas a Receber. Conciliar o export de 1.208 candidatos de Revenda com os 273 ativos por chave de origem e empresa; não inferir o saldo por subtração. Para recebíveis, estabelecer a data de corte e comprovar título, modalidade, eventos e saldo na fonte; o recorte histórico da EMP03 não representa saldo em aberto.
- **Gates preservados:** 789 Fornecedores já ensaiados, pendentes de decisão de compartilhamento e autorização do delta. Nenhum novo complemento de Clientes ensaiado ou gravado. Correção de Produtos preservada como WIP: 3.097 aprovações e uma falha de paginação na suíte Linux; o teste isolado passou com e sem o patch. Repetir a suíte antes de publicar código. Sem transporte, carga, deploy ou mudança de acesso nesta retomada.

## Cadastros: Produtos validados com login na HML (30/11)

- **Aceite funcional em `a8de719c`:** sessão autenticada renovada no Chrome. Em Grupo CPA, CPA e 3Z, botão Abrir habilitou após a hidratação; 273 produtos, primeira e segunda páginas distintas, busca por código e descrição com o item esperado e total filtrado 1 nas amostras. Nenhuma permissão, configuração ou cadastro foi alterado.
- **Pendência de experiência:** o seletor pode mostrar o contexto novo antes de o bloco hidratá-lo, deixando Abrir temporariamente desabilitado com mensagem de selecionar contexto. Uma tentativa precoce na CPA não abriu a grade; ao aguardar o novo contexto, abriu. Não é uma negativa de RBAC persistente. Próximo: medir a janela e garantir estado de carregamento explícito e operação associada ao contexto selecionado, sem reduzir as proteções. Prova de rede integral e latência fria/quente ainda pendentes.

## Cadastros: retomada de Produtos depende de sessão renovada (30/11)

- **HML `a8de719c` reconfirmada:** DOM do botão específico `Cadastros.Produto.abrir` mostrou texto Abrir e atributo nativo disabled, não o substituto Acesso negado do Button. O seletor da sessão antiga listava somente Grupo CPA; recarga levou ao login. Não inferir a causa da negativa em sessão renovada. Próximo: proprietário entrar novamente e comparar Grupo/CPA/3Z, contexto no card e GET autenticado; sem alterar permissões.
- **Contraprova backend da HML, somente leitura:** serviço e repositório compilados, perfil real e papel efetivo. Modo catálogo (o cliente HTTP envia `catalogo=true`): 273 em Grupo/CPA/3Z, duas páginas não sobrepostas de 20 e um teste de busca por código e descrição em cada contexto. Modo padrão com Empresa: zero próprios, esperado; no Grupo, 273. Isto prova consulta/RBAC/RLS, não GET autenticado pelo navegador nem aceite do botão. Nenhuma escrita ou mudança de acesso.
- **PR #601:** HEAD `cebadfd2`, com ajustes de Histórico/Comercial e estabilização do teste de Cadastros documentados. Consulta ao GitHub não retornou execução de PR no SHA exato. Sem integração ou deploy; operação intacta.

## Clientes: histórico EXETPS sem evidência documental direta (30/11)

- **Consulta em cópia READ_ONLY, sem rede:** `ClientesHistoricoAjustes` encontrou 6.743 eventos para todos os 4.275 códigos ativos da fila. Zero tipo de alteração identificado por CPF/CNPJ/CGC, inclusive busca por rótulo parcial, e zero evento com tipo explícito e valor em formato candidato. `ClientesRevisaoCadastro`: zero linha para o recorte. Não reaproveitar valores de texto livre como documento.
- **Próxima ação:** sem nova fonte com identidade comprovada, preservar fila e avançar em outra frente. O candidato fiscal único já tem pacote independente `a3710bc5` aguardando aprovação. O leitor reutilizado também contém cópias READ_ONLY de EMP01–EMP05; consultar essas antes de materializar pares novamente. Leitor desligado; nenhuma escrita ou transferência.

## Clientes: reconciliação dos 18 documentos repetidos (30/11)

- **Sobreposição comprovada:** os 16 candidatos em colisão no recorte fiscal fazem parte dos 18 já marcados como `DOCUMENTO_REPETIDO_FONTE`, não são casos adicionais. Os 16 usam seis CNPJs; 14 têm nome divergente sob outro código e dois têm nome normalizado igual, o que não prova identidade. Em 13 há evidência fiscal e do cadastro de origem; três têm evidência do cadastro de origem.
- **Dois restantes:** ambos têm um outro código na EXETPS com o mesmo documento e nome divergente. Preservar os 18 em revisão manual, sem mesclar registros. Manifesto privado dos 16 `a589149a`, sem dados pessoais no GitHub.
- **Decisões independentes continuam pendentes:** proposta documental `a3710bc5`, reativação `bfc22dee` e IE `03994dc8`. Nenhuma escrita ou concessão.

## Clientes: decisão HML da proposta documental única (30/11)

- **Pacote privado `a3710bc5`**, 2.912 bytes, vinculado à evidência `52f4c599` e ao fingerprint lido no banco HML, sem correção anterior. Apenas proposta na fila para um ID do Grupo CPA; sem promoção, escrita em mestre ou deploy.
- **Delta ensaiado:** a fila tem policy permissiva `ALL`; outra permissiva não limitaria o grant. Em clone limpo, UPDATE temporário só em `correction` com policy `AS RESTRICTIVE` limitada ao ID/Grupo, não arquivado e JSON exato ou NULL. Aplicação e retorno auditados, dois eventos, reexecução sem escrita, postimage divergente e valor fora do pacote rejeitados. Original preservado, zero escrita em mestres.
- **Próxima ação:** aprovação específica, backup fresco restaurável com cópia externa e nova leitura do destino antes de escrever. Aplicar apenas o delta e a proposta exata, revogar o grant antes de retirar a policy restritiva e conferir ACL final. Nenhuma alteração na HML ou no operacional.

## Clientes: proposta documental canônica ensaiada (30/11)

- **Clone isolado, manifesto `52f4c599`:** uma proposta salva como `PENDING_CANONICAL_REVALIDATION` pelo serviço canônico, repetição sem nova escrita, rejeição de fingerprint desatualizado e proposta concorrente, um evento de auditoria. Registro original intacto, nenhuma promoção ou escrita em mestre. Clone desligado. O fingerprint esperado pelo serviço é `record.sourceFingerprint`, não o hash separado do ledger.
- **Gate na HML:** principal atual tem SELECT na fila e não tem UPDATE em `correction` nem policy UPDATE aplicável para a proposta. O ensaio usou autorização limitada exclusivamente no clone, por ID e Grupo. Próximo: preparar delta mínimo e reversão auditada da própria proposta para uma decisão separada; não conceder acesso ou aplicar a correção na HML sem aprovação. Os outros 16 permanecem em conflito.

## Clientes: os 17 candidatos fiscais conciliados (30/11)

- **Leitor destravado:** inicializar sem os pares montados, copiar e verificar os arquivos dentro do container isolado, anexar somente as cópias de trabalho e pesquisar com collation explícita. EMP01/02/04 consultadas com base READ_ONLY. Sem nova transferência do HD.
- **Resultado:** 17 candidatos, sete documentos distintos; 16 colidem com outro código no cruzamento fiscal/EXETPS e permanecem em revisão. Manifesto privado do recorte `181e18be`. Para o único restante, consulta dirigida à EMP03/05 retornou zero linhas; não houve colisão ou pedido desvinculado encontrado no recorte consultado. Manifesto individual privado `52f4c599`, 759 bytes, somente para revisão assistida. Não equivale a autorização de promoção ou identidade comprovada fora das fontes consultadas.
- **Próxima ação:** conferir fingerprint e documento do candidato no fluxo canônico de proposta assistida, ensaiar no clone e separar aprovação da correção de qualquer futura promoção. Leitores desligados; nenhuma escrita de cliente na HML/operacional. Pacotes `bfc22dee` e `03994dc8` não mudaram.

## Clientes: documento fiscal candidato em EMP01/EMP02 (30/11)

- **Cópia de trabalho:** seis MDF/LDF de EMP01, EMP02 e EMP04 recuperados do original cifrado já na VPS; 4.135.452.672 bytes, SHA conferido após leitura, zero retransmissão do HD. Restauro SQL só sobre cópias descartáveis, leitor sem rede/portas. Pares recuperados preservados na área privada. Leitores desligados.
- **Resultado da fila de 4.275:** cruzamento fiscal por pedido com um único código de cliente encontrou 7.480 linhas EMP01, 498 EMP02 e zero EMP04; EMP03 e EMP05 também zero no mesmo recorte. Das 896 identidades com linhas nas duas primeiras bases, 17 têm um documento válido por cliente e ausente nos mestres, 879 sem documento válido, zero com documentos concorrentes no recorte. Não é validação de unicidade entre clientes nem de identidade definitiva.
- **Próxima ação:** registrar a evidência por chave em manifesto privado, conferir se algum documento dos 17 aparece para outro código nas fontes e validar a identidade, vínculo fiscal e posição na fila antes de qualquer proposta assistida. Sem promoção ou escrita na HML; pacotes `bfc22dee` e `03994dc8` independentes.
- **Unicidade ainda pendente:** nova leitura reproduziu 7.480/498/0 linhas, mas o segundo passe parou no SQL Server 468 (collation da tabela temporária). O ajuste de usar a collation da base ainda não foi validado: nas tentativas seguintes o leitor com os pares montados encerrou na inicialização (`exit 1`, `OOMKilled=false`); a mesma imagem sem os pares iniciou. Nenhum manifesto individual emitido. Próximo: capturar o log de inicialização com apenas EMP01 montada e, se saudável, executar o cruzamento dirigido por documento. Pares verificados preservados; leitores temporários encerrados, HML e operacional intocados.

## Clientes: triagem dos 4.275 ativos em revisão (30/11)

- **Origem EXETPS e validador do backend:** 4.253 pendências estruturais + quatro documentos inválidos continuam sem CPF/CNPJ válido; 18 têm documento válido repetido na origem. Zero correções assistidas gravadas e zero candidatos com documento válido único na fonte e ausente nos mestres. Nenhuma promoção.
- **Fonte fiscal alternativa ensaiada:** no leitor SQL da cópia EMP03, sem rede/portas e base READ_ONLY, `NotaFiscalSaidasDadosClientes` cruzada por `NRPEDIDO` com notas/pedidos apenas quando a chave apontava para um único código de cliente. Para os 4.275, nenhum resultado com candidato documental no formato buscado. Leitor desligado. Não é prova de ausência nas demais empresas ou em vínculos sem número de pedido.
- **Próxima ação:** avaliar EMP01, EMP02, EMP04 e EMP05 ou outra fonte com identidade comprovada, sem usar CPF de cônjuge ou dados de entrega como documento mestre. Manter o pacote `bfc22dee` e a IE `03994dc8` aguardando decisões explícitas; nenhum dado, acesso ou operacional alterado.

## Clientes: executor exato da HML comprovado no clone (30/11)

- **Ensaio do SHA `1aca05e8`, sem modificar o arquivo:** backup verificado restaurado em banco de mesmo nome, dentro do PostgreSQL isolado, sem rede/portas e sem caminho de dados em comum com a HML. Configuração sintética e papel restrito; a leitura inicial do perfil foi reproduzida com policy limitada no clone. Nenhuma credencial real foi montada.
- **Resultado:** preflight 1.500/1.500, aplicação 3x500, repetição dos três grupos sem nova escrita, reversão 3x500 e repetição do retorno sem novos recibos. Seis checkpoints em `audit_logs` e 1.500 inativos ao fim. Clone desligado. Somente o clone recebeu escrita.
- **Próxima ação:** aguardar autorização explícita do pacote `bfc22dee` antes de aplicar na HML; revalidar no ato destino, SHA, backup e margem. IE `03994dc8` e uso comercial permanecem fora. Não repetir o ensaio sem mudança material.

## Clientes: decisão HML para os 1.500 revertidos (30/11)

- **Pacote privado `bfc22dee`**, 1.762 bytes; coorte `93a8f8dc`, 3x500. Destino `hml344_restore_20261104.hml344_cpa_20261104`, Grupo CPA. Só reativar mestres existentes, por ID, com auditoria e checkpoints em `audit_logs`. Permanecem 17.472 mestres; expectativa de 15.972 → 17.472 ativos, sem novos cadastros, vínculos, locais, entregas, pedidos, DDL, grants ou deploy. Retorno canônico somente com pós-imagem do próprio lote; preservar edições posteriores.
- **Pré-validação somente leitura:** 1.500/1.500 fingerprints intactos; ACL das 21 colunas exigidas pelo repositório existente, SELECT/INSERT na auditoria, política de ator e RBAC restaurar/inativar conferidos. Zero vínculos e zero locais para a coorte sob o principal efetivo. Folga medida: 25.555.345.408 bytes. Backup `hml-20261130T114443Z-4a10a720` restaurado no ensaio; 47.790.080 bytes, SHA-256 reconferido na VPS e no HD externo.
- **Próxima ação:** aprovação explícita do pacote e revisão do executor exclusivo de HML (o executor do clone não serve para escrita real); revalidar destino, hashes, folga e proteção do backup antes da execução. Sem gravação nesta rodada. A IE `03994dc8` fica fora.
- **Executor exclusivo da HML preparado para revisão:** artefato privado `1aca05e8`, validado por `node --check`. Sem interrupção simulada ou reversão automática no modo aplicar; preflight separado em transação READ ONLY, com destino/versão/hash fixos e fingerprints/ausência de checkpoints conferidos: 1.500/1.500, zero gravações. Modos de escrita exigem o SHA autorizado e seguem sem execução; revisar e ensaiar a versão exata com destino isolado antes do uso. A aprovação explícita de `bfc22dee` continua pendente.

## Clientes: retomada integral com checkpoint em audit_logs (30/11)

- **Ensaio sem tabela nova:** PostgreSQL restaurado e isolado, serviço canônico `a8de719c`, executor sob papel restrito de clone. Manifesto `93a8f8dc` em 3 grupos de 500. Cada transação gravou reativações e o recibo de auditoria, com SHA, ordinal, fingerprints e trava transacional. Saída forçada após commit do primeiro grupo; novo processo validou as 500 pós-imagens e reaplicou zero. Grupos 2 e 3 concluídos.
- **Retorno concluído:** 1.500 reversões protegidas por pós-imagem, 3.000 eventos de clientes, seis recibos de checkpoint e 1.500 inativos ao fim. Clone desligado. Executor privado de ensaio conferido com `bash -n`, SHA `90e7f4e1`. Sem novas tabelas ou privilégios na HML.
- **Próxima ação:** preparar pacote específico para aplicação na HML, separado do executor que simula a interrupção e reverte no clone. Revalidar ACL/RLS efetiva, proteção restaurável, hashes, escopo e autorização. Preservar referências e não habilitar uso comercial. Não confundir com a aprovação da IE `03994dc8`.

## Clientes: referências EMP03 e checkpoint na auditoria existente (30/11)

- **Referências comerciais, recorte EMP03:** extrato privado com SHA conferido, 33.844 linhas. Correspondência por código literal do manifesto `93a8f8dc`: 1.497/1.500 clientes encontrados, 2.288 linhas de notas e 6 de pedidos. Os seis clientes dos pedidos já aparecem nas notas. Zero correspondência adicional por normalização numérica. Os três ausentes no recorte não estão comprovadamente sem histórico. Não inferir empresa proprietária, entrega ou abrangência das demais bases.
- **Checkpoint sem DDL:** não apareceu tabela canônica de checkpoint no schema da API; `audit_logs` já é usado por operações canônicas para recibos. No clone, o repositório existente gravou um recibo sintético sob papel restrito, descartou um recibo por rollback e recuperou exatamente um após saída forçada pós-commit e novo processo. Prova de infraestrutura, ainda não integrada à transação de 500 clientes. Clone desligado. Sem mudança de schema, grants, carga ou deploy na HML.
- **Próxima ação:** ensaiar checkpoint em `audit_logs` na mesma transação da reativação, com manifesto/ordinal, fingerprints, unicidade lógica e correlação de auditoria; preparar pacote de decisão após conferir o alcance das referências. IE `03994dc8` continua independente.

## Clientes: retomada pós-commit comprovada no clone (30/11)

- **Manifesto `93a8f8dc`, somente clone:** novo banco restaurado confirmou 17.472 mestres. Checkpoint de ensaio com SHA, ordinal, correlação e fingerprints foi gravado na mesma transação das 500 restaurações e respectivas auditorias. Executor saiu com código 75 depois do commit, antes da confirmação externa.
- **Segundo processo:** reencontrou o grupo 1 durável, reconferiu 500 pós-imagens e reaplicou zero. Gravou 500 nos grupos 2 e 3. Reverteu os 1.500 com guarda de pós-imagem e estado de reversão transacional; 3.000 eventos de auditoria e 1.500 inativos no final. Clone desligado; nenhum banco ou privilégio real alterado.
- **Próxima ação:** conferir referências comerciais fora do schema do clone e decidir como persistir os checkpoints no fluxo aprovado, reaproveitando a estrutura canônica disponível. A tabela de ensaio não é um delta autorizado para HML. Não solicitar nova aprovação por grupo nem aplicar manifesto do clone. IE `03994dc8` permanece independente.

## Clientes: ensaio integral dos 1.500 revertidos (30/11)

- **Manifesto privado apenas para clone:** `93a8f8dc`, 295.823 bytes; 3 grupos de 500, IDs/códigos/lotes conciliados com recibos, origem ativa e documento correspondente. Fingerprints originais obtidos em leitura na HML com o principal efetivo.
- **Resultado no clone:** 1.500 restaurações por ID, 1.500 postimages reconferidas após commit, 1.500 reversões com fingerprint e 3.000 eventos de auditoria; demais campos preservados. Grupos em 22,281 s / 23,210 s / 24,019 s incluindo aplicação, conferência e retorno. Total final 1.500 inativos, clone parado. O ensaio não simula interrupção real após commit nem prova referências em tabelas comerciais ausentes.
- **Próxima ação:** conferir referências comerciais nas fontes disponíveis e implementar checkpoint durável vinculado aos commits, com retomada e ensaio de interrupção, antes de propor carga. Nenhuma reativação, deploy ou alteração operacional. IE `03994dc8` segue aguardando aprovação independente.

## Clientes: piloto de recuperação dos revertidos (30/11)

- **Próxima ação:** conferir referências comerciais na fonte disponível e preparar um manifesto próprio dos 1.500, com fingerprints e checkpoints antes de ensaiar o volume completo. Não autoriza reativação na HML.
- **Ensaio executado no clone restaurado:** 10 IDs de cada lote, serviço canônico `a8de719c` e papel restrito de ensaio, sem alterar permissões do perfil copiado. 20 restaurações, 20 repetições recusadas sem escrita, 20 inativações de retorno, 40 eventos de auditoria; todos os demais campos preservados. O executor de ensaio conferiu o fingerprint bloqueado dentro da transação e recusou reversão após edição sintética. O clone voltou a 1.500 inativos e foi parado. As tabelas de pedidos/orçamentos/títulos não estavam no schema do clone; não concluir que não existem referências comerciais. Sem escrita na HML/operacional. IE `03994dc8` continua independente e pendente de autorização.

## Clientes: pacote IE separado, aguardando aprovação (30/11)

- **Decisão pendente:** manifesto privado IE-only `03994dc8`, 1.217 bytes, um cliente existente do Grupo CPA no schema `hml344_cpa_20261104` de `hml344_restore_20261104`. Sem e-mail, DDL, grants, novo cliente, alteração de estado ou deploy. Revalidar fingerprint, backup e destino no ato; executar só pela operação canônica e preservar replay/auditoria/reversão.
- **Pré-validação em leitura:** código literal, escopo, IE anterior e versão do cadastro conferem; guard efetivo permite editar/importar e ACL necessária já existe. Backup `hml-20261130T114443Z-4a10a720`, previamente restaurado, 47.790.080 bytes; SHA-256 relido e igual na VPS e no HD externo. Nenhuma escrita na HML ou no operacional.
- **Frente independente, 1.500 divergências de estado:** consulta READ ONLY confirmou 1.500 mestres com `ativo=false` e `status=Inativo`. Dos 31 lotes na HML, apenas dois contêm inativos, integralmente: 1.000 e 500, com zero ativos em ambos. A consulta agregada de auditoria excedeu o timeout (`57014`); investigar por manifesto/recibo ou no clone antes de concluir se o estado veio da carga ou de ação posterior. Não reativar. A IE `03994dc8` continua aguardando autorização específica.
- **Origem da inativação comprovada:** auditoria no clone restaurado mostrou 1.500 criações seguidas de 1.500 `soft_delete` com transição Ativo → Inativo, em duas requisições em 11/11. Os recibos privados de reversão da validação de escala (1.000 e 500) coincidiram em ID interno, código nativo literal e lote para 1.500/1.500 mestres inativos na HML. Preservar o estado e as referências; uma eventual recuperação exige proposta separada por manifesto, não correção automática da grade. Clone desligado; nenhuma escrita na HML.
- **Pré-validação de eventual recuperação:** os 1.500 têm código e documento coincidentes na EXETPS, todos ativos na origem; validador do backend aceitou 1.243 CPF e 257 CNPJ. No clone restaurado, os 1.500 são mestres compartilhados, sem documento duplicado no Grupo, sem vínculo em `cliente_empresas` e sem local em `cliente_locais`. Isso não habilita pedidos/entregas. Próximo: verificar referências de pedidos e ensaiar restauração por ID com CAS, auditoria e retorno; não reativar na HML sem manifesto aprovado. Clone desligado.

## Clientes: prova canônica de IE concluída no clone (30/11)

- **Próxima ação:** separar a IE do e-mail no pacote para decisão. Para a IE, revalidar proteção de backup atual, identidade do destino, ACL efetiva e prova da fonte antes de solicitar escrita na HML. Para e-mail, ainda falta operação escalar com CAS e auditoria; não usar PATCH genérico.
- **Causa comprovada, supera o diagnóstico anterior:** a versão PostgreSQL da linha era posterior ao recibo; substituir apenas `updated_at` na cópia em memória pelo timestamp da auditoria reproduziu exatamente o fingerprint do recibo. O gatilho de atualização elevou a versão após a edição sintética; a recusa era a proteção correta, não defeito de serialização.
- **Contraprova em restauração limpa, sem rede:** serviço canônico de `a8de719c`, 17.472 mestres, papel restrito somente no clone e manifesto de pré-validação `2d6241c1`. 1 IE aplicada, replay sem escrita, reversão recusada após edição sintética (transação revertida), 1 reversão efetiva, replay de reversão sem escrita, 2 eventos de auditoria e campos originais restaurados. Clone parado. E-mail não gravado. Sem mudança HML ou operacional.

## Clientes: ensaio canônico da IE bloqueou no replay (30/11)

- **Próxima ação:** reproduzir a divergência do fingerprint pós-commit com snapshots sanitizados e revisar sua serialização/normalização. Manter o manifesto fora de escrita HML; não substituir o CAS por PATCH genérico. Validar replay, reversão e auditoria antes do gate de carga.
- **Executado:** no PostgreSQL restaurado e sem rede, o serviço canônico do pacote `a8de719c` aplicou a IE do manifesto privado `2d6241c1` com papel de ensaio sem superusuário/BYPASSRLS. Um evento de aplicação ficou visível. A IE atual coincide com o valor no recibo, mas o fingerprint da releitura não coincide com o fingerprint auditado. Replay e reversão retornaram `LEGACY_ENRICHMENT_CONFLICT`; não forçar. Clone parado, IE de ensaio permanece apenas no clone. E-mail não ensaiado. Sem deploy, grants reais ou escrita na HML/operacional.

## Clientes: pré-validação pelo contrato da API (30/11)

- **Próxima ação:** ensaiar o único registro no clone pelo serviço canônico, com papel restrito, auditoria e CAS. Reusar a operação específica de IE; o PATCH genérico aplica `expectedVersion` somente ao substituir contatos, portanto não serve como CAS do e-mail escalar.
- **Triagem:** 222 RGs excluídos (218 compostos só por zeros, 4 sem dígitos); 14 dos 15 e-mails rejeitados pelo schema compilado do SHA servido. O ensaio SQL anterior aceitou um e-mail a mais que o contrato da API; não usar seu manifesto para escrita.
- **Manifesto privado de pré-validação:** `2d6241c1`, 1 cliente, 1 e-mail e 1 IE aceitos no schema, derivado de `7586f3b8`. Malha de identidade preservada. Sem novo ensaio de gravação, deploy, mudança de permissões ou escrita na HML.

## Clientes: primeiro complemento ensaiado em PostgreSQL (30/11)

- **Próxima ação:** discriminar o saldo por motivo e repetir o recorte apto pelo serviço canônico, com ACL efetiva e auditoria, antes de propor escrita na HML.
- **Execução no clone:** backup `hml-20261130T114443Z-4a10a720` reconferido e restaurado com 17.472 mestres em container sem rede, 1,5 GiB e 0,65 vCPU. O clone anterior falhou no socket; a nova restauração exigiu recriar os nomes de papéis das policies, sem credenciais. Ensaio SQL direto, não comprova a API, auditoria ou ACL final.
- **Resultado:** validação conservadora por código nativo, documento, formato e campo vazio no clone admitiu 2 e-mails e 1 IE em 2 clientes, nenhum RG. Aplicou 2, repetição zero; reversão de 1 e preservação do outro após edição sintética. Rollback integral confirmado em nova consulta e container parado. Manifesto privado `7586f3b8`, 776 bytes, somente clone. Nenhuma mudança na HML, no operacional ou em permissões reais.

## Clientes: cobertura SQL e candidatos a complemento (30/11)

- **Próxima ação:** validar 15 e-mails, 222 RGs e uma IE com origem preenchida e destino vazio, por formato, identidade e procedência, antes de preparar manifesto CAS para clone. São 238 campos, não necessariamente 238 clientes. Não sobrescrever os três e-mails e 11 RGs divergentes nem repetir o lote de contatos.
- **Cobertura por base:** catálogo SQL restaurado e arquivado encontra Clientes, ClientesTelefones e ClientesObras na EXETPS, não em EMP01–EMP05. As cinco EMP têm PedidoVenda, NotaFiscalSaidas e PropostaComercial; o catálogo não informa contagens. Na cópia EMP03 ensaiada havia 250 pedidos e 231.601 notas; as três tabelas da cópia EMP05 ensaiada estavam vazias. Falta conciliar período, documentos, Empresa, itens e clientes nas fontes comerciais. Reutilizar HistoricoComprasCliente e seu contrato existente; histórico legado não deve gerar operações novas.
- **Campos:** EMAIL e RG/IE do mestre são candidatos a complemento quando o destino estiver vazio. Telefones e contatos múltiplos requerem confronto com o lote já conciliado. Fiscal e cobrança têm campos distintos na origem; Obra não prova entrega. Não preencher número ou Empresa sem evidência. Nenhum lote novo ensaiado ou gravado.
- **Produtos e PR #601:** HML API/web `a8de719c`. Perfil efetivo contém `Cadastros.produto` com visualizar e também o objeto `Cadastros.produtos`, sem wildcard; a hipótese de perfil somente plural não explica o estado persistido. Conferir payload da sessão real e toda a decisão do botão antes de alterar aliases. HEAD `62f9b04e`, recorte de formulário `022f684e`; GitHub não retornou execução PR no SHA conferido. Sem integração ou publicação.

## Clientes: conciliação do extrato EXETPS (30/11)

- **Próxima ação:** cruzar lacunas dos mestres por campo e preparar manifesto novo, sem repetir contatos nem reativar clientes. Validar identidade/documento dos 4.275 ativos em revisão. O export existente da EXETPS não comprova cobertura de todas as bases EMP.
- **HML em leitura:** 22.895 códigos nativos únicos, com correspondência literal em 17.472 mestres e 5.423 na fila, sem chaves faltantes ou sobrepostas. Dos ativos na origem, 15.972 estão ativos na HML, 1.500 inativos na HML e 4.275 em revisão. Há ainda 1.109 potenciais em revisão e 39 inativos só no histórico. A grade filtra `ativo=true`; os 15.972 IDs coincidiram no Grupo, CPA e 3Z sob o principal da API. Isso não comprova habilitação comercial por empresa.
- **Fila:** 4.253 ativos com documento estrutural pendente, 18 com documento repetido na fonte e 4 com documento inválido. Sem promoção automática.
- **Campos:** identificação, CPF/CNPJ, RG, IE e e-mail têm destino cadastral. Fiscal, cobrança e entrega exigem classificação por evidência; contatos múltiplos usam estrutura própria. Auxiliares: 48.568 linhas de telefones e 35.309 de Obras, sem presumir entrega. Vendedor, tabela, região, pagamento, transportadora e crédito precisam de vínculo ou contrato de persistência verificado.
- **Contatos já ensaiados:** `92848c8f` percorreu 32 grupos no clone, com 14.370 aplicações, 1.500 em quarentena do ensaio, 37.888 canais auditados e retomada comprovada. Recibo posterior da HML: 15.870 clientes e 41.737 canais conciliados. Não repetir. Nenhum novo lote ensaiado ou aplicado nesta conferência.

## 30/11/2026 — Correção de sessão publicada; aceite HML pendente

- **Em serviço na HML:** `a8de719cd7911b6eaa214c11bb7c81c1e66b7f8c`, API/web no mesmo SHA e readiness HTTP 200. [CI 46410099945](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46410099945) verde e [pacote completo 46412285776](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46412285776), 2.239 arquivos verificados. Somente leitura de Produtos já aprovada restaurada, sem escrita ou alteração de perfil. Financeiro/histórico desligados. Retorno `a305a143` preservado.
- **Produtos, próxima ação:** o guard compilado da API na HML, com o principal efetivo em transação somente leitura, aprovou `Cadastros.produto.visualizar` para o perfil real em Grupo CPA, CPA e 3Z. A autorização explícita existe sem wildcard. Isso não equivale a GET autenticado nem comprova RLS/listagem. O navegador deixou de aceitar controle; retomar na sessão autenticada e comparar a projeção de permissões/contexto com o guard do botão antes de corrigir. Sem novos privilégios.
- **Fornecedores (789):** manifesto privado `4905483e` revalidado por SHA-256 e recibos do clone conferidos: 789 criações, 789 replays, retomada e reversão verificadas; 1 de 790 excluído por e-mail. Tabela de Fornecedores ainda ausente no schema da HML, confirmado com o principal efetivo somente em leitura. O pacote `d92c451c` aguarda decisão de compartilhamento no Grupo CPA sem Empresa de origem, autorização específica do delta e da carga e revalidação do backup; nenhuma escrita.
- **Aceite autenticado de Cadastros (30/11):** HTTPS reconfirmou API/web `a8de719c` e saúde OK. CPA → 3Z passou sem retorno ao login. Clientes: busca por código e nome, primeira e segunda páginas distintas, 15.972 em cada empresa. No Grupo CPA, nenhuma grade aberta antes do clique; captura integral de rede ainda pendente. Produtos: botão Abrir desabilitado no Grupo, CPA e 3Z; total, busca e paginação em HML não validados. O botão exige contexto válido e autorização de visualização em Cadastros ou Estoque; falta identificar a condição efetiva da sessão e compará-la com o contrato da API. Sem mudar permissões, publicar ou mexer no operacional.
- **Legado original HD/VPS (30/11):** `01_ORIGINAL_COPY`, 1.857 arquivos e 21.102.245.906 bytes, iguais item a item por caminho relativo, tamanho e SHA-256 ao manifesto privado existente. VPS: 46/46 objetos originais e 1/1 objeto de staging relidos e conferidos. Recibo anterior prova recuperação integral de arquivos, não restauração SQL. Saldo de transporte desse conjunto: zero; nenhum reenvio. As variantes de trabalho e os 14 arquivos arquivados separadamente não foram equiparados à cópia original. Próximo: usar cópia isolada apenas para os recortes operacionais necessários e manter o gate dos 789 Fornecedores separado.
- **Aceite no clone:** Chrome com login sintético, pacote web do SHA e PostgreSQL restaurado. Uma falha de rede na revalidação após selecionar 3Z foi injetada e confirmada; a sessão permaneceu na 3Z e recuperou consultas HTTP. Clientes 15.972 e Produtos 273, duas páginas para cada, sem negativa. Clone desligado e permissões temporárias revertidas. Não prova que a falha de transporte foi a causa única na HML.
- **Backup e próxima ação:** backup `hml-20261130T114443Z-4a10a720` restaurado (26 tabelas, 47.790.080 bytes), SHA-256 `4973ea4a4e6fcfcc550557bf896f95fbe9e48860ed07d9f194b9d2defbdb358a` conferido e ACK externo no D: e na VPS. Aba da HML voltou ao login ao recarregar; proprietário deve renovar sessão para confirmar CPA → 3Z, Clientes e Produtos. Sem mudança na VPS final ou operacional.

## 30/11/2026 — Retorno de Cadastros após negativa na 3Z

- **Reprodução controlada do SHA exato:** tar de `43980297` conferido pela SHA da VPS no D: e na VM; mesma web, código da mesma revisão, clone PostgreSQL com política de Clientes conferida, login sintético. Grupo → CPA → 3Z não reproduziu a negativa; Clientes mostrou 15.972 e Produtos 273 em duas páginas na 3Z. O trecho retido da rede mostrou HTTP 200 em sessão, guard, Clientes e Produtos; buffer truncado, sem prova de todas as chamadas. Permissões temporárias revertidas e banco de ensaio parado. Próximo: teste controlado de revalidação interrompida e decisão local durante a troca, sem equiparar login sintético ao perfil real. Causa real ainda não confirmada; não republicar.

- **Triagem da negativa 3Z:** no proxy preservado de `43980297`, Cadastros/ver chegou ao BFF no Grupo e CPA, mas não na 3Z durante o aceite. No conjunto observado houve 54 consultas de guard HTTP 200, 351 respostas de sessão HTTP 200 e 10 cancelamentos HTTP 499 (sessão). `ProtectedSection`, `UserContext`, `usePermissions` e o serviço Auth do servidor são idênticos entre `a305a143` e `43980297`. Isso aponta para investigar a decisão anterior ao guard, sem atribuir causa aos cancelamentos. Próximo ensaio: registrar apenas estados de carregamento, sessão atual, correspondência de empresa e decisão local antes do guard em clone do SHA exato. Sem correção ou republicação nesta triagem.

- **Contraprova após login do proprietário:** no Chrome anônimo, a versão restaurada `a305a143` autenticou e permitiu trocar para 3Z. Após hidratar o contexto, Clientes abriu com 20 exibidos e 15.972 no total. Sem alteração de permissões ou registros. Comparar autorização e hidratação na candidata; a contraprova não estabelece a causa da negativa anterior nem resolve o perfil normal do Chrome.

- **Em serviço: `a305a143`**, API e web confirmadas no HTTPS e readiness HTTP 200. Retorno conjunto e reversão verificada do SELECT/policy temporário de Produtos. Backup externo protegido e nenhum dado cadastral ou operacional alterado.
- **Aceite de `43980297` não passou:** sessão anônima autenticada; Clientes abriu no Grupo e na CPA, duas páginas e 15.972 na CPA. Após selecionar 3Z, a rota exibiu “Acesso negado a este módulo” (Cadastros/ver); ao recarregar, voltou ao login. Produtos na 3Z não pôde ser testado. Captura inicial truncada, sem prova conclusiva de zero consultas. Chrome normal não abriu segundo o proprietário; não houve limpeza do perfil.
- **Próxima ação:** comparar sessão/perfil e autorização de Cadastros na 3Z entre as revisões, sem alterar grants, antes de republicar. Manter o defeito do perfil normal separado até reproduzir a mensagem exata.

## 30/11/2026 — Cadastros publicado na HML; registro histórico da troca

- **HD da Empresa:** volume USB `Novo volume` (`D:` nesta sessão); `01_ORIGINAL_COPY`, `02_SQL_WORK` e `ARQUIVO_PC_EMPRESA_2026-11-23` preservados. Os 14 arquivos `ERPZLEGACY_DATA` isolados conferiram por tamanho e SHA-256 com o recibo (18.895.077.376 bytes). EXETPS MDF/LDF e Auditoria MDF diferem por SHA das duas outras pastas; Auditoria LDF difere por tamanho. Não intercambiar pares. Sem arquivos de trabalho, builds, dumps ou temporários de transporte no C:.

- **Em serviço:** API e web `439802972c99e1ab254a0afd08c67e047c0560a3` na [HML](https://hml-erp.cpaferroeaco.com.br/cadastros); [CI 46138395801](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46138395801) 5/5, readiness 200, endpoint anônimo protegido e 2.239 arquivos do pacote conferidos. Leitura de Produtos restrita ao Grupo e às duas Empresas aprovadas, sem grant de escrita. Financeiro/histórico desligados. Containers de retorno `a305a143` preservados; produção não tocada.
- **Proteção:** sucessor `hml-20261130T063216Z-be61c582`, restauração confirmada de 26 tabelas, 47.790.080 bytes, SHA-256 `45ba282533c926d0f4c4085481c2e9df346cd386d773d48cb8c307a83eca390c` igual na VPS e em leitura direta no HD USB da Empresa. Tar, recibo e comprovante externo canônico juntos no arquivo HML de 30/11 do HD. O recibo original permanece imutável; ACK separado conferido.
- **Dados:** pós-troca, SELECT em transação somente leitura confirmou 17.472 clientes mestres, 5.423 na fila e 273 produtos ativos. Três exports de Fornecedores e o tar de auditoria de Obras (338.061.995 bytes no total) reaproveitados por tamanho e SHA-256 HD/VPS; o recorte de Preços já recebido foi reconferido com o recibo. Zero bytes de legado retransmitidos e zero linhas carregadas nesta rodada.
- **Próximas ações:** login na aba de Cadastros e teste Grupo → CPA → 3Z, busca por código/nome, duas páginas, zero listagem antes do clique, retorno se falhar. Fornecedores: 789 ensaiados, destino sem tabela e recibo com zero autorizados; confirmar compartilhamento e delta restrito. Obras: confirmar Empresa/Cliente e sequência dos ajustes. Preços: comprovar UUID de Produto no destino, unidade, Empresa, estado e vigência; seleção por ID de origem não é correspondência de destino.

## 29/11/2026 — Negativos de escopo corrigidos e revisão independente concluída

**Entrega de prova:** `4de68eb960e58c04cb0f6baf73edbf84d68a12af`, base86228926 preservando PR602/603. Corrigido somente server/tests/pedido-financeiro-http.test.ts: requisições negativas agora usam EmpresaB ou GrupoB de fato, e o mock valida o contexto recebido e nega pela política de escopo. Antes o caso “cross-company” apenas ordenava ao mock negar, sem trocar a Empresa. Dez casos HTTP passaram. QA independente confirmou o diff, sem problema material novo. É prova HTTP com middleware/DB/RBAC sintéticos, não enforcement PostgreSQL/RLS/rollback/autenticação real.

**CI terminal própria:** [46315332498](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46315332498), SUCCESS5/5. Frontend3098 PASS; backend727total/694 PASS/0 FAIL/33 skips locais, incluindo dez negativos/positivos de títulos; PG obrigatório e composição passaram. Audit/lint/typecheck/build/diffcheck aplicáveis aprovados. Compareb618→4de não tem delta de aplicação em src,server/src,migrations,base44,packages,scriptsVPS ouworkflow. O workflow gerou artefato técnico15331532525 (ZIP4481904bytes/SHA2565323460de6155e63a2e1a77122caa0172e2fba92ffacd5546617195520b7937a); por ser mudança de teste/config/documentação, não transferido/implantado nem apresentado como nova funcionalidade. Runtime recebido b618 e seus hashes permanecem referência.

**Revisões independentes reais:** uma tarefa spawn_agent somente leitura recebeu as instruções versionadas erp_qa_seguranca e devolveu três pareceres, sem Git, writer, navegador/VPS ou arquivos C:. Backendb618 sem regressão material na rota: escopo SQL preservado, POSTs literalmente iguais, RBAC consulta profiles sem cache, DbClient propaga erro/rollback. Limites de isolamento efetivo READ COMMITTED/PG operacional continuam não verificados. Delegação executada nesta sessão não comprova descoberta automática de todos os perfis nativos nem executor permanente.

**Frontend601 não integrado nesta rodada:** HEAD1156afbf continua inalterado. Positivos focais reconhecidos: planejamento não quita, FINALIZADO sem NF mantém Faturamento atual, estados completos aberto/parcial/quitado/estornado/erro. P1: campos ausentes/null inferidos podem produzir quitação; P2: pedido_id alheio e chave Pedido+parcela sem validação. Contraprovas por corpo real em VM, sem alegação React/API/PG, enviadas #601/7263280149. CI46311995371 tem3106PASS/1FAIL/0SKIP: novo teste Shell360 não fecha detalheProdução após Escape sintético. Run46311856099 também falha nesse ponto e na montagem Cadastros. Diagnóstico/logs #601/7263256127; hipótese de sincronização ainda não prova causa do produto. Não aumentar timeout, remover prova ou portar trechos reprovados. Cursor conserva arquivos/reservas e deve corrigir e publicar novo SHA/CI; Codex revisa delta e integra somente recortes aptos.

**HML/Cadastros e dados:** health200/ok e API/web a305a143 reconfirmados, backup29restoreVerified=true/externalVerified=false. Cadastros439 e pacotes b238/b618 privados preservados; nenhuma troca, grant, SQL de negócio ou carga. Próxima operação Cadastros depende cópia externa exata/sucessor fresco e prechecks/retorno, com autorização contínua já registrada e Financeiro/histórico OFF. Prova privada produtos273/access-proof contém contagens/pins, não mapeamento UUID;99IDs de preços cobertos continuam sem UUID destino demonstrado. Não atribuir Empresa/unidade/estado, reescolher fonte ou converter122valores por inferência.

Todas as execuções iniciadas terminaram. Próximos itens dependem do novo delta Cursor, proteção externa ou prova nativa de destino; não criar polling vazio ou trabalho artificial. Reservas/travas próprias liberadas após este checkpoint, sem alterar reservas alheias. Atualização documental posterior não muda o runtime nem repete suítes aprovadas; diffcheck remoto.

## 29/11/2026 — QA independente executada; negativos financeiros em validação

**Retomada real:** integração atual86228926 incorpora PR602/603 e preserva runtime b61886c0; não repetir configuração/perfis. A capacidade spawn_agent foi usada para tarefa somente leitura erp_qa_seguranca com instruções do perfil versionado. Houve duas entregas reais do revisor, sem escritor, Git, navegador, VPS ou arquivos locais. Isto comprova delegação nesta sessão, não descoberta automática de todos os perfis nativos nem execução permanente.

**Revisão frontend601:** SHA1156afbf8ca10c87bde7ec55c0ba92ec1ebf2555. Positivos focais: parcela planejada não quita; FINALIZADO sem NF mantém Faturamento atual; títulos completos abertos/parciais/quitados/estornados e erro têm estados esperados. Resíduos reproduzidos em VM com corpo real: P1 calcula campos financeiros ausentes/null e pode concluir quitação; P2 aceita pedido_id alheio sem validar a chave Pedido+parcela. Publicados #601/7263280149, propriedade Cursor, sem port dos trechos reprovados. CI46311995371:3107 testes/3106PASS/1FAIL/0SKIP; falha única no novo teste Shell360 “close prod detail” após Escape sintético. Run46311856099 também falha nesse ponto e na montagem Cadastros. Logs e hipótese de sincronização enviados #601/7263256127; causa ainda não provada, sem rerun cego, aumento de timeout ou relaxamento. Não declarar montagem completa aprovada.

**Revisão independente backendb618:** sem regressão material no delta da rota; SQL mantém Pedido/Grupo/Empresa, POSTs iguais, RBAC reconsulta profiles sem cache e DbClient propaga erro/rollback. Limites: testes usam DB/transação simulados; emissão de READ ONLY não é prova de enforcement no PostgreSQL real. O caso chamado cross-company não trocava Empresa e comprovava apenas negação RBAC. Não apresentar esse caso antigo como isolamento real.

**Pacote de prova assumido pelo primário:** somente server/tests/pedido-financeiro-http.test.ts. Requisições negativas agora levam EmpresaB e GrupoB de fato; o mock verifica exatamente o contexto recebido e nega pela política de escopo, não pelo nome do cenário. Adicionado outro Grupo;10casos. Código da aplicação, API, dados, schema, UI e runtimeb618 intactos. Sintaxe validada em memória; testes/checks remotos pendentes da CI deste commit. Um artefato eventualmente gerado pelo workflow existente para este SHA de testes não representa nova funcionalidade nem substitui o runtime b618 recebido. Não transferir/reimplantar pacote redundante por esta prova.

**Gates paralelos:** leitura atual da VPS confirmou saúde200 e API/weba305a143; backup29restoreVerified=true/externalVerified=false. Cadastros439 e pacotes b238/b618 privados preservados, sem deploy/grant/SQL/carga. A prova privada produtos273/access-proof guarda contagens e pins, não crosswalk de UUIDs;99IDs cobertos continuam sem UUIDdestino demonstrado. Não inferir vínculo/estado/Empresa/unidade nem converter122valores. PróximoCursor: corrigir resíduos e teste de fechamento, publicar SHA/CI; Codex revisa e porta só recortes aptos. PróximoCadastros: cópia externa exata/sucessor fresco e prechecks/retorno→publicação autorizada. PróximoQA: resultado terminal dos negativos, sem ampliar acesso ou alegar PG operacional.

## 29/11/2026 — Operação de agentes integrada e orientações encaminhadas

**Integração comprovada:** [PR #602](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/602) integrada na branch codex/casa-fechamento-hml-20261114 pelo commit `47764211dbe9b54883636b004ff4773939c1ffe2`. A árvore do merge é idêntica à entrega `664f1d644dd8f2a54d5f50ef7bcd68d2dc59c1b2`. O registro de preparação abaixo é histórico; não reintegrar a PR nem recriar a configuração.

**Validação da configuração:** CI de push e da PR concluídos com sucesso; [run da PR 46306901213](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46306901213). Frontend, backend, composição e gate condicional A1 aprovados; passos nativos fora do escopo e empacotamento HML ignorados. Codex Code Review e Bugbot sem achados; Cursor Security e Approval concluídos com sucesso. Isso não representa homologação dos fluxos do ERP.

**Cursor:** orientação com SHA e depois confirmação da integração enviadas à sessão existente pelo comando Direcionar. A atividade mostrou leitura da PR, atualização da regra, criação de erp-frontend.md e continuidade das provas montadas da interface financeira. Incorporação no trabalho em andamento foi observada; commit, descoberta nativa e invocação do perfil devem ser confirmados na entrega do executor. Preservar branch, WIP e reservas.

**Codex:** instruções e perfis estão disponíveis na integração. O envio direto à sessão web foi bloqueado pela política do navegador da sessão de coordenação. A revisão automática no GitHub terminou, mas não comprova ativação dos perfis de desenvolvimento. O primário deve sincronizar com segurança, conferir as capacidades reais do cliente e retomar a fila autorizada.

**Alinhamento complementar:** PLANO_MELHORIA_ERP_ZUCCARO.md e a regra de consolidação do Cursor foram alinhados ao protocolo vigente para eliminar exigências antigas de autorização repetida, local de trabalho fixo e consolidação irrestrita de empresas. Histórico preservado. O delta complementar é exclusivamente documental; não muda runtime, dados, permissões, workflow ou gates de publicação.

## 29/11/2026 — Configuração da operação coordenada Codex e Cursor

**Escopo:** configuração dos executores e protocolo de continuidade solicitados
pelo proprietário. Base de montagem: `35643ea9659625c9e197723b87cfe7f9487a47f5`.
Reutilizados AGENTS.md, PLANO_GO_LIVE.md, a regra Cursor, STATUS e HANDOFF;
a árvore examinada não tinha configuração `.codex` nem agentes personalizados
Cursor equivalentes. Novos arquivos são configurações nativas desses clientes,
não módulos ou funcionalidades do ERP.

**Configuração:** primário coordena; perfis Codex backend, dados, QA/segurança e
revisão, até três subagentes simultâneos. Cursor usa erp-frontend e a regra
existente alinhada. Modelos herdados, sem credenciais, sandbox ou permissões novas.
Correções documentais eliminam parada entre tarefas autorizadas e push implícito
na main; reservam Git e documentos comuns ao coordenador em checkout compartilhado.

**Estado:** configuração preparada para integração controlada. Adoção em cada
sessão e execução de tarefas exigem recibo real; este registro não certifica
agentes externos iniciados. Validações locais executadas: cinco TOML parseados,
quatro perfis com as três chaves obrigatórias, frontmatter YAML do agente e da
regra Cursor válido e diffcheck limpo. O delta contém somente configurações e
documentação. A revisão independente dos perfis/protocolo não encontrou defeito
material; a descoberta e a execução nos clientes continuam pendentes de prova.

**Continuidade:** incorporar o delta de configuração preservando WIP; confirmar
os perfis e atribuir a fila existente. Aproveitar a correção financeira já
registrada abaixo e preservar a UI em curso com seus responsáveis. Os estados
HML/Cadastros/backup e os gates
abaixo continuam válidos; esta mudança não publica aplicação nem aplica dados.

## 29/11/2026 — Segurança da leitura de títulos concluída; pacote recebido

**Runtime publicado:** `b61886c0c75d0d5b188df1f71e392c7be5b24581`, na mesma integração, altera somente a rota financeira existente e seu teste focal (além dos checkpoints). GET /api/v1/pedidos/:id/titulos agora usa transação somente leitura, valida contexto antes/depois e após revalidação final de RBAC Financeiro/contas_receber/visualizar, sem wildcard global. POST faturar/baixar e modelo de títulos permanecem intactos. Não cria endpoint, módulo, sessão, grant ou migration.

**Causa e contraprova:** antes, revogação durante a consulta ainda devolvia títulos, com um RBAC e sem READ ONLY; corpo real transpilado em memória com dependências sintéticas reproduziu200/divulgação. Depois, mesma contraprova retorna403/sem dados e dois RBAC. Nove testes HTTP reais sobre Express, com contexto verificado/DB/RBAC sintéticos, passaram: positivo com decimais/chave composta/no-store, revogação, contexto alterado durante consulta ou RBAC final, ausência de Auth, Grupo sem Empresa, negação RBAC, papel BYPASS e títulos ausentes. Não equivalem a login Supabase real ou prova específica de enforcement READ ONLY no banco operacional. Nenhuma consulta de negócio ou SQL na VPS foi executado.

**CI terminal:** [46304815836](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46304815836), SUCCESS nos cinco jobs, SHA b618 exato. Frontend3098 PASS/0 FAIL/0 SKIP; backend726 testes/693 PASS/0 FAIL/33 skips locais, incluindo os nove novos; PostgreSQL obrigatório e composição passaram sem os skips locais. Audit/lint/typecheck/build/diffcheck aplicáveis passaram. Revisão cruzada solicitada #601/7261939565; CI não é aprovação independente ou aceite HML.

**Pacote geral recebido, não implantado:** artefato15327885919, ZIP4.483.399 bytes/SHA256 `7e8f4df7dedd0ffb5cf6374528c279c03103c745a24f3899b5c7c67ee217ab42`; tar4.150.965 bytes/SHA256 `71808694746a93e95276791610435cd4b3d264de73f15a23376f8311b48a272b`. Todos2240 arquivos do manifesto conferidos por tamanho/hash; manifesto interno=externo, API/web mesmo SHA, fonte publicada limpa, sem banco/segredos/migrations. Recibo privado em `shared-artifacts/incoming/runtime-b61886c0-ci-46304815836/receive.receipt.private.json`. Verificação sequencial sem extrair ou executar o runtime; pasta0700/arquivos0600/O_EXCL, própria trava liberada. Pacotes439 e b238 preservados, zero arquivos C: ou builds na VPS. Artefato remoto expira02/12/2026 20:14UTC; cópia privada já está conferida.

**Cadastros e serviço reconfirmados em paralelo:** pacote `439802972c99e1ab254a0afd08c67e047c0560a3` permanece íntegro: ZIP4.445.770 bytes/tar4.113.486 bytes conferem com hashes do recibo, manifesto2239 arquivos/PUBLISHED_CLEAN/sem dados ou migrations. Reaproveitada prova do mesmo artefato, sem reconstrução ou transferência. HML https://hml-erp.cpaferroeaco.com.br respondeu saúde200/ok e versão API/web `a305a143883d497e5d54c996dd711d6ed674d19b`. Backup29,47.790.080 bytes, restoreVerified=true/externalVerified=false. Sem ack, deploy, grants ou carga. Cadastros segue primeira entrega independente da correção visual, após cópia externa exata/sucessor fresco e prechecks/retorno; Financeiro/histórico OFF. Login e rota funcional nova ainda não homologados.

**Contrato e próxima ação por frente:** Cursor recebeu #601/7261802977: usar adapter existente pedidos.titulos(id), valores oficiais em strings e chave pedido_id+parcela;404 não significa quitado e403/503 não autorizam zero. UI #601 continua7a108961, sem correção posterior do P1 de parcelas planejadas nesta rodada; não foi portada. Cursor distingue planejamento/título aberto/parcial/quitado/estorno/indisponível por contratos comprovados; Codex revisa novo SHA e integra hunks liberados. Eventos/estorno não podem ser inventados pelo resumo de saldo. Codex tem pacote b618 pronto para o gate HML e revisão independente. Dados: seguir os99 IDs cobertos no manifesto273 para provar UUID destino/unidade/Empresa/estado/vigência, sem inferir e preservando122 literais. Publicação automática HML permanece não comprovada enquanto proteção externa faltar.

Todas as execuções CI/cópia iniciadas nesta rodada terminaram. Checkpoint documental posterior não muda runtime/pacote ou exige repetir suítes estáveis; diffcheck remoto aplicável. Reservas/travas próprias liberadas após publicação, sem escritor persistente, novo agendamento ou recurso pago.

## 29/11/2026 — Leitura financeira do Pedido: correção de revogação em validação

**Pacote independente Codex:** rota existente GET /api/v1/pedidos/:id/titulos, sem endpoint, entidade ou sessão paralela. Contraprova com corpo real TypeScript transpilado nativamente em VM isolada e dependências sintéticas: permissão revogada durante SELECT ainda devolvia dados/HTTP200, apenas um RBAC e transação não marcada somente leitura. Correção mínima: SET TRANSACTION READ ONLY para visualizar, contexto capturado revalidado antes/depois da leitura e após RBAC final, wildcard global desabilitado. Mesma contraprova agora recusa403/sem dados, dois RBAC, somente leitura. POST faturar/baixar preservados; sem ativar Financeiro/HML ou executar SQL real. Isto é prova focal do fluxo, não login/PG real.

**Teste e CI:** novo server/tests/pedido-financeiro-http.test.ts reutiliza mountPedidoFinanceiroRoutes e Express, sem equivalente anterior para esta rota. Exercita HTTP real com middleware/DB/RBAC sintéticos: positivo/decimais/chave composta/no-store, revogação, troca de contexto durante leitura ou RBAC final, ausência de Auth, Grupo sem Empresa, negação, BYPASSRLS e títulos ausentes. Compilação sintática e contraprova em memória passaram; testes HTTP/checks completos e pacote remotos ficam pendentes da CI deste SHA. Não declarar terminal antes de conferir. Reservas: apenas rota/teste e hunks documentais Codex; UI permanece Cursor.

**Contrato entregue ao Cursor:** adapter existente pedidos.titulos(id) usa rota por Pedido/Empresa, Financeiro/contas_receber/visualizar; retorna pedido_id+parcela, vencimento, valor/valor_recebido/saldo como strings.404 não significa quitado;403/503 não autorizam zero. Parcela planejada/conta_receber_id não comprovam recebimento. Coordenação #601/7261802977. Correção UI do P1 #601/7261609695 continua sob Cursor, sem delta posterior a7a108961 nesta retomada.

Cadastros439/pacote b238 recebido/HMLa305 e gates externos permanecem conforme recibo abaixo, sem nova transferência, deploy, grant ou carga. Próximo: conferir CI e corrigir eventual achado; depois registrar resultado e pacote, mantendo cópia externa como requisito da troca HML.

## 29/11/2026 — Pacote geral b238 recebido; revisão incremental601 e HML reconfirmada

**Código recebido e verificado, não implantado:** pacote `b238313c36188a732c998e5a8034b66e535e2a20`, CI `46300016750` SUCCESS 5/5, artefato `15325657389`. ZIP 4.481.761 bytes/SHA-256 `66f6741689d5c8275fedfdfe7afab6eaf5904877cdb28e0b41b26950f4931f4a`; tar 4.149.328 bytes/SHA-256 `c4a9aeff1d6c4a6894d936c919e761a9b882159c9d32ebf1ced5be826392e218`. Todos os 2.240 arquivos do manifesto conferidos por tamanho/hash, manifesto interno igual ao externo, API/web no mesmo SHA, PUBLISHED_CLEAN, sem banco/segredos ou migrations executadas. Recibo privado: `shared-artifacts/incoming/runtime-b238313c-ci-46300016750/receive.receipt.private.json`. Diretório0700/arquivos0600/O_EXCL, somente a própria trava foi liberada. Nenhum arquivo C:, build na VPS, deploy ou SQL. Guard recusou inicialmente a suposição de manifesto na raiz do ZIP; diagnosticado o formato do GitHub e conferidos os três caminhos exatos, sem extração genérica ou relaxamento de hash. Estado anterior “não recebido” fica superado; história preservada.

**Serviço reconfirmado nesta rodada:** https://hml-erp.cpaferroeaco.com.br — GET /health HTTP200/status ok/ambiente hml, versão `a305a143883d497e5d54c996dd711d6ed674d19b`; /.well-known/erp-version.json HTTP200, API e web no mesmo a305. Não é prova de login ou aceite funcional dos novos pacotes. Backup atual `hml-20261129T063407Z-1e3ff97a`, 47.790.080 bytes, restoreVerified=true/externalVerified=false. Não autocertificar cópia externa nem criar destino por inferência. Cadastros439 permanece primeira entrega independente; publicar ao comprovar cópia exata/sucessor fresco e prechecks de destino, manifesto e retorno, aplicando apenas leitura restrita de Produtos aprovada. Financeiro/histórico OFF e produção final sob aceite.

**Delta601 posterior revisado:** HEAD `7a1089612fb6c825fa05cdb74dc46f7c50589c8b`, correção `46ad78856`; fonte anterior c457 já integrada. Positivo: FINALIZADO sem NF deixa Faturamento atual, não concluído falso. Resíduo P1 reproduzido com o corpo real de centralVendas360Flow.js em VM JS isolada e dados sintéticos: pedido FINALIZADO com NF e parcelas=[{numero_parcela:1,valor:100}], sem conta_receber_id/recebimento, retorna financeiro=concluido, hint de títulos/recebimentos vinculados, estadoOperacional=concluido e proximaAcao=null. Parcela planejada não comprova título ou baixa. Imports de política de permissão/data foram stubados; prova focal de função, não React nem navegador/API/PG. Não atribuir regressão nova: resíduo do mecanismo no hunk alterado. Achado e proposta de distinguir planejamento/título aberto/parcial/quitado por IDs/estado oficial publicados #601/7261609695. Cursor corrige na própria branch; novo delta NÃO portado. Teste novo de abertura Cadastros por regex é prova de fonte, não zero-consultas em rede. Sem reabrir P1 de sessão já encerrado.

**Fila executável:** Codex mantém pacote b238 privado pronto; aguarda correção do resíduo para aceite completo da jornada360, sem reconstruir runtime por Markdown. Cursor fornece novo SHA e contraprovas de parcela planejada/título aberto/parcial/quitado/ausência de dados; Codex revisa delta e porta somente trechos liberados com CI própria. Cadastros439 segue assim que proteção externa passar, sem esperar Dashboard. Preços: 99/500 IDs cobertos pelo manifesto histórico273 pinado; obter UUID destino e provas nativas de unidade/Empresa/estado/vigência, mantendo 401 fora da seleção como desconhecidos e 122 literais sem conversão. Sem nova carga ou fonte reescolhida. Publicação automática de pacote foi comprovada; publicação HML ainda não, pois gate externo permanece.

Checkpoint documental posterior: diffcheck remoto, sem nova versão de aplicação/CI repetida. Recebimento terminou, próprios locks/reservas liberados após publicar; sem recurso pago, agendamento novo ou executor permanente.

## 29/11/2026 — #601 integrada; CI e pacote geral concluídos

**Entrega de código:** `b238313c36188a732c998e5a8034b66e535e2a20`, nesta mesma branch. A liberação estava no corpo vigente da #601, seção “Recortes prontos para integrar imediatamente”; não é necessário aguardar outro comentário. Port de 42 arquivos `src/tests` por blob SHA exato de `c457e9f2`, conferido após publicação. Preservados backend/API/workflow e os headers Codex; nenhuma edição na branch Cursor ou merge de branch inteira. Árvores src/tests/server/scripts/.github/package*/base44 conferem com a fonte aprovada. Coordenação #601/7261140852, resultado terminal #601/7261260947.

**CI própria do composto:** [46300016750](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46300016750), SUCCESS nos cinco jobs. Frontend 3.098 PASS / 0 FAIL / 0 SKIP; foco SDK 3/3. Backend 717 testes, 684 PASS / 0 FAIL / 33 skips locais, foco 19/19; PostgreSQL obrigatório e composição passaram sem skips nos respectivos exercícios. Confirmados os marcadores de transporte adapter→HTTP→Auth→PG, Grupo/RLS/read-only e snapshot estável. Audit, lint, typecheck, build e diffcheck aplicáveis passaram. A montagem Dashboard→helper→SDK real→fetch sintético passou no composto; isto continua separado da prova funcional na HML.

**Pacote geral pronto, não implantado:** artefato `15325657389`, `hml-runtime-b238313c36188a732c998e5a8034b66e535e2a20`. ZIP 4.481.761 bytes, SHA-256 `66f6741689d5c8275fedfdfe7afab6eaf5904877cdb28e0b41b26950f4931f4a`, expira 02/12/2026 19:23 UTC. Job verificou manifesto/arquivos, API e web no mesmo SHA, PUBLISHED_CLEAN, sem banco/segredos, sem migrations executadas. Não recebido na VPS nesta rodada; não confundir o pacote geral com versão servida. Evidência sanitizada: docs/vps/evidence/2026-11-29-integracao-601-b238313c.md.

**Cadastros e gate real:** leitura privada atual confirmou backup `hml-20261129T063407Z-1e3ff97a`, 47.790.080 bytes, restoreVerified=true, externalVerified=false. Nenhum ack, grant, SQL, carga ou deploy executado. Cadastros `43980297` permanece primeira entrega independente do Dashboard. Próxima operação, quando cópia externa exata ou sucessor fresco passar: revalidar destino, manifesto, retorno, proteção, publicar API+web juntas e somente leitura restrita de Produtos aprovada; provar login, zero consultas antes do clique, busca/páginas/contextos/tardias e tempos. Financeiro e histórico OFF. Última versão servida comprovada continua `a305a143`, sem nova alegação de saúde/login nesta leitura de recibos.

**Dados independentes executados durante CI:** manifesto existente correto `incoming/base44-reference-0e56e20e/produtos-273.hml-candidate.private.json`. Pin coincide com access-proof e appliedManifestSha256 do relatório histórico. Dos 500 preços, 99 IDs de Produto estão nessa seleção e 401 fora; ausência não comprova inatividade. UUID destino comprovado=0, aptos operacionais=0. Relatório privado `price-product-selection-coverage.private.json`, 89.134 bytes, SHA-256 `a8d14569d327595db1a0d6001c82b160a41cef515bef48320c78b5185f0035ba`, fontes conferidas antes/depois, arquivo relido, trava própria ausente. Não executado runner/importador/SQL. Próximo: obter crosswalk UUID por procedência e provas nativas de unidade/Empresa/estado/vigência; os 122 preços seguem sem conversão aplicada.

**Retomada:** revisão cruzada do port solicitada ao Cursor; não é aceite global. Codex responde por integração/pacote/publicação, Cursor mantém evolução frontend na própria branch. Runtime b238 está fechado e CI terminal, sem operações CI pendentes desta rodada. Checkpoint documental posterior não muda o runtime nem exige reconstruir o pacote; reservas próprias liberadas após publicação. Sem arquivos C:, recurso pago ou execução permanente declarada.

## 29/11/2026 — Composição controlada601 em validação

**Liberação efetiva:** corpo vigente da601/c457e9f29da09c55be01b7c048313288acd6bdac, seção Recortes prontos para integrar imediatamente, libera Dashboard, Comercial360 eCadastros/seletores. Este sinal já basta; a espera anterior por outrocomentário fica superada. Coordenação601/7261140852. Codex assume port somente dos42pathssrc/tests dessaentrega, porblobSHA exato, semmerge/cópia debranch, semserver/src/api/workflow, preservando headersCodex ebranchCursor. Basec2d97a3a divergia da base11d33eee apenas emSTATUS/HANDOFF: nenhumruntimealheiosobrescrito.

**Validação prévia reutilizada:** fonte601c457e9f2/CI46296946523SUCCESS,3098frontendPASS eprovaDashboard→helper→SDKreal→transporte sintético; P1singletonencerrado. Agora SHAcomposto exige CIprópria (audit/test/lint/typecheck/build/diffcheck, backendPostgreSQL/composição/pacotegeral). Publicação destecommit inicia validação remota no workflowexistente; NÃO declararverde antesderesultadoterminal. Pacotegeral seráproduzido apenasapóschecksexigidos. Nenhumdeploy/SQL/grant/carga por esteport.

**Aceite e gates:** preservarGrupo limit0/offset0/meta, decimais, semfalsozero, sessão/contexto/revogação/tardias, lookupID/seletores efluxosexistentes. ProvaReact sintética nãoé navegador→API→PGHML. Cadastros439 segue primeiraentregaindependente dopacotenovo, condicionadaacópiaexternaexata dobackup/restauração/destino/retorno. HMLúltimaprovaa305a143, Financeiro/históricoOFF, Produtosleituraestrita sónaautorizaçãoexistente. ApósCIcomposta: registrarSHA/artifacto/hash, receberprivadamente seapto e revisar roteiroHML; produçãofinal sóapósaceite. Preçoscontinuamsemregraaplicada; relatórios/pins privados preservados.

## 29/11/2026 — Divisão explícita Cursor / Codex para entregas gerais na HML

**Diretriz vigente do proprietário:** Cursor implementa e melhora frontend/visual em branch própria. NoPR601 deve indicar SHA exato, paths/hunks de interface prontos/liberados, testes realmente executados e reservas remanescentes. Codex revisa esses trechos porSHA, integra ao backend canônico na mesma branch codex/casa-fechamento-hml-20261114, valida composição/checks/pacote completo e publica API+web juntas naVPS de teste quando os gates passarem. Nenhum agente edita a branch do outro; não portar branchinteira ou sobrescrever trabalho reservado. Coordenação direta601/7261116754, sem o proprietário copiar mensagens.

**Estado comprovado nesta retomada:** integração91a65147;601c457e9f2/base11d33eee. P1singleton já encerrado na revisão7260979188 e CI46296946523; reutilizar a prova montada existente. Ainda sem indicação posterior explícita dos hunks liberados para port. PróximaaçãoCursor: postar commit/trechos/testes/liberação; próximaaçãoCodex: conferir delta, portar apenasaprovados, conciliar headersCodex, preservarAPI/backend/contexto/RBAC/cancelamento, testarSHAcomposto e gerarpacotegeral. Não confundir revisão dirigida com aceiteglobal ou provaHML.

**Cadastros em paralelo:** publicar primeira entrega43980297/CI46138395801 assimque cópiaexterna exata dobackup usado estiverconfirmada e restauração/destino/hash/retorno aptos. NãoaguardarDashboard. Autorização contínua cobreAPI+webHML e leituraProdutos restrita járegistrada; Financeiro/históricoOFF, produçãofinal sóapósaceite. Revalidar saúde/login/mesmoSHA e rotaCadastros sobdemanda, buscas/páginas/contextos/tardias; falhaexigeretornoprevisto. Últimaversãoservidacomprovadaa305a143; nenhumdeploy ouackexternoinventado nesta atualização.

**Continuidade:** enquantohandoffoubackupexterno pendentes, Codex avança apenas pacotes independentes autorizados do plano/matriz e conciliação privada, preservandoID/código/estado/desconhecidos. Impactoprivado122preços jáconcluído abaixo, semregraaplicada. Cadaexecução registra responsável/dependência/prova/próximaação nos mesmosdocumentos. Estaentrega apenasdocumental, diffcheckremoto; semruntime/suíterepetida/novaautomação/promessa deexecução permanente. Reservasdocumentaisprópriasliberadas após publicação.

## 29/11/2026 — Fila vigente e impacto privado de precisão concluído

**Retomada:** instrução consolidada do proprietário recebida; AGENTS e seção vigente de publicaçãoHML doPLANO_GO_LIVE consultados. Integração3b591cdb,601c457e9f2 sem novoSHA/handoff após7260979188. Não repetir testes intactos nemeditar reservasCursor. Codexbackend/dados/integração/publicação; Cursorfrontend/visual. Backup externo bloqueia trocaHML, não código/revisão/conciliação. Nenhumruntime alterado nesta rodada.

**Entrega de dados executada:** relatório privado compara122valores>6casas em3cenários (HALF_EVEN,HALF_UP,truncamento),366linhas,20itens comresultado diferente entrecenários;378itens nãoafetados e78zeros deorigem preservados. Deltasporunidade/somasabsolutas/máximo e direção estão no relatório privado; somas assumem1unidade decadaitem e NÃO representam vendas/faturamento/impactocomercialreal. Este exige quantidades,unidadedopreço,Empresa/vigência/crosswalk comprovados. Nenhumaregra foi escolhida/aprovada/aplicada;0leituras/escritas debanco.3contraprovassintéticasPASS (empatepar,empateparacima,zero),arquivo relido eentradaintacta, própriatravaausente. Semnovoexport/transferência/dadoC/GitHub/build/CI.

**Recibo:** incoming/base44-price-reconciliation-20261129/price-precision-impact.private.json,66747bytes/SHA256287b285e6b19c64800c677fcf4eb26b8e049fd8f31a6072573018029bb68243e; recibo ao lado. Correção de transcrição pública: SHA correto doprice-precision-pairs.private.json é b3bab15f51656279eb979d0bf18a89c2dfeb8a991fe5eba7807b7cbd70b46e1e. O guard recusou o pin transcrito anterior antes de gravar; arquivo e recibo privados conferem, semmutação; usar este pin, históriaanteriorpreservada. Fontecontinua500paresTabela+Produto únicos/0duplicidades/conflitos,500revisão/0aptos. NãoherdarUnidade/Empresa doProduto ou promoverativoausente.

**Fila finita por responsável/dependência/aceite:**
- Cadastros/Codexpublicação: pacote43980297/CI46138395801 recebido; prontopara revalidação de manifesto/destino/retorno, bloqueado pela cópiaexterna exata do backup29 ou sucessorfresco restaurado. Quando comprovada, API+webjuntas e leituraProdutos estrita jáautorizadas; Financeiro/históricoOFF. Aceite navegador autenticado: zeroconsultasantesdoclique, códigonome/total/páginas/reabrir/GrupoCPA→CPA→3Z→Grupo, tardias, NovoClientesemsalvar e temposfrio/quente. Falha exige retorno previsto, não produção.
- Dashboard/Cursor→Codex: P1singleton encerrado porc457e9f2/CI46296946523 e montagemreal3098PASS jáconfirmados. Próximaoperação: handoffdos hunks601→portcontrolado na mesma integração→CIcomposta/pacotegeral; preservarSDK/backend d1 eheadersCodex. Aceiteintegrado posterior compara relatóriomesmoperíodo/escopo/cancelamento,201/200,Grupo limit0/offset0/meta, decimais/restrito/outroGrupo/revogação/tardias. Nãoigualar provaReact sintética à navegador→API→PGHML.
- Preços/Codexdados: impacto preparado; obterprovanativa de proprietáriodaTabela/unidadeespecífica/estado/vigência eUUIDdestinoporprocedência, sem reescolhercoorte. Regra deconversão122 sóapósaprovação específica;78zeros exigem regra deuso. Nãoexecutarcarga porcompatibilidade deescala.
- Comercial/Codexserviços/CursorUI: reutilizarmatrizvigente abaixo eIDs oficiais, confirmarparametrização aprovada porEmpresa (CC011 foraCPA), preparar transições/timeline faltantes nocontratoexistente. Aceitecadeiarevenda/Produção efinanceiroteste atéquitação emHML sócomgatesespecíficos; nadaativado nesta rodada.
- Fornecedores/Obras/recuperação: reutilizar789ensaios/manifestos efontesprivadas; resolverprocedência/escopo/acesso antesdelotesaptos. Históricobaixas semefeitooperacional; preservar17472Clientes/273Produtos/6Marcas/IDs/códigos. MódulosreferenciamCadastroscanônicos, semclones/seedsparacontagem.

HMLservida continuaa305a143/últimaprova; não alegar nova publicação. Runtimeaprovadod1/CI46287073940 permanece referência; pacote nãoédeploy. Checkpoint sódocumental [skip ci], diffcheckremoto obrigatório; reservasprópriasliberadas aopublicar. Semrecurso pago/novaautomação/pollingvazio ou promessa de execução permanente.

## 29/11/2026 — Aceite dirigido601 e precisão exata dos500 preços

**Revisão601 porSHA:** c457e9f29da09c55be01b7c048313288acd6bdac encerra oP1 específico55a5544e (singleton semgetScope). Fonte confere factory local ligada a readErpHttpSession, singleton global inalterado, contexto visual alinhado antes/depois, cancelamento/purga e erros sem fabricarzero. Novo teste montaDashboard→helper→SDKreal→fetchsintético semaggregateOverride nemstub desses módulos. LogCI46296946523/job141452975919 confirma testePASS e3098PASS/0FAIL/0SKIP; checksbackend/composiçãoSUCCESS noSHA. CasosEmpresa201, Grupo somente_resumo/limit0/offset0, zeroconfirmado, nulos503,403, restrito0fetch, CPA→3Z→CPA tardio e revogação cobertos. Revisão publicada601/7260979188, solicitando liberação explícita doshunks para port controlado na mesma integração; não copiar branch nem sobrescrever headersCodex/API/backend. É aceite desseP1, não aceiteglobal/HML ou prova navegador→API→PostgreSQL real.

**Mapeamento independente executado:** reusados5raws e pins dav2, conferidos antes/depois;500IDs e500paresTabela+Produto únicos,0gruposduplicados/0parescompreçosconflitantes. JSON numérico lido emdecimal exato sempassagemporfloat e literal preservado poritem no relatório. Escala compatível<=6:378; superior6:122 (13casas2,14casas13,15casas83,16casas23,17casas1).78zerosnativos,0negativos; zero dafonte não autoriza preço corrente. Nenhum arredondamento, fusão, seleção automática ou inferência devínculo.4asserts sintéticos passaram (escala/zero/duplicidade/conflito), resultados/bytes relidos e fontes intactas. Semnovaexportação, arquivosC, consulta ouescrita debanco.

**Recibo privado:** incoming/base44-price-reconciliation-20261129/price-precision-pairs.private.json,123075bytes/SHA256b3bab15f51656279eb979d0f18a89c2dfeb8a991fe5eba7807b7cbd70b466e1e; recibo price-precision-pairs.receipt.private.json. Complementa v2 semsobrescreverv1/v2/raws. Própria trava ausente. Escala compatível não equivale a aptidão:500 seguemrevisão/0aptos, Empresa/estado/unidade específica doPreço/EmpresaTabela/crosswalkUUID destino pendentes deprova. Não herdarEmpresa ouUnidade doProduto; preservar nativos, semarredondar122valores.

**Próximas ações concretas:** Cursorlibera hunks601→Codexporta apenas aprovados, testa composição eCIpróprias; enquantoisso Codexdados obtém prova nativa deproprietário/unidade e crosswalk porIDsorigem dos273Produtos preservados, semrenomearcódigos ou reescolhercoorte. Precisão122 permanecependência explícita atéregraaprovada, jamaisajustarcontrato silenciosamente. Cadastros439/publicaçãoHML continua autorizada condicionadaa cópiaexterna exatadobackup eprechecks/retorno; gateexterno nãoimpediu revisão/mapeamento. HMLa305a143 e runtimeaprovadod1/CI46287073940 preservados; Financeiro/históricosOFF. Semdeploy/carga/grants nestaentrega. Checkpoint documental [skip ci], diffcheckremoto; nenhuma novaversãoderuntime porMarkdown. Reservas/travas próprias liberadas ao publicar.

## 29/11/2026 — Reconciliação privada das referências de500 preços

**Executado sem carga:** os500 itens persistidos foram cruzados por identidade exata com871 Produtos,14 Unidades,2 Empresas e1 Tabela já extraídos. Pins dos arquivos de entrada conferidos; Produto/Tabela/Grupo/código literal correspondem500/500. Unidade exata de origem500/500 é candidata derivada doProduto, não prova da unidade do preço. Empresa candidata doProduto comprovada noGrupo226; ausente270; referência não comprovada4. Nenhuma dessas candidatas atribui Empresa ao item/tabela.

**Pendências verificadas:**378 preços cabem na escala máxima6;122 excedem6 casas e não foram arredondados. Todos500 continuam com Empresa/estado do item desconhecidos, unidade específica do preço não explícita, Empresa daTabela e crosswalk UUID do destino não comprovados. Aptos operacionais0/revisão500. CompartilharGrupo não comprova Empresa proprietária; ausência deativo não significa inatividade. Vigência inicial nativa preservada, fim ausente não inventado. Não alterar códigos dos273Produtos existentes para acompanhar mudanças na fonte.

**Recibo privado v2:** incoming/base44-price-reconciliation-20261129/price-reference-review-v2.private.json,408866bytes/SHA2565bc95bc7a917e1e663e26466623b4e62ed8555f495f0cb0c84da64704fd6bab0. receipt-v2.private.json e CURRENT.private.json apontam para esta versão. V1 preservada/superada: corrigido uso da chave nativa group_id emUnidade/Empresa; não usar seus falsos negativos dessas referências. Sem consulta ou escrita de banco, carregadofalse, própria trava ausente após execução. Dados reais somenteVPS privada, nenhum arquivoC/GitHub/build/CI.

**Fila e gates concretos:** Codexdados deve obter prova nativa deEmpresa proprietária daTabela e unidade doPreço, preservarativo desconhecido e produzir crosswalk exato para UUIDs do destino antes de manifesto de carga;122 preços exigem regra explícita de precisão, sem arredondamento tácito. Cursor mantém correção wiring601/55a5544e (singleton semgetScope); Codex revisa novoSHA e compõe após percurso real+negativos, sem repetir blob inalterado. Cadastros439 e runtime d1 recebidos permanecem prontos no alcance registrado; HML a305a143, backup29 restaurado mas cópiaexterna exata ainda não comprovada. Publicação autorizada continua condicionada aos gates, sem deploy nesta rodada. Produtos restritos leitura/Financeiro e históricosOFF preservados.

Checkpoint documental apenas, sem novo runtime ou repetição de suíte intacta: referência d1efa9b5/CI46287073940SUCCESS. Reserva documental própria liberada após publicação; nenhuma automação nova ou execução permanente declarada.

## 29/11/2026 — Extração privada de TabelaPrecoItem concluída500/500

**Entrega executada:** retomada exata deNextSkip100. Os4blocos pendentes (skip100/200/300/400,100cada) foram relidos na fonte autorizadaERPIntegra e seus hashes de registros coincidiram com os pins do plano privado original.400novos+100anteriores=500persistidos/500IDs únicos, remainingToPersist0. O primeiro bloco/plano e os campos/IDs/códigos/descrições originais foram preservados sem sobrescrita ou reescolha. Extração paginada não atômica, semClientes/User, sem nova transferência integral do legado.

**Recibo privado:** shared-artifacts/incoming/base44-tabelaprecoitem-20261129-b100-400/completion.receipt.private.json, com raws porbloco e pacote bruto400. Raw400273.480bytes/SHA2567d49d6366117fdb7e3530b33cc00f917850fa0232f4c76fa56e5e44a280e5274; transporte19.594bytes/SHA2560738673b974e9b4631c2b69fcfbce120c17fc4203d48925792340ef6082141af. Hashes de transporte, conteúdo e cada bloco conferidos; arquivos relidos iguais aos bytes de origem. Diretório0700/arquivos0600/O_EXCL, decoder existente reutilizado sem instalação, própria trava liberada e ausência confirmada. Dados reais somente naVPS privada, fora deGitHub/build/CI/C. O checkpoint anterior de400pendentes fica superado por esta conclusão; história preservada.

**Limite de aceitação:**500extraídos/persistidos/reconciliados por identidade e conteúdo NÃO significa500mapeados, ativos ou carregados noERP. Todos500vieram semEmpresa e semcampoativo; manter desconhecido/revisão, nunca presumir inatividade ou atribuirCPA/3Z. Próxima açãoCodexdados: conciliar referênciasProduto/Unidade/Tabela/Grupo/Empresa/vigência com fontes canônicas e importadores existentes, separar aptos de pendências, preparar manifesto/autorizações; sem promover preço histórico a corrente. Clientes17.472/Produtos273/Marcas6/ensaioFornecedores789 preservados. SemSQL, carga, grants, efeito financeiro ou deploy nesta entrega.

**Integração e publicação:** #601 permanece55a5544e, sem novoSHA após oP1 reproduzido nohelper ligado ao singleton semgetScope; contratoSDKd1 e contraprova já enviados aoCursor. CIverde desseSHA não comprova o caminho contornado poraggregateOverride; não integrar sem ligação real e negativos montados. Cursor conserva hunksUI e Codex revisa/compõe na mesma branch após correção. Nova conferênciaVPS confirmou API/weba305a143/hml e backup29restoreVerifiedtrue/externalVerifiedfalse. Cadastros439 e pacoted1járecebidos ficam preservados; publicarCadastros assimque provaexterna exata e demais gates aptos, sem nova autorização genérica. Este bloqueio não impediu500itens privados concluídos.

Checkpoint documental somente: diffcheck remoto aplicável, runtime inalterado (d1/CI46287073940 continua referência), sem repetir suíte íntegra ou gerar versão porMarkdown. Próximos: wiringCursor→revisão/port; vínculos de preço→manifesto apto; gateexterno→Cadastros; cadeiaComercial já mapeada abaixo→parametrização/aceiteHML. Reservas/travas próprias liberadas após publicação, sem automação nova ou promessa de execução permanente.

## 29/11/2026 — Revisão60155a5544e e primeiro bloco privado de itens de preço

**Revisão porSHA:** #601 avançou para55a5544e70fa27d757311da18df0c704dcdd81e4, basef0f4f38c. CI46292421771 e46292417072SUCCESS. Positivos reconhecidos: consumidor usa pedidos.list, Grupo limit0/meta, normalizador rejeita nulos e capcanônico200 introduzido. Não repetir os achados encerrados. NovoP1 reproduzido: helper importa singletonhttpApiClient=createHttpApiClient() semgetScope (default()=>({})); sessão válida lida no helper não vincula a factory. Corpos exatos de factory/helper executados emmemória com dependências sintéticas: SDK401AUTH_REQUIRED, helpernull, fetches0. Sem rede/tokenreal/arquivoC. Testes montados de resumo injetam aggregateOverride e não comprovam esse wiring. Correção mínima enviada diretamente à601: usar factory com getScope canônico no consumidor reservado, sem mudar singleton/default de todosos consumidores; testar helper→SDKreal→transporte sintético com Empresa/Grupo/201, negação/revogação e CPA→3Z→CPA. BranchCursor preservada, sem aceite global ou port silencioso. CIverde não substitui essa contraprova.

**Dados independentes executados:** fonte autorizadaTabelaPrecoItem:500registros emskip0/limit500 e página seguinte vazia emskip500,500IDs únicos. SemClientes/User. Todos500semEmpresa e sem campoativo: ausência é desconhecido, não inativo nem aptidão para venda. Preservar vínculos/códigos/literais e não inferirCPA/3Z/Unidade/vigência. Primeiro blocoRAW100 persistido e relido naVPS privada: shared-artifacts/incoming/base44-tabelaprecoitem-20261129-b000,69.395bytes/SHA2568f6a7478ec50419149b1eada71647d02e7ab357ba1f69352addde24d6020af25. Comprimido5.732bytes/SHA256079cefb0b18c12747c89b0e3f9594435933c8a810d3e556112e00cc5a40e3a42. Raw/comprimido/recibo/batch-plan privados0600/pasta0700, O_EXCL, sem sobrescrita, própria trava liberada. Decoder existente reutilizado, nada instalado. Fonte500 tem hash88b6b4cf29fc0e6aeccaf4b97052bd802159fb099bc9d6d6974a71f0c02e70b9; plano privado guarda pins dos5blocos100. NextSkip100/remainingToPersist400: NÃO declarar500persistidos ou carregados. Demais400 só capturados em memória nesta extração; próximo executor deve reler apenas bloco pendente e comparar pin antes de gravar, sem reescolha silenciosa. Não é snapshot atômico, mapa aprovado ou carga. Nenhum dado privado emGitHub/build/C.

**HML/gates:** nova leitura canônica confirmou backup hml-20261129T063407Z-1e3ff97a, restoreVerifiedtrue/externalVerifiedfalse; API/web continuam a305a143/ambientehml. Cadastros439 segue primeira entrega pronta no alcance registrado; pacote API/webd1 já recebido/conferido, sem implantação. Não executar grant/deploy/SQL/carga enquanto proteção externa aplicável não passar. Publicação API+webHML mantém autorização contínua, produçãofinal sócomaceite. Gateexterno não impediu revisão+extração privada desta rodada.

**Próximas operações executáveis:** Cursor corrige wiring55 e testes do consumidor; Codex revisa novoSHA/compõe na mesma integração após prova real. Codexdados continua blocos de preço100 pelos pins privados, sem promover estado ausente ou Empresa desconhecida; mapeamentoProduto/Unidade/Empresa/vigência ainda pendente. Cadastros publica assim que backupexterno atual comprovado e demais prechecks/retorno aptos; matriz de cadeiaComercial abaixo permanece fonte única. Sem polling vazio, nova automação ou escritor próprio persistente. Este checkpoint altera só documentos e recebe diffcheck remoto; runtime aprovado continua d1/CI46287073940, sem nova suíte ou versão de aplicação porMarkdown.

## 29/11/2026 — Pacote recebido e export bruto privado de Tabela de Preço

**Estado corrigido:** o pacote API/webd1efa9b5e47aa32017903551dde6adf51cc2d657, CI46287073940SUCCESS5/5, FOI recebido e conferido na área privada daVPS. ZIP4.453.453bytes/SHA25601e81dee43f3c71240b5ebe714a21b419c4ec18c35e34b4fdb6a3f2e155e4975; tar4.121.169bytes; manifesto externo/interno e2239arquivos conferidos por tamanho/SHA, API/webmesmoSHA/PUBLISHED_CLEAN/sem dados e segredos. Recibo privado existente emshared-artifacts/incoming/runtime-d1efa9b5-ci-46287073940. Trava própria liberada. É transferência de código, NÃO implantação. PacoteCadastros439 preservado para primeira entrega. HML confirmada API/weba305a143/healthOK, sem deploy/grant/DDL/carga; backup29restaurado ainda requer confirmação externa exata. O estado anterior “não recebido” fica superado por este recibo, sem apagar histórico. Checkpoint03798f3a teveCI46289229444SUCCESS5/5 e não gerou nova versão de runtime.

**Resultado de dados independente:** export bruto de1TabelaPreco do appERPIntegra autorizado, excluindoClientes, persistido emárea privadaVPS e relido com bytes idênticos.834bytes, SHA256dd8ba6d2b80992fbc55faa9a3dde46d64dff079d98b40d3413ef2c649628dadd na origem e destino; raw+recibo emshared-artifacts/incoming/base44-tabelapreco-20261129. Pasta0700/arquivos0600, sem sobrescrever, própria trava liberada. Todosos campos/IDs/código literal/estado/origem preservados. Primeira página já consultada foi reutilizada (1registro/limit100); página finalskip100 agora vazia. É extração paginada não atômica, NÃO snapshot transacional, export dos itens, mapeamento aprovado ou carga. Empresa ausente na fonte: manter revisão sem inferirCPA/3Z; Grupo/início de vigência nativos preservados, vigência final ausente não inventada. Nenhum registro privado noGitHub/build/CI/C. Itens de preço, Produto/Unidade/Empresa elegíveis e aplicação no destino permanecem pendentes de prova.

**Coordenação e próxima ação:** integração permanece na mesma branch; #601 continua925b52d9, sem novoSHA ou liberação dos arquivosCursor. Não repetir contraprovas estáveis nem portar branch inteira: Cursor corrige consumidor usando api.pedidos.listd1/Grupo/metadados/decimais, falsozero/null e cap200/201; Codex revisa o delta e compõe após negativos montados+CI. FluxoComercial e IDs/permissões/estados seguem a matriz existente abaixo, sem inventar conta/centro ou usarCC011 na vendaCPA. EntregaCadastros aguarda somente provas/gates específicos já descritos, não nova autorização genérica; produção final ainda depende de aceite. HD indisponível não autoriza retransferência integral ou substituição da coorte. Próxima fonte de preços: itens brutos persistidos com paginação/procedência e referências conciliadas, sem promover o cabeçalho a preço operacional. ResponsávelCodex pelos dados/backend/publicação; Cursor pelos hunksUI reservados.

Mudança de acompanhamento somente, sem runtime: validação documental remota e lease deHEAD; não repetir testes de aplicação intactos nem gerar pacote/deploy por atualização deMarkdown. Automação não reativada e nenhum escritor próprio mantido após fechamento.

## 29/11/2026 — Transporte aprovado, VPS retomada e revisão incremental601

**Código publicado e CI terminal:** d1efa9b5e47aa32017903551dde6adf51cc2d657, CI46287073940 SUCCESS5/5. Frontend3062/3062, focoSDK3/3; backend717total684PASS/0FAIL/33skipslocais, focoPedido19/19; PostgreSQL obrigatório sem skips, com PEDIDO_SUMMARY_ADAPTER_HTTP_AUTH_PG_VERIFIED, PEDIDO_GROUP_SUMMARY_AUTH_SCOPE_RLS_READONLY_VERIFIED e TENANT_READONLY_REPEATABLE_SNAPSHOT_VERIFIED. Audit/lint/typecheck/build/composição/R07B e pacote estrito passaram. O registro anterior de CI pendente fica superado por este resultado terminal; histórico preservado. Pacote15321045865/API+webd1, ZIP4.453.453bytes, SHA25601e81dee43f3c71240b5ebe714a21b419c4ec18c35e34b4fdb6a3f2e155e4975, expira02/12/2026 17:07UTC, ainda não recebido/implantado.

**Canal e gateHML:** TerminalWeb autorizado voltou após atualização pelo proprietário. Executado somente list do backup canônico: hml-20261129T063407Z-1e3ff97a,47.790.080bytes/26tabelas, restoreVerifiedtrue/externalVerifiedfalse. Não há confirmação externa que autorize a troca. Nada de ack, deploy, grant, DDL ou carga nesta retomada. Última versão efetivamente comprovada API/weba305a143; não confundir com SHA apenas publicado. PacoteCadastros439 já conferido na área privada permanece candidato prioritário; Financeiro/histórico OFF. Próxima operação de publicação: comprovar cópia externa exata do backup usado (ou sucessor fresco) pelo guard existente, revalidar manifesto/destino/retorno, aplicar somente leituraProdutos aprovada e trocar API/web juntas, então login/rota completa/zero-consulta-pré-clique/busca/paginação/Grupo→CPA→3Z→Grupo/tempos frio-quente. Sem alternativa externa comprovada, manter troca pronta sem criar destino ou certificar cópia por inferência.

**Revisão frontend925b52d9ca794ac37d033863cc446641e6d89fa7:** branchCursor preservada, baseb12 anterior ao SDKd1, port integral não aceito. O helper dashboardPedidoResumoClient faz fetch próprio, recusaGrupo e não usa o ciclo canônico de sessão/perfil do api.pedidos.list. Exigir consumidor do SDKd1 com período/exclusão explícitos e resumoGrupo limit0/offset0/meta.resumo; resposta tardia CPA→3Z→CPA e revogação devem ser testadas no componente montado. A flagdeamostra agora chega àUI, mas softLimit9999 continua sem provar completude de200/201. O lookup porID fora da página foi preservado; não reabrir esse positivo.

**Contraprova real focal:** função normalizePedidoResumoContract extraída literalmente do SHA925 foi executada em memória isolada, sem arquivoC/dado real. quantidade:null/valor_total:null/ticket_medio:null com estado confirmado/escopoempresa foi aceita como quantidade0/total0/ticket0, periodo:null e exclusãofalse. Falso zero oficial comprovado no normalizador; não é provaReact nemHML. Achado e correção requerida publicados diretamente na601: usar validação estrita do SDK antes da apresentação, manter decimais, não promover ausência a zero nem inventar natureza/período. Sessão A→B→A do novo helper ainda requer prova montada, sem alegação de reprodução nesta revisão estática.

**Fila finita vigente:** (1) Codex coordena gateexterno/entregaCadastros439; dependência=cópia externa verificada, aceite=API/webmesmoSHA e roteiro completo HML; (2) Cursor corrige consumidorDashboard/normalizador/cap200 e negativos montados, arquivosUI reservados, aceite=SDKd1+Grupo/exatidão/revogação+CI; (3) Codex revisa hunks corrigidos e compõe na mesma branch, preservando backend/RBAC/persistência; (4) Comercial: cadeia porIDs oficiais, Empresa/permissão/auditoria/idempotência e conta/CC aprovados porEmpresa, CC011 foraCPA até prova, teste integrado HML somente com parametrização apta; (5) Base44/legado excluiClientes, preserva17.472mestres/273Produtos/6Marcas/ensaio789Fornecedores, exports brutos privados e mapeamentos provados antes de carga; (6) deploy automático só concluído com execução real protegida e backup/retorno comprovados, produção final depende de aceite. Cada bloqueio libera itens independentes. Nenhum recurso pago, arquivo de tarefaC ou promessa de execução permanente. Reservas backend/SDK da entrega anterior liberadas; nesta retomada apenas hunks documentais próprios.

## 29/11/2026 — Grupo aprovado; contrato HTTP completo em validação

**Grupo concluído em004cdc6c548f97738ff76b5f35a817453111f605 / CI46286219169SUCCESS5/5.** Fonte anteriorb12 falhou na contraprova pelo motivo correto; foco19/19, frontend3059/3059/0skip, backend717total684PASS/0FAIL/33skipslocais, PGobrigatório26suítes143testes0skip. Marcadores PEDIDO_GROUP_BASELINE_COUNTERPROOF_VERIFIED, PEDIDO_GROUP_SUMMARY_AUTH_SCOPE_RLS_READONLY_VERIFIED e TENANT_READONLY_REPEATABLE_SNAPSHOT_VERIFIED presentes. Empacotamento e todososchecks passaram. Artefato15320605241 (API/web004),4.450.901bytes, ZIPsha2562b423f35f059574f070cf20ed2233462c1ba78ddfd7cd8068fa4ae08571fbb42. Não transferido/implantado naHML.

**Complemento coeso do transporte:** hunk existentepedidos.list emhttpApiClient.js agora preserva incluirResumo/periodoInicio/Fim/excluirCancelados e meta, rejeita opções inválidas/desconhecidas antesde chamar aAPI, e recusa resposta sem contrato completo emvezde fallback paraarray. Reutiliza readFornecedor (ciclo privado genérico já existente de leitura vinculada à sessão) e evento canônicoHTTP_CONTEXT_CHANGED/AbortSignal, com abort permanente da operação A→B→A e limpeza dos listeners. Não cria store, sessão, endpoint, módulo ou transporte de tokens paraworker. Preserva métodos deescrita e listagem legada sem filtros novos. Decimais seguem strings6casas; consistência de contagens/soma porEmpresa é validada sem arredondar no browser. Reporte com dados ausentes/inconsistentes=503; permissão negada preservada; contexto tardio=409. CI deste complemento ainda PENDENTE.

Contrato para o consumidorCursor, dentroda aplicação:
- Empresa: api.pedidos.list({incluirResumo:true,periodoInicio:'2040-01-01T00:00:00.000Z',periodoFim:'2040-02-01T00:00:00.000Z',excluirCancelados:true,limit:50,offset:0,signal}).
- Grupo: mesmo método comlimit:0/offset:0 e sessãoGrupo. meta.modo=somente_resumo; data[] significa página SUPRIMIDA explicitamente, nunca prova de zero. meta.total/meta.resumo.quantidade são o universo completo; meta.resumo.empresas declara a decomposição autorizada. Detalhe emEmpresa responsável, mantendo filtros eperíodo no drilldown.
- Não inferir faturamentoFiscal/saldo/títulos a partir dePedido; natureza=valor_de_pedidos. SDK não atribuiEmpresa nem busca todasas páginas para somar. Resposta ausente/incompatível não autoriza derivar indicador local.
- Novo teste no mesmo percursoPG restrito comprova adapter→HTTP→Supabase sintético validado→serviço→RLS, semescrita de negócio. Foco e contraprovas dafonte bruta preservam hashes/referências históricos. Testes sintéticos não equivalem a loginHML.

**RevisãoCursor:** f10e2432 temCI46144541734SUCCESS. IDsalvofora da página jápreservado, mas flagdeamostra continua comparando9999 contra capAPI200 (201elegíveis→200retornados ainda podeconfirmar parcial). Achado601/7259183519; semeditar branchCursor. Heurística deDATEmeia-noite precisa distinguir timestamp real, e sessão/perfil do seletor precisa de negativos montados. Consumidor/Dashboard ainda não integrado/homologado.

**HML e fila:** API/weba305a143, pacote439 íntegro epronto naVPS, backup29restaurado26tabelas masexternalVerifiedfalse. ConsoleWeb restabelecido; nenhuma implantação/grant/migration/carga. Codex Casa mantémbackend/integração; Cursor mantémfrontend. Gateexterno naEmpresa não paralisa código. Próximo: fecharCI deste transporte e receber sóo pacote final apto emárea privada → revisão/consumidor oficial → gateexterno/entregaCadastros439 → ciclo comercial comparametrização/alçadas porEmpresa → aceite. Reservas SDK601/7259242792 e backend594/7259002626/7259082769; zerofilesC e custos adicionais.

## 29/11/2026 — correção do caminho do harness de contraprova

0995783b/CI46285873762: typecheck backend e testes frontend passaram. A contraprova não chegou ao teste: job trabalha emserver, e gitarchive...server ficourelativo ao diretório errado. Corrigido apenas git-C$GITHUB_WORKSPACE para extração isolada da fonteb12c1b18. Não atribuir isso a falha de produto nem chamar a contraprova de aprovada antes de executar. Fonte de aplicação e negativos mantidos, sem relaxar guardas. CI corretiva pendente. HMLa305a143/pacote439/backup externo permanecem conforme precheck abaixo; nenhuma implantação.

## 29/11/2026 — Cadastros pronto para gate externo; resumo Grupo em validação remota

- **Versão efetiva na HML:** API/web a305a143883d497e5d54c996dd711d6ed674d19b, saúde OK pelo canal autorizado. Console Web restabelecido. Pacote439 conferido novamente (ZIP4.445.770bytes e tar4.113.486bytes, hashes idênticos ao recibo28/11;2239arquivos). Disponível na área privada existente, sem reinstalação/extrair em serviço. Nenhuma escrita de negócio/grant/migration/deploy nesta verificação.
- **Backup:** hml-20261129T063407Z-1e3ff97a,47.790.080bytes/26tabelas, restoreVerifiedtrue, externalVerifiedfalse. Folga27.713.908.736bytes. Procedimento privado existente aceita ack de cópia externa conferida; cópia no mesmo VPS/provedor ou recibo antigo não substitui essa prova. HD permanece Empresa e nada foi gravado noC:. Responsável externo deve conferir o backup atual pelo mecanismo existente; Codex não autocertifica cópia nem cria destino/credencial por inferência.
- **b12c1b18 encerrado:** CI46142286116 SUCCESS5/5; frontend3058/3058/0skip; backend681PASS/0FAIL/33skipslocais; PGobrigatório26suítes142testes0skip. Pacote API/web próprio verificado no CI (artefato15262990818), não recebido/implantado na VPS. Provas de201registros e LOGIN restrito reaproveitadas, sem repetir piloto ou transferência.
- **Pacote backend Grupo:** GET/api/v1/pedidos?incluir_resumo=true&limit=0&offset=0 + periodo_inicio/fim ISO comoffset. Resposta data[] apenas por modo explícito meta.modo=somente_resumo; total e meta.resumo de TODOS os pedidos elegíveis, porEmpresa e agregado, seis casas textuais, média pelo total/count. Nenhum documento é listado nesse modo; detalhe/paginação continuam porEmpresa nas rotas canônicas. Cliente/Empresa/filtros preservados, fim exclusivo, exclusão de cancelados explícita. PerfilEmpresa continua semGrupo, inclusive roleadmin.
- **Menor privilégio:** conjunto deEmpresas vem do resolvedor canônico Auth com principal/profile/Grupo revalidados, projeçãoid/group/status e capacidade privada capturada antes do envelopeTenant. Não enumeraEmpresas pela conexão de dados: RLS desta devolve0 noGrupo, o que não comprovaria escopo vazio. Dados são lidos porEmpresa em transação readonlyREPEATABLE READ, com RLS real, contexto local e mesma snapshot; perfil e conjunto autorizados revalidados fora da snapshot antes de responder. Capacidade ausente/falha/maisde100Empresas falha fechada, semtotalzero fabricado. Default de transação e consumidoresEmpresa preservados.
- **Testes preparados:** contraprova automática contra fonte publicadab12c1b18 no runner; foco positivo/negativo deGrupo, média ponderada201+2, caller congelado, inválidos, falta de capacidade, perfil restrito, outroGrupo, revogação e mudança deEmpresas. PostgreSQL real testa snapshot entreEmpresas e bloqueio de UPDATE apesar de privilégio, LOGIN restrito/Auth/HTTP/API canônica, Grupo comEmpresa vazia, negações e snapshot sem escrita de negócio. CI deste novo pacote PENDENTE; não declarar verde ou homologado antes do terminal.
- **Coordenação:** reserva594/7259002626 e7259082769. CursorPR601 está emf10e24326167d16e95105f387bd9b2ab2597fcb7; correções deamostraLimitada/valueId analisadas por delta, sem port/aceite global. Continua necessário consumir API oficial e provar limite real200 (não somente9999), sessão/contexto e negativos montados. Nenhuma branchCursor editada.

### Fila executável e transições do Comercial360 — reutilizar o existente

| Transição / registro oficial | Estrutura existente e permissão | Prova vigente / próxima ação |
|---|---|---|
| Cliente/Obra/Produto/Unidade/Preço/Condição → Orçamento | Cadastros canônicos, OrcamentoService e Orçamento porEmpresa; Comercial.orcamento.criar/editar | Referências e snapshots em CI/entradaHTTP isolada; navegadorHML depende da entregaCadastros. Não inferir Obra/Empresa/vigência nem duplicar masters. |
| Orçamento → Pedido | OrcamentoService/PedidoService.convert; converter-pedido + alçada/segregação | Conversão única, snapshots e reexecução já cobertos. Reaproveitar; ciclo com login real segue pendente. |
| Aprovação/alteração/cancelamento | políticas comercialDescontoAlcadaPolicy/comercialMargemAlcadaPolicy e PedidoService; aprovar/editar/cancelar/alterar-status | Não aprovar porrole/navegador; motivos e auditoria mantidos. Não reabrir pacote de motivo já concluído. |
| Pedido → Estoque/Produção/Expedição | Estados oficiaisPedido, ExpedicaoService e portas de efeitos existentes; permissões deação porEmpresa | ComposiçãoPG isolada comprovada não prova OP/estoque real/navegador. Completar contratos/parametrização das portas antes de revenda/produçãoHML; não inventar outro fluxo. |
| Pedido → faturamento/títulos | pedidoFinanceiroRoutes, IDs oficiais conta/centro e Comercial.pedido.faturar | Gate separado e flagHML permaneceOFF nesta primeira entrega; CC011 fora da vendaCPA sem prova. |
| Título → baixa parcial/quitação | mesma rota canônica /pedidos/:id/titulos/baixa; Financeiro e ação baixar | ProvaHTTP/clone anterior não substitui login real/saldo em nova sessão; exigir conta/centro aprovados porEmpresa e idempotência. |
| Histórico/linha do tempo/detalhe | Pedido.history, vínculos porID e telas oficiais, ClienteCentral360Service permissionado | Cursor coordena consumidor dos estados oficiais; histórico financeiro continuaOFF na entregaCadastros. FonteBase44/legado requer procedência, não seeds. |
| Grupo → consolidado e detalhe | resumo canônico deste pacote; detalhe permaneceEmpresa responsável | Fechar CI/revisão; Cursor liga KPI+drilldown com mesmos filtros, sem somar páginas ou confirmar zeros indisponíveis. |

Ordem finita: gate externo + entregaCadastros439 → resumoGrupo/revisão/consumidor → jornada integrada com alçadas e parametrização → reconciliação e lotes autorizados → aceite proprietário → promoção do mesmo pacote. Enquanto o gate externo aguarda, Codex fecha backend/revisão e Cursor frontend em branch própria. Zero recursos pagos, dados reais noGit/build ou arquivos da tarefa noC:.

## 28/11/2026 — CI do resumo aprovada; correção do arquivo CRLF no empacotamento

SHA75d294827df644fb4ad0334941f69bfa1954cf98 / CI46141576933: frontend3058PASS/0FAIL/0SKIP, lint/typecheck/build do job SUCCESS (não altera o baseline global); backend714 testes681PASS/0FAIL/33skips locais, typecheck/build/R07B SUCCESS; PostgreSQL obrigatório26 suítes142 testes0skip, com provas PEDIDO_SUMMARY_COMPLETE_201_EXACT_READONLY_VERIFIED e PEDIDO_SUMMARY_HTTP_RESTRICTED_LOGIN_VERIFIED. Composição e runtime nativo SUCCESS. Empacotamento bloqueou antes do build: checkout sujo somente em base44/functions/seedData/entry.ts. Blob2a9a7c18 contém317 CRLF, contrário à política*.ts text eol=lf; correção só CRLF→LF, sem alterar conteúdo do seed ou afrouxar guard clean/SHA. CI corretiva pendente até resultado terminal.

PR601/1f2436e634c93244b3aeb2ef367a443e2d9569b7 revisada estaticamente em601/7238875016: P1 Dashboard não transmite amostraLimitada e pode confirmar totais incompletos; P2 seletor faz fallback por nome para ID fora da página. Branch Cursor preservada; exigir contraprovas no componente real e consumo canônico antes de integrar. Orquestração Grupo e contratos financeiros permanecem pendentes, não zero fabricado.

HML continua API/weba305a143, sem deploy/carga/grants/DDL. Pacote439 já verificado na VPS preservado. Console Web ficou indisponível nesta retomada (Debugger unattached / controle nativo sem geometria); GitHub CI segue executor funcional. Novo pacote não será declarado transferido sem verificação efetiva. Ambiente GitHub hml sem segredos, única branch permitida e sem bypass; cópia externa atual de backup ainda não verificada. Base44 tem recibo privado de conferência, não export bruto persistido nem carga. Próximo: fechar pacote desta correção → revisão independente → consolidação Grupo/consumidor coordenado → gates externos e publicação geral autorizada. Zero arquivos da tarefa noC:.

## 28/11/2026 — fechamento remoto do resumo canônico de Pedidos

Base 4f0c48bd: CI46140471003 backend/typecheck/build/PostgreSQL/R07B e composição SUCCESS; frontend falhou nas comparações históricas do router pelo novo hunk. Correção registra somente bytes exatos desse hunk em organizacionalRemainder, mantendo todos os hashes históricos; contraprova lê fonte bruta e compara router439 completo, rejeitando omissão/repetição/alteração interna/externa. Detecção do pacote passa a incluir correções de testes (SHA final deve gerar pacote próprio). CI deste fechamento ainda pendente; não declarar verde antes do resultado terminal.

Ambiente GitHub hml criado: única branch codex/casa-fechamento-hml-20261114, nenhuma tag, bypass administrativo desativado, sem segredos/variáveis e sem deploy configurado. Pacote439 verificado privadamente na VPS; HML permanece API/web a305a143. Backup28/11 restaurado, cópia externa atual ainda não verificada. Nenhum deploy/DDL/grant/carga. Base44: recibo privado de conferência de500 itens/tabela com871 referências de produtos; não é export bruto persistido nem mapeamento no destino. Empresa dos500 itens ausente: manter pendente sem atribuição inferida.

Fila finita: fechar CI/pacote deste SHA → revisão independente do resumo por Empresa → consolidação Grupo com contextos autorizados e consumidor Dashboard coordenado → gates de cópia externa/credencial HML → publicação API/web conjunta autorizada. Financeiro/histórico seguem desativados nesta entrega. Sem arquivos da tarefa em C: ou mudanças em branches Cursor.

## Retomada remota e próximo contrato de backend (2026-11-28)

- Cadastros integrado em ea085c022d496abf885078e38b2faf62c4aa2eaa; CI46137666877 SUCCESS. Pacote geral API/web439802972c99e1ab254a0afd08c67e047c0560a3, CI46138395801 SUCCESS com cinco jobs, artifact15261490273. 2.239 arquivos/17.998.269 bytes; filesSha256 fd3275fc74344b26e5d4a03bee8fe507966636e88ab0db4be6bf69ed9d490c58. Recebido e conferido arquivo por arquivo SOMENTE na área privada da VPS: shared-artifacts/incoming/runtime-43980297-ci-46138395801. Tar4.113.486bytes, SHA256 f40c80a7eb03281e12328bc45c20da0db143c6a192ca8e0672ea7f86343c2154. Kit preservado, sem executar/extrair runtime em serviço.
- Primeira tentativa de pacote a1071ef4/CI46137811195 passou os quatro checks de aplicação, mas falhou no precheck sem distinguir HEAD/estado. Diagnóstico explícito adicionado sem relaxar guardas; a execução43980297 passou HEAD exato, checkout limpo e manifesto. Não atribuir a falha inicial a produto ou infraestrutura sem prova adicional. Job de empacotamento usa o script canônico no workflow existente; isso comprova BUILD/PACOTE remoto, não publicação automática HML.
- HML observada via canal privado e HTTP: API/web a305a143883d497e5d54c996dd711d6ed674d19b, Supabase e banco configurados, cerca de26GiB livres; operacional preservado. Backup28/11 hml-20261128T063415Z-d9a83aff lista47.790.080bytes/26tabelas/restoreVerifiedtrue/externalVerifiedfalse. Falta confirmação externa fresca pelo procedimento aprovado; não usar cópia antiga nem gravar backup noC:. Nenhum deploy, grant, flag, carga ou SQL de negócio nesta retomada. Financeiro/histórico não ativados.
- Backend independente assumido: metadado opcional na listagem CANÔNICA Pedido com incluir_resumo=true, periodo_inicio/fim ISO (fim exclusivo) e excluir_cancelados estrito. COUNT/SUM/AVG NUMERIC de6casas sobre TODO o filtro, antes deLIMIT, e página no MESMO statement/snapshot; predicado compartilhado. Não é faturamento fiscal nem saldo. API mantém sessão verificada/RBAC/Empresa/RLS; filtros desconhecidos/arrays/conflitantes não viram leitura ampla. Fonte em memória sem agregado responde indisponível, não0. Sem flag nova/rota paralela. Grupo consolidado e títulos/alertas financeiros seguem implementação própria, explicitamente NÃO concluídos.
- Testes do novo contrato preparados para runner Ubuntu: propagação/filtros inválidos/fonte ausente/revogação pós-leitura; SQL com201 pedidos acima da página, seis casas exatas, cancelamento, bordas de período, página vazia, outra Empresa, única leitura e snapshot sem escrita, tudo revertido. Entrada HTTP com LOGIN PG restrito reutiliza fixture e permissões existentes. CI desse novo SHA ainda PENDENTE, sem sucesso local alegado. Reservas594/7238503029 e7238572996; contrato comunicado ao Cursor599/7238399616.
- Base44 ERP Integra acessível por conector, sem Clientes consultados:1Grupo/2Empresas/1Tabela/500itens de preço distintos/871referências de Produtos. Na fonte,500itens têm tabela/produto/Grupo nativos correspondentes; Empresa ausente, tabela marcada compartilhar_grupo e vigência inicial/sem fim. Não inferir mapeamento aos273Produtos HML ou Empresa operacional. Obra não retornou entre schemas solicitados. Recibo privado de conferência em incoming/base44-price-review-20261128; export RAW ainda NÃO persistido/transferido (não confundir leitura em memória/recibo com export completo). SSH existente recusou autenticação após verificação de pin; canal WebConsole funciona. Nenhuma chave/permissão alterada.
- Executor: GitHub Git/CI Ubuntu e ConsoleWeb existente; Codespace bloqueado por franquia/orçamento, sem cobrança nova. Zero arquivos da tarefa noC:, sem builds/testes pesados naVPS, sem alterar branch/WIP Cursor. Próxima ação: fechar CI e pacote do contrato Pedido, depois consolidar Grupo autorizado e adaptar Dashboard/Relatório ao mesmo filtro; retomar publicação439 somente com gates externos válidos. Cargas789Fornecedores/Obras/Preços conservam aprovações próprias e fontes privadas.

## Pacote geral remoto no CI existente (2026-11-28)

- Integracao ea085c022d496abf885078e38b2faf62c4aa2eaa publicada; CI46137666877 em execucao no momento deste registro. Estendida a reserva594/7238254303 para um job de empacotamento no workflow erp-runtime-ci EXISTENTE. Nao nova automacao/servidor ou checkout local.
- Job hml-runtime-package restrito a push na branch de integracao, depois dos quatro jobs obrigatorios; detecta runtime/config de build, exige HEAD exato/checkout limpo/publicado e usa package-hml-runtime.mjs sem --validation. API/web do mesmo SHA, manifesto conferido byte a byte e marcador de versao; tar e SHA256 em artifact somente de CODIGO, retencao3dias. Dados reais/configs privadas/backups/credenciais nao entram. A execucao real deste job ainda PENDENTE; nao declarar entrega ou publicacao automatica comprovada antes do resultado.
- Publicacao HML continua separada: nao ha credencial de HML nem comando de deploy no job. Precisam canal privado/destino atual/backup fresco restaurado/copiaexterna/retorno e delta restritoProdutos; Financeiro/historico permanecem desativados. Sem build naVPS e zero arquivos da tarefa noC:.
- Proxima acao: verificar todos os checks e o artifact deste SHA; registrar bytes/SHA/filesSha256 reais. Depois, disponibilizar pelo canal remoto autorizado sem downloadCasa. Se externo exigirHD ausente, preservar pacote remoto e avancar contratoBackendDashboard com Cursor, sem publicar ou usar recibo antigo como backup fresco.

## Integracao remota de Cadastros e gates HML (2026-11-28)

- Responsavel CodexCasa; base230e00a2, fonte validada0110cd9e/CI46050866174SUCCESS. Integrados exatamente sete blobs de runtime/testes da candidata; ambos historicos documentais e ancestrais Git preservados. Cursor continua em branch separada. Reservas594/7238237643 e599/7238237821. CI obrigatoria do novo SHA ainda PENDENTE; nenhuma publicacao ou novo acesso inferido das provas anteriores.
- Executor: objetos Git no GitHub e runner Ubuntu do workflow erp-runtime-ci existente. Codespace existente bloqueado por franquia/orcamento apos login; nao aumentada cobranca. Nenhum checkout/build/teste/log/pacote da tarefa criado noC:. Nao se presume checkout remoto interativo disponivel. Sem force/reset ou alteracao de WIP/branch alheios.
- Reuso: total filtrado/hasMore de Clientes, fachada HTTP dedicada preservando AbortSignal nativo e espera do contexto; carregamento apos clique/AcoesRapidas/GrupoCPA-CPA-3Z permanecem contratos da candidata ensaiada. Hashes/goldens nao rebaselineados. HML ultima comprovadaa305a143, ainda nao alterada nesta retomada.
- Proxima acao: concluir todos checks do SHA integrado e preparar pacote geral API/web pelo procedimento existente em executor remoto apto. Publicar somente apos identidade/backup fresco restauravel/copiaexterna/retorno e delta restrito leituraProdutos comprovados; Financeiro/historico desativados. HD ficou naEmpresa: nao substituir ACK por recibo antigo nem copiarbackup paraC:. Se faltar externo, registrar artefato exato via canalprivado e avancar backendDashboard/Base44semClientes conforme fila autorizada.

## Estado atual e próxima ação (2026-11-27)

- **Cadastros integrado passou no clone:** `0110cd9e`, [CI Ubuntu](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46050866174) e [build web](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46050972547) verdes; SHA-256 da web conferido no D: e na VM. Chrome com login sintético: Clientes na CPA e 3Z (15.972, duas páginas, busca por código e nome, total filtrado 1 e próxima desativada); Produtos carregou CPA → 3Z, 273 e duas páginas na 3Z. Grupo sem chamadas de Clientes/Produtos até escolher entidade; Novo Cliente em Ações Rápidas abriu sem salvar. Permissões temporárias revertidas e PostgreSQL isolado parado.
- **Próxima ação: integração de entrega e proteção da HML.** O SHA acima está na branch exclusiva de CI, sem promoção. Integrar pelo fluxo de entrega, rodar CI do SHA final e conferir pacote completo API/web, backup fresco restaurado, cópia externa, retorno e condições de leitura de Produtos já aprovadas antes de publicar. HML segue em `a305a143`. Cache frio/quente em condições controladas e confirmação com login real ainda pendentes.

- **Aceite integrado bloqueado, HML em `a305a143`.** Candidata `b9043336`: [CI verde](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46049055528), [web Ubuntu](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46049168454) conferida no D: e na VM. Chrome autenticado no clone: zero consultas iniciais de Clientes/Produtos; na 3Z, abrir Clientes mostrou erro. A captura registrou somente duas respostas HTTP 200 de contagem (15.972), sem GET de listagem paginada. Permissões temporárias revertidas e PostgreSQL do clone desligado.
- **Próxima ação:** capturar código de erro sanitizado antes do envio da lista com a fachada HTTP real, reproduzir em regressão e corrigir sem aumentar acesso. Não promover `b9043336`; a CI não substitui a prova do navegador.

- **Causa do bloqueio no Chrome isolada:** no SHA `b9043336`, o wrapper do Layout sanitizava o `AbortSignal` passado como dado e o navegador rejeitava o fetch antes do GET. A correção usa a fachada de leitura HTTP dedicada, sem passar pelo wrapper genérico e sem alterar RBAC, filtros, cancelamento ou demais consumidores. Testes focados (incluindo Chrome e transporte com sinal nativo) passaram. Aguardar CI e repetir o aceite autenticado no clone. Sem deploy; HML mantém `a305a143`.

- **Typecheck de Cadastros:** a suíte do frontend passou em `571a1db0`, mas o typecheck apontou TS2741 porque `filterPage` ficou obrigatório para outras entidades. O contrato revisado declara a página somente em Cliente, sem mudança de runtime; 66 testes focados passaram. Revalidar no Ubuntu pelo novo SHA antes de empacotar ou testar o clone. HML mantida em `a305a143`.

- **Correção do gate de Cadastros:** a CI de Clientes identificou três verificações históricas da fachada que não descontavam o novo trecho exato de paginação. O guarda comum agora usa o recorte já auditado, sem mudar hashes ou tolerar edições fora dele. Os 27 testes afetados passaram localmente. Aguardar a CI da revisão corrigida e gerar a web desse SHA, não da candidata anterior. HML permanece em `a305a143`.

- **Candidata integrada, somente CI:** total filtrado de Clientes e espera de contexto de Produtos/Clientes consolidados na grade existente. 81 testes locais focados passaram, incluindo Chrome protegido, abertura sob demanda, Ações Rápidas, paginação, zero, erro e troca de empresa. Próximo passo: CI do SHA integrado, build Ubuntu e aceite no clone restaurado. HML segue em `a305a143`, sem merge ou deploy.

- **Total filtrado de Clientes corrigido em candidata de validação:** a grade HTTP usa total e hasMore da própria página; a contagem geral e os consumidores de array foram preservados. Requisição cancelável e vinculada à sessão/empresa; zero e falha aparecem separados. 80 testes focados passaram, incluindo Chrome protegido. Aguardar CI Ubuntu e revalidar com base restaurada antes de integrar. Sem deploy; HML mantém `a305a143`.

- **Causa do total de Clientes identificada:** `GET /api/v1/clientes` devolve a página, mas `httpApiClient.filter` e a ponte `entityListSorted` preservam só o array. O rodapé usa a contagem geral de `useEntityCounts`. Próximo lote: levar total filtrado e hasMore da mesma resposta à grade HTTP de Clientes, mantendo a contagem geral separada e o contrato de array dos demais consumidores. Testar busca, zero, erro e troca de contexto. Sem alteração de acesso, escrita ou deploy.

- **Clientes no Chrome isolado:** predicado da política de leitura e RLS forçada conferidos contra a HML; somente SELECT de Clientes reproduzido temporariamente no clone. Grupo, CPA e 3Z mostraram 15.972 clientes e duas páginas. Busca por código e nome passou no Grupo; na 3Z, após busca por código, a grade mostrou 1 registro, mas manteve 15.972 como total. Primeira abertura CPA/3Z ~3,4/~3,2 s, reabertura 3Z ~0,8 s (tempos de interface, não benchmark controlado de cache). Revogação e parada do banco comprovadas.
- **Próxima ação:** separar total filtrado de total geral no rodapé de Clientes e validar busca por nome em CPA/3Z antes de fechar o aceite. Sem novas permissões ou deploy; HML mantida em `a305a143`.

- **Ações Rápidas passou no clone:** menu Novo → Novo Cliente abriu Dados Gerais, sem salvar. Clientes habilitou depois da hidratação, mas a lista retornou HTTP 500 `INTERNAL_ERROR`; PostgreSQL do clone registrou `42501` na tabela `clientes`. Retorno de permissões temporárias e parada do banco isolado confirmados.
- **Próxima ação:** reconciliar somente no clone a ACL atual da HML antes de retestar Clientes e medir cache. Em transação somente leitura, a HML `a305a143` confirmou SELECT em clientes, grupos_produto, marcas, setores_atividade e unidades_medida, com RLS forçada; Produtos permanece sem SELECT após rollback. Comparar também políticas e acesso de escopo, sem ampliar o papel da HML. Nenhum deploy ou escrita na HML.

- **Produtos passou no navegador do clone** com login sintético e web do SHA `1c804a15` ([build Ubuntu](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46045236632)). Grupo → CPA → 3Z → Grupo; duas páginas e 273 registros na CPA e 3Z. A troca mostrou contexto pendente, voltou à página 1 e teve HTTP 200 nas duas páginas da 3Z. Na 3Z, busca por código e descrição (~0,8 s) e reabertura passaram. Captura até a abertura da rota: zero chamadas de listagem de Clientes/Produtos. O ensaio foi encerrado com reversão das permissões temporárias e parada do banco isolado.
- **Próxima ação:** completar aceite de Clientes e Ações Rápidas, medir caches e distinguir negativas de tabelas auxiliares (`42501` no clone restrito) da consulta de Produtos. Não ampliar grants. Fazer integração e conferir CI do SHA final antes de revalidar backup, retorno e publicação autorizada. HML continua em `a305a143`; não houve merge nem deploy da branch de validação.

- **Produtos: CI e API no clone aprovadas; navegador pendente.** O SHA `1c804a15` passou nos quatro jobs da [CI Ubuntu](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46042339091) e no ensaio HTTP com PostgreSQL 16 restaurado e papel restrito na VM privada do D:. Grupo e as duas empresas: 273 produtos, duas páginas distintas, busca por código e descrição. Primeira página 409–536 ms; busca por descrição 324–557 ms. Escopo alheio rejeitado; permissões temporárias revertidas e banco do ensaio desligado.
- **Em serviço: `a305a143`, sem publicação nova.** Próximo passo: usar o checkout isolado `produtos-contexto-1c804a15` na VM e abrir a aplicação com login sintético pelo Chrome protegido no Windows, via túnel local. Capturar troca CPA/3Z e rede antes e depois do clique. O ensaio HTTP não reproduziu nem explicou o defeito da interface em HML. A branch de validação permanece sem merge.

- **Triagem posterior (somente leitura):** logs do proxy preservado de `3f06be54` registram seis `200` em Produtos, um `499` na segunda página (cliente encerrou a requisição) e nenhum `403` ou `5xx` nessa rota. Houve 218 respostas `200` de sessão. Os logs não identificam a empresa de cada resposta; não comprovam erro de ACL nem aceite da 3Z. Próximo teste no clone: correlacionar troca de contexto, revalidação de sessão, requisição e renderização até estabilizar, sem ampliar acesso. HML mantida em `a305a143`.

- **Em serviço: `a305a143`.** O aceite autenticado de `3f06be54` mostrou Produtos com 273 registros e duas páginas na CPA e no Grupo CPA. Na 3Z, o contexto mudou, mas a contagem e a grade ficaram indisponíveis mesmo após reabrir. Retorno conjunto de API/web e verificação da ACL anterior concluídos. Backup fresco `hml-20261127T171525Z-4eb7dd48` restaurado e cópia externa conferida. Sem cargas ou alteração operacional.
- **Próxima ação:** reproduzir a falha na 3Z no clone, capturar status e código sanitizado da API e conferir contexto e leitura efetiva; não ampliar permissões. Antes da próxima troca, completar a captura de rede desde a abertura da rota e o aceite de busca e paginação em Clientes e Produtos. Deploy automático ainda sem prova de entrega.

- **Em serviço após novo retorno:** `a305a143`, API/web no mesmo SHA e readiness 200. Em `3f06be54`, a janela anônima autenticou e Clientes abriu na CPA com 15.972 registros. Expandir Produtos não disparou listagem, mas o botão Abrir ainda estava desabilitado na observação imediata. Retorno de runtime e SELECT/policy confirmado. Na versão anterior, o botão abriu para interação após hidratar o contexto. Isso não comprova regressão sustentada na candidata.
- **Próximo aceite:** preparar a janela autenticada e medir hidratação antes de declarar perda de contexto. Revalidar backup antes da troca; aguardar estabilização do bloco, verificar lista de Produtos na CPA, no Grupo e na 3Z e registrar busca/pagina sem salvar. Não mudar RBAC com base no estado inicial.

- **Em serviço agora:** API/web `3f06be54` na HML com leitura restrita de Produtos, sem escrita. Proprietario confirmou login em janela anonima na versao anterior; nova troca executada apos backup `398b3d0b` restaurado em 26 tabelas, copia externa e ACK. Readiness e protecao anonima passaram; aceite autenticado da nova versao segue pendente. Testar Cadastros em Grupo/CPA/3Z, Clientes e Produtos, sem salvar. Retorno `a305a143` preservado.

- **Em serviço:** API e web da HML voltaram juntas a `a305a143`, com readiness HTTP 200 e consulta anônima protegida. A API e a web de `3f06be54` chegaram a servir juntas após corrigir o entrypoint do Nginx, mas o aceite foi bloqueado pelo erro de cota ao gravar a sessão no Chrome existente. Reversão do SELECT/policy de Produtos conferida. Não houve carga, acesso ao operacional ou limpeza do navegador.
- **Próxima ação:** reproduzir login em um perfil limpo ou diagnosticar a cota do perfil autorizado sem olhar tokens nem apagar dados. Não presumir regressão da candidata até comparar as versões. Só retomar a troca depois do gate de backup e da preparação da prova autenticada. [CI verde](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46031839533) e [pacote Ubuntu](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46033811599) de `3f06be54` preservados.

- **Cadastros, validação corrigida:** `d8d3c38f`, [CI Ubuntu 46029813435](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46029813435). A CI anterior falhou somente no fixture de perfil que avaliava a expressão real sem `produtoHttp`. Corrigido o contexto sintético; 64 testes de contrato e 44 regressões focadas passaram. Sem mudança de runtime neste fix. Aguardar suíte, lint, tipos e build do SHA corrigido. Em serviço: HML `a305a143`, sem ajuste de acesso novo.

- **Cadastros em CI Ubuntu:** autorização específica para validação em branch separada, sem merge, deploy ou escrita na HML, permanece válida até ordem do proprietário. Candidata `a5306262c7e165f7b09072db2f61a351f227f1b3`, [CI 46028600217](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46028600217): A1 e Expedição/Comercial verdes; frontend e backend pendentes na conferência. HML continua em `a305a143`; conferir o resultado de todos os jobs antes da integração e do gate de publicação.
- **Pré-publicação:** SHA do backup de referência no HD, pacote de retorno e SQLs de aplicação/reversão de Produtos reconferidos. Isso não substitui verificar frescor e restauração antes da intervenção. Dashboard: links de vendas/ticket para o relatório com período, 17 testes focados, ainda em WIP separado sem fonte agregada homologada.

- **Bloqueio atual de Cadastros:** a VM privada está desligada, com disco de trabalho preservado. Chrome protegido em TCG não renderizou nem página mínima em 75 s; a execução já negativa teve log arquivado antes do desligamento. A sonda q35/WHPX sem disco iniciou Linux em menos de 2 s, mas o executor bloqueou por política a partida com o disco de trabalho. Retomar por um executor autorizado e capaz, sem abrir o WSL instalado em C: nem alterar o sandbox.
- **Dashboard:** 16 testes focados passaram, incluindo ticket médio sem cancelamentos ou pedidos fora do período. Os pedidos ainda vêm de listagem limitada sem prova de completude; falta agregação oficial e comparação com o relatório. WIP separado, sem publicação.

- **Em serviço:** HML API/web em `a305a143`. Candidata de Cadastros em WIP; nenhum SELECT/policy novo aplicado. A suíte corrigida na VM Linux registrou timeout no teste de abertura no Chrome protegido; cinco comparações históricas passaram em teste focado. Não publicar sem checks completos e CI do SHA exato.
- **Próxima ação:** terminar a coleta da suíte atual, resolver o gate de navegador sem desativar o sandbox e validar o SHA de código. Em seguida, revalidar o backup restaurável, a cópia externa e o retorno; aplicar somente a leitura de Produtos já autorizada e publicar API/web juntas na HML.
- **Publicação automática:** diretriz canônica no `PLANO_GO_LIVE.md` desde `59ecc16d`. Ainda não implantada nem comprovada. Após Cadastros, integrar ao CI existente e provar uma execução em HML. VPS final somente após aceite; cargas e acessos seguem gates separados.
- **Confirmação da rodada:** `d0e15fe6` publicado, WIP preservado. Pode testar a versão anterior no endereço atual da HML; não anunciar a nova grade nem o aceite de zero consultas antes do clique até a publicação comprovada. A suíte corrigida continua coletando regressões; o timeout de abertura no Chrome Linux já impede o aceite dessa execução.

## CPA3: candidata de Cadastros pronta para decisao (2026-11-27)

- Validacao da candidata apos 13e33979: Chrome 158 instalado na VM privada do D: com sandbox padrao. Tres provas de navegador da VM canceladas por timeout; prova focada no Chrome Windows passou, inclusive resposta CPA tardia descartada apos trocar para 3Z. Na suite integrada, quatro comparacoes historicas tambem falharam pelo delta de Catalogo. Projecao exata corrigida no WIP, preservando as verificacoes ancestrais; 79 testes focados passaram. Ainda falta reexecutar a suite no snapshot corrigido e confirmar CI do SHA de codigo. Sem SELECT, publicacao ou carga.

- Proprietario aprovou o delta ensaiado de leitura de Produtos somente na HML: SELECT e uma policy para o papel da API, restritos ao Grupo e Empresas autorizadas, sem escrita. Aplicar somente apos CI do SHA exato, revalidacao de destino, backup restauravel com copia externa e retorno. Nenhuma aplicacao registrada nesta aprovacao.

- Produtos: catalogo HML confirmado em leitura com o principal da API: RLS forcada, zero policies, sem SELECT e sem BYPASSRLS. Backup restaurado: 273 ativos do Grupo. Ensaio HTTP isolado com Auth sintetico e papel restrito: 273 no Grupo e nas duas Empresas, duas paginas distintas e busca por codigo, empresa incompatível negada. Delta SELECT/policy aplicado e revertido no clone, sem alterar HML. Codigo de Cadastros ainda em validacao, sem publicacao.

- Aceite posterior: troca CPA/3Z, busca e paginacao de Clientes passaram na interface autenticada. A captura de rede encontrou GET de Clientes com limite 500 na abertura sem entidade. Reversao conjunta executada; HML voltou a `a305a143`, conferida pela API, HTML e readiness. Bloqueada republicacao de `c2dcf435` ate corrigir o disparador global e provar a rota completa.

- Publicada na VPS de teste sob a autorizacao registrada. API e web servem `c2dcf43536e12e1abbad1db379056d00af49944c`; readiness e rota de login HTTP 200, sessao anonima 401. Primeira tentativa voltou automaticamente a `a305a143` por falha de inicializacao do Nginx; segunda passou com as mesmas capacidades do Nginx anterior. Retorno preservado. Aceite autenticado CPA/3Z pendente. Sem DDL, grants, cargas ou operacional.

- API/web `c2dcf43536e12e1abbad1db379056d00af49944c`, CI 45882138846 verde. Tar de 20.336.640 bytes, SHA-256 `bb6c26a6884547f3ab5d31d192b3bd6424aca542c9260f249d947d7ce9e723cf`, 2.239 arquivos conferidos contra o manifesto; copia no HD externo verificada.
- Backup de referencia conferido no HD e restaurado em PostgreSQL isolado, com 26 tabelas. Ensaio API/web sem banco: `a305a143 -> c2dcf435 -> a305a143` passou. HML permanece em `a305a143`. Publicacao e aceite autenticado pendentes; sem DDL, grants, cargas ou operacional.

## CPA3: Dashboard Base44 e fila de entregas (2026-11-26)

- Checkout remoto isolado do ERP `ce45d710` e referencia ERP Integra `b0586b8`, sem reutilizar ou sobrescrever WIP remoto de Fornecedores. Testes focados do Dashboard e do escopo Comercial: 18/18. Inventariados Header, faixa de KPI, alertas, resumo e hooks. A referencia tambem usa amostras limitadas; nao copiar essas amostras como totais.
- Primeiro recorte do Dashboard na rota existente: adaptar composicao e reaproveitar filtros/atalhos; Clientes e Produtos usam o contrato de contagem de Cadastros com escopo e permissoes. Indicadores operacionais exigem fonte agregada por Empresa e periodo; ausencia ou proibicao nao e zero. Excluir Clientes de novos exports Base44 e preservar os 273 Produtos conciliados. Sem deploy, carga ou alteracao do Dashboard servido.

## CPA3: entrega geral de Cadastros em HML (2026-11-26)

- Preflight somente leitura: `/cadastros` responde HTTP 200; meta da API e HTML conferido contra recibo mantem `a305a143`. Candidata completa `a470accb` r2, CI 45680437810 SUCCESS, tar SHA-256 `06d13aabfdf4b013af7145c4ded892a7a67b027a66d2d053b26f73d87705a627`. Backup de referencia `c33c96f4` restaurado no WSL, 17.472 clientes e copia externa conferida. VPS com 28 GiB livres. Sem autorizacao especifica de troca, deploy nao executado; renovar backup/ACK antes da janela.
- Diferencial HD/VPS: oito arquivos (84.925 bytes) de dependencias de classes, pendencias da primeira revisao, qualificacao de duplicatas e campos prioritarios ja coincidem por SHA-256. Nenhuma retransmissao. Base44 ERP Integra acessivel por conector: cinco schemas consultados presentes (Fornecedor, Produto, GrupoProduto, Empresa e SetorAtividade); ClienteEmpresa nao retornado. Schema nao comprova registros nem vinculos; nenhum export novo ou escrita.

## CPA3: reversao respeitada na consulta historica (2026-11-26)

- Policy de auditoria restaurada do backup c33c96f4: com papel nominal da aplicacao reproduzido NOLOGIN/NOBYPASSRLS e INSERT ja observado na HML, a RLS ficou ativa e aceitou quatro sondas (create/inactivate nas duas Empresas), sem policy nova. Rollback deixou zero eventos da sonda. Recibo privado bd631ae3; nao prova RBAC HTTP vivo nem autoriza escrita.

- Preflight HML com papel restrito em READ ONLY: ja existe chave unica valida em empresas(id,group_id), suficiente para FK do historico sem novo indice. A tabela historica segue ausente; INSERT de auditoria existe com RLS ativa, sem ensaio de escrita na policy efetiva. Recibo privado c86aba11. CI de e11919bc ainda sem execucao retornada pelo GitHub.

- Teste HTTP sintetico em PGlite usa middleware Supabase com provedor simulado, PostgresRbacGuard e RLS forcada com papel sem BYPASS. Token invalido 401, curinga sem acao explicita e outra Empresa 403; duas paginas validas excluem arquivado e outra Empresa. Tres testes focados e typecheck do teste passaram. Nao e login real ou validacao na HML.

- Executor canonico no clone restaurado c33c96f4, duas Empresas, papel restrito e repositorio oficial de auditoria: 12.514 baixas em 14 transacoes, interrupcao apos 1.000 e retomada com 11.514 insercoes; replay zero. Reversao arquivou 12.514, replay zero e 28 auditorias transacionais. Recibo privado ab6dc299; 7,828 s no ensaio, nao estimativa da HML. RBAC HTTP nao testado; sem escrita viva.

- Executor canonico validou manifesto 813bb03d para as duas Empresas em container sem rede e somente leitura. Com identidade fisica HML simulada, quatro recusas (apply/reverse por Empresa) antes de autorização, escrita ou auditoria. Recibo privado 33d8a3ff. Nao substitui prova transacional no clone restaurado.

- SQL candidato do historico (39950d55) ensaiado em PostgreSQL descartavel com dois casos sinteticos. Leitor sem escrita nem acesso ao snapshot bruto; papel de carga sem DELETE ou UPDATE de valores, somente arquivamento no escopo. RLS recusou INSERT cruzado; replay de arquivamento zero e outra Empresa preservada. Recibo privado f34d78c4. Sem grants ou escrita na HML.

- Prova SQL adicional em PostgreSQL isolado com as 12.514 chaves do manifesto 813bb03d: dois eventos arquivados preservados e fora da paginacao, 12.359 + 153 visiveis nos contextos corretos, zero em empresa cruzada. Recibo privado 0af6302f. Nao e prova HTTP na HML; nenhuma escrita ou liberacao.

- A rota de baixas historicas agora exclui eventos arquivados antes da paginacao, preservando RBAC e filtro de Empresa. Teste HTTP com PGlite e dados sinteticos verifica duas paginas, excluindo evento arquivado e evento de outra Empresa. Tres testes focados, typecheck e build do backend passaram; lint da base em worktree isolado retornou zero erros e dois avisos fora do lote. Sem publicar, alterar HML ou confirmar pagamento.

## CPA3: pacote de revisao do historico de baixas (2026-11-26)

- Ensaio integral no clone WSL: conversao de `name[]` para `text[]` tornou o search_path legivel pelo driver pg sem relaxar a trava. Manifesto `813bb03d`: 12.514 inseridos e arquivados pela reversao, duas Empresas, 28 auditorias, retomada apos commit, replay zero e pin adulterado recusado. Ensaio usou papel/ator da policy restaurada e ACL candidata apenas no clone. Linux: 3.050/3.050, audit:baseline, lint, typecheck e build aprovados. Sem escrita na HML.

- Recorte PostgreSQL de `c469a045`: backup externo `c33c96f4` revalidado por SHA-256 e restaurado no WSL sem rede, com ACLs do dump, 17.472 clientes e roles locais sem credenciais do servidor. Consulta exata da trava passou em transacao somente leitura com os dois logins restritos, inclusive `pg_control_system()`, sem grant novo. Instancia encerrada; manifesto nao reaplicado e HML intacta.

- Executor de ensaio revalida cluster, OIDs, schema/search_path e papel efetivo/login a cada transacao antes de autorizar, bloquear ou gravar. Consulta verificada no PostgreSQL 16 descartavel, com papel restrito; teste de divergencia preservou o primeiro checkpoint e impediu o segundo lote. Linux: 3.050/3.050 com Chrome sob conta comum, audit:baseline, lint, typecheck e build aprovados. As seis falhas de interface como root nao ocorreram com o sandbox ativo. Pendente ensaio desta revisao no backup restaurado; sem alteracao na HML.

- Identidade fisica da HML conferida em transacao somente leitura pelo papel restrito: banco, schema, OIDs, identificador do cluster e search_path. Recibo privado SHA-256 `d752d80541123c0fa54fdb0708d2ff9f2d4a38252d6d05db78d44337c2057427`. Nenhuma escrita no banco; executor ainda restrito ao clone.

- Pacote privado de revisao do historico 813bb03d: oito referencias conferidas, incluindo backup/ACK, ACL, executor no clone e auditoria restaurada. Delta proposto: uma tabela com FK existente, RLS e acesso restrito por Empresa, sem DELETE ou alteracao de payload. Pacote nao executavel, SHA ba29c9c8. CI exata e executor HML revisado continuam pendentes.

## CPA3: prontidao do historico de baixas de Fornecedores (2026-11-26)

- Recorte financeiro 813bb03d revalidado byte a byte por fonte EMP03 e por igualdade de eventos com o subconjunto de 45fb2bb6. 12.514 baixas sem comprovante (12.360 + 154 por Empresa), chaves nativas unicas; 107 pendentes fora do lote. HML restrita: relacao historica ausente e zero perfis ativos com visualizar explicito no caminho Financeiro.historico_baixas_fornecedores. Nenhum pagamento, saldo ou escrita.

## CPA3: diferencial dos pacotes de Auditoria e EMP01/03 (2026-11-26)

- Quarto diferencial HD/VPS: cinco arquivos (1983142833 bytes), incluindo Auditoria, EMP01, EMP03 e os dois pacotes de titulos, iguais por tamanho/SHA-256. O indice SHA do par MDF/LDF EMP03 no HD coincide com o recibo da extracao na VPS. Zero retransmissao, leitura SQL nova, carga ou deploy.

## CPA3: confirmacoes externas dos backups registradas (2026-11-26)

- Confirmados individualmente os tres ACKs de 26/11 pelo comando canonico, apos SHA-256 dos arquivos e manifestos no HD/VPS e restoreVerified. Retencao configurada keep=7; inventario antes/depois com sete arquivos, agora 7/7 ACKs consistentes. Zero retransmissao ou exclusao; nao executados sync, prune, backup novo ou deploy.

## CPA3: reconciliacao de copias externas e retencao (2026-11-26)

- Retencao HML em leitura: sete backups gerenciados, quatro com recibo externo e tres sem recibo. Os tres de 26/11 ja tem arquivos no HD conferidos por SHA-256, inclusive o intermediario f1712435 e seu manifesto. O sincronizador confirma cada copia apos verificacao e tambem pode remover copias locais antigas. Nenhum ACK, sync, prune ou deploy executado nesta rodada.

## CPA3: integridade integral da candidata e do retorno (2026-11-26)

- Integridade por tamanho e SHA-256: a470accb r2, 2.239 arquivos de runtime e 39 pins adicionais, sem membro inesperado; retorno a305a143, 2.222 arquivos. Recibo privado 5ea4d67d. Nenhuma publicacao ou escrita. A integridade nao substitui backup fresco, teste apos troca ou autorizacao.

## CPA3: backup agendado e copias externas conferidas (2026-11-26)

- Agendador HML 26/11 03:30 BRT: journal BACKUP_RESTORE_VERIFIED, 26 tabelas, 47.779.840 bytes. SHA 1370f7e6 coincide na VPS e HD. Backup posterior restaurado 09:13 BRT c33c96f4 (47.790.080 bytes) tambem conferido nos dois lados. A copia externa foi verificada separadamente, nao pelo servico. 28 GiB livres. Nenhum deploy, novo backup ou escrita nesta verificacao.

## CPA3: escopo candidato de publicacao sem mudanca de banco (2026-11-26)

- Candidata a470accb r2: bootstrap empacotado exige flag explicita para PedidoFinanceiro e nao conecta a opcao de historico de baixas. Configuracao atual lida sem segredos: ambas desativadas. Escopo candidato sem DDL/grants/carga: API/web juntos para Cadastros sob demanda; financeiro e historico desligados. Nao e aceite autenticado nem autorizacao de publicacao.

## CPA3: versao servida e candidata integrada verificadas (2026-11-26)

- HML servida a305a143 confirmada na API e no HTML + dois assets de entrada byte a byte com pacote privado. Candidata a470accb r2 (tar 06d13aab), CI 45680437810 com quatro jobs SUCCESS, inclui 8b3ae461 e nao tem diff posterior nos dois arquivos de abertura sob demanda. Imagens correntes registradas para reversao. Nenhum deploy.

## CPA3: evidencia transacional de unidade dos materiais (2026-11-26)

- EMP03 isolada READ_ONLY, recorte dos materiais com unidade divergente: 14 linhas de compra (quatro materiais), zero com conversao habilitada e duas quantidades positivas; zero linhas em itens de venda. Notas: 387 linhas no cruzamento com cabecalho (cinco materiais), 115 com quantidade/peso positivos, 371 na unidade de origem e zero na unidade de destino ou com quantidade de conferencia positiva. Um codigo de empresa no cruzamento. Nenhuma conversao comprovada.

## CPA3: unidade e fator nativo dos materiais de Precos (2026-11-26)

- EXETPS isolada READ_ONLY: oito pares pendentes com cadastro nativo exato e unidade de origem igual ao historico. Zero fatores positivos em CadastroMateriaisConversoes e zero siglas de conversao iguais ao destino. Dois pares tem peso bruto/liquido, nenhum peso de barra/metro positivo; peso cadastral nao prova base do preco. Os 27 eventos seguem sem conversao, nenhuma escrita.

## CPA3: terceiro diferencial e conversao de unidades (2026-11-26)

- Terceiro diferencial HD/VPS: 12 arquivos, 149555 bytes, iguais por tamanho e SHA-256 nos seis conjuntos de dependencias/revisao/duplicidade. Acumulado 38 arquivos/39335330 bytes, zero retransmissao. HML em READ ONLY: 14 unidades ativas visiveis; nos 27 eventos pendentes os oito pares usam grandezas distintas frente ao Produto Base44, sem conversao generica. Os oito literais anteriores permanecem candidatos. Nenhuma escrita.

## CPA3: gates tecnicos dos 789 Fornecedores conferidos (2026-11-26)

- Pacote privado d92c451c: quatro arquivos conferidos em SHA256SUMS; backup de referencia c33c96f4 conferido, nao substitui backup fresco antes da escrita. GitHub Actions 45835051779: quatro jobs SUCCESS. HML em READ ONLY: no caminho exato Cadastros.fornecedor, zero perfis ativos de Grupo com visualizar/importar/criar/inativar, sem wildcard no backend. Nenhum grant, perfil, DDL, carga ou deploy aplicado.

## CPA3: segundo diferencial HD/VPS e gate de Fornecedores (2026-11-26)

- Segundo diferencial HD/VPS: 13 arquivos, 20.000.320 bytes, iguais por tamanho e SHA-256 em seis conjuntos (campos autorizados, extracao SQL, quarentena materiais e unidades). Acumulado das duas conferencias: 26 arquivos, 39.185.775 bytes. Nenhuma retransmissao. Manifesto 4905483e intacto, 789 payloads, nao executavel. Leitura HML: 17.472 Clientes e tabela fornecedores ausente; 28 GiB livres na VPS.

## CPA3: Cadastros sob demanda em Chrome isolado (2026-11-26)

- Chrome local com tela React montada e transporte sintetico: referencia a305a143 efetuou uma contagem antes do clique; candidata efetuou zero contagens e zero listagens ao carregar ou expandir categoria, e abriu uma janela com uma lista e uma contagem ao clicar em Clientes. Cinco testes focados e dois cenarios comparativos passaram. Chrome da HML parou no login, sem medicao autenticada. Sem alteracao de runtime ou deploy.

## CPA3: contrato de leitura candidato dos oito ajustes de Precos (2026-11-26)

- Pacote 0e1f390e ensaiado em prototipo PostgreSQL descartavel de historico: 8/8 payloads conciliados, uma empresa no recorte, leitura zero sem policy/contexto ou em outra Empresa/Grupo. Leitor sem UPDATE; chave duplicada e FK de escopo incorreto recusadas. Sem destino generico confirmado no codigo; nao usar fila de clientes, baixas ou tabelas operacionais como destino. Nenhuma escrita HML.

## CPA3: oito ajustes de Precos e migration 013 no clone (2026-11-26)

- Oito eventos de dois pares isolados em pacote privado 0e1f390e, sem autorizacao de escrita. Migration 013 (blob be30f0fa) em clone c33c96f4: tres tabelas operacionais com RLS forcada, zero policies, zero registros e nenhum destino historico de precos. Rollback removeu as tres tabelas e preservou 17.472 Clientes e 273 Produtos. Nenhuma escrita na HML.

## CPA3: vinculos de Produtos e unidades no clone restaurado (2026-11-26)

- Clone restaurado c33c96f4, somente leitura: 17.472 clientes e 273 Produtos. Preflight a9b6c44e fixado no manifesto dos 273: os 35 eventos/10 pares encontram Produto unico por codigo literal e procedencia Base44. Empresa historica pertence ao Grupo nos 35, mas nao e empresa proprietaria do Produto em nenhum. Unidade principal coincide em oito eventos/dois pares; outros 27 sem equivalencia comprovada. Nenhuma autorizacao comercial ou escrita.

## CPA3: cobertura de Produto e Empresa do historico de precos (2026-11-26)

- Manifesto de 19.232 eventos: cruzamento por classe/material/tabela com evidencias privadas anteriores encontrou 35 eventos em 10 pares com candidato a Produto/unidade/empresa historica, 823 em 291 pares com candidato a Produto apenas e 18.374 em 3.168 pares sem candidato. Leitura restrita do catalogo da HML: produtos existe, sem SELECT para o papel consultado; sem tabela de precos ou historico no catalogo do schema. Nenhum apto operacional, nenhuma escrita.

## CPA3: ensaio em escala do historico de precos (2026-11-26)

- Manifesto 1b2975a3 ensaiado em PostgreSQL descartavel sem rede/porta: 19.232 payloads conferidos, 20 checkpoints (19x1.000 + 232), falha simulada do segundo lote sem estado parcial, retomada e replay sem duplicatas. Reversao de 999 com recibos, uma edicao posterior e 18.232 eventos de outros lotes preservados; repeticao zero. RLS no destino e DELETE/edicao de payload recusados. Janela medida 13,718 s, nao estimativa de HML.

## CPA3: manifesto candidato de historico de precos (2026-11-26)

- Historico de precos: cruzamento com material inteiro validado sem colisoes reproduziu 48.472/394 do leitor. Tipo numerico: 42.523 de 44.261 transicoes encadeadas e ultimo valor igual a PRECOTABELA em 4.504/4.563 pares vinculados. Manifesto candidato 1b2975a3: 19.232 eventos de 3.469 pares; fora 28.731 por cadeia, 492 por valor final, 394 sem item e 17 na cadeia com tipo/formato nao explicado. Nenhuma escrita.

## CPA3: historico de precos extraido na VPS privada (2026-11-26)

- EXETPS isolada READ_ONLY: export privado de 48.866 ajustes, 12.992.904 bytes, SHA ff82826a. PK nativa (CODIGOTABELA,CODIGOMATERIAL,SEQUENCIA), 51 valores de sequencia e dois tipos. 48.472 eventos em 4.563 pares com item atual; 394 em 41 pares sem item atual. Todos os cabecalhos encontrados. Sem carga ou uso como preco vigente.

## CPA3: primeira conferencia diferencial HD e VPS (2026-11-26)

- Recorte diferencial HD/VPS: 13 arquivos, 19.185.455 bytes, iguais por tamanho e SHA-256. Inclui exports de Clientes/Fornecedores/Produtos, extracao SQL inicial, classes e dependencias de materiais com manifestos. Zero transferencia nesse recorte; nao equivale a inventario integral. VPS com 28 GiB livres na afericao. Cadastros: 28 testes focados de contagens e reabertura passaram; sem prova nova de navegador, carga ou deploy.

## CPA3: retomada integrada e primeira versao geral (2026-11-26)

- Checkpoint remoto a9af58f4 confirmado. HML API configurada em a305a143; imagem web sem rotulo de revisao, par exato a conferir antes da promocao. Leitura restrita: 17.472 clientes (15.972 ativos), 16.087 locais (zero ativos). Obras e Fornecedores ausentes; sem tabelas fisicas de pedidos/orcamentos/contas_receber/plano_contas sob esses nomes no schema conferido. Nao confundir ensaio em clone com funcionalidade servida. VPS: 28 GiB livres; arquivo do HD visivel no D:. Nenhuma transferencia, carga ou deploy nesta auditoria.

## CPA3: ordem candidata dos ajustes de Obras (2026-11-26)

- Exports verificados: 3.096 eventos em 2.243 pares Cliente/Item. Nos 501 pares com mais de um evento (1.354 eventos), data/hora brutas e sequencia crescente concordaram, sem empates. No recorte com obra unica, sao 228 pares com eventos multiplos, tambem em concordancia.
- As 431 transicoes consecutivas do mesmo tipo nao encadearam literalmente conteudo atual/anterior (113 no recorte de obra unica). Isso nao prova erro nem semantica de campo; nao interpretar como cadeia confiavel ou usar SEQUENCIA como chave de obra. Recibo privado 6a552b1e.
- Proximo: conferir como o ERP legado define tipo/conteudo e vincula a Empresa no leitor nativo. Zero ajustes aptos; sem reextracao, ativacao, carga ou alteracao na HML/operacional.

## CPA3: ajustes de Obras e CI do checkpoint de Fornecedores (2026-11-26)

- Confronto privado dos exports conferidos: 35.309 Obras e 3.096 ajustes. Por Cliente/Item, 1.536 pares unicos, dos quais 1.328 em obras com cliente na revisao e 208 sem esse vinculo; 1.560 sem par. Nenhuma correspondencia pela chave completa com SEQUENCIA. Datas/horas brutas nao comprovam semantica do evento nem empresa. Zero apto para escrita. Recibo privado 24cd697f, sem reextracao.
- CI 45835051779 do ccccd248 verde nos quatro jobs. Fornecedores d92c451c/4905483e ainda aguarda aceite do escopo Grupo sem Empresa de origem e autorizacao especifica de gravacao.
- Proximo para Obras: provar o significado de ITEMLOCALENTREGA/SEQUENCIA e a Empresa responsavel no leitor nativo; reutilizar as 1.328 candidatas para o recorte inicial. Sem SQL de escrita na HML, carga ou alteracao operacional.

## CPA3: carga e reversao integral com checkpoint original (2026-11-26)

- Do backup pos-Marcas c33c96f4, nova base descartavel e delta privado conferido. Papel restrito e runtime com checkpoint transacional: primeiro commit interrompido, retomada com um reuso e 788 insercoes em 40,1 s, 789 IDs distintos e 789 checkpoints auditados.
- Reversao via SHA e revisao do create original: 789 inativacoes e 789 auditorias em 18,2 s, 17.472 clientes e seis Marcas preservados. Recibo privado 070e367d, base descartada e container desligado. Nenhum dado na HML alterado.
- CI 45833981406 do f7a8391a verde; CI 45835051779 do checkpoint ccccd248 em andamento na conferencia. Manifesto 4905483e permanece revisao: falta aceite explicito de 789 compartilhados sem Empresa de origem e autorizacao especifica de escrita.

## CPA3: checkpoint transacional da reversao de Fornecedores (2026-11-26)

- Criacao grava SHA-256 da imagem retornada e revisao na auditoria da mesma transacao; nao inclui campos brutos adicionais. Reversao exige um unico evento create do mesmo Grupo/ID, lote, origem, revisao e SHA. Um hash novo calculado depois de edicao nao autoriza inativacao, mesmo se a revisao nao mudou. Sem checkpoint, recusa; nao retropreencher auditoria.
- 21 testes focados, typecheck e build do servidor aprovados. PostgreSQL isolado com papel restrito e dados sinteticos: dois checkpoints, edicao posterior preservada, reversao original auditada uma vez, replay recusado. Recibo privado 667c296c. A HML ja possui as ACL de leitura de auditoria necessarias; nenhuma alteracao aplicada.
- Proximo gate: aceite explicito dos 789 compartilhados, manifesto final e autorizacao especifica de carga. Nenhum deploy, carga, mudanca de perfil ou alteracao operacional.

## CPA3: reversao em escala de Fornecedores (2026-11-26)

- Clone descartavel, papel SQL restrito e servico canonico: 789 identidades conciliadas com 4905483e. Dos 788 ativos no inicio, 787 inativados em 18,3 s com 787 auditorias; um conflito de revisao preservou a edicao posterior. Um ja inativo ficou intocado. Repeticao recusada, codigo/identidade preservados, sequencia 1066, 17.472 clientes e seis Marcas intactos. Recibo privado 64331e5a; copia de teste descartada e leitor desligado.
- Para a carga real, capturar fingerprint e revisao da imagem confirmada por registro, inclusive retomada comprovada, antes de permitir reversao. Nao gerar o fingerprint a partir de leitura tardia de registro alterado. CI 45833981406 do f7a8391a em andamento na conferencia.
- Sem aceite do escopo compartilhado, sem importacao, ACL ou deploy na HML e sem mudanca operacional.

## CPA3: RBAC ensaiado em PostgreSQL e correcoes da CI da grade (2026-11-26)

- Clone isolado: consulta, janela temporaria de importacao e reversao executadas em transacao. Replay manteve tres auditorias; CAS recusou mudanca concorrente. Reversao preservou visualizar. Rollback restaurou perfil e removeu as auditorias do ensaio. Recibo privado 79e2a53b. Nenhum SQL na HML.
- CI 45831695821 e 45832062505: frontend falhou em dois contratos historicos do V24. Chave legada preservada e modo Fornecedor usa sufixo de sessao. Gate legado mantido; supressao das escritas fica nos checkers do modo leitura. Os dois testes passaram em reexecucao, assim como Chrome montado e 80 testes focados Linux.
- O aceite do escopo compartilhado dos 789 ainda nao foi dado. Sem ativar flag, publicar na HML ou importar dados.

## CPA3: RBAC separado para Fornecedores (2026-11-26)

- Preflight somente leitura confirmou o perfil titular ja pinado na configuracao privada da HML: um perfil ativo de Grupo, vinculo Auth exato, duas Empresas ativas e nenhuma acao Fornecedor. Nenhum perfil foi modificado.
- Preparador canonico de perfil produz planos distintos: visualizar; ou criar/importar/inativar temporariamente para carga e reversao. Exige aprovacao especifica, identidade fisica e CAS, audita e reverte apenas o delta correspondente, preservando autorizacoes anteriores. Seis testes focados aprovados. Nenhuma execucao SQL.
- Pacote d92c451c ainda em revisao. Falta aceite explicito do escopo compartilhado sem Empresa por linha e autorizacoes especificas antes de liberar a leitura HML ou gravar o manifesto.

## CPA3: pacote de revisao para 789 Fornecedores (2026-11-26)

- Pacote privado de revisao d92c451c: manifesto 4905483e ainda nao executavel. Schema Linux 6680471c equivale ao 40490a3b do manifesto em CRLF; import policy 8435fab3 e leitura ef09aea4. Policies separadas ensaiadas com o papel restrito: 789 no Grupo, CPA e 3Z, zero fora do Grupo, zero UPDATE na Empresa. DELETE e UPDATE de codigo negados. Rollback conferido.
- HML em leitura: 17.472 clientes, seis Marcas, tabela Fornecedores ausente. O papel existente ja tem ACL para auditoria e sequencia, mas nenhum perfil ativo de Grupo tem acoes de Fornecedor. Nao alterar perfis sem gate. Backup pos-Marcas c33c96f4 restaurado e SHA conferido no HD; revalidar antes de qualquer escrita.
- Origem EXETPS no escopo de Grupo, sem Empresa de origem por linha. Preservar 271 historicos e 25 casos do recorte EMP01-03 fora da carga. Proximo: confirmar aceite desse escopo e perfil nominativo, finalizar manifesto executavel e revalidar backup/destino. Nenhuma carga, deploy ou mudanca operacional.

## CPA3: policy candidata de consulta de Fornecedores (2026-11-26)

- SQL candidato separado das migrations: fornecedor_company_read.sql. Exige schema pinado e RLS forcada, concede apenas policy SELECT ao papel indicado, sem grants. No clone, Grupo, CPA e 3Z leram 789; empresa desconhecida e outro Grupo leram zero. Contexto Empresa nao atualizou nem bloqueou linhas. ACL intacta; rollback removeu a policy.
- Manifesto 4905483e: 789 ativos com procedencia EXETPS.dbo.Fornecedores; 790 linhas no staging de um Grupo, nenhuma com Empresa de origem registrada. Nao inferir Empresa por coincidencia de codigo. HML revalidada em leitura: 6 Marcas, 17.472 clientes, tabela fornecedores ainda ausente.
- Proximo: fechar revisao de procedencia e pacote de carga antes de autorizacao HML. Sem aplicar schema, alterar ACL, importar ou publicar.

## CPA3: grade oficial de Fornecedores em leitura (2026-11-26)

- Visualizador existente com opt-in VITE_ERP_HTTP_FORNECEDOR_READ, desligado por padrao. Lista e detalhe oficiais por contexto autenticado, busca e paginacao por hasMore. Sem reutilizar total local, permissao de escrita ou formulario legado. Troca de contexto invalida detalhes e linhas do escopo anterior.
- Chrome montado com dados sinteticos: busca por codigo, segunda pagina, detalhe, troca CPA/3Z e botoes de escrita indisponiveis. Cadastros continua sem consultas de registros antes do clique. Testes de contratos e historico preservados.
- Nenhuma flag ativada, carga ou publicacao na HML. Proximo gate: CI do SHA, policy SELECT definitiva, procedencia do manifesto e autorizacao especifica antes de qualquer escrita.

## CPA3: cliente HTTP de leitura de Fornecedores (2026-11-26)

- CI 45829007262 verde nos quatro jobs para 49887066. HML nao publicada.
- Cliente reutiliza o transporte HTTP canonico para listar e consultar Fornecedor, sem operacoes de escrita ou fallback local. Envia Bearer e mantem o contexto de inicio; resposta obsoleta e descartada. Comparacao historica reconhece apenas os tres trechos novos, sem substituir hashes de referencia.
- 57 testes HTTP e de contratos historicos passaram no Linux. Proximo: ligar a grade existente em modo somente leitura e testar pagina, detalhe e troca de contexto no navegador antes do gate de HML. Manifesto 4905483e nao aplicado.

## CPA3: consulta HTTP compartilhada de Fornecedores (2026-11-26)

- Validacao final por etapas: Linux privado com npm ci, auditoria, lint, typecheck e build de web/API. Raiz: 3.031 passaram; dez falhas de historico passaram apos recuperar refs e cinco de navegador passaram no Chrome do Windows com perfil no HD. Servidor: 601 resultados sem falhas antes do limite do executor; recorte sobreposto final com 68 aprovados, tres pulados e zero falhas. Sem execucao unica verde neste executor; sem pular testes ou desativar sandbox.
- Retomada das validacoes: suite do servidor 635 aprovados, 45 pulados e sete falhas na primeira passada. Refs Comercial recuperadas; composicao passou isolada. Zod 3.25.76 recuperado do cache verificado; os seis arquivos que nao carregavam passaram em reexecucao focada (28 testes). Sem execucao integral verde: npm ci da raiz nao concluiu no HD externo. WIP preservado, sem commit, push ou deploy.
- Rota existente de detalhe e consulta paginada de Fornecedores usam o mesmo repositorio. Busca literal por codigo/nome, ordenacao estavel e resposta de lista sem dados de contato. RBAC visualizar aceita contexto autorizado de Empresa; importar e reverter continuam restritos ao Grupo. A consulta de detalhe nao bloqueia a linha; a reversao conserva o bloqueio e o CAS.
- Testes focados: 20 passaram, incluindo as duas Empresas, outro Grupo, busca e paginacao, escrita negada, auditoria e reversao. Auth sintetico/PGlite; nao equivale a navegador ou ACL instalada. Servidor: typecheck e build aprovados.
- HTTP no PostgreSQL restaurado: tres modulos compilados sobre a candidata a470accb r2, Auth sintetico, papel restrito e policy SELECT temporaria. Grupo, CPA e 3Z consultaram o mesmo ID; outro Grupo e importacao pela Empresa receberam 403. Policy retirada e clone desligado.
- EXETPS original reconferido na VPS por dois hashes, sem nova copia; cerca de 39,78 GB livres. Sem carga de Fornecedores ou publicacao da candidata. Proximo: ligar a tela sem sobrepor o caminho de escrita e fechar a procedencia do manifesto 4905483e para aprovacao. CC011 segue fora.

## CPA3: leitura compartilhada de Fornecedores ensaiada no clone (2026-11-26)

- O zero do ensaio anterior veio da policy de importacao restrita a contexto de Grupo. Separadamente, a API get de Fornecedor tambem recusa contexto de Empresa na autorizacao do servico; a tela nao consome essa rota HTTP. Nao confundir o teste SQL com aceite na API ou no navegador.
- Em transacao no clone pos-Marcas, policy candidata somente SELECT por Grupo e Empresa ativa do Grupo: 789 visiveis na CPA e na 3Z, zero para contexto de outro Grupo e zero UPDATE em contexto de Empresa. Rollback confirmou ausencia da policy; clone desligado. Proximo: separar autorizacao de get/lista da de importacao/reversao, validar acesso autenticado e ligar a interface existente antes de fechar o pacote HML.
- Recibos do EXETPS original e das seis Marcas reaproveitados, sem nova transferencia ou carga; HML API/web a305a143. Manifesto 4905483e ainda em revisao, procedencia complementar pendente. EMP05 ainda sem leitura funcional; CC011 permanece fora. Sem deploy nem alteracao operacional.

## CPA3: EXETPS original centralizado e Fornecedores ensaiados (2026-11-26)

- SFTP retomavel do HD para a VPS privada: MDF/LDF do EXETPS original, 1.022.492.672 bytes, tamanhos e dois SHA-256 iguais. Snapshot anterior preservado em caminho separado, com hashes distintos. Nenhuma exclusao; 39.776.870.400 bytes livres apos a copia.
- Backup pos-Marcas hml-20261126T121355Z-0c2bcc8d, 47.790.080 bytes, SHA c33c96f4. Rotina de restauracao aprovada, copia externa conferida no HD e restauracao independente com ACLs: seis Marcas e 17.472 clientes.
- Clone isolado e papel restrito: manifesto de revisao 4905483e pelo servico canonico. Interrupcao depois do primeiro commit; retomada reutilizou um e inseriu 788 em 28,3 s. Conferidos 789 codigos literais e estados, 789 auditorias de criacao, sequencia 1066, zero leitura sob contexto de Empresa e reversao amostral com recusa de repeticao por revisao. Clone desligado. Escopo de importacao autorizado somente no clone.
- Proximo gate: registrar procedencia por fonte e Empresa quando comprovada, manter separados os 271 historicos e os 25 do recorte EMP01-03, fechar manifesto executavel e pedir autorizacao especifica. EMP05 ainda precisa de executor funcional para comprovar o centro da CPA; nao usar CC011. HML a305a143, sem escrita de Fornecedores, deploy ou mudanca operacional.

## CPA3: delta de Fornecedores e fonte contabil conferidos (2026-11-26)

- Clone restaurado anterior as Marcas: 17.472 clientes, sem rede nem porta publicada. O schema canônico de Fornecedor 40490a3b corresponde ao hash do manifesto 4905483e. O ensaio estrutural passou com RLS forçada, papel restrito, sem DELETE e sem UPDATE de codigo, com UPDATE de estado para reversao. Rollback removeu a tabela e o papel de ensaio. Ainda falta um ensaio integrado do lote real com ACL efetiva, auditoria e retomada apos commit; nao houve carga.
- EMP05: cópia de trabalho conferida byte a byte antes do leitor isolado. SQL Server abortou antes do attach com AppLoader/LSA 0xc0070102. Nenhuma conclusão sobre o centro da CPA. A próxima leitura deve correlacionar CentroCustosPedidos e NotaFiscalSaidasRateioCentroCusto em executor SQL isolado funcional. CC011 continua fora.
- PLANOCON.TPS da raiz EXETPS e da EMP05 já existem na VPS e coincidem com o HD por SHA-256. Nenhuma transferencia ou exclusao neste recorte. Cerca de 41,65 GB livres na VPS. API e web da HML permanecem em a305a143. Tar a470accb r2 conferido (06d13aab); publicacao depende dos gates de schema, acesso e parametrizacao contabil.

## CPA3: Marcas conciliadas e financeiro ensaiado no clone (2026-11-26)

- HML a305a143, sem deploy: seis Marcas compartilhadas do manifesto 1da950d9 e delta 0e836b05, com seis checkpoints, seis reusos e seis vinculos auditados. Os 17.472 clientes mestres permaneceram preservados. Backup anterior restaurado em clone e copia externa conferida.
- Candidata a470accb r2: rotas HTTP autenticadas, papel restrito, sem fallback para public. Dois pedidos de teste ja no estado de retirada pronta: faturamento, saldo 100, baixa parcial para 60, quitacao em zero, replay sem nova baixa e recusa 422 de centro de outra Empresa. Sem emissao ou cobranca. Nao e aceite por navegador nem jornada desde Orcamento.
- 3Z usou CC001 real e conta 3.1.01 sintetica no clone. CPA usou CC-SINT-CPA e a mesma conta sintetica. Na origem, 3.1.01 e analitica ativa do Grupo, sem Empresa. CC011 pertence a CPA mas nao tem uso comprovado para venda. Nao vincular. Plano de Contas ainda ausente na HML; falta comprovar centro da CPA e aprovar a parametrizacao contabil.
- Fornecedores: manifesto nao executavel 4905483e, 789/789 confirmados por codigo nativo e documento no export SQL de 1.061 linhas, sem intersecao com o arquivo historico de 271 em quarentena. O recorte EMP01-03 continua separado: 139 presentes no manifesto e 25 em quarentena. Os dois exports conferem por SHA entre HD e VPS, sem retransmissao. Tabela ausente na HML; proximo passo: ensaiar o delta restrito por Grupo e fechar os gates de procedencia, backup e autorizacao. Nenhuma escrita de Fornecedores.

## CPA3: revisao dirigida de Produtos e Precos (2026-11-26)

Origem Base44 para destino: 273/273 codigos literais conciliados; legacy_id guarda codigo de negocio, nao ID Base44. EXETPS: 22.888 clientes com tabela existente, seis referencias sem cabecalho e um sem codigo positivo. EMP03: 2.652 itens com tabela/material/empresa nativos, 2.386 unidades coincidentes e 104 precos coincidentes. Historico nao autoriza tabela corrente.

Recorte privado de revisao: 84 candidatos por codigo, descricao e unidade; sete com evidencia historica e Empresa conciliada por documento. Dez pares Produto/Tabela positivos em quatro tabelas, 38 itens historicos. Pacote a0e47745 nao executavel. Pendente validar identidade do Produto, regra vigente por Empresa e conversao nativa de datas. Zero preco aprovado ou gravado; sem deploy, mudanca operacional ou arquivo da tarefa no disco interno.

## CPA3: inventario de pares SQL e leitura TEMP (2026-11-26)

Primeira copia MDFSQL no HD: 18 arquivos, nove pares, 18.663.342.080 bytes. EMP01-05, Auditoria, TIDDF e TEMP tem copias ou pacotes privados verificados na VPS. EXETPS original: dois hashes iguais ao recibo de arquivamento no HD; snapshot da VPS tem mesmo tamanho e hashes distintos, manter separado. Nenhuma retransmissao nesta conferencia.

TEMP: pacote de 87.300.231 bytes transferido previamente por SFTP retomavel; pacote e membros conferidos. Leitor READ_ONLY: historico de fornecedor/financeiro, retornos bancarios, exclusoes de duplicatas e staging XML vazios; leitor parado. Seis XMLs nao classificados ficam em pasta de instalador, sem evidencia fiscal. Centros reais 13/13 conciliados por Empresa, codigo, descricao e estado; 26 contas sem Empresa e nenhum centro com conta padrao. Aguardam conta/centro aprovados e gate separado das seis Marcas. Sem escrita HML, deploy, alteracao operacional ou arquivo no disco interno.

## CPA3: consulta de Centros de Custo ensaiada com privilégio mínimo (2026-11-26)

Clone restaurado de 26/11: papel efetivo da API sem SELECT inicial. SELECT(id, descricao, group_id, empresa_id) e policy de leitura por Grupo/Empresa reproduziram a consulta do Financeiro: 13 Centros em duas Empresas, sem leitura fora de escopo nem privilégio de escrita. Rollback retirou o grant e a policy candidata. Plano de Contas real ainda depende de parametrização validada por Empresa. HML segue sem deploy ou grants novos.

Busca ampliada no HD: 181 arquivos XML em pastas pertinentes; 175 tinham raiz não fiscal, seis não passaram pela leitura estrutural. Nenhuma fonte fiscal confirmada ou arquivo transferido neste recorte. Sem carga, alteração operacional ou arquivo da tarefa no disco interno.

## CPA3: acesso contabil HML e leitura fiscal TIDDF (2026-11-26)

HML a305a143: identidade do banco/schema e papel pinado revalidados somente leitura. plano_contas ausente e papel da API sem SELECT em centros_custo, inclusive coluna id (42501). Proximo: revisar grants por coluna, RLS e parametrizacao real CPA/3Z no clone antes de preparar publicacao.

TIDDF: 7.340.032 bytes transferidos do HD para VPS privada; dois hashes iguais. Leitor isolado READ_ONLY encontrou zero linhas nas tres tabelas de XML fiscal/transporte. Leitor encerrado; sem lotes, deploy ou alteracao operacional. Sem arquivos da tarefa no disco interno.

## CPA3: contrato contabil isolado e Auditoria verificada (2026-11-26)

a470accb r2: nenhum plano_contas em schema do clone. Fixture sintetica com duas Empresas, RLS forcada e FK composta recusou vinculo cruzado; delta Contas a Receber aplicou e reverteu sem titulos. Nao comprova parametrizacao real; sem deploy nem escrita HML.

Auditoria transferida ao canal privado: 336.964.519 bytes, SHA do pacote e dos dois membros conferidos. Leitura isolada: 12.623.711 eventos; filtro de nomes por OBRA encontrou apenas duas tabelas de corte/dobra, sem ClientesObras. Nao inferir titularidade. Leitor desligado; nenhuma carga, exclusao ou escrita no disco interno.

## CPA3: backup de 26/11 restaurado e arvore EXETPS conferida (2026-11-26)

Candidata a470accb r2, CI 45680437810: API do pacote exato conectou ao clone remoto por socket privado com papel restrito e somente leitura; health/ready 200. Backup agendado de 26/11 restaurado e copia externa conferida por SHA. Quatro scripts comerciais passaram e foram revertidos; 17.472 clientes e 16.087 locais preservados. Delta financeiro recusou pela ausencia de plano_contas. Sem homologacao de venda, deploy ou promocao.

Arvore original EXETPS: 1.839 arquivos, 2.438.903.826 bytes, todos equivalentes por caminho, tamanho e SHA; zero reenvios. EMP01-03: 164 fornecedores distintos, 139 no manifesto e 25 em quarentena. EMP01/03 tem 3.300 chaves de titulo sobrepostas sem igualdade nos campos comparados; nao fundir bases. Sem carga ou escrita local interna.

## CPA3: catalogo nativo e continuidade dos ajustes de Obras (2026-11-26)

- O catalogo arquivado confirma 10 colunas de ajustes em Auditoria, EMP01, EMP03, EMP05 e EXETPS, sem campo explicito de empresa/filial. O catalogo mestre de Obras da EXETPS tem 59 colunas, tambem sem esse campo. Nome de base nao prova propriedade da obra.
- Nos 8 tipos observados, 0 de 431 transicoes adjacentes do mesmo tipo coincidem literalmente; 238 coincidem ao remover apenas espacos finais. As 193 restantes nao foram conciliadas por essa normalizacao. Nao inferir tipo, ordem comercial ou empresa desses resultados.
- Recibo privado `obra-adjustment-native-catalog-20261126.private.json`, SHA-256 `c88f90d218f19bbcc5071822ac7159c1dada83c47e03fe15a9601885688449ce`. Nenhuma gravacao de Obras, ajustes ou mudanca na HML/operacional.

## CPA3: fontes comerciais candidatas para vincular Obras (2026-11-26)

- O catalogo das EMP01–EMP05 identifica `PropostaComercial` com cliente, pedido e item de obra, e `PedidoVenda` / `NotaFiscalSaidas` com cliente, pedido e dois campos candidatos de obra. Na EMP05, `PropostaComercial.EMPRESA` e char. O mestre EXETPS usa cliente, item e sequencia; nao foi demonstrada equivalencia entre esses campos.
- A busca nominal no acervo privado nao encontrou exports CSV/NDJSON das tabelas comerciais consultadas. O pacote de Auditoria contem MDF/LDF, nao exports. As tabelas de corte/dobra no catalogo das EMP ligam por numero de pedido, nao diretamente por cliente e obra.
- Nenhum vinculo novo foi comprovado e nenhuma carga foi gravada. Vinculo de uma venda com determinada empresa nao prova, por si so, a titularidade da obra.

## CPA3: leitura isolada das fontes de Obras na EMP05 (2026-11-26)

- Par EMP05 conferido em duas copias privadas; anexo efetuado somente em terceira copia, no leitor sem rede/portas, limitado a 3 GiB e 0,65 vCPU. O erro 3415 cessou ao permitir escrita do motor somente nos dois arquivos descartaveis. As consultas rodaram com a base em READ_ONLY e o leitor foi parado.
- `PropostaComercial`, `PedidoVenda` e `NotaFiscalSaidas`: zero linhas nessa copia. Recibo privado `obra-emp05.jDrb6O/coverage.private.txt`, SHA-256 `aefacced5b4ffddc3b3bbbfafdf6774e0a931e57281a89fe3cdf7858ae2e942f`.
- Nenhuma chave comercial exportada, nenhum vinculo novo nem escrita na HML ou no operacional. Proximo recorte: EMP03, sem repetir EMP05.

## CPA3: cruzamento comercial de Obras na EMP03 (2026-11-26)

- EMP03 anexada em copia isolada, sem rede ou portas, limitada a 3 GiB e 0,65 vCPU. Consulta em READ_ONLY; leitor encerrado sem OOM. Folga observada: 36 GiB antes e 28 GiB apos. Par e arquivo de origem com hashes privados; hash do arquivo reconferido apos a leitura.
- Propostas: 0 linhas. Pedidos: 250 linhas, 242 com cliente e OBRA positivos. Notas de saida: 231.601 linhas, 226.059 com cliente e OBRA positivos. CODIGOOBRA nao forneceu candidatos positivos com cliente nas duas tabelas.
- Cruzamento por cliente e OBRA contra cliente e ITEM: 33.070 pares unicos e 654 ausentes nas notas; 118 unicos e 2 ausentes nos pedidos. Os conjuntos podem se sobrepor e nao devem ser somados. A correspondencia nao comprova titularidade nem habilita entrega.
- Extrato minimo: 33.844 linhas, 525.690 bytes, SHA-256 `75987cb3422c7ce7181d7cbdb870353809f88c4b190efa6ed899e4b33b7308e2`. Recibo comparativo privado: SHA-256 `f9cde2f3a581b3a5fee27f32dfe4d9c785402337298bab20a7242096ceb48c54`. Nenhuma gravacao na HML ou no operacional.

## CPA3: conciliacao arquivada das Obras da EMP03 (2026-11-26)

- Uniao de notas e pedidos: 33.083 pares unicos no mestre, 105 presentes em ambas as fontes e 656 sem par no mestre. Comparacao por chave completa com a fila privada arquivada: 26.839 encontrados e 6.244 sem entrada. Dos encontrados, 24.600 apontavam para cliente ativo e 2.239 para nao ativo; sao contagens de obras, nao de clientes.
- Na fila, 26.728 locais seguem em revisao e 111 entregas existentes exigem conciliacao. Nenhuma consulta viva a HML, prova de empresa proprietaria, ativacao ou gravacao.

## CPA3: cobertura viva de clientes das Obras da EMP03 (2026-11-26)

- Consulta READ ONLY na HML pelo papel efetivo restrito, sem superusuario nem BYPASSRLS, filtrada pelo Grupo. Entre as 6.244 Obras fora da fila arquivada, uma conciliou com cliente mestre ativo; as outras 6.243 referenciam 4.224 codigos, todos presentes em legacy_client_review por chave nativa. Presenca na fila nao distingue revisao de historico nem autoriza uso como mestre. Nenhuma escrita ou ativacao.

## CPA3: estados dos clientes e completude da Obra candidata (2026-11-26)

- Leitura restrita da HML: das 6.244 Obras fora da fila arquivada, 6.033 apontam para 4.188 clientes em revisao; 210 para 36 clientes apenas historicos; uma para mestre ativo. A candidata tem logradouro, cidade, bairro, UF, CEP e referencia presentes, sem validacao de formato, numero, pais ou empresa. Nenhuma escrita ou ativacao.

## CPA3: verificacao de local da Obra candidata (2026-11-26)

- Consulta restrita e READ ONLY na HML confirmou um mestre ativo para a Obra candidata, sem empresa no cadastro e sem locais visiveis (ativos ou inativos). Na origem, CEP em formato de oito digitos, nenhum ajuste pela chave cliente/item no recorte e presenca em nota e pedido da EMP03. Numero, pais e titularidade seguem nao comprovados; nenhuma escrita.

## CPA3: uso comercial de Obras por empresa na EMP03 (2026-11-26)

- EMP03 isolada em READ_ONLY: 33.739 pares cliente/obra em pedidos e notas; 30.861 com um codigo positivo de empresa, 2.861 com dois, 13 com tres e quatro sem codigo positivo. A candidata com mestre ativo tem 332 notas e sete pedidos, com dois codigos distintos em cada fonte e na uniao. Zero eventos de ControleEntregasPedidos por numero dos pedidos candidatos. Uso comercial nao prova titularidade. Leitor parado, nenhuma gravacao.

## CPA3: chave nativa e escopo fisico de Obras (2026-11-26)

- Catalogo da copia EXETPS em READ_ONLY confirmou PK (CODIGOCLIENTE, ITEM) e indice unico separado em SEQUENCIA. Zero colunas explicitas de empresa/filial/grupo, FKs declaradas, triggers, dependencias SQL catalogadas ou predicados RLS nesta tabela. Isso comprova identidade relacional, nao regra de visibilidade no aplicativo. Leitor isolado parado; nenhuma escrita.

## CPA3: chave do ajuste e cobertura por cliente e item (2026-11-26)

- No catalogo SQL da EXETPS, a PK de ClientesObrasHistoricoAjustes e SEQUENCIA; ha tambem indice unico em (CODIGOCLIENTE, ITEMLOCALENTREGA, SEQUENCIA), sem FK declarada. Pelo par cliente/item, 1.536 eventos encontram 1.214 Obras; 1.560 eventos de 1.029 pares nao encontram o item, embora todos tenham cliente presente no mestre de Obras. Nao forcar vinculo por cliente ou pela sequencia da Obra. Nenhuma escrita.

## CPA3: snapshots e continuidade dos ajustes vinculados (2026-11-26)

- Os pares EXETPS 22881160 e 8f786607 diferem por SHA-256, mas os exports verificados de Obras e ajustes sao identicos entre as duas fontes. Nenhum dos 1.029 pares ausentes foi recuperado. No recorte vinculado (1.536 eventos), as 113 transicoes consecutivas do mesmo tipo coincidem ao remover apenas espacos finais. Foram observados oito tipos; semantica, escopo e autorizacao continuam pendentes.

## CPA3: campos candidatos dos ajustes de Obras (2026-11-26)

- Ultimo evento por Obra/tipo em 1.423 combinacoes vinculadas: texto coincide apos remover espacos finais com ENDERECO (861/861), REFERENCIA (341/341), BAIRRO (96/96), SITUACAO (90/90) e CONTATO (2/2). Duas linhas tinham outro campo tambem coincidente. CEPCLIENTE coincide por digitos (15/15). Dois tipos sem correspondencia (17 e 1). Sao hipoteses, nao dicionario oficial; nenhum numero, pais ou empresa provados.

## CPA3: ajustes compostos de cidade/UF e regiao (2026-11-26)

- Dos dois tipos restantes, um reproduz CIDADE + separador + CODIGOUF em 17/17 ultimos eventos vinculados. O outro tem uma amostra: codigo coincide com ClientesObras.CODIGOREGIAOENTREGA e codigo/rotulo coincidem tanto em ClienteRegiaoEntrega quanto em ClienteRegiao. Isso sustenta candidato a regiao, sem distinguir o cadastro sem prova adicional. Leitor isolado e somente leitura; nenhuma carga.

## CPA3: manifesto candidato do historico de Obras (2026-11-26)

- Manifesto privado 2a9c9d8f: 1.535 eventos candidatos em 1.214 Obras, 1.432.860 bytes. Preserva representacao original, chave da Obra e identidade do evento. Exclui 1.560 sem Obra e um de regiao ambigua. Teste offline: 500 iniciais + 1.035 retomados, repeticao zero e conflito recusado. Nao e ensaio PostgreSQL, prova de escopo ou autorizacao de escrita.

## CPA3: ensaio PostgreSQL do historico de Obras (2026-11-26)

- Manifesto 2a9c9d8f ensaiado em PostgreSQL descartavel sem rede ou volume compartilhado. Quatro checkpoints (500/500/500/35); segundo lote revertido antes do commit e retomado, zero duplicatas no replay, 1.535 payloads conferidos por igualdade JSONB. Role sem BYPASSRLS teve leitura cruzada vazia, insert cruzado e update negados no destino de ensaio. 2,988 s na janela medida, sem estimar HML. Nenhuma escrita HML/operacional.

## CPA3: reversao pos-commit do historico de Obras (2026-11-26)

- Manifesto 2a9c9d8f: ensaio PostgreSQL descartavel de reversao pos-commit por escopo/lote e igualdade com o estado gravado. Arquivou 499/500 com 499 recibos na mesma transacao, preservou uma edicao posterior, 1.035 eventos do outro lote e uma sentinela de outro escopo. Rollback nao deixou estado parcial; repeticao zero; DELETE e UPDATE de conteudo negados. Nenhuma escrita na HML ou operacional.

## CPA3: migration canonica de Obras em backup restaurado (2026-11-26)

- HML em leitura restrita: obras, obra_empresas e obra_locais ausentes. Backup pos-Marcas c33c96f4 restaurado em clone isolado (17.472 clientes; 412.802.071 bytes no banco), sem reaplicar ACLs e com roles de referencia NOLOGIN. Migration canonica 012 (blob 38f685ab) criou as tres tabelas com RLS forcada. Rollback removeu o delta e conservou a contagem. Nenhuma escrita na HML, nenhum ensaio de ACL efetiva ou carga historica nesta rodada.

## CPA3: ACL e integridade dos vinculos canonicos de Obras (2026-11-26)

- Clone restaurado c33c96f4 com papel da aplicacao reproduzido NOLOGIN/NOBYPASSRLS. A 012 nao concede acesso por padrao. ACL candidata apenas no clone: sem ClienteEmpresa, vinculo recusado; local de outro cliente recusado. Com ClienteEmpresa sintetico, Obra e vinculos visiveis no Grupo, local vinculado inativo; outro Grupo viu 0/0/0. Rollback removeu o delta, mantendo 17.472 clientes. Na HML em leitura restrita: zero ClienteEmpresa e 16.087 ClienteLocal visiveis, nenhum ativo. Nenhuma escrita HML.

## CPA3: fontes nativas de ClienteEmpresa (2026-11-26)

- EXETPS isolada em READ_ONLY: 22.895 clientes, 1.181 com CODIGOGRUPO positivo e todos conciliados com GrupoClientes (23 grupos de clientes, nao empresas). PlanoMensalidadeClientes vazio; DivisaoCreditoClientes tem uma linha sem codigo de empresa positivo e nao tem chave de cliente. Nenhuma das fontes comprova ClienteEmpresa. Nenhuma escrita.

## CPA3: cobertura Base44 de vinculos ClienteEmpresa (2026-11-26)

- Referencia Base44 b0586b8c e schema do ERP Integra confirmam Cliente.empresa_id, empresa_dona_id e empresas_compartilhadas_ids, sem entidade ClienteEmpresa/Obra retornada. Consulta autorizada dos campos minimos: um cliente visivel, campos de titularidade divergentes, dois IDs compartilhados e sem coincidencia numerica com a Obra candidata. Nao prova vinculo TID. Nenhuma alteracao Base44/HML.

## CPA3: vigencia candidata e chaves dos precos do legado (2026-11-26)

- Exports de Precos verificados pelos recibos: seis cabecalhos, 5.162 itens, zero chaves (tabela,material) duplicadas e zero cabecalhos ausentes. Conversao candidata Clarion (dias desde 1800-12-28): 2024-08-26 a 2030-12-01, zero intervalos invalidos. 1.027 materiais com sobreposicao entre tabelas distintas; nao colapsar tabelas. 4.464 precos positivos; promocao nula em 4.502 e zero em 660, sem vigencia presumida. Nenhum preco aprovado ou gravado.

## CPA3: fontes nativas independentes de vigencia de Precos (2026-11-26)

- EXETPS em READ_ONLY: tres ajustes de cabecalho, nenhum com data DD/MM/AAAA para confirmar vigencia; parametros de tabela vazios; 48.866 ajustes de itens identificados. EMP03 isolada: nenhuma linha com chave fiscal numerica de 44 digitos e data de emissao no intervalo testado; nenhuma nota com CODIGOTABELAPRECOS positivo. Nenhuma confirmacao nativa de data ou empresa; zero escrita.

## CPA3: Cadastros Gerais publicado na HML (2026-11-26)

- API e web `a470accb92a7e70d51f20c461f663c3012d006f6` r2 publicadas juntas em `https://hml-erp.cpaferroeaco.com.br/cadastros`. Meta publica, HTML byte a byte, readiness e tela de login conferidos. Financeiro/historico desligados; sem migration, grants, carga nem operacional. Aceite autenticado CPA/3Z pendente de sessao.
- Backup fresco `hml-20261126T174922Z-3f31aceb` (47.790.080 bytes), 26 tabelas, restauracao independente sem rede com 17.472 clientes e ACK externo por SHA-256 `2fd5fe00dd6597d22ecd0dc3c1c977376483514cde31abef5503bdab8d62b606`. API/web `a305a143` preservadas paradas para retorno.
- Dashboard: cabecalho existente compacto e responsivo, com filtro de periodo bloqueado sem permissao, em WIP separado na VPS. 18 testes focados remotos passaram; nao empacotado nem publicado.

## CPA3: aceite de Cadastros r2 bloqueado e retorno verificado

- Sessao real abriu Cadastros sem janela de entidade; expandir Pessoas nao abriu lista, mas Abrir de Clientes ficou desabilitado e os seletores de CPA e 3Z dispararam alerta. Nao foi possivel medir trafego de listagem, busca ou paginacao autenticada. Retorno previsto de API/web para `a305a143` efetuado e confirmado por meta, HTML e readiness. Sessao continuou autenticada no Grupo; troca 3Z tambem alertou no retorno. Causa ainda nao comprovada; sem mudar perfil, banco ou operacional.
- Dashboard em WIP remoto: contagem ausente, vazia ou booleana nao e mais aceita como zero oficial; zero numerico continua valido. 18 testes focados passaram. Sem pacote ou deploy desse WIP.

## CPA3: cota do navegador e candidata de Cadastros

- API e web em `a305a143` confirmadas novamente. O alerta autenticado identifica `QuotaExceededError` em `erp_runtime_scope`. WIP usa token existente como fallback sem limpar dados, conserva a sessao em falha e nao muda o RBAC. 38 testes focados passaram, incluindo contexto nos headers HTTP e recusa de Empresa nao autorizada. Audit, lint, typecheck e build passaram no checkout remoto; suite completa nao verde no executor VPS. Sem commit de codigo, candidata ou deploy.
- Dashboard em andamento separado: indicador de Produtos deixa de usar amostra como total e distingue sem acesso, carregando, indisponivel e zero oficial. Ainda sem aceite de navegador ou pacote.

## CPA3: validacao completa da correcao de sessao

- Correcao da cota isolada em checkout de `8714588b`: Chrome nao-root iniciou com sandbox no perfil AppArmor existente, sem mudar a politica do host. Suite Linux 3.051/3.051; audit, lint, typecheck, build e diff check passaram. Dashboard fora do lote. HML permanece `a305a143`; nao houve publicacao.

## CPA3: contagens oficiais no Dashboard

- Dashboard na rota existente: cabecalho compacto e Clientes/Produtos Cadastrados usam o filtro canonico de Cadastros, cache por contexto e empresas do Grupo, sem total inferido da pagina. Zero confirmado, carregamento, indisponibilidade e falta de acesso sao estados distintos. Nao e total de ativos nem aceite em HML. Audit, lint, typecheck e build passaram; suite protegida 3.050/3.051 antes da correcao exclusiva de teste. Os 35 testes focados passaram depois que as duas verificacoes passaram a reaproveitar o mesmo conjunto exato de trechos permitidos, sem trocar o hash historico.

## CPA3: prova de contexto das contagens do Dashboard

- Teste de integracao extrai as duas consultas reais do Dashboard e usa o bridge canonico HTTP com fonte sintetica. Grupo, CPA e 3Z enviam o filtro de Cadastros; visao Grupo inclui a lista de empresas no cache; sem acesso nao consulta. Contagem HTTP nao usa pagina nem fallback local. 17 testes focados, lint direcionado e diff check aprovados. Sem alteracao de runtime ou deploy; aceite com login real pendente.

## CPA3: backup externo de 27/11 e branch de Cadastros

- HML `a305a143`: API e HTML conferidos; 26 GiB livres. Backup agendado `hml-20261127T063010Z-5a0c4d7b`, restauracao comprovada no recibo, 47.790.080 bytes, copiado diretamente ao HD externo e confirmado por SHA-256 `48235eb23284d00b1175cfc0e7c2033947dd2abde3b9f134cb9f454d481e6475`; ACK canonico registrado. Sem prune, deploy ou operacional.
- Branch exclusiva `codex/cadastros-hml-c2dcf435`: CI 45882138846 SUCCESS para `c2dcf435`; VM no D: ainda nao iniciada, nenhum pacote gerado.

## CPA3: prova sintetica do consolidado de precos (2026-11-27)

- PostgreSQL embutido descartavel: oito verificacoes com RLS forcada e papel somente leitura. Grupo consolida empresas permitidas sem duplicar; CPA e 3Z veem seus eventos; outra Empresa, outro Grupo e contextos incompletos nao leem; UPDATE negado. Eventos arquivados excluidos e decimal preservado. Dados inteiramente sinteticos: nao equivale a ACL da API, permissao de acesso real ou aplicacao dos oito eventos legados. Sem escrita na HML.

## CPA3: export por cursor do Base44 (2026-11-27)

- ERP Integra, contagens visiveis pelo acesso atual: Fornecedor 4, Produto 871, GrupoProduto 91, SetorAtividade 11, Empresa 2, UnidadeMedida 14, Marca 6, CentroCusto 14. Clientes nao consultados. Export direto de Fornecedor em duas paginas, quatro IDs e codigos distintos, campos de identidade/estado/escopo, 1.333 bytes na VPS privada, SHA `d95a84bc96ce6f050b426cb37eac991fff40a2dc0f4b18c6c35faaf06442313b`. Zero coincidencias literais com codigo/codigo_legado no manifesto dos 789; isso nao prova identidade nem autoriza fusao. Sem alteracao no Base44 ou HML.

## CPA3: Produtos Base44 conciliados por ID (2026-11-27)

- Exportacao direta: 871 Produtos visiveis em 35 paginas por cursor, contagens inicial/final iguais, 871 IDs unicos. VPS privada: 277.945 bytes, SHA-256 `0afb458057b4b952f3d3d9edecca20db7e4d672e6657e8949b15b3da746d96b9`. Manifesto ja aplicado `8cfcc611`: 273/273 IDs encontrados, codigos literais intactos, estado atual Base44 Ativo nos 273 (nao comparar com a classificacao candidate do preflight).
- Restam 598 fora do manifesto anterior (597 ativos e um inativo): zero colisao literal com os 273 e zero codigo ausente. Em 221, os campos de Empresa, GrupoProduto, Setor e unidade principal estao presentes; ainda comprovar os vinculos no destino. Em 323 falta atribuicao de Empresa e em 54 falta tanto GrupoProduto quanto Setor (contagens podem se sobrepor). Sem carga ou alteracao de dados. Recibo v2 `5dd282dceb96bddb1c7f29f844ad320a25824ae4c09c2be5623427b3a2ae84c2`.

## CPA3: referencias dos 221 Produtos do Base44 (2026-11-27)

- Export direto: 91 GruposProduto, 11 Setores, duas Empresas e 14 Unidades, IDs unicos e contagem inicial/final igual. Arquivo privado 16.427 bytes, SHA `885ddab0975ee7844821b81fa503c3afa41e0bb2ab5d5d3091e0e7ca06ff2b38`. Dos 221 Produtos, todos com Empresa mapeada no mesmo Grupo e unidade literal ativa; zero IDs de GrupoProduto e de Setor encontrados no export atual. Faltam 55 IDs distintos de GrupoProduto e nove de Setor. Nenhum apto para carga. Recibo `755b445e`.
- Cruzamento por 273 Produtos ja gravados, preservando ID, codigo literal e Empresa: 92 referencias de Setor com candidato unico, 129 sem candidato; zero candidatos de GrupoProduto. 87 dos 221 constavam no preflight anterior. Candidato observado nao comprova vinculo nativo, nem reativa cadastros. Recibo `0bbb6c21`; sem escrita.

## CPA3: cobertura dos IDs historicos de Setor (2026-11-27)

- Lixeira Base44 consultada somente por ID: zero dos 55 GruposProduto e dos nove Setores ausentes retornaram. No acervo, o CSV recuperado de GrupoProduto (91 linhas) nao coincide com os IDs procurados. O mapa historico dos 11 Setores localiza a referencia nativa nos 221 Produtos; 151 conferem Grupo e Empresa na origem, 70 permanecem sem essa conciliacao. Nenhum Produto passa os dois vinculos; sem escrita. Recibo privado `bdccb739dda4949f7475dc8af58be32f326dc53f8e96f0b9fb056142529d2a11`.

## CPA3: snapshot nativo de maio para GrupoProduto (2026-11-27)

- Dois exports somente leitura do mesmo app Base44 recuperados no acervo privado: 138/221 Produtos encontram o ID historico de GrupoProduto no mesmo Grupo de origem e os 221 encontram Setor. Entre os 138, 87 tambem conferem Empresa e Grupo no mapa de Setor, e 43 tem ambas as referencias ativas na evidencia consultada. Nenhum dos IDs historicos GrupoProduto e ID original do pacote de Grupos conciliado: 138 codigos literais unicos sao apenas candidatos a crosswalk. Nao usar codigo sozinho para liberar carga. Recibos privados `c45c7e9f` e `0861e09f`. Sem escrita.

## CPA3: recorte de 43 Produtos bloqueado por Grupo inativo (2026-11-27)

- Os 43 candidatos possuem codigo literal unico, nome/natureza exatos e Empresa/Grupo coerentes no cruzamento historico. Os cinco GruposProduto candidatos correspondentes estao inativos tanto no pacote conciliado como no export atual (43/43 Produtos). Zero apto sob o contrato ativo; manter os 51 Grupos inativos preservados. Recibo privado `9c18bfcc0dcc46028db1adf83f4586a2a444ea75eb90c505db5b26ca8f0b0f01`. Nao houve carga, reclassificacao ou reativacao.

## CPA3: Centros de Custo e conta 3.1.01 no Base44 (2026-11-27)

- 14 Centros exportados em duas paginas; os 13 do manifesto `57d3cbbb` correspondem ao export anterior por ID, codigo literal, Empresa, estado e pai (13/13 em cada). O 14o ja estava na origem e segue sem Empresa/pai. Recibo `d6c5b3cd`; nao reaplicar nem inventar vinculo.
- Consulta dirigida confirmou uma conta `3.1.01` analitica e ativa, sem Empresa proprietaria no Base44. CC001 e CC011 tem Empresa, mas nao tem conta padrao e nao vinculam a conta por esse campo. Nao comprova uso na venda da CPA; CC011 permanece fora. Recibo privado `6dc16eeb`. Sem alteracao na HML/operacional.

## CPA3: Plano de Contas Base44 conferido (2026-11-27)

- 26 contas visiveis em duas paginas, mesmas 26 identidades do export anterior e 21/21 do preflight. Codigos contabeis e sequenciais internos preservados separadamente, 26/26; escopo, estado/tipo e pai tambem 26/26. 12 analiticas ativas, nenhuma conta com Empresa proprietaria, quatro pais distintos ausentes da origem visivel/lixeira/snapshots de maio e zero ciclo encontrado. Nao criar pais nem vincular conta por Empresa. Recibo privado v2 `ae00ae41bdb5bc9dd9419fa6e5ff19a9dfae9b8bcf2bd553ea97435d588b6e16`; sem carga.

## CPA3: ensaio da arvore de 21 contas (2026-11-27)

- PostgreSQL embutido descartavel, export e preflight fixados por SHA: 21/21 contas conciliadas por ID, escopo, pai, dois codigos e estado; nove analiticas ativas. Replay zero; FK recusou pai inexistente e restricao recusou Empresa artificial. Somente tabela de revisao, sem restauracao integral ou plano operacional. Recibo `645e1eb2f3b279de25f36d5ddc71ec55d62e7f6fe8bef4843927dce7d81a2fc5`. Sem alteracao na HML.

## CPA3: cobertura contabil dos titulos Base44 (2026-11-27)

- A consulta ao catalogo SQL da copia isolada EMP05, em modo somente leitura, encontrou zero linhas em `CentroCustosPedidos` e `NotaFiscalSaidasRateioCentroCusto`. Leitor desligado e estado `exited` conferido. Resultado restrito a esse snapshot; nao comprova o uso de CC011. Sem escrita na HML ou no operacional.

- Consulta dirigida pelo Grupo e Empresa dos Centros CC011/CC001: 2 e 4 titulos visiveis, respectivamente; zero vinculo preenchido com Pedido, Centro de Custo ou Plano de Contas. Campos existem em ContaReceber, mas esse recorte nao comprova uso comercial nem substitui o rateio nativo. Recibo privado `8b03688fd1e7720266942db101b0e1ded3ef9ded4b7cb5b02a5e89be36e65347`. Sem carga ou alteracao.

