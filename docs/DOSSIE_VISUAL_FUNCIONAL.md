# Dossiê visual e funcional do ERP Zuccaro

Checkpoint Nuvem de 30/11/2026. Integração examinada em `a10733ac`.

## Índice visual

Proposta Comercial 360 de 26/10/2026, SHA `e670c1a2`, runner Cursor/Vite, dados sintéticos e ações reais bloqueadas. As capturas abaixo documentam a proposta dessa data.

![Comercial 360 no desktop](evidence/comercial360-e670c1a2/desktop.png)

![Comercial 360 no tablet](evidence/comercial360-e670c1a2/tablet.png)

![Diálogo de novo orçamento](evidence/comercial360-e670c1a2/novo-orcamento-dialog.png)

A imagem do DOCX `ERP_ZUCCARO_COMERCIAL_360.docx` foi extraída e conferida. O PNG de 1.672 × 941 px mostra a Central de Vendas 360° com rótulo V22, Grupo CPA no topo e CPA na sessão. A referência reúne menu azul, fila por etapa, busca, Cliente 360 e a divisão entre produção e revenda. SHA-256 `6dae5e5911b029bcf0cf242ccb4437e18df2c95da8a3872daeaeeb1c36622991`. Data da captura, URL, revisão e perfil ainda sem confirmação. Usar como referência visual. A imagem fica no anexo de origem.

A proposta Comercial 360 de 23/10/2026 tem duas referências anteriores: [desktop](evidence/comercial360-proposta-desktop-20261023.png) e [tablet](evidence/comercial360-proposta-tablet-20261023.png). Evidência registrada em `7615691a`, base `0409d3f7`, Codespace com dados sintéticos e aceite visual pendente. A [ficha técnica](evidence/comercial360-proposta-smoke-20261023.json) registra as dimensões e os controles do ensaio.

