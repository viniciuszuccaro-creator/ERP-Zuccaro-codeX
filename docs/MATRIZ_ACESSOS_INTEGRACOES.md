# Acessos e integrações do ERP

Inventário sanitizado sobre `2de2bbc1`. CPA corresponde à EMP01, Grupo CPA à EMP03 e 3Z à EMP02 no legado. Vínculo operacional por Empresa deve vir da fonte aprovada. Cadastro na Central, configuração no cofre e operação comprovada são evidências distintas.

**Estados** — Ativa indica operação demonstrada no escopo descrito. Em teste indica implementação ou piloto com aceite pendente. Simulada indica prova com transporte ou dados sintéticos. Planejada indica fluxo proposto. Pendente indica falta de comprovação de fornecedor, conta ou acesso. As referências `HML/…` e `PROD/…` abaixo são categorias lógicas para localizar ou provisionar itens no cofre privado. A existência de cada item precisa de confirmação pelo custodiante.

## Primeira carga e operação

| Serviço e estado | Fornecedor, ambiente e escopo | Operação, executor e ferramenta | Permissão e referência de cofre | Aceite e evidência |
|---|---|---|---|---|
| GitHub — ativa | GitHub, repositório ERP, desenvolvimento | Nuvem lê e publica branches próprias por Git HTTPS e `gh`. Cursor e Antigravity recebem repo e branch do recorte | Leitura de conteúdo, PRs e checks. Escrita de conteúdo na branch de trabalho e comentários quando atribuídos. Identidade GitHub de cada executor | Nuvem comprovou leitura da integração, PRs e checks. Para cada colaborador, testar leitura do HEAD e push na branch atribuída antes de registrar liberação |
| Actions e artefatos — ativa | GitHub Actions, integração e candidatos HML | CI e empacotamento canônico. Nuvem verifica run, manifesto e hashes. HD baixa o pacote aprovado | Actions e artefatos em leitura. Publicação de runtime pelo workflow vigente, escopo `HML/runtime` | Conferir SHA exato de API/web, sucesso dos checks e hash após download. HD tem cópia verificada do artefato 17041457605. A origem no Actions agora retorna 404 para o HD |
| Cloud — ativa | Codex Cloud, desenvolvimento e ensaio sintético | Nuvem usa terminal, Git, Node, PostgreSQL de teste e Chrome | Sessão de desenvolvimento. Nenhuma identidade de infraestrutura externa observada no status Cloud | Status conectado e leitura do GitHub comprovada. Medir disco antes de build ou clone com serviços |
| Hostinger — ativa para leitura em TESTE | Painel do provedor da VPS, TESTE e Final em escopos próprios | HD leu backups do provedor e estado do Docker Compose pelo MCP autenticado. Operações de escrita seguem com gate próprio | Operador de infraestrutura, `HML/hostinger` e `PROD/hostinger` | Recibo 7892267387 confirma leitura em TESTE. Acesso à VPS Final ainda pendente |
| VPS TESTE — versão servida e staging verificados | Hostinger, homologação | HD faz precheck, instala, carrega e restaura por SSH com identidade operacional. Nuvem acompanha CI e recibos | SSH e privilégios específicos do procedimento, `HML/ssh`, `HML/runtime`, `HML/backup` | API/web, `/ready`, versão, pico de espaço, proteção e retorno. HTTP 200 e SHA `283178ab0` confirmados. O HD conferiu `aabbdf09` via SFTP no staging. A troca aguarda entrega do executor aprovado, capacidade dos volumes, restauração isolada e retorno no destino. |
| VPS Final — pendente para a entrega atual | Hostinger, produção | HD promove o mesmo pacote e confere o retorno depois do aceite do proprietário | `PROD/ssh`, `PROD/runtime`, `PROD/backup`; aprovação de promoção | Aceite explícito em TESTE, hash idêntico e prova de saúde e versão no destino |
| Drive e HD — ativa para guarda | Google Drive privado e mídia do HD; CPA, Grupo CPA e acervo EXETPS | HD grava cifrado e lê de volta via Drive/Rclone. HD restaura em executor isolado | Escrita restrita na pasta de guarda, leitura de retorno e custódia da chave, `HML/guarda-legado` | Três objetos cifrados com leitura integral e hash de retorno comprovados. Restauração SQL ainda pendente |
| SCI / SQL / TPS — em teste | SCI e fontes SQL/TPS do legado; CPA/Grupo CPA prioritários, 3Z no inventário | HD usa exportação nativa ou leitor compatível e restaura cópia isolada. Nuvem prepara prévia com dados sintéticos | Leitura da origem e escrita apenas no clone ou lote autorizado, `HML/legado-origem` | SQLCMD disponível no executor HD, instância isolada parada. Provar restauração e corte, conciliar empresa, título, parcela, baixa, estorno e saldo. Para carga HML, anexar prévia, proteção fresca e decisão própria |

