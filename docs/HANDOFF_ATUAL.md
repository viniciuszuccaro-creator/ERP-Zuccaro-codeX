## Cadastros — diagnóstico após retorno de 787ebae3

- **Expedição #625, tentativa independente do HD Externo:** nenhum tar `574771aa` ou `ce5a5a5e` nas áreas privadas consultadas da VPS e no diretório de validação do D:. Na VM isolada, checkout limpo de `574771aa7a3e04c2986b5c5ab2056cb3a20cf0d5`, cerca de 5,4 GiB livres e PONG do registro npm. O primeiro `npm ci` excedeu 240 s durante a instalação web; sem erro de rede conclusivo. Processo encerrado, logs privados preservados. API e empacotador não chegaram a rodar. Próximo: receber o tar verificado pelo canal privado ou montar em executor Linux limpo mais rápido; conferir manifesto, depois ensaiar no clone. Sem publicação, carga ou alteração na HML.

- **Baixas de Fornecedores #626, revisão para decisão de escrita em HML.** Nuvem reconferiu os checks do SHA `7b7e850c14fc568d94ef8348134fbd9970084e23` e reexecutou os nove testes focados, todos aprovados. A prévia somente leitura registrou 9.963 + 141 pendentes, zero existentes. A prova do clone `c4e96bcf` cobre aplicação e reversão, repetição sem novas alterações, igualdade de contagem e checksum nas três tabelas financeiras comparadas e fechamento da janela; interrupção após commit foi ensaiada no adaptador, com repetição exercitada no CLI exato.
  - **Decisão de Vinícius**: aprovação específica de aplicação do manifesto `e9af1359` e delta `20f7f96f`, limitada ao histórico de Fornecedores, sem efeito em saldo ou pagamento. Uma eventual reversão exige decisão própria ligada ao recibo de aplicação.
  - **HD Externo**: antes de solicitar a decisão, revalidar o backup restaurável e o preflight somente leitura no destino. Manter privadamente a prova do ator, Grupo, Empresas, banco, schema, papel, cluster e OIDs, mais os hashes do manifesto, backup e delta. Se aprovada a escrita, conciliar as duas contagens, auditoria e invariantes financeiras, fechar a janela e confirmar recusa de nova conexão e de nova operação pela conexão anterior. A HML segue sem carga deste lote.

- **Comercial 360 e Expedição #625 na composição `ce5a5a5e`:** 14 testes passaram com dados sintéticos. Confirmada a presença do HEAD `574771aa` no SHA do pacote. A composição persistida passou por Cliente, Orçamento, Pedido, entregas fracionadas e financeiro interno. A API confirmou baixa parcial, repetição idempotente, auditoria e saldo `0.00` por parcela na releitura da mesma aplicação. Os testes também confirmaram isolamento por Empresa e recusa após revogação de acesso. HD Externo: repetir no clone autenticado para revenda e produção em CPA e 3Z, abrir nova sessão para conferir a quitação e registrar o vínculo contábil efetivo por Empresa. A conta `3.1.01` segue comprovada no Grupo. Ensaio local sem emissão ou cobrança real.

- **Preços vigentes #609 na composição `ce5a5a5e`:** passaram 25 testes de API e snapshot com dados sintéticos. Listagem e detalhe HTTP preservaram o código literal `001` e a edição conjunta de cabeçalho e itens após reiniciar a aplicação. Falha em item reverteu a operação conjunta. Nuvem reconferiu o hash do tar original `59ad0919` (`1bb03fcbba8a3d7919caeb4895d133563b68089e564ee2f55cbb6b982db25964`). HD Externo: conferir o recebimento privado e repetir a leitura autenticada em clone. Para a `001` vista em Casa, preservar a sessão e capturar versão, contexto e origem efetiva antes de atribuir Empresa. O ensaio sintético mantém pendente a procedência da tabela real.

- **Cadastros no Chromium, contraprova Nuvem em `ce5a5a5e`:** 10 testes passaram com `CHROME_BIN=/usr/bin/chromium`, incluindo entrada e expansão sem leitura antecipada, prefetch após troca de Empresa, grades paginadas de Fornecedores, Produtos, Clientes e Preços e descarte de resultados após troca de escopo. Uma consulta por abertura e reabertura nas grades medidas. Em execução local sintética, primeira abertura/reabertura: Fornecedores 120/71 ms, Produtos 54/63 ms, Clientes 61/57 ms. HD Externo: repetir com login, percursos iniciados em Comercial e Cadastros e registrar o iniciador de cada chamada. Aceite autenticado pendente.

- **Relatório de Vendas positivo, prova parcial do HD Externo:** clone restaurado de `ed4e2875`, API `513f1589` e web local `1610a471a97b0df147e48d8d7057d0123dc90c34`. Passaram 34/34 testes focados e build Vite. Tar web SHA-256 `a26dd820040e7fea2627bee6f094611114058fa9086cdf111850b2be4ea8a869` conferido na VM. Chrome com login sintético: pelo botão Relatórios do cabeçalho, Grupo CPA, período 01–02/12/2026, exibiu 2 pedidos, R$ 300,25 e ticket R$ 150,13, iguais ao resumo HTTP já verificado para o recorte. A troca para CPA não completou a navegação até o relatório dentro do ensaio; 3Z não foi rodada. Não é aceite do pacote integrado nem prova de equivalência visual nos três contextos. Próximo: Nuvem confirma CI e disponibiliza `ce5a5a5e` pelo canal privado; HD Externo repete os três contextos com API/web no mesmo SHA. Sem alteração na HML ou no operacional.

- **Pacote geral para validação em clone:** a Nuvem compôs `ce5a5a5ead56b158fd98768542964c855a4d714e` a partir de `08efb7bf` e da #633 `98e7d80c`. Passaram 45 testes locais de interface, incluindo Vendas no Chromium. Na mesma composição passaram 51 testes locais de backend, cobrindo isolamento de contexto, resumo de Pedidos, snapshot de Preços e entregas fracionadas com repetição idempotente. API e web têm o mesmo SHA. Os 2.242 arquivos do tar foram relidos e conferidos por tamanho e SHA-256 contra o manifesto. Manifesto e marcadores conferidos para Fornecedores em leitura e Expedição fracionada. Arquivo `erp-ce5a5a5e-validacao.tar.gz`, SHA-256 `de7f83dac4146b6b80cbc4836237b4148e67ed8093d8382abd0eb0b0212098ac`, estado `UNPUBLISHED_VALIDATION`. O [CI da #633](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46951026282) passou no SHA exato `98e7d80c` com backend, frontend e composição Comercial–Expedição. O job de empacotamento HML foi ignorado nesse run. O SHA combinado `ce5a5a5e` tem evidência local. Próximo passo do HD Externo após recebimento privado: no clone autenticado, conferir o mesmo período e exclusão de cancelados em Vendas e Dashboard, comparar Grupo CPA, CPA e 3Z e registrar zero oficial, acesso restrito e indisponibilidade. Sem instalação em HML ou aceite funcional.

- **Cancelamentos #632, contraprova HD Externo:** checkout Linux isolado `36e90fe8`, lockfile backend idêntico ao executor, `node --import tsx --test tests/db-tenant-context.test.ts` passou 12/12, zero pulados. Incluiu aborto HTTP, continuidade em novo escopo, contexto encerrado sem SQL posterior e classificação apenas de resposta interrompida. Tar `6b74cf97` não localizado no canal privado consultado; ainda não é contraprova com o pacote compilado e banco restaurado. Nuvem está trabalhando nos totais oficiais de Relatórios; HD Externo não altera a mesma tela e retesta depois da entrega. Sem HML ou operacional.

- **Relatórios, origem do zero no build HTTP:** `RelatorioVendas` → `filterInContext('Pedido')` → `entityListSorted`. Em `base44Client.js`, a ponte HTTP só trata entidades do piloto com entrada em `http.entities`; `Pedido` não atende a essa condição e a função cai em `localBase44.functions.invoke`. O Dashboard chama o cliente específico `pedidos.list` e recebe o resumo oficial. Não corrigir adicionando `Pedido` globalmente ao piloto: isso não preserva o contrato de resumo de Grupo, os filtros nem o significado de faturamento. Nuvem: usar o contrato canônico no relatório existente, distinguir valor de pedidos de faturamento e não exibir zero quando indisponível. HD Externo repete `3164ef35` nos três contextos após receber a candidata. Diagnóstico de código sobre prova já executada; sem deploy ou escrita.

- **Dashboard → Relatórios, divergência visual com valores positivos (HD Externo):** clone descartável `ed4e2875`, web local `bb6e17b5`, API `513f1589`, Auth de ensaio. Grupo exibiu 2 pedidos, R$ 300,25 e ticket R$ 150,13 no Dashboard. O atalho abriu Vendas no Grupo e preservou datas de 01 a 02/12/2026; Relatórios exibiu 0 pedidos, R$ 0,00 e ticket R$ 0,00. A implementação de `RelatorioVendas` consulta lista via `filterInContext('Pedido', ..., 9999)` e agrega localmente, diferente do resumo canônico do Dashboard. O zero visual não foi conciliado; não promover. Nuvem: ligar o relatório ao mesmo contrato oficial e preservar permissões, filtros e estados de indisponibilidade; testar UI com valores positivos nos três contextos. A cópia sintética, API, banco e túnel foram encerrados pelo roteiro. Sem alterações em HML ou operacional.

- **Pedidos não zero, contraprova HTTP HD Externo:** cópia descartável de `ed4e2875`, API `513f1589`, Auth de ensaio com identidade, papel restrito. Criados Cliente–Empresa e condição com parcela de 100% por Empresa, sem desligar FKs/RLS; oito pedidos sintéticos (quatro por Empresa). Resumo HTTP 200 nas duas Empresas e Grupo: um pedido válido por Empresa, valores `100.125000` e `200.125000`; Grupo com dois, `300.250000` e ticket `150.125000`. Cancelados, anterior ao início e no fim exclusivo não entraram; pedido exatamente no início entrou. Sem token 401. Limpeza via banco `postgres` removeu a cópia, devolveu NOLOGIN e desligou a instância. Prova de API, não equivalência visual Dashboard/Relatórios nem aceite do pacote integrado. Sem HML ou operacional.

- **Pedidos não zero, preparação HD Externo:** tentativa na base descartável derivada de `ed4e2875` abortou antes de criar pedidos: as duas Empresas têm perfil ativo, mas nenhuma tem vínculo Cliente–Empresa elegível nem condição de pagamento ativa vinculada no clone. Diagnóstico por leitura separada. A limpeza inicial removeu a base mas tentou devolver NOLOGIN pela própria base removida; recuperação pelo banco `postgres` confirmou ausência da cópia descartável, NOLOGIN restaurado e instância desligada. Próximo: criar vínculos e condições sintéticos apenas na nova cópia, usar cleanup via `postgres` e ensaiar fronteiras de data, cancelados e valores positivos sem relaxar FKs/RLS. Nada escrito em HML ou operacional.

- **Pedidos, comparação Grupo/Empresas no clone (HD Externo):** API `513f1589`, Auth sintético com contexto de identidade e clone `ed4e2875`, mesmo período 01–02/12/2026 e exclusão de cancelados. Grupo `somente_resumo` e duas Empresas responderam 200; quantidade, valor, ticket médio calculado sobre a soma, período e filtro coincidiram. O recorte tinha zero pedidos: prova de zero oficial consolidado, não de valores positivos nem de equivalência visual Dashboard/Relatórios. Próximo: usar cenário sintético não zero com CPA e 3Z, cancelamentos e fronteiras de data no clone descartável. API/banco encerrados, sem escrita em HML ou operacional.

- **Pedidos, contraprova Auth no clone (HD Externo):** repetido o teste de `40b26345` com API `513f1589`, backup `ed4e2875`, provedor sintético, `AUTH_DATABASE_URL` ativa e conexão de identidade executada pelo mesmo papel restrito do clone, sem grants extras. Login 200; resumo do Grupo `limit=0` retornou 200 `somente_resumo`, CPA e 3Z retornaram 200 e teste sem token retornou 401. O `PEDIDO_RESUMO_UNAVAILABLE` reproduzido sem contexto Auth não ocorreu nessa montagem. Não comprova totais nem correlação retroativa dos 503 do Chrome. Roteiro devolveu NOLOGIN e encerrou API/banco. Próximo: usar essa montagem no Chrome com pacote integrado e comparar os indicadores e Relatórios sob o mesmo período e escopo. Sem HML ou operacional.

- **Correlação de contexto no clone (HD Externo):** navegador com web `bb6e17b5`, API `513f1589`, login sintético e PostgreSQL `ed4e2875`. Na sessão que percorreu Grupo → CPA → 3Z e abriu Relatórios em escopo Empresa, instrumentação no loopback associou por ID um `TENANT_CONTEXT_EXPIRED` a `/api/v1/produtos` com conexão fechada antes de concluir a resposta. Três respostas 503 em Pedidos foram concluídas e não compartilhavam esse ID; uma requisição posterior de Pedidos retornou 200. Não atribuir os 503 à expiração: próxima prova deve identificar códigos de erro e chamadas por etapa. Instrumentação não altera o pacote; túnel/API/banco encerrados. Sem HML ou operacional.

- **Expiração de contexto, reprodução controlada HD Externo:** API `513f1589` no clone `ed4e2875`; cliente abortou três GETs autenticados de Produtos após 25/75/150 ms, sem trocar Empresa. Todas observaram abort no cliente; servidor registrou `TENANT_CONTEXT_EXPIRED` no fluxo de Produtos/guard. Pedido sem cancelamento retornou 200 logo depois, e sem token 401. `app.ts` marca o contexto encerrado em `finish` e `close`; preservar essa proteção. A prova demonstra reprodução por cancelamento, não identifica a chamada exata da troca no Chrome nem comprova erro visível ao usuário. Próximo: correlacionar cancelamento e request ID na troca; avaliar ruído de log sem reativar contexto encerrado. API/banco encerrados; HML e operacional intactos.

- **Troca CPA → 3Z, classificação das chamadas de sessão:** no código de `bb6e17b5` há três usos do mesmo caminho: POST de login e GET de revalidação em `erpHttpSession.js`; GET com parâmetro `guard` em `httpApiClient.js` para `entityGuard`. Entre os iniciadores do guard estão `Button`, `ProtectedAction`, `ProtectedSection` e verificações do Layout. O Layout agrupa apenas chamadas simultâneas com payload igual. O total de 47 do recibo `3cd086a7` mede o caminho, sem distinguir esses usos. HD Externo: coletar método, presença de `guard`, iniciador, fase da troca e status, sem registrar o valor de `guard`, query completa ou credenciais. Nuvem usa essa distribuição para localizar o ponto de repetição antes de mudar cache ou RBAC.

- **Relatórios, correlação de erros no clone:** recibo `a4cadecd` ligou um `TENANT_CONTEXT_EXPIRED` de Produtos a uma conexão que fechou antes da resposta pelo mesmo request ID. Os três HTTP 503 concluídos de Pedidos são eventos distintos. No código de `513f1589`, o status 503 pode vir de `AUTH_UNAVAILABLE`, `PROFILE_UNAVAILABLE` ou `PEDIDO_RESUMO_UNAVAILABLE`. Falta capturar apenas `error.code`, request ID, fase da troca e se a chamada era resumo da Empresa ou do Grupo, sem registrar a resposta completa. A #632 `5b8749a7` compõe sem conflito com este HEAD e está em rascunho, ainda sem execução de CI visível na API do GitHub.

- **Composição local #631 + #632:** a Nuvem aplicou `36e90fe8` sem conflitos sobre `228be248`, incluindo Relatórios, Cadastros, Preços e Expedição. No SHA local `08efb7bf`, passaram 39 testes de backend (contexto, Pedidos, Expedição e persistência) e 20 de interface, incluindo Chromium. Nenhum pacote foi gerado para essa composição. CI remoto da #632 e recibo do HD Externo sobre os 503 continuam pendentes.

- **Vendas, candidata #633:** em `1610a471`, os cards de quantidade, Valor dos pedidos e ticket usam o resumo oficial no modo HTTP. O contrato recebe período civil com fim exclusivo, exclusão de cancelados e status canônico quando aplicável. Os gráficos e o export mantêm a lista existente. Typecheck e 36 testes focados aprovados. Nuvem acompanha o CI da [PR #633](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/633). HD Externo valida em clone os totais positivos de Grupo, CPA e 3Z e a distinção entre zero oficial, acesso restrito e indisponível. Em `98e7d80c`, Chromium montou `RelatorioVendas` com o cliente HTTP real e respostas sintéticas: Grupo R$ 300,25 e ticket R$ 150,13, CPA R$ 100,13, 3Z R$ 200,13, além de zero oficial, 403 e 503. Confirmou período de 01 a 02/12 com fim exclusivo no dia 03 e exclusão de cancelados. Os 36 testes passaram. Aceite autenticado em clone segue pendente.

- **Pedidos, valores positivos em clone:** `9c3c757a` confirma dois pedidos elegíveis, soma do Grupo de 300,250000 e ticket de 150,125000, excluindo cancelados e respeitando o início inclusivo e fim exclusivo. A aba Vendas de `513f1589` ainda soma `valor_total` da lista da fachada, limita o universo à resposta e exclui apenas o literal `Cancelado`. Para igualar indicadores, Nuvem deve ligar os cards de Vendas ao resumo oficial com os mesmos filtros, mantendo gráficos e export no contrato atual até haver agregações compatíveis. Aceite visual pendente.

- **Pedidos e cancelamentos #632, regressão ampliada:** no SHA `36e90fe8`, passaram 37 testes de backend de contexto, serviço e HTTP de Pedidos, e 27 testes de Dashboard, incluindo Chromium. Ausência de resumo segue indisponível em vez de zero, e mudança/revogação de escopo descarta o resultado anterior. Na amostra do clone, os códigos dos três 503 permanecem pendentes. O [CI da PR #632](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46948150807) passou no SHA exato, incluindo backend com PostgreSQL.

- **Cancelamentos #632, pacote de clone:** Nuvem conferiu o tar `erp-36e90fe8-cancelamento-clone.tar.gz` de 4.146.807 bytes, SHA-256 `6b74cf97cec592aa186e0f3263519f70b8126e4aed5a95fc778c74b46ea47af4`. Os 2.240 arquivos batem com o manifesto, API/web confirmam `36e90fe8` e o bundle da API inclui `CLIENT_REQUEST_CANCELLED`. Estado `UNPUBLISHED_VALIDATION`. HD Externo: após recebimento privado, reproduzir cancelamento de Produtos e correlacionar por request ID, mantendo registro separado dos 503 de Pedidos. CI remoto e aceites pendentes.