A PR #601 indexa quatro capturas sintéticas de 30/11/2026 no Cursor. Os links foram localizados na descrição da PR. O conteúdo desses links ainda precisa ser aberto no executor com acesso.
[Cadastros Gerais — Produtos de Revenda (Unidade, Tipo, Classificação e Indisponibilidade)](https://cursor.com/agents/bc-e6e96f5a-4a9c-4842-bd81-8741739f3cfd/artifacts?path=%2Fopt%2Fcursor%2Fartifacts%2Fcadastros-produtos-revenda-20261130.png)
[Fornecedor Importado — Código Legado com Zeros à Esquerda e Procedência](https://cursor.com/agents/bc-e6e96f5a-4a9c-4842-bd81-8741739f3cfd/artifacts?path=%2Fopt%2Fcursor%2Fartifacts%2Ffornecedor-importado-edicao-20261130.png)
[Comercial 360 — Financeiro Oficial com Modalidade e Estados Distintos](https://cursor.com/agents/bc-e6e96f5a-4a9c-4842-bd81-8741739f3cfd/artifacts?path=%2Fopt%2Fcursor%2Fartifacts%2Fcomercial360-financeiro-estados-20261130.png)
[Dashboard Executivo Base44 — Contexto Grupo CPA e Métricas Distintas](https://cursor.com/agents/bc-e6e96f5a-4a9c-4842-bd81-8741739f3cfd/artifacts?path=%2Fopt%2Fcursor%2Fartifacts%2Fdashboard-contexto-metricas-20261130.png)

Faltam capturas identificadas da versão azul anterior, incluindo menu completo, Dashboard, módulos e submódulos, formulários, filtros e relatórios. Para cada diferença, registrar origem, data, versão, rota, perfil, contexto, registros afetados, causa comprovada e critério de homologação. Conferir permissões, flags e filtros antes de classificar uma tela como removida.

## Referência Base44 e azul aprovada

O código de referência foi conferido em [`2d8afca3`](https://github.com/viniciuszuccaro-creator/erp-integra-novo/tree/2d8afca3aadaa0488d9bdba1822004956d478345). O formulário ProdutoFormV22_Completo e os campos de liquidação V22.0 em ContaReceber demonstram nomenclatura de recursos. A revisão ou publicação do aplicativo sob número 22 ainda depende de evidência do Base44. A [referência azul aprovada em 09/10](vps/evidence/ref-visual-azul-aprovado-proprietario-20261009.txt) documenta janelas de Cadastros, launchpad Comercial e distinção no Financeiro. As capturas originais citadas ainda estão pendentes.

O menu de referência aplica direito de visualização quando o item é associado a um módulo. Contexto por Empresa/Grupo, perfil efetivo, flags e dados em execução seguem pendentes para cada linha.

| Menu Base44 | Rota de referência | Estado na integração atual |
| --- | --- | --- |
| Dashboard | `/Dashboard` | Entrada presente no menu; comparar comportamento e dados. |
| Relatórios e Análises | `/Relatorios` | Entrada presente no menu; comparar comportamento e dados. |
| Agenda e Calendário | `/Agenda` | Entrada presente no menu; comparar comportamento e dados. |
| CRM - Relacionamento | `/CRM` | Entrada presente no menu; comparar comportamento e dados. |
| Cadastros Gerais | `/Cadastros` | Entrada presente no menu; comparar comportamento e dados. |
| Comercial e Vendas | `/Comercial` | Entrada presente no menu; comparar comportamento e dados. |
| Estoque e Almoxarifado | `/Estoque` | Entrada presente no menu; comparar comportamento e dados. |
| Compras e Suprimentos | `/Compras` | Entrada presente no menu; comparar comportamento e dados. |
| Expedição e Logística | `/Expedicao` | Entrada presente no menu; comparar comportamento e dados. |
| Produção e Manufatura | `/Producao` | Entrada presente no menu; comparar comportamento e dados. |
| Financeiro e Contábil | `/Financeiro` | Entrada presente no menu; comparar comportamento e dados. |
| Recursos Humanos | `/RH` | Entrada presente no menu; comparar comportamento e dados. |
| Fiscal e Tributário | `/Fiscal` | Entrada presente no menu; comparar comportamento e dados. |
| Gestão de Contratos | `/Contratos` | Entrada presente no menu; comparar comportamento e dados. |
| Documentação | `/Documentacao` | Entrada e rota dedicadas ausentes no código atual. Mapear o conteúdo e localizar equivalentes antes de restaurar. |
| Administração do Sistema | `/AdministracaoSistema?tab=integracoes` | Entrada presente no menu; comparar comportamento e dados. |
| Hub de Atendimento | `/HubAtendimento` | Entrada presente no menu; comparar comportamento e dados. |

Dashboard Corporativo e Chatbot de Atendimento aparecem no menu atual e estão ausentes do menu da referência examinada.

### Documentação na referência Base44 V22.1

A [página de referência](https://github.com/viniciuszuccaro-creator/erp-integra-novo/blob/2d8afca3aadaa0488d9bdba1822004956d478345/src/pages/Documentacao.jsx) se identifica como V22.1. O [menu Base44](https://github.com/viniciuszuccaro-creator/erp-integra-novo/blob/2d8afca3aadaa0488d9bdba1822004956d478345/src/Layout.jsx) associa a entrada ao módulo Sistema. O conteúdo abaixo foi conferido no código. Data da publicação, captura e perfil efetivo ainda precisam de evidência.

| Aba em /Documentacao | Consulta da equipe | Referência atual para conciliar |
| --- | --- | --- |
| Visão Geral | Consultar a arquitetura e a organização do ERP | [README](../README.md) e [plano de entrada em produção](../PLANO_GO_LIVE.md). |
| Padrões Técnicos | Consultar padrões técnicos, regras de contexto e acesso | [Regras do repositório](../AGENTS.md) e [plano de entrada em produção](../PLANO_GO_LIVE.md). |
| Cadastros | Consultar os blocos e as entidades do cadastro mestre | [Matriz de Cadastros](ERP_RUNTIME_02_CADASTROS_MATRIX.md). |
| Roadmap v4.0 | Consultar o histórico do roadmap e o backlog | [Plano de melhoria](../PLANO_MELHORIA_ERP_ZUCCARO.md) e [STATUS](../STATUS_DO_PROJETO.md). |

A causa da ausência da rota dedicada permanece sem comprovação. O aceite deve verificar se a equipe consegue consultar os quatro assuntos a partir do ERP com o perfil autorizado, sem expor documentação restrita a outros perfis. Comparar os tópicos do Base44 com as referências atuais antes de decidir o que incorporar.

## Matriz inicial por seção

O conector Base44 identificou ERP Integra, branch main ativa, status ready e revisão `2d8afca3aadaa0488d9bdba1822004956d478345` em 01/12/2026. O commit tem data de 30/11/2026 às 14h47 de Brasília. A identificação **V22.1** vem do título de Documentação. A identificação **V22.0** aparece nos campos de liquidação e compensação de ContaReceber. O conector não retornou captura. Falta um evento de publicação do domínio de produção com data e revisão, ou uma captura autenticada do histórico de publicação com esses dados. O export de Preços comprova a presença de 001 na fonte exportada, com Empresa em branco, e não determina a versão publicada. A aprovação do azul de 09/10 orienta a revisão visual. Ainda falta ligar as imagens originais à revisão publicada.

No quadro, “presente” significa declarado no menu do código de `73a38f00`, SHA conferido no manifesto público da HML. A coluna de acesso indica o módulo associado à página, quando identificado. Perfil efetivo, escopo, filtros, fonte ativa e contagem permanecem pendentes de confirmação autenticada onde indicada. Para cada leitura, registrar Empresa ou Grupo, perfil, flag, período e filtro aplicado junto com total ou estado exibido.

| Seção | Entrada e rota | Finalidade e acesso no código | Fonte, filtro e contagem a conferir |
| --- | --- | --- | --- |
| Principal | Dashboard · /Dashboard | Indicadores executivos; Dashboard; presente nas duas referências | Resumo oficial de Pedidos; Este Ano; zero oficial comprovado em Grupo CPA, CPA e 3Z. Conciliar demais indicadores com relatórios. |
| Principal | Dashboard Corporativo · /DashboardCorporativo | Indicadores corporativos; Dashboard; presente na HML | Conferir fontes, consolidação e métricas exclusivas; entrada ausente do menu Base44 examinado. |
| Principal | Relatórios e Análises · /Relatorios | Relatórios por assunto; Relatórios; presente nas duas referências | Período, retorno e contexto confirmados nos três escopos. Fontes e totais por aba pendentes. |
| Principal | Agenda e Calendário · /Agenda | Acompanhar compromissos; Agenda; presente nas duas referências | Conferir origem dos eventos, período, responsável e total visível. |
| Principal | CRM · /CRM | Acompanhar relacionamento e oportunidades; CRM; presente nas duas referências | Conferir origem, responsável, etapa, Empresa e total. |
| Principal | Hub de Atendimento · /HubAtendimento | Atender e acompanhar conversas; CRM; presente nas duas referências | Conferir canais, estado e volume por contexto. |
| Principal | Chatbot de Atendimento · /ChatbotAtendimento | Operar automação de atendimento; CRM; presente na HML | Conferir configuração, conversas e escopo; entrada ausente do menu Base44 examinado. |
| Cadastros | Cadastros Gerais · /Cadastros | Gerir mestres, códigos e vínculos; Cadastros; presente nas duas referências | Conferir HTTP, flags e paginação por entidade; zero consultas antes do clique provado na candidata sintética. |
| Operacional | Comercial e Vendas · /Comercial | Orçar, aprovar e acompanhar vendas; Comercial; presente nas duas referências | Conferir API de Orçamentos e Pedidos, etapa, modalidade, período e totais por Empresa. |
| Operacional | Estoque e Almoxarifado · /Estoque | Acompanhar saldos e movimentos; Estoque; presente nas duas referências | Conferir fonte, Empresa, local, produto e saldo por filtro. |
| Operacional | Compras e Suprimentos · /Compras | Acompanhar compras e recebimentos; Compras; presente nas duas referências | Conferir fonte de cada etapa, fornecedor, situação e total. |
| Operacional | Expedição e Logística · /Expedicao | Separar, expedir e acompanhar entregas; Expedição; presente nas duas referências | Conferir fonte, Empresa, status, período e total por etapa. |
| Operacional | Produção e Manufatura · /Producao | Acompanhar ordens e execução; Produção; presente nas duas referências | Conferir fonte, produto, situação, Empresa e total. |
| Administrativo | Financeiro e Contábil · /Financeiro | Gerir títulos, caixa e conciliação; Financeiro; presente nas duas referências | Conferir fontes separadas por modalidade, vencimento, Empresa e saldo. |
| Administrativo | Recursos Humanos · /RH | Gerir rotinas de pessoal; RH; presente nas duas referências | Conferir fontes, lotação, situação, perfil e contagens. |
| Administrativo | Fiscal e Tributário · /Fiscal | Consultar documentos e configurações fiscais; Fiscal; presente nas duas referências | Conferir fontes, Empresa, série, situação e total em leitura. |
| Administrativo | Gestão de Contratos · /Contratos | Acompanhar contratos; Contratos; presente nas duas referências | Conferir fontes, parte, vigência, situação e total por Empresa. |
| Sistema | Administração · /AdministracaoSistema?tab=integracoes | Configurar integrações e administração; Sistema; presente nas duas referências | Conferir abas, permissões granulares, flags e contagem de integrações visíveis. |
| Sistema | Documentação · /Documentacao | Consultar guias do ERP; Sistema na referência | Quatro abas no código Base44. Rota e entrada dedicadas ausentes no código HML. Causa e acesso autenticado pendentes. |

### Primeira verificação autenticada da HML

No recibo `9bd9cbc0`, o HD Externo confirmou perfil exibido Proprietário, versão `73a38f00` e seletor Grupo CPA, CPA e 3Z. No Dashboard em Grupo CPA e período Este Ano, de 01/01 a 01/12/2026, a interface exibiu 15.972 Clientes, Produtos 0 e Pedidos 0 oficial. Somente Pedidos tem confirmação de zero oficial no recibo. O relato Base44 de 893 Produtos, documentado em 20/04/2026, ainda exige equivalência de fonte, filtro, corte e contexto antes de calcular diferença. Permanecem a conferir os totais por Empresa e o perfil restrito. [Recibo](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/commit/9bd9cbc0)

### Primeira duplicação confirmada — entrada Tabelas de Preço

Em `73a38f00`, Comercial oferece uma janela “Tabelas de Preço” descrita como gestão. Seu componente `TabelasPrecoTab` exibe orientação e um link para `/Cadastros`. O cadastro efetivo está em **Cadastros Gerais → Produtos & Serviços → Tabelas de Preço**, no `Bloco2Produtos`, com grade e `TabelaPrecoFormCompleto`. É uma duplicação de navegação. A consulta de preço em Orçamentos e Pedidos continua pertencendo ao fluxo comercial.

Proposta da Nuvem: manter a gestão oficial em Cadastros, aproveitar a PR #609 para o contrato HTTP e encaminhar o atalho antigo à entidade específica, conservando permissões, filtros, IDs e o código 001. Antes de retirar a janela redundante, provar que o atalho antigo abre a mesma grade no contexto autorizado e que a seleção de preço nos documentos permanece funcional. Com perfil sem acesso, verificar que nem o menu nem o atalho dispararam consultas da entidade. Em CPA e 3Z, validar busca por 001, página seguinte, troca de contexto e reabertura. A origem e o vínculo da tabela real continuam pendentes. [PR #609](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/609)

Primeiro recorte implementado: retirada da consulta automática de Preços na abertura de Comercial. A janela de orientação não consumia seu resultado. O atalho existente segue para Cadastros e os seletores comerciais mantêm suas consultas próprias. Quinze testes locais passaram; resta validar o atalho direto com autorização na entidade. [Commit](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/commit/c71eeb61)

### Sistema — Integrações

A referência Base44 `2d8afca3` oferece a aba de Integrações na Administração. Na HML `73a38f00`, a aba e a rota direta `/integracoes` montam o mesmo `IntegracoesIndex`, com Gerenciamento, Status, NF-e, Boletos/PIX, WhatsApp, Transportadoras, Maps e Marketplaces. O índice consulta `ConfiguracaoSistema` pela chave `integracoes_<escopo>`, com filtro de Grupo e Empresa, e limite de um registro de configuração. A contagem de integrações efetivamente conectadas segue pendente de leitura autenticada.

A Administração exige permissão geral de Sistema e protege a aba de Integrações. O acesso direto aplica a permissão granular de Integrações. Manter os dois caminhos sobre o componente já compartilhado enquanto houver perfil com acesso apenas à função. Antes de qualquer redirecionamento, testar os caminhos com perfil administrador, perfil exclusivo de Integrações e perfil restrito, em Grupo CPA, CPA e 3Z. Confirmar as mesmas configurações por escopo e as oito abas permitidas, com escrita e testes de provedores desligados no ensaio. HD Externo executa a leitura autenticada; Nuvem mantém o componente e o teste de navegação.

### Principal — Dashboard e Dashboard Corporativo

| Indicador ou função | /Dashboard | /DashboardCorporativo | Próxima validação |
| --- | --- | --- | --- |
| Pedidos e valor | Resumo HTTP oficial e seleção de período. O valor é de pedidos. | Soma `Pedido.valor_total` da lista, com filtro em memória por data e Empresa. | Reutilizar o resumo oficial no Corporativo. Confrontar quantidade e valor decimal por Empresa e consolidado com o mesmo período e exclusão de cancelados. |
| Clientes e Produtos | Indicadores executivos; recibo HML mostra contagens exibidas no Grupo CPA. | Consulta `countEntities`, com fallback para tamanho da lista inclusive quando o total retornado é zero. | Usar contagem autoritativa. Validar zero confirmado, consulta indisponível e perfil restrito. |
| Financeiro e operação | Indicadores separados de faturamento, recebimentos e entregas. | Abas de Financeiro e Operacional, com listas de títulos, entregas e ordens. | Preservar a separação de etapas e conciliar cada série com o relatório da mesma fonte. |
| Análise por Empresa | Contexto da sessão e resumo autorizado. | Ranking de performance, ordens de produção por Empresa e estoque consolidado. | Preservar essas visões e conferir usuário com uma única Empresa e Grupo autorizado. |

O Dashboard Corporativo tem proteção granular `Dashboard.Corporativo.visualizar`. Seu código atual usa listas genéricas no modo sem Grupo e inclui chaves de cache sem Empresa. A comparação foi estática no código servido. O HD Externo deve confirmar o comportamento com login e troca de contexto em Grupo CPA, CPA e 3Z. A Nuvem conduz a unificação das fontes comuns; as rotas ficam disponíveis até provar equivalência de acesso e navegação. Os 25 testes locais do contrato de Dashboard passaram.

#### Conferência no SHA servido 1936c057

A aba de Integrações e a rota direta continuam montando o mesmo componente na HML. Entre `73a38f00` e `1936c057`, não houve mudanças no código da Administração, da rota direta nem do componente compartilhado. O aceite por perfil e contexto depende da sessão autenticada do HD Externo.

No Dashboard Corporativo, a implementação já consulta a API de Produtos com `listCatalogPage` e usa `meta.total` quando o contexto e a permissão estão confirmados. O Dashboard principal ainda usa `countEntities` para Produtos. Para a próxima conferência em Grupo CPA, CPA e 3Z, registrar cartão principal, cartão corporativo e grade oficial com filtro equivalente, distinguindo zero de ausência de acesso ou erro de consulta. Esta comparação foi feita no código do SHA servido.

A candidata [PR #624](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/624), em `cbbdecbf`, usa o mesmo `GET /api/v1/produtos?catalogo=true` da grade. O cartão pede uma linha apenas para ler `meta.total`. Na contraprova, limpe a busca da grade e compare o total retornado, mantendo usuário e contexto. Repita após trocar CPA → 3Z, com um contexto que devolve zero e com um perfil restrito. O build e os 59 testes locais passaram. A HML ainda serve `1936c057`.

### Origem do zero de Produtos no Dashboard principal

No código `73a38f00`, o cartão Produtos Cadastrados invoca `countEntities` para Produto. O cliente híbrido encaminha ao HTTP apenas entidades do piloto, e Produto está fora dessa lista. Portanto, essa chamada usa o armazenamento local. Já a grade oficial de Produtos usa `listCatalogPage` e `meta.total` quando a opção HTTP está habilitada. O empacotador HML habilita essa opção no build padrão. A divergência de fontes está demonstrada no código; falta captura da sessão observada para atribuir a ela o zero exibido em 01/12.

Aceite de correção: em Grupo CPA, CPA e 3Z, comparar a grade e o cartão no mesmo escopo e com o mesmo filtro de ativos. Registrar se o cartão mede ativos ou todos os cadastrados antes de confrontar os totais. Conferir carregamento, retorno zero pela API, indisponibilidade e perfil sem acesso. A Nuvem mantém o recorte de código; o HD Externo reúne a evidência autenticada.

### Principal — Hub de Atendimento e Chatbot

A referência `2d8afca3` tem Hub no menu e no código de páginas. O HML `73a38f00` oferece também Chatbot de Atendimento. O Chatbot usa `ChatbotIntent` ativo e histórico `ChatbotInteracao` por sessão e Empresa. O Hub usa `ConversaOmnicanal` e `MensagemOmnicanal` para fila humana e continuidade, com filtros de status, canal e atribuição. A fila solicita até 50 conversas e carrega até 200 mensagens por conversa. Métricas baseadas em lista de até 500 conversas precisam de prova de cobertura antes de serem tratadas como totais. As contagens efetivas ainda dependem de sessão autenticada.

O Chatbot já encaminha ao Hub pela política de conversa. Preservar a automação e a operação humana, usando no Hub a fila e o histórico canônicos. Aceite: em CPA e 3Z, provocar um encaminhamento sintético duas vezes e verificar uma única conversa no contexto correto, identificação da sessão, mensagens e atribuição. Com perfil de atendente, conferir a fila atribuída; com perfil restrito, conferir a negação. Manter canais externos desligados nesse ensaio. Nuvem mantém o contrato; HD Externo comprova navegação e contagens em HML. Passaram 13 testes sintéticos de política e navegação.

## Primeira melhoria validada localmente

A [correção em Cadastros](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/commit/f1701a27) aceita `grupo_id` quando a Empresa usa esse alias e a sessão HTTP já confirma o Grupo. Três testes em Chromium com dados sintéticos passaram: entrada com zero consultas de listas, busca e paginação sob demanda, e troca entre Grupo CPA, CPA e 3Z com descarte de resposta atrasada.

O teste de alias valida a confirmação da sessão na página. Durante a investigação, o visualizador universal de Produtos ainda aguardou a confirmação quando o objeto de Grupo estava ausente. O fluxo normal de Produtos com Grupo resolvido passou. Conferir esse cenário com o responsável pelo visualizador antes de ampliar o recorte.

## Próximas verificações

- **Nuvem:** revisar a PR #601 em branch própria e preservar os recortes do Cursor. A suíte frontend parou em npm test no SHA `11c22887`, antes de lint, typecheck e build. O acesso ao conteúdo do log retornou 403.
- **Primeiro ensaio em HML:** Cadastros em Grupo CPA, CPA e 3Z. Registrar perfil, tempo e chamadas de rede da entrada com tudo fechado, depois clique, busca e paginação. HML serve API e web em `a8de719c`. A revisão da PR e o ensaio autenticado precedem o aceite da candidata.
- **HD Externo:** localizar menu e telas da versão azul em cópias locais, registrar o SHA e arquivos em trabalho e executar somente as etapas que exigem USB, Windows ou acesso local à VPS.
- **Tabela 001:** o checkpoint anterior registra export Base44 sem Empresa. Falta observar a origem da linha visível em Casa, comparar em sessão equivalente na Empresa e verificar a persistência oficial de cabeçalho e itens. Excluir Clientes do inventário Base44.
- **Migração:** reaproveitar o manifesto do original na VPS. Registrar arquivo conferido, restauração, conciliação e carga por fonte e modalidade. Acesso privado não comprovado neste executor. O aceite da HML precede a promoção dos mesmos bytes à VPS final.

## Tabela de Preço 001 — diagnóstico de runtime

A sessão Empresa registrou HTTP 500 em CPA e 3Z e o runtime registrou que não resolveu `tabelas_preco`. Grupo CPA retornou 400 por contrato. A grade não consultou a rota oficial durante a busca observada. A migration `013_tabelas_preco.sql` consta no SHA servido e cria tabelas com nomes não qualificados. O cabeçalho oficial exige Empresa, enquanto o export Base44 de `001` não a informa. A origem exibida em Casa ainda precisa de contraprova autenticada.

Executar pelo canal autorizado, em leitura, usando o banco e papel efetivos da API. Registrar somente metadados sanitizados:

1. Confirmar identidade do banco, papel e `search_path` efetivo da conexão usada pela API.
2. Resolver `to_regclass('tabelas_preco')`, `to_regclass('tabela_preco_empresas')` e `to_regclass('tabela_preco_itens')`. Buscar as três relações em `pg_class`/ `pg_namespace` e conferir visibilidade, USAGE no schema e SELECT no papel efetivo.
3. Confirmar a migration 013 no ledger `schema_migrations` do schema esperado. Relação em outro schema com ledger presente pede conciliação de schema/caminho. Ledger ausente e relações ausentes pedem avaliação da sequência de migrations. Ledger presente com relação ausente pede explicar divergência antes de reaplicar.
4. Reproduzir em clone, testar listagem e detalhe por Empresa, e validar escopo de Grupo separadamente. Atribuição de Empresa e gravação de cabeçalho/itens dependem da conciliação da origem. Nenhuma carga, alteração de permissões ou DDL realizada.

## Dashboard Base44 × integração db6d4691

| Área | Referência Base44 2d8afca3 | Integração e ação |
| --- | --- | --- |
| Entrada e identidade | Fundo azul suave com cabeçalho, faixa de alertas, resumo e KPIs. | Preservar a rota Dashboard e a divisão executiva atual. Comparar hierarquia visual com captura original da V22 quando disponível. |
| Indicadores | O resumo deriva vendas, caixa e entregas de listas consultadas pelos hooks do Dashboard. | Usar o resumo oficial de Pedidos quando disponível e manter Faturamento e Recebimentos como fontes e valores distintos. Conservar estados de indisponibilidade, parcial e acesso restrito. |
| Contexto | Cabeçalho usa Empresa/Grupo ativo e salva o período localmente. | Manter a separação de Empresa/Grupo e a associação com a sessão oficial. Validar contexto visual vazio durante a troca quando o recorte reservado chegar. |
| Relatórios | O clique navega para a rota indicada. | O produtor de links já inclui datas, período, Grupo e Empresa. A página Relatórios lê somente a aba da URL na inicialização e usa datas padrão. Ligar o consumidor aos filtros válidos sem usar a URL como autorização. Testar ida, volta e URL com outro escopo. |

Os 35 testes focados do Dashboard passaram na árvore de runtime equivalente a `db6d4691`. Eles verificam estados de indicadores e o transporte do resumo de Pedidos, incluindo troca de Empresa com dados sintéticos. A prova dos links emitidos não cobre o consumo das datas pela página Relatórios. Nenhum acesso autenticado ou captura V22 foi obtido nesta rodada.

### Aceite em HML — Dashboard → Relatórios

- Na versão candidata, escolher trimestre no Dashboard em CPA e abrir o indicador de Pedidos. Conferir no relatório as datas inicial e final do link e o período selecionado. Voltar ao Dashboard e conferir o período e o contexto.
- Repetir na 3Z e no Grupo CPA. Usar identificadores sintéticos para distinguir o que pertence a cada Empresa. Usar uma URL com Empresa divergente e confirmar que as consultas continuam no escopo da sessão. Repetir com perfil restrito e verificar a negação esperada.
- Testar o período Hoje e um intervalo inválido. Confirmar a opção Hoje para o primeiro e o intervalo padrão para o segundo. Registrar apenas SHA servido, perfil, filtros, resultado e evidência sanitizada.

### Contraprova em Casa — armazenamento da Tabela 001

No código servido em `a8de719c`, o cliente HTTP encaminha a leitura genérica de entidades ao backend somente quando a entidade faz parte do piloto. `TabelaPreco` e `TabelaPrecoItem` permanecem no cliente local. O formulário usa `filterInContext` e os comandos genéricos de criação, edição e exclusão. A chave do banco no navegador é `erp_integra_local_db_v1`, e as tabelas de cabeçalho ficam no array `TabelaPreco`. O caminho HTTP direto segue separado.

Na mesma origem da HML e antes de abrir a grade, o executor de Casa pode consultar somente a presença do código literal, sem listar registros, exportar o storage ou alterar o navegador:

```js
(() => {
  const raw = localStorage.getItem('erp_integra_local_db_v1');
  if (!raw) return { bancoLocalPresente: false, tabela001Presente: false };
  const rows = JSON.parse(raw).TabelaPreco;
  return {
    bancoLocalPresente: true,
    tabela001Presente: Array.isArray(rows) && rows.some(row => row?.codigo === '001'),
  };
})()
```

Anotar os dois booleanos, SHA, contexto e perfil equivalente. Abrir a grade, buscar 001 e registrar apenas se ela mostra o código e se a rede chamou a rota oficial. Repetir na Empresa. Presença local, linha visível e ausência de chamada oficial são evidências distintas. A origem histórica do dado local continua a depender de procedência. A consulta não cria ou edita registros.

### Consulta de metadados para a API de Preços

Rodar pelo executor autorizado no banco, papel e caminho de schema efetivos da API, sem elevar privilégios. A consulta só devolve metadados e desfaz a transação. Se o executor não puder reproduzir a identidade da API, registrar a diferença antes de interpretar o resultado.

```sql
BEGIN READ ONLY;
SET LOCAL statement_timeout = '5s';

SELECT current_database() AS banco,
       current_user AS papel,
       current_setting('search_path') AS search_path,
       current_schemas(false) AS schemas_efetivos;

WITH expected(nome) AS (
  VALUES ('tabelas_preco'), ('tabela_preco_empresas'), ('tabela_preco_itens'), ('schema_migrations')
)
SELECT e.nome,
       n.nspname AS schema_encontrado,
       coalesce(c.oid = to_regclass(e.nome), false) AS resolvida_sem_schema,
       has_schema_privilege(n.oid, 'USAGE') AS pode_usar_schema,
       has_table_privilege(c.oid, 'SELECT') AS pode_ler,
       c.relrowsecurity AS rls,
       c.relforcerowsecurity AS rls_forcada
FROM expected e
LEFT JOIN pg_class c ON c.relname = e.nome AND c.relkind IN ('r', 'p')
LEFT JOIN pg_namespace n ON n.oid = c.relnamespace
ORDER BY e.nome, n.nspname;

ROLLBACK;
```

Verificação em PostgreSQL 16 descartável confirmou três leituras distintas: relação presente fora do caminho, relação resolvida sem permissão de SELECT e relação ausente. RLS habilitada não prova visibilidade de registros. Se o ledger estiver visível, ainda é necessário verificar a entrada 013 no schema esperado e reconciliar com o inventário acima.

### Impacto em Orçamentos e Pedidos no SHA 73a38f00

A grade e o formulário genéricos de Preços e os seletores comerciais percorrem caminhos diferentes. Orçamentos e Pedidos canônicos chamam `comercialMasters.list`, que busca cinco cadastros oficiais em paralelo, incluindo `GET /api/v1/tabelas-preco`. Uma falha nessa rota rejeita o carregamento conjunto. Assim, além de comparar a presença literal de `001` em Casa e Empresa, o aceite deve testar a abertura dos dois seletores em CPA e 3Z e correlacionar eventual falha com o status da chamada oficial. O erro anterior ainda precisa ser reproduzido na versão atualmente servida.

Antes de conectar a gravação da grade ao contrato oficial, validar a operação completa em clone. O formulário atual salva o cabeçalho, exclui os itens anteriores e cria os novos em chamadas separadas. A validação precisa demonstrar que uma falha ao salvar um item preserva o estado anterior e que a recarga em nova sessão lê cabeçalho e itens da API. Usar dados sintéticos e manter o código legado literal; a atribuição da `001` depende da evidência de escopo.

O [recibo da Empresa](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/commit/6a74ad36) confirmou que as três relações e a migration 013 estão em `public` e ausentes no schema HML. O papel da API não tem SELECT em `public.tabelas_preco`. Em ensaio isolado do handler de `73a38f00`, uma falha no segundo item deixou o cabeçalho atualizado, o item antigo excluído e apenas o primeiro novo item gravado. O ensaio usou armazenamento em memória e dados sintéticos.

### Aceite autenticado de Preços na HML

A PR #609 tem prova de interface em Chromium e de persistência HTTP em banco sintético após reiniciar a aplicação. O pacote padrão de `59ad0919` foi verificado localmente, com as opções de Preços desativadas. O ensaio na HML deve usar a candidata com o schema, o papel efetivo e as opções registrados no recibo de instalação.

| Etapa | Executor | Evidência esperada |
| --- | --- | --- |
| Schema e permissões | HD Externo | API autenticada no clone, relações no schema correto, leitura por Empresa, negação entre Empresas e permissões efetivas para cabeçalho, itens, vínculos e auditoria. |
| Pacote web e API | Nuvem | Mesmo SHA para os dois componentes, indicação das opções de leitura e escrita, hashes e roteiro de retorno conjunto. |
| Leitura na grade | Nuvem | Em CPA e 3Z, abrir Cadastros Gerais → Produtos & Serviços → Tabelas de Preço, buscar pelo código legado, abrir cabeçalho e página 2 dos itens, trocar de Empresa e confirmar que o detalhe anterior fecha. Em Grupo CPA, confirmar a solicitação para selecionar uma Empresa. |
| Escrita de teste | Nuvem | Com uma tabela sintética, alterar o nome, reajustar um item, incluir outro com os IDs mestres e inativar um terceiro. Conferir um único PATCH, auditoria e releitura em nova sessão. Repetir uma tentativa com conflito e confirmar que cabeçalho e itens anteriores foram preservados. |
| Escopo e procedência da 001 real | HD Externo | Comparar Casa e Empresa na mesma versão, rota, contexto e perfil. Registrar presença no armazenamento, chamada oficial e escopo do export. Usar o código legado literal quando a conciliação comprovar o vínculo. |

Se a candidata falhar no aceite, registrar o SHA servido e a etapa que falhou. Usar o procedimento de retorno já descrito no plano de entrada em produção e reconfirmar saúde, versão e login. A tabela sintética tem identificação própria para que o ensaio preserve os dados da `001` real.

### Agenda e CRM

| Rota | Evidência em Base44 2d8afca3 e HML 73a38f00 | Função e controle de acesso |
| --- | --- | --- |
| `/Agenda` | `src/pages/Agenda.jsx` grava `Evento` nas duas revisões. Na HML o calendário também consulta `Cliente` e `Pedido` no contexto para vincular referências. | Calendário e manutenção de compromissos, com permissão `Agenda/visualizar`. |
| `/CRM` | `src/pages/CRM.jsx` consulta `Oportunidade`, `Interacao` e `Campanha` em ambas. Na HML as três consultas usam chaves de cache com Grupo, Empresa e modo do contexto. | Funil, histórico de relacionamento e campanhas, com permissão `CRM/visualizar` e controles por função na HML. |

Manter as duas entradas. Para o aceite, criar separadamente um compromisso e uma interação sintéticos para o mesmo cliente em CPA e em 3Z. Conferir que cada registro aparece na sua rota com o perfil autorizado. Registrar período, cliente, Empresa, fonte e contagem de cada tela. Repetir em Grupo CPA com perfil autorizado e com perfil sem acesso a uma das rotas. Alternar Grupo CPA → CPA → 3Z em sessão fria e quente, inclusive com uma consulta pendente. A chave dos eventos na HML inclui apenas o ID de Empresa. A validação deve confirmar se alterações no modo ou Grupo podem reutilizar resultados indevidos. Contagens e permissões efetivas seguem pendentes de teste autenticado.

A candidata da PR #611 (`99683fca`) amplia a chave de cache das três listas da Agenda para Grupo, modo e Empresa. A regressão local demonstra isolamento de resposta atrasada no cache. A validação na rota autenticada continua pendente.

#### Agenda e Google Calendar

Na revisão HML `73a38f00`, `src/pages/Agenda.jsx` usa `ConfiguracaoSistema.list()[0].integracao_maps.ativa` para a indicação de sincronização. A ação espera dois segundos, monta um evento de exemplo e tenta gravá-lo como `Evento`. O próprio diálogo identifica o modo simulado. A página Agenda da referência Base44 `2d8afca3` não apresenta essa ação. Para conferir a HML com segurança, o HD Externo registra a presença e o estado do botão sem acioná-lo com dados reais. Uma validação de sincronização exige evidência de configuração própria, chamada ao Google Calendar, vínculo do evento externo e repetição sem duplicação, com calendário de teste.

A PR #612 (`1c31dd70`) retira a demonstração da Agenda operacional. Após publicação, o aceite verifica a rota com Maps ligado e desligado e confirma a operação de compromissos sintéticos nos contextos autorizados.

### Ligação do formulário ao contrato oficial

| Entrada do formulário atual | Contrato da PR #609 | Evidência para aceite |
| --- | --- | --- |
| `data_inicio`, `data_fim` | `vigencia_inicio`, `vigencia_fim` | Abrir, salvar e reabrir datas no mesmo contexto, incluindo fim em branco. |
| Cadastro de item por `produto_id` e preço | Inclusão também exige `unidade_medida_id` oficial. | Selecionar unidade oficial, manter preço decimal e rejeitar unidade ausente antes de enviar. |
| Exclusão e recriação de itens | PATCH recebe `itens.criar`, `itens.atualizar` e `itens.inativar`. Preço é o campo permitido na atualização de item. | Preservar o ID do item ao mudar preço. Enviar inativação apenas para remoção explícita. Verificar paginação antes de editar. |
| Tipo, custos, descontos, markup e outros campos auxiliares | Fora dos esquemas estritos de cabeçalho e itens da candidata. | Identificar onde cada campo é usado e confirmar preservação dos fluxos correspondentes antes de usar a rota oficial no formulário completo. |
| Código e Empresa | Código enviado como texto na criação de importação ou gerado pelo servidor. A Empresa vem do contexto HTTP oficial. | Validar código com zeros à esquerda em dados sintéticos e manter o vínculo da 001 real pendente da evidência de origem. |

A Nuvem valida a ligação com dados sintéticos, incluindo uma gravação malsucedida no meio do lote, nova sessão e troca de contexto. O HD Externo valida o pacote do clone com schema e permissões de homologação.

O rastreio do formulário atual confirmou que custo e margem alimentam o recálculo e reaparecem na grade. A ação de IA aplica markup e exibe o percentual no item. A grade de Cadastros mostra tipo e situação. Componentes auxiliares exibem tipo, situação ou vigência, com montagem ainda a confirmar antes de incluí-los no aceite. A suíte PostgreSQL do SHA `59ad0919` passou em 16/16, incluindo releitura HTTP da 001 sintética após reinício e reversão de gravações conjuntas.

### Inventário preliminar dos exports Base44

Contagens por arquivo da revisão de referência `2d8afca3`, sem a entidade Cliente. Cada linha descreve uma coleta. Os recortes se sobrepõem e os totais não devem ser somados.

| Coleta UTC | Entidades retornadas | Com registros | Linhas | Erros registrados |
| --- | ---: | ---: | ---: | ---: |
| 04/05/2026 10:51, leitura parcial | 48 | 37 | 1.136 | 0 |
| 04/05/2026 11:35, leitura ampla | 133 | 52 | 1.943 | 38 |
| 08/05/2026 11:13, pessoas e parceiros | 7 | 4 | 7 | Sem mapa de erros no arquivo |

A leitura parcial tem 828 Produtos e 3 cabeçalhos de Tabela de Preço. Na leitura ampla, as listas vazias de Produto, TabelaPreco e TabelaPrecoItem têm erro de coleta associado. ContaReceber tem seis linhas na coleta ampla. Para conciliar, usar o recorte bem-sucedido de cada entidade, deduplicar por identidade e cruzar escopo e corte antes de classificar os registros. A ligação da 001 e a classificação financeira seguem pendentes.

Os três cabeçalhos da coleta de 04/05 às 10:51 têm Empresa preenchida e não trazem o campo de código. Os dois snapshots locais da revisão também não apresentam 001 em código ou código legado. O recibo anterior da 001 sem Empresa precisa ser reconciliado com o seu export específico e a sessão autenticada.

O recibo histórico `dce372b6` registra perfil Proprietário no Grupo CPA em `a8de719c`: a busca 001 não chamou a rota oficial, e o GET direto retornou 400 `EMPRESA_ID_REQUIRED`. O HANDOFF canônico registra a conferência SHA do export privado na VPS. Resta comparar a identidade com a origem observada em Casa sob versão e filtros equivalentes.

O cruzamento das três coletas por entidade e ID encontrou 2.851 identidades em 3.086 linhas sem Clientes. Há 235 ocorrências repetidas e seis identidades com diferenças de conteúdo. GrupoProduto tem 91 IDs comuns às duas coletas de maio e KitProduto tem um. Esses controles antecedem a comparação com a HML e a classificação de elegibilidade.

As seis divergências correspondem a três SegmentoCliente, um Colaborador, uma Região de Atendimento e um Representante. Os campos variam entre descrição, nome, tipo, atribuições comercial/logística, remuneração e comissão. Confrontar as versões com o destino antes de definir precedência.

### Conciliação preliminar dos cadastros mestres

| Cadastro | Export Base44 de 04/05, 10:51 UTC | Referência posterior registrada no HANDOFF canônico |
| --- | --- | --- |
| Marca | 15 ativas, sem Grupo ou Empresa preenchidos nas linhas | 6 na leitura Base44 posterior. A HML tem recibo independente de seis Marcas compartilhadas. |
| Unidade de Medida | 15 ativas, dez com vínculo a um de dois Grupos e cinco sem Grupo preenchido | 14 na leitura Base44 posterior. Um controle HML registrou 14 unidades ativas visíveis. |
| Grupo de Produto | 91 ativos, com um Grupo e sem Empresa preenchida | 91 na leitura Base44 posterior. |
| Setor de Atividade | 11 ativos, com um Grupo e sem Empresa preenchida | 11 na leitura Base44 posterior. |

Os totais vieram de datas e recortes distintos. Para a conciliação por identidade, usar o manifesto já aplicado de Marcas e o recibo de Unidades, junto com o filtro de escopo de cada coleta. O HD Externo fornece a evidência do destino e a Nuvem registra as diferenças por ID.

Os dois exports de maio e os dois snapshots devolvem exatamente as mesmas 15 Marcas quando há cobertura da entidade. Nas Unidades, o export parcial e o snapshot core devolvem os mesmos 15 IDs e conteúdos. A diferença em relação à leitura posterior permanece aberta e exige o recorte correspondente.

No export parcial de Produtos, os 828 IDs referenciam Setor e Grupo de Produto existentes no mesmo Grupo. Nove códigos se repetem em 18 registros. Empresa não está preenchida e a flag de compartilhamento é falsa em todas as linhas. Os campos textuais de unidade não coincidiram literalmente com siglas das Unidades do mesmo Grupo. Preservar os códigos e conciliar escopo, identidade e unidade oficial no destino antes de definir elegibilidade.

Unidade principal é UN nos 828 Produtos e corresponde a uma única sigla sem Grupo no export. No campo unidade_medida, 802 linhas correspondem a siglas sem Grupo e 26 não encontram correspondência (24 CX e 2 M2). Verificar visibilidade oficial das unidades e finalidade de cada campo antes da conciliação.

Nos nove pares com código repetido, quatro coincidem em todos os campos após excluir ID e metadados de criação e atualização. Nos outros cinco, só varia estoque_disponivel. A conciliação precisa preservar referências por ID e verificar movimentos oficiais antes de decidir sobre os pares.

A busca literal nos três exports e dois snapshots, fora de Produto e Cliente, retornou zero referências aos 18 IDs e aos nove códigos em campos de código ou produto. O resultado se limita à cobertura dos arquivos. A conferência no destino e nos itens de Preços do recorte privado continua pendente.

O export amplo de 04/05 contém seis títulos manuais Pendentes de duas Empresas. Valor e vencimento estão presentes em todos. Pedido, parcela, modalidade e evidência de recebimento estão em branco. Para apurar saldo, confrontar cada documento com o razão do destino por fonte, Empresa, corte e modalidade e verificar baixas, estornos e duplicidade.

### Menu visível no DOCX V22 e rotas da integração

Comparação com `src/Layout.jsx`, `src/pages/Comercial.jsx` e `CentralVendas360Shell.jsx` em `e051e82b`. O DOCX demonstra os rótulos e a composição da tela. As rotas abaixo vêm do código da integração.

| Entrada no DOCX | Caminho encontrado na integração | Conferência em HML |
| --- | --- | --- |
| Dashboard | `/Dashboard`; existe também `/DashboardCorporativo` | Confrontar indicadores com Relatórios e catálogo no mesmo contexto. |
| Central de Vendas 360° | `/Comercial`, seção Central de Vendas com `CentralVendas360Shell` | Abrir fila, detalhe e painel Cliente 360 na mesma sessão. |
| Clientes | `/Cadastros`, seção de pessoas; Cliente 360 também no Comercial | Confirmar gestão do cadastro e consulta comercial pelo mesmo ID. |
| CRM & Atendimentos | `/CRM` e `/HubAtendimento` | Conferir permissões e continuidade do atendimento entre as funções. |
| Canais de Vendas | `/Comercial`, seção Canais Realtime instalada no código | Conferir se os canais, filtros e ações correspondem à referência do DOCX. |
| Produção, Estoque, Compras e Expedição | `/Producao`, `/Estoque`, `/Compras`, `/Expedicao` | Abrir os registros da Empresa em cada etapa autorizada. |
| Financeiro, Fiscal, Relatórios e Cadastros | `/Financeiro`, `/Fiscal`, `/Relatorios`, `/Cadastros` | Confirmar visibilidade, filtros da Empresa e consolidação autorizada. |

O atalho de canais no shell Comercial 360 abre o Hub de Atendimento. Em `e051e82b`, o Hub trabalha com conversas e mensagens e tem permissões de atendimento para assumir e resolver conversas. Canais Realtime monitora `Pedido` e `ParametroOrigemPedido` no Grupo ou na Empresa, com limite de 100 pedidos. Para o aceite, registrar perfil, contexto e uma conversa sintética no Hub. No monitor, conferir a origem de um pedido sintético e indicar quando a lista atinge o limite antes de comparar números com Relatórios.

O único KitProduto do export de maio aparece em duas coletas com o mesmo ID. Tem Empresa proprietária e um item. O `produto_id` desse item não aparece entre os 828 Produtos do export parcial. A gestão está em Cadastros Gerais → Produtos e Serviços → Kits de Produto. Para conciliar, o HD Externo deve verificar o ID do componente no catálogo oficial, a Empresa proprietária e a unidade do item. A grade e o formulário devem preservar o código legado e as referências ao reabrir o kit.

No Comercial 360, a timeline monta links para Estoque, Produção, Expedição, Fiscal e Financeiro com ID de pedido, número, orçamento e escopo. A inspeção dos componentes de página dessas cinco rotas não encontrou leitura direta dos parâmetros da URL. A ligação precisa ser verificada também nos componentes internos. No aceite, conferir que cada atalho abre o registro correspondente dentro do perfil e da Empresa ativos. Validar que um contexto incompatível exige troca autorizada e que a revenda pula Produção. Usar faturamento de teste.

Na Expedição, `EntregasListagem` recebe entregas e pedidos em props e aplica filtros próprios. A timeline envia `pedido_id`, mas o cliente oficial existente expõe `expedicao.listEntregas({ pedidoId })` e a listagem não o chama. A ligação deve usar o ID recebido como filtro no contexto autenticado, com retorno da lista de entregas do pedido, mantendo o caminho atual para quem abre Expedição pelo menu. Verificar pedido com mais de uma entrega, troca de Empresa e retorno ao Comercial.

O contrato oficial de Expedição executa a leitura pelo serviço com autorização de visualização e filtra no PostgreSQL por `group_id`, `empresa_id` e `pedido_id`. Em visão de Grupo, validar a Empresa do pedido no contexto autorizado antes da consulta. No aceite, usar uma entrega fora das 100 mais recentes, alternar CPA e 3Z e verificar que o pedido da operação anterior não reaparece. Distinguir ausência de entrega, falta de acesso e falha de leitura.

A [PR #617](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/617), SHA `9c93972e`, implementa a ligação na rota existente. O atalho usa o contexto autenticado da Empresa e oferece carregamento das páginas seguintes. Em visão consolidada, a interface pede abertura da Empresa responsável. A validação em HML deve capturar a requisição filtrada por pedido, a troca CPA → 3Z e o retorno ao menu de Expedição.