## Paridade do ERP Integra

Referência fixada em [Base44 ERP Integra `7f35614e`](https://github.com/viniciuszuccaro-creator/erp-integra-novo/tree/7f35614ed1e20b4b757164d614534a8ed7e039b4). A situação abaixo vem do registro de rotas e componentes nos repositórios. O aceite visual e por perfil depende de sessão autorizada.

### Evidência por ambiente

A árvore de `7f35614e` contém as páginas Cadastros, Dashboard e Comercial. A integração HML `ebf04731e` contém os equivalentes abaixo. Na VPS TESTE, o `/ready` confirma `283178ab0`. A abertura autenticada por perfil e Empresa continua pendente de recibo. O TAR `aabbdf09` está no staging e `f8a9f135` tem artefato oficial conferido para outra janela. O [recibo do HD](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8120669070) confirma a versão servida e mantém pendente a troca.

| Menu e rota | Leitura e escopo na HML | Gravação e histórico | Aceite funcional na VPS TESTE |
| --- | --- | --- | --- |
| Cadastros Gerais · `/Cadastros` | `Cadastros.visualizar`, Empresa e Grupo selecionados. A aba de apps externos tem permissão própria. | Preservar os contratos HTTP ativos de Fornecedores e Tabelas de Preço. Conferir alterações permitidas, auditoria e releitura no mesmo contexto. | Abrir as abas com perfil autorizado e restrito. Validar busca, edição autorizada e troca de Empresa sem reaproveitar dados do contexto anterior. |
| Dashboard · `/Dashboard` | Indicadores e resumo oficial de pedidos por período, Empresa e perfil. | Conferir o histórico no relatório de origem com os mesmos filtros. | Validar o valor e o destino de cada KPI, incluindo erro, amostra parcial e zero confirmado. Reavaliar #1053 e #921 sobre a base vigente antes da composição. |
| Comercial 360 · `/Comercial` | `CentralVendas360Shell`, com módulos filtrados pelas permissões de Comercial e contexto da Empresa. | Validar gravação e histórico de cada transição nos serviços oficiais. Conferir estorno e trilha de auditoria. | Percorrer Cliente → Orçamento → Pedido → Estoque ou Produção → Expedição → Financeiro. Repetir com troca de contexto e perfil restrito. |


| Módulo | Rota e perfil | Fonte | Situação no Base44 | Equivalente no ERP | Lacuna, teste e responsável |
| --- | --- | --- | --- | --- | --- |
| Cadastros Gerais | `/Cadastros`, perfil com leitura de Cadastros | Catálogo e serviços oficiais por contexto | Rota e entrada de menu presentes | `Cadastros` com seleção contextual | Nuvem compara navegação, ordem, densidade, filtros, responsividade e módulos em azul-claro. HD repete por Empresa, Grupo e perfil restrito, incluindo troca de página após 401/403. |
| Dashboard | `/Dashboard` e entrada `/`, perfil com leitura de Dashboard | APIs oficiais do indicador e do relatório | Rota e entrada de menu presentes | `Dashboard` e relatórios vinculados | Nuvem registra cada KPI com nome, fórmula, fonte, período, Empresa, valor e destino do clique. HD verifica o mesmo filtro no relatório, zero confirmado e indisponibilidade. |
| Comercial 360 | `/Comercial`, seção Central de Vendas e permissão Comercial | APIs oficiais de orçamento, pedido, estoque, faturamento, financeiro e entrega | Rota comercial presente | `CentralVendas360Shell` dentro de Comercial | Nuvem valida a cadeia completa, inadimplência, troca de Empresa e perfil restrito. HD homologa com a composição publicada. Integrar atalhos equivalentes na entrada canônica e testar links existentes. |
| Documentação | `/Documentacao` na referência, módulo Sistema | Conteúdo técnico e permissões do Sistema | Rota e menu presentes | Entrada retirada por decisão do proprietário | Nuvem verifica destinos de links legítimos e mantém a retirada até decisão específica sobre reativação. |
| EmpresaOnboarding | `/EmpresaOnboarding`, fluxo técnico de primeira Empresa | Contexto do usuário e cadastro oficial | Rota explícita em `src/App.jsx`, fora do seletor de Empresa | Fluxo candidato da #1116. Página ausente da integração consultada | Nuvem confirma entrada autorizada, perfil sem Empresa e vínculo pós-criação. Reenvio precisa de contraprova; a rota técnica depende de aceitação explícita. |
| OAuthConsent | `/oauth/consent`, fluxo técnico de consentimento | Provedor OAuth, identidade, cliente, escopos e callback | Rota explícita em `src/App.jsx`. A página trata sessão ausente e preserva o retorno do fluxo | Fluxo candidato da #1116. Página ausente da integração consultada | Nuvem comprova rota, sessão expirada, redirecionamento, recusa e escopos concedidos. HD verifica com cliente autorizado. |

## Identidades recorrentes e evidência por executor

As referências de cofre abaixo são rótulos de escopo da matriz. A confirmação da credencial e a custódia ficam com o operador responsável. O acesso de uma identidade não comprova o de outra.

| Serviço e recurso | Identidade e operação recorrente | Evidência e condição |
| --- | --- | --- |
| GitHub / Actions, repositório ERP | Nuvem pela sessão autorizada do proprietário (`User:251593534` observado por API), para ler fila/checks e integrar branches revisadas. Cursor `Bot:206951365` para o recorte comprovado em sessão. Antigravity usa identidade própria na branch atribuída. HD lê fila e baixa o ZIP aprovado por GitHub autenticado. | Nuvem revalidou API, Actions e digest. HD comprovou download no recibo [7922553455](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7922553455). Identidade independente de Antigravity e nova identidade da coordenação pendem de prova. Credencial GitHub por executor; referência de runtime `HML/runtime`. |
| Drive, pasta privada HML | HD faz guarda e leitura de retorno conforme `HML/guarda-legado`. Nuvem repassa roteiro na pasta HML sem mudar compartilhamento. | Roteiro lido pelo HD em [7924857004](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7924857004) e ZIP recuperado em [7924666786](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7924666786). Custódia de produção em escopo próprio a confirmar com HD. |
| Hostinger e VPS | HD autenticado no MCP de `HML/hostinger` lê estado e backup. Operador autorizado restabelece canal. Identidade do HD para `HML/ssh` confirma login, SFTP e hash, e executa prévia autorizada com `HML/runtime` e `HML/backup`. Produção exige identidade e referências `PROD/hostinger`, `PROD/ssh`, `PROD/runtime` e `PROD/backup`. | MCP em leitura comprovado pelo HD e saúde pública reconfirmada. Acesso SSH/SFTP da TESTE e acesso operacional à Final não comprovados. Nenhuma liberação por inferência do MCP. |
| SCI / SQL / TPS | Identidade de leitura da origem e operador da VM autorizada, sob `HML/legado-origem`. HD extrai e confere hashes. Nuvem usa cópia sintética no desenvolvimento e recebe somente metadados sanitizados na fila pública. | Guarda verificada; VM parada e pasta inacessível no último recibo. Falta restauração de cópia de trabalho, catálogo, variante, corte e extratos nativos. |
| Gatilho GitHub da #601 | Identidade do proprietário autenticada. Instalação do gatilho e identidade adicional têm autorização própria. Monitor HD de saúde e leitor Cursor conservam suas regras atuais. | Pedido `7893276061`: zero recibos exatos na última releitura e API de webhooks 403. Instalador deve comprovar entrega → execução → recibo único. O recibo `7923352234` é da revisão #910 e está vinculado a `7923239625`. Depois da prova do gatilho e validação autenticada da coordenação, piloto HD restrito a `/health` e `/ready`. |

## Canais e provedores

| Serviço e estado | Fornecedor, ambiente e empresa | Operação, executor e superfície | Permissão e referência de cofre | Aceite e dependência |
|---|---|---|---|---|
| Base44 — ativa como referência histórica | Base44, projeto histórico, escopo de publicação a comprovar | Nuvem lê publicação e revisões com conector ou sessão autorizada | Leitor da aplicação, `dev/base44` | Confirmar publicação V22.1 e revisão `5f8083af`; listar módulos e escopos. Clientes permanecem fora da importação Base44 |
| ERP Integra — pendente | Sistema de referência histórica, fornecedor e conta atuais a confirmar | Nuvem cruza inventário de capacidades e evidências do repositório | Leitor autorizado, `dev/erp-integra` se houver conta | Identificar versão/ambiente e comprovar acesso a uma função de referência |
| NF-e, SEFAZ e eNotas — em teste | SEFAZ/A1 e eNotas candidato, HML por CNPJ autorizado | Fiscal aprova, HD configura, Nuvem valida emissão e consulta pelo contrato oficial | Emissão fiscal segregada, `HML/fiscal` e `PROD/fiscal` | Responsável fiscal libera conta, certificado HML e cenário CBS/IBS. Conferir autorização, XML, retorno e auditoria sem efeito fiscal real |
| Boletos e pagamentos — em teste | Asaas/Juno no contrato Site, provedor real a confirmar, por Empresa | Financeiro aprova, HD configura, Nuvem testa API e webhook | Criar/consultar/cancelar no sandbox, `HML/boletos` e `PROD/boletos` | Emissão e baixa controladas, webhook firmado, duplicata recusada e saldo conciliado |
| Bancos/Open Banking — planejada | Banco/agregador a confirmar por Empresa, Central marca desenvolvimento | Financeiro autoriza consentimento, HD configura API de leitura | Consentimento de extrato, `HML/bancos` e `PROD/bancos` | Provar consentimento válido, extrato e conciliação sem débito |
| WhatsApp — simulada | WhatsApp Business, BSP e conta a confirmar por Empresa | Comercial aprova, HD configura provedor, Nuvem testa Hub com transporte simulado | Identidade do canal, template e destinatário autorizados, `HML/whatsapp` e `PROD/whatsapp` | Provar rascunho, aprovação, envio sandbox, callback, revogação e troca de Empresa |
| GoTo — pendente | GoTo, conta e Empresa a confirmar | Responsável de telefonia libera OAuth/API se disponível | Menor escopo de integração, `HML/goto` e `PROD/goto` | Comprovar conta e evento sintético autorizado |
| E-mail — pendente | SMTP/serviço de e-mail a confirmar por Empresa | Responsável de comunicação libera caixa sandbox, HD configura SMTP/API | Remetente e destino de teste, `HML/email` e `PROD/email` | Entrega de teste, auditoria e tratamento de falha |
| Mapas — em teste | Google Maps referenciado na tela, projeto/billing a confirmar | Logística libera projeto, Nuvem valida geocodificação/rota | Chave limitada por API/origem, `HML/mapas` e `PROD/mapas` | Endereço sintético, rota e erro de quota ou acesso |
| Transportadoras — pendente para conector externo | Cadastro interno comprovado em código, transportadora/API por Empresa a confirmar | Logística valida cadastro e cotação. HD provisiona conector se houver | Leitura de cotação/rastreio, `HML/transportadora` e `PROD/transportadora` | Cotação, rastreio e vínculo Empresa/Pedido; sem despacho real |
| PDV — em teste | ERP/Financeiro, operador por Empresa, adquirente a confirmar | Nuvem testa contrato do Caixa; Financeiro aprova cenário de liquidação | Sessão ERP com perfil de caixa; `HML/pdv` e `PROD/pdv` se houver adquirente | Venda sintética, fechamento, baixa única e estorno auditado |
| Marketplace — em teste | Mercado Livre, Shopee e Amazon listados na Central, contas por Empresa | E-commerce autoriza OAuth de cada canal, HD configura, Nuvem testa contrato | Escopo catálogo/pedido mínimo, `HML/marketplace` e `PROD/marketplace` | Pedido sintético, reenvio idempotente e isolamento da Empresa. Configuração listada na Central não serve como recibo |
| Site CPA — em teste | Gateway Site/ERP, CPA HML | Nuvem testa operações oficiais; HD configura identidade Site CPA | Token e assinatura por ambiente, Grupo e Empresas permitidas, `HML/site-cpa` e `PROD/site-cpa` | Health, catálogo, orçamento e auditoria com identidade real de sandbox após a prova sintética |
| App — planejada | Canal móvel, fornecedor/distribuição a confirmar | Nuvem reutiliza operações ERP autorizadas; responsável do app cadastra identidade própria | Sessão ou credencial específica e escopo mínimo, `HML/app` e `PROD/app` | Login, revogação e negação cruzada antes de liberar o canal |
| Motorista — em teste | ERP Expedição, Supabase Storage privado e ClamAV, por Empresa | HD confirma executor de clone; Nuvem valida jornada e recibo | Motorista vinculado à rota, `HML/expedicao-storage` e `PROD/expedicao-storage` | #906 tem CI aprovado. Falta confirmação e releitura da foto em clone com scanner e bloqueio entre empresas |
| IA e MCP — simulada para Copiloto, planejada para MCP | ERP Hub/Copiloto; provedor real a confirmar | Nuvem usa regras e transporte simulado; responsável de negócio aprova rascunhos | Identidade de serviço escopada, `HML/ia` e `PROD/ia`; credencial de ERP separada | Consultar fonte autorizada, gerar rascunho sem enviar, testar isolamento e aprovação humana |

## Contrato de API e piloto MCP

- Reusar o gateway existente do [Site CPA](ERP_SITE_HML_01.md) e a [consolidação de runtime](CONSOLIDACAO_SITE_CPA_ERP_RUNTIME_04.md). Cada consumidor tem identidade própria, escopo resolvido no servidor e ambiente separado. O contrato do Site lista as operações publicadas por capacidade, incluindo identidade, catálogo, orçamento, pedido, portal e entrega. O aplicativo novo exige aceite próprio.
- Aceite sintético com a mesma identidade para duas requisições. Permitir a operação explicitamente concedida na Empresa A e recusar a mesma operação na B. Cobrir token ausente, assinatura adulterada, repetição e revogação conforme o contrato. Correlacionar ator/serviço, operação, Empresa, resultado e identificador da requisição. Não persistir token, cabeçalhos de autenticação ou conteúdo privado nos recibos.
- Piloto proposto usa somente consulta de catálogo e geração de rascunho de orçamento, reaproveitando as operações e políticas do ERP. Filtrar a saída pelo perfil e pelo escopo autorizado. A ferramenta de rascunho não publica pedido, dispara mensagem ou emite cobrança. Conversão, envio, baixa, estorno, emissão fiscal, alterações de acesso e operações de infraestrutura seguem aprovação e executor próprios.
- Guardar apenas referências no repositório. Cadastrar credenciais no ambiente e no cofre da identidade correta. A separação de acesso para Cursor e Antigravity deve ser comprovada em sessão própria na branch atribuída. Para autorizações interativas, registrar provedor, conta de homologação, responsável e resultado sanitizado de consentimento.

### Superfícies versionadas e aceite

- **Site e integrações S2S.** Usar o gateway existente com versão de contrato `1`, operação explícita, identidade dedicada, assinatura, timestamp, nonce e correlação, conforme [Site CPA](ERP_SITE_HML_01.md). Começar com `siteHealth` e `siteCatalogoList`. A criação de orçamento usa as alçadas e o contrato existente, com credencial distinta por ambiente e somente para capacidades autorizadas.
- **App autenticado.** Usar a API `/api/v1` do ERP, começando por `GET /api/v1/meta`, sessão revalidada em `GET /api/v1/auth/session` e leitura paginada de `GET /api/v1/produtos` no contexto autorizado. Credencial de app própria em `HML/app` e `PROD/app`. A publicação a um consumidor novo depende de identidade e aceite em HML.
- **MCP.** Projeto inicial usa os mesmos serviços de catálogo e rascunho, com validação de escopo, RBAC, sessão e auditoria do servidor. A saída do rascunho é proposta para revisão humana; quando o serviço não tiver uma operação de rascunho comprovada, retornar somente proposta de dados para revisão, sem gravar orçamento. Capacidades de escrita comercial ou operacional exigem alçada e identidade próprias. Nenhuma rotina operacional é exposta pelo piloto.
- **Prova no SHA `c9a67d08`.** 37 testes sintéticos de Site S2S, catálogo e Obra e 4 testes HTTP de sessão passaram. Cobertura inclui revogação, escopo entre empresas e auditoria minimizada. Ainda faltam identidade real de Site/App, prova autenticada em HML e implantação do adaptador MCP. O teste do adaptador deve repetir o aceite com a mesma identidade antes/depois da revogação e demonstrar que consulta e rascunho usam as mesmas permissões.

## Homologação de vínculos multiempresa e revisão de acessos por IA

Use o [template do backend](../server/.env.example) e mantenha as duas opções
desativadas até concluir o ensaio correspondente. As opções são independentes e
exigem HML com autenticação Supabase, PostgreSQL e contexto multiempresa.

| Etapa | Evidência de aceite |
|---|---|
| Preparar um clone isolado | Aplicar a [migração candidata](../server/schema-candidates/profile_identity_multiempresa.sql) no clone e testar com as contas de banco da API e de autenticação. Confirmar que o login e os vínculos implantados anteriormente continuam funcionando. |
| Ativar provisionamento no clone | Com `ENABLE_ACCESS_MEMBERSHIP_PROVISIONING_HML=true`, validar `POST /api/v1/gestao-acessos/vinculos` em escopo de grupo. A sessão de teste precisa de `visualizar` e `criar` em Controle de Acesso. Enviar o vínculo de origem, empresa de destino, versão esperada e motivo pelos campos `sourceId`, `destinationId`, `expectedVersion` e `reason`. |
| Validar o segundo vínculo | Confirmar HTTP 201, registro de auditoria na empresa de destino e perfil com permissões vazias. Repetir a solicitação e confirmar HTTP 409 e apenas um vínculo. Testar sessão sem permissão, escopo de empresa, destino de outro grupo e versão desatualizada. Conferir troca de empresa, revogação e isolamento de consultas e exportações. |
| Validar revisão por IA em HML | Configurar `OPENAI_API_KEY` pelo gerenciador de segredos e definir `OPENAI_ACCESS_REVIEW_MODEL`. Com `ENABLE_ACCESS_REVIEW_AI_HML=true`, chamar `POST /api/v1/ia/revisao-acessos` com corpo vazio e sessão que tenha leitura em Controle de Acesso e em `IA.acessos_revisao`. Usar dados sintéticos na primeira chamada. |
| Confirmar limites da IA | Confirmar resumo e recibo `IaInvocation`. O provedor recebe apenas contagens de 30 dias. Testar recusa sem RBAC ou em empresa fora do escopo e conferir que a revisão não altera permissões. Registrar apenas SHA, ambiente e resultados sanitizados. |

Para incluir a interface no ensaio local, execute o empacotador com
`--validation --access-review` e um destino novo fora do checkout. O marcador
`accessReview` identifica o pacote de validação. A API ainda exige a configuração
de IA no backend e as permissões do operador. No inicializador restrito da VPS,
configure `accessReview` com `apiKey` e `model` no JSON privado da HML, legível
apenas pelo proprietário. O inicializador confere o SHA do pacote e limita
a conexão do adaptador a `POST https://api.openai.com/v1/responses`, com
redirecionamentos bloqueados. Omitir `accessReview` mantém a integração desligada.

### Aceite com duas empresas em HML

Use duas empresas de teste com contagens sintéticas distintas e sessões Supabase
autorizadas. Confira o SHA da API e da interface antes do ensaio.

| Cenário | Resultado esperado |
|---|---|
| Sessão com leitura de Controle de Acesso e de `IA.acessos_revisao` na empresa ativa | HTTP 200 com o resumo do recorte autorizado e `Cache-Control: no-store`. O recibo `IaInvocation` registra a conclusão na empresa e no perfil usados. |
| Sessão válida sem uma das duas permissões na própria empresa | HTTP 403 antes de acionar o provedor, sem resumo na resposta. |
| Sessão com vínculo válido apenas na primeira empresa | A segunda empresa fica indisponível para essa sessão. A sessão autorizada da segunda empresa retorna somente os indicadores dela. |
| Troca de empresa com uma revisão em andamento ou concluída | A interface cancela a solicitação anterior e limpa o resumo anterior. Somente a revisão do novo contexto pode ser exibida. |
| Revogação durante a chamada ao provedor | Em um vínculo descartável, suspenda o acesso durante a revisão. Se a suspensão ocorreu antes da verificação final, a API retorna HTTP 403 sem resumo e registra o bloqueio no contexto original. |
| Provedor indisponível | HTTP 503 com `Cache-Control: no-store` e mensagem genérica. A auditoria registra a falha. Após a recuperação, uma nova tentativa pode retornar um resumo. |

No recibo, anote o SHA, o cenário, o resultado HTTP e a referência sanitizada
de auditoria. Use rótulos para as empresas e perfis de teste. Mantenha tokens
e credenciais no canal privado.

Para interromper o piloto, desative a opção correspondente. Antes de desfazer
a migração no clone, execute o [roteiro de reversão](../server/schema-candidates/profile_identity_multiempresa_rollback.sql).
Ele interrompe a reversão se ainda existirem vínculos ou identidades incompatíveis
com o esquema anterior. Reconcilie esses registros e repita o ensaio antes de
considerar o retorno validado.

## Fontes de configuração e recibos

- [Central de Integrações](../src/components/integracoes/CentralIntegracoes.jsx), [exemplo da API](../server/.env.example), [exemplo Site CPA](../.env.site-cpa.hml.example), [workflow de runtime](../.github/workflows/erp-runtime-ci.yml) e [plano de entrega](../PLANO_GO_LIVE.md).
- [Guarda externa 3/3](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7891316225) e [precheck do clone #906](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7891390465).

- [Recibo de GitHub, Hostinger, Drive e SCI por identidade do HD](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7892267387).