- **Contexto HTTP, classificação de cancelamento:** a candidata `6af2bfbb` registra `CLIENT_REQUEST_CANCELLED` com request ID quando `TENANT_CONTEXT_EXPIRED` chega após a conexão fechar antes de concluir a resposta. A mesma exceção em resposta ativa e os demais erros continuam no tratamento habitual. A regressão falhou antes; após o ajuste, 12 testes e typecheck passaram. Sem alterações na validade do contexto ou no SQL. Nuvem verifica CI e HD Externo correlaciona a troca autenticada antes de compor uma sucessora. A [PR #632](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/632) porta o recorte isolado sobre a integração em `5b8749a7`. Typecheck e os 12 testes passaram nesse SHA. CI remoto a confirmar. Em `36e90fe8`, o ensaio HTTP percorreu o middleware real após o aborto. Confirmou um único evento com o ID da requisição cancelada, zero logs de erro, nenhum SQL antigo e 200 no novo escopo. Os 12 testes passaram. CI do novo SHA a confirmar.

- **Contexto HTTP, contraprova Nuvem:** em `eb2fbcf6`, cancelamento real do cliente HTTP fechou a resposta em loopback. Uma operação atrasada da requisição antiga recebeu `TENANT_CONTEXT_EXPIRED` e nenhum SQL antigo chegou ao pool sintético. A requisição nova respondeu 200 e o pool recebeu somente os IDs do novo escopo. Onze testes locais passaram. A prova demonstra um mecanismo possível para o log observado e preserva a expiração. HD Externo deve correlacionar o mesmo request ID com cancelamento, status e rota da sessão autenticada antes de concluir a causa em Relatórios ou Cadastros.

- **Relatórios, captura CPA → 3Z (HD Externo):** clone `ed4e2875`, web `bb6e17b5` e API `513f1589`. Janela CDP não truncada da troca registrou 47 chamadas ao caminho `/api/v1/auth/session`, 40 respostas 200 observadas na amostra; sete ainda sem resposta capturada, não classificadas como erro. Nenhum GET aos caminhos exatos `/api/v1/pedidos` ou `/api/v1/produtos` nessa janela; após clique, Relatórios abriu em escopo Empresa e mais 14 respostas de sessão 200 foram observadas. O log da API registrou `TENANT_CONTEXT_EXPIRED` no fluxo de Produtos durante a execução; sem associação a requisição da janela filtrada. Próximo: capturar subrotas e correlacionar por request ID sanitizado, antes de atribuir a falha à troca. Túnel/API/banco encerrados; sem HML ou operacional.

- **Relatórios #631, navegação validada em clone:** o HD Externo confirmou atalho, período e escopo em Grupo CPA, CPA e 3Z usando web `bb6e17b5` e API `513f1589`. Nuvem confirmou que não há delta em `server/` entre esses SHAs e que os dez testes de ciclo de vida do contexto passaram em `bb6e17b5`. O código invalida o contexto no `finish` ou `close` HTTP. Consultas com contexto estável foram 200 no clone. Para explicar `TENANT_CONTEXT_EXPIRED`, o HD Externo deve correlacionar por requisição o início, cancelamento e retorno durante a troca. Aceite de totais e do tar unificado pendente. Recibos `3d2cd243` e `c0d466eb`.

- **Relatórios, contraprova de contexto estável (HD Externo):** sem diferenças em `server/` entre `513f1589` e `bb6e17b5`. No pacote de API `513f1589` com PostgreSQL restaurado `ed4e2875`, login sintético 200; Pedidos e Produtos 200 em duas requisições seriais e no par paralelo, com a mesma Empresa autorizada e sem troca. Pedidos sem token 401. Não reproduziu `TENANT_CONTEXT_EXPIRED` nesse cenário; isso não demonstra estabilidade na troca CPA/3Z nem valida totais. Próximo: capturar início, cancelamento e retorno de chamadas durante a troca no navegador, sem enfraquecer o tempo de vida do contexto. API e banco encerrados; HML e operacional intactos.

- **Relatórios #631, contraprova visual com build local:** web `bb6e17b5` transferida à VM, SHA do tar conferido no destino, API `513f1589` e PostgreSQL restaurado `ed4e2875` em loopback, login sintético. `Relatórios do Período` abriu `/Relatorios` em Grupo CPA, CPA e 3Z, com Vendas, período mensal 01–02/12/2026 e Grupo; CPA/3Z enviaram Empresa distinta, Grupo sem Empresa. Aba Vendas visível em 3Z. A API registrou `TENANT_CONTEXT_EXPIRED` em consultas de Pedidos/Produtos no ensaio; não validar totais nem atribuir a causa sem isolamento próprio. Não é aceite do tar oficial API/web no mesmo SHA. Próximo: repetir com tar exato e medir as consultas sob contexto estabilizado. Túnel/API/banco encerrados; sem HML ou operacional.

- **Relatórios #631, build web alternativo HD Externo:** tar da Nuvem ainda ausente na VPS. Checkout limpo `bb6e17b5` e lockfile web idêntico em dependências Windows no D:, Autoprefixer/Tailwind carregaram. Vite build HTTP/same-origin concluiu em 27,38 s; bundle de entrada SHA-256 `1e73aba73efbeb306d677f1702ef8f55d2234699aac778402f495dc8a0bbe807`. Saída privada `relatorios-bb6e17b5-web-local` no D:. É somente interface local, não o tar da Nuvem nem um pacote API/web do mesmo SHA. Pode servir para contraprova isolada do atalho com back-end de clone identificado; aceite integral exige pacote exato. Sem publicação em HML.

- **Relatórios #631, contraprova local HD Externo:** no SHA exato `bb6e17b5`, `node --test tests/dashboard-kpi-policy.test.js` passou 10/10, incluindo a regressão do atalho sem seção derivada `atalho`. No run `46942223997`, A1 e composição passaram; frontend/backend ainda em execução na conferência. Nenhum pacote localizado. O teste não é aceite visual: só avançar no clone com pacote do SHA corrigido e validar navegação e permissões por Grupo/Empresa. Sem publicação em HML.

- **Composição local com Relatórios #631:** a Nuvem aplicou `bb6e17b5` ao ensaio de Cadastros, Preços e Expedição sem conflitos. No SHA local `228be248`, passaram 20 testes web, incluindo Chromium, e oito testes de Expedição e persistência. A composição preserva o roteiro de regressão e ainda depende dos aceites autenticados de Relatórios e Cadastros e do CI do SHA a publicar. O tar de clone da #631 continua vinculado a `bb6e17b5`.

- **Relatórios #631, pacote para clone:** Nuvem montou e conferiu 2.240 arquivos de `bb6e17b5`, API e web no mesmo SHA e ação corrigida no bundle. Tar `erp-bb6e17b5-relatorios-clone.tar.gz`, 4.146.857 bytes, SHA-256 `cf497fce6a36f29f7c50cad7a51850fc552de3c11e728d57b5ab62def268ba21`, estado `UNPUBLISHED_VALIDATION`. O recibo `7a9c647d` confirma que, no pacote anterior, o cabeçalho navegou com datas e escopo em Grupo e o atalho do período permaneceu no Dashboard. HD Externo: receber pelo canal privado e testar o atalho em Grupo, CPA e 3Z, confirmando decisão do guard, rota, período, datas e Empresa. Sem instalação em HML. A Nuvem iniciou o tar exato em loopback, com API em memória. Health, versão, Dashboard, Relatórios e bundle responderam HTTP 200. Marcadores API e web conferidos. [CI 46942223997](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46942223997) aprovado no SHA exato, incluindo PostgreSQL.

- **Relatórios #629, contraste dos botões no Chrome:** clone `513f1589` autenticado no Grupo. Cabeçalho `Relatórios` abriu `/Relatorios` com `tab=vendas`, `origem=dashboard`, `kpi=resumo_periodo`, `periodo=mes`, datas 01–02/12/2026 e `scopeType=grupo` com Grupo presente. `Relatórios do Período` permaneceu em `/dashboard`. Não houve nova resposta de guard capturada após esses cliques; não afirmar decisão HTTP nem causa de cache. A URL com R maiúsculo funcionou no cabeçalho, portanto não explica por si só a falha do atalho. Próximo: Nuvem verificar o mapeamento da seção `atalho`; repetir com captura desde sessão nova em CPA/3Z. Túnel/API/banco encerrados; sem HML ou operacional.

- **Relatórios do Período, candidata #631:** em `bb6e17b5`, a Nuvem ajustou o identificador de auditoria do atalho para `Dashboard.atalho_relatorios`. O BFF continua exigindo `Relatorios.visualizar` e recebe seção nula. A regressão falhou antes com `atalho` e passou depois em Grupo e Empresa. Doze testes locais aprovados. A [PR #631](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/631) tem [CI 46942223997](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46942223997) aprovado e aguarda contraprova autenticada em clone. O botão do cabeçalho tem diagnóstico próprio pendente. A Nuvem testou o destino gerado com React Router: `/Relatorios` corresponde à rota `/relatorios` e preserva Vendas, Grupo/Empresa e datas de 01 a 02/12 em ambos os escopos sintéticos. A contraprova começa após o callback de navegação. Para o cabeçalho, ainda falta a decisão do BFF e a confirmação de que o callback foi executado na sessão do clone.

- **Relatórios #629, captura de rota do atalho no clone:** no Chrome com login sintético e pacote `513f1589`, `Relatórios do Período` tornou-se habilitado após carregar o contexto. Novo clique manteve `/dashboard`, sem eventos CDP `navigatedWithinDocument` ou `frameNavigated` na janela capturada. O código usa `handleNavigateDirect` / `navigate(url)`, não aba interna. Menu lateral já comprovado em `/relatorios`. Não atribuir causa a RBAC nem à diferença `/Relatorios` vs `/relatorios` sem contraprova. Nuvem: rastrear callback e resolução da URL; HD Externo repete o aceite no pacote corrigido. Túnel e clone desligados; sem HML ou operacional.

- **Relatórios #629, contraprova de autorização:** executei `buildSensitiveGuardRequest` e `resolveSessionEntityGuard` juntos com perfil sintético autorizado a visualizar Vendas de Relatórios. Em Grupo e Empresa, o cabeçalho foi autorizado com seção nula e o atalho foi recusado para a seção derivada `atalho`. A contraprova explica a recusa do segundo botão nesse perfil. O primeiro botão depende do recibo autenticado, pois passou na fixture. O HD Externo registra status e decisão do BFF e se o callback recebeu URL, preservando o RBAC do destino.

- **Relatórios #629, botões do Dashboard:** o recibo `1f1f2876` confirma login e acesso pelo menu lateral via localhost. Os botões usam `navigate(url)`, na mesma aba, depois da autorização de `Button`. A execução do normalizador no SHA `513f1589` mostrou que ambos pedem `Relatorios.visualizar` no BFF `GET /api/v1/auth/session?guard=…`, mas o cabeçalho envia seção nula e o atalho de período envia `atalho`. HD Externo: capturar apenas status, seção e decisão do guard de cada clique em Grupo e CPA, além do aviso na tela, sem token. Nuvem: corrigir o mapeamento se a seção derivada causar recusa; se o guard autorizar, inspecionar o callback e URL produzida.

- **Relatórios #629, diagnóstico Nuvem:** no SHA exato `513f1589`, `App.jsx` só monta o Layout após autenticação. `Layout.jsx` chama `location.replace` de HTTP para HTTPS em qualquer hostname diferente de `localhost`, preservando porta, rota e filtros. A execução isolada do trecho confirmou redirecionamento em `127.0.0.1` e nenhum redirecionamento explícito em `localhost` ou em HTTPS. Se o túnel usou endereço numérico, o comportamento explica o erro após login; o recibo ainda não traz a URL ou o iniciador da navegação. HD Externo: capturar o hostname e o iniciador e repetir o teste desde a tela de login em HTTPS loopback com certificado confiável e proxy na mesma origem para web e API. Preservar o pacote e o CSP.

- **Relatórios #629, Chrome autenticado no clone:** causa do upgrade identificada no Layout e no bundle de `513f1589`: HTTP redireciona para HTTPS salvo hostname `localhost`. Usar `localhost` no túnel loopback preservou proteções e permitiu login sintético e Dashboard. Menu lateral abriu `/relatorios` e exibiu a aba Vendas. Botões `Relatórios` e `Relatórios do Período` do Dashboard não mudaram rota no Grupo; após selecionar CPA, o botão de período também manteve `/dashboard` sem parâmetros. Não foi possível validar datas/período nem 3Z nesta rodada. Próximo: verificar se o callback abre aba interna ou se escopo/RBAC bloqueia o destino, antes de alterar código. Túnel/API/banco encerrados; sem HML ou operacional.

- **Relatórios #629, tentativa no Chrome:** pacote `513f1589` e clone restaurado `ed4e2875` iniciados pelo executor isolado, expostos só via túnel loopback. Tela de login abriu por HTTP; após envio do login sintético a barra passou a HTTPS, e Chrome mostrou `ERR_SSL_PROTOCOL_ERROR` contra o túnel HTTP. Origem da troca de protocolo ainda não confirmada. Não houve navegação no Dashboard ou Relatórios. Túnel/API encerrados e cleanup do banco concluído. Próximo: identificar a origem do upgrade e usar HTTPS local com confiança válida no executor, sem contornar aviso ou mudar proteção do navegador. HML e operacional intactos.

- **Relatórios #629, login HTTP no clone restaurado:** pacote compilado `513f1589` montado em loopback, com provedor sintético e PostgreSQL `ed4e2875` pelo socket privado. Login 200; listagem comum de Pedidos sem Empresa 400 (`EMPRESA_ID_REQUIRED`), com Empresa autorizada 200 e sem token 401. Papel restrito recebeu somente LOGIN temporário no clone; roteiro devolveu NOLOGIN e encerrou serviço e banco. Não é prova do resumo do Grupo nem de navegação visual. Próximo: usar a mesma montagem para Dashboard → Relatórios no navegador, conferir filtros, período e contexto. Sem HML ou operacional.

- **Relatórios #629, ACL no clone `ed4e2875`:** inspeção READ ONLY em `hml_relatorios_restore` (socket privado) confirmou papel de ensaio sem LOGIN, superusuário ou BYPASSRLS, com USAGE no schema. `pedidos`, `pedido_itens`, `profiles` e `empresas` têm SELECT, sem INSERT/UPDATE/DELETE, RLS forçada e uma policy de leitura aplicável diretamente. Clone desligado sem grants. Próximo: reproduzir acesso por sessão da API somente no clone, com login sintético e papel restrito, e validar no navegador período, contexto e datas. A inspeção não comprova o resultado da rota.

- **Relatórios #629, backup restaurado na VM do D:** `ed4e2875` transferido do HD e confirmado pelo SHA `81dc8d82`. Instância PostgreSQL 16 nova `hml_relatorios_restore`, socket privado sem TCP, dump restaurado em transação única sem omitir DDL ou ACL dos objetos. Recriados apenas os nomes dos papéis, sem senhas, atributos de login ou memberships do host. 38 tabelas, incluindo `pedidos` e `pedido_itens`; instância desligada ao final. Próximo: conferir ACL efetiva somente no clone, preparar login sintético e conectar o pacote exato `513f1589` para testar período e escopo. Nenhuma alteração em HML ou operacional.

- **Relatórios #629, inicialização no executor isolado:** pacote exato `513f1589` iniciou em loopback com API em memória e sem conexão PostgreSQL. `/health`, `/dashboard`, `/relatorios` e bundle de entrada retornaram HTTP 200; marcador confirmou o SHA. Rotas de página serviram o mesmo HTML SPA; isso não comprova navegação funcional ou login. Processo encerrado. Próximo: montar navegador com login sintético e PostgreSQL restaurado, validar filtro de data e escopo. Sem alteração na HML ou operacional.

- **Relatórios #629, recebido pelo HD Externo:** artefato `15637070871` do CI `46932943185` baixado no D:. ZIP 4.485.721 bytes, digest GitHub `c290bec288b7f15ac3c4fb6c445dcd6beeff4b3a81fb482d32bc638e52ceaa92` conferido; tar 4.153.287 bytes, SHA `72e3db0cf1e54927c2209072fed9a9f4230019afc73a588ded527fe7056066e4` igual ao recibo interno. Os 2.240 arquivos bateram por tamanho e hash, sem extras além do manifesto; SHA `513f1589` no manifesto e marcador web. Próximo: instalar apenas no clone e validar Dashboard → Relatórios com datas, período e escopo. Não utilizar como sucessora geral na HML; aceite funcional ainda não executado.

- **Preços históricos #630, prova do papel efetivo no clone:** com `25d77136`, índice composto de Produtos e `USAGE` de schema + `SELECT` temporários exclusivamente em transação no clone sem rede, o papel da API sem superusuário/BYPASSRLS teve leitura, nenhuma escrita e contagens 0 sem contexto, 0 só Grupo, 8 Empresa autorizada, 0 outra Empresa. Rollback restaurou `USAGE` ao estado inicial e removeu objetos de ensaio; clone desligado. A prova usa `SET LOCAL ROLE` e GUCs, não login real ou HTTP. Próximo: montar a rota candidata só no clone e passar pelo middleware normal, sem alterar a HML nem presumir sua ACL a partir da do clone.

- **Preços históricos #630, ACL do clone (HD Externo):** no SHA `25d77136`, clone PostgreSQL sem rede, papel derivado da configuração efetiva da API existe e não é superusuário nem BYPASSRLS. Medição no clone: `USAGE` do schema ausente e `SELECT` na tabela candidata ausente antes do grant. Com `SELECT` temporário na transação, consulta qualificada ainda falhou com `permission denied for schema`. Transações não confirmadas, clone desligado. Esta evidência é do clone, não da ACL da HML. Próximo: conferir paridade da ACL com o recibo de origem e reproduzir o pré-requisito somente no clone antes do login/HTTP. O índice composto de Produtos segue como pré-requisito do delta (`d23a0cf3`). Sem grants ou escrita em HML.

- **Preços vigentes #609, recebimento HD Externo:** tar original de `59ad0919` (4.044.312 bytes, SHA `1bb03fcb`) ainda não localizado por nome/tamanho na VPS privada consultada nem por SHA no nome nas pastas de ensaio e backup do HD. Runs `46696653075` (PR) e `46696639963` (push) verdes no SHA, ambos sem artefatos. Próxima ação Nuvem: disponibilizar o tar original sanitizado pelo canal autorizado e devolver o recibo. HD Externo confere hash e ensaia persistência em clone. Não substituir pelo rebuild com web divergente, nem confundir com a rota histórica #630. API e web HML seguem `1936c057`.

- **Preços históricos, contraprova HTTP local (HD Externo):** `5364c08c` em checkout Linux isolado com lock do backend conferido. `node --import tsx --test tests/precos-ajustes-historicos-pglite.test.ts`: 1/1, 0 falhas, 0 pulados (~202 s). Express em loopback com PGlite sintético: duas páginas de quatro, chaves `001`–`008`, 403 fora do escopo, 400 sem Empresa, outra Empresa autorizada sem linhas e preço de pedido idêntico antes/depois. Isso não substitui a prova com PostgreSQL restaurado e autenticação normal da API. Sem dados reais, publicação ou escrita na HML.

- **Carteira SCI, alternativas locais verificadas.** Nos diretórios de ensaio do D: há somente a VM Windows já testada; não foi localizado outro guest Windows pronto. Ubuntu WSL2 consta parado. O guest Linux em uso tem 2.965 MiB de RAM total, 6,5 GiB livres e o usuário não tem acesso a `/dev/kvm`; não serve para hospedar o Windows de ensaio nas condições atuais. Próxima dependência: Windows isolado já funcional em outro executor autorizado, com acesso apenas ao SQL restaurado. Não repetir o mesmo boot nem alterar proteções. Sem execução do SCI, exportação ou alterações em HML/operacional.

- **Carteira SCI: boot retestado com RAM suficiente (HD Externo, 02/12/2026).** Host com 5.761 MiB livres; iniciada somente a VM no D:, com EFI/Secure Boot, vTPM e rede desativada, apenas VDI de trabalho e ISO anexados. O log voltou a parar em `DXE_AP`; aos 54 s o framebuffer ainda era 0x0, sem instalador. VM desligada e estado `poweroff` confirmado. Não repetir o mesmo boot apenas liberando mais RAM. Próximo: obter um Windows isolado já funcional e validar o SQL restaurado antes de abrir a cópia do SCI. Nenhum export, conexão SQL, toque nos originais ou mudança em HML/operacional.

- **Carteira SCI: roteiro nativo localizado em leitura estática.** Sem executar o binário x86 `CTARECEB.exe`, identificados os rótulos `Duplicatas em Aberto Relativo à Data`, `Duplicatas em Aberto P/ Forma de Cobrança` e `Exporta Resumo P/ Cliente e Vencimento (Somente Em Aberto)`. No Windows isolado conectado só ao SQL restaurado, começar pelo relatório relativo à data por Empresa; conferir se o export usa o mesmo corte e verificar se cartão exige relatório separado. Os rótulos não comprovam que o export funciona ou tem cobertura completa. VM segue desligada; host com 3.735 MiB livres, abaixo dos 4.096 MiB configurados. Sem execução do SCI, extração ou consulta à HML nesta rodada.

- **Carteira nativa SCI (HD Externo, 02/12/2026): bloqueada antes de abrir o aplicativo.** VirtualBox registrou a VM `ERP Legado Obras` em `poweroff`, EFI64, 2 vCPUs, 4.096 MiB, oito NICs em `none`; host com 3.797 MiB livres na conferência. VDI de trabalho com 3 MiB e último ensaio documentado parou em DXE_AP antes de confirmar o instalador. O executor Linux em uso foi preservado. Binários SCI x86 localizados e verificados em `763132dd`. Próxima ação HD Externo: usar Windows isolado já funcional ou retomar o boot com folga de memória e proteção preservada; restaurar cópia SQL no isolamento, comprovar que a conexão do SCI resolve apenas para esse destino e exportar carteira por Empresa e corte explícito. Não houve abertura do SCI, consulta SQL ou exportação; originais, HML e operacional intocados.

- **Preços históricos, Nuvem:** no SHA de trabalho `a07caa54`, PostgreSQL 16 descartável aplicou as migrations e recebeu oito eventos sintéticos. Login restrito ficou sem SELECT antes do grant de ensaio. Após o grant, SELECT disponível e INSERT, UPDATE, DELETE e TRUNCATE ausentes. RLS retornou oito chaves `001` a `008` na Empresa autorizada e zero sem contexto, sem Empresa, em outra Empresa e após rollback. CI do SHA no [run 46933935136](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46933935136). O HD Externo deve repetir a conferência no clone da candidata com a conexão real da API. Nenhum grant em HML.

- **Preços históricos:** [PR #630](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/630) em rascunho no SHA `25d77136`. [CI 46935123270](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46935123270) aprovado em frontend, backend com PostgreSQL, composição e A1. A prova HTTP usou middleware de autenticação do ERP com identidade e perfis sintéticos: 401 sem token ou com token inválido e 403 para ator divergente. Nuvem revisa a montagem no canal operacional. HD Externo valida o papel e o contexto autenticado da API em clone. A rota permanece no ensaio.

- **Relatórios #629, SHA `513f1589`.** Nuvem confirmou 47 testes locais e CI completo. O runner conferiu manifesto, arquivos e o mesmo SHA em API e web. Artefato `15637070871`, SHA-256 ZIP `c290bec288b7f15ac3c4fb6c445dcd6beeff4b3a81fb482d32bc638e52ceaa92`. A conferência independente do ZIP e do tar ficou pendente após HTTP 403 no download pela Nuvem. HD Externo: baixar o artefato pelo GitHub, conferir ZIP, checksum do tar e manifesto e ensaiar em clone. Validar datas válidas e inválidas no link Dashboard → Relatórios, mantendo período, contexto e permissões. Retorno HML registrado em `63f1fae7`; API/web servidas em `1936c057` pelo recibo `43c706ee`. Aceite funcional pendente. O SHA não tem o trailer `HML-Fornecedor-Read: required`, exigido pelo empacotador para ativar o marcador de leitura. Os SHAs da composição de Cadastros `a44cf127` e da PR #625 `574771aa` não são ancestrais de `513f1589`. Reservar este artefato para o ensaio de Relatórios em clone. A sucessora geral para HML depende da contraprova autenticada de Cadastros e da validação de Fornecedores e Expedição na mesma composição. [CI 46932943185](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46932943185)

- **Retorno de API/web, HD Externo:** tar de `1936c057` na VPS reconferido por SHA-256 `8a0555edece252ee5cad71a0ec090783ca65de96bbaf9cfc8a6ad8e16a0f2c44`, com 2.240 arquivos correspondentes ao manifesto por tamanho e hash, sem arquivos extras além do manifesto. SHA interno e marcador servido coincidem; health OK. Verificação somente leitura, distinta do rollback efetivo já registrado. Para a próxima candidata, revalidar no ato e aguardar aceite autenticado antes de qualquer promoção final.

- **Backup, revalidação lógica (HD Externo):** o verificador canônico confirmou banco/schema/cluster e comparou `ed4e2875` em snapshot REPEATABLE READ READ ONLY. 38 tabelas esperadas e 38 encontradas; zero ausentes, extras ou com divergência de contagem/conteúdo. A cópia externa já teve SHA reconferido em `4f0a5105`. A equivalência vale no instante da leitura; revalidar no ato da próxima intervenção. Nenhuma nova restauração, retenção, escrita ou publicação.

- **Proteção externa, HD Externo:** backup anteriormente restaurado `ed4e2875` relido no HD da Empresa e na VPS: ambos 48.138.240 bytes, SHA-256 `81dc8d82d91c69237afc9aac3cb5a0c607f0e0bcf301959aa3c361dda1aee919`. Folga observada no filesystem privado: 26.141.446.144 bytes. API e web em `1936c057`. Esta prova é de integridade das cópias, não de equivalência atual do banco: revalidar o snapshot no ato antes de publicação ou carga. Busca dirigida em `04_REPORTS` não identificou carteira nativa de Clientes; o resumo de duplicatas de Fornecedores não é substituto. Falta exportar a carteira em fonte legada isolada, por Empresa e data de corte. Nenhuma transferência ou intervenção em HML.

- **Relatórios, contraprova HD Externo:** no SHA composto `513f1589`, `node --test tests/dashboard-kpi-policy.test.js` passou 9/9. O delta da PR #629 valida datas do drill-down e não corrige a perda de contexto de Fornecedores. A consulta do GitHub não retornou run de push no SHA composto; o CI verde da PR é de `af1e300c`. Nuvem: validar a composição final antes de empacotar. API/web HML reconfirmadas em `1936c057`; sem publicação.

- **Preços históricos, Nuvem:** nove testes do snapshot de preços vigentes passaram sobre `998cb2f0`. O mapeamento canônico registra o roteiro HTTP e a contraprova de não retroatividade. Próxima ação: implementar a projeção de leitura e o ensaio em clone sintético. O runtime atual tem a rota de preço vigente, e a rota histórica segue pendente.

- **Preços históricos, próxima ação da Nuvem:** HD Externo releu na VPS e confirmou que `adaccaf5` é o prefixo SHA-256 do recibo privado `price-history-8-read-contract.private.json`, não um commit Git. O JSON registra resultados do protótipo, não código nem prova de API. Usar o contrato canônico no módulo existente, sem procurar esse hash no Git. No clone sintético, provar paginação, recusa fora da Empresa autorizada e preço do pedido idêntico antes e depois da leitura. Recibos de vínculo e ACL: `907e11c2` e `25f1bd7f`.

- **Preços históricos, HD Externo:** manifesto `0e1f390e` relido por SHA e cruzado em transação READ ONLY com o PostgreSQL restaurado, sem rede. Oito de oito chaves tiveram correspondência única: Empresa histórica no Grupo do Produto ativo por código literal, Unidade oficial do próprio Produto com sigla literal e escopo compatível. Mapa privado por evento SHA-256 `aeaefa7b16697bed6614777697ec5f346959f5a592baa9b78b2fc8d60fefb113`. Clone desligado. Nuvem: usar o contrato histórico para ensaiar HTTP, isolamento e ausência de efeito sobre preço de pedido; HD Externo: usar o mapa no ensaio autorizado. Sem escrita em HML, carga ou alteração de preço vigente.

- **Pacote local da composição `832581db`, Nuvem:** API e web no mesmo SHA, `UNPUBLISHED_VALIDATION`, Node 24.22.3, dependências instaladas pelos locks. Manifesto e marcador confirmam Fornecedores em leitura e Expedição fracionada. Todos os 2.241 arquivos conferidos. Tar `erp-832581db-validacao.tar.gz`, 4.152.982 bytes, SHA-256 `63232304ac2546e382be0310b1a3493d7c55a891aab9d541eeb279f982ab9088`. Sem banco, segredos ou migrations executadas. O empacotador geral não ativa a interface HTTP de Preços. Usar somente em clone após transferência privada. Sucessora para HML ainda depende da prova autenticada de Cadastros e de CI próprio no SHA publicado. A Nuvem extraiu o tar após verificar o checksum e iniciou a API compilada em memória, em loopback. HTTP 200 em `/health`, `/api/v1/meta`, `/cadastros`, `/expedicao`, bundle e marcador web. API e web confirmaram o SHA, e o leitor do bootstrap aceitou o marcador de Fornecedores. Processo encerrado. Este ensaio cobre inicialização e entrega estática; o HD Externo valida login, PostgreSQL e os fluxos em clone.

- **Expedição, Cadastros e Preços, contraprova Nuvem:** composição local `832581db` aplicou #625 `574771aa` sobre `ca468768` sem conflitos. Passaram 18 testes web e oito de API/persistência. A prova cobriu duas entregas, saldo de quantidade, replay, isolamento por Empresa, romaneio e devolução. Em paralelo, passaram as quatro grades e a abertura sob demanda. O SQL de fracionamento permanece no catálogo candidato. O HD Externo mantém o aceite autenticado de #625 em clone e a contraprova de Cadastros CPA → 3Z. Nenhum pacote sucessor geral saiu desta composição.

- **Cadastros, respostas atrasadas:** em Chromium sintético, o ensaio local `df322e79` reteve a resposta CPA, mudou para 3Z e confirmou cancelamento do sinal. Após liberar a resposta antiga, nenhuma linha CPA apareceu em Clientes ou Produtos. Quatro testes de grade passaram. HD Externo: repetir na rota completa com login e capturar o iniciador e o momento das chamadas.

- **Cadastros, reabertura de Clientes e Produtos:** ensaio local `e8d1b310` remontou cada visualizador com o mesmo QueryClient em Chromium. Clientes: 64,3 ms na primeira abertura e 61,9 ms na reabertura. Produtos: 63,4 ms e 69,7 ms. Cada grade fez uma leitura por abertura, e a linha anterior não apareceu enquanto a resposta da reabertura estava retida. Quatro testes de grade aprovados. Tempos de uma execução sintética, sem latência de rede real. HD Externo mantém a medição autenticada pela rota completa.

- **Cadastros, reabertura de Fornecedores:** no ensaio local `ed4a3bee` sobre `832581db`, remontar o visualizador real em Chromium com o mesmo QueryClient disparou uma leitura na primeira abertura e uma na reabertura. A linha de CPA ainda não apareceu enquanto a nova resposta sintética estava retida. Tempos observados: 65,0 ms e 57,6 ms. As quatro grades passaram. O ensaio usa transporte sintético e montagem direta do visualizador; HD Externo ainda mede a reabertura pela rota completa com login e separa os eventos da troca CPA → 3Z.

- **Cadastros, comparação no Chromium:** na composição local `832581db`, o ensaio `CADASTROS_COMPARE_BASE=a305a143` passou 2/2. A referência fez uma contagem antes do clique. A composição fez zero e só abriu a lista sintética de Clientes após o clique. O cartão Fornecedores ficou bloqueado durante o contexto pendente e reabilitou após sua resolução. Menu em 142,6 ms na referência e 80,3 ms na composição nesta execução. São medidas de uma fixture, sem medição de cache quente, API real ou troca autenticada. HD Externo: separar eventos de troca, navegação, expansão e clique no roteiro CPA → 3Z.

- **Cadastros e Preços vigentes, contraprova Nuvem:** a composição local `ca468768` combinou a #609 `ec9fd019` com `a44cf127` sem conflitos. Passaram 15 testes focados de abertura, grades, prefetch e KPIs. Em Chromium sintético, zero contagens antes do clique e uma contagem e uma abertura da lista sintética após selecionar Clientes. Fornecedores foi verificado no estado de contexto pendente e depois da resolução do contexto. As quatro grades, incluindo Tabela de Preço, passaram. A composição fica como evidência local. HD Externo mantém a próxima ação autenticada CPA → 3Z e o recibo privado de `59ad0919`.

- Nuvem compôs localmente as PRs #619, #620 e #628 e as contraprovas e3b65563/ad96397a sobre 05017e80. No SHA local a44cf127, 40 testes passaram, incluindo abertura sob demanda, grades em Chromium e KPIs. Lint dos arquivos alterados, typecheck e build web também passaram. As mudanças não foram integradas. A sucessora continua condicionada à correção comprovada da troca de contexto.

- Preços históricos: contrato de revisão dos oito ajustes documentado no [mapeamento canônico](LEGADO_MAPEAMENTO_CANONICO_RASCUNHO.md#ajustes-históricos-de-preços--contrato-para-revisão). Nuvem valida o contrato em dados sintéticos; HD Externo confere os vínculos individuais no manifesto privado.

- **Expedição #625:** Nuvem reproduziu o build de `574771aa` em checkout Linux novo (Node 24.22.3/npm 11.19.1), com `npm ci` na raiz e `npm ci --prefix server`. O empacotador `--validation --expedicao-fracionada` passou sem modificar dependências; os 2.240 arquivos coincidem com o manifesto do tar original por `filesSha256=f3b6b06a24c9de60e278166a65f628dc9f301e4176e616e6d6f275374f856842`. HD Externo pode reproduzir por esse caminho se o tar original não chegar. Registrar hash do próprio tar e executar o aceite no clone. A causa da instalação reaproveitada na VM não foi isolada.

- Nuvem montou em Chromium o `VisualizadorProdutos`, componente aberto pelo cartão. Na base sem #620, a sonda falhou por ausência da coluna Unidade. Em `e2c4334e`, exibiu Unidade/KG, Classificação/CL-001 e código literal 001 com respostas HTTP sintéticas; paginação e troca CPA → 3Z também passaram. O ensaio isolado da janela não substitui login real na rota completa.

- **Expedição #625, executor HD Externo.** Checkout isolado `574771aa` confirmado no GitHub e na VM. Locks equivalentes após normalizar CRLF. O link de dependências causou TS2742; cópias físicas eliminaram essa falha e o empacotador chegou ao Vite. Build web bloqueado no Autoprefixer local (`klass.names.map`, reproduzido ao carregar o plugin fora do Vite). Nenhum tar local, hash de saída ou ensaio autenticado. Solicitado à Nuvem o tar verificado `88cafe26ddd79a12ebff97e312cde53d1316b56cef9b3499db06c36e0fbaedc6`; se indisponível, reinstalar dependências pelos locks em executor Linux limpo. Só então instalar em clone descartável e testar revenda e produção por Empresa, duas entregas, excesso, parcial, replay e saldo zero em nova sessão. Sem alteração de código, HML ou operacional.

- **HD Externo: entrega à Nuvem confirmada pelo chat.** A evidência sanitizada de `7c20b057` também foi encaminhada diretamente ao chat ERP Zuccaro - Nuvem. No legado, o preflight de IE `72ea5311` sucede `03994dc8`: um campo em um mestre, candidato não executável, ligado ao backup `ed4e2875`. Próxima ação local: ensaiar o executor no runtime atual; escrita exige decisão específica, independente da reativação `bfc22dee`. O recorte de oito ajustes históricos de Preços `0e1f390e` já tem prova de ACL no clone, não equivale a preço vigente; Nuvem define o contrato oficial antes de ensaio HTTP. Nenhum dado novo gravado.

- Nuvem compôs a PR #620 (`4068f692`) sobre `b8fa495b` no clone `e2c4334e`, sem conflitos. Quatro testes Chromium passaram, cobrindo abertura e grades. O cartão Produtos usa o visualizador alterado; o repositório oficial projeta `unidade_medida` e `grupo_legado` como texto ou nulo. Falta confirmação visual das células pelo caminho completo com login. Recorte separado da falha de contexto de Fornecedores.

- Nuvem compôs a PR #619 (`8ada7c7f`) sobre `e946fdc7` em clone `49ba2330`, sem conflitos. Dois testes passaram: abertura em Chromium sem consulta antecipada e bloqueio de prefetch. A PR melhora o aviso de carregamento da página, mas não altera o hook nem a condição do cartão de Fornecedores. Usar apenas como melhoria de interface a avaliar na sucessora; a correção de contexto depende da captura autenticada.

- Nuvem preservou a contraprova Chromium no commit `e3b65563` da branch `codex/nuvem-cadastros-contexto-pendente`. O teste passou: contexto sintético pendente mantém Fornecedores desabilitado sem consultas; ao resolver IDs, o cartão reabilita e somente o clique inicia a grade. Branch de teste sem alteração de runtime. A execução comparativa com `CADASTROS_COMPARE_BASE=a305a143` passou nos dois cenários: uma contagem antecipada na referência, zero no recorte atual, e uma consulta de lista somente após o clique. Captura autenticada do HD Externo ainda pendente.

- Contraprova em Chromium sobre `03d118c0`: em worktree de ensaio, adiei a entrega dos IDs pelo contexto sintético. Expandir Pessoas exibiu o mesmo aviso e desabilitou Fornecedores, com zero consultas. Ao liberar Grupo e Empresa, o cartão reabilitou sem consulta automática. Isso confirma o comportamento durante contexto vazio; o teste controla o retorno do hook e não reproduz a origem da perda na sessão HML. HD Externo deve medir se o cartão recupera após o último `auth/session` no clone do pacote `787ebae3`.

- Nuvem rastreou a ordem no código: a troca grava o escopo HTTP e emite `HTTP_CONTEXT_CHANGED`; o callback de sucesso atualiza o estado do seletor. O cartão tem sua própria carga assíncrona e decide pelo par Grupo/Empresa, sem distinguir carregamento na mensagem. Na captura do clone, separar três instantes: antes da mutação, após o evento e após concluir a última resposta de `auth/session`. Se a sessão e o seletor apontarem 3Z mas o cartão continuar vazio ao fim da carga, investigar a projeção do hook. Se a sessão também perder o escopo, investigar o refresh antes de alterar o cartão. A ordem do código é comprovada; o ramo que ocorreu na HML ainda não.

- Nuvem verificou as três grades montadas em Chromium e o cliente HTTP no SHA `d982fea9`: sete testes aprovados, incluindo paginação no escopo atual e rejeição de resposta de Fornecedor após troca. O executor local precisou de `CHROME_BIN=/usr/bin/chromium`. A prova usa contexto sintético e cobre as grades, enquanto a divergência entre seletor e cartão no login real segue pendente.

- Nuvem compôs a PR #628 em clone sobre `f2ed42e7`, sem conflitos (`a3f1c1f1`). Os 36 testes de KPIs e contratos de interface passaram. Recorte apto à composição da sucessora após comprovar o ajuste de Cadastros. HML reconfirmada em `1936c057`; captura equivalente ainda pendente no HD Externo.

- Nuvem executou 46 testes em `d4ed9fb8`, com o mesmo runtime de `787ebae3`: sessão HTTP, troca de Empresa, espelho local, descarte de carregamento antigo e menu montado no Chrome com dados sintéticos. Todos passaram. A suíte não reproduziu o sintoma da sessão real.
- Em `Bloco1Pessoas`, o texto “Selecione grupo ou empresa para abrir” é emitido quando faltam os IDs derivados de `useContextoVisual`. A negativa RBAC tem outra mensagem. O seletor e o cartão dependem de instâncias distintas do hook de contexto. A ocorrência não prova se o armazenamento de sessão perdeu o escopo ou se uma instância do hook ficou vazia.
- Próxima captura, HD Externo no clone com sessão equivalente: registrar antes/depois da troca o rótulo do seletor, igualdade entre IDs da sessão e do cartão, presença de Grupo/Empresa, `scopeType`, carregamento do hook e status de `auth/session`. Após clique válido, conferir cabeçalhos Grupo/Empresa e iniciador da chamada; persistir só resultados sanitizados. Nuvem usa o primeiro ponto divergente para reproduzir, corrigir e testar os dois percursos, com tempos e contagens na abertura e reabertura. Sucessora geral aguarda essa prova.
- Frentes independentes: CI da PR #628 confirmado em `f5027390`, reservado para a composição da sucessora. PR #625 em `574771aa` aguarda o recibo autenticado do clone do HD Externo. PR #626 em `7b7e850c` tem CI aprovado no run `46903501518` e mantém a escrita bloqueada até aprovação específica dos hashes, ator e destino. Comparação dos painéis e Documentação aguarda a sessão autenticada em HML. Os dados Base44 reaproveitáveis seguem no inventário existente, com Clientes fora.

## Rodada de execução — evidência e próxima operação

- Contraprova Nuvem em Chromium no SHA `3b7ec6cb`: seletor mestre recuperou ID fora da página, distinguiu homônimos e descartou resposta atrasada. Comercial 360 montou as sete etapas, detalhe, filtros e controle de acesso. O teste usa respostas sintéticas e cobre navegação e vínculo de interface. Ainda falta o ensaio de revenda e produção ponta a ponta no clone do HD Externo.

- **Aceite HML: contraprova para a Nuvem.** Na candidata `787ebae3`, Grupo CPA → CPA mostrou CPA selecionada. Após CPA → 3Z, esperava-se contexto efetivo 3Z e Fornecedores disponível em leitura; em Cadastros Gerais → Pessoas & Parceiros, o cartão ficou desabilitado com “Selecione grupo ou empresa para abrir”. Ausência de GET no trecho capturado não comprova que o contexto 3Z foi resolvido. Nuvem: reproduzir a transição e correlacionar seletor, sessão e guard da grade, sem aumentar acesso. HD Externo: aguardar sucessora com SHA, CI e pacote verificáveis. HML permanece `1936c057` em API e web. Evidência publicada no GitHub; envio direto ao chat da Nuvem não foi aceito porque já havia uma execução em andamento.
- **Baixas: duas decisões independentes, ainda não concedidas.** Aplicação: manifesto `e9af1359`, delta `20f7f96f`, executor `7b7e850c`, 9.963 + 141 linhas no histórico por Empresa, nenhuma em saldo/pagamento. Reversão: arquivar somente as pós-imagens correspondentes ao recibo de aplicação, sem sobrescrever alterações posteriores; aprovar em separado quando houver recibo de aplicação. HD Externo deve conferir no ato ator, destino, papel efetivo, pin e backup restaurado atual com cópia externa, e fechar a janela. Reutilizar `c4e96bcf` como prova do clone, não como confirmação do estado atual da HML.
- **Legado: retomada por evidência.** Recibos dos 1.857 caminhos já cobrem as variantes arquivadas; nenhum faltante necessário foi identificado para retransmissão nesta verificação. Clientes: IE `03994dc8` e reativação `bfc22dee` são decisões distintas; 117 locais mantidos inativos, complementos requerem fonte nativa. Revenda: 52 candidatos aguardam equivalência nativa de classe e Empresa. Obras/Preços: falta comprovar os vínculos de origem e destino antes de montar carga. Carteira de Clientes: HD Externo precisa do relatório nativo da cópia isolada, por Empresa e data de corte. `3.1.01` só comprovada no Grupo; CC011 cadastrado não comprova uso em vendas da CPA. Nenhuma transferência ou carga nova.

- **Cadastros e versão geral (HD Externo, 02/12/2026).** API e web servem `1936c057` após retorno, com health OK. A candidata `787ebae3` (CI `46910869782`, artefato `15624160426`) foi instalada com backup restaurado `ed4e2875` e cópia externa conferida; versão, marcador `fornecedor-read.json` e HTTP 401 sem sessão confirmados. No Chrome com login, a troca Grupo CPA → CPA apareceu selecionada. Após CPA → 3Z em Cadastros, sem GET de Clientes/Produtos/Fornecedores na captura, o cartão Fornecedores ficou desabilitado com “Selecione grupo ou empresa para abrir”. Não houve validação de busca, página 2, detalhe nem do percurso via Comercial. Retorno conjunto confirmado por HTTPS, sem mudança de dados ou acesso. **Nuvem:** reproduzir com sessão real equivalente no clone e comparar contexto efetivo após a troca, antes de propor nova candidata. **HD Externo:** repetir ambos os percursos e verificar busca, paginação, detalhe e Preços na versão corrigida. Não ampliar permissões para contornar a falha.
- **Dashboard.** Nuvem confirmou CI `46918137775` aprovado no SHA `f5027390` da PR #628. O rótulo está pronto para a próxima composição. O ensaio de `787ebae3` terminou em retorno para `1936c057`; a PR #628 está reservada para a sucessora. A conferência funcional de Dashboard, Corporativo e Relatórios exige o mesmo período, contexto e regra de cancelamento. Gráficos aguardam agregações oficiais equivalentes.
- **Baixas históricas #626, contraprova Nuvem:** composição local `2a8c5028` aplicou `7b7e850c` sobre `8280d126` sem conflitos. Nove testes passaram, incluindo recusa de destino divergente e exigência de autorização exata por modo, destino, manifesto, backup e delta de acesso. A branch de integração atual ainda contém somente os sete testes anteriores e não carrega os executores adicionais da #626. O HD Externo conserva o recibo de reversão em clone. Escrita em HML depende de aprovação específica.

- **Expedição e Comercial 360.** Nuvem rodou oito testes de composição e persistência no SHA `574771aa` da PR #625, todos aprovados. A composição sintética cobre entrega fracionada, isolamento por Empresa, faturamento interno e chamadas reais à rota HTTP de baixa, com parcial, replay, auditoria e releitura com saldo zero. Há também uma prova direta no banco. A releitura HTTP usa a mesma aplicação de teste. HD Externo: reproduzir o pacote no clone com `node scripts/vps/package-hml-runtime.mjs DIRETORIO_EXTERNO_NOVO --validation --expedicao-fracionada`, em branch codex no SHA exato, com dependências dos lockfiles. Conferir manifesto e marcador API/web, registrar hash próprio e executar a jornada autenticada de revenda e produção em CPA e 3Z com nova sessão. Usar vínculos sintéticos por Empresa no clone, com emissão e cobrança reais desligadas. Vínculo operacional de `3.1.01` depende de evidência.
- **Baixas históricas.** Nuvem confirmou o CI de `7b7e850c` (run `46903501518`) e nove testes focados, todos aprovados. Recibo `c4e96bcf` comprova fechamento da janela e recusa de lote em conexão prévia após NOLOGIN. Para aprovação específica, HD Externo associa modo, ator, Grupo, Empresas e destino (banco, schema, papel, cluster e OIDs) aos hashes de manifesto `e9af1359`, backup restaurável e delta de acesso. O executor exige o hash da aprovação e confere esses campos. Aprovação de aplicação e de reversão são distintas. As 10.104 linhas são histórico de Fornecedores, sem saldo ou pagamento. Escrita na HML pendente de autorização.

## Aceite da candidata geral — Cadastros e frentes independentes

| Versão | CI | Pacote | SHA servido | Aceite |
| --- | --- | --- | --- | --- |
| `1936c057` | Aprovado | Verificado, retorno disponível | API e web confirmadas | Parcial: dois GETs antecipados em Comercial; Cadastros sem listas antes do clique na captura real |
| `787ebae3` | Aprovado, run `46910869782` | Artefato `15624160426` verificado no HD e na VPS | Instalado em ensaio; retorno para `1936c057` | Serviço em clone aprovado; Chrome bloqueou o cartão após CPA → 3Z |

- Nuvem conferiu que a integração `8cd437c7` difere da candidata apenas em STATUS e HANDOFF. Quatro testes locais passaram. Chrome montado com dados sintéticos registrou zero contagens antes da seleção, uma contagem e uma consulta de lista na abertura; a suíte separada de Comercial descartou resposta tardia e a de prefetch bloqueou consulta antecipada na troca. Falta contraprova integrada da candidata com sessão real nos dois percursos, busca e página 2.
- Para a contraprova, HD Externo registra etapa, rota, entidade, limite, offset e iniciador. Classificar `limit=100` de Comercial durante a troca como antecipado; `limit=1` por `count/countEntity` dentro da grade aberta como contagem; `limit=20` por `filterPage/listEntity` ou `listCatalogPage` como página após o clique. Repetir com Produtos primeiro e com Clientes → fechar → Produtos para distinguir estado residual. Login de Documentação também fica com o HD Externo.
- Expedição PR #625 `574771aa`: pacote de clone verificado e CI aprovado, aceite de fracionamento pendente. A jornada sintética até quitação pode usar parametrização própria do clone; vínculo real de `3.1.01` por Empresa ainda depende de evidência. PR #626 `7b7e850c`: CI e reversão no clone aprovados. O HD Externo deve revalidar destino, ator, manifesto `e9af1359`, backup e fechamento recuperável da janela para a aprovação específica, mantendo as 10.104 linhas como histórico.

## Cadastros: novo login habilitou CPA e 3Z; Comercial ainda antecipa consultas

- Retomada HD Externo: health e marcadores API/web confirmaram `1936c057`; `787ebae3` permanece candidata privada (tar `8c4b84c6`, marcador da API ja conferido). A sessao com Grupo/CPA/3Z foi provada na versao atual, nao na candidata. Ainda falta trocar pelo procedimento com retorno e repetir os percursos com login; nenhum deploy nesta rodada.
- Baixas `e9af1359` / executor `7b7e850c`, clone sem rede: com a janela fechada, papel sem SELECT/INSERT/UPDATE/DELETE e policy da janela ausente. PostgreSQL negou nova conexao com NOLOGIN. Uma conexao aberta antes de NOLOGIN continuou no mesmo backend, mas o executor recusou o novo lote antes da autorizacao/auditoria. 10.104 arquivadas, zero ativas. Clone desligado; nada escrito na HML.
- PR #625: head `574771aa` confirmado, sucessor de `43ce66a6`; tar da Nuvem SHA `88cafe26ddd79a12ebff97e312cde53d1316b56cef9b3499db06c36e0fbaedc6` nao localizado no staging privado pesquisado. Falta receber ou reproduzir o pacote e testar CPA/3Z no clone. Carteira nativa e parametrizacao contabil por Empresa seguem sem nova fonte; nao atribuir CC011 a vendas da CPA.

- HD Externo, HML `1936c057`, 3Z: sequencia expandir Pessoas (zero GET), abrir Clientes, aguardar pagina, fechar e abrir Produtos. Clientes limit=1 ocorreu enquanto a grade de Clientes estava aberta, com frames `count` / `countEntity` (um caminho tambem passando por `invoke`); a listagem limit=20 seguiu `filterPage` / `listEntity`. Fechamento de Clientes sem GET. Produtos apos isso: apenas `listCatalogPage`, limit=20 offsets 0/20, sem Clientes no recorte sem truncamento. A interferencia anterior nao se reproduziu nesta sequencia; nao declarar corrigida na candidata. Sem escrita ou deploy.

- Contraprova HD Externo na HML `1936c057`, 3Z: apos recarregar a pagina preservando sessao, abriu Produtos primeiro, sem abrir Clientes. A expansao nao consultou Clientes/Produtos; abertura e paginacao geraram somente Produtos limit=20 offsets 0/20, HTTP 200; fechamento sem GET adicional. Zero Clientes no recorte sem truncamento a partir da expansao (captura do reload descartada por truncamento). Os GETs limit=1 da rodada anterior nao sao reproduzidos com Produtos isolado; falta testar a sequencia apos Cliente e a candidata nova. Sem deploy ou escrita.

- HD Externo, Chrome com login do proprietario na HML servida `1936c057`: seletor voltou a listar CPA e 3Z e Cadastros abriu sem negativa. Captura sem truncamento: troca CPA para 3Z iniciada em Comercial disparou dois GETs de Clientes limit=100, ambos 200, sem abrir grade. Entrada em Cadastros e troca CPA para 3Z dentro de Cadastros, incluindo expandir Pessoas, tiveram zero GETs de Clientes/Produtos ate o clique na entidade.
- 3Z: Clientes 15.972 com paginas de 20 e offset 20 confirmado. Produtos 273 com duas paginas de 20 e busca de uma amostra por codigo/descricao retornando um registro, HTTP 200. Depois de abrir Produtos houve tambem GETs de Clientes limit=1 nesta jornada (Clientes ja havia sido aberta). Falta contraprova limpa isolando o contador e teste do pacote novo antes de aceite. Nenhum dado, perfil ou pacote alterado na HML.
- Clone `787ebae3`: contraprova HTTP adicional com Auth sintetico passou busca por nome em tres contextos; importar, reverter e empresa nao autorizada retornaram 403. Nao confundir com o navegador real da versao `1936c057`.

## Próximo pacote geral — Comercial e leitura de Fornecedores

- HD Externo executou a API compilada de `787ebae3` no clone restaurado, porta efemera de loopback, container sem rede externa, Auth sintetico e RBAC PostgreSQL. Grupo, CPA e 3Z: HTTP da primeira e segunda paginas com 20 IDs distintos cada, busca por codigo e detalhe passaram; POST importar 403 em todos; GET sem sessao 401. Nenhum ID ou dado de fornecedor publicado. Clone parado e papel restaurado. Prova HTTP, ainda nao aceite de navegador ou da HML.

- HD Externo executou apenas a leitura de marcador do bootstrap embalado no tar `787ebae3`, em container efemero sem rede e sem banco. SHA correto habilitou leitura; SHA divergente foi rejeitado; pacote `1936c057` sem marcador manteve a leitura desativada. Prova de configuracao de ida/retorno, nao de inicio de API nem de login. Sem troca na HML.

- HD Externo conferiu `api/fornecedor-read.json` no tar `787ebae3`, SHA exato. No clone sem rede restaurado de `ed4e2875`, o servico compilado desse tar, com RBAC PostgreSQL e papel restrito, paginou 789 IDs identicos e sem duplicatas em Grupo, CPA e 3Z; busca por codigo e nome e detalhe passaram nos tres. Papel do clone restaurado a NOLOGIN e container desligado. Prova de servico/banco, nao de login ou UI. Nenhuma troca na HML.

- Precheck HD Externo para `787ebae3`: backup restaurado `ed4e2875`, SHA e tamanho iguais no HD/VPS e ACK externo conferido. Snapshot canonico READ ONLY: inventario 38/38 e conteudo identico, zero divergencias. Tar de retorno `1936c057` SHA `8a0555edece252ee5cad71a0ec090783ca65de96bbaf9cfc8a6ad8e16a0f2c44` conferido. Health OK e marcador API/web ainda em `1936c057`. Sessao de aceite CPA/3Z segue pendente; nenhuma troca ou escrita.

- Nuvem reconfirmou após a chegada do tar: API e web ainda em `1936c057`, health OK. Para o recibo de `787ebae3`, conferir também o marcador da API `fornecedor-read.json` com o mesmo SHA. O bootstrap deriva dele `ENABLE_FORNECEDOR_HTTP_READ_ONLY`; o marcador público da web, sozinho, não comprova o modo efetivo da API. A prova autenticada de leitura segue com o HD Externo.

- HD Externo transferiu o tar `787ebae3` para a entrada privada da VPS: 4.151.845 bytes, SHA `8c4b84c6c212ac5982f46025591a61439e9f66ee3c7e58a46c61817a2cab3d36` conferido no destino e gzip legivel. Folga 26.168.610.816 bytes. Somente staging privado, sem trocar API/web. Roteiro de aceite exige sessao com CPA e 3Z, e retorno `1936c057` revalidado no ato.

- HD Externo repetiu o job de empacotamento do run `46910869782`: job `143570889047` aprovado, artefato `15624160426` baixado no D:. ZIP 4.484.424 bytes SHA `02041bda7e9963be08ff8f4efde714a5c1a8eda38b91aaa9df30d0cada066af9`; tar 4.151.845 bytes SHA `8c4b84c6c212ac5982f46025591a61439e9f66ee3c7e58a46c61817a2cab3d36`; manifesto SHA `f9ce45475f55b43b9d9aad56ebd1e3e980ad446d33b53091d029e5c1c3bc0dd8`. 2.241 arquivos conferidos, API/web `787ebae3`, `fornecedorRead:true`, sem migracoes executadas ou dados/segredos no build.
- Proximo: prechecks de destino, backup/copia externa, retorno `1936c057` e aceite autenticado conforme procedimento vigente. Artefato verificado nao equivale a instalacao. Sem deploy, carga ou mudanca de acesso.

- Run `46910869782`, SHA `787ebae3`: frontend, backend, A1 e composicao passaram. A primeira tentativa do job de pacote `143569500933` foi cancelada. A repetição publicou o artefato `15624160426`. Os trailers HML-Package e HML-Fornecedor-Read estao presentes. Nuvem confirmou os cinco jobs aprovados e o digest do ZIP na API do GitHub. O download direto da Nuvem recebeu HTTP 403; a conferência do conteúdo consta no recibo do HD Externo. Retorno `1936c057` permanece disponivel; nenhuma troca.

- Nuvem reexecutou 13 regressões com o mesmo código de runtime de `787ebae3`: Dashboard montado no Chrome com API simulada via fetch, KPIs, Comercial e prefetch de Cadastros. Todas passaram. O Dashboard distinguiu zero oficial, acesso restrito e indisponibilidade, e descartou respostas antigas na troca de contexto. A contraprova com dados e login da HML segue no roteiro do HD Externo.

- HD Externo preflight READ ONLY na HML com papel efetivo da API: Grupo CPA e cada uma das duas Empresas retornaram 789 IDs distintos, todos compartilhados sem Empresa de origem. Zero privilegios de INSERT/UPDATE por coluna ou DELETE. Esta e a linha de base do banco, nao aceite autenticado da rota na candidata. Sem escrita, grants, carga ou deploy.

- Nuvem reconfirmou por HTTPS público: `/health` respondeu `ok` com API `1936c057`; o marcador da web apresenta o mesmo SHA para API e web. Esse é o ponto de retorno a reconfirmar antes de eventual troca. Última conferência pública após o recebimento do pacote: API e web ainda servem `1936c057`; o recibo de instalação de `787ebae3` segue pendente.
- Após conferência do pacote, o HD Externo verifica com login real a seleção de Entidade antes das consultas, Fornecedores em leitura (nome, código, página 2, detalhe e troca Grupo CPA → CPA → 3Z), o cartão de Preços em Comercial e a navegação até Cadastros. Registrar SHA servido e aceite separadamente.

- Candidata `787ebae3edf2744ff6a0405f8f1543e268bd1ddc`: [run 46910869782](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46910869782). Nuvem reexecutou 10 testes HTTP de Fornecedor em PGlite sintético nesse SHA, todos aprovados. As empresas autorizadas consultaram o fornecedor compartilhado sem adquirir escrita, e a revogação bloqueou leituras seguintes. Manifesto e hashes conferidos pelo HD Externo. Falta o aceite com login real.

- CI do merge `748458db` disparado no run `46910525533`; A1 aprovado na primeira consulta, sem artefato disponível. O merge não traz o trailer que habilita a consulta de Fornecedores. O pacote desse run, se gerado, não atende à configuração da candidata geral.
- Nuvem solicitou o sucessor com a mesma árvore de runtime e os trailers `HML-Package: required` e `HML-Fornecedor-Read: required`. Conferir API e web no SHA novo, manifesto com `fornecedorRead: true`, hashes e CI antes da entrega ao HD Externo. O fracionamento da PR #625 continua no pacote de clone separado e aguarda aceite.

## Dossiê V22 — comparação inicial do menu por código

### Entradas declaradas e roteiro de conferência

A tabela compara o menu em `src/Layout.jsx` da referência Base44 `2d8afca3` e do SHA HML documentado `1936c057`. As rotas da HML incluem a normalização feita por `createPageUrl`. O roteiro descreve ações a conferir com login. Para cada linha, HD Externo registra perfil, Grupo/Empresa, flags, fonte efetiva, filtro e contagem. A prova de publicação da referência V22.1 continua pendente.

| Seção | Entrada | Referência | HML | Conferência no clone |
| --- | --- | --- | --- | --- |
| Principal | Dashboard | `/Dashboard` | `/dashboard` | Abrir indicadores do período |
| Principal | Dashboard Corporativo | Sem entrada declarada | `/dashboardcorporativo` | Abrir comparativo por Empresa autorizada |
| Principal | Relatórios e Análises | `/Relatorios` | `/relatorios` | Abrir Vendas e comparar período e totais |
| Principal | Agenda e Calendário | `/Agenda` | `/agenda` | Abrir agenda e conferir filtros |
| Principal | CRM - Relacionamento | `/CRM` | `/crm` | Abrir relacionamento e histórico no escopo |
| Principal | Hub de Atendimento | `/HubAtendimento` | `/hubatendimento` | Abrir fila humana e mensagem de teste |
| Principal | Chatbot de Atendimento | Sem entrada declarada | `/chatbotatendimento` | Abrir conversa sintética no contexto da Empresa |
| Cadastros | Cadastros Gerais | `/Cadastros` | `/cadastros` | Selecionar entidade e consultar somente após clique |
| Operacional | Comercial e Vendas | `/Comercial` | `/comercial` | Abrir Comercial 360 e localizar o Pedido |
| Operacional | Estoque e Almoxarifado | `/Estoque` | `/estoque` | Consultar saldo e movimentos da Empresa |
| Operacional | Compras e Suprimentos | `/Compras` | `/compras` | Abrir compra e Fornecedor vinculado |
| Operacional | Expedição e Logística | `/Expedicao` | `/expedicao` | Abrir Pedido e suas entregas |
| Operacional | Produção e Manufatura | `/Producao` | `/producao` | Abrir ordem de produção e seu vínculo |
| Administrativo | Financeiro e Contábil | `/Financeiro` | `/financeiro` | Consultar título e o histórico de baixas |
| Administrativo | Recursos Humanos | `/RH` | `/rh` | Abrir a seção com perfil autorizado |
| Administrativo | Fiscal e Tributário | `/Fiscal` | `/fiscal` | Conferir acesso com emissão desligada |
| Administrativo | Gestão de Contratos | `/Contratos` | `/contratos` | Localizar contrato da Empresa |
| Sistema | Administração do Sistema | `/AdministracaoSistema?tab=integracoes` | `/administracaosistema?tab=integracoes` | Abrir a aba de integrações com perfil autorizado |
| Sistema | Documentação | `/Documentacao` | Sem entrada declarada | Testar montagem das quatro abas e acesso Sistema/ver |

- Nuvem corrigiu em branch própria o filtro do link para Relatórios, com contraprova versionada em `af1e300c`. Nove testes de KPIs aprovados. O filtro descarta datas inexistentes e preserva dias bissextos válidos. Recorte na [PR #629](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/629), aplicável sem conflito sobre `31b93194`. O [CI 46932483929](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46932483929) passou no SHA `af1e300c`, incluindo PostgreSQL. Integrada em `513f1589`. A contraprova na base `b026217d` aceitou 2026-02-30 e falhou como esperado. No SHA composto, passaram os nove testes focados. Nuvem acompanha o [CI 46932943185](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46932943185) e confere manifesto e hashes do pacote desse SHA. Versão servida e aceite dependem do HD Externo.

- Nuvem verificou o CI de `787ebae3`, job backend `143570997230`: `test:postgres` aprovado e inclui R09. A prova R09 espera 201 pedidos válidos numa página de uma linha, 202 quando inclui cancelados, início inclusivo, fim exclusivo e zero em outra Empresa. É a referência para conferir a adoção do resumo nas telas. Ainda falta equivalência com Relatórios e a data comercial de pedidos legados.

- A migration 017 e o DTO de Pedido persistem/exibem `created_at`, sem campo comercial `data_pedido` no agregado oficial atual. A coluna usada pelo relatório legado não pode ser recuperada pelo resumo existente. Nuvem pode alinhar o comparativo dos pedidos nativos usando criação e declará-la no filtro. Para pedidos importados, comprovar a data comercial na fonte antes de definir sua persistência e o contrato do período; preservar o timestamp de criação. HD Externo valida os dois recortes com dados de origem no clone quando disponíveis.

- Nuvem rastreou a data do resumo oficial: `PostgresPedidoRepository.list` filtra `created_at` com início inclusivo e fim exclusivo, e usa o mesmo predicado para lista e total. Dashboard Corporativo e Relatório por Origem filtram `data_pedido`. Um intervalo igual pode produzir números diferentes quando as duas datas divergem, por exemplo em pedidos legados. Antes de adotar o resumo em todas as telas, comprovar o significado da data no contrato e testar um pedido cuja data comercial e criação estejam em períodos diferentes.

- Documentação: a referência Base44 `2d8afca3` declara `/Documentacao` sob Sistema/ver no menu. A página tem Visão Geral, Padrões Técnicos, Cadastros e Roadmap. Os componentes da página usam conteúdo estático, sem consulta de dados de Grupo/Empresa; o material cita fluxos Base44 da época. O SHA HML `1936c057` não contém a página nem a entrada. HD Externo confirma o resultado da rota com login e perfil autorizado, distinguindo o retorno do HTML da SPA da montagem da página. Nuvem revisa o conteúdo e mantém o fluxo de Documentação separado do FAQ de atendimento.

- Nuvem executou os 19 testes do serviço de Pedidos no SHA `f2892a0d`. Todos passaram, incluindo validação de filtros, totais ponderados do Grupo e descarte quando permissões ou Empresas autorizadas mudam. Essa prova cobre o contrato da API; falta consumi-lo nas três telas com o mesmo intervalo e conferir os totais em sessão autenticada.

- Nuvem comparou os consumidores de Pedidos. Relatório por Origem usa uma lista limitada a 500, com datas inclusivas; o ranking de clientes descarta cancelados e pedidos sem nome de cliente. O trimestre do Corporativo começa dois meses antes do atual; o Dashboard principal usa o trimestre civil. Para o comparativo oficial, usar o mesmo intervalo explícito e a mesma regra de cancelamento nas três telas. Conferir quantidade e valor no resumo da API, preservando o ranking e os gráficos como recortes próprios. O aceite deve incluir mais de 500 pedidos, um cancelado, um sem nome de cliente e pedidos nas duas fronteiras do período.

- Nuvem conferiu os cartões do Corporativo: “Faturamento Total” soma valores de Pedidos e não consulta faturamento emitido. Para usar o resumo oficial, rotular a métrica “Valor dos pedidos” e alinhar filtros: o Corporativo usa dias inclusivos e inclui cancelados na soma atual, enquanto o helper oficial usa fim exclusivo e exclui cancelados. Preservar a semântica dos gráficos até existir agregação oficial equivalente. Os oito testes locais da política de KPIs passaram.

- Contrato oficial de Pedidos para o Corporativo: no escopo Grupo, a API fornece total, valor, ticket e subtotais por Empresa autorizada em um único snapshot. A lista de pedidos vem vazia nesse modo. O seletor pode escolher o subtotal da Empresa sem trocar a sessão. Gráficos por tempo ou situação precisam de agregações próprias. A integração deve passar os mesmos limites de período e a mesma regra de cancelamento de Relatórios; o helper do Dashboard hoje aplica período predefinido e exclui cancelados. Validar esses critérios antes de substituir os indicadores do Corporativo.

- Painéis no SHA servido `1936c057`: Dashboard usa permissão Dashboard/ver, contexto visual e atalhos para relatórios e módulos. Dashboard Corporativo exige Dashboard/Corporativo/visualizar e acrescenta o filtro de Empresa e a comparação de Grupo. Ambos apresentam Pedidos, Clientes, Produtos, contas a pagar/receber, Entregas e Produção. O Corporativo ainda consulta a fachada de entidades e filtra período e Empresa no navegador; a candidata `787ebae3` já usa o resumo oficial de Pedidos no Dashboard principal.
- Proposta: compartilhar primeiro a fonte oficial de Pedidos, preservando o comparativo e as permissões do Corporativo. Critério de aceite: mesmo período e contexto em Dashboard, Corporativo e Relatórios, com igualdade de totais, filtros de Empresa e distinção entre zero, indisponível e acesso restrito. Até essa prova, manter ambas as rotas e atalhos.

- Atendimento em `1936c057`: Hub (`/HubAtendimento`) atende filas humanas, mensagens e transbordo por contexto, com permissões próprias de visualização e edição. Chatbot (`/ChatbotAtendimento`) executa conversa automatizada, filtra intenções ativas e interações por sessão e exige Empresa e acesso CRM/Atendimento na página. O Hub também lê interações do bot para SLA. As funções são complementares; preservar ambos os atalhos. Aceite: perfil autorizado abre a fila humana e uma sessão sintética do bot na Empresa correta, e o perfil sem acesso não lê o histórico. Contagens e fonte efetiva em HML ainda pendentes.

- Referência Base44 `2d8afca3`, commit de 30/11/2026. O código declara 17 entradas. No código de `1936c057` há 18, com 16 em comum. Documentação (`/Documentacao`) consta na referência e não foi localizada no menu ou nas páginas de `1936c057`. Dashboard Corporativo e Chatbot de Atendimento constam em `1936c057`. Dashboard e Hub de Atendimento continuam presentes nos dois menus.
- A verificação cobre entradas declaradas no código. Publicação V22, visibilidade por perfil, conteúdo, contagens e finalidade equivalente ainda dependem de evidência autenticada. Priorizar a contraprova de Documentação e comparar Hub/Chatbot e Dashboard/Dashboard Corporativo por ação e fonte antes de propor unificação.

- **V22 × HML, Atendimento:** `2d8afca3` exclui `ChatbotAtendimento` do registro e da montagem das rotas, com comentário de consolidação no Hub (P5). O Hub declara as mesmas dez abas nas duas revisões: atendimento, analytics, base, configuração, fila, Meu Painel, multicanal, relatórios, SLA e templates. Em `1936c057`, a rota adicional do Chatbot usa intenções ativas e interações da sessão e permite enviar mensagem no contexto de Empresa. A presença da aba Multicanal nas duas revisões não prova equivalência com esse fluxo. Aceite em clone: comparar intenção, mensagem, histórico e transbordo com perfil CRM/Atendimento em Empresa autorizada antes de redirecionar o link legado.

- **V22, Documentação:** em `2d8afca3`, `/Documentacao` está registrada e protegida por `Sistema/ver`. O título identifica V22.1 e o conteúdo estático tem quatro abas: Visão Geral, Padrões Técnicos, Cadastros e Roadmap v4.0. Em `1936c057`, a ausência tem causa comprovada: o commit ancestral `893ef5e0` removeu menu, rota e página com autorização então registrada no STATUS, em 31/05/2026. A revisão Base44 de referência ainda precisa de evidência de publicação. Se a recuperação da seção for aprovada com base nessa evidência, homologar o link legado, as quatro abas e o acesso `Sistema/ver` em clone.

### Páginas registradas fora do menu

O registro `src/pages.config.js` contém 23 páginas na referência `2d8afca3` e 29 em `1936c057`, sem contar a raiz da aplicação. As chaves abaixo vêm dos registros de cada revisão. A montagem e as permissões efetivas precisam de confirmação no ambiente servido.

| Registro | Referência | HML | Conferência no clone |
| --- | --- | --- | --- |
| `Home`, `ConfiguracoesUsuario` | Presente | Presente | Confirmar chegada à página inicial e acesso às próprias preferências pelo avatar. |
| `EntregasMobile`, `ProducaoMobile` | Presente | Presente | Confirmar o atalho móvel, a Empresa autorizada e o acesso à tarefa sintética correspondente. |
| `OrcamentoSite`, `PortalCliente` | Presente | Presente | A referência declara site público e portal por token. O App da HML exige sessão antes de montar as rotas registradas. Conferir o acesso externo efetivo antes de unificar links. |
| `portal` | Ausente | Presente | O wrapper encaminha as propriedades diretamente a `PortalCliente`. Preservar os dois endereços e conferir token, sessão e navegação equivalente. |
| `Integracoes` | Ausente | Presente | A rota direta e a aba administrativa renderizam `IntegracoesIndex`. Conferir perfil com `Sistema.Integracoes.visualizar`, perfil sem acesso e aba inicial, sem acionar integrações reais. |
| `Empresas` | Ausente | Presente | A tela aponta para Cadastros Gerais como mestre e ainda cria e edita Empresa via fachada. Comparar IDs, campos, escopo e auditoria antes de concentrar as gravações. |
| `DashboardFechamentoPedidos` | Ausente | Presente | Confirmar destino a partir de Comercial e acesso aos mesmos Pedidos oficiais. |
| `DemoMultitarefas` | Ausente | Presente | Confirmar se há atalho ativo e se o perfil operacional pode alcançá-lo. |

**Primeira equivalência comprovada no código:** `/Integracoes` e Administração → Integrações já compartilham o componente oficial. Manter a aba como entrada do menu e o endereço direto como atalho legado. Antes de qualquer redirecionamento, provar equivalência de acesso e estado inicial para quem possui apenas a permissão granular. HD Externo registra essa evidência autenticada. Nuvem decide sobre um redirecionamento somente após a contraprova.

**Integrações, contraprova Nuvem:** os cinco testes existentes passaram na integração `a57a00b3`, cobrindo rota, menu e componente compartilhado. Em `1936c057`, a rota direta usa `Sistema / Integracoes / visualizar`. A aba usa `Sistema / Integrações / visualizar` dentro de Administração, que também aplica uma proteção de módulo. As regressões de código ainda deixam pendente a equivalência da decisão do guard com perfil granular em sessão autenticada. HD Externo compara rota direta e aba com o mesmo perfil e Empresa, repete com perfil sem acesso e registra a aba inicial e o resultado dos guards. Preservar o atalho direto durante a validação. A regra para novas propostas está em `AGENTS.md`, seção 1.1.

**Empresas, consolidação do cadastro mestre:** em `7ba58162`, `/Empresas` e Cadastros → Organizacional → Empresas compartilham `EmpresaForm`. A rota antiga agrega visão operacional e busca por razão social, nome fantasia ou CNPJ. Ela ainda mantém handlers próprios de criação/edição pela fachada e invalidação de cache. Quando o runtime usa o cliente Organizacional HTTP, o contrato oficial oferece leitura e PATCH em `/api/v1/empresas` e ainda rejeita criação. O botão Novo da rota antiga, por si só, não comprova criação suportada. Na composição `ce5a5a5e`, 38 testes passaram, incluindo formulário compartilhado, releitura por ID, preservação fiscal e limpeza de seleção na troca de escopo.

**Próxima validação de Empresas:** HD Externo compara os mesmos IDs, Grupo, campos e permissões nas duas entradas, com alteração sintética no clone e releitura em sessão nova. Nuvem mantém Cadastros como destino mestre, preservando a visão operacional e o link direto. Após a prova, avaliar concentrar a gravação em Cadastros com seleção manual de Empresas, respeitando a abertura sem consultas. Verificar que o perfil somente leitura conserva acesso à visão e que a ação Novo segue a capacidade do runtime.

## Contas a Receber: origem e destino ainda separados

- HD Externo cruzou em READ ONLY os centros `CC001` e `CC011` pelo mapa privado `f8a47412` (ID nativo, Empresa de origem e destino e codigo literal). Ambos aparecem uma vez na Empresa mapeada, ativos e com identidade conciliada. O recibo `6dc16eeb` nao informa conta contabil padrao para nenhum. Confirma cadastro de centro, nao parametrizacao da venda; CC011 segue fora e a conta 3.1.01 permanece apenas no Grupo. Nenhuma escrita.

- Nuvem conferiu o contrato vigente: `GET /api/v1/pedidos/:id/vinculos-contabeis` seleciona `id` e `descricao_conta` pelo mesmo `group_id` e `empresa_id` do pedido. O SQL candidato exige referência composta `(plano_contas_id, group_id, empresa_id)`. O formulário legado usa `codigo_conta` e `nome_conta`; o mapeamento precisa preservar o código contábil literal, a hierarquia e o estado da conta. A árvore Base44 tem 21 contas já ensaiadas em staging e quatro pais pendentes. A conta `3.1.01` é analítica ativa no Grupo, sem Empresa comprovada.
- Para o próximo ensaio, o HD Externo apresenta a parametrização de venda por Empresa com conta e centro identificados na fonte. Nuvem reconcilia o mapa com os IDs oficiais, valida se a conta pode receber lançamento e verifica o vínculo composto no clone. CC001 permanece como evidência de 3Z; CC011 segue fora até comprovar o uso para vendas da CPA. Nenhum mestre será criado a partir da fixture sintética.
- HD Externo verificou que `PlanoContasForm` hoje deriva `codigo` de `codigo_conta`. Preservar os dois codigos, sem portar a propagacao generica do Base44. Para revisao: avaliar mestre unico com vinculo explicito por Empresa no padrao das condicoes de pagamento, sem substituir a integridade da FK por permissao visual. Testar leitura, FK, negacao cruzada, hierarquia e replay. Nenhum vinculo aprovado ou escrito.

- HD Externo reconferiu export Base44 de Plano de Contas `140f703d` e recibos `ae00ae41`/`645e1eb2`: 26 contas do Grupo, zero por Empresa, 12 analiticas ativas. Arvore: 21 fechadas, quatro sem pai direto e uma dependente de ancestral ausente. A 3.1.01 e unica, ativa, analitica e fechada no Grupo, sem Empresa. O ensaio de staging das 21 nao criou contas operacionais. O contrato de faturamento exige a Empresa; nao duplicar a conta nem atribuir CPA/3Z ou CC011 sem regra aprovada.

- Nuvem reexecutou no SHA `5b1775e0` a suíte de composição em banco isolado, com o SQL candidato e dados sintéticos. Três testes aprovados, zero pulados. A prova inclui isolamento entre Empresas, rejeição de gravação fora do escopo, baixa parcial e releitura HTTP após reabrir a aplicação com saldo `0.00` em todas as parcelas do ensaio. A suíte também exercita a rota HTTP de baixa em configuração sintética. O aceite com nova sessão na HML e a conciliação da carteira real continuam pendentes.

- HD Externo executou o candidato `contas_receber_pedido.sql` no clone restaurado com search_path restrito. Pedidos e Centros existem; Plano de Contas nao. A guarda abortou antes da DDL com `CONTA_RECEBER_DEPENDENCIA_LOCAL_AUSENTE: plano_contas`; ambas as tabelas de recebiveis permaneceram ausentes. Nao usar schema public nem plano sintetico como mestre. Proximo: definir o contrato canonico de Plano de Contas e seus vinculos de Empresa com a Nuvem, em paralelo ao relatorio nativo da carteira.

- HD Externo: buscas dirigidas no HD e na area privada da VPS nao localizaram relatorio nativo de carteira de Clientes. Arquivo de baixas de Fornecedores e recibo Base44 de centro/plano nao substituem corte e carteira do legado. Preservar as contagens EMP ja registradas sem somar duplicatas, cartao e retornos por nome de tabela.
- Snapshot canonico READ ONLY da HML confirmou ausencia de contas_receber e contas_receber_recebimentos, existentes somente no delta candidato no repositorio; condicoes de pagamento e vinculos/parcelas estao presentes com RLS forcada. Sao configuracao, nao titulos. Proximo: obter relatorio nativo em copia isolada e ensaiar o delta candidato separadamente quando couber. Nenhum saldo calculado, gravado ou confirmado.

## Comercial — cartão de Preços sem consulta antecipada

- Nuvem publicou a [PR #627](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/627), SHA `102a355a`. Comercial mantém o cartão Tabelas de Preço e o link para Cadastros Gerais. A consulta legada removida não tinha consumidor. Três testes locais passaram, incluindo a regressão que verifica o cartão, o link e a ausência da consulta. O CI do SHA da PR passou no [run 46909108600](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46909108600). O aceite autenticado segue pendente.
- Nuvem compôs os dois commits em clone sobre `caf96a30`, sem conflitos. O teste novo falhou na base pela chamada de `TabelaPreco` e passou após aplicar o recorte, junto com os dois testes focados existentes. A composição local `a10a2853` passou no lint dos dois arquivos alterados e no build web. Frontend, backend, A1 e composição aprovados no SHA da PR.
- Nuvem integrou o recorte no merge `748458db` e reexecutou os três testes focados com sucesso. CI e pacote do merge serão acompanhados pelo SHA exato. HD Externo valida em clone a navegação até Cadastros e a ausência de leitura de preços ao abrir Comercial ou trocar de Empresa. A origem da tabela 001 segue como investigação separada.

## Revenda: referencias do catalogo de destino reconferidas

- HD Externo conferiu `produtos-homologacao-classes.csv` no HD (SHA `08d46d20`): 37/37 em PENDING_RBAC_TARGET_MAPPING, zero IDs de destino, zero revisores e zero autorizadas. O export de 1.208 candidatos mantem SHA `44412eb3`. A planilha registra pendencias, nao um mapa homologado; zero dos 52 liberados. Buscar fonte nativa com classe e escopo ou encaminhar decisao de equivalencia com evidencias, sem inferir.

- HD Externo cruzou em snapshot READ ONLY as 37 classes de `e8893124` com os 91 Grupos de Produtos (40 ativos) e 11 Setores atuais do Grupo CPA. Apos aparar espacos e ignorar caixa: 29 classes com igualdade de codigo, uma por nome, zero por codigo e nome juntos, zero rotulos de Setor coincidentes. Nao autoriza vinculo por codigo isolado. Os 52 candidatos seguem sem mapa oficial de classe e Empresa; nenhuma escrita.

- HD Externo: no HD, a proposta de Grupo `21ac34de` segue PROPOSED_NOT_APPLIED, sem Empresa de origem atribuida e sem IDs aplicados. A revisao de classes `e8893124` cobriu 37 classes e 1.208 produtos, mas comparou apenas quatro Grupos e quatro Setores do retrato antigo: 37 NO_MATCH e importacao nao autorizada. Nenhum desses arquivos substitui mapa oficial da classe nativa nem autoriza os 52 candidatos. Preservar os insumos e buscar evidencias nativas de classificacao e escopo.

- HD Externo, snapshot canonico READ ONLY da HML: 273 Produtos, todos ativos, compartilhados no Grupo e com codigo legado. Os 273 possuem Grupo de Produto, Setor e Unidade encontrados no mesmo Grupo. Esta prova confirma a integridade do destino, nao a equivalencia da classe nativa nem a Empresa de origem dos 52 candidatos.
- Proximo: localizar mapa oficial de classe nativa e escopo de Empresa, preservar as 52 linhas em revisao e nao reimportar os 273 Produtos. Nenhuma escrita na HML ou operacional.

## Clientes: executor sucessor localizado na area privada

- HD Externo reconferiu o par `client-restore-1500-1936c057-hml.candidate.private.js` / `.private.json` na entrada privada da VPS. Executor `871bd2b8f54b48216ce0771800683e6b15def044f1f5019c24293e9f74c03c8f`, decisao `56cc0292e3b5d870ddd131c8087535eaa6b43dc5d39fcdd99fd367791e6d146c`. Sintaxe conferida no Node do runtime `1936c057`, sem executar o arquivo. Reutilizar a copia existente; Nuvem ainda precisa confirmar leitura e hash pelo canal privado autorizado.
- Proximo: Nuvem revisa o executor exato; HD Externo ensaia no clone e mantem a escrita bloqueada ate aprovacao especifica. Nao misturar com IE ou baixas. Nenhuma escrita, transferencia de dados reais ou mudanca operacional.

## Preços — pacote da PR #609 localizado

- HD Externo ensaiou a ACL candidata com oito linhas de referencia sem valores, vinculadas a Empresa historica de `0e1f390e`. No clone restaurado, papel restrito com RLS forcada: Empresa historica 8, outra Empresa 0, Grupo sem Empresa 0, sem contexto 0 e nenhum privilegio de escrita. ROLLBACK removeu a tabela da prova. Nao prova RBAC/HTTP ou consolidacao do Grupo; proximo: Nuvem define o contrato no modulo existente, preservando Precos vigentes. Nada aplicado na HML.

- HD Externo: `0e1f390e` conferido em READ ONLY no clone restaurado de `ed4e2875`. Oito ajustes apontam por codigo literal no Grupo a dois Produtos ativos e a unidade ativa de sigla coincidente; uma Empresa historica existente nos oito. Os Produtos sao compartilhados, sem Empresa proprietaria. A prova nao autoriza cobranca, preco vigente, consolidacao ou leitura operacional do historico. Proximo: definir contrato canonico e ensaiar a ACL efetiva sem tocar nas tabelas de Precos vigentes.

- HD Externo: exports SCI pinados `f330c03a` (6 cabecalhos) e `d9c07e8e` (5.162 itens), zero orfaos e duplicatas por tabela/classe/material. Codigo numerico 1 tem 1.029 itens; literal 001 ausente nesse export. Nao equiparar ao Base44 ou browser. Recibo de vigencia `2c4731a2` conferido: sem confirmacao nativa e sem escrita; 1.027 sobreposicoes entre tabelas nao comprovam conflito na chave de destino. Os oito ajustes `0e1f390e` e contrato `adaccaf5` sao historia separada, nao Precos vigentes; falta prova com ACL efetiva. Nenhum lote promovido ou transferido.

- Nuvem rastreou o caminho de leitura que coincide em `1936c057` e `59ad0919`: Comercial consulta `filterInContext(TabelaPreco)`, que chama `entityListSorted`. Em modo HTTP, `TabelaPreco` está fora da lista de entidades direcionadas à API e esse caminho usa o armazenamento local. Em modo remoto, a fachada pode usar Base44. O cliente específico da PR #609 oferece `/api/v1/tabelas-preco`, mas a consulta legada de Comercial continua separada. Para confirmar a origem da 001 em Casa, preservar a sessão e confrontar o modo do build, a requisição efetiva ou o registro literal no armazenamento local antes de limpar o navegador. O vínculo de Empresa continua pendente.

- Nuvem reexecutou 25 testes no SHA `59ad0919`, todos aprovados. A suíte isolada confirmou pela API o código sintético `001`, listagem e detalhe após reiniciar a aplicação, edição conjunta e rollback. A prova sintética não determina a origem da tabela vista em Casa. O snapshot da HML abaixo confirmou ausência no banco oficial.

- HD Externo: snapshot canonico somente leitura da HML retornou zero cabecalhos, zero itens e zero vinculos por empresa no schema oficial. Codigo oficial e legado literal `001`: zero. A tela de Casa ainda precisa de prova equivalente de origem, sem limpar o navegador; o resultado nao identifica armazenamento local nem outro ambiente. Sem DDL ou dados gravados.

- HD Externo: consulta somente leitura com papel efetivo confirmou `tabelas_preco` (com `codigo_tabela_legado`) e `tabela_preco_itens`, ambas com RLS forcada. Zero policies aplicaveis e nenhum SELECT (nem por coluna), INSERT ou UPDATE nessas relacoes. O tar `59ad0919` nao foi encontrado na area privada da VPS pesquisada; aguardar entrega ou reproducao verificada. Nao inferir origem da 001 pelo catalogo. Sem mudanca de acesso ou escrita.

- **Preços vigentes #609, composição local Nuvem:** `59ad0919` sobre `e34b4078` conflitou apenas no STATUS e no HANDOFF. A contraprova no checkout descartável manteve os documentos atuais e passou em 56 testes web (incluindo as quatro grades em Chromium) e 16 de API. A API preservou o código sintético `001` e a edição conjunta após reiniciar. A PR continua aberta e exige conciliação documental e CI composto para integração. O tar original segue disponível no workspace privado; a Nuvem não dispõe de sessão SSH autorizada neste executor para a entrada da VPS. A entrega depende de um canal privado comum e do recibo do HD Externo. A Nuvem conciliou os documentos na PR, preservando os registros de ambas as branches. O delta de código de `ec9fd019` coincide com o ensaio de 72 testes. [CI 46935580558](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46935580558) aprovado para esse SHA, incluindo PostgreSQL.

- Nuvem localizou no armazenamento privado o pacote de clone `erp-zuccaro-59ad0919-precos-clone.tar.gz`, 4.044.312 bytes. SHA-256 confirmado: `1bb03fcbba8a3d7919caeb4895d133563b68089e564ee2f55cbb6b982db25964`. O manifesto interno confirma `59ad091930c07d848f715c54b4838f9c557a2efb`. Na reconferência, todos os 2.240 arquivos do tar coincidiram com o manifesto por tamanho e SHA-256, e os marcadores API e web coincidiram com o SHA. O manifesto identifica ensaio em clone, sem migrations executadas ou banco/segredos no pacote. A inspeção do JavaScript compilado confirmou `VITE_ERP_BACKEND=http` e as flags de leitura e escrita de Preços em `true` no tar original. O empacotador geral limpa as variáveis Vite recebidas e ainda não ativa essas duas flags, portanto um pacote geral do mesmo código exige validação separada da configuração. O HD Externo ainda precisa confirmar o recebimento por hash e executar o roteiro de persistência. Frontend, backend, A1 e composição passaram no CI desse SHA. O job de pacote HML foi pulado.
- Nuvem recompilou API e web no SHA exato com o empacotador canônico em modo de validação. O manifesto novo também tem 2.240 arquivos. A API coincide integralmente com o pacote original; a comparação apontou 419 caminhos da web adicionados, removidos ou com conteúdo diferente. Em novo build com dependências do frontend em diretório físico, o manifesto repetiu o hash da reconstrução anterior. Portanto, o link de dependências não explica a diferença observada. O HTML original e o reconstruído usam o mesmo CSS, porém apontam para bundles JavaScript diferentes. A Nuvem conferiu os 2.240 arquivos do tar original por tamanho e SHA-256 contra seu manifesto. A causa da diferença na web segue em investigação. Para aceite do pacote original, o HD Externo confere o hash acima após a transferência privada. Um build local deve ter recibo e manifesto próprios.
- Nuvem coordena a entrega pelo canal privado e HD Externo registra o hash recebido. No clone, validar listagem e detalhe, gravar cabeçalho e itens sintéticos, reabrir em sessão nova e confirmar que uma falha de item reverte toda a gravação. Para a tabela 001, comparar Casa e Empresa na mesma URL, versão, perfil, contexto e filtros, registrando a origem de cada resposta antes de limpar dados locais. Preservar o código e aguardar evidência de escopo antes de atribuir Empresa. Recebimento e aceite seguem pendentes.

## Cadastros — diagnóstico do seletor e da permissão

- Nuvem revisou o código servido em `1936c057`. Em modo HTTP, `EmpresaSwitcher` usa as empresas ativas do Grupo na sessão oficial, vinculada ao mesmo ator e Grupo. O campo de busca filtra essa lista local. A proteção da página verifica a árvore de permissões da sessão e chama `entityGuard` somente quando a decisão local permite. Isso explica como distinguir a negativa local da negativa no servidor. A causa efetiva na sessão real ainda precisa de captura.
- HD Externo, em novo login: registrar se ator e Grupo correspondem entre sessão e interface, quantas empresas a sessão oferece e quantas ficam elegíveis, se a árvore autoriza Cadastros/ver e se houve chamada e resposta de `entityGuard`. Guardar apenas decisões, contagens e status no recibo sanitizado. Se a tela abrir, retomar a captura de GETs nos dois percursos de troca. Nenhuma ampliação de acesso nesta etapa.

## Expedição — regressões no SHA do pacote

- Nuvem conferiu que o recorte da PR #625 se compõe sem conflitos com a integração `d0087424`. O empacotador habilita o fracionamento apenas em modo de validação, identificado no manifesto. A futura versão geral exige decisão explícita sobre a habilitação em HML após o aceite do clone; o pacote de ensaio continua separado.

- Nuvem reexecutou no SHA `574771aa` os testes de política de Entregas, fluxo operacional, erros HTTP, integração de telas e abertura pelo menu. 60 aprovados, zero falhas e zero pulados. O aceite autenticado da lista e contagem após salvar entrega fracionada permanece com o HD Externo.
- No clone da candidata, usar um pedido sintético por Empresa, com duas entregas cada. Registrar lista e contagem antes e após salvar, conferir que ambas as entregas mantêm o ID do pedido e a Empresa, voltar ao menu, reabrir Expedição e trocar CPA → 3Z → CPA. Conferir a Empresa da lista em cada troca e o consolidado no Grupo quando autorizado.

## Cadastros: sessao real bloqueada antes da troca

- Contraprova de codigo: entre `1936c057` e `906072e4`, mudanca em Comercial, sem diff no seletor, na sessao HTTP ou no gate do layout. 54 testes focados passaram (sessao, contratos de DOM e prefetch), com dependencias de lockfile identico no D:. Nao inferir a causa da sessao real; comparar empresas e permissao efetivas em login novo, sem capturar token ou dados pessoais.

- HD Externo, HML `1936c057`: Chrome com sessao existente abriu Comercial no Grupo CPA. O seletor mostrou apenas Grupo CPA, inclusive apos buscar 3Z. Ao entrar em Cadastros pelo menu, a interface negou `Cadastros: ver`. Perfil exibido Proprietario; nao equivale a permissao efetiva comprovada. Nao foi possivel trocar CPA/3Z nem medir consultas, busca ou paginacao. Nenhum pedido de acesso, limpeza de sessao, escrita de cadastro, grant ou deploy.
- Proximo: fazer contraprova com login novo separado, preservando a sessao original; se persistir, comparar permissao efetiva e resposta do seletor sem ampliar acesso. Baixas `e9af1359` continuam aguardando aprovacao especifica.

## Cadastros: versao efetivamente servida na HML reconferida

- HD Externo: API e web em execucao. Comparacao de SHA-256 com o pacote privado `1936c0573e39b53cc758c2dc44d3f67fe29df9f7`: 278 arquivos de API dist e 216 da web identicos. HTML da rota publica `/cadastros` identico ao index do pacote; `/api/meta` exige sessao (401 sem login). Sem deploy ou mudanca de acesso.
- Proximo: aceite autenticado desta versao, com os dois percursos de troca CPA/3Z e captura por etapa. O resultado da integracao em outro SHA nao substitui o aceite do pacote servido. Baixas `e9af1359` seguem aguardando aprovacao especifica; sem carga.

## Cadastros — contraprova na integração

- Nuvem executou três regressões no HEAD `906072e4`: consulta de Clientes sob demanda em Comercial com descarte de resposta tardia, troca de Empresa sem prefetch de Cadastros Gerais e escopo de Grupo Empresarial. Três aprovadas, zero puladas. O caso de Comercial cobre a origem dos GETs antecipados identificada em `Comercial.jsx`.
- HD Externo mantém o aceite com login real. Registrar API/web e SHA servido, separar a troca iniciada em Comercial da iniciada em Cadastros e marcar os GETs por etapa até abrir Clientes ou Produtos. O aceite ainda deve cobrir busca por nome e código, página 2 com busca pendente, respostas tardias e tempos em cache frio e quente.

## Baixas historicas: previa somente leitura confirmada na HML

- HD Externo executou o preflight do SHA `7b7e850c` com o principal efetivo, pin privado e manifesto `e9af1359` em container efemero sem rede e com montagens somente leitura. Resultado: 9.963 e 141 pendentes por empresa, zero existentes. O preflight abriu transacoes somente leitura e nao aplicou DDL, grants ou carga.
- Proximo: aguardar aprovacao especifica do manifesto `e9af1359` e delta `20f7f96f`, revalidar o backup restaurado no ato e executar apenas o historico autorizado. Sem pagamento, saldo, deploy ou operacional.

## Baixas historicas: CLI de escrita ensaiado com manifesto real

- HD Externo reproduziu o SHA `7b7e850c` no clone sem rede (tar local dos oito arquivos SHA-256 `7d6dc5dcddb5c10763a653ce55c6d495c192542d08aa6c96585e68d5b1329d1c`, distinto do tar da Nuvem). Com papel restrito, pin e aprovacoes sinteticas exclusivas do clone, SQL pinado abriu/fechou a janela. CLI aplicou 9.963/141 e reverteu 9.963/141; ambas as repeticoes alteraram zero. Acrescentou 11+11 eventos de auditoria com a policy restaurada. Ao fechar: 10.104 arquivadas, zero ativas, 789 fornecedores, nenhum privilegio da janela. Tres tabelas financeiras comparadas coincidiram em contagem e checksum com a base anterior ao ensaio. Clone desligado.
- A repetição foi exercitada no CLI exato. A interrupção após o primeiro commit foi demonstrada no adaptador anterior. O [run 46903501518](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46903501518) concluiu no SHA exato `7b7e850c` com frontend, backend, A1 e composição aprovados. O job de pacote HML foi pulado.
- Próxima etapa: HD Externo revalida o backup restaurável e o destino, confere os hashes privados do manifesto e do delta de acesso e registra a aprovação específica antes de abrir a janela na HML. Após execução autorizada, conciliar os totais por Empresa, auditoria, saldo e fechamento. Nenhuma escrita, pagamento ou deploy foi executado na HML.

## Baixas históricas — pacote do executor para clone

- Nuvem verificou o pacote de ensaio da PR #626 no SHA `7b7e850c14fc568d94ef8348134fbd9970084e23`. SHA-256 do tar `c818613ae76515373f790e32d6f6e20e3149e538f8707b4ef1b06026cdf4deb7`. Os oito arquivos conferem com Git. O tar fica na Nuvem e pode ser reproduzido a partir dos scripts de baixas, SQLs candidatos e mapeamento canônico desse SHA. O ensaio PostgreSQL sintético comprovou aplicação, rollback por falha de auditoria, repetição sem duplicatas, reversão, nova reversão e revogação da janela.
- Nuvem reexecutou os nove testes focados no SHA do pacote: 9 aprovados, zero falhas e zero pulados. CI final comprovado pelo run `46903501518` no mesmo SHA. O recibo de backup `ed4e2875` foi reconferido pelo HD Externo em 38 tabelas, com contagens e checksums iguais aos da HML no instante da leitura.
- HD Externo concluiu o ensaio do manifesto `e9af1359` em clone descartável, conforme o recibo acima. A escrita na HML continua condicionada a backup atualizado e autorização específica.
- Nuvem confirmou o CI de Expedição da PR #625 no SHA `574771aa`: frontend, backend, A1 e composição aprovados. O pacote de runtime foi pulado. HD Externo segue responsável pelo aceite autenticado em CPA e 3Z.


### Reprodução do pacote de ensaio no HD Externo

Em um checkout do repositório, execute em Bash. A conferência do tar detecta divergência no transporte ou na reprodução. O clone deve usar o servidor compilado a partir do mesmo SHA, pois o tar contém apenas o código do ensaio e os SQLs.

```bash
set -o pipefail
sha=7b7e850c14fc568d94ef8348134fbd9970084e23
pacote="baixas-historicas-ensaio-${sha}.tar.gz"
git archive --format=tar "$sha" \
  docs/LEGADO_MAPEAMENTO_CANONICO_RASCUNHO.md \
  scripts/legado/{run-supplier-settlement-hml-preflight,run-supplier-settlement-hml-write,supplier-settlement-history-rehearsal}.mjs \
  server/schema-candidates/legacy_supplier_settlement_history{,_destination,_window,_window_close}.sql \
  | gzip -n > "$pacote" &&
printf '%s  %s\n' c818613ae76515373f790e32d6f6e20e3149e538f8707b4ef1b06026cdf4deb7 "$pacote" | sha256sum -c -
```

O roteiro de aplicação, retomada e retorno está no mapeamento canônico dentro do tar. O recibo sanitizado deve indicar SHA do executor, hash do manifesto e do backup, totais por Empresa (9.963 e 141), resultado da reaplicação e da reversão, conferência de auditoria e saldo e fechamento da janela. Os arquivos privados ficam com o HD Externo.

## Migração em escala — próximos lotes por evidência

Fila baseada no inventário privado já registrado abaixo e no [mapeamento canônico](LEGADO_MAPEAMENTO_CANONICO_RASCUNHO.md). Execução com dados reais fica com o HD Externo. A Nuvem responde pela revisão dos executores e pelo CI.

| Frente | Estado comprovado | Próxima ação e responsável |
| --- | --- | --- |
| Baixas históricas de Fornecedores | 10.104 elegíveis para o ensaio do executor `7b7e850c` com `e9af1359`; outras 2.410 do recorte de 12.514 seguem excluídas do manifesto derivado | HD Externo reproduz o pacote acima, executa em clone e concilia Grupo/Empresa, auditoria e retorno |
| Clientes | 1.500 reativações ensaiadas em três lotes, sem criar mestres; IE é operação separada e a candidata atual é `72ea5311` | HD Externo disponibiliza pelo canal privado o código do executor sucessor e os hashes para revisão da Nuvem, depois ensaia aplicação e reversão em clone. A IE tem ensaio e aprovação próprios. Clientes ficam fora do Base44 |
| Revenda | 1.208 candidatos, 52 com código, descrição e unidade coincidentes; zero novos elegíveis | HD Externo comprova mapa oficial de classe, Grupo, Setor, Empresa e IDs antes de preparar lote |
| Obras e Preços | 1.536 cruzamentos candidatos de ajustes de Obras, nenhum pela chave completa; recorte Base44 de Preços com zero itens aptos | HD Externo comprova chave e Empresa de Obras e Produto, unidade e vigência de Preços. Mantém a tabela 001 pendente de procedência e escopo |
| Compras, Pedidos e Contas a Receber | Contagens de origem documentadas; carteira por Empresa e data de corte ainda pendente | HD Externo cruza os pedidos com documentos e itens e extrai o relatório nativo da carteira antes de conciliar valores |

### Clientes — qual executor revisar

O identificador `1aca05e8` é do artefato privado testado anteriormente em clone. O manifesto associado fixa o runtime `a8de719c`. Para `1936c057`, os recibos registram preflight somente leitura `9478307f` com 1.500 fingerprints conferidos, ensaio separado `9d336100` e decisão candidata `489971b5` em revisão. O HD Externo disponibiliza o código do sucessor para a Nuvem conferir vínculo ao runtime, backup, manifesto, destino e ACL antes do ensaio exato de aplicação e reversão. Cada escrita depende de aprovação específica dos hashes finais.

## Expedição — pacote com atualização da lista

- Nuvem conferiu o pacote de clone `574771aa7a3e04c2986b5c5ab2056cb3a20cf0d5`, com API e web no mesmo SHA e 2.240 arquivos iguais ao manifesto. SHA-256 do tar `88cafe26ddd79a12ebff97e312cde53d1316b56cef9b3499db06c36e0fbaedc6`. O pacote inclui o ajuste da lista e da contagem após salvar.
- HD Externo reproduz este SHA com o procedimento de clone documentado e valida a lista em CPA e 3Z. O tar local fica na Nuvem enquanto faltar transferência privada. O CI desse SHA passou. A contraprova autenticada segue pendente.

## Expedição — atualização da lista após salvar

- Nuvem publicou `574771aa` na PR #625. O formulário invalida a lista e a contagem de Entregas nos escopos do Grupo e da Empresa afetada. Lint e 60 testes locais passaram. A contraprova autenticada precisa verificar a atualização da lista após salvar uma entrega fracionada. Para esse caso, o HD Externo deve reproduzir o novo SHA; o pacote `6ee94802` é anterior ao ajuste.
- CI da PR #626 em `2fbc5915`: A1 e composição aprovados; frontend e backend em andamento. Prévia privada segue com HD Externo.

## Baixas historicas: cobertura de dados do backup reconfirmada

- HD Externo: snapshot consistente READ ONLY da HML, pelo verificador canonico de backup. Banco, schema e cluster validos no recibo `ed4e2875`; 38 de 38 tabelas do recibo com contagem e checksum de conteudo identicos, zero divergencias. O tar ja restaurado possui copia externa previamente relida e conferida. Nao foi executada a rotina de retencao e nenhum novo snapshot foi gerado.
- A prova cobre o conteudo das tabelas do recibo no instante da leitura; revalidar no ato e gerar sucessor se houver mudanca. Proximo: executor final de escrita, revisao do pacote e aprovacao especifica de `e9af1359`. Nenhuma escrita na HML.

## Baixas historicas: CI da previa aprovada e empresas conferidas

- HD Externo confirmou run `46902155692` da PR #626, SHA `2fbc5915`: frontend, backend, A1 e composicao passaram; pacote HML pulado. A prova de 10.104 pendentes em clone continua valida; a previa nao autoriza escrita.
- Na HML, consulta somente leitura pela API confirmou duas empresas do Grupo CPA com contagem e checksum iguais ao backup restaurado `ed4e2875`. Soma-se a prova anterior dos 789 fornecedores, sem afirmar cobertura integral do snapshot. Proximo: executor final, backup atualizado e gate especifico. Nenhuma escrita na HML.

## Baixas historicas: previa da PR 626 com manifesto real no clone

- HD Externo: executou o CLI do SHA `2fbc5915` no PostgreSQL isolado sem rede, com papel restrito e pin do clone. Manifesto `e9af1359`: 9.963 e 141 pendentes por empresa, zero existentes. Conferencia apos o comando: tabela historica vazia e 789 fornecedores preservados. ACL de ensaio revogada, papel restaurado e clone desligado. Artefato local apenas dos dois scripts, SHA-256 `26e62f32163d3f76cd6bba25eb3b48ee3bc4cb735c89fcd6fc16cfdce9236659`, distinto do pacote completo da Nuvem.
- Proximo: Nuvem consolida o recibo da previa e o executor de escrita; HD Externo revalida backup antes do gate de carga. Sem escrita, deploy ou mudanca de acesso na HML.

## Prévia das baixas e CI de Expedição

- Nuvem validou a prévia da PR #626 em PostgreSQL 16 isolado com destino real e dados sintéticos. O comando consultou um registro pendente e rejeitou hash e OID divergentes. Pacote do SHA `2fbc59155f2919b762ecd09c0eff816fa3e8418f` com SHA-256 `d4e37a0998de5d7eea95a75aeaf513ee237ba786741baae6d191769751861a00`. Código e instruções no GitHub, tar mantido na Nuvem. HD Externo valida a prévia por Empresa no clone com `e9af1359`. Escrita depende de aprovação própria.
- CI da PR #625 passou no SHA `6ee94802`. HD Externo mantém a validação funcional do pacote de clone em CPA e 3Z. A Nuvem aguarda esse recibo antes de integrar a candidata.

## Baixas históricas — CI com repetição do frontend

- No run `46899611020` de `7d7209ac`, o teste de abertura de Cadastros em Chrome encerrou com `CADASTROS_BROWSER_TIMEOUT`. Nuvem repetiu esse teste e os nove do executor localmente no mesmo SHA, com 10 aprovados. A Nuvem solicitou a repetição dos jobs que falharam, preservando o SHA.
- Expedição `6ee94802`: A1 e composição passaram. Frontend e backend ainda em execução. Nenhum novo recibo de clone na integração na consulta.

## Baixas de Fornecedores: conteudo dos mestres reconferido

- HD Externo: consulta somente leitura pelo papel efetivo e contexto Grupo CPA confirmou 789 Fornecedores. Contagem e checksum de conteudo coincidem com a prova da tabela no backup restaurado `ed4e2875`. A evidencia cobre esta tabela, nao a atualidade do snapshot inteiro. Nenhuma escrita na HML.
- O WIP local continua preservado. Nuvem coordena a candidata `7d7209ac` e o CI; nao publicar uma segunda alteracao de executor sem comparar as versoes.

## Expedição fracionada — candidata com correção de reenvio

- Nuvem conferiu 2.240 arquivos, marcadores de API/web e manifesto no pacote de clone `6ee94802` da PR #625. SHA-256 do tar.gz `3a72d171c2f106fa048b77da5879034317cab9231633f80a175482c0dc1a31dd`. Dois testes passaram, incluindo concorrência no PostgreSQL 16 e conflito para mesma chave com quantidade alterada.
- HD Externo reproduz a candidata pelo procedimento abaixo e usa o SQL candidato do mesmo SHA. Confirmar reenvio idêntico e rejeição de reenvio com quantidade alterada. O tar permanece na Nuvem até transferência privada. CI do novo SHA em curso.

## Expedição — reprodução do pacote no ambiente do HD Externo

- O repositório GitHub é público. O tar de validação permanece na área compartilhada da Nuvem e não foi publicado no GitHub. HD Externo pode reproduzir API e web em ambiente de build local a partir de `43ce66a6dd65502dbc050a8090a48c86cf6d1aac`, em branch local `codex/`, com dependências do lockfile instaladas na raiz e em `server`.
- Executar `node scripts/vps/package-hml-runtime.mjs DIRETORIO_NOVO --validation --expedicao-fracionada` com destino fora do repositório. Conferir marcador `UNPUBLISHED_VALIDATION`, SHA de API e web, flag de fracionamento e manifesto de arquivos. Registrar o hash do tar que saiu do build local. Aplicar o SQL candidato de mesmo SHA só no clone descartável e executar o roteiro já registrado. HD Externo mantém a execução privada.

## Expedição fracionada — pacote de clone verificado

- Nuvem verificou 2.240 arquivos do tar de `43ce66a6` da PR #625, API e web no mesmo SHA e marcação `UNPUBLISHED_VALIDATION`. SHA-256 do tar `e95c4444f28890be10b120c3c3c84db76c41238fbee7a13aab598834269649b5`. SQL candidato em `server/schema-candidates/expedicao_entregas_por_pedido.sql` no mesmo SHA, com hash `9dde962e692c51f93205fa9aae4f8e9678d023e425673444d948b6d890b63f5b`.
- HD Externo executa apenas no clone com dados sintéticos. Validar duas entregas por Pedido em CPA e 3Z, replay, excesso de saldo, atualização da lista e retorno ao menu. O pacote ainda aguarda transferência privada e recibo. A HML segue pronta em `1936c057`.

## Baixas históricas — pacote de ensaio com rejeição de sessão bloqueada

- Nuvem conferiu o pacote de ensaio do SHA `7d7209ac6da5a24a09c93b1e84c15886492af39f`. SHA-256 do tar.gz `5bc29bad7515933c5eac00bffd3673144a74d12ad0d00053603dec7057c8d516`. O executor rejeitou novo lote em sessão já conectada após NOLOGIN no PostgreSQL 16 local. SQLs de janela iguais a `1b3b87ca`.
- HD Externo pode consolidar as duas provas no clone com este SHA: rejeitar o lote na sessão de carga e fechar a janela após bloquear o papel. Registrar o SHA e as permissões efetivas após o fechamento. CI da PR #626 segue pendente e HML continua em `1936c057`.

## Baixas históricas — fechamento após bloqueio do login

- Nuvem verificou em PostgreSQL 16 que `1b3b87ca` recusa abrir com papel de carga sem LOGIN e permite fechar duas vezes após desabilitar o LOGIN, sem deixar policy ou privilégios da janela. O pacote de ensaio desse SHA tem SHA-256 `9fb13f39810b0576efa180845014fa3dbabbc13bb63a90ae3d60e0a172b516d4`. Conteúdo comparado com o Git arquivo a arquivo.
- HD Externo pode concluir o ensaio iniciado em `e9a74fcd`. Para a contraprova do fechamento com papel bloqueado, usar o código de `1b3b87ca` em clone e registrar o SHA no recibo. CI da PR #626 e aprovação específica de escrita na HML seguem pendentes.

## Baixas históricas — pacote de código para clone

- Nuvem conferiu o pacote de ensaio da PR #626 no SHA `e9a74fcde3c9428078fc99033689d9fb9489f5e4`. SHA-256 do tar.gz `d1e48cee267ded2dfa37f665c5d75ea5a3818db7f1171f75b0181f1fd6678a57`. Contém executor, quatro SQLs de esquema, destino e janela, e roteiro. O código está no GitHub pelo SHA fixado.
- HD Externo confere o SHA e ensaia em clone descartável a abertura, a aplicação com auditoria, a reconciliação e o fechamento recuperável. Registrar aplicação e retorno separadamente. A liberação da escrita em HML depende do backup atual e da aprovação específica. Este pacote de ensaio não é o pacote geral de API e web.

## Baixas de Fornecedores: fechamento recuperavel da janela

- HD Externo: no clone sem rede, processo confirmou abertura e saiu com codigo 75. Outra sessao confirmou ACL ainda aberta, fechou e repetiu o fechamento. Prova final: sem SELECT/INSERT/UPDATE da janela, policy ausente e 10.104 baixas arquivadas preservadas. SQL de fechamento tolera policy ja removida.
- Proximo: integrar abertura e recuperacao ao executor HML com pin e recibo; confirmar backup atual e pedir aprovacao especifica. Nenhuma escrita na HML.

## Baixas de Fornecedores: auditoria existente validada no clone

- HD Externo: consulta somente leitura na HML confirmou INSERT efetivo em audit_logs, RLS forcada e policy hml_audit_insert aplicavel ao papel restrito, com ator fixado. No clone isolado, a policy restaurada aceitou create e inactivate nos dois contextos para o ator previsto; ROLLBACK deixou zero eventos da prova. Nao incluir novo grant ou policy de auditoria no delta candidato.
- Proximo: vincular o executor final ao ator autorizado, ao manifesto e ao pin do destino; testar o fechamento recuperavel e confirmar backup atual antes do gate. Sem escrita na HML.

## Baixas de Fornecedores: carga integral com ACL por coluna

- HD Externo: clone sem rede, copia descartavel com tabela historica zerada e auditoria anterior preservada. Com a janela `890db599`, falha simulada apos INSERT na auditoria reverteu o grupo inteiro (preflight permaneceu em zero). Interrupcao apos commit de 1.000, retomada de 9.104, reaplicacao zero, reversao de 10.104 e repeticao da reversao zero. Os 789 fornecedores permaneceram. Auditoria da copia: 22 inclusoes e 22 reversoes contando os 11+11 herdados; o ensaio acrescentou 11+11. Janela revogada, policy de auditoria removida, papel restaurado e clone desligado.
- Proximo: empacotar executor especifico da HML com guarda fisica, politica de auditoria real e fechamento recuperavel; revalidar backup antes da aprovacao de `e9af1359`. Nenhuma escrita na HML.

## Baixas de Fornecedores: executor do clone com a janela candidata

- HD Externo: no clone sem rede, substituiu a policy ampla de ensaio pelos SQLs versionados em `890db599`. Com papel restrito e destino pinado, `apply` foi recusado sobre o lote arquivado e `reverse` processou 9.963/141 com zero alteracoes. Conferencia: 10.104 arquivadas, 11+11 eventos originais, 789 fornecedores. Fechamento fez COMMIT revogando a janela, removendo a policy sintetica de auditoria e restaurando NOLOGIN; clone desligado.
- Prova integrada de retorno, nao de aplicacao inicial com esta ACL nem de executor HML. Proximo: aplicar em base isolada limpa com a ACL por coluna, validar rollback de auditoria e preparar executor HML com pin e backup atual. Sem escrita na HML.

## Baixas de Fornecedores: janela de carga ensaiada

- HD Externo: SQL candidato de abertura e fechamento em `server/schema-candidates/legacy_supplier_settlement_history_window*.sql`. Reusa tabela com RLS forcada e restringe Grupo, Empresas e SHA. SELECT, INSERT por coluna e UPDATE exclusivo de archived; sem DELETE. Em transacao descartavel no clone, a ACL foi conferida, o papel nao viu linhas da outra empresa e o fechamento removeu a policy e todos os privilegios da janela. ROLLBACK preservou a base de ensaio.
- Proximo: ensaiar o executor final com guarda fisica, auditoria e a janela candidata em conjunto; confirmar cobertura do backup e submeter o manifesto `e9af1359` e o delta exato para aprovacao. Nenhuma DDL, carga ou deploy na HML.

## Baixas de Fornecedores: bloqueios de destino e escopo ensaiados

- HD Externo: `e9af1359` no PostgreSQL restaurado e sem rede. O executor rejeitou OID de banco divergente antes de chamar a autorizacao. Com papel restrito, as duas empresas viram apenas suas 9.963 e 141 linhas arquivadas; zero linhas da outra empresa em ambos os sentidos e zero sem contexto. Permanecem 10.104 arquivadas, 11 eventos de inclusao, 11 de reversao e 789 fornecedores.
- A prova vale para o executor restrito ao clone. Proxima acao: preparar e testar o SQL de aplicacao/retorno e o executor exclusivo da HML, com backup atual validado antes do gate. Nenhuma escrita ou publicacao na HML.

## Baixas de Fornecedores: copia externa do backup reconferida

- HD Externo: tar `ed4e2875` (48.138.240 bytes) relido no HD e na VPS, SHA-256 identico `81dc8d82d91c69237afc9aac3cb5a0c607f0e0bcf301959aa3c361dda1aee919`. Continua sendo o tar mais recente no diretorio do agendador e ja foi restaurado no ensaio. Folga medida na VPS: 27.525.402.624 bytes. Agendador carregado; ultimo resultado do servico: sucesso.
- Nao foi gerado novo snapshot. Antes do gate de `e9af1359`, conferir cobertura do estado atual da HML ou gerar/restaurar sucessor com copia externa. Prioridade seguinte: SQL de aplicacao/retorno e executor com destino fixo, testados em clone. Nenhuma escrita ou deploy na HML.

## Baixas de Fornecedores: identidade da HML reconfirmada

- HD Externo: `BEGIN READ ONLY` / `ROLLBACK` pela conexao efetiva da API. Banco, OID do banco, schema, OID do schema, cluster, papel e login coincidem com o recibo `d752d805`. Papel com LOGIN, sem superusuario e sem BYPASSRLS. EXECUTE de `pg_control_system()` ja efetivo; excluir esse grant do delta. A tabela historica ainda nao existe.
- Proximo: preparar e ensaiar o executor e o SQL de aplicacao/retorno de `e9af1359`, revalidar backup fresco com copia externa e submeter a escrita para aprovacao especifica. Nenhuma mudanca na HML.

## Baixas de Fornecedores: escopo do delta para HML

- HD Externo reconferiu na VPS os recibos privados do alvo `d752d805` e do pacote anterior `ba29c9c8`. O primeiro e uma observacao somente leitura, nao um pin atual; o segundo nao autoriza nem substitui o manifesto derivado `e9af1359`. O executor ensaiado exige `erp_history_rehearsal` e segue bloqueado para a HML.
- Escopo candidato: somente `legacy_supplier_settlement_history`, RLS forcada por Grupo/Empresa e lote, SELECT e INSERT das colunas usadas pelo importador, UPDATE exclusivo em `archived`; sem DELETE ou acesso financeiro. Auditoria: usar a rota transacional existente, com politica de INSERT especifica apenas se a ACL efetiva exigir, limitada ao ator, empresas, entidade, acoes e SHA. Sem habilitar a rota HTTP nesta carga. No retorno, arquivar exclusivamente as linhas do lote que coincidirem com o snapshot e fechar a janela de escrita sem retirar privilegios preexistentes.
- Proxima acao: capturar pin atual em leitura, preparar SQL de ida e volta e executor com validacao do alvo antes de cada transacao; testar a rejeicao de outro destino/empresa no clone e fechar a prova de backup fresco antes de submeter o gate. Nenhum SQL aplicado na HML.

## Baixas de Fornecedores: repeticao da reversao confirmada

- HD Externo: nova execucao de reversao de `e9af1359` no clone restaurado de `ed4e2875`, com papel restrito e RLS. Processou 9.963 e 141 por empresa, com zero alteracoes. Permanecem 10.104 arquivadas, 11 eventos de inclusao, 11 de reversao e 789 fornecedores. Nenhuma carga ou alteracao na HML.
- Gate HML: preparar executor separado (o atual exige o banco de ensaio), fixar alvo e papel efetivo, revisar SQL de aplicacao/retorno e escopo de auditoria, e revalidar backup fresco restauravel e copia externa. A aprovacao de escrita deve citar o manifesto derivado e o delta; nao gera saldo nem confirma pagamento.

## Baixas de Fornecedores: retomada e reversao no clone

- HD Externo: manifesto `e9af1359`, backup restaurado `ed4e2875`. Ensaio com papel restrito, RLS e auditoria transacional no clone sem rede. Preflight: 9.963 e 141 por empresa. Interrupcao simulada apos o primeiro commit de 1.000; retomada gravou 9.104; reaplicacao gravou zero. Conferencia posterior: 10.104 arquivadas, 11 eventos de inclusao e 11 de reversao, ambos totalizando 10.104; 789 fornecedores preservados. A sessao SSH caiu no fim; os totais foram confirmados em nova consulta. Clone novamente desligado e politica temporaria de auditoria removida.
- Proximo: comprovar reaplicacao da reversao com recibo e fechar o executor e o delta de acesso para o destino real. O ensaio usou ator sintetico e nao prova RBAC da HML. Nenhuma carga, concessao ou publicacao na HML.

## Baixas de Fornecedores: vinculos conferidos no clone

- HD Externo: manifesto `e9af1359` (10.104 baixas historicas, sem efeito financeiro), SHA-256 verificado. Backup `ed4e2875` restaurado em clone sem rede; 789 Fornecedores, tabela historica vazia com RLS forcada. Consulta de leitura: 128 de 128 vinculos unicos por Grupo, origem, codigo e ID; zero divergencias. Testes focados do adaptador: 7/7.
- Proximo: preflight com papel restrito e ensaio dos 11 grupos com interrupcao apos commit, retomada sem duplicatas, auditoria e reversao. Nenhuma baixa gravada na HML; escrita depende de aprovacao especifica.

## Pacote geral ae6f86d4 verificado

- Nuvem aprovou a conferência do artefato `15607394641` do run `46890141759`, com CI concluído e SHA `ae6f86d4bbf76573adf2f488e00f19223be64228` em API e web. Conferidos manifesto, 2.241 arquivos e marcadores de leitura de Fornecedores. SHA-256 ZIP `8e38c02fb2af64d92e7fa8780a544e8729f81dd892eaa1d2c3e9f4cfacd177ac`, tar `33a4e8f8c238cb9ba8e33f9898a09f0c48a86298ce63a04001255e64246dd746`.
- HD Externo recebe pelo GitHub e valida no clone o cartão de Produtos contra a grade sem busca, zero oficial e acesso restrito em Grupo CPA, CPA e 3Z. Revalidar Fornecedores em leitura e zero consultas antecipadas de Cadastros nos dois percursos. O bloqueio de múltiplas entregas permanece e a instalação depende da contraprova acordada. Antes de instalar, verificar backup e retorno para o SHA efetivamente servido.
- HD Externo comprova procedência EMP03/EXETPS antes de emitir manifesto derivado das baixas. O recibo `1ad07b68` contabiliza 10.353 eventos candidatos por igualdade de código e 2.161 sem correspondência. Os candidatos ainda dependem de comprovação de vínculo.

## Solicitação de pacote geral com Dashboard e Fornecedores

- Nuvem solicita pacote geral da árvore integrada com a PR #624 e a leitura de Fornecedores habilitada. Os 59 testes locais do Dashboard passaram no merge `bb07d11c`; o CI do merge está no run `46889927335`.
- Nuvem verifica CI, manifesto e hashes do novo pacote antes de encaminhá-lo. O HD Externo pode concluir o ensaio de Expedição no clone de `63a8b99f`. A futura candidata depende de sua própria contraprova antes do aceite em HML.

## Dashboard principal integrado e ensaio de Expedição

- Nuvem integrou a PR #624 em `bb07d11c` após CI aprovado no SHA `cbbdecbf`. O cartão consulta o total oficial de Produtos. O CI do merge e a contraprova autenticada contra a grade em Grupo CPA, CPA e 3Z são os próximos marcos.
- Recibo `7e56ea83`: HD Externo passou 44 testes focados de Expedição e ensaiou a migration 036 em banco isolado com rollback. O backup não tinha entregas no esquema de HML. Próximo passo do HD Externo é testar atalho, atualização, troca de Empresa e retorno ao menu com dados sintéticos no clone. A candidata do clone continua `63a8b99f`.

## Ensaio das baixas históricas integrado

- Manifesto derivado EMP03 e9af1359bfb5ce9ecbe67711f67ca86118dc76a2b9dece7d428bd62a2cdde32c, 4.777.033 bytes: 10.104 baixas historicas com supplierLink por codigo literal e UUID, 9.963/141 por Empresa, 128 fornecedores e chaves nativas unicas. Pai 813bb03d, prova NF-e 417013be; 2.410 exclusoes em 3f20f3ec. Somente VPS privada, executable=false, sem saldo ou pagamento. Proximo: validar links no clone, ensaiar 11 grupos por Empresa (1.000 por grupo, caudas de 963 e 141), medir e provar retomada/reversao antes de aprovar qualquer escrita.

- Prova documental EMP03: extrato privado 417013be (16.304 notas, 609.360 bytes) gerado no leitor READ_ONLY e mantido na VPS. Contra manifesto 813bb03d e 789 mestres EXETPS/HML, cruzamento exigiu fornecedor/codigo literal, numero da NF, Empresa legada, nota unica, modelo 55, digito da chave, CNPJ valido e documento mestre unico. 10.104 eventos com evidencia (9.963 na Empresa legada 1 e 141 na 2), 128 codigos. Pendentes: 2.154 sem mestre unico por codigo, 195 documento divergente, 61 chave/emitente nao verificaveis. Proximo: manifesto derivado com supplierLink e evidencia privada, ensaio integral no clone e gates HML separados. Sem carga, pagamento, saldo ou escrita operacional.

- Prova documental EMP03 READ_ONLY: NotasFiscaisEntradas (16.307) tem codigo de fornecedor, numero da nota, Empresa e chave NF-e. Por fornecedor+numero, 5.969/5.971 chaves distintas de FornecDuplicatas encontram nota; 5.875 com nota unica, Empresa e chave numerica de 44 digitos. Ha 65 chaves com mais de uma nota e duas sem nota. Isso e cobertura candidata do universo de titulos, nao dos 12.514 eventos nem prova de identidade. Proximo: validar digito/chave e documento do emitente, Empresa e codigo literal na EXETPS/HML, entao cruzar a chave do manifesto. Leitor isolado parado; zero escritas.

- EMP03: leitor isolado da VPS (sem rede, 3 GiB/0,65 CPU) abriu ObraEvidence READ_ONLY via IPv4 loopback apos readiness do banco e foi desligado. Catalogo: FornecDuplicatas 13.012, ajustes 441; sem tabela mestre dbo.Fornecedores na EMP03. Proximo: provar vinculo por documento/fornecedor de nota de entrada e EXETPS antes de usar os codigos coincidentes. Carteira Clientes: 238.790 duplicatas, 22.237 ajustes, 1.722 formas de recebimento, 78.394 linhas em BorderoBaixaCartaoParcela; este ultimo e um recorte de tabela distinto da contagem anterior de parcelas. Usar chaves e data de corte do relatorio nativo, nao somar essas contagens como pagamentos ou saldo. Sem transferencia, carga ou alteracao HML/operacional.

- Historico de Fornecedores 813bb03d: revalidado SHA; 12.514 eventos, 159 codigos nativos distintos e zero supplierLink no manifesto original. Leitura HML confirmou que os 789 mestres provem da EXETPS. Cruzamento literal EMP03 -> EXETPS no Grupo CPA: 134 codigos unicos (10.353 eventos candidatos), 25 ausentes (2.161 eventos), zero ambiguidades. Igualdade de codigo nao prova procedencia entre bases. Proximo: comprovar mapa EMP03/EXETPS e IDs, emitir manifesto derivado e validar no clone com verifySupplierHistoryLinks. Sem DDL, carga, saldo ou pagamento.

- Expedicao: cardinalidade 1:1 tambem esta no createEntrega de ExpedicaoService e PostgresExpedicaoRepository (reuso por pedido antes de gravar). Remover apenas UNIQUE nao habilita fracionamento. Revisar contrato de identidade da entrega, idempotencia e efeitos no Pedido/estoque antes de propor migration. Nao alterar operacao ou publicar schema sem essa decisao.

- Expedicao 63a8b99f: contraprova de multiplas entregas do mesmo pedido bloqueada pelo contrato SQL. No clone restaurado, 036 instalou a constraint entregas_empresa_id_pedido_id_key UNIQUE (empresa_id,pedido_id), que impede duas entregas do mesmo pedido. Trigger existente ancora a condicao de validacao na presenca de public.pedidos (presente no clone), embora o SELECT use o search_path. Rollback confirmou ausencia de entregas; PostgreSQL parado. Proximo: Nuvem revisar delta canonico de cardinalidade, integridade por tenant e idempotencia, depois ensaiar no clone. Sem afrouxar constraint ad hoc, DDL HML, carga ou deploy.

- Expedicao 63a8b99f: 44 testes focados passaram (atalho, entregas multiplas e escopo). Backup ed4e2875 nao contem entregas no schema HML. Migration canonica 036 ensaiada no banco restaurado da VM, sem public no search_path: seis tabelas com RLS habilitada/forcada; ROLLBACK confirmou ausencia de entregas. PostgreSQL parado. Proximo: clone com schema/ACL de leitura e dados sinteticos, testar atalho, troca de Empresa, atualizacao e retorno ao menu. Nenhuma DDL HML, carga ou deploy.

- Clientes 63a8b99f no clone autenticado: 20 registros em cada uma das duas primeiras paginas, total 15.972. Buscas por codigo e nome retornaram o registro esperado, com total filtrado 1. Retorno ao menu confirmado. Houve um TENANT_CONTEXT_EXPIRED no log apos fechar a grade durante a sequencia de busca; associacao causal ainda nao confirmada, registrar na proxima captura. PostgreSQL isolado parado. Expedicao com dados sinteticos e aceite HML ainda pendentes.

- Cadastros 63a8b99f, HD Externo: Chrome com login sintetico na VM e banco restaurado de ed4e2875. Formas testadas: Comercial em CPA -> troca 3Z -> Cadastros -> expandir Pessoas; e troca CPA -> 3Z iniciada em Cadastros -> expandir Produtos. Ambas com zero GETs de Clientes/Produtos antes do clique e captura sem truncamento. Clique Clientes: GETs limit=1/1/20 HTTP 200, 15.972 no total. Clique Produtos: somente GET limit=20 HTTP 200, 273 no total, pagina 2 e buscas por codigo/descricao confirmadas. Servidor e PostgreSQL do clone parados. Faltam contraprova de Expedicao, busca/pagina 2 de Clientes no pacote e aceite em HML. Sem deploy ou alteracao operacional.

- Fornecedores, HD Externo: pacote 63a8b99f aberto com sessao sintetica na VM e banco novo restaurado de ed4e2875 (789 fornecedores, 17.472 clientes). Grade Grupo CPA/CPA/3Z com 20 na primeira pagina; no Grupo, pagina 2 com 20, busca por codigo/nome e detalhe sem salvar. Grade indica total indisponivel, nao usar a tela como prova dos 789. Servidor e PostgreSQL isolados encerrados. Faltam contraprovas de Cadastros/Expedicao e aceite HML, sem deploy, grants ou recarga.

- Nuvem integrou a PR #622 em `907fbab3` após aprovação dos checks em `b0d2056d`. Sete testes do executor passaram no merge. A mudança inclui somente o executor de ensaio e sua cobertura. O banco de ensaio continua fixado pelo código.
- HD Externo valida o manifesto privado das 12.514 baixas, a identidade do destino e as permissões no clone. Nuvem responde pelo executor de HML. Nenhuma carga foi autorizada por esta integração.
- O pacote `63a8b99f` segue na contraprova autenticada de Cadastros e Fornecedores no clone privado. O último recibo confirma o recebimento em `d98bd46b`.

## CI do empacotamento por SHA fixo aprovado

- Run `46885640654` aprovou o SHA integrado `81ee19c1` e publicou o artefato `15607700788` com o checkout fixado. O log confirmou o SHA do manifesto enquanto STATUS e HANDOFF avançavam. O job executou com `--integration`, sem a opção de leitura de Fornecedores.
- A candidata funcional para a contraprova privada continua sendo `63a8b99f`, artefato `15602717175`, com leitura de Fornecedores ativa e recebido em `d98bd46b`. HD Externo mantém o ensaio em clone e o recibo autenticado.
- O check de pull request da #622 em `b0d2056d` passou no run `46885810252`. A prévia continua em ensaio, com validação privada a cargo do HD Externo.

## Empacotamento por SHA fixo integrado — 02/12/2026

- Nuvem integrou a PR #623 em `81ee19c1` após aprovação do CI em `ec4bb50e`. Os quatro testes de pacote passaram também no merge. O checkout fixa o SHA do evento e o empacotador aceita avanços documentais em STATUS/HANDOFF na mesma linhagem. Alterações de runtime posteriores e SHAs fora da linhagem bloqueiam a geração. CI do merge no run `46885640654`.
- O artefato `15602717175` de `63a8b99f` permanece a candidata para contraprova autenticada de Cadastros, sob responsabilidade do HD Externo. O merge alterou o procedimento de empacotamento e os testes.
- PR #622, `d7e8ed2f`: CI aprovado para a prévia das baixas históricas. HD Externo confere manifesto e permissões em clone. Executor de HML permanece com a Nuvem.

## Pacote geral 63a8b99f verificado — 02/12/2026

- HD Externo recebeu o artefato 15602717175 no D: e conferiu ZIP, tar, igualdade dos manifestos e SHA dos 2.241 arquivos. Tar de 4.151.885 bytes transferido para a VM privada, SHA 06678803 reconferido e API/web extraidas. Proximo: contraprova autenticada no clone, especialmente leitura dos 789 Fornecedores ja conciliados, sem reaplicar carga. HML continua em 1936c057; sem deploy ou escrita.

- Nuvem verificou o [artefato 15602717175](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46880649730/artifacts/15602717175), com CI aprovado no SHA `63a8b99fb6216fa0253ae14cbe2ebfed7f7f4107` para API e web. SHA-256 do ZIP `4860d5e8c7f8b6bfc5012c64a35586fb8f85b08b81a0dd4079eff3783bd0bdd3`. SHA-256 do tar `066788031398badea095cf390089c5e13b45a3bda88abbad94bca6534c94f612`. Manifesto e 2.241 arquivos conferidos; leitura de Fornecedores confirmada no manifesto e nos marcadores de API e web. Inclui Cadastros #621, Expedição #617 e Fornecedores #613.
- HD Externo executa a contraprova em clone autenticado. Primeiro trocar CPA → 3Z a partir de Comercial e entrar em Cadastros. Depois repetir com a troca iniciada dentro de Cadastros. Registrar apenas as consultas de lista por etapa, incluindo abrir Pessoas antes de clicar em Clientes. Esperado zero antes do clique nos dois caminhos. Conferir busca, página 2 e descarte de resposta antiga em Clientes e Produtos. Homologar Fornecedores em leitura com busca por nome e código, paginação, detalhe e troca de contexto. Conferir Expedição com múltiplas entregas sintéticas, atualização da lista e retorno ao menu.
- HML confirmada pronta em `1936c057` para API e web. Após contraprova aprovada, HD Externo instala pelo procedimento vigente com backup verificado e retorno preparado para `1936c057`. O recibo separa pacote verificado, SHA servido e aceite funcional em Grupo CPA, CPA e 3Z. VPS final aguarda aceite do Vinícius.

## Nuvem — solicitação do pacote geral após recibo de IE

- O recibo `dbfff850` avançou a integração durante o CI de `b6b3917a`. Mudaram apenas STATUS e HANDOFF. Este commit solicita o pacote do novo SHA, com Fornecedores em leitura, correção #621 de Cadastros e atalho #617 de Expedição.
- Nuvem confere CI, manifesto, hashes e marcadores de API/web. Primeiro destino é o clone para contraprova dos dois fluxos de troca de Empresa. HD Externo executa e devolve o recibo antes da instalação regular em HML.
- Correção isolada de IE `72ea5311` passou em clone com uma aplicação, replay sem escrita, rejeição de fingerprint antigo e reversão. HD Externo mantém a operação separada da reativação e aguarda o executor de HML com identidade física e autorização específica.

## Legado: acervo presente e dependencias de carga

- IE 72ea5311, 02/12: novo banco client_ie_1936c057_rehearsal restaurado de ed4e2875 no clone sem rede. Serviço canonico sob papel efetivo restrito, sem grants novos. Aplicacao 1, replay 0, fingerprint antigo rejeitado, reversao 1, replay da reversao 0, dois eventos de auditoria e demais campos preservados (exceto timestamp de atualizacao). Clone parado; HML intacta. Proximo: executor HML com pins fisicos, recibo/vinculo ao hash e aprovacao especifica; nao misturar com reativacao.

- IE, 02/12: preflight somente leitura no runtime 1936c057 e papel efetivo confirmou origem/lote/codigo/fingerprint, IE vazia, RBAC editar/importar sem wildcard e zero recibos para a operacao. Candidata privada 72ea5311d26a3dd4346383e17097762eb4e459d3e2bdf86767f1a92b60e15e36 sucede 03994dc8, vinculada a ed4e2875, REVIEW_ONLY_NOT_EXECUTABLE. Falta ensaio do executor no runtime atual e aprovacao especifica de um campo/um cliente. Sem escrita, reativacao ou e-mail.

- Pacote candidato de reativacao HML: decisao 56cc0292e3b5d870ddd131c8087535eaa6b43dc5d39fcdd99fd367791e6d146c, executor 871bd2b8f54b48216ce0771800683e6b15def044f1f5019c24293e9f74c03c8f, coorte 93a8f8dc. Identidade fisica e papel sao checados na pre-validacao e em cada transacao de escrita; snapshot por linha com FOR UPDATE e retorno compare-and-set por pos-imagem. Sintaxe e preflight do candidato passaram em 1936c057, 1.500 fingerprints, zero marcadores e escritas. Ensaio de operacoes: runner proprio do clone 9d336100, nao o binario HML. Backup ed4e2875/ACK e 28.401.840.128 bytes livres reconferidos. Aguardar aprovacao especifica; revalidar cobertura do backup e o destino antes da escrita. Sem DDL, grants, IE, vinculacao, ativacao de locais ou deploy.

- Ensaio 02/12: novo banco client_restore_1936c057_rehearsal no clone Docker sem rede, restaurado de ed4e2875, 17.472 mestres, 1.500 inativos, zero marcadores. Runtime 1936c057 e papel da API efetivo no clone, sem superuser/BYPASSRLS, sem public no search_path ou novos grants. Executor 9d33610051a6d81b3ea90a0a20b16b5810a5ce838b11b5b0b5e069ce96a41a89 encerrou com 75 apos o primeiro commit; retomada: 0/500/500 novas reativacoes, 1.500 revertidas, 3.000 eventos e 6 checkpoints. Clone parado. Proximo: revisar executor final exclusivo da HML, consolidar hashes e solicitar aprovacao de escrita no escopo exato; nao promover o runner de ensaio.

- Executor privado de preflight 9478307ffe69a55156bddc2afc6e0d1a70481f5fa6234c141d032a686980a44e para a decisao 489971b5: verificou SHA da decisao/coorte, runtime 1936c057, cluster, OIDs de banco/schema e login/papel efetivo em REPEATABLE READ READ ONLY. Papel sem superuser/BYPASSRLS, com leitura permitida da identidade do cluster. Confirmou RBAC, 1.500 fingerprints, zero marcadores anteriores e zero escritas. Nao contem modos de aplicacao/reversao. Proximo: portar o executor transacional para o runtime atual e ensaiar interrupcao/replay e retorno em clone, com pins separados.

- Sucessora privada de bfc22dee: decisao 489971b5e370fe7df7eac5814bc7771a96e57b77c80b0f30cdfd8fd5ab0a751b, vinculada ao runtime 1936c057, coorte 93a8f8dc (3x500), backup ed4e2875 restaurado e ACK externo conferidos. Estado REVIEW_ONLY_NOT_EXECUTABLE. Proximo: fixar identidade fisica e papel efetivo, preparar executor exato e provar retomada/reversao no clone; revalidar destino/backup e obter aprovacao dos hashes finais. Nao usar esta decisao para executar na HML.

- Codex HD Externo, 02/12: diff a8de719c -> 1936c057 sem mudanca em ClienteService, repositorio, auditoria e RBAC; cliente de banco ganhou modo opt-in de snapshot sem mudar o BEGIN padrao. Preflight separado, executado no Node da API 1936c057 com apenas o trecho de leitura, REPEATABLE READ READ ONLY, destino HML fixado, hashes 1aca05e8/bfc22dee/93a8f8dc conferidos e ROLLBACK. Resultado: 1.500/1.500 fingerprints, permissoes canonicas restaurar/inativar sem wildcard e zero checkpoints preexistentes; zero escritas. Nao reutilizar bfc22dee para escrita no novo runtime. Proximo: pacote sucessor com prova de destino e backup, ensaio com o mesmo runtime, revisao e aprovacao do hash final.

- Reativacao bfc22dee, 02/12: conferencia independente READ ONLY dos IDs da coorte 93a8f8dc encontrou 3x500 mestres, todos inativos, no Grupo CPA e sem Empresa proprietaria. Nao prova fingerprints nem ACL de escrita. Executor 1aca05e8 passou sintaxe no Node da API, mas exige runtime a8de719c, enquanto API/web servem 1936c057. Nao rodar nem alterar essa trava no pacote existente. Proximo: revisar executor com a identidade atual, emitir novo pacote, ensaiar e revalidar fingerprint, backup e escopo antes de autorizar a escrita.

- Revalidacao 02/12, Codex HD Externo: os 18 arquivos arquivados formam nove pares. EXETPS (1.022.492.672 bytes), EMP01 (3.811.311.616) e EMP02 (119.930.880) podem ser lidos em copia de trabalho no HD; servico SQL local parado, nao iniciar sem confirmar dependencias e impacto. EMP03 e EMP05 ja tem variantes de trabalho ligadas a leitores parados na VPS; nao equiparar aos originais. EMP04, Auditoria, TEMP e TIDDF ficam no HD ate demanda comprovada. Nenhum original bruto precisa ser reenviado agora: Revenda, Obras e Ajustes ja estao na VPS com hashes conferidos. Para carteira, falta extrair relatorio nativo por Empresa e data de corte. Folga observada 28.811.853.824 bytes; sem retirada ou nova transferencia.
- Historico de Fornecedores: pacote ba29c9c8 e recorte 813bb03d conferidos. Origem 12.621, 12.514 historicos com chaves nativas unicas (154 e 12.360 por Empresa), 107 excluidos, 14 lotes ensaiados, zero gravados. Nao gera saldo ou pagamento. Nuvem revisa executor HML, CI e ACL por Empresa; HD Externo revalida backup e aguarda aprovacao especifica de schema/carga. Ativacao HTTP permanece separada.
- Clientes: leitura HML manteve 17.472 mestres, 15.972 ativos, 5.423 registros na fila e 789 fornecedores. SHA de IE 03994dc8 (um campo em um mestre) e bfc22dee (1.500 reativacoes, 3x500, sem novos cadastros) conferidos. A decisao de reativar nao inclui IE, uso comercial ou locais; falta revisar o executor HML 1aca05e8, revalidar fingerprints e confirmar escopo explicito. Os 117 locais seguem fora.

- Codex HD Externo, 02/12/2026, base 32a72b38. Manifestos origem/copia: 1.857 caminhos, 21.102.245.906 bytes, zero divergencias de caminho/tamanho/SHA. Seis pares EXETPS/EMP01-05 e tres pares auxiliares (Auditoria, TEMP e TIDDF). Recibo VPS: 46 objetos verificados anteriormente. Inventario fisico atual da copia extraida: 1.839 arquivos/2.438.903.826 bytes. A diferenca de 18 arquivos/18.663.342.080 bytes consta nos recibos de arquivamento no HD. Ausencia na pasta extraida nao significa perda do original nem exige reenvio integral.
- Staging extraido na VPS: 913 arquivos/287.977.635 bytes. O export Revenda de 543.996 bytes (SHA 44412eb3) foi relido nos dois lados. Variantes preservadas: 02_SQL_WORK com 21 arquivos/26.964.656.868 bytes no HD; arquivo ERPZLEGACY_DATA com 14/18.895.077.376, nao equiparado ao original. Folga VPS observada 28.811.882.496 bytes. Zero transferencias, exclusoes, ensaios de dados ou cargas nesta retomada.
- Clientes: fonte com 22.895 codigos e 48.568 linhas de telefone; 17.472 mestres = 15.972 ativos exibidos + 1.500 inativos, e 5.423 em fila/historico separado. Contatos conciliados: 15.870 clientes/41.737 canais. HD Externo valida lacunas por chave e mapeia para campos oficiais; IE 03994dc8 (1) e reativacao bfc22dee (1.500, tres lotes de 500 ja ensaiados) aguardam aprovacao especifica e revalidacao. Os 117 locais continuam inativos; falta complemento nativo.
- Fornecedores: 1.061 na fonte, 789 conciliados, 271 historicos e uma exclusao registrada. Sem saldo neste manifesto. Nuvem coordena a candidata de leitura, sem repetir a carga.
- Produtos/Revenda: 273 Produtos conciliados; 1.208 candidatos de Revenda, 270 codigos coincidentes, 52 com unidade e descricao iguais. Zero novos aptos; HD Externo procura mapa oficial de classe/Grupo/Setor, Empresa e ID de destino.
- Obras e Precos: 35.309 Obras e 3.096 ajustes extraidos; 1.536 cruzamentos candidatos de ajuste, nenhum pela chave completa. Seis tabelas/5.162 itens de preco no inventario do legado e recorte separado de 500 itens Base44, zero aptos nesse recorte. HD Externo comprova empresa, chave/ordem de Obra e Produto/unidade/vigencia de Preco antes de ensaiar.
- Compras/Pedidos: fontes EMP registram 28 pedidos na EMP01, zero na EMP02 e 250 na EMP03 nas tabelas amostradas; nao equivalem a historico conciliado. HD Externo cruza periodo, Cliente, Empresa, pedido, documento e itens. Contas a Receber: 141.963/7.901/238.790 duplicatas nas EMP01/02/03 e 78.634 parcelas de cartao na EMP03. Relatorio nativo por empresa e data de corte ainda falta; nao apurar saldo pelo recorte de baixas de Fornecedores (12.514 historicas, 107 excluidas).
- Cadastros para Nuvem: na primeira captura, fechamento de Produtos precedeu a troca CPA para 3Z, entrada em Cadastros, expansao de Pessoas e clique em Clientes. Eventos com limit=100 foram emitidos em /comercial: Comercial.jsx / filterInContext, primeiro por invalidateQueries no sucesso da troca, segundo pela ativacao da consulta no novo contexto. Nao atribuir estes eventos ao clique de Pessoas. No clone 1936c057, login sintetico, entrada em /cadastros antes da troca, CPA para 3Z, expansao de Pessoas: zero Clientes/Produtos ate abrir a grade; depois Clientes HTTP 200. Em abertura limpa, Produtos primeiro: apenas Produtos HTTP 200. API/web 1936c057 republicadas apenas na HML, health ok; login real ainda pendente de devolucao da sessao. Sem alteracao operacional.

## Nuvem — nova geração do pacote de Fornecedores

- Run `46870410424`: os quatro checks de `eda2504a` passaram. A etapa de pacote parou em `PACKAGE_SHA_MISMATCH` após o recibo de retorno `fe2129f8` avançar a integração. O recibo altera apenas STATUS e HANDOFF. Esta geração preserva a leitura de Fornecedores em modo somente leitura.
- Nuvem verifica o novo artefato, incluindo presença das correções já integradas de Cadastros e Expedição. A instalação depende da correção da consulta antecipada restante de Cadastros. HD Externo mantém `92a107d0` como referência de retorno.

## HML: rollback de Cadastros para 92a107d0 confirmado

- Codex HD Externo, 02/12/2026: CI 46867571859 e artefato 15595529951 do SHA 1936c057 conferidos. Backup restaurado ed4e2875 e copia externa verificados; 38 tabelas sem divergencia. O retorno foi ensaiado com containers sem rede, e API/web 1936c057 foram publicadas somente na HML.
- Aceite autenticado CPA para 3Z: troca concluida, mas dois GETs /api/v1/clientes com limit=100 ocorreram antes de abrir Clientes ou Produtos. Retorno executado; API/web publicas em 92a107d0, health ok. Sem migracao, carga, grants ou alteracao operacional.
- Proximo: identificar o consumidor restante de listEntity/functions.invoke no bundle e reproduzir em clone com marcadores por etapa. Nao reaplicar 1936c057 isoladamente.

## HML — pacote de Expedição verificado

- Nuvem verificou o [artefato 15598257128](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46868982184/artifacts/15598257128) do SHA `7ac2dd2ca444d12eddfac1ff033c47bab23554d0`: CI aprovado, 2.240 arquivos conferidos, API e web no mesmo SHA. Cópia em `/workspace/shared/downloads/hml-runtime-7ac2dd2c`.
- SHA-256 ZIP `cdc7d53194091ac4951651122513ef0917c9b5418b16eb62b158282f0af0501a`. SHA-256 tar `f527630e3e9679ce5639a39d5e07c0022b36b5561b794d08548b3c3853a96f90`.
- A instalação de Cadastros `1936c057` permanece primeira na fila do HD Externo. Expedição segue após o recibo e a contraprova de Cadastros. Confirmar backup e retorno da versão efetivamente em serviço antes da troca. No aceite de Expedição, usar pedido sintético com múltiplas entregas em CPA e 3Z, validar escopo, troca de Empresa, atualização da lista e retorno ao menu.

## HML — pacote da correção de Cadastros verificado

- Nuvem verificou o [artefato 15595529951](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46867571859/artifacts/15595529951), SHA `1936c0573e39b53cc758c2dc44d3f67fe29df9f7`, CI aprovado. Manifestos conferidos, 2.240 arquivos relidos, API e web no mesmo SHA. Cópia em `/workspace/shared/downloads/hml-runtime-1936c057`.
- SHA-256 ZIP `9b2bf747e1014d9b952a0a4129c722158fa7836c889d08261a5bec0924177b14`. SHA-256 tar `8a0555edece252ee5cad71a0ec090783ca65de96bbaf9cfc8a6ad8e16a0f2c44`.
- HD Externo executa a instalação em HML após confirmar backup e retorno para `92a107d0`. Devolver recibo de API/web e prontidão. No aceite, capturar zero consultas de listas antes da seleção em Grupo CPA, CPA e 3Z, incluindo troca CPA → 3Z. Registrar busca, página 2 e tempos a frio/quente.

## HML: versao geral 92a107d0 em servico

- Codex HD Externo, 02/12/2026: aceite de consulta sob demanda segue aberto. Apos fechar Produtos na CPA, trocar para 3Z, navegar a Cadastros e expandir Pessoas, a captura incluiu um GET /api/v1/clientes (limit=20, ordenacao, HTTP 200) antes do clique na grade. Depois do clique, Clientes abriu com 20 de 15.972. A pilha aponta queryFn via functions.invoke e listEntity; ainda nao identifica o componente. Sem escrita na HML.
- Proxima acao: separar os marcos de troca, navegacao e expansao na captura, identificar o consumidor da chamada antecipada e reproduzir no teste montado antes de corrigir. Nao generalizar o zero observado na CPA para a 3Z; faltam Grupo CPA, buscas positivas de Clientes e medicoes de latencia.

- Codex HD Externo, 02/12/2026: na CPA, captura autenticada apos recarregar Cadastros e expandir Produtos e Servicos mostrou zero chamadas de Clientes/Produtos antes de abrir uma entidade. Depois do clique, a API oficial de Produtos respondeu HTTP 200 e a grade mostrou 20 registros em cada uma das duas primeiras paginas, 273 no total. Buscas separadas por codigo e descricao retornaram um registro cada, com HTTP 200. Sem escrita na HML.
- Proxima verificacao: repetir a captura antes/depois do clique em Grupo CPA e 3Z, fechar buscas positivas de Clientes e medir cache frio/quente. A captura atual cobre apenas a CPA e nao altera o estado da consulta de Fornecedores.

- Codex HD Externo, 02/12/2026, sessao autenticada: em CPA, Clientes mostrou 20 na primeira pagina (15.972 no total) e busca sem correspondencia retornou zero. A troca CPA para 3Z concluiu sem negativa persistente; a interface exibiu espera de contexto antes de liberar a consulta. Na 3Z, Clientes exibiu 20 em cada uma das duas paginas (15.972 no total), e Produtos exibiu 20 em cada uma das duas paginas (273 no total). Nenhuma alteracao na HML.
- Proxima acao: completar Produtos em CPA, buscas positivas por codigo e descricao e captura de rede antes do clique. A prova visual de paginacao nao substitui essas verificacoes.

- Codex HD Externo, 02/12/2026: autorizacao de API/web somente HML registrada. Roteiro privado SHA `75b74044`, CI 46859992972 e backup restaurado `ed4e2875` com ACK conferidos. Versao publica e meta da API confirmam `92a107d065cda55a0e3b568375a5c57401e67e27`; /ready 200 e consulta sem login 401 no roteiro. Retorno API/web `73a38f00` preservado em containers parados. Sem migracao, carga, mudanca de acesso ou operacional.
- Aceite inicial com sessao real: Dashboard Executivo, Agenda de dezembro e Cadastros abriram no Grupo CPA. Clientes abriu apos clique e exibiu 20 por pagina nas paginas 1 e 2, total 15.972. Nao houve captura de rede nesta verificacao. Falta validar busca e paginacao de Clientes/Produtos em CPA e 3Z, e os demais filtros. Consulta de Fornecedores nao habilitada; os 789 conciliados nao foram recarregados.

## Versao geral: recebimento e preflight verificados

- Codex HD Externo, 02/12/2026: artefato `15592373631` do SHA `92a107d0` recebido no HD. ZIP, tar e 2.240 arquivos conferidos; tar de 4.150.876 bytes relido na VPS privada, SHA `7cd7f463fe57dc421668c5eb5bcf31b9d45f9d72fbcf1a186ee2fddfe4210795`.
- Snapshot HML READ ONLY: 38 tabelas identicas ao backup restaurado `ed4e2875`, 789 Fornecedores e copia externa conferida. API/web em `73a38f00`, ambos saudaveis; imagens em servico, tar `8aaf8a90` e roteiro `382548d8` identificados para retorno. 28,87 GB livres. Sem troca de servico; pacote geral nao liga consulta de Fornecedores.

## Fornecedores: sucessora de validacao empacotada

- Codex HD Externo, base `8cb841df`: sucessora `8a4997c2` (inclui paginacao) passou CI 46858863934. Pacote local no D: conferido, API/web no mesmo SHA, 2.240 arquivos, opt-in da grade ativo, manifesto `f2a6c58c`, marcado UNPUBLISHED_VALIDATION. Sem dados, segredos ou migracoes no pacote.
- Nao publicar: o bootstrap desta revisao nao habilita a rota HTTP de Fornecedores e o empacotador restringe o opt-in a validacao. Proxima entrega da Nuvem: pacote publicavel com grade e API alinhadas, escrita negada, CI exata, retorno e aceite autenticado. Preservar `ed4e2875`, sem repetir os 789, deploy ou mudanca operacional.

## Versão geral — pacote verificado e entregue para instalação em HML

- Nuvem concluiu o CI e verificou o pacote único de API e web do SHA `92a107d065cda55a0e3b568375a5c57401e67e27`. [Run 46859992972](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46859992972) e [artefato 15592373631](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46859992972/artifacts/15592373631).
- SHA-256 ZIP `6f824bd64380053165d797cf5c63bf70a9cda13cfe3902216724ae23f0e25816`. SHA-256 tar `7cd7f463fe57dc421668c5eb5bcf31b9d45f9d72fbcf1a186ee2fddfe4210795`. Manifestos interno e externo idênticos, 2.240 arquivos relidos, marcadores API/web no mesmo SHA, Node 22.23.5. Cópia em `/workspace/shared/downloads/hml-runtime-92a107d0`.
- HD Externo executa uma instalação na HML pelo procedimento vigente. Conferir backup e retorno antes da troca e preservar os 789 Fornecedores já conciliados. O marcador público e a saúde da API ainda mostravam `73a38f00` antes desta entrega. Devolver recibo com SHA de API e web, prontidão e referência de retorno.
- Aceite funcional após o recibo. Validar Dashboard e Agenda por contexto e, em Cadastros, abertura sem consulta de lista, busca e paginação ao alternar Grupo CPA, CPA e 3Z. A PR #617 de Expedição segue em CI separado. A VPS final depende do aceite na HML.

## Versão geral — pacote solicitado no HEAD da integração

- Nuvem solicita o pacote de API e web deste commit com CI do SHA exato, em sequência ao recibo do HD Externo em `8cb841df`. Conteúdo funcional inclui Dashboard, Agenda e paginação de Cadastros.
- O único artefato listado no run anterior `46859488623` na consulta era A1. O HD Externo opera a instalação após conferência do tar, backup e retorno, e registra a versão efetivamente servida.

## Integracao local: tres pares arquivados e sucessora localizada

- Codex HD Externo, 02/12/2026, base `de21f4b8`: removidas somente seis copias de staging (pares MDF/LDF EMP01, EMP02 e EMP04), identicas por tamanho e SHA-256 a `01_ORIGINAL_COPY/TIDSCI/MDFSQL` no HD. Sem montagens, handles ou referencias nas rotinas consultadas. Mantidos pares do HD, variantes, recibos, backups e volumes. Folga de 24.738.893.824 para 28.874.358.784 bytes (+4.135.464.960).
- Fornecedores: sucessora Nuvem `8a4997c2` descende da paginacao `e051e82b`. CI 46858863934 e 46858854262 ainda em andamento, sem pacote no momento da consulta. Proximo: receber e validar artefato exato; preservar `ed4e2875` e os 789 ja conciliados. Sem deploy, escrita ou alteracao operacional.

## Integracao local: folga recuperada e recibos de retomada

- Codex HD Externo, 02/12/2026, base `68ff023e`: retirados apenas tres arquivos de transporte do legado (EMP03, EMP01 e Auditoria de Obras), com tamanho e SHA-256 iguais no HD e sem montagens, handles ou referencias nas rotinas consultadas. Folga de 22.763.655.168 para 24.738.967.552 bytes (+1.975.312.384). Preservados recibos, variantes, volumes e backups; `ed4e2875` e ACK mantidos, API/web HML em execucao.
- Fornecedores: branch da Nuvem `a5d56771` tem CI verde, mas descende de `702932e3` e nao inclui a paginacao integrada em `e051e82b`. Pacote local `424bb1ae` tambem anterior. Nenhuma sucessora atualizada localizada no canal consultado. Aguardar pacote, manifesto, SHA/CI e hashes incluindo paginacao. Sem deploy, flag ou nova carga dos 789.
- Patches `integracao-produtos.patch` e `pr601-correcoes.patch`: hashes da VPS conferem com `76abb0e6`; `git apply --check --cached` passou em indices Git separados nas bases `a10733ac` e `11c22887`. Sem ACK de leitura da Nuvem localizado; nao retransmitir nem incorporar WIP automaticamente.
- Legado independente: manifesto IE `03994dc8` reconferido por SHA na VPS; um cliente com origem/destino comprovados e ensaio anterior. Escrita depende de autorizacao especifica e revalidacao do fingerprint. Os 52 candidatos de Revenda seguem sem prova de equivalencia de classe e Empresa; nao liberar lote por aproximacao. Nenhuma transferencia, carga ou alteracao operacional.

## HML: backup pos-Fornecedores restaurado e arquivado

- Codex HD Externo, 02/12/2026, base `e051e82b`: removido apenas bundle reproduzivel da rodada de CI, sem uso, com copia de 32.919.998 bytes conferida no D: por tamanho e SHA-256. VPS liberou 32.923.648 bytes. Sem alterar politica de reserva, volumes de servico ou operacional.
- Rotina oficial gerou e restaurou `hml-20261202T095947Z-ed4e2875`: 38 tabelas, incluindo 789 Fornecedores. Tar de 48.138.240 bytes, SHA-256 `81dc8d82d91c69237afc9aac3cb5a0c607f0e0bcf301959aa3c361dda1aee919`; copia relida no HD e ACK externo confirmado. Nenhuma carga ou deploy.
- HML segue API/web `73a38f00`. Pacote privado `424bb1ae` e CI 46851239848 validam a candidata anterior de consulta; a integracao avancou com paginacao de Fornecedores. Preparar sucessora sobre `e051e82b` ou posterior comprovado antes de propor publicacao. Preservar os 789, nao repetir a carga.

## Fornecedores: contrato HTTP validado em ambiente sintetico

- Codex HD Externo, base `67286753`: teste canonico do servidor no SHA `73a38f00` rodou em Linux privado com Auth/PGlite sinteticos, 9 aprovados. Leitura nas Empresas, busca por codigo/nome, paginacao, detalhe e negacao entre escopos. Quatro testes de contrato de cliente/preservacao passaram, incluindo descarte apos troca de contexto.
- Nenhuma candidata foi publicada. Encaixar os opt-ins somente leitura no pacote geral, confirmar backup/retorno e provar em navegador com login. Nao repetir os 789, habilitar escrita ou tocar no operacional.

## Fornecedores: leitura direta validada nos tres contextos

- Codex HD Externo, base `969b70df`: FornecedorService do runtime `73a38f00`, papel real restrito, socket privado e transacoes somente leitura. Grupo CPA e as duas Empresas autorizadas retornaram os mesmos 789 IDs, sem duplicatas entre paginas; busca por codigo e detalhe passaram em cada contexto. Nenhum dado pessoal emitido.
- Prova de servico/RBAC/RLS, nao de login ou da rota HTTP servida. Opt-ins seguem inalterados. Proximo: preparar candidata de consulta para o aceite HTTP/browser, sem repetir a carga ou habilitar escrita. Sem deploy ou alteracao operacional.

## Fornecedores: aceite de consulta depende de ativacao

- Codex HD Externo, base `0f7008ff`: API em servico sem `ENABLE_FORNECEDOR_HTTP`; o runtime usa false por padrao e a rota retorna `FORNECEDOR_HTTP_DISABLED` quando autenticada sem o servico. O frontend exige, separadamente, o opt-in de build `VITE_ERP_HTTP_FORNECEDOR_READ`. Nenhuma flag, acesso ou deploy alterado.
- 789 ja conciliados; nao repetir a carga. Proxima entrega: candidata somente leitura com os opt-ins verificados e escrita negada pelo banco/perfil, seguida do aceite de busca, paginacao e detalhe em Grupo CPA, CPA e 3Z. Nenhum teste autenticado nova grade nesta rodada.

## Fornecedores: 789 conciliados na HML, janela encerrada

- Codex HD Externo, base `ea821a97`, 01/12/2026: carga autorizada `4905483e` e delta `d92c451c` aplicados exclusivamente na HML. Preflight sob trava conferiu 37 tabelas identicas ao backup restaurado `32139f89` e ACK externo. Folga passou na reserva de 20 GiB mais margem calculada pelo tamanho do banco. Sem deploy ou mudanca operacional.
- Servico canonico com papel restrito criou 789, conciliados por ID, fonte, chave e codigo de origem; zero duplicatas. Grupo CPA, todos ativos, sem Empresa de origem ou proprietaria. Os 271 historicos e a exclusao por e-mail ficaram fora. 17.472 clientes preservados. Checkpoint privado por commit, SHA-256 `b717f34f55a146ac1df33aa9aa8e5dfdca942fe9026651f664b5f696b28ce0ec`; 789 auditorias de criacao.
- Fechamento conferido em nova leitura: dois eventos de abertura/fechamento, perfil restaurado ao estado de leitura, SELECT mantido, zero privilegios ou policies temporarios de escrita em Fornecedores. Recibo de recuperacao em area privada. Nao reaplicar o lote. Proximo: aceite da consulta autenticada se a funcionalidade estiver habilitada; nao alterar flag nesta rodada.

## Fornecedores: margem recuperada com limpeza autorizada

- Codex HD Externo, base `2691830e`: proprietario autorizou remover apenas clone parado `cpa-fornecedor-32139f89` e volume `cpa-fornecedor-32139f89-pg`. Identidade, rede none, montagem exclusiva e recibo externo ao volume confirmados antes da remocao. Livre de 19.949.395.968 para 22.908.317.696 bytes (+2.958.921.728). Backups e recibos preservados.
- Guarda HML e READ ONLY confirmaram 37 tabelas iguais ao backup `32139f89` restaurado e com ACK externo; tabela fornecedores ausente; ACL existente de sequencia/auditoria preservada. Nenhuma escrita, deploy ou mudanca operacional.
- Sem carga nesta rodada: falta ligar o modo de escrita ao destino HML pinado e ao fechamento recuperavel; o executor de escrita testado permanece preso ao clone. Autorizacao `d92c451c`/`4905483e` mantida. Revalidar margem tecnica no ato.

## Fornecedores: reserva de disco bloqueia a gravacao

- Codex HD Externo, base `0d3d2ef1`: VPS com 19.949.662.208 bytes livres; guarda exige mais de 21.743.271.936 bytes antes da margem adicional por tamanho. Deficit inicial de 1.793.609.728 bytes. Backup `32139f89` relido no HD, 47.902.720 bytes e SHA confirmados.
- Candidato de liberacao: somente container parado `cpa-fornecedor-32139f89` e seu volume descartavel `cpa-fornecedor-32139f89-pg`, 2.958.761.984 bytes medidos, sem outro container associado. Roteiros e recibos privados ficam fora do volume. Aguardar autorizacao especifica de limpeza ou localizar alternativa autorizada, depois medir de novo. Nao apagar backups, volumes de servico ou retornos, nem reduzir reserva.
- Autorizacao de carga `d92c451c`/`4905483e` permanece. Nenhuma remocao, DDL, carga, deploy ou alteracao operacional.

## Fornecedores: recuperacao independente validada

- Codex HD Externo, base `8c291771`: processo abriu e commitou a janela em copia descartavel do clone `32139f89`, depois saiu. Dois processos novos recuperaram o fechamento pelo recibo privado com hash e pela auditoria original. Confirmaram leitura, preimagem de permissoes restaurada e zero grants/policies temporarios de escrita. Container parado. A carga nao foi repetida.
- Proximo: conectar a abertura/carga/recuperacao ao destino HML pinado e revalidar backup, folga e reversao no ato. Autorizacao `d92c451c`/`4905483e` mantida. Nenhuma escrita, deploy ou mudanca operacional.

## Fornecedores: recibo persistente de recuperacao ensaiado

- Codex HD Externo, base `5c60c620`: roteiro integrado gravou recibo privado com alvo, preimagem do perfil e referencia da abertura antes do grant; releu e validou hash e alvo para fechar. Clone isolado conciliou 1 + 788, replay conferiu 789 checkpoints e criou zero; fechou com dois eventos de auditoria, leitura preservada e zero policies de escrita. Container parado.
- Proximo: conectar esse roteiro as duas conexoes ja conferidas da HML, checar a recuperacao com processo independente e revalidar backup/folga antes de abrir janela. Autorizacao `d92c451c`/`4905483e` mantida. Nenhuma carga, DDL, deploy ou alteracao operacional.

## Fornecedores: executor confirmou conexao HML em leitura

- Codex HD Externo, base `7e2297ed`: o executor privado `836ba5ed` rodou em modo hml-preflight com transacao somente leitura forcada, conferindo socket, banco, schema, papel restrito e hash do manifesto dos 789. Sem checkpoint ou mutacao na HML.
- Falta vincular o modo de escrita ao orquestrador de abertura/fechamento auditado e a recuperacao persistente antes de executar `d92c451c` / `4905483e`. Autorizacao vigente; sem carga, deploy ou mudanca operacional.

## Fornecedores: carga e fechamento integrados no clone

- Codex HD Externo, base `3f19dcdf`: copia isolada do clone `32139f89` executou no mesmo roteiro abertura auditada, carga pelo servico canonico, retomada e fechamento. Processos criaram 1 e 788; terceira execucao validou 789 checkpoints sem novas insercoes. Conciliados 789 ativos. Fechamento recuperado apos falha simulada, leitura preservada, zero policies de escrita e dois eventos de auditoria. Container parado.
- Esta prova usa banco, role e socket de clone. Proximo: adaptar o orquestrador para os alvos e credenciais ja conferidos na HML, registrar recuperacao privada antes de abrir a janela e revalidar backup/folga no ato. Autorizacao `d92c451c`/`4905483e` mantida. Sem escrita, deploy ou alteracao operacional.

## Fornecedores: fechamento auditado inclui as policies

- Codex HD Externo, base `c83e5464`: em copia descartavel do clone `32139f89`, abertura auditada instalou as duas policies de escrita. Processo filho saiu 42; falha antes do commit de fechamento deixou perfil, grants e policies integralmente recuperaveis. Retomada fechou tudo em uma transacao, preservou leitura, deixou zero policies de escrita e repeticao manteve dois eventos de auditoria. Container parado.
- Prova ainda usa processo filho de falha simulada. Proximo: ligar esse fechamento ao processo real de carga e ao alvo HML pinado, com recibo persistente e revalidacao final. Autorizacao `d92c451c`/`4905483e` mantida. Nenhuma escrita na HML, deploy ou alteracao operacional.

## Fornecedores: perfil nominativo da HML conferido

- Codex HD Externo, base `851ffc35`: sob guarda fisica e READ ONLY, o ator pinado pela policy de INSERT de auditoria do papel real da API corresponde a exatamente um perfil ativo de Grupo, sem Empresa, com vinculo Auth, duas Empresas ativas no Grupo e nenhuma acao Fornecedor. Tabela ainda ausente. IDs privados nao publicados.
- Usar somente esse perfil no plano de permissao e preservar sua preimagem. Ainda falta integrar o executor de aplicacao, ACL, perfil auditado e fechamento das policies no destino pinado. Autorizacao `d92c451c`/`4905483e` mantida. Sem escrita, deploy ou alteracao operacional.

## Fornecedores: janela auditada com retomada no clone

- Codex HD Externo, base `c965f3a4`: copia descartavel do clone `32139f89`, sem rede. Preparador canonico abriu o perfil por CAS e gravou recibo na mesma transacao do grant. Falha antes do commit de fechamento restaurou perfil e ACL integralmente ao estado aberto. Retomada usou recibo original, fechou perfil e escrita SQL, preservou leitura e replay nao duplicou auditoria (dois eventos: abertura e fechamento). Container parado.
- Prova cobre perfil e grants no clone; falta acoplar ao executor HML pinado com fechamento das policies, preflight fresco e conciliacao final. A autorizacao `d92c451c` / `4905483e` permanece. Sem escrita, deploy ou mudanca operacional.

## Fornecedores: fechamento apos falha confirmado no clone

- Codex HD Externo, base `11361308`: processo simulado saiu 42; fechamento confirmou commit no clone `32139f89`. Conexao nova verificou SELECT preservado, INSERT e UPDATE revogados, acoes temporarias removidas do perfil, e 789 fornecedores ainda ativos. Container parado com janela fechada.
- Prova usa perfil/SQL de fixture, nao o recibo auditado do preparador canonico na HML. Proximo: ligar abertura e fechamento nominativos auditados ao executor pinado, com recuperacao se o processo de fechamento nao concluir; nao repetir o ensaio de carga ja validado. Nenhuma mudanca na HML ou no operacional.

## Fornecedores: fechamento conjunto ensaiado em SQL

- Codex HD Externo, base `ee202b6a`: no clone `32139f89`, revogacao SQL e reducao do perfil por CAS ocorreram na mesma transacao; leitura preservada, INSERT e UPDATE removidos. Rollback ate savepoint apos revogacao parcial restaurou a janela inteira, sem perda parcial. A transacao de ensaio foi revertida e o container parado. Seis testes do preparador canonico de permissoes passaram.
- Falta integrar no executor real a reversao auditada com recibo original, fechamento automatico apos falha da carga e revalidacao do destino no ato. A prova SQL no clone nao certifica essa orquestracao. Autorizacao `d92c451c`/`4905483e` permanece. Sem escrita, deploy ou mudanca operacional.

## Fornecedores: conexao HML e fechamento SQL conferidos

- Codex HD Externo, base `9bd9cbc0`: login do papel efetivo pelo socket privado da API conectou em somente leitura ao banco/schema HML pinados, sem super/BYPASSRLS. Nenhuma credencial exposta.
- Clone `32139f89`: remover as duas policies de escrita e revogar INSERT/UPDATE deixou SELECT e negou INSERT/UPDATE/DELETE ao papel restrito. Ensaio SQL revertido e container parado. Nao comprova fechamento atomico do perfil nominativo nem recuperacao apos falha do executor na HML.
- Antes da carga autorizada `d92c451c` / `4905483e`, validar a orquestracao integrada de abertura, carga/retomada e fechamento de ACL mais perfil com CAS e auditoria, e revalidar backup e folga no ato. Nenhum delta, carga, deploy ou alteracao operacional.

## Integracao local: primeiro inventario V22 e HML

- Codex HD Externo, base `73af9604`, 01/12/2026: no checkout em D:, `src/components/sistema/PROVA_FINAL_CONTAGEM_V22.md` tem ultimo commit `53f68341` de 20/04/2026; SHA-256 `8d5a6b1155143b2526df42b638fcf7d7d76105e6b4bff3a293e377980713bf44`. Relata teste Base44 com 893 produtos, sem prova do mesmo escopo/data da HML. Cinco imagens versionadas de Comercial continuam referencias, nao capturas autenticadas da V22 azul-claro. Falta captura/export com URL, revisao, perfil e filtro; proxima fonte: Casa ou acervo privado do Cursor. Nao inferir diferenca de carga a partir do relato.
- Login HML rotulado Proprietario; API/web `73a38f00` no endpoint de versao. Seletor confirmou Grupo CPA, CPA e 3Z. No Grupo, Dashboard/Este Ano (01/01 a 01/12/2026) exibiu 15.972 Clientes, Produtos 0 e Pedidos 0 oficial; sao valores exibidos, nao conciliacao da fonte. Troca de contexto levou a Cadastros. Menu mostrou Dashboard e Dashboard Corporativo, Hub e Chatbot em rotas distintas; nao prova duplicacao funcional. Falta abrir e comparar acoes/fontes e repetir contagens equivalentes nas Empresas, alem da contraprova de Casa para a 001.
- Fornecedores: prova de carga/retomada no clone permanece valida; falta testar ligacao pinada a HML e fechamento da janela temporaria antes da carga ja autorizada. Patches continuam no canal privado (recibo `76abb0e6`), sem ACK confirmado da Nuvem. Nada retransmitido, gravado ou publicado na HML nesta rodada.

## Fornecedores: executor de carga e retomada passou no clone

- Codex HD Externo, base `21a2a320`: executor privado separado, sem edicao sintetica ou reversao. No clone `32139f89`, tres processos: primeiro criou 1; retomada conferiu o checkpoint e criou 788, conciliando 789; repeticao conferiu 789 fingerprints e criou zero. Checkpoint por registro apos commit e fsync. Container parado.
- O executor testado aceita apenas banco, papel e socket do clone. Antes de aplicar na HML, validar a ligacao pinada ao alvo real e o procedimento de abertura/fechamento do perfil e ACL temporarios, incluindo retomada sem reabrir acessos fora do escopo. O clone nao certifica essa orquestracao na HML. Autorizacao `d92c451c` / `4905483e` mantida. Zero carga, DDL, acesso novo ou deploy na HML; operacional intocado.

## Fornecedores: escrita autorizada, executor de aplicacao pendente

- Codex HD Externo, base `7109738c`: proprietario autorizou `d92c451c` e os 789 do manifesto `4905483e` somente na HML, Grupo CPA sem Empresa de origem. Usar checkpoints, sem deploy ou mudanca operacional.
- Guarda fisica e READ ONLY confirmaram 37 tabelas iguais ao backup restaurado `32139f89`, SHA e ACK externo conferidos, 22.064.369.664 bytes livres na leitura, ACL existente de sequencia e auditoria preservada, tabela fornecedores ausente. Hash integral do manifesto e checksums do delta conferidos.
- Nenhuma escrita: executor privado do clone inclui edicao sintetica e reversao intencional e nao deve rodar na HML. Proximo: separar e ensaiar o modo apply/resume sem comandos de teste, com alvo e papel pinados, checkpoints e fechamento da janela temporaria. Revalidar destino no ato. Nao pedir novamente a mesma autorizacao.

## Fornecedores: preflight HML conferido, aguardando aprovacao

- Codex HD Externo, base `85fd3a84`: guarda fisica confirmou destino HML; snapshot READ ONLY comparou as 37 tabelas com `32139f89`, zero alteradas, novas ou ausentes. Tar e ACK externo conferidos na VPS; 22.064.558.080 bytes livres na medicao. Tabela fornecedores ainda ausente.
- Papel da API sem super/BYPASSRLS: SELECT/INSERT/UPDATE na sequencia e INSERT/SELECT das colunas de checkpoint de auditoria ja existentes. Policies limitam ao Grupo CPA e, na insercao de auditoria, ao ator ja autorizado. Nao transportar ACLs usadas no clone nessas tabelas.
- Aguardar aprovacao explicita de `4905483e` e `d92c451c` para schema e carga dos 789 somente na HML, Grupo CPA sem Empresa de origem. Confirmar escopo nominativo do perfil e janela temporaria antes da escrita; verificar novamente backup, destino e folga no ato. Sem escrita, deploy ou alteracao operacional nesta conferencia.

## Fornecedores: manifesto integral ensaiado no clone

- Codex HD Externo, base `55c3e4b6`: manifesto `4905483e` validado por SHA e executado pelo FornecedorService/RBAC/auditoria do runtime `73a38f00` no clone isolado `32139f89`, papel restrito sem super/BYPASSRLS. Primeiro registro commitado, pool encerrado; novo pool retomou o manifesto, reutilizou o mesmo ID e inseriu os outros 788. Total 789; 17.472 clientes preservados.
- Reversao pelo servico: 788 inativados com 788 eventos, uma edicao posterior preservada e repeticao recusada. Executor privado SHA `0d027910`, recibo privado `7e792d5a`. Container parado, sem rede. Nenhuma carga, alteracao de acesso ou deploy na HML; operacional intocado.
- Gate: solicitar aprovacao especifica de `4905483e` / `d92c451c` somente para HML, Grupo CPA sem Empresa de origem, fora 271 historicos e uma exclusao. Antes de aplicar: revalidar backup e identidade, confirmar ACL efetiva da API para sequencia e checkpoint de auditoria. Clone sem ACL de origem precisou de permissao da sequencia limitada a Grupo/Fornecedor; nao transportar os grants de fixture. Aplicar apenas delta aprovado, fechar janela de escrita e manter leitura restrita e reversao auditada.

## Fornecedores: ACL candidata testada no clone pos-Pedidos

- Codex HD Externo, base `ca39e3ee`: checksums do pacote `d92c451c` conferidos. No clone `32139f89`, schema, import-policy e read-policy executados em transacao com papel sintetico NOLOGIN/NOBYPASSRLS e um registro sintetico. Grupo e duas Empresas autorizadas leram uma linha cada; Grupo alheio leu zero; UPDATE em contexto Empresa afetou zero linhas; DELETE e UPDATE de codigo nao concedidos. ROLLBACK removeu tabela e papel; container parado.
- Prova SQL, nao ACL efetiva do principal HML nem ensaio integral do manifesto `4905483e`. Proximo: runner privado pelo servico canonico, retomada apos commit e reversao preservando edicoes posteriores. Manifesto segue nao executavel. Sem escrita na HML ou operacional.

## Fornecedores: clone pos-Pedidos preparado

- Codex HD Externo, base `53686eed`: backup `32139f89` verificado por SHA e restaurado em banco descartavel `fornecedor_clone_32139f89`, container dedicado sem rede ou porta publicada e com volume proprio. Confirmadas 37 tabelas e 17.472 clientes. Para as policies do dump, recriados somente nomes de papeis como NOLOGIN, sem credenciais; restore sem ownership e sem ACL de origem. Container parado apos a conferencia.
- Proxima etapa: no clone, aplicar ACL pinada e delta do pacote `d92c451c` e executar o runner restrito do manifesto `4905483e` com reinicio apos commit, recusas de acesso cruzado e reversao por pos-imagem. Nenhum Fornecedor importado neste clone; sem escrita na HML ou operacional.

## Fornecedores: recibos de reversao recuperados

- Codex HD Externo, base `9d25f336`: acervo privado da VPS contem prova integral anterior: uma reutilizacao, 788 insercoes, 789 eventos de criacao e 789 reversoes; 17.472 clientes e seis Marcas preservados. Prova separada: 787 reversoes, um ja inativo e uma edicao posterior preservada; repeticao recusada.
- Esses recibos nao comprovam execucao no backup `32139f89`. Nao localizado o executor original na busca dirigida do acervo. Proximo: reconstruir um runner privado sobre FornecedorService, PostgresFornecedorRepository e RbacGuard, com banco descartavel do backup atual, ACL pinada e reinicio apos commit. Verificar recusa por pos-imagem alterada e conciliar reversoes e auditoria. Manifesto `4905483e` segue nao executavel; sem escrita na HML ou operacional.

## Fornecedores: backup pos-Pedidos restaurado

- Codex HD Externo, base `3c8e104e`: servico oficial da HML saiu 0 no backup `hml-20261201T174923Z-32139f89`. Restauracao em base temporaria isolada e comparacao das 37 tabelas passaram. Tar de 47.902.720 bytes relido no HD, SHA-256 `9c334e997ae2178d2c15578e3d925fc8d2e0a4b9e769fe296ab0bf686e6eb4e3`; ACK externo oficial conferido. Preserve o backup anterior.
- VPS privada: manifesto `4905483e770eb9d5097eca0250b998328d31b895ef2522502fd1542706e4141d`, recibo de ensaio `216bbf6f` e pacote `d92c451c` revalidados por SHA-256; os quatro arquivos do pacote passaram no inventario. Prova anterior: Grupo CPA, CPA e 3Z leram 789; escopo alheio leu zero; sem DELETE, alteracao de codigo ou UPDATE em Empresa; rollback das policies confirmado.
- Pendente antes do gate de escrita: restaurar o dump em clone para ensaio de Fornecedores, reaplicar o delta candidato apenas no clone e conferir papel efetivo, retomada, reversao e protecao contra sobrescrita posterior. A restauracao oficial do backup nao executa esse ensaio. Manifesto ainda em revisao e nao executavel. Sem carga, alteracao de acesso ou deploy na HML, nem mudanca operacional.

## Fornecedores: escopo aprovado, escrita pendente

- Codex HD Externo, base `76abb0e6`, 01/12/2026: proprietario aprovou compartilhar os 789 Fornecedores pelo Grupo CPA, sem Empresa de origem. Isso nao autoriza schema, ACL, perfil ou carga na HML.
- Manifesto para revisao `4905483e770eb9d5097eca0250b998328d31b895ef2522502fd1542706e4141d`, pacote `d92c451c`, destino candidato `hml344_restore_20261104.hml344_cpa_20261104`. Somente 789 registros EXETPS, sem os 271 historicos, a exclusao por e-mail ou os casos EMP em revisao. Manifesto continua executable=false.
- Delta candidato: tabela canonica e RLS forcada (`6680471c`), leitura limitada ao Grupo e Empresas autorizadas (`ef09aea4`), janela de importacao separada (`8435fab3`), sem grant de escrita permanente, sem alterar permissoes de outras entidades. Vincular somente ao papel restrito do destino e separar o aceite do perfil nominativo. Reutilizar o plano de perfil com CAS e auditoria (`79e2a53b`); preservar visualizar ao fechar a janela de carga. Sem deploy ou ativacao de flag neste gate.
- Reversao: evidencia anterior do clone registra retomada/replay dos 789, rollback da policy e retorno do perfil com CAS. Nao equivale a reensaio pos-Pedidos. Proximo: no backup atual restaurado, reconfirmar identidade, concessoes efetivas e retorno do lote sem sobrescrever edicoes posteriores, antes de solicitar autorizacao de escrita.
- Backup `5769b0e7`: 47.790.080 bytes no HD, SHA-256 `ca004a94e5a4fe86b5a23b23424254b4d16fbe4c76ff91ea88311a3e215bdd5f` recalculado; metadado confirma restauracao anterior. E pre-Pedidos e nao cobre o estado atual. Nenhum sucessor pos-Pedidos localizado no arquivo externo de 01/12. Gate bloqueado ate backup posterior, restauracao isolada e copia externa conferida. Nenhuma escrita na HML ou no operacional.

## Integracao local: recibos e proximos gates

- Codex HD Externo, base `9440bfde`, 01/12/2026: recibo HML fechado no checkpoint abaixo. Referencias de retorno: `5b26ca44` para schema e `a8de719c` para API/web. Prova com pedidos diferentes de zero fica no clone, coordenada com a Nuvem; nao popular a HML.
- Precos PR #609: ref remoto `59ad091930c07d848f715c54b4838f9c557a2efb` confirmado por Git. A busca no HD nao localizou o pacote identificado pela PR/SHA. Nuvem deve informar a localizacao privada e fornecer o manifesto com SHA da versao, tamanho e SHA-256 do pacote, mais o roteiro de leitura/persistencia e de procedencia da 001. Sem recibo de artefato ou ensaio ate a entrega.
- Patches de Cadastros: preservar copias ja conferidas em `shared-artifacts/incoming/codex-empresa-handoff-bb440526/` na VPS privada. Falta ACK da Nuvem por arquivo (nome, base e SHA-256 lido no destino). Sem retransmissao ou ampliacao de acesso.
- Fornecedores: proposta para decisao, pacote `d92c451c`, manifesto `4905483e` (nao executavel): compartilhar 789 no Grupo CPA sem atribuir empresa de origem, visiveis a CPA e 3Z autorizadas; manter 271 historicos e uma exclusao fora. Reutilizar prova de clone da leitura e da reversao, schema `6680471c`, policy de importacao `8435fab3` e de leitura `ef09aea4`. Antes do pedido de escrita, fechar papel, delta e retorno exatos e revalidar backup. Nenhuma nova transferencia, conciliacao por registro, ensaio ou gravacao nesta rodada.

## HML: delta de Pedidos aplicado e leitura autenticada validada

- 01/12/2026, 14:13:37 (Brasilia), Codex HD Externo: migrations 012/013/016/017 de `73a38f0086faf14fe74c7763747fbe0d116b9d50` registradas em uma transacao, somente na HML. API e web permaneceram no mesmo SHA, sem deploy.
- Backup `hml-20261201T155659Z-5769b0e7` (47.790.080 bytes, SHA-256 `ca004a94e5a4fe86b5a23b23424254b4d16fbe4c76ff91ea88311a3e215bdd5f`): restauracao isolada e copia no HD conferidas. As 26 tabelas anteriores a intervencao coincidiram com o backup. Reversao validada no clone (`5b26ca44`), sem CASCADE e com bloqueio diante de dados dependentes; nao executada na HML.
- `SELECT` apenas em `pedidos` e `pedido_itens`, com duas policies limitadas ao Grupo CPA e as empresas CPA e 3Z autorizadas. Sem grants de escrita, alteracao de perfil ou carga. Os 17.472 clientes e 273 produtos foram preservados; operacional intocado.
- Aceite com login no Dashboard: **Pedidos no Periodo = 0, Zero confirmado, Oficial** em Grupo CPA, CPA e 3Z. O zero corresponde a estrutura sem carga. Proximo passo: acompanhar o aceite da Nuvem; pedidos reais e fluxo comercial nao foram homologados nesta etapa.

## HML: aceite do periodo em Dashboard e Relatorios

- Codex Empresa, base 5b26ca44: candidato privado pedidos-hml-company-read.candidate.sql no HD, SHA af506906. Teste SQL no clone com o papel nominal da API, USAGE reposto apenas no clone: CPA/3Z leem uma linha cada, Grupo sem Empresa e Grupo alheio zero, RLS ativa e escrita negada. ROLLBACK e desligamento confirmados. HML ja tem USAGE e leitura de Empresas/perfil; nao incluir nova ACL de Auth ou profiles. Gate: somente 012/013/016/017 do SHA 73a38f00 no banco/schema HML, SELECT e duas policies somente em pedidos/pedido_itens, limitadas ao Grupo CPA e CPA/3Z; sem carga, escrita, deploy ou public. Revalidar backup e ACK no ato e usar reversao pos-commit ensaiada com guarda de tabelas vazias e sem vinculos novos. Aguardar autorizacao especifica.

- Codex Empresa, base c3b7baeb: clone descartavel derivado de 4a10a720 aplicou e commitou 012/013/016/017 (11 tabelas). Guarda de retorno recusou com dois pedidos sinteticos. Apos rollback dos dados de teste, retorno pos-commit sem CASCADE retirou as tabelas e os objetos da 013 em cliente_empresas; sete verificacoes de retorno passaram (Pedidos/Precos ausentes, contagens Cliente/Produto/vinculo e policies iguais, coluna nova ausente). Base descartada e VM desligada. Proximo: fechar SQL privado pinado com grants/policies somente leitura e testar ACL efetiva do principal no clone, sem assumir que ACL sintetica equivale a HML. Sem DDL ou escrita na HML.

- Codex Empresa, base 4eff63af: inventario READ ONLY no destino HML confirmou zero das 11 tabelas de 012/013/016/017, e ausencia da coluna cliente_empresas.tabela_preco_id, indice, trigger e funcao da 013. Condicao 014 existe, sem registro correspondente no ledger consultado: nao reaplicar por ausencia de ledger. Papel atual ja tem SELECT das colunas de RBAC e Empresa, policies em profiles/empresas/groups e sem super/BYPASSRLS. Delta candidato: 012/013/016/017, mais SELECT e policies por Grupo/Empresa somente em pedidos e pedido_itens; nenhum grant de escrita ou cambio de perfil/Auth. Backup 5769b0e7 e ACK na VPS reconferidos, 22.912.925.696 bytes livres na leitura. Falta ensaiar ACL real e retorno pos-commit com protecao para dados novos e objetos da 013; so entao pedir gate de escrita. Nenhuma escrita HML.

- Codex Empresa, base 2f3eee8e: rota real 73a38f00 passou no banco descartavel derivado de 4a10a720, Auth sintetico e dois papéis restritos, TCP somente loopback da VM, search_path sem public. Login 200, Empresas 1/1 com totais 1 e 2, consolidado 2/total 3, Grupo alheio 403 e anonimo 401. O fixture precisou de parcela 100%, datas e policies 042 restritas ao papel Auth; nao ampliar grant de profiles. Roteiro privado do HD SHA 9cceb0fa; base e papeis temporarios removidos e VM desligada. Proximo: fechar delta e reversao exclusivamente HML, revalidar ACL efetiva e backup e pedir autorizacao especifica. Sem escrita HML.

- Codex Empresa, base 591688d0: runtime 73a38f00 copiado do HD para a VM isolada em pedido-http-73a38f00, SHA do tar 8aaf8a90 reconferido, createApp compilado carregado em Node Linux (CANONICAL_APP_IMPORT_OK). Bootstrap de producao exige identidade HML/provedor HTTPS; nao reutilizar configuracao real. Proximo: montar createApp da candidata com Auth sintetico e papeis locais, no socket privado do clone 4a10a720, e executar resumo por Empresa/Grupo e negativas. Nenhuma rota HTTP exercitada, VM desligada; nenhuma escrita HML.

- Codex Empresa, base f2fba443: logs do job backend 142653928558/run 46650741023, SHA 73a38f00, confirmam PEDIDO_SUMMARY_HTTP_RESTRICTED_LOGIN_VERIFIED, PEDIDO_GROUP_SUMMARY_AUTH_SCOPE_RLS_READONLY_VERIFIED e PEDIDO_SUMMARY_ADAPTER_HTTP_AUTH_PG_VERIFIED. Fixture sintetico cobre rota canonica, filtros invalidos, perfil restrito, consolidado e contexto revogado, mas nao usa o backup 4a10a720. Nao repetir a suite sem mudanca; proxima prova e usar o runtime publicado com o schema e ACL especificos do clone e autenticacao isolada, sem fallback public. Nenhum teste novo em HML ou alteracao operacional.

- Codex Empresa, base 0d09e54e: no clone 4a10a720, duas vendas sinteticas em Empresas distintas, leitura SQL com papel NOLOGIN sem BYPASSRLS, USAGE, SELECT e policy por Grupo/Empresa somente em pedidos. Empresa 1 leu uma linha/total 1; Empresa 2 uma linha/total 2; sem Empresa e Grupo alheio leram zero. RLS ativa, UPDATE rejeitado, INSERT/UPDATE/DELETE sem privilegio. ROLLBACK retirou tabela e papel; VM desligada. Prova SQL local, nao ACL final da API nem consolidacao do Grupo. Proximo: testar a rota de resumo real com autenticacao/contexto por requisicao e preparar gate separado de schema e acesso. Sem escrita na HML.

- Codex Empresa, base a5fdef79: clone 4a10a720, scripts do SHA 73a38f00 e search_path apenas schema HML/pg_catalog. Primeira transacao abortou ao reaplicar 014 (trigger ja existente). Baseline confirmou Condicao e trigger; segunda transacao com 012/013/016/017 passou, seis tabelas verificadas com RLS forcada, 17.472 clientes, 273 produtos, zero pedidos. ROLLBACK removeu Pedidos e Precos do clone; PG/VM desligados. A 017 nao concede leitura nem cria policy permissiva. Proximo: ensaiar SELECT e policy minima com dados sinteticos, contexto de Empresa e seguranca cruzada. Nenhuma escrita ou deploy na HML.

- Codex Empresa, base 6a74ad36: log da API 73a38f00 registrou relation pedidos does not exist (30 ocorrencias na janela). Metadados READ ONLY confirmaram pedidos, pedido_itens e orcamentos somente em public, nao no schema servido da HML. A migration 017 depende de Obras 012, Precos 013, Condicao 014 e Orcamentos 016, alem de cadastros e vinculos existentes. Proximo: conferir fechamento dessas dependencias e ensaiar a leitura por Empresa no clone, sem usar public nem ocultar erro com zero. Periodo/navegacao aprovados; indicador de Pedidos e Comercial nao homologados. Nenhum DDL, grant, rollback ou carga nesta verificacao.

- Codex Empresa, base 41964f3f. Em 73a38f00, login real confirmado e caminho pelo indicador Pedidos no Periodo validado em Grupo CPA, CPA e 3Z. Relatorios exibiu filtro sincronizado e datas 01/01/2026 a 01/12/2026; ao voltar pelo navegador, Dashboard manteve Este Ano e o contexto selecionado nos tres casos. Sem rollback. Indicador de Pedidos exibiu Indisponivel/Erro de consulta na CPA; o teste de navegacao nao certifica os dados do indicador nem o fluxo Comercial.
- Diagnostico separado Tabela 001: consulta somente leitura achou as tres relacoes de Precos e registro 013 em public, mas nenhum no schema HML; papel efetivo configurado nao tem SELECT em public.tabelas_preco. Nao usar fallback para public. Proximo: ensaiar migration 013 e ACL/RLS minima no clone com a API e preservar a prova da sessao de Casa. Sem DDL, grants, carga ou impacto operacional.

## HML: 73a38f00 em servico, aceite autenticado pendente

- Codex Empresa, base 2b81c109. Precheck e publicacao somente API/web passaram com backup 5769b0e7 restaurado e ACK externo, 2.240 arquivos conferidos, executor privado SHA 382548d8 e retorno a8de719c preservado em dois containers parados. HTTP externo confirmou API/web 73a38f00 e health ok. Sem ajuste de acesso, DDL ou carga.
- Chrome abriu Entrar no ERP, sem sessao autenticada disponivel. Proximo: proprietario entrar, devolver controle, conferir Dashboard/Relatorios/Dashboard com periodo e contexto em Grupo CPA, CPA e 3Z. Falha do aceite aciona retorno conjunto para a8de719c e nova prova de saude e login. Sem promocao final ou mudanca operacional.

## HML: margem liberada, backup fresco confirmado e pacote em staging

- Codex Empresa, base 572d6f91. Autorizacao cc2357e9 conferida; backup anterior 4a10a720 confirmado no HD e na VPS por SHA, bytes, restore e ACK. Removidas somente as nove arvores recriaveis de b350a8c3 apos checar realpath, montagens, handles, lockfiles e ZIP Chrome. Livre de 20.981.305.344 para 22.955.651.072 bytes (+1.974.345.728). Backups, par EMP03, leitor, volumes e retornos preservados.
- Backup oficial hml-20261201T155659Z-5769b0e7: servico saiu 0, restore verificado de 26 tabelas, 47.790.080 bytes, SHA ca004a94; copia no HD relida e ACK oficial EXTERNAL_ACK_VERIFIED. Tar 73a38f00 enviado ao staging privado hml-runtime-73a38f00-15488949393, 4.151.915 bytes, SHA 8aaf8a90 conferido na VPS.
- Sem troca: API/web a8de719c e retorno a preservar. Proximo: preparar e revisar procedimento exclusivo API/web 73a38f00 com rollback a8de719c e sem o ajuste catalog do executor anterior; confirmar destino/identidade/saude antes da troca e aceite autenticado Dashboard/Relatorios em Grupo CPA, CPA e 3Z. Sem DDL, grants, cargas ou operacional. Nuvem ainda sem recibo observado dos patches.

## HML: pacote 73a38f00 recebido, instalacao bloqueada pelo backup

- Codex Empresa, base b6b36310: medicao READ ONLY pelo guard canonico identificou banco de 422.878.231 bytes; minimo real 22.743.471.174, livre 20.982.222.848, deficit 1.761.248.326 bytes (807.343.174 ainda faltariam apos quatro dependencias). Cinco candidatos adicionais sob /root/erp-private/supplier-linux.sVx6oH: code/node_modules, code/server/node_modules, cache/_cacache, tmp/node-compile-cache e browser/chrome-linux64. Somam 1.020.440.576 bytes, sem mount Docker ou PID observado; lockfiles presentes e chrome.zip passou integridade. Total potencial das nove arvores: 1.974.345.728 bytes; margem estimada 213.097.402 bytes, nao medida. Sem exclusao: consolidar autorizacao exata e reconferir uso antes de agir, depois medir, gerar/restaurar backup fresco e confirmar externo. Os dois SHA do par EMP03 da VPS divergem da variante EMP03-PROVENANCE no HD, embora tamanhos coincidam; preservar par e leitor. Sem deploy ou carga.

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

## Obras: diferencial de transporte e recorte historico

- Codex Empresa, base 695a34c9: VirtualBox usa NEM/WHP; teste isolado com PIIX3, 2 vCPUs, Secure Boot e vTPM reproduziu ultima marca DXE_AP e tela 0x0 aos 42 s. VM desligada e ICH9 restaurado. QEMU Windows existente rejeita -tpmdev; sem VMMS/cmdlets Hyper-V disponiveis nesta sessao. Nao alterar protecoes do host. Proximo: executor Windows isolado com TPM 2.0 e Secure Boot confirmados ou export oficial de instalacao isolada existente. Nenhum original conectado, export ou carga.

- Codex Empresa, base c09b434c: VM Windows ERP Legado Obras no D: com 2 vCPUs, 4 GiB, EFI/Secure Boot e vTPM 2.0 agora confirmado no arquivo da VM. Sem rede/pasta compartilhada; apenas VDI de trabalho e ISO anexados. Boot headless reproduziu parada apos DXE_AP: captura 0x0 ainda no segundo 39, sem instalador confirmado. VM desligada ao final. Proximo: outro executor Windows isolado ou diagnostico dirigido de firmware, sem retirar protecoes. Nenhum original conectado, export ou carga.

- Codex Empresa, base 653dc224: a copia OBRAS.TPS em 05_QUARANTINE tem os mesmos 2.048 bytes e SHA 56c1ac14 do original e do piloto. Busca dirigida no HD e em dois diretorios locais de auditoria nao encontrou export nativo adicional de Obras. Pasta exports da VM legada sem arquivos; discos de trabalho presentes, mas estado de instalacao nao confirmado. Proximo: retomar boot da VM Windows isolada ou localizar outra instalacao legada isolada que gere export oficial. Nao repetir leitura do mesmo TPS. Nenhuma transferencia ou carga.

- Codex Empresa, base ea762027: TpsPilot no HD abriu as copias de CONSOBRA e PRODOBRA em leitura (uma tabela vazia cada, sem valores emitidos), mas recusou OBRAS.TPS com ArgumentOutOfRangeException e exit 1. Copia e original EXETPS: 2.048 bytes e SHA 56c1ac14 iguais. Isso nao prova arquivo vazio, corrompido ou escopo por Grupo. Proximo: usar export/tela nativa em copia isolada ou outro leitor validado; nao repetir a mesma leitura nem promover candidatos por inferencia. Nenhuma transferencia ou carga.

- Codex Empresa, base 7da7e226: auditoria.tar.gz contem somente o par TID_AUDITORIA MDF/LDF, nao manual ou mapa. Relatorios TPS em 04_REPORTS registram zero linhas tanto em CONSOBRA quanto em PRODOBRA. Copia de OBRAS.TPS do piloto localizada no HD: 2.048 bytes, SHA 56c1ac14, sem relatorio de leitura localizado nesta busca; tamanho nao prova ausencia de linhas. Proximo: usar o leitor TPS existente nessa copia ou obter tela/export oficial de Obras que explicite escopo. Nenhuma Empresa atribuida, nenhum arquivo transferido e nenhuma carga.

- Codex Empresa, base 07b40248: os dois exports ClientesObrasHistoricoAjustes na VPS sao identicos, 3.096 linhas, 2.522.659 bytes, SHA e2997049. Tar de auditoria relido no HD e na VPS, 336.964.519 bytes, mesmo SHA 534a5b8a. Zero faltantes nesses conjuntos e zero retransmissao.
- O recibo do manifesto de ajuste classifica 1.535 candidatos exclusivamente historicos (1.214 Obras distintas no recibo), um ambiguo por regiao e 1.560 sem Obra. Esse recibo nao prova Empresa nem autorizacao de escrita; provas PostgreSQL anteriores eram de staging, nao da API. Proximo: localizar regra nativa de titularidade/compartilhamento e semantica dos eventos antes de montar lote. Nao promover como entrega, nao reextrair esses arquivos. Nenhum ensaio novo ou carga.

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

- Codex Empresa, base ce23dae2: identidade fisica conferida pelo guard do backup e leitura transacional confirmou ausencia de fornecedores no schema hml344_cpa_20261104 do banco hml344_restore_20261104. Manifesto 4905483e e recibo 216bbf6f conferidos; candidato schema 40490a3b consta no manifesto. Status review-required/executable=false. Proxima decisao: escopo compartilhado sem atribuir Empresa de origem; depois empacotar delta e escrita com perfil, policies e reversao exatos. Backup 5769b0e7 ja restaurado e ACK confirmado para a publicacao anterior; verificar atualidade no gate especifico. Sem gravacao, acesso novo ou deploy.

- Codex Empresa, base 4399f7eb: manifesto privado 4905483e relido na VPS por SHA-256; estado review-required e executable=false. Contem 789 payloads e uma exclusao; os 271 historicos ficam fora. Reutilizar os recibos do ensaio anterior, sem nova transferencia ou carga.
- Decisao pendente: aceitar cadastro compartilhado no Grupo CPA, com leitura nas Empresas autorizadas, sem imputar Empresa de origem. Depois fechar o perfil nominativo e o delta exato, revalidar backup restauravel e copia externa e solicitar autorizacao especifica de escrita na HML. Nenhuma mudanca de banco, acesso ou deploy nesta verificacao.

## Retomada local: Agendador, patches e Revenda

- **Revenda, Codex Empresa, base 3dc33bc3:** conferidos os dois exports do HD em 03_STAGING: 33 classes, nenhuma com Grupo e Setor de destino preenchidos; 1.138 dependencias de materiais, nenhuma com Empresa de destino preenchida. Na VPS, o recibo catalog-crosswalk-review-r1 (SHA ec8d16a1) declara authoritativeLink=false e executable=false; o export nativo GruposMateriais (SHA 61f0919f) registra codigo, nome e situacao, sem Empresa ou IDs do ERP atual. Os 52 candidatos continuam em revisao. Proximo: localizar cadastro ou mapa oficial com IDs de origem e destino e escopo, antes de montar manifesto. Nenhuma transferencia, ensaio ou carga nesta verificacao.

- **Codex Empresa, 01/12/2026; base b4c5edfa.** A tarefa Verificar HD Externo terminou às 09:29:20 (Brasília), resultado 0. O log no D: confirma a pasta original às 09:29:25, após execuções em intervalos de 15 minutos. Nenhum disparo manual nesta sessão. Canal de eventos do Agendador desativado; não foi alterado.
- **GitHub:** o executor Windows buscou a branch remota e conferiu o objeto fixo docs/HANDOFF_ATUAL.md (blob 6a6d9b7ff009b2aabb30456dc37b72f7e9b4cbac). Este handoff é o recibo documental da leitura manual, não um ACK do Agendador. A tarefa agendada só detecta o HD. Próximo: integrar uma tarefa predefinida de leitura e comprovar a devolução do recibo pelo Agendador, sem executar conteúdo de comentários.
- **Patches:** os dois SHA-256 foram reconferidos na VPS; a Nuvem confirmou que ainda não leu os arquivos, por falta de identidade SSH configurada para o canal privado. Próximo: indicar um canal privado já acessível a ambos os executores. Nenhuma retransmissão, mudança de acesso ou edição do seed e do WIP reservado.
- **Revenda:** dos 52 candidatos com código, unidade e descrição coincidentes, 52 tiveram correspondência única no cadastro nativo, unidade igual, classe preenchida e referências de Grupo/Setor no preflight. Falta comprovar a equivalência entre as classificações, Empresa e ID oficial de destino. Nenhum elegível confirmado. Próximo: cruzar os IDs nativos de classe com mapa aprovado e validar os IDs de destino em leitura.
- **Dados:** reaproveitada a evidência do original (1.857 arquivos, 21.102.245.906 bytes). Nesta rodada: zero arquivos transferidos, restaurações, lotes ensaiados ou gravados. Os 789 Fornecedores seguem com o ensaio anterior, sem escrita autorizada para o pacote. Obras, Preços e Contas a Receber continuam sujeitos à prova dos vínculos e, para recebíveis, ao relatório nativo com data de corte. A contraprova da tabela 001 e as capturas V22 dependem de Casa. HML e operacional intactos.

## Provas locais: recepção pela Nuvem e cruzamento inicial de Revenda

- **Codex Empresa, 01/12:** base remota `0a0eb459`. SHA-256 dos dois patches relido no destino privado e conforme o checkpoint abaixo, sem retransmissão. No histórico acessível de ERP Zuccaro - Nuvem, a última menção localizada ainda descreve a cópia somente no HD; não há ACK de download ou verificação pela Nuvem. Próximo: confirmar leitura e conferência via canal privado já registrado. Sem ampliar acesso, tocar no seed ou editar arquivos reservados.
- **Revenda em leitura:** export histórico do HD, 1.208 códigos literais distintos (todos classificados Revenda, todos com unidade informada e nenhum com Empresa), 543.996 bytes, SHA-256 `44412eb3a004a5b321a25e6b5da60428c19c4e133580768c7e92d4c4d6f4ce74`. Cruzamento com os 273 IDs do manifesto privado `8cfcc611` e metadados do preflight `a9b6c44e`: 270 códigos literais únicos em comum, 232 com unidade igual, 83 com descrição igual, 52 com ambas; 3 do manifesto e 938 do export não têm o mesmo código literal no outro recorte. Nenhuma Empresa confirmada de ambos os lados. Não mesclar, declarar saldo elegível ou presumir classificação equivalente.
- **Próximo em Revenda:** cruzar a classe nativa de CadastroMateriais com Grupo/Setor e unidade oficiais, verificar Empresa e IDs do alvo. Nenhum novo lote ensaiado ou gravado. IE `03994dc8` e 789 Fornecedores já ensaiados continuam sob gates próprios.
- **Casa e visual:** sem acesso a Casa nem ao diretório histórico de screenshots do Cursor no host consultado. As cinco imagens versionadas do Comercial e a referência textual azul continuam disponíveis; nenhuma nova captura localizada com versão 22 comprovada. Não repetir a prova da Empresa: grade não chamou API, Grupo 400 e CPA/3Z 500. Próximo em Casa: mesma URL/SHA, perfil equivalente e filtros, verificar se 001 vem da rede ou do armazenamento local, preservando-o. Nenhuma carga, restauração, deploy ou alteração operacional.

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

## Tabela de Preço 001: prova autenticada no Grupo CPA

- **Codex Empresa, leitura:** HML `/cadastros`, API/web `a8de719c`, sessão existente com rótulo Proprietário, Grupo CPA, visão de Grupo sem Empresa selecionada. Em Produtos e Serviços > Tabelas de Preço, a grade mostrou zero registros antes e após buscar `001`; o cartão indicou contagem indisponível.
- **Rede:** abrir a categoria, abrir a grade e buscar `001` não dispararam `/api/v1/tabelas-preco` na captura. Outras rotas autenticadas responderam 200. GET explícito à rota oficial com `search=001&limit=20&offset=0`, mesma autenticação e mesmo escopo de Grupo, retornou HTTP 400 `EMPRESA_ID_REQUIRED`, sem total. Não é uma resposta de lista vazia nem prova de ausência no banco.
- **Próximo (Nuvem, com apoio Empresa/Casa):** reproduzir com o mesmo perfil, Grupo e filtro nos dois computadores. Se necessário, conferir a API sob CPA e 3Z autorizadas separadamente e revisar o contrato de leitura no Grupo antes de ligar a grade e a gravação à API. Não atribuir Empresa à tabela Base44 por inferência. Sem limpeza do navegador, edição, carga, alteração de acesso ou deploy.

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

## Retomada imediata (2026-11-27)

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

- **Versão atual `a305a143`:** retorno conjunto e reversão da leitura Produtos confirmados. Em `3f06be54`, expansão da categoria sem consultas e login anônimo confirmados; o botão inicial de Produtos estava desabilitado. Prova posterior em `a305a143` mostrou habilitação depois da hidratação. Na próxima troca, testar a mesma janela com espera explícita pelo contexto, sem tratar loading como negação. Sem escrita de cadastros ou operacional.

- **Nova troca:** `3f06be54` serve API e web; somente SELECT/policy de Produtos no schema da HML. Backup fresco `398b3d0b` restaurado e copiado ao HD com ACK. No Chrome anonimo do proprietario, recarregar Cadastros e validar buscas, paginacao e contexto; a sessao anterior em janela anonima abriu, mas ainda nao e aceite deste SHA. Manter retorno conjunto de API/web e ACL; sem carga ou operacional.

- **Retorno confirmado:** `a305a143` serve API/web. Backup `d94729e5` restaurado (26 tabelas), cópia externa e ACK verificados. Tar `3f06be54` conferido no D: e na área privada da HML, 2.239 arquivos. Primeira troca falhou no entrypoint padrão do Nginx; a segunda serviu o SHA, mas o Chrome bloqueou o login por cota de armazenamento. Retorno dos dois containers e reversão da leitura Produtos confirmados. Não repetir deploy sem preparar o teste de login e revalidar o backup; não limpar o perfil atual sem autorização. Sem carga ou operacional.

- **Acompanhar agora:** [CI 46029813435](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46029813435) do `d8d3c38fff0d4bf78607e23d812cb36b19867336`. Corrigido o binding do fixture de PerfilAcesso, mantendo permissões e verificações de auditoria; 108 testes focados verdes. Não integrar ou publicar com CI parcial. HML segue `a305a143`; manter o WIP de Dashboard e Fornecedores separado.

- **Retomada pelo GitHub:** acompanhar [CI 46028600217](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46028600217) do SHA `a5306262c7e165f7b09072db2f61a351f227f1b3`, branch `codex/validacao-ubuntu-cadastros-20261127`. A autorização do proprietário para esse canal é somente validação, sem merge/deploy/escrita, válida até revogação explícita. Não publicar a partir da branch de validação. Depois de todos os checks, preparar a entrega integrada sob a autorização contínua da HML e conferir a CI do SHA a servir. Nenhum deploy nem SELECT novo executado.

- **Retomada do executor:** VM privada desligada; WIP e log `cadastros-corrigida-tcg.log` preservados no disco de trabalho do D:. A sonda q35/WHPX com IRQ chip de kernel desligado iniciou Linux sem disco; a partida com o disco de trabalho foi bloqueada pelo executor. Usar um canal autorizado para iniciar a VM acelerada ou outro Linux privado com Chrome protegido. Não repetir a suíte em TCG como evidência de aceite.

- **Versão servida:** `a305a143` na HML. Retomar a suíte Linux corrigida `erp-cadastros-corrigida` na VM privada do D:. O teste de abertura no Chrome protegido voltou a exceder o prazo; não usar os resultados parciais como gate. Manter WIP de Dashboard separado.
- **Próxima ação:** concluir os checks e a CI do SHA de Cadastros; verificar backup/restauração, cópia externa e retorno. Reutilizar a aprovação do SELECT/policy de Produtos e a autorização de API/web juntas na HML, sem Financeiro/histórico ou mudanças no operacional. Validar com login e registrar link, versão e roteiro.
- **Depois de Cadastros:** implementar e comprovar a publicação automática pelo CI na branch de entrega, conforme `PLANO_GO_LIVE.md` (`59ecc16d`). Não confundir decisão registrada com execução comprovada. VPS final só com aceite do proprietário; cargas e acessos não são parte do deploy automático.
- **Frentes independentes:** preservar a correção do ticket médio no WIP do Dashboard; conciliar indicadores com relatórios no mesmo escopo antes de publicar. Fornecedores `4905483e` ainda exige aceite do escopo compartilhado e escrita específica. Obras e Preços continuam pela comprovação de vínculos; reutilizar os 273 Produtos já conciliados e excluir Clientes dos novos exports Base44. Comercial exige conta e centro aprovados por empresa; não presumir CC011.

## CPA3: gate de publicacao de Cadastros (2026-11-27)

- Retomada da validacao: guardar logs da suite anterior, que rodou sem a correcao das comparacoes historicas. Usar o WIP completo de Cadastros, incluindo a projecao exata de Catalogo e a prova de resposta atrasada; manter o WIP de Dashboard separado. 79 testes focados e prova Chrome Windows passaram. Chrome na VM com sandbox padrao instalou, mas os tres testes iniciais expiraram. Validar em executor Linux capaz de cumprir os limites atuais, sem alterar as protecoes nem contar o teste Windows como CI. HML segue em a305a143; nenhuma aplicacao do grant.

- Aprovacao do proprietario registrada para o delta SELECT/policy de Produtos ja ensaiado, exclusivamente na HML e sem escrita. Reutilizar a aprovacao do mesmo escopo; identificar papel e schema efetivos, conferir os SQLs de aplicacao e retorno e aguardar CI do SHA exato e backup restauravel com copia externa antes de aplicar. API/web juntas; sem cargas, Financeiro/historico ou alteracao operacional.

- Proxima candidata inclui consulta sob demanda no layout e modo de leitura `catalogo=true` na grade de Produtos, sem ativacao operacional. Passaram teste montado, cliente HTTP, PostgreSQL sintetico e prova HTTP no backup restaurado para Grupo/CPA/3Z. O acesso de Produtos exige gate separado: SELECT e uma policy na tabela do schema HML, sem escrita ou fallback public. Aplicacao e reversao ensaiadas no clone; nenhuma permissao atual foi alterada. Checks finais e CI do SHA exato continuam pendentes.

- Aceite autenticado de `c2dcf435`: Grupo CPA -> CPA -> 3Z -> Grupo CPA passou na interface; Clientes paginou e buscou por codigo e nome. Produtos exibiu zero no Grupo. Em recarga limpa sem entidade aberta, CDP registrou GET `/api/v1/clientes` com `limit=500`, antes de qualquer clique. Aceite negativo: API e web voltaram a `a305a143`, com meta, HTML, readiness e rota de login verificados. Nao republicar este SHA. Rastrear disparador no layout e adicionar regressao montando a rota completa. Sem escrita de dados ou operacional.

- Autorizacao explicita do proprietario em 2026-11-27: publicar API e web juntas do SHA `c2dcf43536e12e1abbad1db379056d00af49944c` somente na VPS de teste. Reaproveitar nas retomadas do mesmo pacote, destino e escopo. Tar `runtime-cadastros-c2dcf435.tar` verificado no HD externo; SHA registrado no STATUS. Ensaio de retorno sem banco passou. Revalidar backup, versao servida e retorno antes da troca. Manter Financeiro/historico desligados, sem escrita de dados, DDL ou grants.
- Aceite apos autorizacao: login, Grupo CPA/CPA/3Z, nenhuma listagem antes do clique, busca e paginacao em Clientes/Produtos. Se falhar, retornar API e web juntas para `a305a143`. Nao tocar no operacional.

## CPA3: retomada da adaptacao do Dashboard (2026-11-26)

- Workspace remoto privado `dashboard-integracao.7url9e`: comparar `reference/src/pages/Dashboard.jsx` e seus hooks com `erp/src/pages/Dashboard.jsx`. Manter mesma rota/menu, contexto, permissoes e recursos existentes. Primeiro verificar paridade de Clientes/Produtos com o total canonico de Cadastros; nunca usar tamanho de pagina como total. Depois validar pedidos, alertas e titulos com periodos identicos aos relatorios, duas empresas mesmo Grupo e um contexto externo. Nao copiar fontes dependentes do Base44 diretamente para runtime.
- Gate de Cadastros permanece separado. A publicacao do Dashboard exige pacote completo posterior e aceite proprio. Base44: excluir Clientes do export, paginar cada entidade e conciliar com os 273 Produtos ja gravados. Fornecedores e historico continuam em aprovacoes separadas.

## CPA3: gate de publicacao de Cadastros Gerais (2026-11-26)

- Decisao unica para `a470accb` r2: publicar API e web juntas somente na HML, Financeiro e historico desligados, sem DDL, grants, cargas ou operacional. Antes da troca, backup fresco restaurado, SHA da copia externa e reconferencia do retorno `a305a143`. Se falhar, restaurar as duas imagens/configuracao anteriores e conferir meta, assets, health e login, sem restaurar o banco para um rollback de runtime.
- Aceite autenticado apos troca: abrir Cadastros Gerais sem entidade e sem consultas de registros; medir abertura, busca literal por codigo/nome, duas paginas e reabertura em Clientes e Produtos; repetir ao alternar CPA/3Z, sem salvar. Nao marcar aceite usando HTTP 200, teste sintetico ou versao anterior.
- Pular os quatro conjuntos do diferencial de 84.925 bytes ja conferidos. Base44: consultar dados do app por meio de export autorizado (schema nao e export); nenhum vinculo ClienteEmpresa inferido. Fornecedores 789 continua com gate proprio (aceite compartilhado e autorizacao); nao misturar com o deploy de Cadastros.

## CPA3: pacote de revisao do historico de baixas (2026-11-26)

- Ensaio integral da revisao com cast `text[]` concluido no clone `c33c96f4`. Prova privada local: `integral-proof.log` na area do clone WSL. Nao repetir sem alteracao material. Checks Linux completos aprovados (3.050/3.050). A decisao HML ainda exige CI do SHA exato e revisao do executor especifico, backup fresco restaurado e ACK; ensaio nao altera RBAC HTTP nem constitui autorizacao.

- Prova da consulta de identidade de `c469a045` concluida no backup externo `c33c96f4` restaurado: ambos os logins restritos leram a identidade fisica com as ACLs do dump. Ainda falta executar o fluxo integral dessa revisao no clone e conferir CI remota; nao repetir a carga na HML.

- O executor do clone agora exige pin independente e verifica a identidade antes de cada lote. Proxima prova: rodar esta revisao no backup restaurado com a ACL efetiva, confirmando a leitura de `pg_control_system()` pelo papel restrito; nao aplicar grant na HML. Suite Linux: 3.050/3.050 usando conta comum, Chrome com sandbox ativo.

- Prova de destino em leitura: `supplier-provenance-emp03/supplier-history-target-pin.private.json`, SHA-256 `d752d80541123c0fa54fdb0708d2ff9f2d4a38252d6d05db78d44337c2057427`. A candidata deve falhar antes de qualquer escrita se a identidade divergir, revalidando no inicio de cada transacao. O recibo nao substitui CI, revisao, backup restaurado ou autorizacao de escrita.

- `supplier-provenance-emp03/supplier-history-review-packet.private.json` SHA-256 `ba29c9c8f63138d5a64de20008d9fbe5f9fe3f887e630f1fd36b2d00ab6d653e`. Usar as oito provas fixadas, sem repetir o ensaio. Separar DDL/ACL, carga historica e ativacao HTTP; manter o executor atual restrito ao clone. Antes de deliberar escrita: CI, revisao do executor com identidade fisica pinada, backup fresco restaurado e ACK. Excluir os 107 pendentes.

## CPA3: prontidao do historico de baixas de Fornecedores (2026-11-26)

- Recibo privado `supplier-provenance-emp03/supplier-history-readiness.private.json`, SHA-256 `8ddedc96f553bdbfb9a32f4d07816c828713749ff5f6039f33927420230e89f9`. Nao repetir conciliacao. Para gate futuro, separar tabela/policies/grants, autorizacao da rota e carga do historico. Manter 107 fora, sem baixa ou saldo; nao incluir na publicacao limitada de Cadastros.

## CPA3: diferencial dos pacotes de Auditoria e EMP01/03 (2026-11-26)

- Reusar `obra-auditoria-20261126`, `supplier-provenance-emp01` e `supplier-provenance-emp03` na area privada da VPS. Recortes EMP03 de 12.514 baixas historicas e 12.621 titulos estao identicos no HD/VPS. Nao gerar saldo/pagamento, nao repetir transporte e manter gate do historico financeiro separado da publicacao de Cadastros.

## CPA3: confirmacoes externas dos backups registradas (2026-11-26)

- Backups 063032Z-ab581e69, 113126Z-1b3a3219 e 121355Z-0c2bcc8d com ACK registrado e arquivos preservados no HD e VPS. Essa verificacao fecha a confirmacao externa desses tres, nao o gate de backup fresco para publicar. Nao repetir ACK ou sync sem novo artefato; manter a retencao configurada.

## CPA3: reconciliacao de copias externas e retencao (2026-11-26)

- Para os tres backups de 26/11, preferir ACK individual pelo mecanismo canonico depois de revalidar copia/identidade e efeito de retencao; nao rodar sync completo para mero ACK. O prune da VPS so considera copias fora da janela com ACK valido. Nao remover backups, volumes ou reversoes nesta etapa; gate de publicacao HML separado.

## CPA3: integridade integral da candidata e do retorno (2026-11-26)

- Reusar `runtime-promotion-full-integrity-20261126.private.json`, SHA-256 `5ea4d67de84c133bb892975d4903ec84287865b007ac6946ece886f8fc892e73`. Nao repetir a conferencia sem mudanca de artefato. Proxima acao HML sob gate: renovar backup/restore/copia externa, publicar API/web juntas e validar navegador com acesso autenticado; reverter ambas se falhar.

## CPA3: backup agendado e copias externas conferidas (2026-11-26)

- Backups conferidos no HD em ARQUIVO_HML_VPS_2026-11-26. Ultimo agendado ab581e69 encerrou com sucesso; historico de falha nao descreve a execucao atual. O log do agendador marca externalVerified=false; nao confundir com a conferencia SHA feita no HD. Antes de qualquer publicacao, ainda renovar a protecao conforme gate e confirmar autorizacao especifica.

## CPA3: escopo candidato de publicacao sem mudanca de banco (2026-11-26)

- Para gate HML de Cadastros: candidata a470accb r2 (06d13aab), retorno a305a143 com imagens pinadas; backup fresco restaurado e copia externa conferida. Manter identidade fisica, Auth e RBAC; nao ligar financeiro/historico, carregar dados ou executar migrations. Aceitar somente se API/web no SHA, login/contexto CPA/3Z, nenhuma listagem antes do clique, pagina seguinte e reabertura somente leitura funcionarem; reverter ambos se falhar. Fornecedores fica fora do pacote.

## CPA3: versao servida e candidata integrada verificadas (2026-11-26)

- Recibo privado `runtime-promotion-readonly-20261126.private.json` SHA-256 `e4a290997de76a2d13e50ebbff9ecde10885f887c861de9147829278218fd08e`. a470accb r2 tem rotas financeiras/historicas com gates de schema e ACL separados e nao inclui os commits posteriores de Fornecedores. Nao promover automaticamente. Proxima decisao: pacote de versao geral com escopo de HML declarado, backup fresco e reversao; mesmo SHA API/web, aceite autenticado sem carga.

## CPA3: evidencia transacional de unidade dos materiais (2026-11-26)

- Recibo privado `obra-emp03.ZaaNbi/price-material-transactional-unit-evidence.private.txt` SHA-256 `2ada5c33f352eaffd1adc625d1ad9350bc4b3b65e770fc72d1473dd2916df2de`. Nao usar peso ou contagem de nota como fator: a unidade comercial de destino nao aparece nesse recorte. Manter 27 eventos sem conversao ate fonte especifica e priorizar outro dominio autorizado. Nenhuma escrita.

## CPA3: unidade e fator nativo dos materiais de Precos (2026-11-26)

- Recibo privado `erp344-reader-20261125T165731Z/price-history-material-factor.private.txt`, SHA-256 `f5d8d7fdcf8b2d1310b271ba6f44a039187b5f2df296ade0f1628a22b2b0ff01`. Nao repetir o cadastro nem usar fator 1/peso cadastral. Se houver documento comercial com o mesmo material e quantidades nas duas unidades, validar regra, precisao e coerencia por empresa. Manter os oito candidatos literais separados.

## CPA3: terceiro diferencial e conversao de unidades (2026-11-26)

- Recibo privado `erp344-reader-20261125T165731Z/price-history-unit-conversion-coverage.private.json`, SHA-256 `3fd6cc7733f11cfb0f366b85de9789162a8d262be9dd8b08807406cbe058c426`. Para os 27, exigir fator nativo especifico do produto/material e unidade comercial, nao assumir fator 1. Pular os seis conjuntos LEGADO-CLASS/FIELD/FIRST/MATERIAL/PRIORITY conferidos. Manter gate de 789 Fornecedores separado.

## CPA3: gates tecnicos dos 789 Fornecedores conferidos (2026-11-26)

- Separar a decisao de escopo compartilhado dos 789 sem empresa proprietaria da autorizacao do manifesto/delta. Contrato do backend: visualizar para consulta; importar+criar no Grupo para aplicacao; inativar no Grupo para reversao. Usar perfil e janela minimos apenas se autorizados, sem wildcard. Pacote revisado e CI conferidos; revalidar destino, backup/restore externo e folga no gate de escrita.

## CPA3: segundo diferencial HD/VPS e gate de Fornecedores (2026-11-26)

- Nao repetir os seis conjuntos LEGADO-ALLOWED-*, MATERIAIS-FORA-REVENDA e UNIDADES-*. Proxima decisao de Fornecedores: confirmar 789 como cadastro compartilhado pelo Grupo CPA para empresas autorizadas, sem presumir empresa proprietaria. Depois fechar papel, policies/flag, backup atualizado e pedir autorizacao do manifesto/delta exatos; nenhum gate implicito. Continuar inventario diferencial apenas para insumos ainda necessarios.

## CPA3: Cadastros sob demanda em Chrome isolado (2026-11-26)

- Reusar `tests/cadastros-abertura-mounted.test.js` com `CADASTROS_COMPARE_BASE=a305a143`. A prova sintetica e positiva para carregamento sob demanda; falta capturar navegador autenticado, paginacao e tempos reais. Nao pedir dados de login no chat nem repetir comparativo sem mudanca do SHA. Manter autorizacoes de atualizacao HML separadas.

## CPA3: contrato de leitura candidato dos oito ajustes de Precos (2026-11-26)

- Recibo privado `erp344-reader-20261125T165731Z/price-history-8-read-contract.private.json` SHA-256 `adaccaf56c8be8ef238f8b43bb362a00d3a4cce07e5e7114704c803bc385a1e9`. Prototipo com registros de referencia isolados, nao ACL da API nem consolidacao do Grupo. Para promover, definir origem/escopo e testar ACL efetiva em clone restaurado; sem ativar tabela ou preco. Avancar frente independente de Cadastros se o gate de historico nao estiver resolvido.

## CPA3: oito ajustes de Precos e migration 013 no clone (2026-11-26)

- Pacote historico `erp344-reader-20261125T165731Z/price-history-8-candidate.private.ndjson` SHA-256 `0e1f390e5a5b04f6c64e2cd08ae240971f97cb3920b6fd0d96a1e408d3e91f72`. Recibo 013 em `price013-rehearsal.BbcS3m/proof.private.txt` SHA db663141. Nao usar tabelas operacionais nem auditoria original como destino. Verificar contratos genericos de historico antes do delta minimo; ACL/escopo, uso da empresa historica e gate continuam separados.

## CPA3: vinculos de Produtos e unidades no clone restaurado (2026-11-26)

- Recibo privado `price-history-context.vlR416/context.private.json`, SHA-256 `f8043780817067c0516ceb8c9a47210c3b53e95cd0654024aa894ae529459273`. Avaliar oito candidatos historicos pelo contrato definitivo; para os 27, buscar unidade historica e fator de conversao comprovado. Usar preflight dos 360 com SHA fixado, nao CSV antigo sem IDs da selecao. Nao usar empresa do Grupo como autorizacao, nem ativar preco.

## CPA3: cobertura de Produto e Empresa do historico de precos (2026-11-26)

- Recibo `erp344-reader-20261125T165731Z/price-history-context-coverage.private.json` SHA-256 `b5ef918b0b48e093fcc15af8487ddd6c2fb6d14a72d431b5d4f35a47d79fe77d`. Priorizar os 35 eventos no clone restaurado para cruzar IDs originais, unidade e empresa historica. Nao ampliar grants na HML, nao inferir regra vigente de uso passado, nao repetir ensaio de staging. Validar destino canonico antes de qualquer gate.

## CPA3: ensaio em escala do historico de precos (2026-11-26)

- Recibo privado `erp344-reader-20261125T165731Z/price-history-pg-rehearsal.private.json`, SHA-256 `c91b5725d48133301750a689fd6c07e186cd7ac656a999c0a10e4c58c36e43e5`. Prova de staging descartavel, nao contrato canonico nem ACL da fonte de ensaio. Ainda comprovar produto, unidade, escopo e destino do historico; nenhum preco vigente, deploy, escrita ou gate concedido.

## CPA3: manifesto candidato de historico de precos (2026-11-26)

- Reusar `erp344-reader-20261125T165731Z/price-history-candidate.private.ndjson`, SHA-256 `1b2975a3f4e6745995eb2a5484934ea657dafa4f07b5d0b1f46c2abdd554e5f6`. Testar em clone com checkpoints e reversao apenas como historico; confirmar semantica nativa, escopo e destino canonico. Nao ativar preco nem apagar os eventos excluidos; fonte integral continua preservada.

## CPA3: historico de precos extraido na VPS privada (2026-11-26)

- Reusar `erp344-reader-20261125T165731Z/price-adjustment-export.private.ndjson`, SHA-256 `ff82826a94ab3c16b039a30dc392a8c952cd19d577f1b36ae7cd992d4e86ea9c`. Conferir cadeia e semantica dos dois tipos, conciliar historico por chave composta e manter os 394 em revisao. O pareamento do item no legado nao comprova Produto/empresa na HML. Nao repetir extracao.

## CPA3: primeira conferencia diferencial HD e VPS (2026-11-26)

- Pular os quatro conjuntos ja conciliados: 03_EXPORT_STAGING e os diretorios LEGADO-SQL-EXTRACT-20261009T145158Z, MATERIAIS-CLASSES-20261009T160500Z e MATERIAIS-DEPENDENCIAS-20261009T155000Z sob 03_STAGING. Ampliar o diferencial para os artefatos necessarios ainda nao cobertos. Prosseguir com gate de Fornecedores e extrato historico de Precos; validar Cadastros sob demanda em navegador, sem confundir os testes focados com a HML.

## CPA3: retomada integrada e primeira versao geral (2026-11-26)

- Executar a secao de 26/11 em PLANO_GO_LIVE.md. Agora: inventario diferencial da primeira copia do HD e indices privados da VPS; transferir somente faltantes verificados. Em paralelo, reproduzir Cadastros na candidata e na HML sem listagem antes do clique; aproveitar os testes existentes. Obras permanece sem vinculo comprovado; preparar historico de Precos e fechar gate dos Fornecedores sem reaplicar lotes ja conciliados.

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

## CPA3: proxima prova nativa de Obras (2026-11-26)

- A normalizacao de espacos finais recuperou 238 de 431 transicoes do mesmo tipo; nao prova a semantica dos 8 tipos nem resolve as 193 divergencias restantes.
- Buscar export nativo ou dicionario de `TIPOALTERACAO` e vinculo oficial de Obra com Empresa ou Grupo. So depois revalidar as chaves candidatas e ensaiar o conjunto apto em clone. Nao usar nome da base, ordem da lista ou proximidade textual como prova.
- Usar o recibo privado do STATUS; nao repetir o leitor malsucedido ou publicar dados de origem.

## CPA3: prova por proposta, pedido e nota (2026-11-26)

- No leitor isolado, priorizar as colunas de chave de `PropostaComercial` (empresa, cliente, item de obra, pedido), `PedidoVenda` e `NotaFiscalSaidas` (cliente, pedido, obra e codigo de obra). Examinar tipos, nulidade, cardinalidade e chaves nativas antes de exportar; mapear o identificador de empresa por fonte oficial, nao pelo nome da base.
- Cruzar separadamente cada campo candidato com a chave mestre de Obras, sem coercao que descarte precisao. Isolar ambiguidades, itens sem sequencia comprovada e obras usadas por mais de uma empresa. Uso comercial e propriedade do cadastro sao provas distintas.

## CPA3: retomar as chaves comerciais na EMP03 (2026-11-26)

- Pular a copia EMP05 ja aferida: as tres fontes candidatas estavam vazias. Validar o pacote privado `supplier-provenance-emp03/emp03.tar.gz`, capacidade e integridade; restaurar apenas em leitor isolado e medir as tres tabelas antes de exportar chaves.

## CPA3: retomar os pares comerciais de Obras da EMP03 (2026-11-26)

- Reusar `keys.private.psv` e `comparison.private.json` no diretorio privado `obra-emp03.ZaaNbi` sob a area de recuperacao. Nao reabrir EMP03 apenas para repetir estas contagens.
- Cruzar os pares unicos com o indice existente de clientes destino e a chave mestre completa. Provar a identidade comercial da empresa por identificador nativo e verificar uso cruzado em outras EMP. Manter separados uso em nota/pedido, titularidade da obra e aptidao de entrega. Nao autorizar escrita por correspondencia numerica.

## CPA3: retomar a conciliacao das Obras da EMP03 (2026-11-26)

- Reusar `review-crosscheck.private.json` em `obra-emp03.ZaaNbi`, SHA-256 `1bcb0f56cda6124982a26adb78379fb99b442428e6075605d624d44223c905b9`. Nao repetir a extracao da EMP03.
- Conferir as 6.244 chaves ausentes contra um indice atual por cliente e chave nativa; nao presumir cliente ausente nem reaplicar entregas existentes. Provar empresa por identificador oficial e distinguir titularidade de uso comercial antes do ensaio.

## CPA3: cobertura viva de clientes das Obras da EMP03 (2026-11-26)

- Reusar os recibos privados live-client-coverage e live-review-coverage em obra-emp03.ZaaNbi (SHA-256 do ultimo: 137602f3ce2ea00ff1becc2ab5036ed66e94d6d9cd0c73a726161c1b6617c8aa). Priorizar a validacao da empresa e dos campos de entrega da obra com mestre ativo. Nas 6.243 restantes, classificar revisao versus historico e manter o gate de cadastro mestre. Nao reextrair EMP03.

## CPA3: estados dos clientes e completude da Obra candidata (2026-11-26)

- Recibo privado `obra-emp03.ZaaNbi/live-review-states.private.json`, SHA-256 `6b3be5f3c186eba0fc65769808dcd7a8088b8ada29b4dbd4b90df8d1a2f57764`. Reusar a chave privada da candidata para procurar numero e pais em fonte nativa e provar titularidade ou regra de Grupo. Manter as 6.033 em revisao e as 210 historicas fora da carga operacional; nao repetir a consulta nem promover clientes da fila.

## CPA3: verificacao de local da Obra candidata (2026-11-26)

- Recibo privado `obra-emp03.ZaaNbi/candidate-location-check.private.json` SHA-256 `ed5135f76e8a7958e94f618d19bef956d2c63616223fda84f0f1ba42ad0485ac`. Buscar comprovante nativo de entrega ou regra oficial de escopo. O mapa Base44 conferido liga empresas Base44/HML e nao prova o escopo da Obra TID. Nao promover pelo texto do logradouro ou pelo uso comercial.

## CPA3: uso comercial de Obras por empresa na EMP03 (2026-11-26)

- Recibo privado `obra-emp03.ZaaNbi/commercial-company-coverage-v2.private.txt`, SHA-256 `6301456499da41dbe863e3900f5d06391306cd584a631624478fd0a6b3a95f18`. Aguardar a prontidao da base ObraEvidence, nao apenas do servidor, se precisar reabrir. Buscar cadastro/regra nativa de titularidade ou de compartilhamento; nao atribuir pelo primeiro pedido, pela nota ou pelo nome da base.

## CPA3: chave nativa e escopo fisico de Obras (2026-11-26)

- Recibo privado `erp344-reader-20261125T165731Z/obra-native-scope-metadata.private.txt`, SHA-256 `9fcb08d0697ec51b9203c37e009b1dbbb1569f0e15c682e5cc122df73b89de2a`. Reavaliar os ajustes pela PK cliente/item; comparar SEQUENCIA separadamente, sem tomar ausencia de match triplo como falta da Obra ou usar a sequencia do evento como ID da Obra. A regra de Grupo deve ser comprovada no aplicativo ou em documentacao oficial.

## CPA3: chave do ajuste e cobertura por cliente e item (2026-11-26)

- Recibos privados `obra-adjustment-native-key.private.txt` (3731b35a) e `obra-adjustment-pk-coverage.private.json` (a8e724b8) no pacote `erp344-reader-20261125T165731Z`. Priorizar os 1.536 vinculados para validar ordem e tipos; procurar os 1.029 pares ausentes em snapshots anteriores. Preservar a sequencia nativa do evento, distinta da sequencia da Obra. Nao aplicar sem prova de escopo e gate.

## CPA3: snapshots e continuidade dos ajustes vinculados (2026-11-26)

- Recibo privado `erp344-reader-20261125T165731Z/obra-adjustment-historical-coverage.private.json`, SHA-256 `060825f0fce33c6cdb164b9788ec2636cfc3910ab8d3f822d2ae8f94531e6d40`. Nao repetir a extracao dos dois pares EXETPS ja contrastados. Buscar snapshot de cobertura diferente ou export de itens historicos para os 1.029 pares; para os vinculados, buscar dicionario oficial dos oito tipos antes do ensaio.

## CPA3: campos candidatos dos ajustes de Obras (2026-11-26)

- Recibos privados no pacote `erp344-reader-20261125T165731Z`: `obra-adjustment-field-hypotheses.private.json` (157c1147) e `obra-adjustment-field-numeric-check.private.json` (f432d54d). Confirmar os seis tipos candidatos com amostra nativa ou regra oficial e isolar os dois sem mapa. Preservar a representacao original e nao aplicar historico como mudanca cadastral. Nenhuma escrita.

## CPA3: ajustes compostos de cidade/UF e regiao (2026-11-26)

- Recibos privados `obra-adjustment-city-uf.private.json` (fbee459b) e `obra-adjustment-region-candidate.private.txt` (a170d804) no pacote `erp344-reader-20261125T165731Z`. Sete tipos tem correspondencia forte de campo; o oitavo possui evidencia unica e duplicidade de cadastro. Nao converter regiao automaticamente. Manter semantica oficial, escopo de Grupo/Empresa e gate de escrita separados.

## CPA3: manifesto candidato do historico de Obras (2026-11-26)

- Reusar `obra-adjustment-history-rehearsal.private.ndjson` (2a9c9d8f) e recibos privados no pacote `erp344-reader-20261125T165731Z`; recibo de replay offline 4a5d3feb. A migration 012 contem Obras, vinculos de empresa e locais, sem destino especifico para este historico no recorte conferido. Verificar staging canonico antes de propor delta minimo. Ensaiar somente em clone, sem reescrever cadastro ou forjar auditoria operacional.

## CPA3: ensaio PostgreSQL do historico de Obras (2026-11-26)

- Recibo privado `obra-adjustment-history-pg-staging.private.json`, SHA-256 `c7e2a2d3f482aeb68c5e83869e63bd4e203b80abbb4bed83f81c655ac9a82136`. Staging descartavel valida mecanismo SQL, nao o importador canonico, a reversao de lotes confirmados, nem ACL da fonte (insumo exclusivo do ensaio). `staging-persistence.mjs` atual e especifico de Cliente. Proximo: avaliar contrato canonico de historico/ledger com escopo comprovado, sem usar auditoria como destino de eventos antigos.

## CPA3: reversao pos-commit do historico de Obras (2026-11-26)

- Recibo privado `obra-adjustment-history-pg-reversal.private.json`, SHA-256 `89bf0e22af7116a6bb3459fed10530c7bcc6fa0db43cdfa975fca4233b9a0c66`. `legacy_client_review` e `legacy_supplier_settlement_history` sao especificos de outros dominios; reusar o padrao, nao as tabelas. Prova SQL descartavel, nao contrato canonico. Falta comprovar escopo de Obras e validar destino/minimo delta em clone restaurado antes de qualquer gate.

## CPA3: migration canonica de Obras em backup restaurado (2026-11-26)

- Recibos privados em obra012-rehearsal.gT9epo (baseline 9f2647d1, migration 16639b6f, rollback 00214e5c). Para repetir, usar volume descartavel em disco; tmpfs de 640 MiB falhou em audit_logs. Usar somente roles NOLOGIN derivadas dos nomes do backup quando restaurar sem ACLs. Proximo: ensaiar ACL minima e vinculos ClienteEmpresa/ClienteLocal no clone; definir e validar destino historico sem usar auditoria como fonte.

## CPA3: ACL e integridade dos vinculos canonicos de Obras (2026-11-26)

- Recibo privado `obra012-acl.D2Fz1h/acl.private.txt`, SHA-256 `a1f108211a93eb0aca5159ad63cfb7b825a2f19471e63076372dfdd707798a74`. Papel generico nao herda RLS de clientes; usar identidade nominal da aplicacao NOLOGIN no clone. Policies do ensaio cobrem Grupo, nao validam empresa/perfil/app completos. Buscar fonte oficial para ClienteEmpresa e escopo de Obras antes de incluir vinculos reais ou historico. Nao fabricar vinculos/ativar locais.

## CPA3: fontes nativas de ClienteEmpresa (2026-11-26)

- Recibo privado `erp344-reader-20261125T165731Z/cliente-empresa-native-coverage.private.txt`, SHA-256 `cbbefcb66f163d0e1590899a79e9ea9fe8aa3df3ef4c99ce453a828aa99e2c95`. Nao inferir ClienteEmpresa por CODIGOGRUPO nem parametros de credito. Procurar export especifico de vinculos ou regra nativa de acesso; propostas, notas, cheques e conta corrente demonstram contexto de operacao e nao substituem o cadastro. Reusar ClienteEmpresaOperations quando houver fonte e gate.

## CPA3: cobertura Base44 de vinculos ClienteEmpresa (2026-11-26)

- Recibo privado `obra-emp03.ZaaNbi/base44-client-link-coverage.private.json`, SHA-256 `e616c376db51abcf81c6cca343d6d92e5f0205210ecefef86cc680af992a637c`. Pacotes Base44 conferidos nao contem export ClienteEmpresa. Nao usar campos divergentes nem extrapolar a visibilidade de um registro. Para destravar, falta export nativo ou regra oficial de ClienteEmpresa e de Obra; manter a fila e evitar consultas ja encerradas.

## CPA3: vigencia candidata e chaves dos precos do legado (2026-11-26)

- Recibo privado `erp344-reader-20261118T170353Z/catalog-native-r2/price-validity-clarion-candidate.private.json`, SHA-256 `2c4731a2bd6543478af54209a9452ffd2dfeb1471a785efb52ae3121f3efdd55`. Confirmar DATAINICIAL/DATAFINAL em tela/export nativo antes de converter; verificar tabela por Empresa e o mapa de Produto/unidade. Zero/nulo de promocao permanece sem vigencia. Sobreposicao entre tabelas nao prova colisao na chave do destino.

## CPA3: fontes nativas independentes de vigencia de Precos (2026-11-26)

- Recibos privados `price-native-date-evidence.private.txt` (64887cca, pacote EXETPS) e `price-commercial-date-evidence.private.txt` (bd99cb7a, obra-emp03.ZaaNbi). Nao repetir esses comparativos. Buscar tela/relatorio do legado com datas de cabecalho e regra atual por empresa. Avaliar 48.866 ajustes de itens como historico separado, sem presumir vigente.

## CPA3: aceite autenticado de Cadastros r2 (2026-11-26)

- HML serve `a470accb` r2. Na mesma aba apos login com a conta existente: CPA e 3Z, menu Cadastros sem entidade aberta, inspecionar requisicoes antes do clique, abrir Clientes e Produtos, buscar codigo/nome, paginar e reabrir. Nao salvar. Se falhar a publicacao, parar runtime novo e reativar os dois containers preservados `-rollback-a305a143-r2`, conferir meta, HTML, readiness e login. Nao restaurar o banco para rollback de runtime.
- Provas privadas na janela `cadastros-r2.nP2EvD`; backup fresco tambem no HD externo com ACK. Dashboard segue no checkout remoto `dashboard-integracao.7url9e`, separado da HML servida.

## CPA3: retorno a305a143 e bloqueio de contexto

- A HML voltou a `a305a143` apos aceite negativo; nao republicar a470accb r2 antes de explicar o bloqueio tambem reproduzido na versao anterior. Revisar resposta de validacao de empresa na sessao real, sem expor token nem ampliar permissao. Depois repetir CPA/3Z, Clientes/Produtos e prova de rede. O r2 esta parado e preservado; banco e backup nao foram restaurados sobre a HML.
- Dashboard separado em `dashboard-integracao.7url9e`: cabecalho e validacao da contagem em WIP; 18 testes focados remotos passaram. Proximo recorte: contagem oficial e estado indisponivel na interface.

## CPA3: retomar validacao da correcao de cota

- Correcoes de sessao e Dashboard devem permanecer em lotes separados. `dashboard-integracao.7url9e` guarda o WIP remoto e logs privados; Chrome da VPS depende de bibliotecas privadas e recusa iniciar como root com sandbox. WSL existente esta no C: (nao usar para esta rodada). Revalidar em executor privado com Chrome protegido e dependencias do servidor, fechar suite, CI e candidata completa; nova publicacao exige autorizacao associada ao pacote exato.

## CPA3: sessao validada com Chrome protegido

- Runner privado remoto `/var/tmp/erp-chrome-private.0xUBFx`: Chrome com sandbox e usuario sem privilegios, log `full.log` com 3.051/3.051. Este pacote precisa de CI exata e build canonico fora da VPS compartilhada; `package-hml-runtime.mjs` bloqueia esse host. Imagem oficial Ubuntu verificada no D:, sem iniciar WSL nem mudar configuracao global de swap. Sem deploy.

## CPA3: Dashboard com totais de Clientes e Produtos

- Lote separado de Cadastros: reaproveita contagem oficial, filtro por contexto, rota, atalhos e protecao existente. Depois da CI exata, testar comparacao com Cadastros em Grupo/CPA/3Z e acesso negado. Indicadores de operacoes e pacote completo ficam pendentes. Nenhum deploy; HML a305a143 e pacote de sessao c2dcf435 continuam independentes.

## CPA3: proxima publicacao de Cadastros (2026-11-27)

- Empacotar `c2dcf435` na branch `codex/cadastros-hml-c2dcf435` em executor privado; CI 45882138846 verde. VM do D: aguarda inicio autorizado. Backup agendado `hml-20261127T063010Z-5a0c4d7b` ja tem copia externa e ACK; nao repetir transferencia. Revalidar estado e backup antes da janela de deploy. HML continua `a305a143`.

## CPA3: proximo gate de historico de precos (2026-11-27)

- Reusar prova sintetica de consolidacao por lista autorizada. Na candidata, a lista precisa vir da autorizacao no servidor por requisicao, nunca do navegador; repetir o contrato com ACL efetiva no clone e reconciliar os oito eventos legados separadamente. Precos vigentes e HML intocados.

## CPA3: proximo export do ERP Integra (2026-11-27)

- Conector Base44 confirmou count e v2/list com cursor. Recorte privado `base44-export-20261127/fornecedor-identity.private.json`: 4/4 visiveis, duas paginas, nao repetir. Proximo: projetar IDs, codigo/unidade/grupo/setor/empresa e estado dos Produtos; paginar e reconciliar com os 273 sem duplicar. Excluir Clientes e manter os 789 do legado separados. Totais visiveis nao provam cobertura fora do acesso atual.

## CPA3: continuar catalogo Base44 por vinculo (2026-11-27)

- Consultar `base44-export-20261127/produto-identity.private.json` e `produto-reconciliation-v2.private.json`. Nao reexportar os 871 nem repetir os 273. Priorizar os 221 com referencias presentes: reconciliar entidades relacionadas por ID original e codigo, Empresa autorizada e unidade canonica; separar 323 sem atribuicao de Empresa sem presumir vinculo. Contagens de pendencias nao sao mutuamente exclusivas. Sem escrita antes de clone, manifesto e aprovacao especifica. Clientes fora do export.

## CPA3: lacuna de GrupoProduto e Setor no Base44 (2026-11-27)

- Nao repetir a exportacao dos 871 ou das quatro entidades referenciadas. Provas privadas em `base44-export-20261127`: `product-references.private.json`, `produto-221-reference-gates.private.json`, `produto-221-crosswalk-coverage.private.json`. Proximo: recuperar export historico/mapa oficial dos 55 IDs de GrupoProduto e nove de Setor ausentes; validar os 92 candidatos de Setor e os 87 Produtos do preflight anterior sem inferir por nome/codigo. Nenhum dos 221 apto a carga nesta prova.

## CPA3: nao repetir busca de Setores e Grupos na lixeira (2026-11-27)

- `base44-export-20261127/produto-221-historical-ids.private.json` fixa os 151 Produtos com Setor historico, Grupo e Empresa coincidentes na origem. Manter outros 70 em revisao de escopo. Proximo: buscar outro snapshot nativo para os 55 IDs GrupoProduto; o CSV de recuperacao e a lixeira ja foram conferidos. Validar estado e ACL no clone apos o vinculo de Grupo; nenhuma escrita autorizada por esta prova.

## CPA3: retomar crosswalk historico dos Grupos (2026-11-27)

- `base44-export-20261127/produto-221-native-may-snapshots.private.json` e `produto-221-native-may-target-coverage.private.json`: priorizar os 43 com Grupo e Setor historicos ativos e escopo Setor comprovado. Validar em clone o mapa ID historico -> ID conciliado de Grupo com Grupo/Empresa, estado e procedencia; codigo literal unico sozinho nao aprova identidade. 83 dos 221 ainda sem ID Grupo historico no acervo consultado. Nao repetir export nem gravar na HML.

## CPA3: recorte de 43 Produtos em revisao (2026-11-27)

- `base44-export-20261127/produto-43-group-comparison.private.json`: os cinco GruposProduto do destino candidato estao inativos na origem atual e no pacote aplicado. Nao repetir o ensaio do mesmo recorte ou propor ativacao automatica; exigir fonte de uma classificacao ativa correta ou regra explicita para preservacao historica separada. Prosseguir por recortes independentes.

## CPA3: preservar os 13 Centros conciliados (2026-11-27)

- Recibos em `base44-export-20261127`: `centro-custo-reconciliation.private.json`, `conta-3-1-01-centros-source-proof.private.json`. Nao repetir importacao; o 14o nao tem Empresa comprovada. Para a venda da CPA, buscar documento/rateio nativo, nao usar CC011 por disponibilidade nominal nem a conta de Grupo como regra autonoma de Empresa.

## CPA3: proximo passo do Plano de Contas (2026-11-27)

- Export e conciliacao em `base44-export-20261127/plano-de-contas-identity.private.json` e `plano-de-contas-reconciliation-v2.private.json`. Nao repetir export nem misturar `codigo` sequencial com `codigo_conta` contabil. Reusar os 21 do preflight para ensaio de arvore fechada conforme contrato; preservar quatro pais ausentes em revisao e exigir parametrizacao comprovada antes de usar contas de Grupo em venda por Empresa. CC011 continua fora.

## CPA3: preservar arvore historica sem parametrizar empresa (2026-11-27)

- `base44-export-20261127/plano-21-tree-rehearsal.private.json` confirma arvore fechada, reexecucao idempotente e bloqueios no staging. Nao repetir como se validasse o financeiro real: a API de Pedido exige plano da Empresa responsavel. Proximo: confirmar documento/rateio nativo e parametrizacao por Empresa antes de ensaiar a venda real; CC011 permanece fora.

## CPA3: prova pendente para centro da venda da CPA (2026-11-27)

- Nao repetir os seis titulos visiveis do Base44: `base44-export-20261127/receivables-center-and-plan-coverage.private.json` confirma ausencia dos tres vinculos no recorte. A copia isolada EMP05 tambem retornou zero linhas nas duas tabelas de rateio. Nao repetir nesse snapshot nem o ensaio tecnico da CPA ja registrado. Buscar export ou parametrizacao nativa que vincule a venda ao centro e a Empresa por ID. CC011 segue fora.

