# Dossiê visual e funcional do ERP Zuccaro

Checkpoint Nuvem de 30/11/2026. Integração examinada em `a10733ac`.

## Índice visual

Proposta Comercial 360 de 26/10/2026, SHA `e670c1a2`, runner Cursor/Vite, dados sintéticos e ações reais bloqueadas. As capturas abaixo documentam a proposta dessa data.

![Comercial 360 no desktop](evidence/comercial360-e670c1a2/desktop.png)

![Comercial 360 no tablet](evidence/comercial360-e670c1a2/tablet.png)

![Diálogo de novo orçamento](evidence/comercial360-e670c1a2/novo-orcamento-dialog.png)

A imagem do DOCX original permanece no pacote privado de passagem, com origem e ambiente pendentes.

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

## Inventário do menu

Origens azul e Base44 e visibilidade autenticada em HML pendentes por item. As rotas abaixo foram confirmadas no código da integração. O menu aplica o direito de visualização do módulo quando há mapeamento em titleToModule. Conferir perfil, Grupo, Empresa, flags e filtros na execução.

| Item atual | Rota | Aceite inicial |
| --- | --- | --- |
| Dashboard | `/Dashboard` | Conferir pedidos, NF-e e recebimentos por período e contexto. |
| Dashboard Corporativo | `/DashboardCorporativo` | Conferir acesso, ações e registros com o perfil da equipe. |
| Relatórios e Análises | `/Relatorios` | Conferir acesso, ações e registros com o perfil da equipe. |
| Agenda e Calendário | `/Agenda` | Conferir acesso, ações e registros com o perfil da equipe. |
| CRM - Relacionamento | `/CRM` | Conferir acesso, ações e registros com o perfil da equipe. |
| Cadastros Gerais | `/Cadastros` | Abrir Produtos e conferir busca/paginação. Rastrear Tabela 001, cabeçalho e itens. |
| Comercial e Vendas | `/Comercial` | Percorrer orçamento, aprovação, revenda ou produção, expedição, faturamento de teste e baixa. |
| Estoque e Almoxarifado | `/Estoque` | Conferir acesso, ações e registros com o perfil da equipe. |
| Compras e Suprimentos | `/Compras` | Conferir acesso, ações e registros com o perfil da equipe. |
| Expedição e Logística | `/Expedicao` | Conferir acesso, ações e registros com o perfil da equipe. |
| Produção e Manufatura | `/Producao` | Conferir acesso, ações e registros com o perfil da equipe. |
| Financeiro e Contábil | `/Financeiro` | Conferir acesso, ações e registros com o perfil da equipe. |
| Recursos Humanos | `/RH` | Conferir acesso, ações e registros com o perfil da equipe. |
| Fiscal e Tributário | `/Fiscal` | Conferir acesso, ações e registros com o perfil da equipe. |
| Gestão de Contratos | `/Contratos` | Conferir acesso, ações e registros com o perfil da equipe. |
| Administração do Sistema | `/AdministracaoSistema?tab=integracoes` | Conferir acesso, ações e registros com o perfil da equipe. |
| Hub de Atendimento | `/HubAtendimento` | Conferir acesso, ações e registros com o perfil da equipe. |
| Chatbot de Atendimento | `/ChatbotAtendimento` | Conferir acesso, ações e registros com o perfil da equipe. |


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
