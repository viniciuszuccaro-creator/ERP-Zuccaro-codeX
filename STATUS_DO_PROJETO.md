# Histórico do projeto

## Destino vigente para entregas

Por decisão do proprietário, a homologação recebe novas entregas exclusivamente em `D:\ERP-Zuccaro-Homologacao-Local`. A VPS fica reservada à versão final, mediante OK explícito após o aceite local. O [handoff](docs/HANDOFF_ATUAL.md#quadro-de-retomada) rege a continuidade. Os registros abaixo são históricos.

## Homologação local e correção da linha de base dos cadastros

O proprietário confirmou que toda a homologação passará para o computador local, com a VPS reservada ao ERP final após o aceite. Na VPS TESTE, a API usa um banco com 18.697 clientes, 2.368 produtos e 810 fornecedores no total. O recorte ativo é 18.657 clientes, 273 produtos e 789 fornecedores. O [plano operacional](docs/LEGADO_OFICIAL_2026-12-28.md#homologação-local-e-vps-reservada-ao-erp-final) preserva os dois recortes na restauração e prevê aceite antes de desligar a homologação remota. Alteração documental validada com `git diff --check`.

## Capacidade da VPS TESTE e retomada local do legado

A partição principal chegou a 98%, com cerca de 2,7 GB livres. O proprietário aprovou manter o ERP de homologação na VPS e preparar a área de trabalho do legado em disco local. O original local de 28/12/2026 foi conferido por tamanho e SHA-256. O [procedimento de retomada local](docs/LEGADO_OFICIAL_2026-12-28.md#área-de-trabalho-local-homologação-na-vps) define a cópia cifrada, a restauração isolada e as evidências antes de liberar espaço na VPS. Alteração documental verificada com `git diff --check`.

## Fonte oficial do ERP legado e plano de transferência

Por decisão do proprietário, o backup de 28/12/2026 é a única fonte autorizada para a migração. Inventário concluído na VPS TESTE com 1.377 arquivos e 4.655 tabelas em nove bases. Consulte a [fonte oficial e plano de transferência](docs/LEGADO_OFICIAL_2026-12-28.md), inclusive para retomar em outro computador. [Evidência na issue #1146](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/issues/1146#issuecomment-8195015913). Alteração documental validada com `git diff --check`.

Consulte o [quadro de retomada](docs/HANDOFF_ATUAL.md#quadro-de-retomada) para
a posição de trabalho. As entradas abaixo preservam o estado observado em
cada rodada. O coordenador consolida novos recibos, referenciando a evidência
da execução e evitando repetir a mesma entrada no handoff.


O [histórico de repasses do handoff](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/blob/fbe7bd5a340017895e7984417445b267dcbc4698/docs/HANDOFF_ATUAL.md#histórico-de-repasses)
permanece disponível na revisão anterior ao enxugamento. O
[handoff Cursor de setembro](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/blob/b116a5c4e63b3e5d683323f9b613d6be4b87a07d/docs/HANDOFF_CURSOR_VPS_HML.md)
também está disponível na revisão histórica.

As [notas de frontend preservadas pela integração da PR #601](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/blob/f8a9f1355dfe5202720ceb267c538c4f1f5712df/docs/HANDOFF_ATUAL.md#notas-preservadas-da-pr-601)
mantêm os recortes, testes e roteiros originais na revisão arquivada.

A [consolidação histórica de infraestrutura e pacotes](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/blob/440d0fdb15f90fa07dbb227ce2317475631aa176/docs/CONSOLIDACAO_INFRA_ETAPA1.md) permanece disponível na revisão arquivada. Para trabalhos atuais, consulte o [procedimento de VPS](docs/OPERACAO_DEV_VPS.md).

O [guia histórico de acesso por Codespaces e pacote portátil](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/blob/5a4109ec489617fb1ad2c88012f6368cf6156f62/ABRIR_NO_OUTRO_COMPUTADOR.md) guarda as instruções e os diagnósticos de 2026. O [handoff](docs/HANDOFF_ATUAL.md) reúne os procedimentos vigentes.

## Validação da retomada de publicação em TESTE

Ensaio em leitura da skill `erp-continue` em 26/12/2026. O quadro levou ao
[procedimento de publicação e retorno](docs/OPERACAO_DEV_VPS.md#publicação-e-retorno-na-vps-teste)
e ao [repasse operacional na #601](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8097084003).
A candidata `3c193c58` estava conferida em staging no recibo. A consulta
ao `/ready` confirmou a API em `283178ab0` e o banco disponível.
Pendente da Nuvem/HML: aceite do executor API e web, backup recuperável
e destino do retorno. O ensaio terminou na identificação desse bloqueio,
antes da troca de versão, do login e do aceite funcional.

## Certificações históricas V21.5 e V21.6

Três certificações antigas de conclusão e suas seis cópias idênticas com extensão JSX foram retiradas da árvore ativa após busca por consumidores versionados. Elas registram alegações das versões indicadas. O aceite vigente é acompanhado no plano de go-live e no quadro de retomada. Os arquivos originais permanecem consultáveis na revisão arquivada.

[CERTIFICACAO_FINAL_SISTEMA_100_V21_5](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/blob/aabbdf099c369b47f3e1ee7cc272c5c064fe03b9/src/components/sistema/CERTIFICACAO_FINAL_SISTEMA_100_V21_5.md) · [CERTIFICACAO_FINAL_TOTAL_V21_5](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/blob/aabbdf099c369b47f3e1ee7cc272c5c064fe03b9/src/components/sistema/CERTIFICACAO_FINAL_TOTAL_V21_5.md) · [CERTIFICACAO_OFICIAL_100_V21_6_FINAL](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/blob/aabbdf099c369b47f3e1ee7cc272c5c064fe03b9/src/components/sistema/CERTIFICACAO_OFICIAL_100_V21_6_FINAL.md)

## HML — incremento de paginação de Cadastros

A correção de paginação contextual da #1082 foi reaplicada isoladamente sobre a base de homologação. O build de produção e 25 testes de leitura e contexto passaram. A tabela montada em DOM simulado exibiu duas páginas de 20 itens e voltou à primeira página ao trocar de empresa. CI, pacote HML e aceite operacional pendentes.

## KPI — estados do relatório financeiro do módulo (21/12/2026)

Retomada #601, HEAD anterior `2b8208d78`, integração `c6da4aa5`. O relatório do módulo mostrava o alerta de contexto ou permissão e ainda renderizava as abas com totais vazios. Acesso negado e falta de contexto passam a ficar só no alerta, sem abas e sem zero. Erro de leitura continua em `data-estado="erro"` e não vira lista vazia. Zero confirmado continua em `data-estado="vazio"` depois da leitura completa. A leitura paginada não marca amostra parcial, porque percorre o histórico em lotes de 200; o P1 de volume segue aberto até a opção B, já que esse percurso ainda baixa o histórico. O filtro textual continua excluindo `2026-12-20T15:00:00.000Z` e `2026-12-21T02:00:00.000Z` no período até 20/12. Prova focada: `tests/relatorio-financeiro-modulo.test.js` 7/7 em São Paulo e em UTC. `tests/estoque-baixo-kpi-tela.test.js` 14/14 e `tests/estoque-baixo-kpi-grupo-contexto.test.js` 1/1. O blob de `useEstoqueDerivedData.jsx` é o mesmo em `3c193c58`, `c6da4aa5` e neste HEAD; Disponível 0,3 − 0,2 com custo R$ 10,05 permanece R$ 1,01. `audit:baseline`, lint (0 erros, 2 avisos anteriores), typecheck, build e `git diff --check` passaram. `npm test`: 3266 passaram; 2 falhas já presentes no HEAD anterior (baseline de publicação sem o ancestral `e36231b3`, e inventário legado de mesmo tamanho). Dashboard, relatório de Relatórios (#886/#832) e hook de Estoque não foram editados. Sem merge e sem HML/VPS.

## KPI — #921 alinhada à integração da #920 (21/12/2026)

A integração avançou para `24d89386d` com a #920. O conflito da #921 ficou só em `STATUS_DO_PROJETO.md`. Os registros do relatório financeiro e da subtração decimal do Disponível foram preservados. O cálculo do relatório não mudou neste alinhamento e continua aguardando a opção B, porque o filtro textual ainda exclui vencimentos válidos do dia civil de São Paulo. Sem merge da #921 e sem HML/VPS.

## KPI — desconto que zera o recebimento no relatório financeiro (20/12/2026)

Revisão Bugbot 4994754940 da #921, HEAD anterior `1947b80eb`, integração `935de651`. A baixa múltipla grava o líquido: valor + juros + multa − desconto. Com valor 100 e desconto 100, `valor_recebido` fica 0 e o relatório somava R$ 100,00, porque todo zero voltava ao valor do título. O zero continua caindo no valor só quando o líquido ainda é positivo, como no padrão da baixa em lote. Líquido zerado pelo desconto permanece R$ 0,00. Recebimento parcial de R$ 40,00 com desconto de R$ 60,00 continua R$ 40,00. Dashboard, relatório de Relatórios e hook de Estoque não foram editados.

## KPI — relatório financeiro do módulo Financeiro (20/12/2026)

Fila #601, integração `935de651`. O relatório montado em Financeiro lia `ContaReceber` e `ContaPagar` com limite 5000; o leitor local corta em 500. Com 501 títulos recebidos, o único de R$ 10,25 ficou na segunda página e a primeira leitura somou R$ 500,00. A leitura paginada em lotes de 200 soma R$ 510,25. O rótulo do gráfico usava `toFixed(0)` e mostrava R$ 10 para R$ 10,25. A soma `10,10 + 10,20` em ponto flutuante dava `20,299999999999997`; em centavos o total é R$ 20,30. O filtro de período comparava texto e excluía vencimento `2026-12-20T15:00:00.000Z` quando o fim era `2026-12-20`. A provisão usava `new Date(data)` e incluía vencido; agora usa o dia civil de São Paulo, mantém o vencimento de hoje e deixa o vencido de fora. Cancelado não entra na provisão. Troca CPA → 3Z → CPA devolve R$ 10,25, R$ 3,40 e R$ 10,25. Erro de leitura não aparece como zero. Dashboard, `RelatorioFinanceiro` de Relatórios e o hook de Estoque não foram editados. A #919 e a #920 continuam com a correção do saldo disponível.

Revisão da #921: `2026-12-21T02:00:00.000Z` é 20/12 em São Paulo. Em UTC o filtro antigo excluía esse título do período até 20/12, enquanto a provisão o mantinha em R$ 10,25. O filtro passou a usar o mesmo dia civil. Título recebido com `valor_recebido` 0, padrão da baixa em lote, voltou a somar o valor do título: R$ 100,00. A leitura paginada permanece porque `countEntities` não soma por forma nem por aging, e o relatório precisa do recorte além da primeira página.

Prova focada: `tests/relatorio-financeiro-modulo.test.js` 6/6 em São Paulo e em UTC. O arquivo novo extrai o cálculo do relatório existente para o teste importar a regra sem duplicar a tela. `audit:baseline`, lint (0 erros, 2 avisos anteriores), typecheck, build e `git diff --check` passaram. `npm test`: 3263 passaram; 3 falhas nesta execução — baseline de publicação e inventário legado, já presentes na base, e limpeza de perfil do Chrome (`ENOTEMPTY`), que passou na reexecução isolada 2/2. Próximo: a Nuvem conferir o SHA e o CI. Paginação do Dashboard e do relatório de Relatórios permanece nas PRs #894, #886 e #832. A agregação por forma e aging continua na leitura paginada porque `countEntities` e `countEntitiesOptimized` só contam.
## VPS TESTE — prévia de arquivos da troca 3c193c58 → 283178ab0

Recorte da #601 (7967547921). A Nuvem conferiu o TAR e o ZIP oficiais e executou `scripts/vps/hml-rehearse-runtime-pair.mjs` em loopback. API e web serviram `283178ab0` → `3c193c58` → `283178ab0`, com HTTP 200 em `/health`, marcadores coerentes e HTML e JavaScript dos pacotes. Em todas as fases, `/ready` retornou 503 com o cliente sem banco. O aceite da troca operacional ainda exige o procedimento aprovado pelo responsável HML, ensaio no executor autorizado e comprovação de `/ready` 200 e acesso autenticado após publicação pelo HD.

## KPI — subtração decimal do saldo disponível (20/12/2026)

Fila #601, comentário 7893150922, integração `935de651` após o merge da #905. Com custo R$ 10,05, o saldo 0,3 − 0,2 virava `0,09999999999999998` na subtração em `Number` e o Disponível saía R$ 1,00; o saldo 0,1 − 0 já saía R$ 1,01. O mesmo ocorria com os textos `'0.3'`, `'0.2'` e `'10.05'`. O hook passou a subtrair o estoque atual e o reservado em dígitos decimais e só então multiplicar pelo custo e arredondar a linha ao centavo. Os quatro casos devolvem Disponível R$ 1,01. Reservado de 0,2 × 10,05 permanece R$ 2,01. Custo médio zero, a fronteira 1,005 e o controle 10,255 continuam cobertos pelos testes anteriores. Prova focada: `tests/estoque-baixo-kpi-tela.test.js` 14/14 e `tests/estoque-baixo-kpi-grupo-contexto.test.js` 1/1, com `TZ=America/Sao_Paulo` e com `TZ=UTC`. `audit:baseline`, lint (0 erros, 2 avisos anteriores), typecheck, build e `git diff --check` passaram. `npm test`: 3259 passaram; 2 falhas já presentes neste clone e nesta base (baseline de publicação e inventário legado). Dashboard, relatório financeiro, relatório de estoque, `Estoque.jsx` e `KPIsEstoque` não foram editados. Próximo: a Nuvem conferir o SHA e o CI. Sem merge e sem HML/VPS.

## KPI — centavo de fronteira no custo médio 1,005 (20/12/2026)

Fila #601, revisão independente da #905 em `a42a6eb8`, HEAD anterior `b0ca5cc80`, integração `8f6d3f84`. Com custo médio 1,005, estoque atual 2 e reservado 1, `Math.round(quantidade * custo * 100)` usava o produto binário `100.49999999999999` e devolvia R$ 1,00 em Reservado e em Disponível. A linha decimal arredondada ao centavo é R$ 1,01 nos dois cartões. O hook passou a multiplicar a quantidade pelo custo em dígitos decimais e só então arredondar a metade para cima. Custo médio zero continua zero e não cai para a aquisição. O controle 10,255 × 90 permanece R$ 922,95, e 10,255 × 10 permanece R$ 102,55. Prova focada: `tests/estoque-baixo-kpi-tela.test.js` 13/13 e `tests/estoque-baixo-kpi-grupo-contexto.test.js` 1/1, com `TZ=America/Sao_Paulo` e com `TZ=UTC`. `audit:baseline`, lint (0 erros, 2 avisos anteriores), typecheck, build e `git diff --check` passaram. `npm test`: 3247 passaram; 2 falhas já presentes neste clone e nesta base (baseline de publicação e inventário legado). Dashboard, relatório financeiro e relatório de estoque não foram editados. Próximo: a Nuvem conferir o SHA corrigido e o CI antes de integrar.

## KPI — leitura de grupo da tela Estoque e leitor contextual (20/12/2026)

Revisão 4994520260 da #905, HEAD `a42a6eb8b`, integração `8f6d3f84`. A revisão 4994520260 afirmou que a visão de grupo da tela omite produto gravado só com `empresa_id`, porque `Produto.filter` não recebe os ids das empresas. No cliente local, `Produto.filter` e `entityListSorted` expandem o filtro de novo e exigem o alias do grupo. Com o mesmo banco sintético, a visão de grupo devolveu `com-grupo` e `outra-empresa` nos dois leitores. O produto `so-empresa`, sem campo de grupo, ficou de fora dos dois. `outro-grupo` ficou de fora. Na visão da empresa, os dois leitores devolveram só `com-grupo`. A leitura paginada da #905 não divergiu do leitor contextual. `Estoque.jsx` não foi alterado neste retorno. Dashboard e relatório financeiro permaneceram nas PRs reservadas.

Prova focada: `tests/estoque-baixo-kpi-tela.test.js` 13/13 e `tests/estoque-baixo-kpi-grupo-contexto.test.js` 1/1, com `TZ=America/Sao_Paulo` e com `TZ=UTC`. O arquivo novo existe só para extrair a prova do cliente local, porque o contrato anterior passou de 600 linhas. `audit:baseline`, lint (0 erros, 2 avisos anteriores), typecheck, build e `git diff --check` passaram. `npm test`: 3247 passaram; 2 falhas já presentes neste clone e nesta base (baseline de publicação e inventário legado). Dashboard e relatório financeiro não foram editados. Próximo: a Nuvem conferir a revisão 4994520260. A paginação do Dashboard e do relatório financeiro continua nas PRs #894, #886 e #832.

## KPI — custo médio multiplicado antes do arredondamento (20/12/2026)

Fila #601, revisão da #905 no comentário 4994520266, HEAD anterior `2369288e8`. `custoUnitarioCentavos` arredondava o custo unitário para centavos antes de multiplicar pela quantidade. Com custo médio 10,255, disponível 90 e reservado 10, a regra antiga somava R$ 923,40 e R$ 102,60. Multiplicar a quantidade pelo custo e só então arredondar a linha, como `#876`, resulta em R$ 922,95 e R$ 102,55. Custo médio zero continua zero. A integração avançou para `8f6d3f84` sem alterar os arquivos de KPI deste recorte. Dashboard e relatório financeiro não foram editados. Prova focada: `tests/estoque-baixo-kpi-tela.test.js` 13/13 em São Paulo e em UTC. `audit:baseline`, lint (0 erros), typecheck, build e `git diff --check` passaram. `npm test`: 3246 passaram; 2 falhas já presentes na base.

## KPI — segunda página de estoque e inadimplência (20/12/2026)

Fila #601 (7892540954), integração `eec361dc`, #905 `0206a8127`. A paginação do Dashboard e do relatório financeiro ficou nas PRs já abertas: `Dashboard.jsx` na #894 `0cde8956` e `RelatorioFinanceiro.jsx` na #886 `c825f73e` / #832 `814d9ac1`. Esses arquivos não foram editados. #894 ainda lê Produto e ContaReceber com 9999. #886 e #832 também leem 9999; #886 avisa amostra a partir de 500 e bloqueia CSV, #832 torna totais indisponíveis no teto 500.

Comparação com 501 registros, data civil 20/12/2026 em São Paulo. O único produto ativo no mínimo, custo médio zero, ficou só na segunda página da leitura do Dashboard (`p-500`). O único título vencido de R$ 10,25 ficou só na segunda página (`cr-500`). Na primeira página o derivado do Dashboard contou estoque baixo 0 e valor vencido R$ 0,00; o cartão, com amostra de 500 e teto de confiabilidade 200, fica `parcial` e mostra `Parcial`. O widget de estoque crítico recebe a contagem crua 0. O `RelatorioFinanceiro` da integração, aberto pelo mesmo clique, soma 0 títulos e R$ 0,00, sem aviso de amostra. Com a lista completa, estoque baixo é 1 e a inadimplência é 1 título de R$ 10,25. A tela Estoque da #905 pagina e conta 1. O `RelatorioEstoque` da integração lê 200 e ordena por estoque; o produto crítico ficou na terceira página, e a regra ainda é `<`.

Prova focada: `tests/estoque-baixo-kpi-tela.test.js` 12/12 com `TZ=America/Sao_Paulo` e com `TZ=UTC`. `audit:baseline`, lint (0 erros, 2 avisos anteriores), typecheck, build e `git diff --check` passaram. `npm test`: 3245 passaram; 2 falhas já presentes neste clone e nesta base (baseline de publicação e inventário legado). Próximo: a Nuvem conferir a paginação nas PRs #894, #886 e #832. A #905 permanece sem alterar Dashboard e relatório financeiro.

## KPI — valor reservado e disponível da tela Estoque (20/12/2026)

Fila #601, integração `eec361dc`, branch `cursor/kpi-estoque-baixo-tela-3cfd`, HEAD anterior `e80c073fe`. O hook livre `useEstoqueDerivedData` valorizava Reservado e Disponível só com `custo_aquisicao`. Com três produtos sintéticos, a regra antiga somava R$ 12,00 reservados e R$ 33,00 disponíveis. Com `custo_medio ?? custo_aquisicao` em centavos, custo médio zero permanece zero: R$ 10,35 e R$ 10,45. O produto de custo médio 10,25 deixou de valer 3, e o de custo médio 0 deixou de cair para a aquisição 12.

A leitura desses cartões pedia `filtrarPorContexto('Produto', {}, undefined, 5000)`, e `entityListSorted` devolve no máximo 500. Com 501 produtos, o único saldo valorizado ficou fora da página: disponível R$ 0,00 na leitura limitada e R$ 30,75 na paginação local de `Produto.filter` em lotes de 500. A chave passou a incluir usuário e grupo. Falha da leitura deixa de virar lista vazia. O cartão vigente `KPIsEstoque` ainda chama `toLocaleString` e está reservado em #796; por isso erro, carga e falta de permissão ainda não podem mostrar `Indisponível` nesses dois valores sem alterar o cartão. No modo HTTP a leitura contextual antiga permanece, com o teto do catálogo. `RelatorioEstoque` da integração continua em `custo_medio || custo_aquisicao` e limite 200, reservado em #813/#876. #876 `c73cf5d` já preserva custo médio zero no valor em estoque.

Prova focada: `tests/estoque-baixo-kpi-tela.test.js` 11/11 com `TZ=America/Sao_Paulo` e, junto dos contratos de Dashboard, tipo de produto e cartão protegido, 67/67 com `TZ=UTC`. `audit:baseline`, lint (0 erros, 2 avisos anteriores), typecheck, build e `git diff --check` passaram. `npm test`: 3244 passaram; 2 falhas já presentes neste clone e nesta base (baseline de publicação sem o ancestral `e36231b3`, e inventário legado de mesmo tamanho). Dashboard, relatório de estoque e cartão não foram editados. Próximo: a Nuvem indicar o dono do cartão e do relatório oficial antes de fechar o estado de erro e a fórmula do relatório.

## KPI — teto 500 na leitura do Dashboard e do relatório (20/12/2026)

Fila #601, integração `2de2bbc12`, branch `cursor/kpi-estoque-baixo-tela-3cfd`, HEAD anterior `1db30abc1`. A fórmula de inadimplência e a de estoque baixo continuam compartilhadas quando a lista é a mesma. A leitura não é a mesma acima do teto efetivo: `entityListSorted` limita a 500, e Dashboard e `RelatorioFinanceiro` pedem 9999 sem paginar. Com 501 produtos, o único item no mínimo e com custo médio zero ficou fora da página do Dashboard (contagem 0) e entrou na paginação da tela Estoque (contagem 1). Com 501 títulos a receber, o único vencido de R$ 10,25 ficou fora das duas leituras de 9999. Troca CPA → 3Z → CPA: 1, depois 2, depois 1. Sem permissão, contexto inválido ou erro, a tela Estoque continua `Indisponível`.

`RelatorioEstoque` da integração ainda usa `<` e limite 200. #813 `1c5b768` já conta `Ativo` com `<=`, avisa amostra no teto 500 e ainda valoriza `custo_medio || custo_aquisicao`. #876 `c73cf5d` conta `<=`, preserva custo médio zero e também lê 9999, com aviso de amostra no teto 500. Nenhum desses arquivos foi editado. Dashboard permanece reservado.

Prova focada: `tests/estoque-baixo-kpi-tela.test.js` 8/8 com `TZ=UTC` e, junto de `tests/dashboard-overhaul-contracts.test.js`, 34/34 com `TZ=America/Sao_Paulo`. `audit:baseline`, lint (0 erros), typecheck, build e `git diff --check` passaram. `npm test`: 3241 passaram; 2 falhas já presentes neste clone e nesta base (baseline de publicação sem o ancestral `e36231b3`, e inventário legado de mesmo tamanho). Próximo: a Nuvem indicar quem pagina Produto e ContaReceber no Dashboard e no relatório, sem terceira versão.

## KPI — inadimplência tela × relatório e estoque baixo da tela Estoque (20/12/2026)

Fila #601, integração `2de2bbc12`, branch `cursor/kpi-estoque-baixo-tela-3cfd`. O clique de Inadimplência do Dashboard abre `Relatorios?tab=financeiro&kpi=inadimplencia`. Com a mesma lista e a data civil de São Paulo, `computeDashboardDerivedKpis` e `filterFinancialReportItems` selecionaram 3 títulos e R$ 40,75. Cancelado, Recebido e vencimento de hoje ficaram de fora; `atrasado` e meia-noite UTC do dia anterior entraram. Ressalva: se o agregado HTTP oficial estiver presente, o cartão do Dashboard pode mostrar esse valor, e o relatório continua na lista local. `DashboardInadimplencia` segue em #812/#874.

A tela Estoque contava `estoque_disponivel <= estoque_minimo`. Passou a reutilizar `computeDashboardDerivedKpis` (`Ativo` e `estoque_atual <= estoque_minimo`). A chave da contagem inclui usuário e grupo. Falha, carregamento, revogação ou ausência de contexto mostram `Indisponível` ou `Carregando`, sem zero inventado. No modo HTTP o cartão de estoque baixo continua `—`. `RelatorioEstoque` permanece em #813/#876: ainda usa `<`, limite 200 e ignora `kpi=estoque_baixo`. `ProdutosTab` permanece na #498.

Teste focado: `tests/estoque-baixo-kpi-tela.test.js` e `tests/dashboard-overhaul-contracts.test.js` 30/30 com `TZ=America/Sao_Paulo`. A prova de inadimplência também passou com `TZ=UTC`: o relógio do Dashboard fica no mesmo instante civil de São Paulo usado pelo relatório. `audit:baseline`, lint (0 erros), typecheck, build e `git diff --check` passaram. `npm test`: 3236 passaram; 3 falhas do clone (baseline de publicação e inventário legado), fora deste lote. #724 segue fora da integração. Próximo: alinhar o relatório oficial de estoque quando a Nuvem indicar a PR dona, sem abrir terceira versão do arquivo.

## Obras — reenvio do local principal com vários usos (16/12/2026)

Fila #601 (7781937380), integração `5b66e89a9`, inclui #855 `aba594040` uma vez. O reenvio de um local com ENTREGA antes de FISCAL principal podia trocar o uso em memória e registrar uma mudança inexistente. Em `obraService.ts`, após autorização, trava e leitura por Grupo, Cliente e Empresa, `setPrincipal` preserva o uso já principal sem gravar. Na troca, a auditoria usa o vínculo ativo que voltou como principal na transação.

Ensaios isolados com dados sintéticos e dependências simuladas sobre a #855. Serviço e memória passaram de 11/18 para 18/18. O ensaio com o handler passou de 2/10 para 10/10, incluindo reenvio simultâneo. Regressões de UUID e escopo mantidas (9/9). Próximo passo P0 é conferir R06b e R08 em PostgreSQL 16 no CI e a revisão da composição antes de integrar. Sem operação ou aceite em HML.

## Obras — UUID do local principal (16/12/2026)

Fila #601 (7780307146), base `5b66e89a9`. Em `obraService.ts`, o validador aceitava maiúsculas, mas a comparação literal com o vínculo ativo devolvia 404. Após validar, `setPrincipal` usa o UUID em minúsculas na busca e no repositório, como na restauração. Mantidos o escopo por Grupo, Cliente e Empresa, a autorização e a auditoria na transação.

Ensaios sintéticos isolados com dependências simuladas, sem servidor HTTP ou banco. Serviço e memória passaram de 10/13 para 13/13, incluindo reversão por falha de auditoria. O ensaio do handler com serviço e memória passou de 7/9 para 9/9. Regressões em `runtime06b.test.ts` e `runtime08-postgres-e2e.test.ts`. Próximo passo P0 é conferir o CI com HTTP e PostgreSQL 16 e a revisão da PR antes de integrar. Sem alteração de HML ou aceite.

## Obras — desvinculação de endereço com vários usos (16/12/2026)

Fila #601 (7773013700), sobre #850 `10f86a181` na cadeia de `375cd47b1`. O PostgreSQL desativava todos os usos em um DELETE, mas o serviço auditava apenas o primeiro e a memória deixava outro uso ativo. Em `obraService.ts`, desvincular e restaurar agora compartilham a leitura por Grupo, Cliente e Empresa após a trava, com o RBAC existente. Cada uso alterado recebe uma auditoria na mesma transação ou no lote atômico em memória. `inMemoryObraRepository.ts` desativa todos os usos do local e preserva o principal.

Ensaio isolado dos métodos com dados sintéticos e dependências simuladas, 3/11 antes e 11/11 depois. R06b e R08 ampliados para cobrir falha na segunda auditoria, reversão, reenvio e repetição sem novo registro. Próximo passo P0 é conferir o CI HTTP/PostgreSQL e a revisão da composição antes de integrar a cadeia uma única vez. Sem mudança de schema, HML ou aceite.

## Obras — reversão em memória (16/12/2026)

Fila #601 (7771223494), integração `375cd47b1`, candidata cumulativa sobre #847 `45f7df082`. Em memória, as transações da mesma instância passam a executar em sequência com cópia profunda das obras. Se a primeira auditoria falhar, o vínculo de ENTREGA permanece inativo e pode ser restaurado novamente sem alterar o principal.

Ensaio sintético isolado de métodos do serviço e repositório com dependências simuladas, 2/4 antes e 4/4 depois. R06b ampliado para validar reversão, reenvio e disputa. Conferir o CI da candidata antes de integrar a cadeia uma vez. Sem alteração de PostgreSQL, HML ou aceite.

## Obras — restauração de local de entrega (16/12/2026)

Fila #601 (7769652073), base `375cd47b1`, preserva #845 `b62eddd08`. A restauração de local agora verifica a empresa vinculada à obra e o estado inativo antes de gravar. A auditoria registra cada uso efetivamente reativado. O principal permanece intacto. Ausência ou repetição retorna 404.

Ensaio sintético isolado com guardas simuladas, adaptador HTTP reduzido e PostgreSQL 16.16. Antes passaram 3/8 e depois 8/8. Duas requisições concorrentes produziram 200/404 e uma única auditoria de ENTREGA. Um nono teste confirmou a reversão transacional no PostgreSQL ao falhar a segunda auditoria de usos distintos. Conferir a API e as fixtures completas no CI da candidata antes da integração. Sem operação em HML.

## Comercial 360 — código da tabela de preço (16/12/2026)

Fila #601 (7767976249), base `375cd47b1`, inclui #833 `5c86e535f`. Em memória, a criação ignorava o código informado. Agora preserva os seis dígitos e reserva por grupo, inclusive após inativação. Códigos menores não reduzem a sequência. O campo de legado continua independente. A validação rejeita códigos malformados com 422 antes da escrita.

Em grupo sem tabelas, o ensaio sintético isolado passou de 3/6 para 6/6, sem testes ignorados, com serviço em memória e adaptador HTTP reduzido, RBAC em memória e PostgreSQL 16.16. O código explícito `000042` precede o automático `000043`. Repetir o primeiro com outro nome retorna 409, mantendo duas tabelas e duas auditorias de criação. Conferir CI da candidata com a API completa e a fixture R08 já populada antes de integrar. Sem operação em HML.

## Comercial 360 — UUID do produto na criação de item de preço (16/12/2026)

Fila #601 (7766507093), base `375cd47b1`, preserva #831 `32a1c7e8f`. O serviço em memória retornava 404 ao receber em maiúsculas o UUID de um produto cadastrado em minúsculas. O schema de criação agora normaliza o UUID do produto antes de consultar, gravar e auditar, como já fazia para a unidade.

Ensaio sintético isolado com adaptador HTTP reduzido, RBAC em memória e PostgreSQL 16.16. Antes, 14/15 passaram, com falha em memória. Depois, 15/15 passaram. Em tabelas distintas, ambas as grafias resultaram no mesmo ID canônico. A repetição em caixa inversa retornou 409, com um item e uma auditoria por tabela. Produto de outra empresa retornou 404 sem item nem auditoria. Conferir CI da candidata antes da integração. Sem operação em HML.

## Comercial 360 — UUIDs na consulta de preço (16/12/2026)

Fila #601 (7764586073), base `375cd47b1`, inclui #829 `2c9e8f973`. Em memória, mudar só a caixa do UUID da tabela do cliente trocava R$ 80 por R$ 100. Com o UUID do produto ou da unidade em maiúsculas, a consulta perdia o preço. A busca em resolvePrice agora preserva a chave exata e consulta também a chave canônica de UUID. Grupo e empresa continuam com comparação estrita.

O teste novo falhou em memória e passou no PostgreSQL 16.16 antes do ajuste. Depois passaram 13/13 testes sintéticos focados e 13/13 com as três travas de Preços da #815 `c6f680329`. Nas três variações, preço do cliente até o último dia, padrão após o vencimento e nenhum preço na empresa sem tabela aplicável. Ensaio isolado com adaptador HTTP reduzido e RBAC em memória. Conferir CI da candidata e da composição completa antes de integrar. Sem operação em HML.

## Comercial 360 — origem da tabela de preço (16/12/2026)

Fila #601 (7763228391), base `375cd47b1`, inclui #828 `8f81bc8ff`. O POST aceitava em memória uma origem só com espaços ou fora da lista da migração 013. O PostgreSQL 16.16 recusava ambas com 23514. O schema agora valida as dez origens após aparar espaços, antes da reserva do código. Omitir a origem mantém ERP.

Antes do ajuste, os dois testes novos falharam. Depois passaram 11/11 testes focados e 11/11 com as travas do serviço de Preços da #815 `c6f680329`. Ensaio sintético local em memória e PostgreSQL com adaptador HTTP reduzido e RBAC em memória. As recusas retornaram 422 sem mudar tabelas, sequência ou auditoria. Conferir CI da candidata e da composição completa antes de integrar. Sem operação em HML.

## Comercial 360 — nome da tabela de preço (16/12/2026)

Fila #601 (7761932305), base `375cd47b1`, inclui #827 `ec2d51b02`. O mínimo de um caractere era validado antes da limpeza do nome. A memória aceitou um nome vazio e o PostgreSQL 16.16 recusou a gravação com 23514. O schema compartilhado de criação e edição agora valida o mínimo no texto limpo e mantém o limite de 160 caracteres na entrada aparada.

Os dois testes novos falharam antes da correção. Depois passaram 9/9 testes focados e 9/9 com o serviço de Preços combinado com #815 `c6f680329`. Ensaio local com memória, adaptador HTTP reduzido, RBAC em memória e PostgreSQL sintético. POST e PATCH inválidos retornaram 422 sem alterar tabela, sequência ou auditoria. Nome válido é limpo e o PATCH sem nome mantém o valor. Conferir o CI da PR e da composição completa antes de integrar. Sem operação em HML.

## Comercial 360 — data da consulta de preço (16/12/2026)

Fila #601 (7760735437), base `375cd47b1`, inclui #826 `ae348318e`. A conversão por Date aceitava ano zero em três consultas e o PostgreSQL recusava a data com 22008. As consultas direta, de cliente e de venda agora reutilizam a regra de calendário do cadastro antes de buscar preço. Datas inválidas retornam 422. A omissão mantém o dia de São Paulo.

Os dois testes novos falharam antes da correção. Depois passaram 6/6 testes focados em isolamento local e 6/6 com o serviço de Preços combinado com #815 `c6f680329`. O ensaio usou memória e o handler GET preco-cliente em adaptador HTTP reduzido com RBAC em memória e PostgreSQL 16.16 sintético. Conferir CI da PR e da composição completa antes de integrar. Sem alteração de acesso, operação ou aceite em HML.

## Comercial 360 — limite e precisão dos preços (16/12/2026)

Fila #601 (7759631302), base `375cd47b1`, inclui #825 `544cb57cb`. O schema comum dos itens avulsos e em lote limita a parte inteira a 12 dígitos após desconsiderar zeros à esquerda, conforme NUMERIC(18,6). Preserva a representação decimal recebida sem passar por toFixed. Para o máximo exato, enviar a string `"999999999999.999999"`.

Antes, a memória aceitou 1000000000000 e o PostgreSQL 16.16 retornou 22003. O número 999999999999.99 virava 999999999999.98999. Após o ajuste passaram 21/21 testes sintéticos locais e 21/21 com o serviço de Preços da #815 `c6f680329`. Houve dez recusas com 422 sem alteração em tabelas, itens, sequência ou auditoria. O ensaio local usa serviço em memória e adaptador HTTP reduzido com RBAC simulado no PostgreSQL. Conferir o CI da PR e o da composição completa antes de integrar. Sem operação ou aceite em HML.

## Comercial 360 — calendário da vigência de preços (16/12/2026)

Fila #601 (7758495422), base `375cd47b1`, inclui #824 `d2168816c`. POST e PATCH validam o calendário no início e no fim da vigência. Datas inexistentes retornam 422 antes de reservar código, gravar ou auditar. Permanecem válidos 29/02/2028 e fim nulo.

Antes do ajuste, a memória aceitou 29/02/2026 e o PostgreSQL 16.16 retornou 22008. Passaram 18/18 testes sintéticos locais após o ajuste e 18/18 com o serviço de Preços da #815 `c6f680329`. O ensaio usa o serviço em memória e um adaptador HTTP reduzido com RBAC simulado no PostgreSQL. Conferir o CI da PR e da composição completa com #815 antes de integrar. Sem operação ou aceite em HML.

## Comercial 360 — vigência parcial da tabela de preço (15/12/2026)

Fila #601 (7757408410), base `375cd47b1`, inclui #823 `16517bcd6`. O PATCH compara as datas resultantes da edição com os valores persistidos para os campos omitidos. Informar somente um fim anterior ao início agora retorna 422 antes da gravação e da auditoria. Fim igual ao início e remoção explícita com null continuam válidos.

Antes do ajuste, a memória aceitava o intervalo invertido e o PostgreSQL 16.16 disparava 23514. Após o ajuste, 16/16 testes locais passaram, também com os arquivos de Preços da #815 `c6f680329`. Ensaio sintético com serviço em memória e adaptador HTTP reduzido com RBAC simulado no PostgreSQL. Conferir CI da PR e da composição antes de integrar. Sem operação ou aceite em HML.

## Comercial 360 — item repetido no PATCH da tabela de preço (15/12/2026)

Fila #601 (7756200218), base `375cd47b1`. Inclui #822 `3c5440a21` e sua cadeia. O schema normaliza os UUIDs validados nas listas de atualização e inativação antes da verificação de duplicidade.

No PostgreSQL 16.16 sintético da #822, duas grafias do mesmo item permitiam mudar o cabeçalho e o preço duas vezes, com três eventos. Repetir o ID entre listas ou em inativar resultava em 404. Após o ajuste, os três casos retornaram 422 sem escrita nem auditoria. Com dois itens distintos, a atualização e a inativação retornaram 200 com os eventos esperados.

Passaram 14/14 testes locais com HTTP reduzido e RBAC simulado, também com os arquivos de Preços da #815 `c6f680329`. Conferir CI da PR e da composição antes de integrar, sem reaplicar antecessoras. Sem alteração de HML ou aceite.

## Comercial 360 — UUID da unidade principal no item de preço (15/12/2026)

Fila #601 (7755028062), base `375cd47b1`. Inclui a #821 `f281038bb` e suas antecessoras. A validação do item normaliza o UUID da unidade após validar o formato, antes da consulta e da gravação. Preserva a regra de unidades permitidas.

No ensaio sintético com PostgreSQL 16.16, adaptador HTTP reduzido e RBAC simulado, a #821 devolvia 422 para o UUID principal em maiúsculas. Após o ajuste, ambas as grafias retornaram 201 em tabelas distintas com um item e um evento cada. Unidade ativa não permitida manteve 422 sem escrita adicional. Passaram 11/11 casos locais (8 PostgreSQL e 3 em memória), também na composição local dos arquivos de Preços com #815 `c6f680329`. Conferir o CI da PR e validar a composição em CI antes da integração. Sem mudança de HML ou aceite.

## Comercial 360 — UUID da empresa no vínculo de preço (15/12/2026)

Fila #601 (7753741724), base `375cd47b1`. Inclui #820 (`ae2fb958a`) e #817–#819. Com UUID de destino em maiúsculas, o POST de vínculo falhava na auditoria ao comparar o texto recebido com o UUID devolvido pelo PostgreSQL. O serviço agora normaliza o destino validado antes de conferir o grupo, gravar e localizar o vínculo ativo. Mantém as permissões e a transação existentes.

Em PostgreSQL 16.16 isolado com HTTP reduzido, guarda de grupo real e RBAC simulado, reproduzido 500 na #820. Após o ajuste, ambas as grafias retornaram 201 com um vínculo de destino e um evento por tabela. Empresa de outro grupo retornou 409 sem escrita adicional. Sete casos PostgreSQL e dois em memória passaram em duas rodadas e na composição local dos arquivos de Preços com #815 (`c6f680329`). Validar o CI conjunto antes de integrar, sem reaplicar antecessoras. Sem alteração na HML.

## Comercial 360 — restauração do vínculo de tabela de preço (15/12/2026)

Fila #601 (7752449522), base `375cd47b1`. Inclui #819 (`186212a93`), #818 e #817. Duas restaurações simultâneas retornavam 200 e gravavam dois eventos sem estado anterior. Agora o serviço relê o vínculo sob trava e os repositórios reativam apenas um vínculo inativo existente. A segunda operação e a tentativa sobre vínculo ausente retornam 404 sem criar vínculo ou evento.

Ensaio isolado com PostgreSQL 16.16, duas conexões, HTTP reduzido e guardas simuladas. Seis casos R08 e um em memória passaram, também na composição local dos arquivos de Preços com #815 (`c6f680329`). Uma transição auditada, proprietária e padrão preservados. Validar o CI conjunto antes da integração sem reaplicar antecessoras. Sem operação de HML.

## Comercial 360 — desvinculação concorrente de tabela de preço (15/12/2026)

Fila #601 (7750972718), base `375cd47b1`. Inclui #818 (`ba399d9de`) e #817. Quando a troca de B para A confirmava primeiro, a auditoria da desvinculação ainda indicava B como padrão. Em `tabelaPrecoService.ts`, `unlinkEmpresa` agora aguarda a trava do cabeçalho e do vínculo da filial de destino antes de reler no contexto original. O contrato de TabelaPrecoRepository e `postgresTabelaPrecoRepository.ts` usam a transação existente, sem mudanças de schema ou RBAC.

O R08 reproduziu a leitura antiga na #818 em PostgreSQL 16.16 com duas conexões, HTTP reduzido e guardas simuladas. Com a correção, 5/5 em três rodadas e 5/5 na composição local com #815 (`c6f680329`). Nas duas ordens, A ficou como único padrão, a filial proprietária de B permaneceu intacta e houve só dois eventos. A remoção da proprietária de A retornou 409 e a repetição da desvinculação de B retornou 404. Validar o CI conjunto com #815 antes de integrar, sem reaplicar #817 ou #818. Sem operação na HML.

## Comercial 360 — auditoria da troca de tabela padrão (15/12/2026)

Fila #601 (7749375901), base `375cd47b1`. Este lote inclui a proteção da #817 (`cf50b92fa`). Na troca A → B → A, os dois eventos de TabelaPrecoEmpresa ficavam sem `before_data`. Ler antes da trava também gravava um valor desatualizado para A. Agora `setPadrao` trava o cabeçalho e os vínculos ativos da filial em ordem de ID antes de ler o vínculo e auditar a troca na mesma transação.

No PostgreSQL 16.16 isolado, com duas conexões, HTTP reduzido e guardas simuladas, o novo teste R08 reproduziu as duas falhas em ensaios separados. Com a correção, passaram 3/3 em três rodadas e 3/3 na composição local com a #815 (`c6f680329`). As duas trocas registraram falso → verdadeiro, só A ficou padrão, a outra filial permaneceu intacta e a recusa não gerou evento. Conferir o CI conjunto com a #815 antes da integração, sem reaplicar a #817. HML e aceite seguem separados.

## Comercial 360 — tabela de preço padrão e inativação (15/12/2026)

Fila #601 (7747729774), base `375cd47b1`. A definição de padrão travava apenas os vínculos. Em disputa com a inativação, as duas operações retornavam 200 e deixavam a tabela padrão inativa. Em `tabelaPrecoService.ts`, a definição agora trava o cabeçalho antes de revalidar o estado, como faz a inativação. Sem alteração de RBAC ou schema.

Em `runtime08-postgres-e2e.test.ts`, duas ordens verificam 409 se a definição vencer, 404 e preservação do padrão anterior se a inativação vencer, outra Empresa preservada e auditoria apenas da vencedora. No ensaio isolado com HTTP reduzido, guardas simuladas e PostgreSQL 16.16, passaram 2/2 em três rodadas e 2/2 na combinação local com #815 `c6f680329`. Próximo passo é conferir R08 no CI da PR antes da integração. Sem operação na HML.

## HML — sucessora com correção de Condições de Pagamento

A correção da #800 passou no CI de `4dde1995`. A candidata sucessora preserva os marcadores de leitura de Fornecedores e Preços HTTP. CI da sucessora, pacote, recebimento, SHA servido e aceite têm recibos próprios.

Última HML comprovada: API e web em `283178ab0`, /ready 200. O HD Externo precisa do manifesto e dos hashes do novo pacote e do executor aprovado para a troca e o retorno a `283178ab0`. A #795 ficou em staging. O R2 e as cargas conservam decisões próprias. [Recibo do HD Externo](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7734130735)

## Condições de pagamento — PATCH concorrente

O PATCH preserva campos omitidos no servidor e obtém a imagem anterior de auditoria após aguardar a gravação concorrente. No ensaio sintético com duas conexões, editar nome e descrição em ordens distintas preserva as duas mudanças e o código legado. Sem alteração de schema ou instalação em HML.

## Primeira onda — candidata de Cadastros, legado e condições

A composição reúne #792, #767, #765, #774 e #777 com os ancestrais. O recorte de baixas e estornos segue na #794 com validação de compatibilidade de schema própria. Para CPA e Grupo CPA, o recibo de origem informa zero novos aptos para carga. Integrar código, verificar CI, entregar o pacote, instalar e aceitar são marcos separados.

## Comercial 360 — trocas simultâneas de condição padrão (15/12/2026)

Fila #601 (7732252838), sobre #791. Com A padrão, uma troca para B seguida de outra para A antes do primeiro commit registrava A como verdadeiro → verdadeiro. A operação agora trava, em ordem de ID, os vínculos da empresa antes de ler o valor anterior. Preservada a trava contra inativação. Em PostgreSQL 16.16 isolado com duas conexões, métodos extraídos, migrações 014/015, tabelas auxiliares sintéticas e guardas simuladas, passaram 19/24 antes e 24/24 em três execuções após o ajuste. Acrescentada prova HTTP ao R08. Integração e aceite pendentes.

## Comercial 360 — auditoria da condição padrão (15/12/2026)

Fila #601 (7730624903), sobre #790. Ao trocar o padrão da empresa, o registro de auditoria repetia os dados da condição. Agora registra somente o vínculo ativo da empresa, com os identificadores de condição e empresa, ativo e eh_padrao. Em PostgreSQL 16.16 isolado, três casos falharam antes e os 16 passaram após a correção. Prova com métodos extraídos, repositório de auditoria PostgreSQL, tabelas auxiliares sintéticas e guardas simuladas. O R08 HTTP verifica a transição e a preservação da segunda filial. Integração e aceite pendentes.

## Condição de pagamento — definição do padrão e inativação concorrente (15/12/2026)

Fila #601 (7729075233), sobre #789. Em três de quatro disputas, as duas transações confirmavam e a empresa ficava com uma condição inativa como padrão. A definição do padrão agora trava a condição na mesma transação antes de ler seu estado e trocar o padrão. PostgreSQL 16.16 isolado com métodos extraídos, migrações 014/015 e dados sintéticos passou em quatro disputas e nove controles, incluindo isolamento entre empresas e rollback em falha de auditoria. Acrescentados dois casos HTTP ao R08. Integração e HML pendentes.

## Cliente–Empresa — condição de pagamento e inativação concorrente (15/12/2026)

Fila #601 (7727703901), sobre #788. Em nove disputas sintéticas com duas conexões PostgreSQL 16.16, os métodos extraídos permitiram confirmar a gravação do vínculo e a inativação da condição. Agora a restauração e o POST/PATCH com condição explícita bloqueiam a condição e seu compartilhamento na transação. A inativação bloqueia a condição antes de recontar referências. Nas 12 disputas corrigidas houve um sucesso, um 409 e uma auditoria por disputa. Mais 24 controles isolados passaram. Seis cenários HTTP adicionados ao R08. Integração e HML pendentes.

## Cliente–Empresa — concorrência no POST e PATCH com tabela de preço (15/12/2026)

Fila #601 (7726339667), sobre #787. A criação e a edição com tabela explícita agora revalidam sua autorização na transação, após bloquear a tabela usada pela inativação. Mantida a validação inicial de permissão. Em PostgreSQL 16.16 isolado, métodos extraídos e gatilho 013 com dados sintéticos reproduziram oito confirmações duplas na versão anterior. Os oito casos corrigidos registraram apenas o vencedor. Mais dois casos cobriram a inativação entre a validação inicial e a transação. Testes HTTP adicionados ao R08. Integração e HML pendentes.

## Cliente–Empresa — concorrência com inativação de tabela de preço (15/12/2026)

Sobre #786, com duas conexões PostgreSQL 16.16 e dados sintéticos, restaurar o vínculo e inativar a tabela podiam confirmar juntas, deixando um vínculo ativo com tabela inativa. Os dois serviços agora travam a mesma tabela antes de revalidar ou contar referências. Prova isolada com métodos extraídos e gatilho 013, nas duas ordens, antes da escrita e antes do commit. Quatro reproduções antes e quatro casos corrigidos com um sucesso, um conflito 409 e só uma auditoria. Testes HTTP em R08 para as duas ordens. Integração e HML pendentes.

## Cliente–Empresa — tabela inativa na restauração em 15/12/2026

Fila #601 (7723897055), sobre #785. O gatilho 013 verifica o compartilhamento, que pode permanecer ativo após a inativação da tabela. ClienteEmpresaOperations.restore agora consulta a autorização existente na mesma transação e devolve 409 antes de gravar ou auditar sucesso. Mantidos escopo, permissões e preferência nula. Passaram 36 verificações isoladas em PGlite com trechos do serviço e repositórios, incluindo reprodução na #785. O R08 cobre a restauração por HTTP em PostgreSQL 16. Sem prova de inativação concorrente.

## Cliente–Empresa — reativação com tabela compartilhada em 15/12/2026

Fila #601 (7722708210), sobre #784. Restaurar e desbloquear podiam devolver elegibilidade após a revogação da tabela na filial. O repositório PostgreSQL agora inclui as duas preferências no UPDATE dessas transições para disparar 013 e 014. O mesmo tratamento do PATCH devolve 409 sem gravar ou auditar sucesso. Bloquear continua possível. Sem mudança de permissões. Passaram 28 provas isoladas com trechos do repositório e gatilhos em PGlite, incluindo a reprodução anterior. Conferir R08 HTTP/PG16 e CI da composição antes da HML.

## Cliente–Empresa — edição após revogação da tabela de preço em 14/12/2026

Fila #601 (7721571891). Após a revogação da tabela compartilhada com a filial, editar a observação disparava o gatilho 013. O PATCH cadastral agora preserva a tabela e a condição omitidas. Alterar situação, habilitação ou uma das preferências revalida ambas. Tabela revogada explícita continua retornando 404 e o conflito operacional da tabela retorna 409.

## Cliente–Empresa — tabela de preço na criação em 14/12/2026

Fila #601 (7720383519). O POST agora valida a leitura e a autorização da tabela ativa na empresa como o PATCH e grava a escolha no PostgreSQL. Repetir a criação mantém o vínculo. Omissão e nulo em um vínculo novo mantêm o padrão da empresa.

## Cliente–Empresa — desbloqueio em 14/12/2026

Fila #601 (7719358380). Em postgresClienteRepository.ts, o desbloqueio agora revalida a condição pelo gatilho 014. Se a condição estiver inativa ou sem autorização na empresa, o conflito 409 preserva o bloqueio, o motivo e a preferência. O vínculo continua podendo ser bloqueado mesmo após a revogação. Permissões, escopo e auditoria permanecem no serviço existente.

## Cliente–Empresa — restauração do vínculo em 14/12/2026

Na fila #601 (7717858148), a restauração revalida a condição armazenada na mesma atualização do vínculo. Condição inativa ou sem autorização na empresa gera conflito 409 e mantém o vínculo inativo, com a preferência preservada. Condição válida ou nula permite restaurar. A composição inclui a #778.

## Cliente–Empresa — edição com condição indisponível em 14/12/2026

Editar apenas observação comercial do vínculo Cliente–Empresa pode preservar uma condição antes cadastrada mesmo quando ela ficou indisponível. Mudanças de situação, habilitação ou tabela de preço continuam sujeitas à validação da condição e retornam conflito se ela perdeu a autorização. Validado com PostgreSQL descartável, sem carga ou mudança em HML.

## Dashboard Corporativo — total de Clientes ativos em 14/12/2026

No Dashboard Corporativo sobre #763, o cartão de Clientes Ativos substitui a amostra HTTP pela contagem oficial no Grupo autorizado. A consulta usa `ativo=true&limit=0`, preserva zero confirmado e mantém a lista no modo legado. A seleção de Empresa no modo HTTP exibe indisponibilidade enquanto faltar contagem oficial por filial.

## Baixas históricas — identidade do fornecedor em 14/12/2026

Na #601 (7701314209), a comparação do UUID do fornecedor agora aceita variação de caixa no manifesto, no bloco e no retorno SQL. Preserva origem, código literal e snapshots. Com a mesma suíte sintética e SQL simulado, passaram 7/11 na integração, 9/11 na #761 e 11/11 na composição. Próximo passo é conferir o CI e integrar a correção uma só vez.

## Fornecedores — escopo da prévia histórica em 14/12/2026

Na #601 (7701174406), a prévia de baixas históricas de Fornecedores agora reconhece a mesma Empresa quando o UUID varia em maiúsculas e minúsculas. IDs em listas são recusados antes de qualquer consulta. A grafia original e o hash do manifesto são preservados. A contraprova sintética reproduziu duas falhas antes e passou após o ajuste.

## Endereços do legado e UUID do cliente — 14/12/2026

Na #601 (7699430945), a retomada e a reversão recusavam o mesmo cliente quando o UUID vinha com letras maiúsculas. Sobre `283178ab0`, a composição preserva a #731 e compara apenas UUIDs válidos sem distinguir caixa. `legacy_id` e os demais identificadores continuam literais. Em memória, seis casos falharam na #731 e os dez passaram com a correção. A regressão PostgreSQL segue para o CI antes da integração.

## Reversão de endereços legados — 13/12/2026

#601 (7673457478), base `283178ab0`. A reversão usava a chave e o cliente sem confrontar o identificador legado. Em `persistencia-endereco-legado.mjs`, comparar o `legacy_id` com o registro salvo antes de inativar, cancelar uma pendência ou reconhecer uma repetição. Dois testes sintéticos em memória falharam na base e passaram após o ajuste. A suíte `legacy-address-postgres.test.ts` cobre a divergência e a auditoria dentro da transação existente.

## Legado de Clientes — identidade da execução em 14/12/2026

Na composição #757 (`4e0d010e8`), a grafia do UUID podia separar os recibos de uma execução entre lotes. A trava agora usa o UUID em minúsculas e a consulta recupera a grafia original por Grupo, sem alterar o manifesto. Em PGlite isolado com auditoria SQL e Clientes simulados, seis de sete cenários falharam antes e os sete passaram depois.

## Composição de legado, sessão e estoque — 14/12/2026

Base 283178ab0. Reúne #753 cb833171 (inclui #752), #754 a105fb8a e #756 9c37b396. Passaram 74 testes web e 26 de servidor em conjunto. Sem conclusão sobre a causa do sintoma de sessão na HML. Coordenador valida CI e revisão da composição. HD mantém o aceite autenticado e os lotes reais em separado.

## Unidades — reversão de lote interrompido em 14/12/2026

Na #752 (`126afc292`), um ID legado em outra linha impedia reverter a unidade já gravada. O modo exclusivo de reversão conserva os bytes originais e bloqueia vínculos ambíguos. As cinco regressões falharam antes e a suíte de Unidades passou em 21/21 com PGlite após o ajuste. Próximo passo P0 em código é conferir o CI da composição corrigida e integrar uma única vez.

## Retomada do legado — 14/12/2026

Composição de revisão sobre `283178ab0` com #748 (Unidades), #750 (Marcas, inclui #746/#749) e #751 (Clientes, inclui #732). Passaram 21 testes sintéticos no conjunto.

## Legado — consistência do conjunto de arquivos em 14/12/2026

O inventário legado revalida os arquivos e diretórios após o último hash. Em ensaio sintético, recusou o manifesto quando o MDF mudou durante o hash do LDF com tamanho e mtime preservados. Também recusou inclusão tardia e aceitou o par estável. São 15 testes locais. A conferência usa metadados e não substitui uma captura atômica.

## Legado — estabilidade da origem durante o inventário em 14/12/2026

A leitura do inventário rejeita mudança de ctime ou dispositivo durante o cálculo do hash, além das verificações existentes. A regressão sintética altera os bytes sem mudar tamanho ou data de modificação e impede a emissão de manifesto completo com o hash anterior.

## Clientes e Comercial 360 — composição de 12/12/2026

A composição inclui a chave real de resumo CRM (#701), as provas de limite, ordem, versão e procedência (#703–708) e a rejeição de endereços repetidos por variações na grafia do UUID (#709–710). Passaram 59 testes de interface e 15 de servidor. Sem carga de dados.

## Legado de Fornecedores — 14/12/2026, #601 (7703011109)

No ensaio de baixas históricas, valores acima de 2147483647 passavam pela validação JavaScript e podiam falhar no PostgreSQL após a confirmação de blocos anteriores. A prévia e a aplicação verificam os quatro campos inteiros de todo o manifesto antes da primeira transação. Oito regressões falharam na base `283178ab0`. Passaram 18/18 testes com SQL simulado e 22/22 na combinação local dos dois arquivos com #763 `0fb377ffe`.

## Edição de endereços em lote — 12/12/2026

Na base `391f6fb94`, duas edições do mesmo endereço passavam juntas quando a grafia do UUID variava entre maiúsculas e minúsculas. No lote da #601 (7658646305), `parseLocalBatch` uniformiza o UUID apenas na chave de duplicidade por operação. Preserva a grafia original, a ordem e operações distintas. A regressão sintética falhou antes do ajuste e os três casos passaram depois. Com os testes das #707 e #708, passaram 12/12 em isolamento. Aguardam integração e aceite na HML.

## Comercial 360 — reentrada da filial em 12/12/2026

A #699 reúne a correção do CRM e a prova de reentrada da filial. O pacote anterior 7eacc4227 foi recebido pelo HD. A HML ainda serve 2f60ce119 na API e web.

## Leitura de endereços de clientes — 12/12/2026

Lote #601 (7659575200) sobre `391f6fb94`. Na leitura, `snapshotLocais` aceitava duas linhas do mesmo endereço quando o UUID variava em maiúsculas e minúsculas ou espaços externos. A comparação agora segue o validador e mantém a grafia e a ordem dos IDs distintos. As duas falhas foram reproduzidas com transporte simulado. Após o ajuste passaram 3/3 testes e 5/5 com os limites da #705. Integração e aceite na HML pendentes.

## Invalidação do resumo comercial — 12/12/2026

Candidata #699 em revisão. Cobertura local de troca CPA → 3Z durante conversão e atualização do consolidado por ator. Aguardam aceite com login e conferência no destino do pacote cumulativo `7eacc4227`. A #684 foi ensaiada à parte, sem ativação nem carga.

## Ciclo de indicadores e legado — 12/12/2026

Composição de revisão sobre #698 e #665. O Comercial usa o resumo oficial do período para quantidade, valor e ticket de pedidos. A lista operacional segue paginada. O HD confirmou o monitor Windows de #698 e a HML em `2f60ce119`. A revisão do instalador e os cartões novos aguardam validação no destino. Ver HANDOFF.

## Perfis e executor de consulta da #601 — 12/12/2026

Doze perfis com três vagas. Seis testes sintéticos do HD e validação TOML passaram. Ver [protocolo](docs/EQUIPE_601.md). A execução local no Windows requer ativação e recibo. Sem operação em HML.

## Ticket médio comercial — 12/12/2026

O divisor exclui cancelados tal como a soma. Três falhas reproduzidas na base e seis testes focados passaram após a correção. Pendente validar indicador do período completo e aceite com os mesmos filtros em HML.

## Equipe e entrada de pedidos — 12/12/2026

#693 `68d10cc08` mantém três vagas, seis perfis Codex e uma referência de interface. #694 `68b61ba07` restringe a ação Novo pedido no detalhe de Cliente e na janela avulsa. Revisões independentes dos dois SHAs favoráveis. Última leitura HML API/web `2f60ce119`. O HD Externo opera a VPS. Conferir CI e repasse da composição na #601 antes de trocar de versão.

## Comercial 360 — pacote conferido em 12/12/2026

CI aprovado no SHA `510f2b9e7`. A Nuvem verificou API/web, manifesto com 2.240 arquivos, hashes e marcadores de Fornecedores e Preços vigentes do artefato 16568310369. HML ainda em `2f60ce119`. Próximo do HD após a operação da #689: conferir o pacote no destino, proteção, folga e retorno, publicar e validar o fluxo oficial em CPA e 3Z. [Repasse e roteiro](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7649290894)

R2 — `6241d9ce` identifica o pacote de revisão. O HD recebeu as referências dos recibos para localizar os dez arquivos na área privada. Prévia em leitura pendente da confirmação do comando privado e da compatibilidade da proteção pós-DDL com o corte atual.

## HML — #688 publicada em `2f60ce119` (11/12/2026)

API e web conferidas no SHA da #688. HD confirmou contagem sem linhas e paginação em CPA e 3Z. Grupo CPA confirmou paginação e contagem sem linhas, com associação de filtros pendente. Novo Pedido em CPA não abriu no ensaio, bloqueando a busca no seletor do Comercial. Correção do botão Abrir em Pessoas na #689 com oito testes locais aprovados. [HANDOFF](docs/HANDOFF_ATUAL.md)

## HML — contagens sob demanda em `de1b3a358` (11/12/2026)

API e web servem `de1b3a358`. O HD confirmou o aceite de rede da #687 em Grupo CPA, CPA e 3Z. A #688 foi integrada em `2f60ce119` com CI aprovado, pacote repassado e hashes confirmados pelo HD Externo no destino. Publicação e aceite da #688 pendentes. [Publicação](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7632125334) · [HANDOFF](docs/HANDOFF_ATUAL.md)

## HML — Produtos ativos em serviço (11/12/2026)

API e web servem `83185a125`, com leitura de Fornecedores e Preços vigentes ativas. O HD verificou 273 Produtos ativos em Dashboard, Estoque e grade em CPA e 3Z. Grupo CPA confirmou o mesmo total nas três telas após estabilizar o contexto. [Complemento](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7630502613) [Aceite CPA e 3Z](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7630444232) [Recibo](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7630391190) · [HANDOFF](docs/HANDOFF_ATUAL.md)

## HML — busca por código de Fornecedores publicada (11/12/2026)

API e web servem `b4b4a083`, com retorno `1d7c580e` preservado. HD Externo confirmou o aceite da busca de Fornecedores em Grupo CPA, CPA e 3Z e zero oficial em Preços vigentes na CPA e na 3Z. Naquele checkpoint, Preços históricos ainda estava sem tabela. O HANDOFF registra a aplicação posterior do esquema e do SELECT, com a rota desligada e a tabela vazia. [Evidências e responsáveis](docs/HANDOFF_ATUAL.md)

## HML — Fornecedores e Preços com aceite parcial em 1d7c580e (11/12/2026)

API e web servem `1d7c580e`. O HD confirmou total 789, duas páginas e busca vazia com total zero em Grupo CPA, CPA e 3Z. Preços mostrou zero oficial em CPA e 3Z. Falta confirmar a primeira abertura em CPA e 3Z e busca positiva de Fornecedores. O ensaio de Preços históricos passou no clone com o manifesto privado. [Evidências e responsáveis](docs/HANDOFF_ATUAL.md)

## HML — Preços e total de Produtos (11/12/2026)

API e web servem `2be12a65`. O HD Externo conferiu os 2.241 arquivos de `6b3f0c10` e responde pelo aceite da versão atual, prévia e publicação de Preços. A Nuvem validou localmente a correção do total de Produtos em Cadastros e Estoque. CI e confirmação autenticada seguem na fila. [Evidências e responsáveis](docs/HANDOFF_ATUAL.md)

## HML — execução e próxima ação (08/12/2026)

- Réplica criptografada do backup `3e7ce19f` baixada do Drive e conferida por SHA-256 antes e depois da descriptografia. HD preservado. Próximo: Nuvem validar proteção oficial; HD Externo revalidar retorno antes de publicar Clientes. [Recibo](docs/HANDOFF_ATUAL.md).

- A segunda limpeza autorizada liberou 479.039.488 bytes. Folga medida de 22.086.840.320 bytes; faltam 676.095.046 para a restauração gerenciada. Clientes ainda aguarda proteção oficial e retorno; R2 não executado. [Recibo](docs/HANDOFF_ATUAL.md).

- HD Externo liberou 332.914.688 bytes e conferiu o staging privado de `117b6ac0`. A API segue em `1936c057`, sem troca de versão. A medição de 21.607.890.944 bytes livres cobre a reserva simples, mas falta proteção oficial: backup `3e7ce19f` restaurado e conferido no HD, sem ACK externo oficial, com rotina agendada em falha. Próximo: validar a proteção externa com a Nuvem e revalidar retorno. R2 separado, 0 gravados. [Recibo](docs/HANDOFF_ATUAL.md).

## Fornecedores — edição do mestre existente (08/12/2026)

Codex implementou PATCH com revisão obrigatória, RBAC de edição no Grupo e auditoria transacional. O contrato preserva procedência e códigos legados. Contato e endereço de cobrança exigem permissões específicas no servidor, verificadas na transação antes e depois da escrita. O PATCH grava somente as colunas alteradas. A auditoria guarda antes e depois dos campos alterados com o sanitizador canônico, revisão e origem, na mesma transação. A contraprova PostgreSQL 16 com permissão SQL limitada a e-mail e metadados passou em 18/18 testes. Passaram 23/23 testes HTTP e de importação com dados sintéticos, incluindo rejeição em modo somente leitura, revisão antiga e reimportação após edição.

Próximo Codex: acompanhar CI e validar a edição em clone com perfil efetivo. Antigravity usa o contrato registrado na matriz após a validação. Criação operacional e campos fiscais ou bancários dependem da revisão de schema e fonte.
## Preços vigentes #609 — gravação atômica (08/12/2026)

Codex recompôs o recorte de backend de `9e0a59f8` sobre `3f407936`. Passaram 16/16 testes, incluindo rollback de cabeçalho e itens, RBAC, concorrência e releitura HTTP após reinício com código sintético `001`.

Contrato para Antigravity: POST da coleção aceita `itens[]`; PATCH da tabela aceita `itens.criar`, `itens.atualizar` por ID e `itens.inativar` por ID, na transação do cabeçalho. Usar IDs mestre de produto e unidade. A integração do formulário depende da revisão do contrato e do aceite autenticado no clone. A origem e o vínculo da tabela 001 real seguem com HD Externo. Preços históricos #630 mantém a revisão própria.

## Carteira SCI — contrato de conciliação (08/12/2026)

O [mapa canônico](docs/LEGADO_MAPEAMENTO_CANONICO_RASCUNHO.md) fixa os campos mínimos por Empresa, modalidade e corte. O HD Externo deve gerar o relatório nativo do SCI e o recibo sanitizado. O Codex prepara a prévia após receber a prova. Escrita e saldo em HML seguem pendentes.

## HML e migração — capacidade e próxima ação (08/12/2026)

- API e web servem `1936c057`; candidata oficial `117b6ac0` com CI e pacote verificado no HD, ainda não instalada. R2 autorizado: 0 gravados, 1.469 pendentes. Na última medição de 21.306.302.464 bytes livres, faltavam 168.534.016 bytes para a reserva simples e 1.456.632.902 bytes para o backup gerenciado. O upgrade pago foi descartado. O HD Externo verifica cópias externas, restauração e dependências das duplicatas antes de medir novamente a folga, a proteção e o retorno por operação. [Recibo](docs/HANDOFF_ATUAL.md).

## Fiscal R2 — autorizado, bloqueado por folga (07/12/2026)

- Vinícius autorizou os 1.469 locais fiscais inativos de `9e310bb0`/`6241d9ce`, só HML. Proteção gerenciada e destino passaram em READ ONLY; faltam 150.908.928 bytes só para atingir 20 GiB, antes de temporários. Zero gravados. Próximo: providenciar folga técnica, revalidar e aplicar com a mesma autorização. R3 separado. [Recibo](docs/HANDOFF_ATUAL.md).

## Fiscal R2 — proteção para decisão (07/12/2026)

- 1.469 locais fiscais incompletos/inativos, manifesto `9e310bb0`. Prévia 1.469/1.469 e zero colisões. Backup gerenciado fixado `3e7ce19f`: cópia no HD relida pelo SHA e 38/38 tabelas iguais à HML por conferência READ ONLY. Próximo HD Externo: receber decisão específica, revalidar proteção/folga no ato e manter R3 fora. Nenhuma escrita. [Recibo](docs/HANDOFF_ATUAL.md).

## Migração — proteção para as próximas cargas (07/12/2026)

- Backup gerenciado: faltam 1.425.896.518 bytes de folga no filesystem do agendador, em medição com tamanho do banco reconferido em READ ONLY. Próximo HD Externo: liberar folga verificada ou obter admissão formal da proteção externa restaurada. Pacote das 10.104 baixas `31da310c` verificado no HD e na VPS, somente para revisão. [Recibo](docs/HANDOFF_ATUAL.md).

## Migração — prévia fiscal revalidada (07/12/2026)

- R2: 1.469/1.469 pré-imagens coincidentes na HML em leitura, zero colisões e ACL fechada; sem gravação. Histórico de Fornecedores: 10.104 ensaiados em clone com retomada e sem duplicatas. Proteção externa restaurada precisa ser admitida pelo procedimento ou substituída pela rotina oficial; autorizações ainda pendentes.
- Clientes CADASTRAL e carteira EMP03: falta fonte nativa com finalidade e leitor isolado compatível ou export autorizado. Contrato de campos e andamento do teste autenticado no [HANDOFF](docs/HANDOFF_ATUAL.md).

## Clientes — 1.469 locais fiscais ensaiados (07/12/2026)

- R2 `6241d9ce`: ensaio integrado de supervisor no clone confirmou 1.469 locais fiscais, 1.469 auditorias, fechamento após interrupção e repetição sem janela. Próximo: decisão específica de escrita, conferência final de proteção/folga e execução apenas na HML se os controles passarem. [Recibo](docs/HANDOFF_ATUAL.md).

- Janela de escrita candidata ensaiada com pin de clone: alvo divergente recusado, um commit seguido de interrupção, fechamento em outro processo, retomada sem duplicata e reversão auditada. Próximo: fixar worker/supervisor operacionais e a decisão específica. [Recibo](docs/HANDOFF_ATUAL.md).

- Chaves definitivas `9e310bb0`: ensaio integral, repetição sem duplicatas e reversão auditada no clone. Backup agendado `3e7ce19f` com restauração registrada, 38/38 iguais à HML e SHA conferido no HD. Próximo: ensaiar a janela candidata e fechar decisão específica. [Recibo](docs/HANDOFF_ATUAL.md).

- Prévia ao vivo HML: 1.469/1.469 correspondem à pré-imagem, zero conflitos, principal restrito e janela fechada. Backup fresco bloqueado por déficit de 1.018.377.286 bytes no volume do agendador. Próximo: fechar a proteção e o pacote exato antes da decisão de escrita. [Recibo](docs/HANDOFF_ATUAL.md).

- HD Externo: coorte fiscal inativa `771eace1`, 1.469 conciliações no clone, repetição e reversão integrais, zero ativos e ACL fechada. R3 separado. Próximo: decisão de escopo, prévia e proteção atuais da HML, manifesto e janela de escrita exatos. [Recibo](docs/HANDOFF_ATUAL.md).

## Clientes — fonte cadastral em investigação (07/12/2026)

- Ensaio EXETPS original concluído em leitor isolado: `ClientesOportunidades` e `VendaExternaCliente` têm zero linhas nesse corte. Próximo: verificar a origem do endereço na tela ou export do `CADCLI.EXE`, sem classificar fiscal, cobrança ou entrega como cadastral. [Recibo](docs/HANDOFF_ATUAL.md).

- HD Externo: rótulo `Endereço Cadastral` localizado no binário nativo `CADCLI.EXE` do acervo, sem execução. Próxima prova: abrir a cópia isolada, identificar qual campo a tela usa e verificar se a finalidade é distinta de cobrança, fiscal e entrega. [Hash e limites da evidência](docs/HANDOFF_ATUAL.md).

- HD Externo: `ClientesOportunidades` é uma fonte candidata identificada no catálogo EXETPS, não um endereço cadastral comprovado. O ERP já possui os campos estruturados e as finalidades distintas. Próximo: comprovar o significado do campo no SCI ou no export nativo, rodar contagens no leitor isolado e só então preparar prévia. Nenhuma carga nova. [Evidência e contrato](docs/HANDOFF_ATUAL.md).
## Cliente360 — Cadastro fail-closed na UI (05/12/2026)

- Nuvem: branch `cursor/cliente360-cadastro-fail-closed-3cfd` (base Casa). Botão `central360-abrir-cadastro-cliente` só monta com `cadastroAllowed` (como Novo orçamento/pedido). Remainder em `readBoundaryRemainder` preserva stage51. 38/38 focadas. Sem server/V24/#640/#643. Paralelo #646–#650. [Handoff](docs/HANDOFF_ATUAL.md).

## Clientes — aceite em HML pendente (05/12/2026)

- Baixas históricas de Fornecedores: 10.104 eventos no manifesto `e9af1359`, recuperação e retomada canônicas comprovadas com dados sintéticos. Dossiê de revisão `c207dddd` consolida hashes e proteção, mas não autoriza execução. Próximo: ensaiar artefatos operacionais finais e vincular decisões específicas de acesso e escrita. [Recibo](docs/HANDOFF_ATUAL.md).

- A HML em `1936c057` confirmou os 1.500 Clientes reativados em leitura restrita no banco. No teste com login, o seletor alternou Grupo CPA, CPA e 3Z, mas o cartão de Clientes ficou desabilitado nos três contextos. O clone `acb0e13b` reúne as correções de abertura e edição cadastral e tem CI aprovado. O HD Externo reconstruiu o pacote de ensaio do SHA exato e conferiu o hash na VM (`ba74f048`). A API do clone respondeu no SHA esperado e passou com login sintético em Grupo CPA, CPA e 3Z para listagem, busca por código e segunda página (`eeffae7d`). Próximo do HD Externo: testar a abertura do cartão e a edição com releitura no navegador, em cópia descartável. O recibo do tar original da Nuvem segue separado. [Recibos](docs/HANDOFF_ATUAL.md).
- Endereços fiscais: dois candidatos inativos ensaiados no PostgreSQL restaurado, com retomada e reversão. Na HML `1936c057`, a consulta somente leitura confirmou a janela fechada. Recuperação com divergência passou no clone. O dossiê R3 `7f4b2041` aguarda decisão específica do Vinícius para dois endereços fiscais inativos do Grupo CPA. Após a decisão, o HD Externo revalida destino, backup, cópia externa, ator, papel e pré-imagens. [Handoff](docs/HANDOFF_ATUAL.md).
- Legado: os seis objetos do recorte têm cobertura verificada na VPS pelos recibos; a EMP03 está representada por diferencial e não foi aberta ali. Nenhum reenvio necessário para esse recorte. [Recibos e próximo passo](docs/HANDOFF_ATUAL.md).

## Comercial — orçamento direto validado no PostgreSQL (05/12/2026)

- `77403099`, 2/2 no PostgreSQL sintético: CRUD de orçamento, isolamento por Empresa e rollback de auditoria e sequência. Aceite do formulário autenticado no pacote exato continua pendente. [Recibo](docs/HANDOFF_ATUAL.md).

## Comercial — conversão autenticada verificada (05/12/2026)

- `77403099`: 1/1 no cenário R40 HTTP com Bearer sintético, PostgreSQL real de ensaio, conexões restritas, replay e recusas por escopo. Aceite do tar e do formulário com login continua pendente. [Recibo](docs/HANDOFF_ATUAL.md).

## Comercial — 13 contratos HTTP aprovados (05/12/2026)

- SHA `77403099`, VM do HD: 13/13 em Orçamento/Produto–Empresa, incluindo escopo, RBAC e rollback de auditoria. Aceite do tar com login continua pendente. [Recibo](docs/HANDOFF_ATUAL.md).

## Comercial — R41 aprovado no SHA 77403099 (05/12/2026)

- Teste oficial com PostgreSQL sintético no HD: 2/2, zero ignorados. Não substitui POST com login no pacote candidato nem valida a policy candidata via HTTP. [Recibo](docs/HANDOFF_ATUAL.md).

## Produto–Empresa — FOR SHARE validado no clone (05/12/2026)

- Papel efetivo: comprovada a diferença entre SELECT e FOR SHARE. Policy candidata permitiu o bloqueio apenas na Empresa vinculada, sem alteração do Produto ou acesso cruzado; rollback conferido. Próximo: POST autenticado no pacote candidato exato. HML intacta. [Recibo](docs/HANDOFF_ATUAL.md).

## Produto–Empresa — 041 e rollback validados (05/12/2026)

- HML tem a chave composta requerida e não tem `produto_empresas`. No clone restaurado, 041 criou tabela vazia com RLS forçada e sem grants para `PUBLIC`; rollback preservou funções e Produtos. Próximo: aceite no pacote candidato exato, sem aplicação automática na HML. [Recibo](docs/HANDOFF_ATUAL.md).

## Leitor SQL — volume separado dimensionado (05/12/2026)

- VPS não tem segundo filesystem de dados montado. Os três pares exigem 14,23 GB brutos; prever 20 GiB livres em volume separado ou usar leitor isolado no HD. Nenhum recurso contratado ou banco aberto. [Recibo](docs/HANDOFF_ATUAL.md).

## Transferências — leitor encontrado, variante EMP03 distinta (05/12/2026)

- Leitor nativo isolado da VPS contém um par de trabalho com hashes diferentes dos do HD. Não iniciar como substituto. Próximo: volume privado separado, leitor isolado com acesso ao HD ou export nativo. [Capacidade e recibo](docs/HANDOFF_ATUAL.md).

## Transferências — consulta isolada pronta (05/12/2026)

- Consulta privada no HD preparada e validada por ScriptDom T-SQL 160. Falta executor SQL compatível com as três cópias READ_ONLY para ler a auditoria real. Nenhum vínculo aprovado ou gravado. [Recibo](docs/HANDOFF_ATUAL.md).

## Transferências — trilha de auditoria identificada (05/12/2026)

- SCI referencia o evento de inclusão em `AuditoriaSistema`, com campos candidatos a ligar Empresa e lançamento. Falta consultar linhas reais na cópia isolada. Não equiparar lançamento, sequência e `NUMEROTI`. [Recibo](docs/HANDOFF_ATUAL.md).

## Transferências — mapeamento de Empresa na EXETPS (05/12/2026)

- O relatório do SCI liga origem e destino do cabeçalho EXETPS a `Empresas.CODIGOEMPRESA`. Falta provar a ponte com `NUMEROTI` dos quatro eventos EMP03. Zero aptos, sem carga. [Recibo](docs/HANDOFF_ATUAL.md).

## Transferências EMP03 — fonte candidata identificada (05/12/2026)

- Quatro eventos conferidos em leitura, zero com as duas pontas no destino. O SCI referencia cabeçalho e itens de transferência na EXETPS; falta comprovar a ponte para `NUMEROTI` e resolver Empresa/local. Zero aptos. [Recibo](docs/HANDOFF_ATUAL.md).

## Revenda — lista de conferência preparada (05/12/2026)

- 224 materiais conciliados por código e ID de destino em lista privada conferida na VPS e no HD. Zero aptos sem o relatório nativo com Empresa, unidade, local e corte. [Recibo](docs/HANDOFF_ATUAL.md).

## Revenda — relatório nativo identificado (05/12/2026)

- As 224 linhas prioritárias vêm de `EMP03.dbo.EstoqueMateriais`, sem campos de Empresa, local ou corte. `CONTREST.EXE` contém os rótulos da conferência Grupo × Empresa e do inventário relativo à data. Próximo: abrir os relatórios em SCI isolado e conciliar o export. Nenhuma linha apta. [Recibo](docs/HANDOFF_ATUAL.md).

## Revenda — recorte prioritário de 224 saldos (05/12/2026)

- Entre as 316 linhas com Produto correspondente, 224 não têm segunda ocorrência no export. As outras 92 ficam separadas, 84 marcadas com saldo divergente. Priorizar relatório nativo para as 224, sem assumir que estão aptas. [Recibo](docs/HANDOFF_ATUAL.md).

## Estoque de Revenda — recorte de conciliação identificado (04/12/2026)

- `SALDOS-REVENDA-001`: 316 de 1.473 linhas correspondem por código legado a 270 Produtos da HML. Zero aptos sem comprovar Empresa, unidade de origem, local e corte. Próximo: buscar o relatório nativo desse recorte e separar códigos repetidos. O delta exato da #626 não apareceu na busca adicional na VM. [Recibo](docs/HANDOFF_ATUAL.md).

## Baixas #626 — prévia atual concluída (04/12/2026)

- HML `1936c057`: prévia `7b7e850c`, manifesto `e9af1359`, 9.963 + 141 pendentes e zero existentes/escritas. Falta delta renderizado `20f7f96f` com SHA-256 integral para a decisão específica. Clientes: novo rótulo de Empresa no executável SCI, mas zero vínculos operacionais comprovados; reproduzir no SCI isolado. [Recibo](docs/HANDOFF_ATUAL.md).

## Clientes — seletor operacional sem vínculos (04/12/2026)

- O repositório oficial da HML `1936c057` confirmou 17.472 ativos em Cadastros, busca e duas páginas distintas nos três contextos. Seletor em CPA e 3Z retorna zero: não há vínculos Cliente–Empresa gravados. Próximo: provar esses vínculos na origem e preparar prévia separada, sem escrita. Aceite com login segue pendente. [Recibo](docs/HANDOFF_ATUAL.md).

## HML — versão e autenticação HTTP confirmadas (04/12/2026)

- API e web em `1936c057`, saúde HTTP 200 e listagem de Clientes HTTP 401 sem sessão. Grade e seletor com login ainda pendentes por erro 3 na automação local. [Roteiro e recibo](docs/HANDOFF_ATUAL.md).

## EMP03 — cópia integral pronta no HD (04/12/2026)

- HD Externo: MDF/LDF reconstruídos fora da VM e relidos por SHA-256, 8.301.314.048 bytes. Próximo: leitor SQL compatível em Windows isolado, sem conexão a bancos da Empresa, para extrair a carteira SCI por Empresa e corte. Export de Clientes ainda ausente no acervo consultado. [Recibo](docs/HANDOFF_ATUAL.md).

## EMP03 — transporte diferencial concluído (04/12/2026)

- HD Externo: 12.068.011 bytes recebidos na VPS privada. Reconstrução em fluxo conferiu 2/2 SHA-256, cobrindo os 8.301.314.048 bytes do par do HD. Preservar o par-base da VPS, requisito da reconstrução. Próximo: leitura SQL em cópia isolada compatível; nenhum export ou carga ainda. [Recibo](docs/HANDOFF_ATUAL.md).

## Baixas de Fornecedores — proteção atual conferida (04/12/2026)

- HD Externo: `f450a827` confere com 38/38 tabelas da HML. Manifesto `e9af1359` íntegro, 10.104 eventos históricos e 789 mestres preservados; tabela de histórico ausente. Próximo: receber da Nuvem delta renderizado `20f7f96f` e configuração vinculada ao ator para prévia em leitura. Não autorizado gravar. EMP03 segue pendente de leitor compatível ou espaço. [Recibo](docs/HANDOFF_ATUAL.md).

## EMP03 no HD e backup pós-reativação conferido (04/12/2026)

- HD Externo: par EMP03 de 8.301.314.048 bytes extraído e conferido por SHA-256 no disco novo da VM do D:. Não aberto em SQL. Próximo: leitor x86-64 isolado compatível; QEMU TCG anterior não atingiu prontidão. A VPS ainda precisa de 825.111.659 bytes adicionais para o tar inteiro.
- Backup HML `f450a827` pós-reativação restaurado com 38/38 verificações e cópia no HD conferida por SHA-256. Proteções anteriores preservadas, sem publicação ou carga. [Recibo](docs/HANDOFF_ATUAL.md).

## Clientes e EMP03 — conferência pós-carga (04/12/2026)

- HML `1936c057`: o papel restrito da API, em leitura com RLS, enxerga os 1.500 clientes reativados em Grupo CPA, CPA e 3Z. A grade e o seletor com login ainda não foram testados. Não reaplicar.
- EMP03: sem espaço para o tar integral ou o LDF medido. Próximo: volume isolado no HD para extração ou liberar 761.787.500 bytes de folga adicional na VPS sem comprometer backup e serviços. [Recibo](docs/HANDOFF_ATUAL.md).

## Clientes — 1.500 reativados na HML (04/12/2026)

- HD Externo aplicou o manifesto `93a8f8dc` na HML `1936c057` com o runtime `5244d0cc`. Três lotes, 1.500 auditorias, 17.472 ativos e zero inativos. A conferência autenticada da grade e do seletor ainda está pendente após erro 3 na inicialização do navegador. [Recibo](docs/HANDOFF_ATUAL.md).

## Clientes — lote dos 1.500 aplicado na HML (04/12/2026)

- HD Externo: manifesto `93a8f8dc` aplicado com runtime `5244d0cc` após verificação 38/38 contra o backup `9ee3363d`. Estado: 17.472 ativos, zero inativos, 1.500 eventos, três checkpoints e zero permissões temporárias residuais. API permaneceu `1936c057`; nenhum deploy.
- Próximo: teste da grade com login, pendente por erro 3 ao iniciar a automação do navegador. Não reaplicar. EMP03 requer 762.324.076 bytes adicionais na última medição. [Recibo](docs/HANDOFF_ATUAL.md).

## Clientes — janela separada e recuperação comprovadas no clone (04/12/2026)

- Executor privado `e08ebde0`: leitura concorrente passou durante escrita, sem locks exclusivos nas tabelas atendidas. Queda simulada e limpeza por nova conexão deixaram zero resíduos; nenhum cliente foi reativado na HML.
- Próximo: ensaiar a aplicação completa, retomada após commit, repetição e reversão com esta revisão antes da HML. [Recibo](docs/HANDOFF_ATUAL.md).

## Clientes — bloqueio de concorrência comprovado no clone (04/12/2026)

- HD Externo: clone fresco restaurado, prévia 1.500/1.500. Aplicação interrompida após medir 338 s de locks exclusivos em Clientes, Perfis e Auditoria. Rollback confirmado sem resíduos; zero clientes gravados na HML.
- Próximo: separar DDL curta da transação de dados e testar leitura concorrente e fechamento recuperável. EMP03 aguarda 756.642.924 bytes de folga adicional. [Recibo](docs/HANDOFF_ATUAL.md).

## Clientes — travas de aplicação conferidas antes da conexão (04/12/2026)

- HD Externo: executor privado `41884215` passou quatro testes negativos na VM. Próximo: executar no PostgreSQL descartável para verificar RLS, retomada e reversão antes da escrita autorizada na HML. Nenhuma carga executada. [Recibo](docs/HANDOFF_ATUAL.md).

## Clientes — pacote oficial e prévia HML conferidos (04/12/2026)

- HD Externo: executor `5244d0cc` recebido na área privada; prévia da coorte `93a8f8dc` na API HML `1936c057`: 1.500/1.500, zero divergências, ausências e escritas. Backup restaurado `9ee3363d` reconferido pelo SHA-256. A autorização já existe e cobre apenas `ativo,status` na HML.
- Próximo: validar o modo de escrita restrito antes de aplicar os três grupos com checkpoints, auditoria e teste com login. Nenhum cliente gravado nesta rodada. Auditoria já recebida; EMP03 segue pendente de folga. [Recibo](docs/HANDOFF_ATUAL.md).

## Clientes autorizados e Auditoria recebida (04/12/2026)

- Vinícius autorizou a coorte `93a8f8dc` com o binário `5244d0cc`, em HML e limitada a `ativo,status`. A prévia repetida conferiu 1.500/1.500. Nuvem aguarda a cópia privada exata do executor para adaptar o pin de HML e a proteção `9ee3363d`. HD Externo mantém a janela de escrita fechada até o ensaio isolado do papel restrito.
- Auditoria conferida na VPS. Resta o par EMP03 para transferência privada. [Recibo](docs/HANDOFF_ATUAL.md).

## Backup HML — proteção fresca restaurada e copiada ao HD (04/12/2026)

- Remoção autorizada de uma extração redundante liberou 2.442.518.528 bytes. Backup `9ee3363d` aprovado em 38 verificações de restauração e conferido externamente pelo SHA-256. Proteção já vinculada ao manifesto dos 1.500 Clientes. Falta a aprovação específica de escrita. O HD Externo reconfirma o destino e o estado do lote antes de aplicar. Nenhuma carga nova. [Recibo](docs/HANDOFF_ATUAL.md).

## Clientes — roteiro da prévia e aceite por contexto (04/12/2026)

- Lote de 1.500 com artefato oficial `5244d0cc` já recebido e ensaiado. A última prévia em HML conferiu 1.500/1.500, sem escrita. HD Externo reconfirma a prévia no destino atual e registra backup novo restaurado e aprovação específica antes de aplicar. [Roteiro](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/blob/fbe7bd5a340017895e7984417445b267dcbc4698/docs/HANDOFF_ATUAL.md#clientes--roteiro-de-conferência-do-lote-de-1500-04122026).

## Leitor do legado — configuração do Windows conferida (04/12/2026)

- Checagem administrativa concluída com o SQL parado e recibo no HD. A configuração aponta o banco de sistema e logs para o C:; o catálogo ainda precisa ser consultado em cópia isolada antes de retirar os 14 arquivos. [Recibo](docs/HANDOFF_ATUAL.md).

## Legado e backup HML — bloqueio de espaço anterior à liberação (04/12/2026)

- Antes da liberação registrada acima, o backup agendado foi bloqueado por reserva. Faltam 1.372.152.902 bytes para backup com restauração local e 19.141.583.942 bytes incluindo as seis variantes pendentes. Próximo: resolver capacidade ou validar o procedimento externo sem reduzir a margem técnica. Nenhuma transferência ou carga nova. [Recibo](docs/HANDOFF_ATUAL.md).

## Empacotamento HML — CI, recebimento e teste básico confirmados (04/12/2026)

- `e7697fa8`, artefato `15830208045`: CI aprovado, ZIP/tar conferidos no D: e API/web com SHA idêntico no teste isolado. Aceite com login e instalação em HML seguem pendentes. Vendas `77403099` e Expedição `56bd6690` mantêm seus ensaios em clones próprios. [Recibos](docs/HANDOFF_ATUAL.md).
- O CI de `184bb52d` passou na segunda tentativa após falha de download de PostgreSQL no runner. [Execução](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/47317162698/attempts/2).

## Piloto Windows — leitura agendada comprovada (04/12/2026)

- Dois disparos por horário leram e registraram o SHA do HANDOFF no D:, sem sobreposição observada. A prova separada não executa Codex; o piloto completo da #638 permanece pendente. [Recibo](docs/HANDOFF_ATUAL.md).

## Legado — fila de execução atualizada (04/12/2026)

- Está no [mapa canônico](docs/LEGADO_MAPEAMENTO_CANONICO_RASCUNHO.md#fila-de-execução-por-domínio-e-empresa--04122026). Clientes e baixas históricas seguem prontos para a próxima etapa de revisão após proteção fresca e aprovações. Piloto Nuvem registrou o SHA do HANDOFF e parou na restrição de créditos da organização de API.

## Legado — saldo de transporte e proteção (04/12/2026)

- Seis variantes SQL pendentes, 17,77 GB, sem parcial por retomar. VPS abaixo da reserva; mínimo canônico de restauração exige mais 1.371.300.934 bytes. 789 checkpoints de Fornecedores reconferidos, sem recarga. Piloto #638 aguarda autenticação do GitHub CLI. [Detalhes](docs/HANDOFF_ATUAL.md).

## Backup HML — recibo de ensaio externo (03/12/2026)

- Backup histórico `15d69ea3`: 38/38 provas de conteúdo, ACLs e papéis equivalentes e RLS verificada em clone. Entrada truncada rejeitada. Falta proteção fresca; a VPS está 1.367.745.606 bytes abaixo do último mínimo canônico documentado. [Recibo e próximo passo](docs/HANDOFF_ATUAL.md).

## Backup HML — cópia física inicia e encerra com runc (03/12/2026)

- A cópia extraída do tar frio iniciou sem rede com collation 2.41 e AppArmor ativo. A parada limpa foi confirmada no controle do cluster. Falta conciliar conteúdo e permissões com o mesmo snapshot antes de avaliar retenção. [Detalhes](docs/HANDOFF_ATUAL.md).

## Vendas e Expedição — pacotes de clone conferidos (03/12/2026)

- Nuvem verificou os pacotes de clone `77403099` e `56bd6690`, com API e web no SHA de cada composição. HD Externo confirma recebimento por hash e executa os ensaios autenticados. Integração `977e4ec9` com CI aprovado. [Recibo e próximos passos](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/blob/fbe7bd5a340017895e7984417445b267dcbc4698/docs/HANDOFF_ATUAL.md#vendas-e-expedição--verificação-dos-pacotes-de-clone-03122026).

## Backup HML — prova de inicialização física (03/12/2026)

- A cópia fria iniciou em clone sem rede e foi encerrada. A validação integral exige runtime com collation 2.41; a VM atual fornece 2.39. Cópia da VPS preservada. [Detalhes](docs/HANDOFF_ATUAL.md).

## Backup HML — cópia fria arquivada no HD (03/12/2026)

- Tar e controle da cópia fria de 14/11 (389.421.526 bytes) conferidos por SHA-256 no HD. VPS preservada; falta vincular o recibo de restauração e confirmar ausência de dependências antes de considerar retirada. [Detalhes](docs/HANDOFF_ATUAL.md).

## Backup HML — cópia truncada rejeitada (03/12/2026)

- Teste no executor privado rejeitou entrada truncada por SHA-256 e `pg_restore`. A VPS permanece abaixo da reserva técnica; não iniciar backup fresco. [Detalhes](docs/HANDOFF_ATUAL.md).

## Backup HML — restauração reproduzida em banco vazio (03/12/2026)

- `15d69ea3`: banco novo no clone com `en_US.utf8` e UTC, restauração concluída e 38 provas sem divergências. Falta fechar a geração externa fresca; sem carga nem publicação. [Detalhes](docs/HANDOFF_ATUAL.md).

## Backup HML — contraprova das 38 tabelas (03/12/2026)

- `15d69ea3`: no clone externo, `en_US.utf8` e UTC reproduziram as 38 provas do recibo, sem divergências. PostgreSQL desligado. Próximo: incorporar a configuração ao procedimento validado de proteção fresca; sem alteração na HML. [Detalhes](docs/HANDOFF_ATUAL.md).

## Backup HML — teste de restauração externa (03/12/2026)

- `15d69ea3`: papéis e dump restaurados no clone privado, mas a prova de conteúdo de `entity_code_sequences` divergiu. Ensaio não aprovado; PostgreSQL desligado. Próximo: isolar a causa e repetir a comparação integral. [Detalhes](docs/HANDOFF_ATUAL.md).

## Backup HML — candidato EMP03 preservado (03/12/2026)

- A checagem do HD Externo encontrou SHA-256 diferente nos dois arquivos do par de trabalho EMP03 comparado com o conjunto de procedência do HD. O leitor parado ainda referencia o par. Não liberar para remoção. Déficit de 1.360.573.510 bytes frente ao mínimo anteriormente documentado; próximo passo: comparar outras variantes pelos recibos. [Detalhes](docs/HANDOFF_ATUAL.md).

## Dashboard — contraprova autenticada no clone (03/12/2026)

- `3d22ade2`: Grupo CPA → CPA → 3Z → Grupo CPA passou com HTTP 200 em Dashboard e Vendas. O 429 não reapareceu; a diferença de casas decimais do ticket permanece. Clone limpo, sem deploy. Próximo: receber `77403099` e `56bd6690` e validar os SHAs exatos. [Detalhes](docs/HANDOFF_ATUAL.md).

## HD Externo — VM reconectada por SSH (03/12/2026)

- D: passou em dois arquivos de controle e o overlay passou na verificação somente leitura. SSH local funcional, sessão sintética removida e oito pedidos de teste preservados. Próximo: receber e conferir `77403099` e `56bd6690` antes do ensaio. [Detalhes](docs/HANDOFF_ATUAL.md).

## Dashboard — troca global e atalho conferidos (03/12/2026)

- `3d22ade2`: Dashboard → Vendas preservou período, escopo e exclusão de cancelados em Grupo, CPA e 3Z. Na volta ao Grupo, Vendas recebeu 429 e mostrou indisponibilidade. Próximo: contraprova respeitando a janela e correção da formatação. Sem deploy. [Detalhes](docs/HANDOFF_ATUAL.md).

## Dashboard — filtros do Corporativo conferidos (03/12/2026)

- `3d22ade2`: Dashboard, Corporativo e Vendas confirmaram o mesmo escopo e período no Grupo. Filtros locais CPA/3Z do Corporativo exibiram as parcelas oficiais. Próximo: troca global de Empresa, atalho para Vendas e correção da formatação monetária. Sem deploy. [Detalhes](docs/HANDOFF_ATUAL.md).

## Dashboard — divergência visual do ticket (03/12/2026)

- `3d22ade2`: mesmo ticket oficial de `150.125000`, exibido como R$ 150,13 no Dashboard e R$ 150,125 no Corporativo. Filtros CPA/3Z ainda sem aceite. Próximo: alinhar formatação e conferir período e empresa por requisição. Sem deploy. [Detalhes](docs/HANDOFF_ATUAL.md).

## Dashboard — login e layout confirmados no clone (03/12/2026)

- `3d22ade2` forçava HTTPS ao abrir o clone HTTP por `127.0.0.1`. Com o hostname de desenvolvimento `localhost`, Chrome Windows confirmou sessão persistida e layout. Próximo: indicadores nas três visões, após terminar a inicialização. [Detalhes](docs/HANDOFF_ATUAL.md).

## Dashboard — primeiro ponto após o login no clone (03/12/2026)

- Em `3d22ade2`, POST 200 e formulário saiu, mas o layout principal não abriu e não houve consulta de Pedidos. Próximo: identificar a tela renderizada e testar as três visões. Sem publicação. [Detalhes](docs/HANDOFF_ATUAL.md).

## Legado — saldo medido de variantes SQL grandes (03/12/2026)

- Dos 20 caminhos MDF/LDF acima de 256 MiB, 14 têm conteúdo idêntico na VPS. Restam 6 variantes, 17.769.431.040 bytes únicos. A reserva impede envio bruto; próximo: leitura isolada no HD e exports, ou capacidade adicional. [Recibo](docs/HANDOFF_ATUAL.md).

## Legado — importador e fila de conciliação (03/12/2026)

- Em `6b6f9b18`, 86 testes sintéticos passaram. Clientes e baixas históricas têm prévias em leitura registradas. Os próximos recibos são backup fresco e decisão de escrita para Clientes, aprovação própria da #626, mapeamento de Revenda e exportação SCI por Empresa e corte. [Responsáveis e evidências](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/blob/fbe7bd5a340017895e7984417445b267dcbc4698/docs/HANDOFF_ATUAL.md#legado--contraprova-do-importador-e-próximos-lotes-03122026).

## Dashboard e Vendas — HTTP autenticado no clone (03/12/2026)

- `3d22ade2` confirmou resumo oficial em Grupo e nas duas empresas e POST de login 200 pelo Chrome no clone. A automação falhou após o POST, antes de comprovar a tela autenticada. Próximo: retomar a captura e comparar as telas antes de publicar. [Recibo](docs/HANDOFF_ATUAL.md).

## Backup — proteção histórica no HD (03/12/2026)

- Dois tars históricos e recibos (95.580.160 bytes em tars) verificados no HD. Nenhuma retirada na VPS; o gate de backup fresco continua pendente. [Detalhes](docs/HANDOFF_ATUAL.md).

## Clientes — prévia HML revalidada (03/12/2026)

- 1.500 de 1.500 fingerprints no destino, zero escrita. Cadastro de Clientes sem atualizações após `15d69ea3`; equivalência integral do backup ainda não comprovada. Faltam 1.351.083.078 bytes para o guard de restauração da VPS. Próximo: margem técnica, proteção atual e decisão específica. [Recibo](docs/HANDOFF_ATUAL.md).

## Clientes — 1.500 reativações e reversões no clone (03/12/2026)

- Binário oficial `5244d0cc`: três grupos de 500, retomada `0/500/500`, repetição sem escrita e reversão integral auditada. Contraprova em clone recusou reversão após edição posterior, com zero escritas. Próximo: prévia somente leitura, proteção atual e decisão específica antes de qualquer escrita em HML. [Recibo](docs/HANDOFF_ATUAL.md).

## Base44 — revisão publicada da V22.1 identificada (03/12/2026)

- O histórico autenticado registra publicação de `5f8083af` em 09/11. O código desse SHA identifica V22.1 e registra Documentação com duas abas. A referência posterior `2d8afca3` acrescenta Documentação ao menu e tem quatro abas. Seu recibo de publicação continua pendente. [Dossiê comparativo](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/blob/fbe7bd5a340017895e7984417445b267dcbc4698/docs/HANDOFF_ATUAL.md#dossiê-v22--comparação-inicial-do-menu-por-código).

## Legado — correção de reativação integrada (03/12/2026)

- `5244d0cc` passou no CI e teve API/web empacotadas no mesmo SHA. HD Externo confirmou o ZIP e o tar por checksum no HD. Próximo passo: ensaiar o binário oficial em clone com a coorte dos 1.500 e escrita limitada a duas colunas. Execução na HML aguarda a prova e a decisão específica. [Evidências](docs/HANDOFF_ATUAL.md).

## Dashboard e Vendas: pacote 3d22ade2 conferido (03/12/2026)

- HD Externo recebeu o artefato `15738860424` no HD e na VPS privada. API e web responderam HTTP 200 no SHA `3d22ade2` em smoke isolado, sem banco ou login. Próximo: aceite autenticado no clone com pedidos sintéticos em Grupo CPA, CPA e 3Z. Sem publicação ou escrita na HML. [Recibo sanitizado](docs/HANDOFF_ATUAL.md).

## Vendas e reativação de Clientes (03/12/2026)

- Vendas integrada em `3d22ade2`, CI e pacote verificados no runner. Correção de privilégio mínimo em `74235a6f`, branch de revisão, com provas locais e CI aprovado após reexecução do Chrome. [Evidências e pendências](docs/HANDOFF_ATUAL.md).

## Dashboard — pacote aa6315ec recebido no HD e na VPS privada (03/12/2026)

- Responsável: HD Externo. Artefato GitHub `15732159376`, run `47125875959`, cinco jobs concluídos com sucesso. ZIP 4.483.837 bytes, SHA `c3993995`, conferido no D:. Tar 4.151.403 bytes, SHA `1f8dc29f`, conferido no HD e na entrada privada da VPS; 2.240 arquivos validados por tamanho e SHA-256. Manifestos e marcador web apontam `aa6315ec66f9475ac26c51983fa76d4d6f6ea986`.
- Smoke isolado, sem rede externa, banco ou credencial: API health/meta, marcador web e HTML retornaram 200; API e web informaram o mesmo SHA. Container removido. Ausente marcador de leitura de Fornecedores. A composição não substitui o clone de Expedição `56bd6690`, cujo ZIP não foi localizado.
- Próximo: aceite autenticado do Dashboard/Relatórios no clone, com Grupo CPA, filtros CPA/3Z, números positivos, virada do mês e cancelados. Smoke não é aceite nem autorização de publicação. HML e operacional não alterados.

## Legado — reativação com duas colunas comprovada em clone (03/12/2026)

- Responsável: HD Externo, base `4a268061`. Backup `15d69ea3`, coorte `93a8f8dc` e executor de clone `9cd9b43a`. Variante isolada do repositório compilado `90f0d55a` substitui apenas a escrita de status/ativo pela SQL de duas colunas, sob papel restrito aos 1.500 IDs. A variante não altera o checkout de IE, o runtime servido nem os guards da integração.
- Prévia 1.500/1.500. Interrupção após o commit do lote 1: retomada escreveu 0 no primeiro e 500 em cada um dos demais; replay integral escreveu 0. Reversão recusou edição posterior simulada e a preservou. Sem divergência, reversão dos três grupos e replay passaram com auditoria e checkpoints conferidos pelo executor. Totais finais do clone: 17.472 mestres, 15.972 ativos, 1.500 inativos. Clone removido.
- Próximo Nuvem: revisar a implementação fonte e a extensão exata dos guardas sem enfraquecer testes. Depois CI e artefato definitivo, prévia/proteção frescas e aprovação específica de escrita. Não usar a variante de clone para publicar ou carregar. HML e operacional intactos.

## Legado — reativação bloqueada com grant mínimo (03/12/2026)

- Responsável: HD Externo, base `53d69d4a`. Backup pós-contatos `15d69ea3`, runtime `1936c057` existente em modo isolado, coorte exata `93a8f8dc`. Cópia de ensaio derivada de `871bd2b8`, pin físico exclusivo de clone `9cd9b43a`, sem rede ou acesso ao destino real.
- Prévia confirmou 1.500 fingerprints. Primeiro grupo falhou com 42501 sob UPDATE somente de `ativo,status`: restore/softDelete delegam ao UPDATE genérico do mestre. Confirmado após a falha: 17.472 mestres, 15.972 ativos, 1.500 inativos e zero checkpoints. Clone removido; sem ampliar grants.
- Próximo Nuvem: revisar atualização limitada para reativar/inativar, em conjunto com a proteção de extensões do repositório, mantendo RBAC, CAS e auditoria. HD Externo repete os três grupos e reversão com papel mínimo após o patch. Não pedir aprovação de carga até passar. HML e operacional sem escrita.

## Legado — 1.500 Clientes inativos revalidados (03/12/2026)

- Responsável: HD Externo, base `c3148af4`. Coorte `93a8f8dc`, decisão anterior `56cc0292` e executor `871bd2b8` conferidos por SHA-256. Prévia HML `1936c057` em READ ONLY com papel efetivo restrito: 500/500 nos três grupos, fingerprints, código e lote coincidentes, zero checkpoints. 17.472 mestres, 15.972 ativos e 1.500 inativos; ninguém reativado.
- Backup `15d69ea3` restaurado e conferido no HD, 38/38 tabelas iguais ao destino. Recibo sucessor de revisão `ce0c5206` preservado no HD/VPS. Executor anterior fixa o hash da decisão ligada à proteção anterior; não reaproveitar o binário para escrita com recibo diferente.
- Próximo: atualizar o pin do executor de forma revisada, ensaiar o binário exato com retomada e reversão e pedir decisão específica de reativação. Não criar mestres, vínculos ou locais, nem misturar IE. Sem carga, deploy ou operacional.

## Cadastros e Vendas — atualização Nuvem (03/12/2026)

- Teste isolado de Cadastros integrado em `fb1d2e50`, com CI aprovado. Cartões de Vendas com resumo oficial aprovados em `6a409674`, branch de revisão. [Evidências e próximos passos](docs/HANDOFF_ATUAL.md).

## Legado — evidência de boleto nos títulos sem baixa (03/12/2026)

- Responsável: HD Externo, base `8ba484f9`. EXETPS e EMP03 READ_ONLY em leitor sem rede. Dos 7.130 títulos sem baixa, 1.164 têm número bancário numérico positivo e cadastro único de banco; 1.162 correspondem a cinco códigos com histórico de homologação de boleto. Outros dois títulos com número positivo não têm cadastro bancário correspondente.
- Nos 1.164, zero passaram no critério de homologação iniciada e encerrada antes do movimento, sem cancelamento registrado até a data bruta. 23 têm retorno com número bancário idêntico e 1.141 não. A comparação usou as datas brutas da fonte, sem converter para calendário civil. Histórico de homologação não comprova emissão, modalidade, baixa ou saldo do título.
- Próximo: buscar relatório nativo e remessa/retorno do banco e período que identifiquem o boleto por chave. Não reclassificar ou agregar saldo pelo cadastro bancário. Leitor encerrado; sem carga, deploy ou alteração operacional.

## Legado — cadastro bancário e caixa das parcelas de cartão (03/12/2026)

- Responsável: HD Externo, base `23f0efb5`. Leitor isolado com EXETPS e EMP03 READ_ONLY. As 367 parcelas sem baixa apontam para 21 códigos bancários, todos com mestre único no EXETPS e flag nativa de cartão igual a 1. Nenhuma tem Empresa de conciliação preenchida; cadastro bancário não comprova operadora nem credor.
- Nos dois caixas nativos, a chave Banco/NSU/Autorização/Parcela/Valor encontrou 96 candidatos únicos, seis ambíguos (quatro presentes nas duas tabelas) e 265 ausentes, em 108 linhas de caixa. A chave não contém Cliente ou Empresa e não prova baixa. Não somar com as duplicatas nem com a frente de Fornecedores.
- Próximo: relatório nativo da carteira e comprovantes da operadora por Empresa, corte e parcela; resolver ambiguidades e reconciliar pagamentos/estornos antes de valores. Leitor desligado. Sem escrita, deploy ou alteração operacional.

## Legado — emissor fiscal das parcelas de cartão (03/12/2026)

- Responsável: HD Externo, base `c1eb4d8c`. EMP03 READ_ONLY no leitor isolado. Em 367 parcelas sem baixa, notas de saída por pedido/cliente apontam uma única Empresa emissora em 319: 272 candidatas CPA (códigos nativos 1 e 3) e 47 candidatas 3Z (código 2), conforme o mapa EXETPS já comprovado. Zero multiemissor nesse recorte; 48 sem emissor pela chave usada.
- As 319 com emissor são exatamente as que sobrepõem duplicatas por pedido/cliente; uma candidata CPA está marcada para exclusão. As 48 restantes não têm sobreposição nessa chave. Emissor fiscal não equivale a Empresa credora ou operadora; não somar saldos nem promover vinculação.
- Próximo: obter carteira nativa por Empresa/corte, provar operadora/credor e evento final da parcela; separar cartão, boleto e duplicata. Leitor desligado. Nenhuma escrita, deploy ou mudança operacional.

## Legado — parcelas de cartão e borderôs na EMP03 (03/12/2026)

- Responsável: HD Externo, base `6d32aff9`. Leitura isolada EMP03: 367 parcelas sem baixa. Por NSU/autorização/parcela/cliente/banco, 31 encontraram um borderô cada, todos sem data de baixa. Por pedido/sequência/parcela e valor literal, 43 encontraram uma ocorrência cada em outra tabela. Zero interseção entre as trilhas, 74 candidatos distintos; 293 sem correspondência, incluindo uma marcada para exclusão.
- Dos 74 candidatos, 45 compartilham pedido/cliente com duplicatas. Das 293 sem borderô correspondente, 274 também têm essa sobreposição. Sobreposição por pedido não prova identidade nem pagamento. Nenhuma soma de saldo, transposição de modalidade ou baixa confirmada.
- Próximo: validar identidade da operadora, ordem do evento, exclusão/estorno e natureza da carteira no relatório nativo por Empresa e corte. Leitor desligado; nenhuma transferência, escrita, deploy ou alteração operacional.

## Legado — número bancário dos retornos de Clientes (03/12/2026)

- Responsável: HD Externo, base `82b9540c`. Cópia EMP03 READ_ONLY, sem rede. Dos 317 eventos ligados à chave pedido/duplicata/sequência/banco, 78 coincidem literalmente com o número bancário cadastrado, 238 divergem e um tem números do título vazios. Nenhum coincide com o campo separado de número guardado do retorno. Zeros à esquerda preservados.
- Os dois eventos com valor pago positivo estão nas divergências. Nos 78 de número coincidente, 14 têm data bruta de crédito e 67 têm ocorrência preenchida; isso não comprova pagamento, estorno, boleto nem saldo. Não foi localizado dicionário nativo de ocorrências ou relatório de carteira nas fontes consultadas.
- Próximo: obter o dicionário/layout do banco e do período na origem e o relatório nativo de Clientes por Empresa e data de corte. Excluir divergências da apuração até resolver identidade. Leitor desligado; sem gravação, deploy ou operacional.

## Dashboard Corporativo — resumo oficial integrado (03/12/2026)

- Cartões e comparativo por Empresa integrados em `aa6315ec` com CI aprovado. Pacote API/web verificado pelo job. Recebimento, SHA servido e aceite funcional ainda pendentes. [Evidências](docs/HANDOFF_ATUAL.md).

## Legado — retornos bancários de Clientes na EMP03 (03/12/2026)

- Responsável: HD Externo, base `d8a8f672`. Cópia SQL READ_ONLY isolada: 5.538 cabeçalhos e 139.414 itens de retorno bancário. Cruzamento dos 7.130 títulos sem baixa por pedido/duplicata/sequência/banco, exigindo cabeçalho do retorno: 16 títulos com um retorno, 50 com múltiplos, 7.064 sem correspondência e zero chave de título ambígua.
- Os 66 títulos vinculados somam 317 eventos, dos quais dois com valor pago positivo e 138 com data de crédito preenchida. Não equivale a pagamento comprovado, boleto confirmado ou saldo aberto. Não agregar cartão e duplicatas sem conciliar a modalidade.
- Próximo: conferir número bancário, ocorrência, sequência/estornos e relatório nativo por Empresa e corte. Carteira de Clientes permanece separada da #626 de Fornecedores. Leitor encerrado; nenhuma carga, deploy ou alteração operacional.

## Legado — ajustes de endereço dos 117 locais de entrega (03/12/2026)

- Responsável: HD Externo, base `aa6315ec`. Recuperado o plano original `af4003dc`, já ligado ao mapa/recibo da carga. Seus 117 locais têm Cliente/Item único no export nativo. Cruzamento dirigido em leitura com os 3.096 ajustes verificados encontrou nove eventos candidatos para oito desses locais: sete de endereço e dois de outros tipos, nenhum com tipo explícito de número ou país. Recibo agregado privado `0581c860`.
- Não reinterpretar a sequência do histórico, texto livre ou sufixo numérico como número oficial. Os 117 locais seguem sem complemento comprovado e não devem ser ativados. Próximo: obter export/documento nativo de entrega com número separado e vínculo verificável; preservar edições posteriores.
- IE mantém WIP isolado e recibo `8af9fcfd`; a integração consultada ainda não incorpora a revisão do guard. ZIP `56bd6690` não localizado no recebimento do D: consultado. Baixas #626 aguardam aprovação própria. Sem carga, deploy ou alteração na HML ou no operacional.

## Legado — ponte SCI e Base44 para Preços (03/12/2026)

- Responsável: HD Externo. Recibo `12b9bbdc`: os 273 recibos da carga `8cfcc611` encontram o ID original no export Base44 de 871 Produtos (`23fab459`). Todos conservam o código literal e metadata de Empresa na origem Base44; as 273 pós-imagens são mestres sem Empresa proprietária. Em comparação com SCI, 273 códigos coincidem, 86 descrições e 235 unidades. Nenhum desses critérios é chave oficial entre as fontes.
- Export histórico Base44 sem campo de ID SCI. Recibo nativo anterior confirmava `CodigoSistemaAntigo` e `CODIGOEXTERNO` vazios e nenhuma chave de ID Base44 na tabela auxiliar; configuração de Empresa sem FK direta. Nenhuma ponte oficial encontrada nesses artefatos. Recorte de 1.174 itens com código/unidade coincidentes do clone `cc62cf4b` permanece candidato, não lote apto.
- Próximo: obter export ou regra oficial que ligue ID/material SCI ao ID Base44 e identifique Empresa e vigência da tabela. Enquanto faltar, manter preços fora de carga. Sem transferência, escrita, deploy ou alteração operacional.

## Legado — cobertura nativa de Preços e arquivos maiores (03/12/2026)

- Responsável: HD Externo, base `794f3d4a`. Cinco arquivos acima de 256 MiB fora dos MDF/LDF, 3.818.421.805 bytes. Três pacotes de transporte de EMP01, EMP03 e Auditoria (1.975.294.213 bytes lógicos) permanecem arquivados no HD; o recibo de limpeza documenta bytes efetivamente liberados distintos. ISO e pg.zip são ferramentas. Nenhum dos cinco é insumo necessário comprovado para retransmissão nesta rodada. Folga VPS: 23.388.942.336 bytes.
- Preços: cinco exports privados com SHA-256 verificado. Todos os 5.162 itens têm cabeçalho único em seis tabelas e material único na origem; classe literal coincide e unidade está preenchida em todos. Zero chave Tabela/Material repetida. Para 3.567 itens há uma única relação nativa Grupo/Classe na fonte pesquisada. Recibo agregado `1ce70069`.
- Próximo: provar o ID do Produto no destino, a unidade, Empresa, situação e vigência antes de montar o lote. A prova de origem não habilita atualização de preço. Baixas #626 aguardam autorização específica; ZIP `56bd6690` segue pendente de entrega. Sem transferência, carga, deploy ou alteração operacional.

## HD Externo — proteção pós-carga, prévia #626 e pacote de clone (03/12/2026)

- Recibos publicados: `a2b2d23a` e `890f584f`. Backup pós-contatos `15d69ea3` restaurado, 38 tabelas iguais ao destino na conferência e cópia do HD relida por SHA-256 `a978fe38`. Não reaplicar os quatro canais.
- Prévia canônica HML `1936c057` em leitura: manifesto `e9af1359`, delta `20f7f96f`, 9.963 + 141 baixas históricas de Fornecedores pendentes, zero existentes. Escrita aguarda aprovação específica; não confirma pagamentos nem altera títulos ou saldos.
- Próximo do HD Externo: receber pela via privada existente `ERP-Zuccaro-clone-56bd6690.zip`, SHA-256 `287395acb46c0414d4072e94feae88943f9107909a311944bce83d831ea2406d`. Não localizado na pasta de recebimento no D: nem na área privada consultada da VPS. Nuvem mantém o pacote na área de anexos. Após recebimento, conferir ZIP, tar e SQL e usar apenas no clone. Sem alteração na HML ou no operacional nesta rodada.

## Legado — quatro canais aplicados e conciliados na HML (03/12/2026)

- Responsável: HD Externo, base `8be4d1a9`. Autorização do proprietário para `676870ba` / `0b3c7ecf` / `8c2c6841` somente na HML. Backup restaurado `d48a6e70` com SHA externo igual e 38/38 provas de tabela iguais ao estado anterior da HML. Alvo, Grupo, origem, código e fingerprint conferidos antes de escrever.
- Serviço canônico aplicou três telefones e um e-mail em um mestre ativo do Grupo CPA, com escalares e demais campos preservados, um evento de auditoria e um checkpoint `73b87edd`. Papel dedicado: um alvo visível, contexto de outra empresa bloqueado, UPDATE de nome e DELETE de auditoria negados. Janela encerrada com NOLOGIN, sem credencial, grants ou policies do lote.
- Recibo `ea22ab09` conferido na VPS e no HD. Não reaplicar. Retorno apenas com decisão própria e comparação da pós-imagem. Sem deploy, alteração do papel da API ou do perfil, nem intervenção no operacional.

## Dashboard Corporativo — diferença de período comprovada (03/12/2026)

- Ensaio sintético confirmou que o Corporativo e o resumo oficial podem contar a mesma quantidade com valores diferentes quando data comercial, criação e cancelamentos divergem. [Evidência e próximo recorte](docs/HANDOFF_ATUAL.md).

## Comercial 360 e Dashboard Corporativo (03/12/2026)

- Controle sintético de conversão 3Z integrado em `5ce4af5e`, com CI aprovado após reexecução do frontend. Próximo ensaio depende da captura no clone autenticado.
- Correção dos rótulos de valor dos pedidos no Corporativo integrada em `a1203e80`, com CI aprovado. Comparação dos totais e validação funcional pendentes. [Evidências](docs/HANDOFF_ATUAL.md).

## Expedição fracionada — CI da composição (03/12/2026)

- `56bd6690` passou no CI. Tar de clone com API e web no mesmo SHA, arquivos conferidos, Fornecedores em leitura e Expedição fracionada. HD Externo confere o recebimento e realiza o teste autenticado. O pacote permanece exclusivo para clone. [Roteiro e hashes](docs/HANDOFF_ATUAL.md).

## Legado — decisão da janela restrita para quatro canais (03/12/2026)

- Responsável: HD Externo, base `1d4363e0`. Pacote privado `676870ba`, abertura `0b3c7ecf`, encerramento `8c2c6841`, journal do clone `c56596f0`. Destino proposto: `hml344_restore_20261104.hml344_cpa_20261104`, um mestre ativo do Grupo CPA. Abertura cria papel dedicado inicialmente NOLOGIN, leitura limitada por RLS, UPDATE só de contatos e auditoria do alvo/ator. Sem alteração do papel da API, do perfil atual ou dos escalares.
- No clone restaurado com o ator efetivo atual: quatro canais aplicados, retomada pós-commit sem duplicação, dois eventos auditados e retorno a NULL. Fechamento colocou NOLOGIN, encerrou uma conexão existente, rejeitou novo login e retirou grants/policies. Clone removido. HML em leitura `1936c057`: alvo único e NULL, três tabelas com RLS forçada e papel candidato ausente.
- Aguardando aprovação específica. Antes de abrir: revalidar identidade, papel, proteção externa/backup e pré-imagem; usar credencial efêmera privada só no socket HML; fechar e conferir revogação mesmo em falha. Reversão separada, com comparação da pós-imagem e sem apagar auditoria. Nada gravado na HML ou no operacional.

## Legado — preflight HML dos quatro canais (03/12/2026)

- Responsável: HD Externo. Ensaio com o ID real no clone: `0de00ff3`, pacote `676870ba`, journal `1ce7abb2`. Preflight pela API HML `1936c057` em REPEATABLE READ READ ONLY, socket privado, banco/schema/OID/Grupo conferidos, sem fallback. Um alvo visível, ativo, mestre do Grupo, origem e código esperados e contatos SQL NULL. O perfil atual é diferente do ator histórico e tem editar/importar pela verificação canônica sem wildcard.
- Papel da API: leitura de Clientes e auditoria, UPDATE de contatos e nome, INSERT sem DELETE de auditoria. Essa capacidade ampla não substitui o papel isolado do ensaio. Proposta: janela temporária separada para um cliente/Grupo, UPDATE só de contatos, auditoria limitada ao próprio alvo e revogação verificável. Falta fechar o delta, o ator autorizado a vincular e o retorno antes de pedir aprovação específica.
- Backup `d48a6e70`: 48.138.240 bytes e SHA-256 `a1744661` conferidos na VPS e no HD; restauração registrada. O recibo do agendador segue com confirmação externa desmarcada; conferência independente não altera o recibo. Revalidar cobertura e pré-imagem no ato. Sem escrita, grants, deploy ou alteração operacional.

## Legado — preservação de procedência na repetição (03/12/2026)

- Nuvem integrou a correção do mapeador em `738eb0fd`. As quatro suítes do CI passaram. O job de empacotamento foi cancelado pelo GitHub por concorrência. O próximo ensaio de dados reais é no clone restaurado, com o serviço oficial, papel restrito e manifesto vinculado ao alvo, sob responsabilidade do HD Externo. [Evidência](docs/HANDOFF_ATUAL.md).

## Legado — serviço e retomada dos quatro canais (03/12/2026)

- Responsável: HD Externo, base `ceb80fb3`. Vinte testes canônicos de contatos passaram em PGlite. Em fixture descartável, os quatro canais do pacote privado `676870ba` seguiram pelo serviço e repositórios oficiais, com papel restrito da fixture, RBAC e auditoria. IDs de cliente, Grupo e ator da fixture são sintéticos.
- A interrupção após commit, antes do journal, foi recuperada pelo executor existente: um replay, sem duplicação ou novo evento. Aplicação e reversão geraram dois eventos auditados; a reversão devolveu NULL, preservou escalares e foi recusada em cenário separado com edição posterior. Fixture encerrada. A prova reutilizou a fase de execução do checkpoint; não certifica ACL ou publicação de pacote na HML.
- Próximo: aplicar o mesmo serviço ao clone restaurado com papel restrito e alvo real vinculado ao manifesto; depois revalidar backup, papel e escopo para decisão de escrita. Nenhuma carga, grant ou deploy na HML ou no operacional.

## Legado — CAS e reversão de quatro canais no clone (03/12/2026)

- Responsável: HD Externo, base `5019de9e`. Pacote privado `676870ba` contém quatro canais que passaram no schema oficial (três telefones e um e-mail), todos de um mestre ativo com `contatos IS NULL` no backup `d48a6e70`. SHA conferido no HD e na VPS.
- Prova SQL em PostgreSQL 17 descartável, sem rede, com transação encerrada por rollback: um alvo e quatro canais; reaplicação pelo CAS escreveu zero; reversão recusou edição posterior simulada; sem divergência, devolveu SQL NULL e preservou os demais campos, inclusive escalares. Clone removido. Esta prova não executou o serviço canônico nem o registro de auditoria neste recorte real.
- Próximo: validar o recorte pelo serviço canônico em clone com papel restrito, auditoria e checkpoint; conferir pré-imagem, metadados e autorização específica antes de propor gravação. Nada gravado na HML ou no operacional.

## Legado — saldo de contatos fora do lote anterior (03/12/2026)

- Responsável: HD Externo, base `c2593855`. Export e pacote anterior conferidos por SHA-256; 17.722 campos brutos de 7.308 códigos cruzados em PostgreSQL 17 descartável, sem rede, backup `d48a6e70`, somente leitura e schema explícito. Por identidade exata: 332 campos/102 mestres ativos, 3.795/1.500 inativos e 13.595/5.706 sem mestre exato.
- Dos 5.706 códigos, 5.422 (13.096 campos) coincidem por código com candidatos da fila de origem registrada `LEGACY_TID_EXETPS`, sob identificador de origem diferente do lote de contatos. Isso não os torna mestres nem comprova equivalência de origem. Restam 284 códigos (499 campos) sem candidato na comparação. Inativos e fila preservados.
- Nos mestres ativos: 326 canais têm chave existente e não devem ser reaplicados; dois falharam no schema. Quatro passaram (três telefones e um e-mail), todos com contatos SQL NULL no backup. Próximo: ensaiar esses quatro com o adaptador canônico, CAS de NULL, preservação de escalares, repetição e reversão. NULL representa desconhecido, não lista vazia. Nenhuma carga, alteração de acesso ou deploy.

## Legado — validação canônica dos 197 canais (03/12/2026)

- Responsável: HD Externo, base `0207e3ff`. O schema `clienteContatoSchema` vigente foi executado sobre os candidatos do inventário `3e62161b`, após conferir os hashes da fonte e do pacote anterior. Dois controles sintéticos confirmaram que o schema aceita um telefone de teste e rejeita um e-mail malformado.
- Resultado: zero aptos. Os 175 e-mails tiveram erro de formato e os 22 telefones, erro de texto. Não normalizar por suposição. O campo de possível duplicidade por valor continua separado. Recibo privado `7b4c6055`, conferido no HD e na VPS; nenhuma carga, ensaio de escrita ou alteração de acesso.
- Próximo: classificar os 17.722 campos fora dos códigos do lote anterior contra mestres e fila/histórico do backup, por origem e código. Só preparar complemento quando houver mestre comprovado, valor aceito pelo schema e lacuna no destino.

## Legado — conferência de 197 canais no backup restaurado (03/12/2026)

- Responsável: HD Externo, base `914da896`. Backup `d48a6e70` confirmado por SHA-256. Tabela canônica de Clientes restaurada em PostgreSQL 17 descartável, em memória, sem rede e com o tar somente leitura. Consulta UTF-8 em transação READ ONLY, sem fallback para public. Clone removido ao encerrar. Esta prova não ensaia ACL ou escrita.
- No recorte privado `3e62161b`, os 197 campos checados (175 e-mails e 22 telefones) não tinham chave canônica, chave legada do mesmo tipo ou valor literal equivalente no destino restaurado. Escopo, ID, código e fonte conferiram; as chaves dos canais anteriores do lote ainda estavam presentes. Um campo com possível duplicidade por valor segue separado dos 197.
- Próximo: executar o validador canônico sobre o recorte e ensaiar o complemento somente para canais válidos, mantendo os contatos atuais e exigindo fingerprint atualizado antes de qualquer escrita. Ausência nesse backup não comprova ausência na HML atual. Sem carga, alteração de acesso ou deploy.

## Legado — cobertura do lote anterior de contatos (03/12/2026)

- Responsável: HD Externo, base `6d0a949c`. Export nativo, pacote de aplicação e journal conferidos contra os hashes dos recibos. As 15.870 operações correspondem entre pacote e journal, com zero conflitos no recibo. Todos os 41.737 canais encontram chave e valor literal na fonte recortada: 33.418 telefones e 8.319 e-mails.
- Fora do pacote: 17.920 campos não vazios, dos quais 17.722 pertencem a códigos não processados naquele lote. Isso não indica ausência no destino nem elegibilidade. Nos códigos já processados, há 198 campos em 173 clientes (176 e-mails e 22 telefones): um repete valor sob outra chave e 197 precisam de leitura do estado atual e validação canônica. Não mesclar pela igualdade de valor.
- Próximo: cruzar os IDs já vinculados com backup restaurado em leitura, distinguir valores atuais, já conciliados, inválidos ou conflitantes e preservar edições posteriores. Inventário de reconciliação privado `3e62161b`; recibo agregado `dba4dca9` conferido no HD e na VPS. Nenhum novo lote apto, ensaio de carga ou escrita na HML/operacional.

## Legado — cobertura das chaves nativas na EXETPS (03/12/2026)

- Responsável: HD Externo, base `63a12a73`. Leitor descartável existente, sem rede ou portas, com 3 GiB e 0,65 CPU. Nove bases abriram `READ_ONLY`; leitor desligado ao fim. Sem restaurar novamente, copiar pares brutos ou consultar HML.
- EXETPS: 48.568 chaves contato/cliente/sequência, sem duplicata, 48.134 com cliente único na origem; 35.309 chaves Obra/Cliente/Item/Sequência, sem duplicata, 35.225 com cliente único na origem. São relações na fonte, não elegibilidade no destino. Antes de preparar complemento de contatos, excluir os canais já conciliados e proteger edições posteriores.
- Dos 3.096 ajustes, zero coincidiram pelo trio Cliente/Item/Sequência; 1.536 corresponderam por Cliente/Item a um candidato único e 1.560 não corresponderam. Próximo: obter a semântica nativa da sequência de ajustes e o mapeamento de Empresa antes de gerar manifesto. Recibo agregado conferido no HD e na VPS (`e4b5c762`). Nenhum dado pessoal exportado, nenhuma escrita na HML ou no operacional.

## Legado — executor de baixas históricas (03/12/2026)

- Nuvem compôs a PR #626 com `292fe68f`. Nove testes focados passaram. O HD Externo mantém a próxima prévia em leitura e a confirmação de destino, ator, backup e hashes. A autorização específica de escrita permanece pendente. [Evidência e retomada](docs/HANDOFF_ATUAL.md).

## Legado privado — MDF/LDF acima de 256 MiB (03/12/2026)

- Responsável: HD Externo. Base de execução: `e082eb19`. Dos 20 caminhos, dois coincidiram por SHA-256 (2.032.140.288 bytes), nove divergiram apesar do mesmo tamanho (34.221.326.336 bytes lógicos, 17.618.698.240 bytes únicos) e nove não tinham candidato por tamanho na área pesquisada (25.356.140.544 bytes brutos). A comparação releu 11 fontes no HD e quatro arquivos na VPS. Recibo privado nos dois lados. Variantes preservadas.
- EMP01, EMP03, EXETPS e Auditoria têm MDF/LDF presentes no mesmo conjunto local; presença não comprova abertura. O log de Auditoria arquivado tem tamanho diferente dos demais. Folga VPS: 23.433.519.104 bytes. Próximo: selecionar pares pelo recibo e pela demanda, extrair em cópia isolada no HD e transferir apenas os insumos necessários por hash.
- Carteira SCI: VM localizada no perfil privado do D:, desligada, oito redes desativadas. O boot anterior já falhou em DXE_AP com RAM suficiente. Falta Windows isolado funcional conectado somente ao SQL restaurado; nenhum relatório novo. Sem transferência de dados, carga, deploy ou alteração no operacional nesta rodada.

## Legado — Clientes em escala sintética (03/12/2026)

- O CI de `756bcd4f` confirmou no PostgreSQL 5.001 Clientes sintéticos em 11 lotes, sem duplicação na repetição e sem registros ativos ao final da reversão. Nuvem integrou a prova em `e4f37e24` e confirmou CI e empacotamento no SHA exato. Conferência do tar no destino, versão servida e aceite funcional seguem pendentes. A carga real depende da conciliação e da confirmação do destino pelo HD Externo. [Evidência e retomada](docs/HANDOFF_ATUAL.md).

## Legado privado — faixa de 32 a 256 MiB concluída (03/12/2026)

- Responsável: executor HD Externo. Base de execução: `864f4d4e`. Faixa completa: 48 caminhos, 22 reaproveitados por SHA-256 e 26 atendidos por 24 objetos únicos enviados em duas remessas (2.532.208.008 bytes físicos). Nesta retomada: 15 caminhos, 13 objetos, 2.035.404.168 bytes. Tamanho e SHA-256 relidos na VPS; zero pendentes na faixa. Recibo no HD e na área privada.
- Folga após a transferência: 23.433.609.216 bytes. Acima de 256 MiB: cinco arquivos fora dos pares SQL (3.818.421.805 bytes) sem SHA-256 correspondente na área pesquisada; dos 20 MDF/LDF, nove (25.356.140.544 bytes) não têm candidato por tamanho, e os outros 11 ainda exigem comparação por SHA-256. Próximo: confirmar necessidade dos cinco arquivos e preparar extração isolada no HD pelos pares intactos, enviando os insumos ou exports necessários.
- Transporte não é carga. Sem deploy, escrita em banco ou alteração no ERP operacional.

## Verificações Nuvem — 03/12/2026

- Comercial 360: 23 testes locais passaram. O HD Externo mantém o próximo ensaio da conversão 3Z com captura validada antes do clique.
- Legado: regressão de retomada de Clientes integrada em `864f4d4e` com CI aprovado. Pacote do mesmo SHA publicado no GitHub. Conferência do tar no destino, SHA servido e aceite continuam pendentes. Evidências e próximos passos no [HANDOFF](docs/HANDOFF_ATUAL.md).

## Legado privado — faixa de 8 a 32 MiB verificada (03/12/2026)

- Responsável: executor HD Externo. Base: `70c4d5d4`. Dos 84 caminhos (1.229.420.948 bytes), 79 já tinham cópia íntegra na VPS. Os cinco faltantes (124.373.570 bytes) foram transferidos via SFTP retomável e conferidos por tamanho e SHA-256 no destino. Zero pendências nesta faixa; recibos no HD e na área privada.
- Folga após a transferência: 25.965.912.064 bytes. Restam 73 caminhos acima de 32 MiB (69.979.172.924 bytes brutos), ainda não comparados integralmente por hash. Próximo passo: comparar por tamanho e SHA-256, priorizar insumos de migração e enviar apenas o saldo que couber com margem técnica.
- Nenhuma carga, publicação ou alteração de acesso nesta rodada. HML e operacional não foram alterados.

## Cadastros — diagnóstico após retorno de 787ebae3

- **Transporte integral do acervo, rodada HD Externo 03/12:** inventário físico do diretório do HD: 2.930 caminhos, 72.537.351.180 bytes, incluindo originais, variantes, exports, relatórios e arquivos de proteção; os 1.857 originais continuam com seu recibo próprio. Até 8 MiB: 2.773 caminhos/1.328.757.308 bytes, 2.734 reaproveitados por SHA-256 na área privada da VPS; 39 caminhos faltantes recebidos como 38 objetos, 24.829.087 bytes enviados e relidos por tamanho e SHA-256 (25.877.663 bytes lógicos), zero pendentes nessa faixa. Recibo privado no HD e na VPS. Os quatro exports de 03_EXPORT_STAGING já estavam íntegros. Acima de 8 MiB: 157 caminhos/71.208.593.872 bytes inventariados, SHA ainda pendente; 37 caminhos/31.807.020.535 bytes sem candidato sequer de tamanho na área pesquisada, não equivalem a bytes únicos. Folga final 26.090.393.600 bytes. Próximo HD Externo: comparar pelo manifesto existente e SHA-256 dos 157, priorizar faltantes por tamanho e espaço efetivo, enviar em faixas retomáveis sem apagar variantes, volumes ou backups. Sem nova carga, deploy ou alteração de banco.

- **3Z salvou e reabriu orçamento pela interface, HD Externo:** `ce5a5a5e` no clone. Recarregar a sessão 3Z e aguardar a grade antes do clique fez o editor abrir. Orçamento sintético `00000002` salvo no navegador integrado e reaberto após recarga: 1 U3Z, preço oficial e total R$ 12,00. Diálogo de fechamento abriu; retirada com data habilitou Confirmar, mas o diálogo continuou aberto após o clique. Conferência somente leitura: 3Z zero pedidos vinculados, CPA um (prova HTTP anterior). Entrega não ensaiada: o perfil não tinha leitura de locais e não se presumiu endereço. Próximo HD Externo: capturar status da requisição de conversão pela interface e diferenciar guard, cancelamento e erro de API; sem repetir orçamento já gravado. Sem HML ou operacional.

- **CPA, Orçamento → Pedido por HTTP no clone:** composição `ce5a5a5e`, Auth sintético e papel restrito, orçamento `00000002` salvo e reaberto pela interface (recibo `05b81fa3`, branch HD Externo), 1 UCPA a R$ 12,00. Na cópia descartável, leitura de auditoria por Grupo/Empresa e entidades Orçamento/Pedido, e migration canônica 044 aplicada após falha fechada `PEDIDO_SCHEMA_IDEMPOTENCY_MISSING`. POST de conversão para RETIRADA 201, GET Pedido 200 com preço/total R$ 12,00, repetição 409 `ORCAMENTO_ALREADY_CONVERTED`; um pedido pela chave de vínculo no banco. Sem entrega presumida, conversão pela interface, emissão ou cobrança. Próximo: repetir gravação/conversão pela interface na 3Z e investigar aviso pós-save da CPA; preservar prova HTTP. API e PostgreSQL encerrados; sem HML ou operacional.

- **Comercial 360, checkpoint em `ce5a5a5e`:** quitação HTTP em CPA e 3Z concluída com Auth sintético e papel restrito (`44959bf3`); a auditoria e o saldo zero foram conferidos após reinício do banco (`79eadef6`). Login no Chrome e reabertura do Orçamento existente confirmados (`72b1d5a6`). O 503 de Produtos no editor foi `PRODUTO_EMPRESA_DISABLED` (`b878a78e`), distinto dos 503 de resumo de Pedidos. HD Externo retoma salvamento e conversão pela interface com unidades sintéticas por Empresa (`3c3260ab`). Aceite de ponta a ponta e a configuração contábil real continuam pendentes.

- **Orçamento com preço oficial, prova HTTP HD Externo:** `ce5a5a5e` no clone descartável. Tabela e item sintéticos de R$ 10,00 por Empresa, unidade e produto, vinculados somente ao Cliente–Empresa sintético. A primeira tentativa revelou ausência de `orcamentos.tabela_preco_id`; migration canônica 039 de `574771aa` aplicada apenas no clone, sem fallback para `public`. POST autenticado com preço de R$ 999,00 e quantidade 3; CPA respondeu 201, 3Z persistiu na primeira execução após 039 e foi recuperado sem repetir a escrita. GET 200 nas duas Empresas preservou preço oficial R$ 10,00 e total R$ 30,00, um orçamento por escopo testado. Auth sintético, papel efetivo restrito e permissões de ensaio apenas no clone. Próximo: repetir pelo formulário real, validar conversão e seguir até expedição/quitação. Sem HML ou operacional.

- **Financeiro `ce5a5a5e`, prova HTTP HD Externo:** clone descartável `expedicao_574771aa_fixture`, PostgreSQL só via socket e schema isolado sem `public`. API compilada em loopback, Auth sintético por requisição com dois tokens por empresa, papel efetivo NOSUPERUSER/NOBYPASSRLS via `SET ROLE` na conexão de ensaio, separado do pool de Auth. Para CPA e 3Z, nos pedidos sintéticos já fracionados: um título de R$ 30,00, faturamento repetido com replay, baixa de R$ 10,00 deixou R$ 20,00, quitação e repetição com replay; GET com segundo token devolveu um título com saldo R$ 0,00. A leitura inicial do pedido com `FOR UPDATE` exigiu policy de UPDATE por Grupo/Empresa no papel exclusivo do clone. Vínculos de plano e centro sintéticos; CC011 não usado. API e PostgreSQL encerrados. Não é aceite no navegador, nem prova de login SQL direto ou da jornada desde o orçamento. Próximo HD Externo: rodar interface autenticada com revenda e produção nos dois contextos. Sem HML, emissão ou cobrança real.

- **Composição integrada, smoke HD Externo:** tar `ce5a5a5e` reconferido por SHA-256 e extraído na VM. Em loopback, API `/api/v1/meta`, marcador web e HTML do Dashboard responderam 200; API e web informaram `ce5a5a5ead56b158fd98768542964c855a4d714e`. Smoke com web servida pelo executor e API compilada, sem login. Consulta somente leitura no clone de `ed4e2875`: 12 centros ativos para 3Z; um ativo para CPA (`CC011` com `empresa_id` da CPA). Confirma cadastro no destino, não aplicação à venda na origem. `plano_contas`, `contas_receber` e `contas_receber_recebimentos` ausentes do schema isolado. Próximo HD Externo: compor as dependências contábeis canônicas em cópia descartável, com parâmetros sintéticos quando necessário, Auth e papel restrito; não usar CC011 operacionalmente sem prova de origem. API e PostgreSQL encerrados. `43df0663` não encontrado no D: consultado. Sem carga, publicação ou alteração na HML.

- **Expedição #625, prova HTTP do HD Externo:** API compilada do tar `574771aa` em loopback, `/api/v1/meta` HTTP 200 com SHA `574771aa7a3e04c2986b5c5ab2056cb3a20cf0d5`, igual ao marcador web. Base descartável `expedicao_574771aa_fixture` derivada de `ed4e2875`, PostgreSQL apenas por socket, migrations 036/037 e delta fracionado aplicados só nessa base. CPA e 3Z, cada uma com pedido sintético de 3 unidades: entregas de 2 e 1 unidades retornaram 201 com IDs distintos; tentativa de 2 após a primeira recebeu 409 `ENTREGA_PEDIDO_ITENS_DIVERGENTES`; reenvio retornou o primeiro ID e o banco manteve duas entregas. Prova HTTP com headers de desenvolvimento e perfis sintéticos, não login real nem prova de ACL/RLS pelo papel restrito. API e PostgreSQL encerrados; base descartável preservada. Próximo HD Externo: composição com Auth de ensaio, revenda e produção por empresa, parcial e quitação em nova sessão. Sem emissão, cobrança ou alteração em HML/operacional.

- **Recibo único HD Externo, 03/12/2026 (somente clone):** ZIP `ERP-Zuccaro-clones-574771aa-ce5a5a5e.zip`, 8.973.001 bytes, SHA-256 `d238ba5adae6192da2b8441221f83d840280f64390e05f1bf0359f9e7abf350c`, seis membros. `expedicao-fracionada-574771aa.tar.gz`: 4.151.228 bytes, SHA-256 `88cafe26ddd79a12ebff97e312cde53d1316b56cef9b3499db06c36e0fbaedc6`, 2.240 arquivos. `erp-ce5a5a5e-validacao.tar.gz`: 4.157.014 bytes, SHA-256 `de7f83dac4146b6b80cbc4836237b4148e67ed8093d8382abd0eb0b0212098ac`, 2.242 arquivos. D: e VM: hashes e todos os membros conferidos; manifestos externos e internos idênticos no D:, marcador web de cada SHA e marcador API `fornecedor-read.json` do integrado conferidos; versão HTTP ainda não exercitada. `43df0663` não recebido nos diretórios consultados. PR #601 consultada via Git, head `11c22887`. Executor Linux isolado acessível, `574771aa` extraído. Próximo HD Externo: preparar banco descartável, aplicar contrato de Expedição só no clone e executar aceite autenticado. Sem teste de venda, carga ou deploy em HML.

- **CI exato da composição:** `ce5a5a5e` terminou com backend/PostgreSQL, A1 e Comercial–Expedição aprovados e uma falha de frontend. O hash esperado de `VisualizadorProdutos.jsx` antecedia as colunas oficiais de catálogo do commit `3d4cdc2f`. A sucessora `43df0663` altera somente a referência no teste e passou nos 11 testes focados. [CI original](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/47076699359) e [CI da sucessora](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/47077667676). O CI da sucessora passou em frontend, backend/PostgreSQL, A1 e Comercial–Expedição. O job de empacotamento HML foi pulado na branch de CI. O tar local da sucessora `erp-43df0663-validacao.tar.gz` contém 2.242 arquivos conferidos, API e web no mesmo SHA e SHA-256 `132d5567b7c89921c800ef29cea27ad742acf27f1562f253e481a91cce2edd89`. A Nuvem mantém o tar da sucessora como validação local. Os dois tars originais a transferir continuam reservados ao clone. Aceite autenticado e HML seguem pendentes.

- **Comercial 360 e Expedição #625 na composição `ce5a5a5e`:** 14 testes passaram com dados sintéticos. Confirmada a presença do HEAD `574771aa` no SHA do pacote. A composição persistida passou por Cliente, Orçamento, Pedido, entregas fracionadas e financeiro interno. A API confirmou baixa parcial, repetição idempotente, auditoria e saldo `0.00` por parcela na releitura da mesma aplicação. Os testes também confirmaram isolamento por Empresa e recusa após revogação de acesso. HD Externo: repetir no clone autenticado para revenda e produção em CPA e 3Z, abrir nova sessão para conferir a quitação e registrar o vínculo contábil efetivo por Empresa. A conta `3.1.01` segue comprovada no Grupo. Ensaio local sem emissão ou cobrança real.

- **Preços vigentes #609 na composição `ce5a5a5e`:** passaram 25 testes de API e snapshot com dados sintéticos. Listagem e detalhe HTTP preservaram o código literal `001` e a edição conjunta de cabeçalho e itens após reiniciar a aplicação. Falha em item reverteu a operação conjunta. Nuvem reconferiu o hash do tar original `59ad0919` (`1bb03fcbba8a3d7919caeb4895d133563b68089e564ee2f55cbb6b982db25964`). HD Externo: conferir o recebimento privado e repetir a leitura autenticada em clone. Para a `001` vista em Casa, preservar a sessão e capturar versão, contexto e origem efetiva antes de atribuir Empresa. O ensaio sintético mantém pendente a procedência da tabela real.

- **Pacote geral para validação em clone:** a Nuvem compôs `ce5a5a5ead56b158fd98768542964c855a4d714e` a partir de `08efb7bf` e da #633 `98e7d80c`. Passaram 45 testes locais de interface, incluindo Vendas no Chromium. Na mesma composição passaram 51 testes locais de backend, cobrindo isolamento de contexto, resumo de Pedidos, snapshot de Preços e entregas fracionadas com repetição idempotente. API e web têm o mesmo SHA. Manifesto e marcadores conferidos para Fornecedores em leitura e Expedição fracionada. Arquivo `erp-ce5a5a5e-validacao.tar.gz`, SHA-256 `de7f83dac4146b6b80cbc4836237b4148e67ed8093d8382abd0eb0b0212098ac`, estado `UNPUBLISHED_VALIDATION`. O [CI da #633](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46951026282) passou no SHA exato `98e7d80c` com backend, frontend e composição Comercial–Expedição. O job de empacotamento HML foi ignorado nesse run. O SHA combinado `ce5a5a5e` tem evidência local. Próximo passo do HD Externo após recebimento privado: no clone autenticado, conferir o mesmo período e exclusão de cancelados em Vendas e Dashboard, comparar Grupo CPA, CPA e 3Z e registrar zero oficial, acesso restrito e indisponibilidade. Sem instalação em HML ou aceite funcional.

- **Baixas históricas #626, contraprova Nuvem:** composição local `2a8c5028` aplicou `7b7e850c` sobre `8280d126` sem conflitos. Nove testes passaram, incluindo recusa de destino divergente e exigência de autorização exata por modo, destino, manifesto, backup e delta de acesso. A branch de integração atual ainda contém somente os sete testes anteriores e não carrega os executores adicionais da #626. O HD Externo conserva o recibo de reversão em clone. Escrita em HML depende de aprovação específica.

- **Troca CPA → 3Z, classificação das chamadas de sessão:** no código de `bb6e17b5` há três usos do mesmo caminho: POST de login e GET de revalidação em `erpHttpSession.js`; GET com parâmetro `guard` em `httpApiClient.js` para `entityGuard`. Entre os iniciadores do guard estão `Button`, `ProtectedAction`, `ProtectedSection` e verificações do Layout. O Layout agrupa apenas chamadas simultâneas com payload igual. O total de 47 do recibo `3cd086a7` mede o caminho, sem distinguir esses usos. HD Externo: coletar método, presença de `guard`, iniciador, fase da troca e status, sem registrar o valor de `guard`, query completa ou credenciais. Nuvem usa essa distribuição para localizar o ponto de repetição antes de mudar cache ou RBAC.

- **Relatórios, correlação de erros no clone:** recibo `a4cadecd` ligou um `TENANT_CONTEXT_EXPIRED` de Produtos a uma conexão que fechou antes da resposta pelo mesmo request ID. Os três HTTP 503 concluídos de Pedidos são eventos distintos. No código de `513f1589`, o status 503 pode vir de `AUTH_UNAVAILABLE`, `PROFILE_UNAVAILABLE` ou `PEDIDO_RESUMO_UNAVAILABLE`. Falta capturar apenas `error.code`, request ID, fase da troca e se a chamada era resumo da Empresa ou do Grupo, sem registrar a resposta completa. A #632 `5b8749a7` compõe sem conflito com este HEAD e está em rascunho, ainda sem execução de CI visível na API do GitHub.

- **Composição local #631 + #632:** a Nuvem aplicou `36e90fe8` sem conflitos sobre `228be248`, incluindo Relatórios, Cadastros, Preços e Expedição. No SHA local `08efb7bf`, passaram 39 testes de backend (contexto, Pedidos, Expedição e persistência) e 20 de interface, incluindo Chromium. Nenhum pacote foi gerado para essa composição. CI remoto da #632 e recibo do HD Externo sobre os 503 continuam pendentes.

- **Vendas, candidata #633:** em `1610a471`, os cards de quantidade, Valor dos pedidos e ticket usam o resumo oficial no modo HTTP. O contrato recebe período civil com fim exclusivo, exclusão de cancelados e status canônico quando aplicável. Os gráficos e o export mantêm a lista existente. Typecheck e 36 testes focados aprovados. Nuvem acompanha o CI da [PR #633](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/633). HD Externo valida em clone os totais positivos de Grupo, CPA e 3Z e a distinção entre zero oficial, acesso restrito e indisponível. Em `98e7d80c`, Chromium montou `RelatorioVendas` com o cliente HTTP real e respostas sintéticas: Grupo R$ 300,25 e ticket R$ 150,13, CPA R$ 100,13, 3Z R$ 200,13, além de zero oficial, 403 e 503. Confirmou período de 01 a 02/12 com fim exclusivo no dia 03 e exclusão de cancelados. Os 36 testes passaram. Aceite autenticado em clone segue pendente.

- **Pedidos, valores positivos em clone:** `9c3c757a` confirma dois pedidos elegíveis, soma do Grupo de 300,250000 e ticket de 150,125000, excluindo cancelados e respeitando o início inclusivo e fim exclusivo. A aba Vendas de `513f1589` ainda soma `valor_total` da lista da fachada, limita o universo à resposta e exclui apenas o literal `Cancelado`. Para igualar indicadores, Nuvem deve ligar os cards de Vendas ao resumo oficial com os mesmos filtros, mantendo gráficos e export no contrato atual até haver agregações compatíveis. Aceite visual pendente.

- **Pedidos e cancelamentos #632, regressão ampliada:** no SHA `36e90fe8`, passaram 37 testes de backend de contexto, serviço e HTTP de Pedidos, e 27 testes de Dashboard, incluindo Chromium. Ausência de resumo segue indisponível em vez de zero, e mudança/revogação de escopo descarta o resultado anterior. Na amostra do clone, os códigos dos três 503 permanecem pendentes. O [CI da PR #632](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46948150807) passou no SHA exato, incluindo backend com PostgreSQL.

- **Cancelamentos #632, pacote de clone:** Nuvem conferiu o tar `erp-36e90fe8-cancelamento-clone.tar.gz` de 4.146.807 bytes, SHA-256 `6b74cf97cec592aa186e0f3263519f70b8126e4aed5a95fc778c74b46ea47af4`. Os 2.240 arquivos batem com o manifesto, API/web confirmam `36e90fe8` e o bundle da API inclui `CLIENT_REQUEST_CANCELLED`. Estado `UNPUBLISHED_VALIDATION`. HD Externo: após recebimento privado, reproduzir cancelamento de Produtos e correlacionar por request ID, mantendo registro separado dos 503 de Pedidos. CI remoto e aceites pendentes.

- **Contexto HTTP, classificação de cancelamento:** a candidata `6af2bfbb` registra `CLIENT_REQUEST_CANCELLED` com request ID quando `TENANT_CONTEXT_EXPIRED` chega após a conexão fechar antes de concluir a resposta. A mesma exceção em resposta ativa e os demais erros continuam no tratamento habitual. A regressão falhou antes; após o ajuste, 12 testes e typecheck passaram. Sem alterações na validade do contexto ou no SQL. Nuvem verifica CI e HD Externo correlaciona a troca autenticada antes de compor uma sucessora. A [PR #632](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/632) porta o recorte isolado sobre a integração em `5b8749a7`. Typecheck e os 12 testes passaram nesse SHA. CI remoto a confirmar. Em `36e90fe8`, o ensaio HTTP percorreu o middleware real após o aborto. Confirmou um único evento com o ID da requisição cancelada, zero logs de erro, nenhum SQL antigo e 200 no novo escopo. Os 12 testes passaram. CI do novo SHA a confirmar.

- **Contexto HTTP, contraprova Nuvem:** em `eb2fbcf6`, cancelamento real do cliente HTTP fechou a resposta em loopback. Uma operação atrasada da requisição antiga recebeu `TENANT_CONTEXT_EXPIRED` e nenhum SQL antigo chegou ao pool sintético. A requisição nova respondeu 200 e o pool recebeu somente os IDs do novo escopo. Onze testes locais passaram. A prova demonstra um mecanismo possível para o log observado e preserva a expiração. HD Externo deve correlacionar o mesmo request ID com cancelamento, status e rota da sessão autenticada antes de concluir a causa em Relatórios ou Cadastros.

- **Relatórios #631, navegação validada em clone:** o HD Externo confirmou atalho, período e escopo em Grupo CPA, CPA e 3Z usando web `bb6e17b5` e API `513f1589`. Nuvem confirmou que não há delta em `server/` entre esses SHAs e que os dez testes de ciclo de vida do contexto passaram em `bb6e17b5`. O código invalida o contexto no `finish` ou `close` HTTP. Consultas com contexto estável foram 200 no clone. Para explicar `TENANT_CONTEXT_EXPIRED`, o HD Externo deve correlacionar por requisição o início, cancelamento e retorno durante a troca. Aceite de totais e do tar unificado pendente. Recibos `3d2cd243` e `c0d466eb`.

- **Composição local com Relatórios #631:** a Nuvem aplicou `bb6e17b5` ao ensaio de Cadastros, Preços e Expedição sem conflitos. No SHA local `228be248`, passaram 20 testes web, incluindo Chromium, e oito testes de Expedição e persistência. A composição preserva o roteiro de regressão e ainda depende dos aceites autenticados de Relatórios e Cadastros e do CI do SHA a publicar. O tar de clone da #631 continua vinculado a `bb6e17b5`.

- **Relatórios #631, pacote para clone:** Nuvem montou e conferiu 2.240 arquivos de `bb6e17b5`, API e web no mesmo SHA e ação corrigida no bundle. Tar `erp-bb6e17b5-relatorios-clone.tar.gz`, 4.146.857 bytes, SHA-256 `cf497fce6a36f29f7c50cad7a51850fc552de3c11e728d57b5ab62def268ba21`, estado `UNPUBLISHED_VALIDATION`. O recibo `7a9c647d` confirma que, no pacote anterior, o cabeçalho navegou com datas e escopo em Grupo e o atalho do período permaneceu no Dashboard. HD Externo: receber pelo canal privado e testar o atalho em Grupo, CPA e 3Z, confirmando decisão do guard, rota, período, datas e Empresa. Sem instalação em HML. A Nuvem iniciou o tar exato em loopback, com API em memória. Health, versão, Dashboard, Relatórios e bundle responderam HTTP 200. Marcadores API e web conferidos. [CI 46942223997](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46942223997) aprovado no SHA exato, incluindo PostgreSQL.

- **Relatórios do Período, candidata #631:** em `bb6e17b5`, a Nuvem ajustou o identificador de auditoria do atalho para `Dashboard.atalho_relatorios`. O BFF continua exigindo `Relatorios.visualizar` e recebe seção nula. A regressão falhou antes com `atalho` e passou depois em Grupo e Empresa. Doze testes locais aprovados. A [PR #631](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/631) tem [CI 46942223997](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46942223997) aprovado e aguarda contraprova autenticada em clone. O botão do cabeçalho tem diagnóstico próprio pendente. A Nuvem testou o destino gerado com React Router: `/Relatorios` corresponde à rota `/relatorios` e preserva Vendas, Grupo/Empresa e datas de 01 a 02/12 em ambos os escopos sintéticos. A contraprova começa após o callback de navegação. Para o cabeçalho, ainda falta a decisão do BFF e a confirmação de que o callback foi executado na sessão do clone.

- **Relatórios #629, contraprova de autorização:** executei `buildSensitiveGuardRequest` e `resolveSessionEntityGuard` juntos com perfil sintético autorizado a visualizar Vendas de Relatórios. Em Grupo e Empresa, o cabeçalho foi autorizado com seção nula e o atalho foi recusado para a seção derivada `atalho`. A contraprova explica a recusa do segundo botão nesse perfil. O primeiro botão depende do recibo autenticado, pois passou na fixture. O HD Externo registra status e decisão do BFF e se o callback recebeu URL, preservando o RBAC do destino.

- **Relatórios #629, botões do Dashboard:** o recibo `1f1f2876` confirma login e acesso pelo menu lateral via localhost. Os botões usam `navigate(url)`, na mesma aba, depois da autorização de `Button`. A execução do normalizador no SHA `513f1589` mostrou que ambos pedem `Relatorios.visualizar` no BFF `GET /api/v1/auth/session?guard=…`, mas o cabeçalho envia seção nula e o atalho de período envia `atalho`. HD Externo: capturar apenas status, seção e decisão do guard de cada clique em Grupo e CPA, além do aviso na tela, sem token. Nuvem: corrigir o mapeamento se a seção derivada causar recusa; se o guard autorizar, inspecionar o callback e URL produzida.

- **Relatórios #629, diagnóstico Nuvem:** no SHA exato `513f1589`, `App.jsx` só monta o Layout após autenticação. `Layout.jsx` chama `location.replace` de HTTP para HTTPS em qualquer hostname diferente de `localhost`, preservando porta, rota e filtros. A execução isolada do trecho confirmou redirecionamento em `127.0.0.1` e nenhum redirecionamento explícito em `localhost` ou em HTTPS. Se o túnel usou endereço numérico, o comportamento explica o erro após login; o recibo ainda não traz a URL ou o iniciador da navegação. HD Externo: capturar o hostname e o iniciador e repetir o teste desde a tela de login em HTTPS loopback com certificado confiável e proxy na mesma origem para web e API. Preservar o pacote e o CSP.

- **Preços históricos:** [PR #630](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/630) em rascunho no SHA `25d77136`. [CI 46935123270](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46935123270) aprovado em frontend, backend com PostgreSQL, composição e A1. A prova HTTP usou middleware de autenticação do ERP com identidade e perfis sintéticos: 401 sem token ou com token inválido e 403 para ator divergente. Nuvem revisa a montagem no canal operacional. No clone, o HD Externo confirmou ausência de USAGE do schema e de SELECT da tabela para o papel da API. Conferir paridade com a ACL de origem e repetir a prova autenticada no clone. Recibo `3b31babf`. A rota permanece no ensaio.

- **Preços históricos, Nuvem:** no SHA de trabalho `a07caa54`, PostgreSQL 16 descartável aplicou as migrations e recebeu oito eventos sintéticos. Login restrito ficou sem SELECT antes do grant de ensaio. Após o grant, SELECT disponível e INSERT, UPDATE, DELETE e TRUNCATE ausentes. RLS retornou oito chaves `001` a `008` na Empresa autorizada e zero sem contexto, sem Empresa, em outra Empresa e após rollback. CI do SHA no [run 46933935136](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46933935136). O HD Externo deve repetir a conferência no clone da candidata com a conexão real da API. Nenhum grant em HML.

- **Relatórios #629, SHA `513f1589`.** Nuvem confirmou 47 testes locais e CI completo. O runner conferiu manifesto, arquivos e o mesmo SHA em API e web. Artefato `15637070871`, SHA-256 ZIP `c290bec288b7f15ac3c4fb6c445dcd6beeff4b3a81fb482d32bc638e52ceaa92`. A conferência independente do ZIP e do tar ficou pendente após HTTP 403 no download pela Nuvem. HD Externo: baixar o artefato pelo GitHub, conferir ZIP, checksum do tar e manifesto e ensaiar em clone. Validar datas válidas e inválidas no link Dashboard → Relatórios, mantendo período, contexto e permissões. Retorno HML registrado em `63f1fae7`; API/web servidas em `1936c057` pelo recibo `43c706ee`. Aceite funcional pendente. O SHA não tem o trailer `HML-Fornecedor-Read: required`, exigido pelo empacotador para ativar o marcador de leitura. Os SHAs da composição de Cadastros `a44cf127` e da PR #625 `574771aa` não são ancestrais de `513f1589`. Reservar este artefato para o ensaio de Relatórios em clone. A sucessora geral para HML depende da contraprova autenticada de Cadastros e da validação de Fornecedores e Expedição na mesma composição. [CI 46932943185](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/46932943185)

- **Pacote local da composição `832581db`, Nuvem:** API e web no mesmo SHA, `UNPUBLISHED_VALIDATION`, Node 24.22.3, dependências instaladas pelos locks. Manifesto e marcador confirmam Fornecedores em leitura e Expedição fracionada. Todos os 2.241 arquivos conferidos. Tar `erp-832581db-validacao.tar.gz`, 4.152.982 bytes, SHA-256 `63232304ac2546e382be0310b1a3493d7c55a891aab9d541eeb279f982ab9088`. Sem banco, segredos ou migrations executadas. O empacotador geral não ativa a interface HTTP de Preços. Usar somente em clone após transferência privada. Sucessora para HML ainda depende da prova autenticada de Cadastros e de CI próprio no SHA publicado. A Nuvem extraiu o tar após verificar o checksum e iniciou a API compilada em memória, em loopback. HTTP 200 em `/health`, `/api/v1/meta`, `/cadastros`, `/expedicao`, bundle e marcador web. API e web confirmaram o SHA, e o leitor do bootstrap aceitou o marcador de Fornecedores. Processo encerrado. Este ensaio cobre inicialização e entrega estática; o HD Externo valida login, PostgreSQL e os fluxos em clone.

- **Expedição, Cadastros e Preços, contraprova Nuvem:** composição local `832581db` aplicou #625 `574771aa` sobre `ca468768` sem conflitos. Passaram 18 testes web e oito de API/persistência. A prova cobriu duas entregas, saldo de quantidade, replay, isolamento por Empresa, romaneio e devolução. Em paralelo, passaram as quatro grades e a abertura sob demanda. O SQL de fracionamento permanece no catálogo candidato. O HD Externo mantém o aceite autenticado de #625 em clone e a contraprova de Cadastros CPA → 3Z. Nenhum pacote sucessor geral saiu desta composição.

- **Cadastros, respostas atrasadas:** em Chromium sintético, o ensaio local `df322e79` reteve a resposta CPA, mudou para 3Z e confirmou cancelamento do sinal. Após liberar a resposta antiga, nenhuma linha CPA apareceu em Clientes ou Produtos. Quatro testes de grade passaram. HD Externo: repetir na rota completa com login e capturar o iniciador e o momento das chamadas.

- **Cadastros, reabertura de Clientes e Produtos:** ensaio local `e8d1b310` remontou cada visualizador com o mesmo QueryClient em Chromium. Clientes: 64,3 ms na primeira abertura e 61,9 ms na reabertura. Produtos: 63,4 ms e 69,7 ms. Cada grade fez uma leitura por abertura, e a linha anterior não apareceu enquanto a resposta da reabertura estava retida. Quatro testes de grade aprovados. Tempos de uma execução sintética, sem latência de rede real. HD Externo mantém a medição autenticada pela rota completa.

- **Cadastros, reabertura de Fornecedores:** no ensaio local `ed4a3bee` sobre `832581db`, remontar o visualizador real em Chromium com o mesmo QueryClient disparou uma leitura na primeira abertura e uma na reabertura. A linha de CPA ainda não apareceu enquanto a nova resposta sintética estava retida. Tempos observados: 65,0 ms e 57,6 ms. As quatro grades passaram. O ensaio usa transporte sintético e montagem direta do visualizador; HD Externo ainda mede a reabertura pela rota completa com login e separa os eventos da troca CPA → 3Z.

- **Cadastros, comparação no Chromium:** na composição local `832581db`, o ensaio `CADASTROS_COMPARE_BASE=a305a143` passou 2/2. A referência fez uma contagem antes do clique. A composição fez zero e só abriu a lista sintética de Clientes após o clique. O cartão Fornecedores ficou bloqueado durante o contexto pendente e reabilitou após sua resolução. Menu em 142,6 ms na referência e 80,3 ms na composição nesta execução. São medidas de uma fixture, sem medição de cache quente, API real ou troca autenticada. HD Externo: separar eventos de troca, navegação, expansão e clique no roteiro CPA → 3Z.

- **Cadastros e Preços vigentes, contraprova Nuvem:** a composição local `ca468768` combinou a #609 `ec9fd019` com `a44cf127` sem conflitos. Passaram 15 testes focados de abertura, grades, prefetch e KPIs. Em Chromium sintético, zero contagens antes do clique e uma contagem e uma abertura da lista sintética após selecionar Clientes. Fornecedores foi verificado no estado de contexto pendente e depois da resolução do contexto. As quatro grades, incluindo Tabela de Preço, passaram. A composição fica como evidência local. HD Externo mantém a próxima ação autenticada CPA → 3Z e o recibo privado de `59ad0919`.

- Nuvem compôs localmente as PRs #619, #620 e #628 e as contraprovas e3b65563/ad96397a sobre 05017e80. No SHA local a44cf127, 40 testes passaram, incluindo abertura sob demanda, grades em Chromium e KPIs. Lint dos arquivos alterados, typecheck e build web também passaram. As mudanças não foram integradas. A sucessora continua condicionada à correção comprovada da troca de contexto.

- **Expedição #625:** Nuvem reproduziu o build de `574771aa` em checkout Linux novo (Node 24.22.3/npm 11.19.1), com `npm ci` na raiz e `npm ci --prefix server`. O empacotador `--validation --expedicao-fracionada` passou sem modificar dependências; os 2.240 arquivos coincidem com o manifesto do tar original por `filesSha256=f3b6b06a24c9de60e278166a65f628dc9f301e4176e616e6d6f275374f856842`. HD Externo pode reproduzir por esse caminho se o tar original não chegar. Registrar hash do próprio tar e executar o aceite no clone. A causa da instalação reaproveitada na VM não foi isolada.

- Nuvem montou em Chromium o `VisualizadorProdutos`, componente aberto pelo cartão. Na base sem #620, a sonda falhou por ausência da coluna Unidade. Em `e2c4334e`, exibiu Unidade/KG, Classificação/CL-001 e código literal 001 com respostas HTTP sintéticas; paginação e troca CPA → 3Z também passaram. O ensaio isolado da janela não substitui login real na rota completa.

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

- **Cadastros e versão geral (02/12/2026).** API e web servem `1936c057`; health OK. `787ebae3` foi instalada, mas o cartão Fornecedores ficou desabilitado após CPA → 3Z no Chrome com login. O retorno conjunto foi confirmado. Nuvem: investigar perda de contexto no clone; HD Externo: repetir aceite autenticado na sucessora. Sem alterações de dados ou acesso. Não reaplicar os 789 Fornecedores.
- **Dashboard.** Nuvem confirmou CI `46918137775` aprovado no SHA `f5027390` da PR #628. O rótulo está pronto para a próxima composição. O ensaio de `787ebae3` terminou em retorno para `1936c057`; a PR #628 está reservada para a sucessora. A conferência funcional de Dashboard, Corporativo e Relatórios exige o mesmo período, contexto e regra de cancelamento. Gráficos aguardam agregações oficiais equivalentes.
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

- Nuvem reproduziu o tar byte a byte a partir do Git. O comando e o conteúdo esperado do recibo estão no [HANDOFF](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/blob/fbe7bd5a340017895e7984417445b267dcbc4698/docs/HANDOFF_ATUAL.md#reprodução-do-pacote-de-ensaio-no-hd-externo).

## Migração em escala — fila atualizada

- [HANDOFF](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/blob/fbe7bd5a340017895e7984417445b267dcbc4698/docs/HANDOFF_ATUAL.md#migração-em-escala--próximos-lotes-por-evidência) registra o ensaio privado de 10.104 baixas, a revisão do executor das 1.500 reativações e a evidência que falta para Revenda, Obras, Preços, Pedidos e Recebíveis.

- Reativação: `1aca05e8` identifica um artefato privado para runtime anterior. O HD Externo disponibiliza o sucessor de escrita para revisão da Nuvem. A aplicação e a reversão desse sucessor ainda precisam ser ensaiadas no runtime `1936c057`.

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

## Legado: fronteira de transporte e proximo lote

- IE 72ea5311: ensaio no clone 1936c057 passou para um campo/um cliente, com replay, rejeicao de fingerprint antigo, reversao, dois eventos e preservacao dos demais campos. Nenhuma escrita HML.

- IE independente: candidata 72ea5311 em revisao, runtime 1936c057, um mestre com fingerprint e origem conferidos, IE vazia e zero recibos/escritas. Reativacao 56cc0292 permanece sem aprovacao explicita.

- Reativacao HML: decisao 56cc0292, executor 871bd2b8, coorte 93a8f8dc, 3x500. Preflight do candidato passou na HML com zero escrita; 28.401.840.128 bytes livres e ed4e2875 restaurado/externo conferido. Falta aprovacao dos hashes e gates no ato.

- Reativacao 3x500: ensaio do runtime 1936c057 e backup ed4e2875 passou em clone isolado, com interrupcao apos commit, retomada sem duplicacao e reversao dos 1.500. Executor de ensaio 9d336100 nao serve para escrita HML. Nenhuma alteracao operacional.

- Executor exclusivamente de preflight 9478307f passou na HML 1936c057 com identidade fisica e papel fixados, 1.500 fingerprints e zero escritas. Aplicacao/reversao do sucessor ainda nao ensaiadas.

- Decisao candidata 489971b5 preparada na VPS privada para 1.500 reativacoes no runtime 1936c057, modo revisao nao executavel. Falta executor sucessor ensaiado no clone, pin fisico/ACL e aprovacao dos hashes finais. Sem escrita HML.

- Reativacao: preflight canonico exclusivamente READ ONLY no runtime 1936c057 validou 1.500 fingerprints, RBAC restaurar/inativar e ausencia de checkpoints. Zero escrita. Pacote bfc22dee original inalterado; falta emitir e ensaiar sucessor para escrita.

- Reativacao bfc22dee: 500/500 por grupo ainda inativos e compartilhados no Grupo CPA, por ID em leitura HML. Executor 1aca05e8 passou node --check, mas seu manifesto fixa a8de719c, diferente de 1936c057 em servico. Sem escrita; revisar novo pacote e repetir preflight canonico sem contornar a trava.

- Revalidacao 02/12: hashes de IE 03994dc8, reativacao bfc22dee e historico ba29c9c8 conferidos na VPS. Leitura HML: 17.472 mestres, 15.972 ativos, 5.423 na fila e 789 fornecedores. Maior lote cadastral ensaiado segue 1.500 reativacoes; historico de 12.514 segue clone-only. Nenhuma escrita, transferencia ou limpeza.

- Codex HD Externo, 02/12/2026, base 32a72b38: original 1.857 arquivos/21.102.245.906 bytes nos manifestos, sem divergencia. VPS extraida: 1.839/2.438.903.826; 18 pares-componentes/18.663.342.080 arquivados no HD com recibos, nao reenviar sem necessidade de extracao. Staging VPS: 913/287.977.635. Revenda relida por SHA nos dois lados; nenhum insumo identico retransmitido.
- Maior lote ja ensaiado e sem escrita: 1.500 reativacoes bfc22dee, depende de aprovacao especifica e revalidacao. Nao reativar para ajustar a grade. Nenhuma transferencia, limpeza ou carga nesta rodada.
- HML em 1936c057, API/web e health confirmados. Prova do clone de Cadastros concluida; aceite na sessao real ainda pendente. Matriz e captura sanitizada no HANDOFF.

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

## HML e legado — retomada de 09/12/2026

- API/web `1936c057`; pacote `117b6ac0` íntegro em staging. Sem proteção oficial validada, deploy ou R2. Legado: 14 cópias do Drive conciliadas por hash e tamanho com o manifesto do HD. [Recibo e próximas ações](docs/HANDOFF_ATUAL.md).

## Clientes publicado em HML (09/12/2026)

- Aceite autenticado ainda não executado: o controlador do navegador não iniciou. API/web reconfirmadas em `117b6ac0`; retomar a captura autenticada nos três contextos. [Roteiro](docs/HANDOFF_ATUAL.md).

- API e web `117b6ac0`, prontidão HTTP 200, retorno `1936c057` preservado. Agendador recuperado com backup `0940a570` restaurado e verificado no HD. Aceite com login pendente. R2 não executado. [Recibo e roteiro](docs/HANDOFF_ATUAL.md).

## Notas preservadas da PR #601

## 05/12/2026 — Recorte 104 PR #601: mojibake/cobrança/sync/locais pt-BR
- **Branch / PR:** `cursor/frontend-dashboard-cadastros-3cfd` (PR #601). Zero diff em caminhos reservados ao Codex (`server/*`, `src/api/*`, `VisualizadorUniversalEntidadeV24.jsx`, `Relatorios.jsx`, `Expedicao.jsx`).
- **UX:** Corrige mojibake (PriceBrain, seletor produção, caixa); Gerar Cobrança; sync marketplaces; locais cliente; chamados; OP obrigatória.
- **Provas:** `tests/ptbr-moji-cobranca-sync-r104.test.js` PASS.
- **Dependência Nuvem:** HML; consolidação DashboardCorporativo/Chatbot×Hub.
- **Validação focada (fila CONTINUE):** testes acima PASS.
- **Próximo:** HML; consolidação visual pós-Nuvem; próximo slice UX/a11y finishable.
## 05/12/2026 — Recorte 103 PR #601: RBAC/compras/financeiro pt-BR
- **UX:** ProtectedAction/portal; solicitações/ordens de compra (corrige nulls); Central de Aprovações; usuários/RBAC; importação migração; títulos Caixa.
- **Provas:** `tests/ptbr-rbac-compras-financeiro-r103.test.js` PASS.
## 05/12/2026 — Recorte 102 PR #601: PedidosTab/comercial pt-BR
- **UX:** PedidosTab (exclusão/edição/aprovação/exportação + mojibake); comissões; histórico produtos; auditoria NF.
- **Provas:** `tests/ptbr-pedidos-comercial-r102.test.js` PASS.
## 05/12/2026 — Recorte 101 PR #601: expedição/portal/pagamento pt-BR
- **UX:** Separação/conferência IA, entrega/config expedição, previsão logística, link de pagamento, portal documentos/rastreio e app motorista.
- **Provas:** `tests/ptbr-expedicao-portal-r101.test.js` PASS.
- **Próximo:** HML; consolidação visual pós-Nuvem; próximo slice UX/a11y finishable (ex.: PedidosTab pt-BR).
## 05/12/2026 — Recorte 100 PR #601: portal/relatórios/chatbot pt-BR
- **UX:** Sessão/notificações/orçamento do portal; exportações e agendamento de relatórios; chatbot fail-closed; análise de governança/churn.
- **Provas:** `tests/ptbr-portal-relatorios-r100.test.js` PASS.
## 05/12/2026 — Recorte 99 PR #601: produção/régua/reposição pt-BR
- **UX:** Acentuação fail-closed em Kanban/OP/apontamento, IA reposição/recompra, régua de cobrança, título/cobrança e alçada portal; corrige mojibake em SeletorProdutosProducao.
- **Provas:** `tests/ptbr-producao-regua-r99.test.js` PASS.
## 05/12/2026 — Recorte 98 PR #601: extrato bancário + inventário pt-BR
- **UX:** Acentuação no diálogo de extrato (título, vínculos, erros, IA) e mensagens de inventário/liquidação de títulos.
- **Provas:** `tests/ptbr-extrato-inventario-r98.test.js` PASS.
## 05/12/2026 — Recorte 97 PR #601: portal/financeiro pt-BR fail-closed
- **UX:** Acentuação em mensagens fail-closed do portal (cliente não identificado/operações) e financeiro (título/cobrança/gateway).
- **Provas:** `tests/ptbr-portal-financeiro-r97.test.js` PASS.
## 05/12/2026 — Recorte 96 PR #601: pt-BR UI restante
- **UX:** Acentuação em Usuário/previsão/inventário/boleto bancário/seleção; fallback `Usuário local` em módulos operacionais.
- **Provas:** `tests/ptbr-ui-r96.test.js` PASS.
## 05/12/2026 — Recorte 95 PR #601: alertas de permissão pt-BR
- **UX:** Acentuação em AlertDescription/toasts de permissão (relatórios, financeiro, chatbot, expedição); queryKey `dashboard-inadimplencia` permanece ASCII.
- **Provas:** `tests/alertas-permissao-ptbr-r95.test.js` PASS.
## 05/12/2026 — Recorte 94 PR #601: Labels Observações/Descrição pt-BR
- **UX:** Acentuação em Labels/títulos (Observações, Descrição, Logística, Liquidação, Configuração) em cadastros, NF-e, expedição e caixa.
- **Provas:** `tests/labels-ptbr-r94.test.js` PASS.
## 05/12/2026 — Recorte 93b PR #601: corrigir Checkbox conciliação
- **Branch / PR:** `cursor/frontend-dashboard-cadastros-3cfd` (PR #601).
- **Correção:** Restaura `onCheckedChange={() => ...}` corrompido ao injetar aria-label; mantém `aria-label` no Checkbox; Label Observações Logísticas.
- **Provas:** guard de corrupção + `tests/ptbr-input-aria-r93.test.js` PASS.
- **Próximo:** HML; consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 93 PR #601: pt-BR restante + Input/Checkbox aria
- **UX/a11y:** Acentos em régua/cobrança/histórico/boletos; `SelectItem` Produção só no rótulo; 48 Inputs e checkbox de conciliação em lote nomeados.
- **Provas:** `tests/ptbr-input-aria-r93.test.js` PASS.
## 05/12/2026 — Recorte 92b PR #601: ajustar labels SelectTrigger
- **Branch / PR:** `cursor/frontend-dashboard-cadastros-3cfd` (PR #601). Zero diff em caminhos reservados.
- **Correção:** Labels da importação em lote por coluna; prova alinhada aos aria reais de EntregasListagem.
- **Provas:** `tests/selecttrigger-aria-r92.test.js` PASS.
## 05/12/2026 — Recorte 91 PR #601: table HTML aria + pt-BR restante
- **UX/a11y:** `aria-label` em 31 `<table>` nativas; acentuação em frete/separação/integração/extrato; Switch de fechamento automático nomeado.
- **Provas:** `tests/native-table-ptbr-r91.test.js` PASS.
- **Próximo:** HML; SelectTrigger restantes; consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 90 PR #601: Progress aria-label contextual
- **UX/a11y:** `aria-label` contextual em 60 `<Progress>` (comercial, chatbot, portal, estoque, sistema, logística); default genérico do `ui/progress` permanece como fallback.
- **Provas:** `tests/progress-aria-r90.test.js` PASS.
- **Próximo:** HML; próximo slice UX/a11y finishable; consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 89 PR #601: Table aria-label (lote restante)
- **UX/a11y:** `aria-label` nas 66 `<Table>` restantes (portal, RH, relatórios, caixa central, estoque, expedição, páginas).
- **Provas:** `tests/table-aria-r89.test.js` PASS.
- **Próximo:** HML; Progress sem aria; consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 88 PR #601: Table aria-label (lote 1)
- **UX/a11y:** `aria-label` em 55 `<Table>` de 21 telas (financeiro, estoque, comercial, sistema, produção).
- **Provas:** `tests/table-aria-r88.test.js` PASS.
- **Próximo:** HML; restante Tables sem nome; Progress sem aria; consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 87 PR #601: TabsList aria-label (lote restante)
- **UX/a11y:** `aria-label` nos 50 `TabsList` restantes (cadastros, sistema, admin, dashboard, pedido, páginas).
- **Provas:** `tests/tabslist-aria-r87.test.js` PASS.
- **Próximo:** HML; consolidação visual pós-Nuvem; próximo slice UX/a11y finishable fora de TabsList.
## 05/12/2026 — Recorte 86 PR #601: TabsList aria-label (lote 1)
- **UX/a11y:** `aria-label` em 25 `TabsList` (produção, financeiro, estoque, comercial, portal, layout, governança).
- **Provas:** `tests/tabslist-aria-r86.test.js` PASS.
- **Próximo:** HML; restante ~50 TabsList sem nome; consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 85 PR #601: títulos pt-BR + empty status
- **UX/a11y:** Títulos/Badge com acentuação (Separação, Configuração, Homologação, Relatório, Ocorrências); empty states de conciliação e dashboard tempo real.
- **Provas:** `tests/titles-empty-ptbr-r85.test.js` PASS.
## 05/12/2026 — Recorte 84 PR #601: empty states role=status
- **UX/a11y:** `role="status"` + `aria-live="polite"` em estados vazios (financeiro, expedição, fiscal, chatbot, produção); “cartão” acentuado.
- **Provas:** `tests/empty-state-status-r84.test.js` PASS.
- **Próximo:** HML; próximos empty states inline; consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 83 PR #601: aria-label em Button size=icon
- **UX/a11y:** `aria-label` em ~92 botões `size="icon"` (comercial, expedição, chatbot, cadastros, financeiro, hub); reutiliza `title` quando já existia.
- **Provas:** `tests/icon-button-aria-r83.test.js` PASS.
- **Próximo:** HML; ~5 icon buttons restantes sem mapeamento; consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 82 PR #601: toasts/attrs pt-BR restantes
- **UX:** Acentuação pt-BR em toasts title/description e attrs restantes (~21 arquivos: compras, expedição, integrações, financeiro, sistema).
- **Provas:** `tests/toast-labels-ptbr-r82.test.js` PASS.
- **Próximo:** HML; icon buttons sem aria-label (lote); consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 81 PR #601: labels/aria/title pt-BR
- **UX:** Acentuação pt-BR em Label/aria-label/title/placeholder e toasts de integração (~24 arquivos).
- **Provas:** `tests/ui-labels-ptbr-r81.test.js` PASS.
## 05/12/2026 — Recorte 80 PR #601: useToast + NotificationCenter
- **UX:** Acentuação pt-BR em `title`/`description` de useToast (~46 arquivos); NotificationCenter TabsList nomeada.
- **Provas:** `tests/usetoast-notification-ptbr-r80.test.js` PASS.
## 05/12/2026 — Recorte 79 PR #601: toasts/alerts fora de Cadastros pt-BR
- **UX:** Acentuação pt-BR em toasts/alerts/confirms de financeiro, chatbot, fiscal, logística, expedição, sistema, admin, IA e páginas (62 arquivos).
- **Provas:** `tests/toasts-alerts-ptbr-r79.test.js` PASS.
## 05/12/2026 — Recorte 78 PR #601: alerts/toasts Cadastros pt-BR
- **UX:** Acentuação pt-BR em alerts/toasts dos formulários de Cadastros (permissão, obrigatórios, região, preço, empresa, etc.). Cobertura sem acento → 0 (exceto V24 reservado).
- **Provas:** `tests/cadastros-alerts-ptbr-r78.test.js` PASS.
- **Próximo:** HML; toasts/alerts fora de Cadastros; consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 77 PR #601: AdminTabs mobile + toasts pt-BR
- **UX:** AdminTabs abas nomeadas no mobile; toasts com acentuação (inventário, portal docs/PIX, cartões, OP, entrega, motorista, relatório).
- **Provas:** `tests/admin-tabs-toast-ptbr-r77.test.js` PASS.
- **Próximo:** HML; consolidação visual pós-Nuvem; próximo slice a11y/UX finishable (alerts cadastros restantes).
## 05/12/2026 — Recorte 76 PR #601: Tabs/Portal/Sonner/video
- **UX:** TabsList `aria-label` padrão; PortalTabsNav abas nomeadas (mobile icon-only); Sonner “Fechar notificação”; video biométrico nomeado; ícones decorativos.
- **Provas:** `tests/tabs-portal-sonner-a11y-r76.test.js` PASS.
- **Próximo:** HML; consolidação visual pós-Nuvem; próximo slice a11y/UX finishable.
## 05/12/2026 — Recorte 75 PR #601: ExportMenu/Scroll/Alert/Radio
- **UX:** ExportMenu alerts/título com acentuação; ScrollBar nomeada; Alert `aria-live`; RadioGroup NF-e nomeado; toast PIX portal.
- **Provas:** `tests/export-scroll-alert-a11y-r75.test.js` PASS.
## 05/12/2026 — Recorte 74 PR #601: Progress/Slider/OTP + ExportButton
- **UX:** Progress com `aria-label`/`aria-valuetext` padrão; Slider e InputOTP nomeados; ExportButton a11y + acentuação; Progress do wizard de pedido nomeado.
- **Provas:** `tests/progress-slider-otp-export-a11y-r74.test.js` PASS.
## 05/12/2026 — Recorte 73 PR #601: ícones de menu + Download pt-BR
- **UX:** `aria-hidden` em chevrons/checks de accordion, dropdown, menubar e context-menu; “Baixar XML/documento” pt-BR; ExportMenu e ações de documento de fornecedor nomeadas.
- **Provas:** `tests/menu-icons-download-a11y-r73.test.js` PASS.
## 05/12/2026 — Recorte 72 PR #601: Calendar pt-BR + FilterBar/Select
- **UX:** Calendar com `locale=ptBR` e labels de navegação em português; FilterBar corrige import de `Button` e nomeia filtros/limpar; Select chevron/scroll a11y; PedidoTabsNav ícones decorativos ocultos.
- **Provas:** `tests/calendar-filterbar-a11y-r72.test.js` PASS.
## 05/12/2026 — Recorte 71 PR #601: primitives UI a11y pt-BR
- **UX:** Localização pt-BR de rótulos a11y em breadcrumb, carousel, pagination e sidebar (trilha, slides, paginação Anterior/Próxima, alternar barra lateral).
- **Provas:** `tests/ui-primitives-ptbr-a11y-r71.test.js` PASS.
## 05/12/2026 — Recorte 70 PR #601: ResizableHandle + DialogTitle
- **UX:** `ResizableHandle` com `aria-label` padrão (“Redimensionar painéis”) e remoção de `aria-orientation` hardcoded; `DialogTitle` em diálogos sem título (PesquisaUniversal, Command, ControlsBar, Performance, PedidosEntrega, painéis/cadastros dinâmicos); botão fechar do Dialog em pt-BR (“Fechar”).
- **Provas:** `tests/resizable-dialog-title-a11y-r70.test.js` PASS.
## 05/12/2026 — Recorte 69 PR #601: cobertura Textarea aria-label
- **UX:** aria-label em Textareas restantes (fechamento, expedição WhatsApp, logística, SEO, chamados, base conhecimento, etc.). Cobertura Textarea sem nome → 0.
- **Provas:** `tests/textarea-aria-label-a11y-r69.test.js` PASS.
## 05/12/2026 — Recorte 68 PR #601: file Inputs + Skeleton a11y
- **UX:** aria-label nos 8 `type=file` restantes (Hub, chatbot, remessa, planilha, perfis, ocorrência, portal); Skeleton `aria-hidden`; Table/Card/FormSkeleton com `role=status`.
- **Provas:** `tests/file-inputs-skeleton-a11y-r68.test.js` PASS.
- **Próximo:** HML; Textareas sem Label; consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 67 PR #601: cobertura total Checkbox aria-label
- **UX:** fecha Checkboxes restantes (lotes financeiro, OC, entregas, Gerar OP, RBAC empresas/ações, filtro só futuras). Cobertura Checkbox sem nome → 0 (exceto primitivo ui).
- **Provas:** `tests/checkbox-full-coverage-a11y-r67.test.js` PASS.
## 05/12/2026 — Recorte 66 PR #601: Checkbox DataTable / anexos / import XML
- **UX:** aria-label em DataTable (todos/linha), EnviarComunicacaoForm, OpcoesImportacao XML, RelatorioPersonalizado campos, CotacaoForm fornecedores; selects-all em tabelas financeiro/expedição.
- **Provas:** `tests/checkbox-coverage-a11y-r66.test.js` PASS.
- **Pendência a11y:** ~22 Checkboxes ainda sem nome (linhas de lote financeiro etc.).
- **Próximo:** HML; Checkboxes de linha restantes; consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 65 PR #601: Switches dinâmicos nomeados (cobertura total)
- **UX:** aria-label dinâmico nos Switches restantes (WhatsApp eventos, multicanal, automações, marketplaces, RBAC granular, prefs categorias/prioridades, canais origem, NF-e automático). Cobertura Switch sem nome → 0 (exceto primitivo ui).
- **Provas:** `tests/switch-dynamic-aria-r65.test.js` PASS.
## 05/12/2026 — Recorte 64 PR #601: Switch Label-depois / descrição lateral
- **UX:** +23 Switches com aria-label (Label após o switch ou texto descritivo ao lado): Configurações Usuário, Canais IA/SLA, Item Produção, 2FA, etc.
- **Provas:** `tests/switch-label-after-a11y-r64.test.js` PASS.
- **Próximo:** HML; Switches dinâmicos restantes (~14); consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 63 PR #601: Progress progressbar + range Temperatura
- **UX:** `Progress` com `role=progressbar` + aria-value*; range Temperatura em ConfiguracaoCanais com Label/htmlFor.
- **Provas:** `tests/progress-range-a11y-r63.test.js` PASS.
- **Próximo:** HML; Switches restantes sem Label estático; consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 62 PR #601: time Inputs restantes + role=alert
- **UX:** time Inputs em AgendamentoRelatorios e ConfiguracaoCanais; Switch/dia nos canais; `role=alert` nos avisos obrigatórios de Armado/Corte-Dobra.
- **Provas:** `tests/time-inputs-alert-a11y-r62.test.js` PASS.
## 05/12/2026 — Recorte 61 PR #601: aria-label em Checkbox via Label vizinho
- **UX:** `aria-label` em ~31 Checkboxes (14 arquivos) a partir do Label/texto vizinho (comunicação, cobrança, romaneio, cliente fiscal).
- **Provas:** `tests/checkbox-aria-label-a11y-r61.test.js` PASS.
- **Próximo:** HML; restante Switches/Checkboxes sem Label estático; consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 60 PR #601: aria-label em Switch via Label vizinho
- **UX:** `aria-label` em ~184 Switches com Label estático imediato (67 arquivos); self-closing preservados.
- **Provas:** `tests/switch-aria-label-a11y-r60.test.js` PASS.
- **Próximo:** HML; Checkbox labels; consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 59 PR #601: corrige selectselect/ButtonButton + a11y nativa
- **UX/bugfix:** remove 23 tags `<selectselect` (regressão R48) e 3 `<ButtonButton`; aria-label em botões nativos (chat, toast, estrelas, janelas); busy Processando/Buscando; FAQ `aria-expanded`.
- **Provas:** `tests/select-button-tag-corruption-r59.test.js` PASS.
- **Próximo:** HML; Switch/aria-labelledby; consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 58 PR #601: loading states role=status aria-busy
- **UX:** `role="status"` + `aria-live="polite"` + `aria-busy="true"` em ~47 mensagens Carregando/Loading/Aguarde (42 arquivos).
- **Provas:** `tests/loading-states-status-a11y-r58.test.js` PASS.
- **Próximo:** HML; ícones Button size=icon sem nome acessível; consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 57 PR #601: empty states role=status
- **UX:** `role="status"` + `aria-live="polite"` em ~225 mensagens de vazio (Nenhum/Nenhuma/Sem registros); BitolasDisponiveis; evita status aninhado no NotificationCenter.
- **Provas:** `tests/empty-states-status-a11y-r57.test.js` PASS.
## 05/12/2026 — Recorte 56 PR #601: aria-label em Inputs type=date
- **Forms:** aria-label (ou id) em todos os Inputs `type=date` restantes sem rótulo (Extrato, Inventário, Pedido, Expedição, etc.).
- **Provas:** `tests/date-inputs-a11y-r56.test.js` PASS.
- **Próximo:** empty states role=status; HML.
## 05/12/2026 — Recorte 55 PR #601: inputMode em type=number
- **Forms:** `inputMode="numeric"|"decimal"` em ~427 Inputs `type=number` (143 arquivos); LEFT=0.
- **Provas:** `tests/inputmode-number-a11y-r55.test.js` PASS.
- **Próximo:** HML; consolidação visual; suite snapshots sob Nuvem.
## 05/12/2026 — Recorte 54 PR #601: autoComplete email/password
- **Forms:** `autoComplete="email"`/`username` em emails; `autoComplete="off"` em password/API keys (28 campos, 24 arquivos).
- **Provas:** `tests/autocomplete-email-password-a11y-r54.test.js` PASS.
- **Próximo:** inputMode em number; suite snapshots; HML.
## 05/12/2026 — Suite npm test após R53 (PR #601)
- **Resultado:** `npm test` → 3042 pass / 196 fail (snapshots “runtime unchanged” e contratos de estágio pré-existentes ao tocar a11y).
- **Focado a11y R44–R53:** PASS após correção SelectTrigger certificado em ConfigFiscalAutomatica.
- **Não mascarar baseline:** falhas de snapshot por atributos a11y intencionais; sem alterar testes de estágio.
- **Próximo:** HML Nuvem; consolidação DashboardCorporativo/Chatbot×Hub; suite verde só com alinhamento Codex/Nuvem se necessário.
## 05/12/2026 — Recorte 53 PR #601: Label htmlFor nos Selects shadcn
- **Selects:** ~290 Label↔SelectTrigger com htmlFor/id; leftovers Relatórios/Expedição/Conciliação.
- **Provas:** `tests/label-select-htmlfor-a11y-r53.test.js` PASS.
- **Próximo:** suite completa; HML; consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 52 PR #601: SelectTrigger id ↔ Label htmlFor
- **Selects shadcn:** ids nos SelectTrigger alinhados ao htmlFor (Agenda, Configurações Usuário, Cliente, CentroCusto, etc.); revertidos ids incorretos que colidiam com Input.
- **Provas:** `tests/selecttrigger-htmlfor-a11y-r52.test.js` PASS.
## 05/12/2026 — Recorte 51 PR #601: Label htmlFor restante (varredura)
- **Forms:** ~546 vínculos Label↔Input/Textarea restantes; ContratoForm SelectTrigger ids; LEFT Label+Input = 0 (exceto reservados).
- **Provas:** `tests/label-htmlfor-forms-a11y-r51.test.js` PASS.
## 05/12/2026 — Recorte 50 PR #601: Label htmlFor lote 2 (Produto/Empresa/Armado)
- **Forms:** ~158 vínculos adicionais (Produto, Empresa, Armado, Endereços, FiscalContabil, Chatbot canais, Cobrança, Banco, Backup, Apontamento, OC).
- **Provas:** `tests/label-htmlfor-forms-a11y-r50.test.js` PASS.
- **Próximo:** demais Label+htmlFor; suite completa quando fila esvaziar; HML.
## 05/12/2026 — Recorte 49 PR #601: Label htmlFor em formulários prioritários
- **Forms:** ~210 vínculos Label↔Input/Textarea (ItemProdução, Representante, Transportadora, Gateway, PrincipalTab, Evento, Colaborador, Oportunidade, Portal, Produção Mobile, etc.).
- **Provas:** `tests/label-htmlfor-forms-a11y-r49.test.js` PASS.
## 05/12/2026 — Recorte 48 PR #601: selects nativos restantes
- **Selects:** aria-label nos 24 `<select>` nativos restantes (Financeiro, Relatórios, Chatbot, Expedição, Sistema, Estoque, Compras, Mobile, Admin).
- **Provas:** `tests/selects-nativos-a11y-r48.test.js` PASS (varredura + amostras).
- **Próximo:** Label+htmlFor em formulários restantes; suite completa quando fila esvaziar; HML.
## 05/12/2026 — Recorte 47 PR #601: ícones restantes e selects operacionais
- **Ícones:** restante de `size="icon"` sem aria-label coberto (exceto sidebar shadcn); fechar detalhes; upload; ponto RH; remover item.
- **Selects:** Contas Pagar/Receber pageSize; Roteirização motorista/veículo; RentabilidadeProduto.
- **Provas:** `tests/icones-selects-a11y-r47.test.js` PASS (inclui varredura de ícones).
- **Próximo:** suite completa quando fila esvaziar; HML; consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 46 PR #601: ações de listagem, OP, Chatbot, Assinatura
- **Listagens:** aria-label em ícones de Entregas, Comissões, Orçamentos, Contas a Pagar, gestores Cadastros, Chatbot, Compras, Fiscal, Sistema.
- **Produção / Chatbot / Assinatura:** FormularioOrdemProducao labels/selects; Templates/Canais; AssinaturaEletronicaModal htmlFor.
- **Provas:** `tests/listagens-op-assinatura-a11y-r46.test.js` PASS.
## 05/12/2026 — Recorte 45 PR #601: Agenda, Hub, Aprovação Descontos, Kanban, Portal, Financeiro
- **Agenda / Hub:** navegação período; filtros canal/prioridade; anexar/enviar/respostas rápidas.
- **Comercial / Produção / Fiscal:** Aprovação Descontos filtros tipados; Kanban empresa; editar conta no plano.
- **Portal / Financeiro / UI:** Notificações Portal; fechar cobrança/simulação/conciliação; Extrato import nav; PaginationControls ícones.
- **Provas:** `tests/agenda-hub-aprovacao-kanban-a11y-r45.test.js` PASS.
## 05/12/2026 — Recorte 44 PR #601: EmptyState, Notificações, Dashboard Corporativo, CEP
- **Shared:** EmptyState `role=status`; NotificationCenter aria no sino/arquivar; layout Ctrl+K.
- **Dashboard Corporativo:** filtros período/empresa com aria (sem consolidação Chatbot×Hub).
- **Comercial/Financeiro:** BuscaCEP tipado; Conciliação em lote `type=search`.
- **Provas:** `tests/empty-notif-dashboard-cep-a11y.test.js` PASS.
## 05/12/2026 — Recorte 43 PR #601: placeholders … em lote + CRM/Fiscal/Painel
- **Lote:** placeholders tipográficos restantes em Portal/RH/Compras/Expedição UI/Sistema/etc. (exceto V24).
- **Buscas:** CRM Oportunidades/Interações/Campanhas; Plano de Contas; Painel Logístico; GerenciadorTemplates; FiltrosCompras aria.
- **Provas:** `tests/placeholders-crm-fiscal-r43.test.js` PASS.
## 05/12/2026 — Recorte 42 PR #601: RBAC, Contratos, Entregas e Chatbot buscas a11y
- **Sistema:** GerenciamentoAcessos, CentralPerfis, MatrizPermissões, UsuariosTab tipados.
- **Contratos/Expedição UI:** ContratosOverview + EntregasListagem (componente; página `Expedicao.jsx` intacta).
- **Chatbot:** Templates, BaseConhecimento, RespostasRápidas, CriarPedidoChat; forms Estoque/Produção/`…`.
- **Provas:** `tests/rbac-contratos-expedicao-chatbot-a11y.test.js` PASS.
## 05/12/2026 — Recorte 41 PR #601: Estoque tabs, Portal e Produção buscas a11y
- **Estoque:** Solicitações, Recebimento, Requisições, Lotes com `type=search`/`…`.
- **Portal:** Pedidos, FAQ, Documentos, Downloads; chats/chamados placeholders `…`.
- **Produção:** SeletorProdutos busca tipada + UTF-8 “código”.
- **Provas:** `tests/estoque-portal-producao-buscas-a11y.test.js` PASS.
## 05/12/2026 — Recorte 40 PR #601: switcher, pesquisa universal, estoque, compras, auditoria
- **Global:** `EmpresaSwitcher` e `PesquisaUniversal` com `type=search`/`aria`/`…`; empty pesquisa com `role=status`.
- **Módulos:** Timeline Cliente, Movimentações Estoque, OC/Fornecedores Compras, Logs Auditoria.
- **Provas:** `tests/switcher-pesquisa-estoque-compras-a11y.test.js` PASS.
## 05/12/2026 — Recorte 39 PR #601: placeholders … Agenda/Comercial/Financeiro restantes
- **Pages:** Agenda (filtro usuário aria + meet/`…`); ProducaoMobile observação `…`.
- **Comercial/Financeiro:** Fechamento, wizard, revenda, comissão, ContaReceberDadosGerais, cobrança, ordens — sem `placeholder="..."`.
- **Provas:** `tests/comercial-financeiro-placeholders-r39.test.js` PASS.
## 05/12/2026 — Recorte 38 PR #601: pages Empresas/Site/Hub + forms Financeiro a11y
- **Pages:** Empresas, OrcamentoSite (busca + contato tipado), HubAtendimento e Chatbot (mensagem/`…`) — sem consolidar Hub×Chatbot.
- **Financeiro:** ContaPagar/Receber/Movimento/Caixa/Liquidação placeholders `…`.
- **Provas:** `tests/pages-financeiro-a11y-r38.test.js` PASS.
## 05/12/2026 — Recorte 37 PR #601: placeholders … em forms Cadastros
- **Forms:** Gateway, Operador, Unidade, Empresa/Grupo/Representante, WhatsApp/Boletos/Integração, Moeda, Origem, Fiscal, seções Produto.
- **Correção:** placeholder “conta contábil” UTF-8 em `FiscalContabilSection`.
- **Provas:** `tests/cadastros-forms-placeholders-a11y.test.js` PASS.
## 05/12/2026 — Recorte 36 PR #601: buscas Financeiro/Comercial restantes + Isolado
- **Financeiro:** Conciliação, Multicanal, PDV (produto/cliente) tipados; carrinho vazio `role=status`.
- **Comercial/Cadastros:** Revenda, itens tabela preço, histórico pedidos, TabelaPreço Completo, VisualizadorUniversal (não V24).
- **UI:** `SearchInputIsolado` com `type=search`/`…`.
- **Provas:** `tests/financeiro-comercial-buscas-restantes-a11y.test.js` PASS.
## 05/12/2026 — Recorte 35 PR #601: buscas Comercial/Fiscal + FormaPagamento a11y
- **Comercial:** Clientes, Pedidos (placeholder UTF-8), Entrega/Retirada, Selecionar Produto, Comissões com busca tipada.
- **Fiscal UI:** NotasFiscais busca/`…` + empty `role=status`; FormaPagamento Completo selects `…`.
- **Provas:** `tests/comercial-buscas-a11y.test.js` PASS.
## 05/12/2026 — Recorte 34 PR #601: buscas Cadastros compartilhadas + Despesas a11y
- **Compartilhado:** `CadastrosTableUniversal` e `CadastroEntitySelect` com `type=search`/`…`; empty com `role=status`.
- **Gestores:** Formas de Pagamento, Despesas Recorrentes e Origem Pedido com busca tipada; selects Despesa `…`.
- **Provas:** `tests/cadastros-buscas-compartilhadas-a11y.test.js` PASS.
## 05/12/2026 — Recorte 33 PR #601: Gateways/Filial/forms + Remessa + Produto a11y
- **Cadastros:** Gateways busca tipada; Filial/Segmento/Departamento/TabelaPreço/Marca com labels/`…`; Produto selects `…`.
- **Financeiro:** Remessa banco com `htmlFor`/aria e placeholder `…`.
- **Provas:** `tests/cadastros-forms-remessa-a11y.test.js` PASS.
## 05/12/2026 — Recorte 32 PR #601: endereço Cliente + ContatoB2B + Representantes a11y
- **Cliente Completo:** logradouro/número/bairro/cidade/UF com `autoComplete` e placeholders `…`.
- **ContatoB2B:** `htmlFor`, e-mail/tel tipados, placeholders `…`.
- **Representantes:** busca `type=search` + aria; filtros tipados; empty contatos Cliente com `role=status`.
- **Provas:** `tests/cliente-endereco-contatob2b-representantes-a11y.test.js` PASS.
## 05/12/2026 — Recorte 31 PR #601: nomes Cliente + KPIs/Header Financeiro a11y
- **Cliente Completo:** nome/razão/fantasia com `autoComplete`/`type`/`spellCheck` e placeholders `…`; selects com reticências tipográficas.
- **Financeiro:** Header ícones `aria-hidden` + badge consolidada; KPIs launchpad com `role=region`, `aria-label` por card e ícones decorativos ocultos.
- **Provas:** `tests/cliente-nomes-financeiro-kpis-a11y.test.js` + doc Cliente PASS.
## 05/12/2026 — Recorte 30 PR #601: cards de bloco Cadastros + docs Cliente tipados
- **Cadastros:** cards resumo dos 6 blocos com `aria-label`; ícones decorativos `aria-hidden`.
- **Cliente Completo:** CNPJ/CPF/CEP com `inputMode`/`autoComplete`/`spellCheck` e placeholders `…`.
- **Provas:** `tests/cadastros-cliente-doc-a11y.test.js` + tiles/importado PASS.
## 05/12/2026 — Recorte 29 PR #601: limpar busca Cadastros + empty Pagar + títulos a11y
- **Cadastros:** botões Limpar busca com aria-label/`data-action` + focus-visible.
- **Financeiro:** TabelaPagar lista vazia com `role=status`.
- **Comercial 360:** PedidoTitulosHttp com `aria-busy`, `Carregando títulos…`, labels htmlFor e tabela `scope=col`.
- **Provas:** `tests/cadastros-pagar-titulos-a11y.test.js` + regressões PASS.
## 05/12/2026 — Recorte 28 PR #601: SearchInput tipado + LaunchpadCard aria-label
- **SearchInput:** `type=search` padrão, aria-label e placeholder `…`; Cadastros com rótulo “Busca universal…”.
- **LaunchpadCard:** `aria-label="Abrir …"` + ícone `aria-hidden`.
- **Provas:** `tests/searchinput-launchpad-a11y.test.js` + launchpad/tiles PASS.
## 05/12/2026 — Recorte 27 PR #601: a11y filtros DataTable + buscas Orçamentos
- **DataTable:** filtros de coluna com `type=search`, aria-label e placeholder `…`.
- **Orçamentos:** busca lista/cliente/produto tipadas + `data-action=orcamento-filtro-search`.
- **Provas:** `tests/datatable-orcamento-a11y-busca.test.js` + orçamento/pedido PASS.
## 05/12/2026 — Recorte 26 PR #601: a11y busca Pedidos + destaque deep-link no DataTable
- **Comercial:** PedidoCanonicoPanel — buscas `type=search`, placeholders `…`, aria-label nos filtros de status/operação.
- **Financeiro:** ERPDataTable `focusedRowId` + Contas a Receber destaca título do deep-link (`data-deeplink-focus` / `aria-current`).
- **Provas:** `tests/pedido-lista-a11y-deeplink-focus.test.js` + deep-link/360 PASS.
## 05/12/2026 — Recorte 25 PR #601: a11y Contas a Pagar + busca tipada Central 360
- **Financeiro:** FiltrosPagar com `type=search`/aria-label/placeholders `…`; filtro por id/pedido/fornecedor; limpa busca na troca CPA↔3Z. Status Receber/Pagar com aria-label.
- **Comercial 360:** pesquisa universal e responsável com `type=search` + `spellCheck={false}`.
- **Provas:** `tests/financeiro-pagar-a11y-central360.test.js` + regressão deep-link/360/empresa-switch PASS.
## 05/12/2026 — Recorte 24 PR #601: deep-link Financeiro vazio fail-closed (sem presumir quitação)
- **Financeiro:** Contas a Receber exibe `financeiro-deeplink-empty` quando o foco 360 não encontra título na listagem do contexto — mensagem explícita, sem inventar quitação/zero.
- **Provas:** `tests/financeiro-comercial-deeplink.test.js` PASS.
- **Dependência Nuvem:** HML deep-link com título ausente na página; consolidação DashboardCorporativo/Chatbot×Hub.
## 05/12/2026 — Recorte 23 PR #601: tile Abrir Cadastros com estado `carregando` na troca CPA↔3Z
- **Cadastros (existente):**
  - `resolveCadastroTileState` prioriza `carregando` sobre `sem_contexto`/`sem_permissao` durante hidratação HTTP.
  - Blocos 1–6 recebem `contextoCarregando` da barra oficial; botão mostra `Carregando…` + `aria-busy` (não “Acesso negado”).
  - GrupoEmpresarial (Bloco5) preserva exceção de contexto.
- **Provas:** `tests/cadastro-tile-carregando.test.js` + pins Abrir em `cliente-lista-campos-http-591` PASS.
- **Dependência Nuvem:** HML autenticada da janela CPA↔3Z; consolidação DashboardCorporativo/Chatbot×Hub.
## 05/12/2026 — Recorte 22 PR #601: deep-link Comercial 360 → Financeiro (pedido/título)
- **Financeiro (tela existente):**
  - Consome `pedido_id` / `numero` / `conta_receber_id` / `parcela` / `aba=contas_receber` emitidos pelo 360.
  - Gate fail-closed: sem contexto, sem permissão ou empresa/grupo incompatível → banner (não abre título).
  - Abre Contas a Receber com busca pré-preenchida + banner de foco; limpa foco na troca CPA↔3Z.
  - Filtro de títulos passa a casar id/pedido/parcela; busca com `type=search` + aria-label.
- **Provas:** `tests/financeiro-comercial-deeplink.test.js` + regressão launchpad/empresa-switch PASS.
- **Dependência Nuvem:** HML autenticada do deep-link CPA/3Z; consolidação DashboardCorporativo/Chatbot×Hub.
- **Próximo:** suite completa quando fila esvaziar; HML deep-link; consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 21 PR #601: a11y estados/ações 360 (parcial + conversão) + importados
- **Comercial 360:**
  - `PedidoTimelineFluxo`: badges operacionais com `role="status"`; CTAs próxima ação / ativar empresa com `aria-label` + focus-visible; etapas com `aria-label`/`aria-disabled`.
  - Diálogo Fechar→Pedido: `htmlFor`/ids em Operação e Data; local de entrega com `aria-labelledby`.
- **Cliente importados:** e-mail/tel/celular com `type`/`inputMode`/`autoComplete`/`spellCheck={false}` e placeholders `…`.
- **Provas:** `tests/comercial360-a11y-estados.test.js`; `comercial-360-flow` + orçamento + Chrome importado PASS.
- **Dependência Nuvem:** HML autenticada; consolidação DashboardCorporativo/Chatbot×Hub.
## 05/12/2026 — Recorte 20 PR #601: prova Chrome descarte contexto + a11y conversão 360
- **Cliente:** `mounted-cliente-importado-edicao` prova `HTTP_CONTEXT_CHANGED` → espelho Cadastral e cards de Endereços limpam; reabertura restaura o espelho.
- **Comercial 360 — Orçamentos:** loading/salvar/fechar com `…`; `aria-live` no carregamento; `aria-busy` no Salvar e Confirmar fechamento (conversão).
- **Provas:** `tests/cliente-enderecos-a11y-contexto.test.js` (+ asserts 360); Chrome importado; `orcamento-component-behavior`.
- **Validação focada (fila CONTINUE):** testes acima PASS; suite integral quando fila esvaziar.
## 05/12/2026 — Recorte 19 PR #601: descarte locais na troca de empresa + a11y Endereços
- **Cliente — troca de contexto:** `CadastroClienteCompleto` escuta `HTTP_CONTEXT_CHANGED` e descarta `locaisHttpView`/baseline/rascunho `locais_entrega` (espelho Cadastral incluso) — evita resposta antiga CPA↔3Z.
- **Endereços (web-design-guidelines):** `GerenciarEnderecosClienteForm` — `htmlFor`/`id`/`name`, `autoComplete`, `type`/`inputMode` tel|url|decimal, `spellCheck={false}`, placeholders com `…`, checkbox com label associada; emoji removido do label Maps.
- **Provas:** `tests/cliente-enderecos-a11y-contexto.test.js`; peels Completo; Chrome `mounted-cliente-importado-edicao` + reopen behavioral + documento mounted.
- **Dependência Nuvem (inalterada):** HML autenticada do espelho Cadastral; conversão 4xx/5xx; consolidação DashboardCorporativo/Chatbot×Hub.
- **Validação focada (fila CONTINUE ativa — suite completa na rodada seguinte se fila vazia):** typecheck PASS, `git diff --check` PASS, testes Completo/Endereços/Chrome importado PASS.
- **Próximo:** suite completa se fila vazia; HML autenticada; consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 18 PR #601: espelho endereço cadastral Cliente + skills #641 + 360 conversão/parcial
- **Diagnóstico:** detalhe MASTER HTTP não traz `cep`/`logradouro` flat; endereço canônico = `cliente_locais` (CADASTRAL/FISCAL). Formulário ligava campos a `MASTER.endereco_principal` vazio/desabilitado — dados chegavam nos locais e não apareciam.
- **Correção (só frontend existente + extração):**
  - `clienteEnderecoPrincipalMirror.js` + `CadastroClienteCompleto.jsx`: espelho visual CADASTRAL→FISCAL nos campos oficiais sem mutar rascunho de save (HTTP continua rejeitando MASTER significativo).
  - Edição canônica na aba Endereços (`GerenciarEnderecosClienteForm`, finalidade Cadastral); ENTREGA ≠ CADASTRAL.
  - Peels `clienteLocalOperationalRemainder.js` / imported hunks atualizados; hash operacional preservado.
- **Provas:** `tests/cliente-endereco-principal-mirror.test.js`; `tests/mounted-cliente-importado-edicao.test.js` (abrir→espelho→editar Cadastral→salvar→reabrir; read-only; wire omite `endereco_principal`); captura `docs/evidence/cliente-cadastral-mirror-chrome-20261205.png`.
- **Skills #641:** branch `codex/skills-erp-piloto` @ `6b4d863c7`; skills no checkout; evidência `docs/evidence/skills-piloto-641-confirmacao-20261205.txt` (web-design + Playwright/Chrome + CONTINUE).
- **Comercial 360 (paralelo):** conversão Orçamento→Pedido e entrega parcial já no Recortes 12–15; `tests/comercial-360-flow.test.js` 10/10 PASS. HML 4xx/5xx real = Nuvem.
- **Roteiro Vinícius:** `docs/evidence/cliente-cadastral-mirror-roteiro-vinicius-20261205.txt`.
- **Busca/paginação/zero rede pré-clique:** cobertos no Recorte 3B (`mounted-cadastros-layout-acoes`); sem regressão neste lote.
- **Validação completa (dados sintéticos ≠ HML real):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.137/3.137 PASS (0 FAIL, 0 SKIP)**, `npm run lint` PASS (0 erros / 2 warnings pré-existentes), `npm run typecheck` PASS, `npm run build` PASS (12.55s), `git diff --check` PASS.
- **Próximo:** HML autenticada do espelho Cadastral; HML conversão 4xx/5xx; consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 17 PR #601: prova Chrome quickAccess + contexto 360 + a11y Fornecedor
- **Dashboard (prova Chrome):** `tests/dashboard-mounted-states.test.js` valida cards Acesso Rápido (`Dashboard.abrir.Comercial e Vendas` / Financeiro) com `data-drilldown-url` em CPA trimestre e 3Z mês (`periodo` + `empresa_id` + `origem=dashboard`), alinhados à barra de atalhos.
- **Comercial 360:** `central360-contexto` com badge Escopo Grupo/Empresa, `data-scope-type` / `data-empresa-id` / `data-group-id` e aviso NF-e no Grupo.
- **Cadastros Fornecedor:** `FornecedorFormSections` contato — `type`/`inputMode` email|tel|url, autocomplete, spellCheck=false, placeholders com `…` (web-design-guidelines).
- **Dependências Nuvem (inalteradas):** HML autenticada; agregados NF-e/Recebimentos; consolidação DashboardCorporativo/Chatbot×Hub.
- **Validação completa (dados sintéticos ≠ HML real):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.133/3.133 PASS (0 FAIL, 0 SKIP)**, `npm run lint` PASS (0 erros / 2 warnings pré-existentes), `npm run typecheck` PASS, `npm run build` PASS (12.60s), `git diff --check` PASS.
- **Próximo:** HML autenticada CPA/3Z; consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 16 PR #601: quickAccess período/contexto + motivo timeline compacta + Pedido oficial
- **Dashboard — cards Acesso Rápido:**
  - `quickAccess` passa a usar `dashboardViewModel.shortcutUrls` (período + `group_id`/`empresa_id` + `scopeType` + `origem=dashboard`) e navega via `handleNavigateDirect` (evita duplicar query em `handleDrillDown`).
  - `QuickAccessModulesGrid`: `data-drilldown-url` para inspeção HML.
  - Peel `restoreDashboardCadastroCounts.js` atualizado; `DASHBOARD_PIN` preservado.
  - `PedidoTimelineFluxo`: em `compact`, etapas bloqueadas exibem `stage.hint` (`data-timeline-stage-motivo`) — motivo deixou de ficar só no `title`.
  - `PedidoCanonicoPanel.message`: prioriza corpo oficial da API (paridade com Orçamentos).
- **Dependências Nuvem:** HML autenticada; agregados NF-e/Recebimentos; consolidação DashboardCorporativo (hash-pinned — sem merge sem decisão).
- **Validação completa (dados sintéticos ≠ HML real):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.131/3.131 PASS (0 FAIL, 0 SKIP)**, `npm run lint` PASS (0 erros / 2 warnings pré-existentes), `npm run typecheck` PASS, `npm run build` PASS (12.54s), `git diff --check` PASS. `DASHBOARD_PIN` preservado.
- **Próximo:** HML CPA/3Z dos cards quickAccess + timeline bloqueada; consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 15 PR #601: Abrir Cadastros (blocos 2–6) + mensagem oficial conversão 360
- **Cadastros — mesmo gate do cartão Clientes em todos os blocos:**
  - `Bloco2Produtos` (tile Produtos + auxiliares), `Bloco3Financeiro`, `Bloco4Logistica` (Abrir + App Motorista), `Bloco5Organizacional`, `Bloco6Tecnologia`: Button Abrir sem `data-permission` que mascarava `canViewEntity`; `data-tile-state` / `data-tile-entity`; `tabIndex`/teclado bloqueados quando `sem_contexto`/`sem_permissao`; `aria-label` no Abrir.
- **Comercial 360 — conversão Orçamento→Pedido:**
  - `OrcamentosTab.errorMessage`: prioriza `body.error.message` (ou `body.message`) oficial antes dos fallbacks 403/409/422 — cobre vínculo cliente inelegível na empresa e demais condições HTTP.
  - Prova sintética (não HML): `tests/orcamento-component-behavior.test.js` com 409/422 + Alert `orcamento-conversion-error` mantendo o diálogo aberto.
- **Dependências Nuvem (inalteradas):** HML real CPA/3Z com 4xx/5xx; agregados Dashboard; peel `quickAccess` (hash Dashboard); consolidação DashboardCorporativo/Home/Chatbot×Hub.
- **Validação completa (dados sintéticos ≠ HML real):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.128/3.128 PASS (0 FAIL, 0 SKIP)**, `npm run lint` PASS (0 erros / 2 warnings pré-existentes), `npm run typecheck` PASS, `npm run build` PASS (12.85s), `git diff --check` PASS.
- **Próximo:** HML conversão autenticada; `quickAccess` só com autorização peel; consolidação visual pós-Nuvem.
## 05/12/2026 — Recorte 14 PR #601: skills piloto + cartão Clientes + contexto 360 + inventário v22
- **Skills ERP piloto (`codex/skills-erp-piloto` @ `fdbfddaef`):**
  - Worktree `/tmp/erp-skills-piloto` confirmou `web-design-guidelines`, `vercel-react-best-practices`, `playwright-cli` (+ `erp-continue`).
  - Checkout das skills para este branch (antes ausentes na PR #601). Evidência: `docs/evidence/skills-piloto-web-design-20261205.txt` (SHA-256 `command.md` = `d246b026…`).
  - Cursor Desktop version: N/A neste Cloud Agent (`CURSOR_VERSION` unset; run `bc-e6e96f5a-4a9c-4842-bd81-8741739f3cfd`).
  - Invocação explícita `web-design-guidelines` no formulário de Contatos do Cliente + achados em `CadastroClienteCompleto` (placeholders ASCII; Completo permanece hash-pinned — só documentados).
- **Cadastros — cartão Clientes (causa do Abrir “morto”):**
  - `Bloco1Pessoas.jsx`: Button Abrir deixou de usar `data-permission={Cadastros.${k}.visualizar}` (Button UI mascara com “Acesso negado” quando o perfil só tem `Cadastros.visualizar`/`pessoas`, enquanto `canViewEntity` libera). Gate real: `canViewEntity` + `disabled` + `data-tile-state`.
  - Contatos: `GerenciarContatosClienteForm.jsx` — `htmlFor`, `type`/`inputMode` email|tel, `autocomplete`, placeholders com `…`.
  - Latência: baseline Chrome montado Recorte 11 `openTimingMs` ~121 ms (sintético); HD Externo fora do escopo deste clone GitHub — reprodução autenticada = dependência Nuvem/VPS.
  - Testes: `tests/cliente-lista-campos-http-591.test.js` (tile Abrir + contatos a11y + timeline contexto).
  - `PedidoTimelineFluxo.jsx`: badge de empresa sempre visível (`data-empresa-contexto=nome|grupo|id|ausente`) + `blockedReason` já exibido quando próxima ação negada.
  - Conversão 3Z / entrega parcial: UI e provas já no Recorte 12–13; HML 4xx/5xx real permanece dependência Nuvem.
  - Elegibilidade cliente sem vínculo: aviso oficial `data-cliente-picker-empty` (Recorte 11) mantido.
- **Inventário rotas / módulos mesma finalidade (sem criar paralelo):**
  | Item | Rota | Perfil | Contrato de dados | Ação proposta |
  |---|---|---|---|---|
  | Dashboard oficial | `/Dashboard` | Operação | KPIs HTTP + counts Cadastros; NF-e/Recebimentos pendentes | Manter azul-claro; validar período/empresa/valor vs `/Relatorios` com agregados oficiais (Nuvem) |
  | Dashboard Corporativo | `/DashboardCorporativo` | Diretoria | Derivado local | **Não duplicar** — consolidar sob Nuvem reusando componentes oficiais |
  | Dashboard Fechamento | `/DashboardFechamentoPedidos` (+ aba em `/Comercial`) | Comercial/Financeiro | Pedidos/financeiro | Manter se fluxo distinto; alinhar visual/atalhos de período |
  | Home | `/Home` | Landing legado | — | Não criar paralelo; redirecionar/aterrar em `/Dashboard` sob Nuvem |
  | Central Comercial 360 | `/Comercial` | Comercial | HTTP oficiais Orçamento/Pedido/Expedição | Continuar shell atual |
  | Cadastros Gerais | `/Cadastros` | Cadastros | Listagens sob demanda | Zero rede antes do clique; cartão Clientes corrigido neste lote |
  | Hub Atendimento | `/HubAtendimento` | Atendimento | Canais/conversas | Fonte canônica; não criar 3º hub |
  | Chatbot Atendimento | `/ChatbotAtendimento` | Atendimento | Intents/canais | Overlap com Hub — consolidar sob Nuvem; preservar rota |
  | Portal Cliente | `/PortalCliente` | Cliente B2B | Portal HTTP | Canônico |
  | portal (minúsculo) | `/portal` | Alias | Mesmo portal | Manter alias; não duplicar UI |
  | FinanceiroEtapa4 | *(arquivo órfão, fora de `pages.config`)* | Financeiro | — | **Não registrar rota nova** — extrair/consolidar em `/Financeiro` sob Nuvem |
- **Dependências Nuvem/Codex:** HML login HD Externo (fora deste agente); agregados Dashboard NF-e/Recebimentos; conversão Orçamento→Pedido 4xx/5xx reais; consolidação DashboardCorporativo/Home/Chatbot×Hub; vínculo `cliente_empresa` 3Z.
- **Validação completa (dados sintéticos ≠ HML real):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.125/3.125 PASS (0 FAIL, 0 SKIP)**, `npm run lint` PASS (0 erros / 2 warnings pré-existentes), `npm run typecheck` PASS, `npm run build` PASS (12.73s), `git diff --check` PASS.
- **Próximo recorte:** HML conversão 4xx/5xx; peel/hash `quickAccess` Dashboard se Nuvem autorizar; consolidação visual pós-decisão Nuvem.
## 05/12/2026 — Recorte 13 PR #601: prova Chrome atalhos Dashboard + timeline entrega parcial + peel erros inline
- **Branch / PR:** `cursor/frontend-dashboard-cadastros-3cfd` (PR #601). Zero diff em caminhos reservados ao Codex.
- **Dashboard atalhos (Chrome montado):**
  - `tests/dashboard-mounted-states.test.js`: seed `group_atual_id`/`empresa_atual_id`/`contexto_atual` para `entityGuard`; clique real `Dashboard.atalho.comercial` no Grupo → `/Comercial?periodo=mes&scopeType=grupo&group_id=…` (sem `empresa_id`); CPA trimestre e 3Z validam `data-drilldown-url` com período/empresa.
- **Comercial 360 entrega parcial (Chrome montado):**
  - `tests/mounted-cadastro-select-and-comercial360.test.js`: cenário 8/8 `entregaParcial3z` — `estadoOperacional=entrega_parcial`, Expedição `parcial`, badge + CTA → `/Expedicao`.
- **Peel erros inline:** `tests/pedido-ui-policy.test.js` cobre `orcamento-action-error` / `orcamento-conversion-error` / `pedido-form-error` com toast preservado.
- **Capturas:** `docs/evidence/dashboard-atalhos-chrome-mounted-20261205.png`, `docs/evidence/comercial360-entrega-parcial-chrome-20261205.png`.
- **Dependência Nuvem/Codex:** HML real de conversão Orçamento→Pedido com 4xx/5xx HTTP (feedback já wired no frontend); agregados NF-e/Recebimentos; consolidação `DashboardCorporativo`.
- **Validação completa (dados sintéticos ≠ HML real):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.122/3.122 PASS**, `npm run lint` PASS, `npm run typecheck` PASS, `npm run build` PASS, `git diff --check` PASS.
- **Próximo recorte disponível (frontend):** HML integrada CPA/3Z após merge; cards `quickAccess` do Dashboard ainda usam `createPageUrl` sem query (atalhos da barra superior já ok) — alinhar só com peel/hash Dashboard se a Nuvem autorizar; consolidação visual azul-claro dos dashboards paralelos.
## 05/12/2026 — Recorte 12 PR #601: Comercial 360 entrega parcial + erros inline + atalhos Dashboard com período/contexto
- **Branch / PR:** `cursor/frontend-dashboard-cadastros-3cfd` (PR #601, base `codex/casa-fechamento-hml-20261114`). Zero diff em caminhos reservados ao Codex (`server/*`, `src/api/*`, `VisualizadorUniversalEntidadeV24.jsx`, `Relatorios.jsx`, `Expedicao.jsx`).
- **Comercial 360 — entrega parcial (contrato oficial, sem inventar):**
  - `centralVendas360Flow.js`: `resolvePedidoEntregaParcial` lê `entrega_parcial` / status parcial; etapa Expedição usa `status: 'parcial'`; `estadoOperacional: 'entrega_parcial'`; próxima ação `Continuar Entrega Parcial na Expedição`.
  - `PedidoTimelineFluxo.jsx`: estilo `parcial`, badge `Entrega parcial em curso`, badgeLabel na Expedição.
- **Feedback inline de erro (gravação/conversão):**
  - `OrcamentosTab.jsx`: `actionError` + `Alert` `data-testid="orcamento-action-error"` / `orcamento-conversion-error` (toast mantido).
  - `PedidoCanonicoPanel.jsx`: `formError` + `Alert` `data-testid="pedido-form-error"` (form preservado em falha/conflito de intenção).
- **Dashboard — atalhos com período + contexto:**
  - `dashboardViewModel.js`: `shortcutUrls` via `buildKpiDrillDownParams` (origem=dashboard, periodo, group_id/empresa_id, scopeType).
  - `DashboardAcoesRapidas.jsx` + `DashboardExecutiveTopSection.jsx`: consomem `shortcutUrls`; `data-drilldown-url` nos botões.
- **Testes:** `tests/comercial-360-flow.test.js` (entrega parcial 3Z), `tests/dashboard-overhaul-contracts.test.js` (shortcutUrls Grupo/Empresa), `tests/pedido-ui-policy.test.js` (peel pós-sucesso com `setFormError`).
- **Capturas sintéticas:** `docs/evidence/comercial360-entrega-parcial-3z-20261205.png`, `docs/evidence/dashboard-atalhos-periodo-contexto-20261205.png`.
- **Roteiro HML curto:** `/Comercial` na 3Z abrir pedido com `entrega_parcial` → timeline `parcial` + Continuar Entrega Parcial; forçar falha de gravar/converter e ver Alert inline; `/Dashboard` período mês/trimestre → atalho Comercial/Financeiro/Relatórios com query `periodo`+`group_id`/`empresa_id`.
- **Dependências Nuvem/Codex (inalteradas):** agregados NF-e/Recebimentos no Dashboard; evidência oficial `entrega_parcial` na Expedição/Pedido HTTP; consolidação `DashboardCorporativo`.
- **Validação completa (dados sintéticos ≠ HML real):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.121/3.121 PASS (0 FAIL, 0 SKIP)**, `npm run lint` PASS (0 erros; 2 warnings pré-existentes fora do lote), `npm run typecheck` PASS, `npm run build` PASS (12.57s), `git diff --check` PASS.
- **Próximo recorte disponível (frontend):** prova Chrome montada de atalho Dashboard→módulo com período preservado; HML de conversão Orçamento→Pedido com erro 4xx/5xx real; consolidação visual azul-claro dos dashboards após decisão da Nuvem.
## 05/12/2026 — Recorte 11 PR #601: Bugbot (Dashboard/Cadastros/Fornecedor) + elegibilidade cliente Comercial 360 + inventário Base44 v22
- **Branch / PR:** `cursor/frontend-dashboard-cadastros-3cfd` (PR #601, base `codex/casa-fechamento-hml-20261114`). Zero diff em caminhos reservados ao Codex.
- **Correções Bugbot Medium (`11c228870` → este lote):**
  1. **Dashboard (`Dashboard.jsx` + peel `restoreDashboardCadastroCounts.js`):** `isLoadingContexto` passa a considerar sessão HTTP com `token` + `groupId` desalinhada mesmo quando o contexto visual limpa brevemente (`!hasContextoAtivo`), exibindo `Carregando contexto da empresa…` em vez do alerta enganoso de selecionar contexto.
  2. **Cadastros (`Cadastros.jsx`):** `groupId` aceita alias `empresaAtual.grupo_id` (igual a `VisualizadorProdutos`), evitando `Carregando contexto…` preso e liberando o prompt real de contexto quando apropriado. Prova Chrome: troca `Grupo CPA → CPA → 3Z`, descarte de resposta atrasada e alias `grupo_id` em `tests/mounted-cadastros-layout-acoes.test.js`. Tempo de abertura medido (`openTimingMs`, amostra sintética local ~121 ms).
  3. **Fornecedor (`CadastroFornecedorCompleto.jsx` + peel):** `buildPayload` remove `codigo_legado`/`source_system`/`legacy_id`/`migration_batch` vazios herdados do spread do formulário inicial; criação nova omite as chaves. Prova Chrome em `tests/mounted-fornecedor-edicao.test.js`.
- **Comercial 360 — elegibilidade no seletor da empresa:**
  - `comercialMasterPicker.js`: `explainClienteEmpresaPickerEmpty` distingue `inelegivel_empresa` (existe em Cadastros, bloqueado/inapto) de `sem_resultado`.
  - UI em `OrcamentosTab.jsx` e `PedidoCanonicoPanel.jsx` com `role="status"` + `data-cliente-picker-empty`.
  - Teste: `tests/comercial-master-picker.test.js`. Captura: `comercial360-cliente-inelegivel-3z-20261205.png`.
- **Inventário inicial vs Base44 v22 (ação proposta — sem criar tela paralela):**
  | Item | Rota / ponto | Público | Função | Fonte de dados | Ação proposta |
  |---|---|---|---|---|---|
  | Dashboard oficial | `/Dashboard` | Operação | KPIs período/contexto | Resumo pedidos HTTP + counts Cadastros; NF-e/Recebimentos pendentes | Manter referência azul-claro; atalhos já preservam período/contexto na volta de `/Relatorios` |
  | Dashboard Corporativo | `/DashboardCorporativo` | Diretoria | Visão alternativa | Derivado local | **Não duplicar** — documentar overlap; reutilizar componentes do Dashboard oficial ou consolidar sob decisão da Nuvem |
  | Dashboard Fechamento Pedidos | `/DashboardFechamentoPedidos` | Comercial/Financeiro | Fechamento | Pedidos/financeiro | Manter se fluxo distinto; alinhar visual azul-claro e atalhos de período |
  | Central Comercial 360 | `/Comercial` (shell existente) | Comercial | Orçamento→Pedido→Expedição→Faturamento→Recebimento | Contratos HTTP oficiais | Continuar no shell atual; elegibilidade cliente neste lote |
  | Cadastros Gerais | `/Cadastros` | Cadastros | Entidades fechadas sob demanda | HTTP/listagens oficiais | Já com zero rede antes do clique; seguir medindo `openTimingMs` |
- **Dependências para a Nuvem/Codex:** agregados Dashboard (NF-e, Recebimentos); vínculo elegível `cliente_empresa` na 3Z quando o seletor mostra `inelegivel_empresa`; decisão de consolidação `DashboardCorporativo` vs `/Dashboard`.
- **Validação completa (dados sintéticos ≠ HML real):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.120/3.120 PASS (0 FAIL, 0 SKIP)**, `npm run lint` PASS, `npm run typecheck` PASS, `npm run build` PASS (12.42s), `git diff --check` PASS.
- **Próximo recorte disponível (frontend):** feedback de erro + entrega parcial no fluxo Orçamento→Pedido→Expedição da 3Z; atalhos Dashboard preservando período/contexto com prova montada adicional se a Nuvem publicar novos agregados.
## 30/11/2026 — Recortes 7 a 10 PR #601 (`2baa8d6c6` → `4eab5ec92`): Cadastros/Produtos de Revenda, Fornecedor, Financeiro 360 e Dashboard Contexto
- **Branch / PR:** `cursor/frontend-dashboard-cadastros-3cfd` (PR #601, base `codex/casa-fechamento-hml-20261114`). Zero diff em caminhos reservados ao Codex (`server/*`, `src/api/*`, `src/components/cadastros/VisualizadorUniversalEntidadeV24.jsx`, `src/pages/Relatorios.jsx`, `src/pages/Expedicao.jsx`, `.cursor/*`, `.codex/*`, `AGENTS.md`, `PLANO_*.md`, `docs/vps/evidence/*`).
- **Recortes independentes liberados sobre `5fdbdf34`:**
  1. **Recorte 7 (`2baa8d6c6`) — Cadastros Gerais (troca de Empresa sem alerta enganoso) + Catálogo de Produtos de Revenda:**
     - `src/pages/Cadastros.jsx`: exibe badge `"Carregando contexto…"` (`data-cadastros-contexto-estado="carregando"`) e aviso `role="status"` enquanto o contexto de Grupo/Empresa está carregando ou trocando, suprimindo a mensagem enganosa de selecionar contexto durante a transição.
     - `src/components/cadastros/VisualizadorProdutos.jsx` (+ peel em `tests/helpers/iaResponseValidationRemainder.js`): adiciona colunas explícitas **Unidade** (`unidade_medida`), **Tipo** (`tipo_item`) e **Classificação** (`grupo_legado`), faixa de escopo/carregamento e legenda explícita de indisponibilidade (`—` = dado ausente/sem evidência, nunca zero inventado).
     - `tests/mounted-cadastros-layout-acoes.test.js`: prova no Chrome real cobrindo 0 chamadas antes do clique, estado de carregamento em troca de Empresa, estado vazio e catálogo de Produtos de Revenda em **Grupo CPA**, **CPA** e **3Z**, incluindo descarte de resposta atrasada de `CPA` durante troca rápida `Grupo CPA → CPA → 3Z`.
  2. **Recorte 8 (`ce6a424d8`) — Fornecedores (código legado com zeros à esquerda, contato WhatsApp, erro inline e modo somente leitura):**
     - `src/components/cadastros/CadastroFornecedorCompleto.jsx` + `src/components/cadastros/fornecedor/FornecedorFormSections.jsx`: preserva `codigo_legado` com zeros à esquerda (`"000456"`), exibe badge `Legado: 000456` e campo bloqueado `#fornecedor_codigo_legado` com procedência (`source_system`, `migration_batch`), expõe `#whatsapp`, aplica bloqueio real em modo somente leitura (`data-fornecedor-readonly="true"` + `<fieldset disabled>`) e alerta inline `role="alert"` (`data-fornecedor-save-error="true"`) preservando o rascunho em erro de salvamento.
     - `tests/mounted-fornecedor-edicao.test.js`: prova no Chrome real cobrindo edição, falha HTTP `503` preservando rascunho, salvamento + reabertura preservando `codigo_legado: "000456"`, e modo somente leitura sem escrita.
  3. **Recorte 9 (`f1e70b378`) — Financeiro na Comercial 360 (modalidade, estados distintos e prova mobile 390px + teclado/Esc):**
     - `src/components/comercial/centralVendas360Flow.js` + `src/components/comercial/pedido/PedidoTitulosHttp.jsx`: adiciona `resolveTituloModalidade(row)` e `resolveTituloRowSummary(row)` em aritmética `BigInt` (`parseOfficialMoneyMicros`) diferenciando **Planejamento financeiro**, **Boleto em aberto**, **Cartão em aberto**, **Em aberto**, **Baixa parcial**, **Quitado**, **Estornado** e **Indisponível** (sem fabricar modalidade; exibe `'Não informada'` + nota de contrato `data-titulos-contrato-nota="modalidade"` quando ausente e exclui `estornado`/`indisponivel` da seleção de baixa). Tabela atualizada para `Parcela | Modalidade | Situação | Vencimento | Valor original | Valor recebido | Saldo` (`Saldo` preservado em `td:last-child`).
     - `tests/comercial-360-flow.test.js` + `tests/mounted-cadastro-select-and-comercial360.test.js`: 15/15 PASS (incluindo `tests/pedido-titulos-http-mounted.test.js`), preservando campos nulos, título de outro pedido e parcela duplicada, e validando Comercial 360 em container estreito `390px` com teclado `Enter`, `Esc` e restauração de filtros/foco.
  4. **Recorte 10 (`0084651c7`) — Dashboard (troca de Empresa sem alerta enganoso de contexto):**
     - `src/pages/Dashboard.jsx`, `src/components/dashboard/DashboardExecutiveTopSection.jsx`, `src/components/dashboard/DashboardMultiempresaBanner.jsx`: propaga `isLoadingContexto` para exibir `role="status"` `"Carregando contexto da empresa…"` (`data-context-state="carregando"`) ou `"Atualizando contexto…"` (`data-context-switching="true"`) durante troca de Empresa em vez do alerta de selecionar contexto.
     - `tests/dashboard-mounted-states.test.js`: prova Chrome real para estados `carregando`, `trocando` e `sem contexto`.
  5. **Peels autorizados mantendo hash pins (`4eab5ec92`):**
     - `src/components/cadastros/CadastroFornecedorCompleto.jsx`, `tests/cadastro-query-payload-boundaries.test.js`, `tests/helpers/restoreDashboardCadastroCounts.js`: mantém 100% dos hash pins SHA-256 originais intocados (`b8def9d66502f8dba814f1ecf457e40b59215cbdc2d31866590fad491db587fb` e `DASHBOARD_PIN`).
- **Contratos de backend encaminhados ao Codex (pendentes para evolução completa sem mock):**
  1. **Financeiro 360 (`GET /api/v1/pedidos/:id/titulos`):** expor campo oficial `modalidade` / `forma_pagamento` por título e status/eventos explícitos de `estornado` (e baixa parcial/estorno com histórico).
  2. **Fornecedores:** contrato HTTP canônico para edição/criação, múltiplos contatos/endereços (equivalente ao `/locais` de Clientes) e histórico de compras paginado por período/Empresa.
  3. **Dashboard Base44:** agregados oficiais de período (Empresa e Grupo com decomposição por `empresa_id`) para Faturamento (NF-e), Recebimentos/Contas a Receber, Contas a Pagar, Fluxo de Caixa, Estoque, Produção e Expedição (complementando o resumo oficial de Pedidos já integrado).
  4. Mantidos da rodada anterior: filtro de período server-side e listagem paginada em Grupo no `GET /api/v1/pedidos` para Histórico de Compras; alinhamento RBAC singular/plural do botão `Produtos` em `/Cadastros`; campos HTTP pendentes de Clientes (`condicao_comercial`, `configuracao_fiscal`, vínculos comerciais, `documentos[]`, extras logísticos de `cliente_locais`).
- **Validação completa (dados sintéticos ≠ homologação real HML):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.119/3.119 PASS (0 FAIL, 0 SKIP, 0 TODO)**, `npm run lint` PASS (0 erros), `npm run typecheck` PASS, `npm run build` PASS (13.68s), `git diff --check` PASS.
- **Capturas sintéticas anexadas na PR #601:** `cadastros-produtos-revenda-20261130.png`, `fornecedor-importado-edicao-20261130.png`, `comercial360-financeiro-estados-20261130.png` e `dashboard-contexto-metricas-20261130.png`.
- **Próximo passo recomendado:** homologação integrada na HML pelo Codex (CPA e 3Z) após merge/revisão da PR #601 e implementação dos contratos backend listados acima.
## 30/11/2026 — Rodada Bugbot PR #601 (`a899dfb96` → 6/6 Achados Medium Fechados: Comercial 360, Clientes e Produtos)
- **Branch / PR:** `cursor/frontend-dashboard-cadastros-3cfd` (PR #601, base `codex/casa-fechamento-hml-20261114`). Zero diff em caminhos reservados ao Codex (`server/*`, `src/api/*`, `VisualizadorUniversalEntidadeV24.jsx`, `Relatorios.jsx`, `Expedicao.jsx`, `.cursor/*`, `.codex/*`, `AGENTS.md`, `PLANO_*.md`, `docs/vps/evidence/*`).
- **Correções dos achados Medium do Bugbot (`dc7c2eec6`, `c686e410b` e fechamento fino):**
  1. **Timeline em linhas de listagem sem `itens` (`centralVendas360Flow.js` + `PedidoTimelineFluxo.jsx`):** adicionada `resolvePedidoProducaoState` (`'producao' | 'revenda' | 'indefinido'`) que respeita `itens`, `status === 'EM_PRODUCAO'`, `requer_producao`/`tem_producao`/`possui_producao` e `ordem_producao_id`/`ordens_producao`. Em `producaoState === 'indefinido'`, delega a `stageStatus(3, rank >= 4, false)`: pedidos anteriores à Produção exibem `pendente` (`Itens pendentes`) sem fabricar `Revenda`/`N/A`, enquanto pedidos já avançados (`PRONTO_ENTREGA`, `FINALIZADO`) marcam etapa superada (`concluido`, badge `Itens não carregados`) para nunca bloquear pedidos concluídos na fila.
  2. **Troca `Grupo ↔ Empresa` no `CentralVendas360Shell.jsx`:** `onHttpContextChanged` normaliza `token`, `groupId`, `empresaId` e `actorId` com `String(value || '').trim()`, detectando transições `'' ↔ uuid` (`Grupo → Empresa` e `Empresa → Grupo`) e limpando seleção e snapshots financeiros do escopo anterior mesmo com props congeladas na janela.
  3. **Sincronia entre detalhe e `CentralVendas360Shell` (`PedidoCanonicoPanel.jsx`):** ao reabrir detalhe via `show(row)`, captura `epochAtOpen = selectionEpochLiveRef.current`, limpa o snapshot financeiro em cache do shell (`onFinanceiroSnapshotChange(row.id, null, { selectionEpoch: epochAtOpen })`) junto do estado local, e só republica o detalhe hidratado (`api.get(row.id)`) via `notifyCentralSelect(detail, epochAtOpen)` se `selectionEpochLiveRef.current === epochAtOpen`, impedindo tanto divergência entre timeline compacta e modal quanto ressurreição de seleção limpa após troca de `Situação`/escopo em voo.
  4. **Modo somente leitura em todas as abas de `CadastroClienteCompleto.jsx`:** introduzido `formFieldsLocked` (`isReadOnlyMode || isLoadingRecord || loadIncomplete`), bloqueando via `<fieldset disabled>` e guards (`applyContatosDraft`, `applyEnderecosDraft`, `openLocalDraftFromReview`) também `Endereço Principal (Fiscal)`, `Contatos`, `Endereços`, `Financeiro`, `Fiscal` e botão `Selecionar Arquivos` em `Anexos` (preservando `ClienteLocaisRevisao` sob RBAC próprio `cliente_local` e todos os testes de preservação/SHA-256 via `tests/helpers/clienteLocalOperationalRemainder.js`).
  5. **Escalares ausentes omit-aware em `ClienteDadosImportadosSection.jsx`:** `prepareClienteImportedMasterFields` só envia `null` para `nome_social`, `email`, `telefone`, `celular` e `codigo_legado` quando `originalRecord` possuía valor não-vazio (limpeza explícita); campos originalmente ausentes são omitidos do payload (`delete payload[key]`) e `updateScalarField` grava `undefined` quando `!hadValue`.
  6. **Estado de carregamento/erro/vazio do modal de Setor em `VisualizadorProdutos.jsx`:** `SetorAtividade` passa a expor `isLoading`, `isFetching` e `isError`, desabilitando `<Select>` durante carregamento/erro com placeholders/avisos explícitos, bloqueando `Atualizar Produtos` até o setor estar resolvido e exibindo toast destrutivo se o setor não existir no contexto (preservando `tests/production-command-types.test.js` via peel exato em `tests/helpers/iaResponseValidationRemainder.js`).
- **Cobertura de regressão adicionada:** `tests/comercial-360-flow.test.js` (linhas sem `itens` + `requer_producao`), `tests/mounted-cadastro-select-and-comercial360.test.js` (reabertura de detalhe limpando snapshot do shell + transição `Empresa → Grupo` limpando seleção no Chrome real) e `tests/mounted-cliente-importado-edicao.test.js` (omissão de escalares ausentes no payload PF + inputs desabilitados nas abas `Financeiro` e `Fiscal` em modo somente leitura no Chrome real).
- **Validação completa (dados sintéticos ≠ homologação real HML):** `npm run audit:baseline` PASS, `npm run lint` PASS (0 erros), `npm run typecheck` PASS, `npm run build` PASS, `TZ=America/Sao_Paulo npm test` **3.114/3.114 PASS (0 FAIL, 0 SKIP)**, `git diff --check` PASS.
## 30/11/2026 — Rodada Bugbot PR #601 (`562ed9c87`): Saldo 6 decimais em `PedidoTitulosHttp` e `origem` persistível em Clientes
- **Branch / PR:** `cursor/frontend-dashboard-cadastros-3cfd` (PR #601, sincronizada com `origin/codex/casa-fechamento-hml-20261114` em `562ed9c87`, preservando integralmente o histórico do Codex). Zero diff em caminhos reservados ao Codex.
- **Correções dos 2 achados Medium do Bugbot (`562ed9c87`):**
  1. **`PedidoTitulosHttp.jsx` (`hasOpenOfficialSaldo`):** reutiliza `parseOfficialMoneyMicros` (`centralVendas360Flow.js`, aritmética exata `BigInt` até 6 casas decimais) em vez de comparar apenas strings `'0'`, `'0.0'` e `'0.00'`. Títulos quitados retornados pelo backend com `"0.000000"` deixam de exibir `Registrar baixa` e permanecem 100% alinhados ao estágio `quitado` da timeline. Coberto no Chrome real em `tests/mounted-cadastro-select-and-comercial360.test.js` (`mode=quitado6`, `saldo: "0.000000"`).
  2. **`ClienteDadosImportadosSection.jsx` (`Select` de `origem`):** removida a opção não persistível `Não informada` (`__none__`), já que `clientes.origem` no contrato backend (`server/src/repositories/clienteTypes.ts` / `postgresClienteRepository.ts`) é enum obrigatório não-nulável (`CLIENTE_ORIGENS`, padrão `'ERP'`, omissão preserva valor anterior). O campo mantém placeholder `"Não informada (padrão ERP)"` apenas enquanto vazio/não carregado e oferece somente valores efetivamente persistíveis (`CLIENTE_ORIGEM_OPTIONS`), garantindo persistência fiel ao salvar e reabrir. Coberto no Chrome real em `tests/mounted-cliente-importado-edicao.test.js`.
- **Observação sobre CI `erp-runtime-ci / frontend` em `562ed9c87`:** a única falha registrada naquele run foi timeout transitório de 20s em `tests/cadastros-abertura-mounted.test.js` (arquivo do Codex, zero diff na PR, passando em `685ms` localmente e verde em `ab83f964c`).
- **Validação completa (dados sintéticos ≠ homologação real HML):** `npm run audit:baseline`, `TZ=America/Sao_Paulo npm test`, `npm run lint`, `npm run typecheck`, `npm run build` e `git diff --check` executados antes do push.
## 30/11/2026 — Rodada Bugbot PR #601 + Sincronização Limpa com Base `codex/casa-fechamento-hml-20261114`
- **Branch / PR:** `cursor/frontend-dashboard-cadastros-3cfd` (PR #601, sincronizada com `origin/codex/casa-fechamento-hml-20261114` em `a96aef0bd`, preservando integralmente o histórico do Codex). Zero diff em caminhos reservados ao Codex (`server/*`, `src/api/*`, `VisualizadorUniversalEntidadeV24.jsx`, `Relatorios.jsx`, `Expedicao.jsx`, `.cursor/*`, `.codex/*`, `AGENTS.md`, `PLANO_*.md`, `docs/vps/evidence/*`).
- **Correções adicionais pós-revisão Bugbot + estabilidade CI (`f3d03df39` + `c3674bfd0`):**
  1. **Bugbot Medium (`f3d03df39`) — `PedidoCanonicoPanel.jsx` + `ClienteHistoricoPedidosSection.jsx` + `tests/mounted-cliente-historico-compras.test.js`:**
     - **Sem flash nem fetch da listagem geral no Histórico (`detailOnly={true}`):** `ClienteHistoricoPedidosSection` abre `PedidoCanonicoPanel` com `detailOnly={true}`, desabilitando o fetch de `pedidos.list` e suprimindo cabeçalho `Novo pedido`, filtros, tabela geral da empresa e paginação geral; elimina qualquer flash de pedidos de outros clientes ao abrir ou fechar o detalhe.
     - **Fechar `Editar` retorna ao detalhe (`returnToDetailOnFormCloseRef`):** ao abrir `Editar` a partir do detalhe do pedido, fechar o formulário (`Fechar` ou `Escape`) reabre `pedido-detail-dialog` em vez de chamar `onDetailClosed` e expulsar o usuário do Histórico. `onDetailClosed` dispara apenas quando o detalhe fecha sem `formOpen`. Validado em novo teste montado no Chrome com `PedidoCanonicoPanel` real.
  2. **Estabilidade CI (`c3674bfd0`) — `tests/mounted-cadastros-layout-acoes.test.js`:** aguarda desmontagem completa de `VisualizadorClientes` (`!document.querySelector('[data-action="Cadastros.Cliente.buscar"]')`) após `window.__closeAllWindows()` antes de restaurar sessão/contexto CPA e disparar `HTTP_CONTEXT_CHANGED`, eliminando o fetch `/clientes` tardio que interferia na contagem de requests de `/produtos` no job `erp-runtime-ci / frontend` (5/5 rodadas consecutivas PASS).
- **Validação completa (dados sintéticos ≠ homologação real HML):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.113/3.113 PASS (0 FAIL, 0 SKIP)**, `npm run lint` PASS (0 erros), `npm run typecheck` PASS, `npm run build` PASS, `git diff --check` PASS.
## 30/11/2026 — Rodada Bugbot PR #601 (10/10 Achados Resolvidos: Histórico de Compras, Clientes e Comercial 360)
- **Branch / PR:** `cursor/frontend-dashboard-cadastros-3cfd` (PR #601, base `codex/casa-fechamento-hml-20261114`). Zero diff em caminhos reservados ao Codex (`server/*`, `src/api/*`, `VisualizadorUniversalEntidadeV24.jsx`, `Relatorios.jsx`, `Expedicao.jsx`, `.cursor/*`, `.codex/*`, `AGENTS.md`, `PLANO_*.md`).
- **Correções cirúrgicas em commits independentes sobre `0ac551bb0`:**
  1. **Histórico de Compras (`f5581b242` + `c3195fa8c`) — `ClienteHistoricoPedidosSection.jsx` + `PedidoCanonicoPanel.jsx` + `tests/mounted-cliente-historico-compras.test.js`:**
     - **High (`Escape` sobre diálogos filhos + retorno em 1 toque via `onDetailClosed`):** `PedidoCanonicoPanel` agora aceita `onDetailClosed` (disparado quando `detailOpen` fecha sem `formOpen`, ou quando `formOpen` fecha sem `detailOpen`), ligado a `handleCloseDetail` em `ClienteHistoricoPedidosSection`. Assim, com `pedido-cancel-dialog` ou `pedido-status-dialog` aberto, o 1º `Escape` fecha **apenas** o diálogo filho preservando `motivo` e detalhe; sem diálogo filho, 1 único `Escape` (ou clique em `Fechar`) fecha o modal do pedido e retorna direto à lista filtrada do Histórico preservando filtros, página, rolagem e foco — nunca deixando a listagem geral da empresa exposta.
     - **Medium (filtro de período + paginação):** trocar `periodoFilter` reseta `currentPage` para `1`; quando a página atual fica sem resultados no período mas existem outras páginas (`meta.total > itemsPerPage || currentPage > 1 || meta.hasMore`), mantém `PaginationControls` visível com aviso `data-historico-mensagem="pagina-sem-periodo"` e botão `Limpar filtros`.
     - **Medium (fuso horário Brasil `America/Sao_Paulo`):** `parseCivilDate` / `formatDatePtBr` / `resolvePedidoCivilDayMs` tratam datas ISO civis (`YYYY-MM-DD` / `YYYY-MM-DDT00:00:00Z`) sem deslocamento UTC-3 e comparam o cutoff de 30/90/365 dias por meia-noite civil local.
  2. **Formulário oficial de Clientes (`371cf255f`) — `GerenciarContatosClienteForm.jsx` + `ClienteDadosImportadosSection.jsx` + `tests/mounted-cliente-importado-edicao.test.js`:**
     - **Medium (omit-aware em contatos):** edição/criação de contatos preserva semântica omit-aware, sem injetar `""` em `departamento`, `ramal`, `cargo`, `observacao` ou `principal: false` quando estavam ausentes.
     - **Low (limpar `origem`):** adicionada opção explícita `Não informada` (`__none__`) no `Select` de `origem` para cliente não-importado.
  3. **Central Comercial 360 (`b2ef8704b`) — `PedidoTitulosHttp.jsx`, `centralVendas360Flow.js`, `PedidoCanonicoPanel.jsx` + `tests/comercial-360-flow.test.js`:**
     - **Medium (`Enter` na linha):** tecla `Enter` sempre abre o detalhe read-only (`show(row)`), alinhado ao fluxo de teclado HML (edição permanece no botão explícito / duplo-clique); adicionado `data-testid="pedido-form-dialog"` no diálogo de edição.
     - **Medium (`CANCELADO` na etapa Aprovação):** `stageStatus` passa a marcar `stepRank <= 1.5` como `cancelado` quando `isCancelado`, evitando que pedido cancelado mostre `Aprovação` como `pendente`.
     - **Medium (`pedido_id` ausente em títulos):** `PedidoTitulosHttp.jsx` rejeita `pedido_id` ausente na tabela e no `notifyState` quando integrado ao timeline (`typeof onTitulosStateChange === 'function'`), eliminando divergência tabela vs timeline e mantendo compatibilidade com `tests/pedido-titulos-http-mounted.test.js`.
     - **Medium (`local_entrega` na fila por equipe):** classificado em `area: 'Comercial'` (dono da edição do pedido).
     - **Medium (`fila_financeiro` em orçamentos):** não envia UUID de orçamento como `pedido_id` no link `/Financeiro`.
  4. **Estabilidade CI Cadastros Chrome (`25fbd2b15`) — `tests/mounted-cadastros-layout-acoes.test.js`:** eliminada corrida entre registro de `fetch` e renderização React nas buscas por nome (`Horizonte` em Cliente e `Chapa` em Produto), corrigindo a falha isolada do job `erp-runtime-ci / frontend` (`46442020318`).
- **Validação completa (dados sintéticos ≠ homologação real HML):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.112/3.112 PASS (0 FAIL, 0 SKIP, 0 CANCELLED)**, `npm run lint` PASS (0 erros, 2 warnings pré-existentes), `npm run typecheck` PASS, `npm run build` PASS, `git diff --check` PASS.
## 30/11/2026 — Recortes 5, 6 e 1C PR #601 (Clientes Múltiplos Endereços/Contatos, Histórico de Compras sob Demanda e Fila Comercial 360)
- **Novos recortes independentes liberados sobre `62f9b04e9`:**
  1. **Recorte 5 — Formulário oficial de Clientes: múltiplos contatos e múltiplos endereços de entrega com finalidade clara (`804e6e20d`):**
     - **Arquivos:** `src/components/cadastros/GerenciarEnderecosClienteForm.jsx`, `tests/mounted-cliente-importado-edicao.test.js`.
     - **Mudança:** `GerenciarEnderecosClienteForm.jsx` passa a exibir explicitamente todas as finalidades oficiais de cada local (`Finalidade: Entrega`, `Finalidade: Cobrança (Principal)`, `Finalidade: Obra`, etc.) via `resolveFinalidadesEndereco` (consumindo `_finalidades_detalhadas` de `cliente_locais` ou `tipo_endereco`), mantendo suporte a múltiplos endereços de entrega no contrato canônico (`cliente_locais`) sem duplicar componente.
     - **Prova Chrome real:** `tests/mounted-cliente-importado-edicao.test.js` monta o componente real `GerenciarEnderecosClienteForm` (sem mock) junto a `CadastroClienteCompleto` + `GerenciarContatosClienteForm`, cobrindo edição/inclusão de 3 contatos (`departamento`/`ramal`), 3 endereços com múltiplas finalidades (`Obra Norte`, `Filial Cobrança` com `Cobrança (Principal)` + `Entrega`, inclusão de `Galpão Sul Entrega` com `CEP` e `País`), `Endereço Principal (Fiscal)` em Dados Gerais, `codigo_legado` com zero à esquerda (`"000123"` importado protegido e `"00987"` PF), erros `503`/`409` preservando rascunho, salvamento + reabertura e modo somente leitura.
  2. **Recorte 6 — Histórico de Compras vinculado ao Cliente no detalhe existente (`18f683d42`):**
     - **Arquivos:** `src/components/comercial/ClienteHistoricoPedidosSection.jsx` (extração modular de `CadastroClienteCompleto.jsx`), `src/components/cadastros/CadastroClienteCompleto.jsx`, `tests/helpers/clienteLocalOperationalRemainder.js`, `tests/cliente-documento-mounted.test.js`, `tests/mounted-cliente-historico-compras.test.js`.
     - **Mudança:** integrado na aba `Histórico` existente do detalhe do Cliente com carregamento **100% sob demanda** (zero requisições antes de abrir a aba), consumindo a fonte oficial HTTP (`createHttpApiClient().pedidos.list({ clienteId, limit, offset, search, status })` + `assertHistoricoHttpScope` + `historicoSessionCacheKey`), paginação via `PaginationControls`, colunas **Data, Código, Empresa, Situação, Valor** (distinguindo `R$ 0,00` confirmado de `—` ausente), filtros por **código**, **situação**, **período** (com aviso explícito quando `hasMore=true` por limitação atual do endpoint) e **Empresa** (empresas autorizadas no Grupo), abertura inline do detalhe oficial `PedidoCanonicoPanel` (e opção `openWindow`) com restauração de filtros, página, rolagem e foco ao voltar/`Escape`, e estados distintos (`vazio`, `indisponivel`, `restrito`, `carregando`, `ok`). Preserva 100% dos testes de integridade/SHA-256 de `CadastroClienteCompleto.jsx`.
     - **Prova Chrome real (`tests/mounted-cliente-historico-compras.test.js`):** zero chamadas a `/api/v1/pedidos` antes da abertura da aba `Histórico`, paginação página 1→2 (`offset=20`), busca + situação + período, abertura do detalhe oficial e retorno com `Escape` preservando filtros e foco, estado vazio confirmado, indisponível (`503` + `Tentar novamente`), restrito (`403` e RBAC negado sem rede) e visão de Grupo exigindo Empresa autorizada (`3Z Indústria`).
  3. **Recorte 1C — Central Comercial 360: refinamento da fila por equipe (`1835e6109`):**
     - **Arquivos:** `src/components/comercial/centralVendas360Flow.js`, `src/components/comercial/CentralVendas360Shell.jsx`, `tests/mounted-cadastro-select-and-comercial360.test.js`.
     - **Mudança:** cada item da fila por equipe exibe agora **código do documento, Cliente, Empresa responsável** (sempre que disponível), **etapa, motivo, responsável e próxima ação permitida**, provado no Chrome real em `tests/mounted-cadastro-select-and-comercial360.test.js`.
- **Contratos faltantes de Histórico de Compras encaminhados ao Codex:**
  1. **Filtro de período server-side na listagem paginada (`GET /api/v1/pedidos`):** hoje `httpApiClient.js:761` bloqueia `periodo_inicio`/`periodo_fim` quando `incluir_resumo !== true`; necessário aceitar `periodo_inicio` e `periodo_fim` junto a `cliente_id`, `limit` e `offset` para filtrar todas as páginas no backend (atualmente o frontend aplica na página atual com aviso explícito quando `hasMore=true`).
  2. **Listagem paginada de pedidos do Cliente em visão de Grupo (`GET /api/v1/pedidos`):** hoje `server/src/middleware/requestContext.ts:100` só aceita escopo `grupo` com `incluir_resumo=true&limit=0`; necessário permitir listagem paginada por `cliente_id` (com `empresa_id` opcional dentro das empresas autorizadas do usuário) retornando `empresa_id` e `empresa_nome` por linha. Enquanto ausente, o frontend exibe seleção explícita de Empresa autorizada e trata o consolidado como indisponível (nunca vazio falso).
  3. Mantidos encaminhados ao Codex: alinhamento de chaves singular/plural do botão **Produtos** em `Cadastros` (`Bloco2Produtos.jsx:231` vs `usePermissions.jsx` `SECTION_ALIASES`), campos HTTP pendentes de Clientes (`condicao_comercial`, `configuracao_fiscal`, vínculos comerciais, `documentos[]`, extras logísticos de `cliente_locais`) e agregados oficiais do Dashboard Base44.
- **Validação completa (dados sintéticos ≠ homologação real HML):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.111/3.111 PASS (0 FAIL, 0 SKIP, 0 CANCELLED)**, `npm run lint` PASS (0 erros, 2 warnings pré-existentes), `npm run typecheck` PASS, `npm run build` PASS, `git diff --check` PASS.
- **Novas capturas sintéticas anexadas na PR #601:** `cliente-enderecos-finalidades-20261130.png` e `cliente-historico-compras-20261130.png` (somadas a `cliente-importado-edicao-20261130.png`, `comercial360-pendencias-equipes-20261130.png`, `dashboard-base44-grupo-20261130.png` e `cadastros-fechado-zero-rede-20261130.png`).
## 30/11/2026 — Recorte 4 PR #601 (Clientes Importados Editáveis + Diagnóstico Botão Produtos + Contratos Codex)
- **Novo recorte independente liberado (`022f684e2`) — Formulário de Clientes Importados:**
  - **Arquivos:** `src/components/cadastros/ClienteDadosImportadosSection.jsx` (extração modular de `CadastroClienteCompleto.jsx` — 2.527 linhas, conforme Regra-Mãe §3/§11), `src/components/cadastros/CadastroClienteCompleto.jsx`, `src/components/cadastros/GerenciarContatosClienteForm.jsx`, `tests/helpers/clienteLocalOperationalRemainder.js`, `tests/cadastros-reopen-cliente-fornecedor-completo-behavioral.test.js`, `tests/mounted-cliente-importado-edicao.test.js`.
  - **Campos MASTER importados expostos e editáveis no formulário existente:** `nome_social`, `codigo_legado` (preservando zeros à esquerda como string, ex.: `"000123"`, e automaticamente protegido/imutável quando `source_system && codigo_legado` confirmam procedência importada no servidor), `origem`, metadados de procedência somente leitura quando presentes (`source_system`, `legacy_id`, `migration_batch`), contatos escalares MASTER (`email`, `telefone`, `celular`, com nota `Celular ≠ WhatsApp`) e extensões MASTER omit-aware (`inscricao_produtor_rural`, `numero_caixa_postal`, `cep_caixa_postal`, `caixa_postal_cobranca` — nunca fabricadas nem enviadas quando ausentes na carga; limpeza explícita envia `null`).
  - **Múltiplos contatos e endereços:** `GerenciarContatosClienteForm.jsx` passa a exibir nos cards e editar no diálogo `departamento` e `ramal` (já suportados por `clienteContatoSchema`), preservando `contatos[]` e `expectedVersion`/CAS e o vínculo oficial `cliente_locais` em `GerenciarEnderecosClienteForm.jsx` / `ClienteLocaisRevisao.jsx`.
  - **Modo somente leitura e erros de salvamento:** quando o usuário tem visualização sem permissão de edição/criação, exibe banner `data-cliente-readonly="true"` e desabilita campos MASTER e botão `Salvar Cliente` (mantendo `ClienteLocaisRevisao` governado pelo seu RBAC próprio de `cliente_local`); falhas reais de salvamento (`503 CLIENTE_MASTER_STORAGE_REQUIRED`, `409 LEGACY_RECONCILIATION_REQUIRED`, `409 DUPLICATE_DOCUMENT`, `409` CAS, `422 CLIENTE_HTTP_UNSUPPORTED_FIELDS`, `403`) exibem alerta inline persistente (`data-cliente-save-error="true"`) preservando integralmente o rascunho.
  - **Preservação histórica:** todos os testes de preservação/SHA-256 de `CadastroClienteCompleto.jsx` (`cliente-documento-mounted`, `cliente-local-batch-preservation`, `cliente-master-extras-ui-594`, `cadastro-query-payload-boundaries`) seguem 100% íntegros.
- **Contratos faltantes de Clientes encaminhados ao Codex (não implementados no frontend sem contrato HTTP):**
  1. `condicao_comercial` (`tabela_preco_id`, `forma_pagamento_padrao_id`, `condicao_pagamento`, `percentual_desconto`, `limite_credito`, `limite_credito_utilizado`, `situacao_credito`) — cenário: edição da aba Financeiro em Cliente; esperado: campos aceitos em `clienteUpdateSchema`/`toClienteMasterHttpPayload` com validação/RBAC próprio e auditoria.
  2. `configuracao_fiscal` (`regime_tributario`, `cfop_padrao_venda`, `tipo_contribuinte`, `contribuinte_icms`, `isento_ipi`, `isento_icms`, `observacoes_fiscais`) — cenário: edição da aba Fiscal em Cliente; esperado: persistência canônica no servidor.
  3. Vínculos comerciais (`vendedor_responsavel_id`/`vendedor_responsavel`, `indicador_id`/`indicador_nome`, `regiao_atendimento_id`/`regiao_atendimento`) e `motivo_inatividade` — cenário: atribuição comercial/inativação no formulário; esperado: contrato oficial com validação de escopo/FK.
  4. `documentos[]` (aba Anexos) — hoje fail-closed `422 CLIENTE_HTTP_UNSUPPORTED_FIELDS`; esperado: endpoint/upload seguro com MIME/tamanho/escopo.
  5. Campos extras de `cliente_locais` (`horario_inicio`, `horario_fim`, `contato_nome`, `contato_telefone`, `tipo_descarga`, `janela_entrega_preferencial`, `mapa_url`) — cenário: detalhes logísticos por local de entrega; esperado: colunas/schema em `cliente_locais` quando priorizado.
- **Diagnóstico do botão `Produtos` desabilitado em `/Cadastros` (registrado ao Codex sem ampliar acesso pelo frontend):**
  - **Condição observada na interface:** em `src/components/cadastros/blocks/Bloco2Produtos.jsx:231-233`, o botão `Abrir` de Produtos usa `disabled={!contextoValido || !podeVerProduto}` e `data-permission="Cadastros.Produto.visualizar"`. Em `src/components/ui/button.jsx:57-89`, o atributo `data-permission` chama `hasPermissionKey("Cadastros.Produto.visualizar")` diretamente (sem os fallbacks de `canViewEntity`). Em `src/components/lib/usePermissions.jsx:50-142`, `SECTION_ALIASES` mapeia `cliente`/`clientes` → `'pessoas'` e `departamento`/`cargo`/`turno` → `'organizacional'`, **mas omite `produto`/`produtos`** (e as demais entidades do Bloco 2: `servico`, `setoratividade`, `grupoproduto`, `marca`, `tabelapreco`, `kitproduto`, `catalogoweb`, `unidademedida`). Assim, quando `/api/v1/auth/session` entrega `user.permissoes.Cadastros.produtos` (seção owner no plural, sem curinga nem chave singular `produto`), o backend aceita a rota mas `getNodeByPath(perms.Cadastros, ["Produto"])` retorna `undefined` → `false`, desabilitando o botão como `Acesso negado`.
  - **Contrato esperado (decisão Codex/backend/segurança):** alinhar de forma canônica o formato retornado em `/api/v1/auth/session` (`user.permissoes.Cadastros.produtos` vs chave singular `Produto`) e a tabela de aliases/chaves de `usePermissions.jsx` sob controle de segurança do Codex, preservando fail-closed e sem ampliar grants pelo frontend.
- **Validação completa (dados sintéticos ≠ homologação real HML):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.110/3.110 PASS (0 FAIL, 0 SKIP, 0 CANCELLED)** (inclui novo teste Chrome real `tests/mounted-cliente-importado-edicao.test.js`), `npm run lint` PASS (0 erros, 2 warnings pré-existentes), `npm run typecheck` PASS, `npm run build` PASS, `git diff --check` PASS.
- **Captura sintética anexada na PR #601:** `cliente-importado-edicao-20261130.png` (somada a `comercial360-pendencias-equipes-20261130.png`, `dashboard-base44-grupo-20261130.png` e `cadastros-fechado-zero-rede-20261130.png`).
## 30/11/2026 — Avanço Frontend PR #601 (Recortes 1B, 2B e 3B: Pendências por Equipe, Esc com Diálogo Filho, Dashboard Carregando/Mobile e Prova de Rede HTTP Cadastros)
- **Novos recortes independentes liberados sobre `0ab4b6c39`:**
  1. **Recorte 1B — Comercial 360 (`77d076f22`):**
     - **Arquivos:** `src/components/comercial/centralVendas360Flow.js`, `src/components/comercial/CentralVendas360Shell.jsx`, `src/components/comercial/PedidoCanonicoPanel.jsx`, `tests/comercial-360-flow.test.js`, `tests/mounted-cadastro-select-and-comercial360.test.js`.
     - **Melhorias:** fila de pendências organizada e filtrável por equipe (**Todas**, **Comercial**, **Produção**, **Expedição**, **Financeiro**) com badge de área, destaque explícito da **Empresa responsável** na visão de Grupo (tanto na barra de pendências quanto no cabeçalho do detalhe do pedido), barra de pesquisa/filtros responsiva (`flex-wrap`, `w-full sm:w-...`) para tela menor, e interceptação de `Escape` em fase de captura garantindo que o 1º `Escape` feche **apenas** o diálogo filho (`pedido-status-dialog` / `pedido-cancel-dialog`) mantendo o detalhe pai aberto, enquanto o 2º `Escape` fecha o detalhe e restaura foco + rolagem na linha.
  2. **Recorte 2B — Dashboard Base44 (`544009199`):**
     - **Arquivos:** `src/components/dashboard/DashboardExecutiveTopSection.jsx`, `tests/dashboard-mounted-states.test.js`.
     - **Melhorias:** badge explícito de escopo (`Grupo • ...` / `Empresa • ...`) na faixa de primeira dobra `Pedidos × Faturamento (NF-e) × Recebimentos`, mantendo `DASHBOARD_PIN` 100% intacto; prova montada no Chrome real ampliada para validar explicitamente o estado **`carregando`** (`data-indicator-state="carregando"` enquanto requisição pendente, distinto de `parcial`, `indisponivel`/`erro`, `sem_acesso` e `zero_confirmado`) e layout em **tela menor (390px)** sem estouro horizontal.
  3. **Recorte 3B — Cadastros Gerais (`fe78e490d`):**
     - **Arquivos:** `tests/mounted-cadastros-layout-acoes.test.js`.
     - **Melhorias:** novo teste montado no Chrome real com rede HTTP interceptada (`Cadastros` + `AcoesRapidasGlobal` + `WindowProvider` + `WindowRenderer` + `VisualizadorUniversalEntidadeV24` + `VisualizadorProdutos`) comprovando **ZERO requisições HTTP** antes da escolha de entidade e após expandir bloco; após clique em **Cliente** e **Produto**, carregamento exclusivo da entidade/página solicitada (zero `SetorAtividade` na abertura), busca por código e nome, paginação, total filtrado, estado de erro HTTP 503 + `Tentar novamente`, reabertura e troca de contexto **`CPA → 3Z`** sem vazamento de dados (preservando `a8de719c` intacto).
- **Validação completa (dados sintéticos ≠ homologação real HML):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.109/3.109 PASS (0 FAIL, 0 SKIP, 0 CANCELLED)**, `npm run lint` PASS (0 erros, 2 warnings pré-existentes), `npm run typecheck` PASS, `npm run build` PASS, `git diff --check` PASS.
- **Capturas sintéticas anexadas na PR #601:** `comercial360-pendencias-equipes-20261130.png`, `dashboard-base44-grupo-20261130.png` e `cadastros-fechado-zero-rede-20261130.png`.
- **Dependências encaminhadas ao Codex (backend/integração):**
  1. **Comercial 360:** eventos oficiais de estorno de recebimento e agregados/contagens oficiais de pendências por equipe/etapa no endpoint de listagem (quando houver necessidade de contador consolidado sem depender da página corrente).
  2. **Dashboard Base44:** endpoints oficiais agregados de período (Empresa e Grupo com decomposição por empresa) para **Faturamento (NF-e)**, **Recebimentos**, **Contas a Receber**, **Contas a Pagar**, **Inadimplência**, **Fluxo de Caixa**, **Estoque (baixo estoque/valor)**, **Produção (OPs)** e **Expedição (OTD/Entregas)** — hoje apenas `Pedidos` (`GET /api/v1/pedidos?incluir_resumo=true`) e contagens de `Cadastros Gerais` (`countEntities`) usam agregados oficiais; os demais operam com detecção fail-closed `Parcial`/`Indisponível`.
  3. **Sessão/HML (`a8de719c`):** aceite autenticado pendente na HML cobrindo troca `CPA ↔ 3Z` em Comercial 360, Dashboard e Cadastros.
## 30/11/2026 — Fechamento dos 3 Recortes Frontend PR #601 (Comercial 360, Cadastros Gerais e Dashboard)
- **Recorte 1 — Comercial 360 (`a9f88d11e`) — Resolução de P1, P2, 8 etapas oficiais e falha `Escape` no detalhe de Produção:**
  - **Arquivos liberados:** `src/components/comercial/centralVendas360Flow.js`, `src/components/comercial/PedidoTimelineFluxo.jsx`, `src/components/comercial/pedido/PedidoTitulosHttp.jsx`, `src/components/comercial/PedidoCanonicoPanel.jsx`, `tests/comercial-360-flow.test.js`, `tests/mounted-cadastro-select-and-comercial360.test.js`.
  - **[P1 #601/7263280149]:** removida qualquer inferência sobre campos financeiros `null`/ausentes (`valor_recebido`/`saldo`); qualquer campo faltante ou malformado marca `indisponivel` exibindo apenas a informação disponível, sem jamais concluir quitação ou renderizar `NaN`/`R$ 0,00`.
  - **[P2 #601/7263280149]:** validação estrita de `titulo.pedido_id === document.id`, `parcela` inteiro positivo e unicidade da chave composta `(pedido_id, parcela)` tanto em `centralVendas360Flow.js` quanto em `PedidoTitulosHttp.jsx` (fail-closed: limpa tabela, exibe alerta e marca `indisponivel`).
  - **8 etapas oficiais:** `Orçamento → Pedido → Aprovação → Estoque → Produção → Expedição → Faturamento (NF-e) → Financeiro` (com Produção exibida como `Não aplicável` na Revenda e etapa/pendência real na Produção).
  - **[CI #601/7263256127 `Timeout: close prod detail`]:** handler determinístico de tecla `Escape` em `PedidoCanonicoPanel.jsx` (sem interferir em diálogos filhos de cancelamento/transição), linhas da lista navegáveis por teclado (`Enter`/`Space`) e restauração da posição de rolagem e foco (`[data-row-id]`) ao fechar o detalhe.
- **Recorte 2 — Cadastros Gerais (`ee919d69e` + `b000371f6`) — Zero query em segundo plano, UX Produtos/Seletor e fix `ENOTEMPTY` na CI:**
  - **Arquivos liberados:** `src/components/cadastros/VisualizadorProdutos.jsx`, `src/components/cadastros/CadastroEntitySelect.jsx`, `tests/mounted-cadastros-layout-acoes.test.js`, `tests/helpers/iaResponseValidationRemainder.js`.
  - Query de `SetorAtividade` em `VisualizadorProdutos.jsx` restrita a `enabled: contextoValido && isSetorModalOpen`; coluna `codigo` priorizada antes de `descricao`, select de setor com `codigo — nome`, padding responsivo (`p-2 sm:p-4`) e `max-w-[calc(100vw-1rem)]` no `SelectContent` de `CadastroEntitySelect.jsx`.
  - Cleanup determinístico (`SIGKILL` + `maxRetries: 10`) no teste montado de Cadastros (eliminando `ENOTEMPTY` na CI `46311856099`) + validação de colapso/reabertura por teclado com zero consultas de lista antes do clique; peel exato em `tests/helpers/iaResponseValidationRemainder.js` preservando o hash original de `tests/production-command-types.test.js`.
- **Recorte 3 — Dashboard (`adca3a197`) — Composição compacta Base44 na primeira dobra e round-trip de filtros:**
  - **Arquivos liberados:** `src/components/dashboard/DashboardExecutiveTopSection.jsx`, `src/components/dashboard/DashboardKPIStrip.jsx`, `tests/dashboard-mounted-states.test.js`.
  - Faixa compacta `Pedidos × Faturamento (NF-e) × Recebimentos` (`data-block="dashboard-executive-separation"`) posicionada na primeira dobra acima dos atalhos, com drill-down preservando período e contexto (`Grupo`/`Empresa`) e badges claros para `Carregando`, `Parcial`, `Indisponível`, `Sem acesso` e `Zero confirmado` em `DashboardKPIStrip.jsx` (preservando `DASHBOARD_PIN` 100% intacto).
  - Prova montada em Chrome real ampliada para validar ida `/Dashboard (periodo=trimestre) → /Relatorios?periodo=trimestre&empresa_id=emp-cpa → volta ao /Dashboard` preservando período e contexto.
- **Validação completa (dados sintéticos ≠ homologação real HML):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.108/3.108 PASS (0 FAIL, 0 SKIP)**, `npm run lint` PASS (0 erros, 2 warnings pré-existentes), `npm run typecheck` PASS, `npm run build` PASS (`✓ built in 13.54s`), `git diff --check` PASS.
- **Dependências de backend / coordenação Codex:** (1) agregados oficiais de período para Financeiro (Faturamento NF-e, Contas a Receber/Pagar, Recebimentos, Inadimplência, Fluxo de Caixa), Estoque, Produção e Expedição; (2) eventos oficiais de estorno quando disponíveis; (3) investigação da negativa de acesso em `/Cadastros` na 3Z em HML (`ca3cc7e47` — decisão local/hidratação de sessão antes do guard durante troca de empresa, sem alterar grants).
- **Próximo passo recomendado:** revisão/port controlado dos 3 recortes pelo Codex na branch de integração e validação em HML seguindo o roteiro publicado na PR #601.
## 29/11/2026 — Lote Comercial 360 + Regressões Bugbot PR #601 (Validação Chrome Real Revenda/Produção)
- **Branch / PR preservados:** `cursor/frontend-dashboard-cadastros-3cfd` (PR #601, base `codex/casa-fechamento-hml-20261114`). Zero diff em caminhos reservados ao Codex (`server/*`, `src/api/*`, `VisualizadorUniversalEntidadeV24.jsx`, `Relatorios.jsx`, `Expedicao.jsx`, `.cursor/*`, `.codex/*`, `AGENTS.md`, `PLANO_*.md`).
- **Mudanças implementadas (reutilizando exclusivamente os arquivos existentes):**
  1. **Propagação do snapshot oficial de títulos (`GET /api/v1/pedidos/:id/titulos`) até o shell Comercial 360 (`CentralVendas360Shell.jsx` + `PedidoCanonicoPanel.jsx`):** o snapshot financeiro consultado no detalhe propaga para `buildCentralPendencias` e para o `PedidoTimelineFluxo` compacto do shell, com limpeza fail-closed em troca de situação/contexto/sessão, revogação de permissão e evento `'erp-http-context-changed'`.
  2. **Fila de pendências e detalhe com motivo, responsável, etapa e próxima ação (`centralVendas360Flow.js`, `PedidoTimelineFluxo.jsx`, `CentralVendas360Shell.jsx`):** `resolvePedidoFluxoSummary` expõe `responsavel` e `motivo`; o detalhe renderiza badge `Responsável: ...` junto de `Revenda`/`Com Produção`, etapa parada, motivo e próxima ação; a barra de pendências exibe visivelmente etapa, motivo, responsável e ação em ambos os fluxos (Revenda e Produção).
  3. **Estorno com saldo `0.00` (`centralVendas360Flow.js`):** títulos com estorno registrado permanecem em `financeiroEstado: 'estornado'` mesmo quando `totalSaldo === 0n` (jamais caem no fallback `titulo_aberto` ou `quitado`).
  4. **Falha `503` em consulta de títulos (`PedidoTitulosHttp.jsx`):** leitura `GET /titulos` passa `clearRowsOnError: true`, limpando tabela antiga e pendência também em `503`/rede para manter tabela e timeline consistentes (preservando retry idempotente de `POST /titulos/baixa` em `502`).
  5. **Busca inline em `CadastroEntitySelect.jsx`:** mantém um `<SelectItem className="hidden" aria-hidden="true">` para `matchedOption` quando filtrado pela busca inline, evitando que o trigger perca o rótulo oficial `codigo — descricao` enquanto a busca está aberta.
- **Provas montadas no Chrome real (dados sintéticos ≠ homologação real HML):** `tests/mounted-cadastro-select-and-comercial360.test.js` (novo teste completo montando `CentralVendas360Shell` + `PedidoCanonicoPanel` + `PedidoTimelineFluxo` + `PedidoTitulosHttp` via HTTP local em **Produção** e **Revenda** com parcela planejada + `404 TITULO_NAO_ENCONTRADO` comprovando que jamais aparece como quitada na fila nem no detalhe, propagação de `200 quitado` ao shell, purge em `'erp-http-context-changed'`, limpeza de tabela em `503` e preservação do rótulo oficial no trigger durante busca inline) + `tests/comercial-360-flow.test.js` (estorno com saldo `0.00`). Capturas sanitizadas publicadas na PR #601 (`comercial360-producao-pendencia-detalhe-20261129.png` e `comercial360-revenda-parcela-planejada-20261129.png`).
- **Validação completa:** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.107/3.107 PASS (0 FAIL, 0 SKIP)**, `npm run typecheck` PASS, `npm run lint` PASS (0 erros), `npm run build` PASS, `git diff --check` PASS.
- **Próximo passo recomendado (frontend):** seguir para revisão/port controlado da PR #601 pelo Codex e, em paralelo na fila frontend, evoluir a tela existente de **Financeiro** (`/Financeiro`) consumindo os deep links oficiais (`pedido_id`/`parcela`/`conta_receber_id`) vindos da Comercial 360.
## 29/11/2026 — Fechamento Frontend PR #601: Timeline Financeira (`b618`), Separação Dashboard, Cadastros/Layout e Sincronização PR #602/#603
- **Branch / Base / SHAs de código liberados (PR #601):** `cursor/frontend-dashboard-cadastros-3cfd` sincronizada com `origin/codex/casa-fechamento-hml-20261114` em `86228926a6d404b69742128c1fd5e6c82b22e39f` (incorporando PR #602 `47764211dbe9b54883636b004ff4773939c1ffe2` / árvore `664f1d644dd8f2a54d5f50ef7bcd68d2dc59c1b2`, PR #603 `86228926a6d404b69742128c1fd5e6c82b22e39f` / `5ae1baa9a`, e backend `b61886c0c75d0d5b188df1f71e392c7be5b24581`). Commits de código da entrega: `4d4784917` (timeline financeira + contrato `b618` `pedidos.titulos(id)`), `dd4988db7` (separação Comercial × Fiscal × Financeiro no Dashboard), `e9db8cddc` (busca inline + prova Chrome real `/Cadastros` + `Layout` + `AcoesRapidasGlobal`) e `eb752a921` (defaults de `buildOfficialStageHref` + atualização de peels em `restoreDashboardCadastroCounts.js` mantendo `DASHBOARD_PIN` intacto).
- **Adoção das orientações PR #602 + PR #603 e transparência do perfil `erp-frontend`:**
  - **Arquivos adotados (zero diff vs `86228926a`):** `.cursor/rules/regra-mae-erp-zuccaro.mdc`, `.cursor/agents/erp-frontend.md`, `AGENTS.md`, `PLANO_GO_LIVE.md` (`Operação coordenada de desenvolvimento`), `PLANO_MELHORIA_ERP_ZUCCARO.md` e `.codex/*`.
  - **Perfil configurado × reconhecido/invocado:** `.cursor/agents/erp-frontend.md` está **configurado e commitado** na branch, mas **não foi recarregado/reconhecido nativamente** em `<available_subagent_types>` nesta sessão ativa do Cursor Cloud Agent; portanto **não foi invocado como subagente nomeado**. O executor atual aplicou integralmente o escopo e as restrições de `erp-frontend.md` sem simular ativação (uma nova sessão Cursor sobre a branch fará a descoberta nativa).
- **Hunks frontend liberados para revisão/port controlado pelo Codex (19 arquivos `src/tests`; ZERO diff em `server/*`, `src/api/*`, `VisualizadorUniversalEntidadeV24.jsx`, `Relatorios.jsx`, `Expedicao.jsx`):**
  1. **Comercial 360 — Fechamento do resíduo P1 financeiro + contrato `b618` (`GET /api/v1/pedidos/:id/titulos`):** `src/components/comercial/{centralVendas360Flow.js,PedidoTimelineFluxo.jsx,pedido/PedidoTitulosHttp.jsx,PedidoCanonicoPanel.jsx,CentralVendas360Shell.jsx}`, `tests/{comercial-360-flow.test.js,mounted-cadastro-select-and-comercial360.test.js}`. Usa aritmética exata `BigInt` micro-units (`parseOfficialMoneyMicros`) sobre strings decimais oficiais e chave `pedido_id+parcela`; distingue `nao_iniciado`, `cancelado`, `faturamento_pendente`, `parcela_planejada` (nunca `concluido`/`quitado`), `titulo_aberto`, `baixa_parcial`, `estornado`, `quitado` e `indisponivel`. Em `404 TITULO_NAO_ENCONTRADO` mantém `parcela_planejada`/`faturamento_pendente`; em `401`/`403`/`409` limpa imediatamente `rows` e pendência (fail-closed) evitando persistência visual após revogação ou troca de contexto; em `503` reporta `indisponivel` sem fabricar zero.
  2. **Dashboard Executivo (`/Dashboard`) — Separação explícita de domínios fail-closed:** `src/components/dashboard/{DashboardHeader.jsx,dashboardViewModel.js,FinancialSummary.jsx}`, `src/pages/Dashboard.jsx`, `tests/{dashboard-overhaul-contracts.test.js,dashboard-mounted-states.test.js,helpers/restoreDashboardCadastroCounts.js}`. Separa `Valor de Pedidos`, `Faturamento (NF-e)`, `Títulos a Receber`, `Títulos a Pagar` e `Recebimentos`, exibe badge explícito de escopo (`Grupo`/`Empresa`) e período no cabeçalho, bloqueia contagens inexatas nos atalhos rápidos e expõe estados `Parcial`/`Indisponível` com drill-down para `/Relatorios`.
  3. **Cadastros Gerais (`/Cadastros`) e Seletores Oficiais:** `src/components/cadastros/CadastroEntitySelect.jsx`, `src/components/ui/PaginationControls.jsx`, `src/pages/Cadastros.jsx`, `src/components/AcoesRapidasGlobal.jsx`, `tests/{cadastros-ux-keyboard.test.js,mounted-cadastros-layout-acoes.test.js}`. Busca inline insensível a acento, estado vazio + `"Limpar busca"`, erro+retry e prova montada em Chrome real com `Layout` + `AcoesRapidasGlobal` confirmando zero consultas de rede antes do clique.
- **Validação completa (dados 100% sintéticos — não substitui homologação real em HML `a305a143`):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.105/3.105 PASS (0 FAIL, 0 SKIP)** (inclui prova montada em Chrome real de `PedidoTitulosHttp` + `PedidoTimelineFluxo` + `createHttpApiClient` sobre os 8 cenários do contrato `b618`, `Dashboard` e `Cadastros` + `Layout` + `AcoesRapidasGlobal`), `npm run typecheck` PASS (0 erros), `npm run lint` PASS (0 erros, 2 warnings pré-existentes), `npm run build` PASS, `git diff --check` PASS. Capturas sanitizadas com dados sintéticos anexadas na PR #601 (`comercial360-timeline-financeira-20261129.png` e `dashboard-separacao-oficial-20261129.png`).
- **Dependências de API (Codex):** agregados oficiais do período para Financeiro (Faturamento NF-e, Contas a Receber, Contas a Pagar, Inadimplência, Fluxo de Caixa, Recebimentos), Estoque, Produção e Expedição; eventos oficiais de estorno de recebimento quando expostos pelo backend (não inventados pelo resumo de saldo).
- **Próxima tarefa independente autorizada (frontend):** evoluir a tela existente de **Financeiro** (`/Financeiro`: leitura de `pedido_id`/`parcela`/`conta_receber_id` vindos do Comercial 360, estados fail-closed vazio/parcial/erro/sem acesso, busca/filtros por Empresa/período/status e prova montada em Chrome real com dados sintéticos).
## Liberação Explícita de Hunks Frontend PR #601 — Dashboard (`c457e9f29`), Comercial 360 (`46ad78856`) e Cadastros/Seletores (2026-11-29)
- **Divisão permanente Cursor ↔ Codex (registrada no HANDOFF para próximas retomadas):** **Cursor** implementa/melhora frontend e visual no PR #601 indicando commit, trechos prontos e testes executados; **Codex** revisa os trechos, integra ao backend, valida o pacote completo, publica na VPS de teste e, em paralelo, publica **Cadastros Gerais** assim que a cópia externa do backup estiver confirmada.
- **Branch / Base / Commits liberados:** `cursor/frontend-dashboard-cadastros-3cfd` sincronizada com `codex/casa-fechamento-hml-20261114` (`3b591cdbf`, preservando 100% dos históricos e headers do Codex). Código validado sobre `c457e9f29` (aceite dirigido do Codex no P1 `55a5544e`, CI `46296946523` SUCCESS) + `46ad78856` (corrige observação Bugbot em `centralVendas360Flow.js`: pedido `FINALIZADO` sem `nota_fiscal_id` mantém Faturamento como etapa `atual` em vez de `concluido` falso, respeitando bloqueio de NF-e no Grupo, e adiciona guarda para abertura vazia de `/Cadastros` + `AcoesRapidasGlobal`). Zero alterações em `server/*`, `src/api/*`, `VisualizadorUniversalEntidadeV24.jsx`, `Relatorios.jsx` ou `Expedicao.jsx`; HML preservada em `a305a143`.
- **Hunks frontend liberados para port controlado pelo Codex (sem copiar a branch inteira nem sobrescrever headers documentais do Codex):**
  - **Recorte 1 — Dashboard oficial (`/Dashboard`, contrato `d1efa9b5e` `api.pedidos.list`):** `src/pages/Dashboard.jsx`, `src/components/dashboard/dashboardPedidoResumoClient.js`, `src/components/dashboard/dashboardViewModel.js`, `src/components/lib/dashboardKpiPolicy.js`, `src/components/dashboard/DashboardHeader.jsx`, `src/components/dashboard/DashboardExecutiveTopSection.jsx`, `src/components/dashboard/DashboardKPIStrip.jsx`, `src/components/dashboard/DashboardAlertsBar.jsx`, `src/components/dashboard/DashboardAcoesRapidas.jsx`, `src/components/dashboard/DashboardMultiempresaBanner.jsx`, `src/components/dashboard/StatsSection.jsx`, `src/components/dashboard/KPIsOperacionaisSection.jsx`, `src/components/dashboard/SecondaryKPIsSection.jsx`, `src/components/relatorios/FiltrosPeriodoEmpresa.jsx`, `src/components/relatorios/RelatorioVendas.jsx`, `src/components/relatorios/RelatorioFinanceiro.jsx`, `src/components/relatorios/RelatorioEstoque.jsx`, `src/components/relatorios/RelatorioProducao.jsx`, `src/components/relatorios/RelatorioDRE.jsx`, `tests/dashboard-overhaul-contracts.test.js`, `tests/dashboard-mounted-states.test.js`, `tests/helpers/restoreDashboardCadastroCounts.js`.
  - **Recorte 2 — Comercial 360 prático (`/Comercial` na Central existente):** `src/components/comercial/centralVendas360Flow.js`, `src/components/comercial/centralVendas360Layout.js`, `src/components/comercial/CentralVendas360Shell.jsx`, `src/components/comercial/PedidoCanonicoPanel.jsx`, `src/components/comercial/PedidoTimelineFluxo.jsx`, `src/components/comercial/OrcamentosTab.jsx`, `tests/comercial-360-flow.test.js`, `tests/mounted-cadastro-select-and-comercial360.test.js`.
  - **Recorte 3 — Cadastros Gerais (`/Cadastros`) e Seletores Oficiais:** `src/pages/Cadastros.jsx`, `src/components/cadastros/CadastroEntitySelect.jsx`, `src/components/cadastros/cadastrosSearchFilter.js`, `src/components/cadastros/blocks/Bloco1Pessoas.jsx`..`Bloco6Tecnologia.jsx`, `src/components/rh/ColaboradorForm.jsx`, `src/components/ui/SearchInput.jsx`, `tests/cadastros-ux-keyboard.test.js` (+ parte de seletores em `tests/mounted-cadastro-select-and-comercial360.test.js`).
- **Proposta de consolidação de telas equivalentes (sem apagar nada sem autorização, Regra-Mãe §4/§10):** consolidar `DashboardCorporativo.jsx` / `DashboardFechamentoPedidos.jsx` / `Home.jsx` em `Dashboard.jsx`; `FinanceiroEtapa4.jsx` em `Financeiro.jsx`; `portal.jsx` em `PortalCliente.jsx`; `ChatbotAtendimento.jsx` em `HubAtendimento.jsx`, preservando rotas e atalhos existentes.
- **Dependências de API pendentes no Codex (sem inventar zero):** agregados oficiais do período para Financeiro (Faturamento NF-e, Contas a Receber, Contas a Pagar, Inadimplência, Fluxo de Caixa, Recebimentos), Estoque, Produção e Expedição (compatíveis com `normalizeDashboardAggregateContract`; enquanto pendentes, permanecem em derivado/parcial diferenciados de `valor_de_pedidos`).
- **Validação completa (dados 100% sintéticos):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.100/3.100 PASS (0 FAIL, 0 SKIP)**, `npm run typecheck` PASS (0 erros), `npm run lint` PASS (0 erros, 2 warnings pré-existentes), `npm run build` PASS, `git diff --check` limpo.
## Frontend Dashboard (wiring real da sessão `8c50424ef`), Comercial 360 (`47a6c6d9a`) e Seletores Oficiais — P1 do SHA `55a5544e` encerrado no PR #601 (2026-11-29)
- **Branch / Base / Commits de código:** `cursor/frontend-dashboard-cadastros-3cfd` sincronizada com `codex/casa-fechamento-hml-20261114` (`11d33eee3`, preservando 100% dos históricos). Commits desta rodada: `8c50424ef` (corrige o achado P1 do Codex no SHA `55a5544e`) e `47a6c6d9a` (enriquece pendências do Comercial 360 com `motivo`/`etapa`/`responsavel` e amplia prova Chrome real do `CadastroEntitySelect` para lista vazia + abrir/fechar/reabrir preservando ID remoto). Zero alterações em `server/*`, `src/api/*`, `VisualizadorUniversalEntidadeV24.jsx`, `Relatorios.jsx` ou `Expedicao.jsx`; HML preservada em `a305a143`.
- **Encerramento do achado P1 do Codex no SHA `55a5544e`:**
  1. **Fábrica oficial vinculada à sessão canônica sem alterar o singleton global:** `src/components/dashboard/dashboardPedidoResumoClient.js` trocou o singleton sem escopo `httpApiClient` por instância local `createHttpApiClient({ getScope: () => readErpHttpSession() || {}, fetchImpl: (...args) => globalThis.fetch(...args) })` (mesmo padrão das APIs restritas do SDK), reutilizando `api.pedidos.list` e mantendo o singleton global `httpApiClient` inalterado para os demais consumidores.
  2. **Alinhamento de escopo, sem segredo na `queryKey` e fail-closed em erros/revogação:** `isErpSessionAlignedWithDashboardContext` valida sessão canônica antes e após a chamada; `buildErpSessionFingerprint` compõe a `queryKey` sem nunca incluir Bearer literal; `Dashboard.jsx` (espelhado em `tests/helpers/restoreDashboardCadastroCounts.js`) cancela e remove queries `['pedidos-resumo-oficial']` em `HTTP_CONTEXT_CHANGED`, purga imediatamente dados anteriores ao detectar `clearErpHttpSession()` e propaga `403` (`sem_acesso`), `503`/nulos (`erro` / `Indisponível`, jamais `R$ 0,00`) e `401`/revogação (`erro` / `Indisponível`) até `dashboardViewModel.js`.
  3. **Prova ponta a ponta no Chrome real SEM `aggregateOverride`:** novo teste em `tests/dashboard-mounted-states.test.js` monta `<Dashboard />` atravessando `dashboardPedidoResumoClient` → `createHttpApiClient({ getScope })` → `pedidos.list` → `readFornecedor` → `window.fetch` (com `persistErpHttpSession`, `switchErpHttpSessionEmpresa`, `clearErpHttpSession` e transporte HTTP sintético) e comprova: chamada real enviada com `Authorization` + `X-Group-Id` + `X-Empresa-Id` em Empresa CPA (`limit=1`, 201 oficial, Financeiro `parcial`), Grupo CPA em `somente_resumo` (`limit=0`, `offset=0`, `data: []`, sem `X-Empresa-Id`, decomposição CPA 120 + 3Z 81), 3Z (`zero_confirmado`), campos nulos (`503` → `Indisponível`, nunca `R$ 0,00`), HTTP `403` (`sem_acesso`), perfil restrito (`0` fetches + `sem_acesso`), `CPA → 3Z → CPA` com resposta HTTP tardia abortada (`409 CONTEXT_CHANGED`, mantendo `R$ 55.555,00` e descartando `R$ 888.888,00`), revogação de sessão em runtime (`clearErpHttpSession()` + `HTTP_CONTEXT_CHANGED` purgando o valor anterior imediatamente) e 201 elegíveis com página de 200 sem resumo oficial (`parcial`). Contraprova unitária adicional em `tests/dashboard-overhaul-contracts.test.js` também confirma que o singleton global `httpApiClient` segue intacto (`401 AUTH_REQUIRED`, `fetches = 0`).
- **Validação completa (dados 100% sintéticos):**
  - `TZ=America/Sao_Paulo npm test`: **3.098/3.098 PASS (0 FAIL, 0 SKIP)**; foco Dashboard + Comercial 360 + CadastroEntitySelect + Orçamento: **51/51 PASS**.
  - `npm run audit:baseline` PASS, `npm run typecheck` PASS (0 erros), `npm run lint` PASS (0 erros, 2 warnings pré-existentes), `npm run build` PASS, `git diff --check` limpo.
- **Dependências de API pendentes no Codex (sem inventar zero):** agregados oficiais do período para Financeiro (Faturamento NF-e, Contas a Receber, Contas a Pagar, Inadimplência, Fluxo de Caixa, Recebimentos), Estoque, Produção e Expedição (compatíveis com `normalizeDashboardAggregateContract`; enquanto pendentes, permanecem com diferenciação explícita frente a `valor_de_pedidos`).
- **Próximo passo:** acompanhar CI do novo HEAD do PR #601 até conclusão; Codex revisar o delta do novo SHA, compor na branch de integração e incluir na próxima versão geral da VPS de teste para homologação do Vinícius.
## Frontend Dashboard, Comercial 360 e Seletores Oficiais — consumidor SDK `d1efa9b5e` e contraprova Codex encerrada no PR #601 (2026-11-29)
- **Branch / Base / Commits de código:** `cursor/frontend-dashboard-cadastros-3cfd` sincronizada com `codex/casa-fechamento-hml-20261114` (`f0f4f38c2`, preservando 100% dos históricos). Commits desta entrega: `3e3975664` (Dashboard + normalizador estrito + relatórios), `6bdb83ea0` (`CadastroEntitySelect` A→B→A + revogação), `5dbae59d4` (Comercial 360 prático + testes montados no Chrome). Zero alterações em `server/*`, `src/api/*`, `VisualizadorUniversalEntidadeV24.jsx`, `Relatorios.jsx` ou `Expedicao.jsx`; HML preservada em `a305a143`.
- **Contraprova do Codex (`03798f3a3` / revisão `925b52d9`) encerrada:**
  1. **Consumidor oficial `httpApiClient.pedidos.list` (`d1efa9b5e`):** `dashboardPedidoResumoClient.js` removeu o `fetch` próprio e consome exclusivamente `httpApiClient.pedidos.list`, reutilizando sessão, perfil, contexto e abortamento via `HTTP_CONTEXT_CHANGED` + `AbortSignal`. Passa `periodoInicio`, `periodoFim` e `excluirCancelados: true` explicitamente; no escopo `grupo`, envia `limit: 0`, `offset: 0`, consome `meta.resumo` (`modo: 'somente_resumo'`, `data: []` preservado como página suprimida, nunca zero) e renderiza decomposição por Empresa (`DashboardMultiempresaBanner.jsx`) com clique para abrir a Empresa responsável.
  2. **Normalizador estrito contra falso zero e decimais preservados:** `normalizePedidoResumoContract` (`dashboardKpiPolicy.js`) rejeita `quantidade: null` / `valor_total: null` / `ticket_medio: null` / período ou natureza ausentes (não promove `null`/`""` para `0`), exige decimais estritos de 6 casas (`^\d{1,30}\.\d{6}$`), `estado === 'confirmado'`, `fonte === 'Pedido'`, `natureza === 'valor_de_pedidos'`, `meta.total === resumo.quantidade` e reconciliação exata em `BigInt` da decomposição por Empresa no Grupo. Em `dashboardViewModel.js`, `formatBRL`/`formatInt` e campos nulos em contrato incompleto renderizam `Indisponível` (`state: 'erro'`), preservando zero apenas quando confirmado pela fonte.
  3. **Limite real 200/201 + A→B→A + revogação + `DATE` vs `TIMESTAMPTZ`:** `CANONICAL_API_LIST_CAP = 200` identifica 200 retornados de 201 elegíveis como `Parcial`; `Dashboard.jsx` (espelhado em `restoreDashboardCadastroCounts.js`) isola `activeScopeEpoch` + `httpSessionEpoch` em todas as `queryKey`s, impedindo resposta tardia em `CPA → 3Z → CPA`; `toComparableLocalIsoDate` distingue `fieldKind: 'date'` de `fieldKind: 'timestamp'` no Dashboard e nos 4 relatórios.
  4. **Comercial 360 prático (tela existente):** `CentralVendas360Shell.jsx`, `PedidoCanonicoPanel.jsx`, `OrcamentosTab.jsx`, `PedidoTimelineFluxo.jsx` e `centralVendas360Flow.js` entregam filtro de **Responsável**, busca por código/nome, filtros por Empresa/etapa/período, fila de pendências com origem identificada, detalhe do pedido com linha do tempo oficial de 7 etapas (diferenciando **Revenda** vs **Com Produção**), **Empresa responsável**, pendência de parametrização (`condicao_pagamento_id` / `cliente_local_id`), **Próxima ação permitida** respeitando RBAC e bloqueio de NF-e no Grupo, e preservação de filtros/posição ao retornar do detalhe.
  5. **`CadastroEntitySelect.jsx`:** reage a `HTTP_CONTEXT_CHANGED` (`contextEpoch` nas `queryKey`s contra resposta tardia A→B→A), detecta revogação de sessão (`sessao_revogada` fail-closed removendo cache), preserva lookup oficial por ID fora da página (`getInContext`), `codigo — descricao`, proteção contra homônimo e estado `referencia_indisponivel`.
- **Testes e validação completa (dados 100% sintéticos):**
  - `TZ=America/Sao_Paulo npm test`: **3.096/3.096 PASS (0 FAIL, 0 SKIP)**, incluindo Chrome real montado (`tests/dashboard-mounted-states.test.js`: 200/201 `Parcial`, Empresa 201 oficial, Grupo `somente_resumo` com decomposição CPA+3Z, `CPA → 3Z` e `CPA → 3Z → CPA` com resposta tardia, revogação parcial Comercial e total Dashboard, e contrato incompleto com nulos → `Indisponível`; `tests/mounted-cadastro-select-and-comercial360.test.js`: ID fora da página, referência indisponível, resposta tardia, `sessao_revogada`, pedido **Produção**, pedido **Revenda**, Grupo + perfil restrito e retorno preservando filtros).
  - `npm run audit:baseline` PASS, `npm run typecheck` PASS, `npm run lint` PASS (0 erros, 2 warnings pré-existentes), `npm run build` PASS (`15.43s`), `git diff --check` limpo.
- **Dependências de API pendentes no Codex (sem inventar zero):** agregados oficiais do período para Financeiro (Faturamento NF-e, Contas a Receber, Contas a Pagar, Inadimplência, Fluxo de Caixa, Recebimentos), Estoque, Produção e Expedição (compatíveis com `normalizeDashboardAggregateContract`; enquanto pendentes, permanecem em derivado/parcial com diferenciação explícita frente a `valor_de_pedidos`).
- **Próximo passo:** Codex revisar o delta no PR #601, compor na branch de integração e incluir na próxima versão geral da VPS HML para homologação do Vinícius (Dashboard Grupo/CPA/3Z/restrito + Comercial 360 Revenda e Produção + Cadastros Gerais/seletores).
## Frontend Dashboard, Comercial 360 e Seletores Oficiais — fechamento PR #601 (2026-11-29)
- **Branch / Base:** `cursor/frontend-dashboard-cadastros-3cfd` sincronizada com `codex/casa-fechamento-hml-20261114` (merge `8a912ad1e`, preservando históricos); zero alterações em `server/*`, `src/api/*` e `VisualizadorUniversalEntidadeV24.jsx`; HML preservada em `a305a143`.
- **O que foi corrigido e entregue:**
  1. **Dashboard (`amostraLimitada` → `parcial` + resumo oficial de Pedidos do Codex):**
     - `dashboardKpiPolicy.js`, `dashboardViewModel.js`, `Dashboard.jsx` (espelhado em `tests/helpers/restoreDashboardCadastroCounts.js`) e componentes (`DashboardKPIStrip`, `DashboardMultiempresaBanner`, `DashboardExecutiveTopSection`, `StatsSection`, `KPIsOperacionaisSection`, `SecondaryKPIsSection`) propagam `amostrasLimitadas` por domínio até a interface real. Conjunto parcial exibe estado explícito `parcial` (`Parcial` / `"Amostra parcial (totalização indisponível)"`) e nunca confirma total ou zero sobre amostra truncada.
     - Novo cliente somente leitura `src/components/dashboard/dashboardPedidoResumoClient.js` consome `GET /api/v1/pedidos?incluir_resumo=true&periodo_inicio=...&periodo_fim=...&excluir_cancelados=true&limit=1` (escopo `empresa`, fail-closed sem bearer/escopo ou em `grupo`, com `AbortSignal` e `normalizePedidoResumoContract`). Quando confirmado, Pedidos recebe selo `"Oficial"` (`Pedidos oficiais • Demais derivados`) sem promover Financeiro/Estoque/Produção.
  2. **Seletor oficial de Cadastros Gerais (`CadastroEntitySelect.jsx`):**
     - `queryKey` escopada por ator/sessão/contexto/grupo/empresa/limite; `valueId` salvo resolve exclusivamente por ID sem sequestro por rótulo homônimo; lookup oficial fora da página via `getInContext(entityName, id)` (com fallback `filterInContext`); exibe `codigo — descricao` e estado claro `referencia_indisponivel` (`Referência indisponível (ID ...)`) preservando o ID salvo.
  3. **Comercial 360 prático na tela existente:**
     - `centralVendas360Flow.js`, `PedidoTimelineFluxo.jsx`, `CentralVendas360Shell.jsx`, `PedidoCanonicoPanel.jsx` e `OrcamentosTab.jsx`: busca por código e nome, filtro por Empresa autorizada, etapa e período, faixa de pendências operacionais, detalhe do pedido com linha do tempo oficial de 7 etapas (`Orçamento → Pedido → Estoque → Produção → Expedição/Retirada → Faturamento (NF-e) → Financeiro`) respeitando RBAC fail-closed e bloqueio de NF-e no Grupo, e preservação de filtros/página/scroll ao voltar do detalhe.
- **Testes montados no Chrome real (dados 100% sintéticos):**
  - `tests/dashboard-mounted-states.test.js`: 9 cenários (Grupo CPA, CPA, 3Z, perfil restrito, erro, zero confirmado, `amostraLimitada` → `parcial`, `meta.resumo` oficial de Pedidos + Financeiro parcial, resposta atrasada CPA → 3Z e drill-down para `/Relatorios`).
  - `tests/mounted-cadastro-select-and-comercial360.test.js` + `tests/comercial-360-flow.test.js` + `tests/dashboard-overhaul-contracts.test.js`: ID fora da página sem homônimo, referência indisponível, resposta atrasada CPA → 3Z, filtros/pendências/timeline/detalhe/retorno e bloqueios Grupo + perfil restrito.
- **Validação final:** `TZ=America/Sao_Paulo npm test` **3.088/3.088 PASS (0 FAIL)**, `npm run audit:baseline` PASS, `npm run typecheck` PASS, `npm run lint` PASS (0 erros, 2 warnings pré-existentes), `npm run build` PASS, `git diff --check` limpo.
- **Dependências de API pendentes no Codex (sem inventar zero):**
  - Agregado consolidado de Pedidos no escopo `grupo` (hoje fail-closed em derivado/parcial).
  - Contratos oficiais de agregados de Financeiro (`contas_receber`, `contas_pagar`, `inadimplencia`, `fluxo_caixa`), Estoque, Produção e Expedição (enquanto pendentes, permanecem em derivado/parcial com selo honesto).
- **Próximo passo:** Codex revisar/integrar PR #601 na branch de integração e incluir na próxima versão geral da VPS; Vinícius validar Dashboard (Grupo/CPA/3Z + drill-down), Comercial 360 (busca/filtros/pendências/linha do tempo/detalhe) e Cadastros Gerais/seletores na VPS.
## Frontend Dashboard: rodada 5 da revisao Bugbot no PR #601 (2026-11-28)
- **Objetivo:** corrigir a regressao de datas em meia-noite UTC introduzida pela rodada 4 (Bugbot `8d6dcb8f`).
- **Causa:** datas `date` do SQL chegam como `YYYY-MM-DDT00:00:00Z`. A conversao local as deslocava para o dia anterior em UTC-3, e os limites `YYYY-MM-DD` as excluiam do periodo. A rodada 4 propagou o mesmo problema aos quatro relatorios.
- **Corrigido:**
  - `dashboardKpiPolicy.js`: `parseSqlUtcMidnightDate` trata `YYYY-MM-DDT00:00:00(.000)Z` como dia de calendario; usado em `toComparableLocalIsoDate`, em `isDashboardReceivableOverdue` e em todos os periodos de `filtrarPorPeriodoDashboard` (`dia`, `semana`, `mes`, `trimestre`, `ano`). Instantes reais continuam no dia local.
  - Novo export `isDateInCalendarRange(raw, dataInicio, dataFim)` no mesmo modulo, usado por `RelatorioVendas`, `RelatorioEstoque`, `RelatorioDRE` e `RelatorioProducao` em vez de `new Date(...)` com limites locais. Os relatorios e o Dashboard passam a usar a mesma regra.
- **Limite conhecido:** um `created_date` gravado exatamente em `00:00:00.000Z` cai no dia UTC, nao no local. Aceito por ser raro; registrado para revisao se o contrato de dados mudar.
- **Testes:** `tests/dashboard-overhaul-contracts.test.js` ganha casos para meia-noite UTC no primeiro dia da janela, vencimento de meia-noite UTC, instante real local e todos os periodos de `filtrarPorPeriodoDashboard` (`dia`, `semana`, `mes`, `trimestre`, `ano`).
- **Validacao:** `npm test` 3080/3080 em `TZ=America/Sao_Paulo`; testes direcionados tambem em `TZ=UTC`; build, typecheck, `audit:baseline`, `git diff --check` e lint (0 erros, 2 warnings preexistentes).
- **Proximo passo:** aguardar nova revisao do PR #601.
## Frontend Dashboard: rodada 4 da revisao Bugbot no PR #601 (2026-11-28)
- **Objetivo:** corrigir divergencias entre o Dashboard e os drill-downs de Relatorios (intervalo da semana e contador de aprovacoes).
  - Intervalo de datas: `RelatorioVendas`, `RelatorioEstoque`, `RelatorioDRE` e `RelatorioProducao` passam a iniciar o filtro em `new Date(filtros.data_inicio + 'T00:00:00')` (meia-noite local, como o fim `T23:59:59`). Antes, `new Date('YYYY-MM-DD')` era meia-noite UTC e incluia registros das 21:00 do dia anterior em UTC-3. Isso afetava todos os periodos, nao apenas a semana.
  - Aguardando Aprovacao: chip, lista e drill-down usam o mesmo predicado do periodo (`pedidosPeriodo` com `status === 'Aguardando Aprovação'`). A lista exibe no maximo 8 itens e mostra "Exibindo X de Y no periodo" quando Y > 8.
  - Decisao registrada: o predicado de aprovacao passa a ser somente por `status`. O antigo `status_aprovacao === 'pendente'` saiu da previa do Dashboard para bater com a contagem do drill-down. Se o negocio exigir os dois criterios, a mudanca precisa ser decidida antes de reintroduzir o campo.
- **Estruturas reutilizadas:** `pedidosPeriodo` do hook de KPIs existente, `dashboardKpiPolicy` e os relatorios existentes. Nenhum arquivo novo.
- **Multiempresa/RBAC/auditoria:** sem mudanca de escopo. Listas continuam vindas de `filterInContext` (groupId/empresaId).
- **Helper de pin:** `tests/helpers/restoreDashboardCadastroCounts.js` espelha o novo bloco de aprovacao e a linha de "Exibindo X de Y".
- **Testes:** novos casos em `tests/dashboard-overhaul-contracts.test.js` para `T00:00:00` nos quatro relatorios e para o predicado unico de aprovacao no Dashboard.
- **Validacao:** `npm run typecheck`, `npm run build`, `npm run audit:baseline`, `git diff --check`, testes direcionados em `TZ=America/Sao_Paulo` e `npm test` (3076/3076). `npm run lint` sem erros (2 warnings preexistentes).
- **Pendencias:** mesmas da rodada anterior (contraprova React montada dos KPIs, endpoint oficial de agregados do Codex, verificacao de sessao/queryKey e revogacao em `CadastroEntitySelect`). Datas somente-data em `data_pedido` (ex.: `2026-11-20`) continuam sendo interpretadas como UTC pelo `new Date(...)` dos dois lados; isso e consistente entre Dashboard e relatorios, mas merece revisao de contrato de dados.
## Frontend Dashboard e Cadastros Gerais: correcoes da revisao Bugbot/Codex no PR #601 (2026-11-28)
- **Objetivo:** corrigir os achados de revisao automatica do PR #601 sobre KPIs do Dashboard e seletor de cadastro.
  - Aguardando Aprovacao: contador do KPI e do chip agora usa a contagem do periodo (`status === 'Aguardando Aprovação'`), alinhada ao drill-down; deixou de ser limitada a 8 itens.
  - Semana: `filtrarPorPeriodoDashboard('semana')` usa o intervalo de calendario de `resolveDashboardPeriodRange` (mesmo do drill-down), e nao mais janela rolante de 7x24h.
  - Relatorio financeiro: filtro de status so se aplica a contas a pagar quando o KPI e `contas_pagar`; contas a receber mantem o filtro.
  - Subtitulos de Vendas, Fluxo de Caixa e Inadimplencia passam por `formatDisplayByState`; nao exibem "0 pedidos", "Negativo" ou "R$ 0,00 vencido" em estados `carregando`/`erro`/`sem_acesso`.
  - `amostraLimitada` (listas no teto de 9999) passa do hook de KPIs ao view-model, sinalizando dados parciais.
  - `CadastroEntitySelect`: com ID salvo, a resolucao e somente por ID; rotulo homonimo fora da pagina de 200 registros nao substitui o ID.
  - Entregas Pendentes (card secundario do Dashboard): `drillDown` alinhado a `createPageUrl("Expedicao")` com `kpi: 'entregas_pendentes'` (mesmo destino da faixa superior, sem desviar para `/Relatorios?tab=producao`).
  - Vencimentos `YYYY-MM-DD` em `isDashboardReceivableOverdue` e janela de `filterFinancialReportItems`: comparacao por data de calendario local (`toIsoDate`), eliminando adiantamento de inadimplencia em UTC-3 (21:00 da vespera) e falso atraso no proprio dia de vencimento.
  - Coerencia entre receber e pagar em `filterFinancialReportItems` e `RelatorioFinanceiro`: `inadimplencia` nao mistura contas a pagar do periodo no saldo/fluxo (`pagar` vazio); `fluxo_caixa`, `contas_receber` e `contas_pagar` aplicam o mesmo escopo pendente em ambos os lados, com banner e botao "Filtrar por período".
- **Estruturas reutilizadas:** `computeDashboardDerivedKpis`, `resolveDashboardPeriodRange`, `isDashboardReceivableOverdue`, `filterFinancialReportItems`, `formatDisplayByState`, `RelatorioFinanceiro`, `CadastroEntitySelect` existentes. Nenhum arquivo novo.
- **Multiempresa/RBAC/auditoria:** sem mudanca de escopo; contadores continuam derivados de listas ja filtradas por `filterInContext` (groupId/empresaId).
- **Testes:** novos casos em `tests/dashboard-overhaul-contracts.test.js` (semana calendario, status de pagar, contagem de aprovacao acima de 8, vencimento `YYYY-MM-DD` local em UTC-3, coerencia receber/pagar nos KPIs financeiros, alinhamento de entregas para Expedicao) e `tests/cadastros-ux-keyboard.test.js` (ID salvo sem fallback por rotulo). `tests/helpers/restoreDashboardCadastroCounts.js` espelha as edicoes do Dashboard para manter o pin de fronteira.
- **Validacao:** `npm run typecheck`, `npm run build`, `npm run audit:baseline`, `git diff --check`, testes direcionados em `TZ=America/Sao_Paulo` e `npm test` (3074/3074). `npm run lint` sem erros (2 warnings preexistentes em `PedidoTabsContainer.jsx` e `EntregasListagem.jsx`).
- **Pendencias (nao cobertas aqui):** contraprova com componente React montado para os KPIs corrigidos; leitura de query params `kpi`/`periodo` dentro do launchpad `Expedicao.jsx` (fora do escopo deste lote); integracao com endpoint oficial de agregados do periodo (backend Codex); verificacao de sessao/queryKey e revogacao no `CadastroEntitySelect`.
- **Proximo passo:** revisar PR #601 com os novos commits e, se aprovado, decidir a integracao dos agregados oficiais com o Codex.
## Frontend Dashboard e Cadastros Gerais em branch separada (2026-11-28)
- **Branch de entrega frontend:** `cursor/frontend-dashboard-cadastros-3cfd` (a partir de `codex/casa-fechamento-hml-20261114`), sem alterar sessão/API/paginação conduzidas pelo Codex (`src/api/*`, `VisualizadorUniversalEntidadeV24.jsx`, `server/*`) e sem deploy na HML (HML mantida em `a305a143`).
- **Dashboard Executivo retomado e substituído na rota `/Dashboard` (referência `erp-integra-novo`):** cabeçalho compacto (`DashboardHeader`), faixa multiempresa com troca rápida Grupo/CPA/3Z (`DashboardMultiempresaBanner`), barra de alertas operacionais (`DashboardAlertsBar`), strip de 8 KPIs (`DashboardKPIStrip`), ações rápidas (`DashboardAcoesRapidas`) e view-model fail-closed (`dashboardViewModel.js`). Corrigido bug real onde `initialData: []` + `staleTime: 120000` impedia o fetch inicial dos KPIs operacionais; `ticketMedio` calcula apenas sobre pedidos válidos (sem cancelados). Todos os indicadores abrem `/Relatorios` com filtros sincronizados (`tab`, `periodo`, `data_inicio`, `data_fim`, `status`, `group_id`, `empresa_id`, `scopeType`) refletidos em `FiltrosPeriodoEmpresa` e nos 4 relatórios (`Vendas`, `Financeiro`, `Estoque`, `Produção`).
- **Contratos e pendência de backend (Codex):** contagens canônicas usam `countEntities` + `buildContextFilter`; indicadores operacionais suportam `normalizeDashboardAggregateContract` (pronto para o endpoint/função oficial de agregados do período do Codex — ainda pendente no backend; validado com payload sintético apenas em teste de interface). Estados explícitos diferenciados: `sem_contexto`, `sem_acesso`, `carregando`, `erro`, `zero_confirmado` e `ok`.
- **Cadastros Gerais UX + seletores oficiais:** busca acento-insensível (`cadastrosSearchFilter.js`), atalho `/` + limpar (`Esc`), auto-expansão sem rede pelo catálogo estático dos 6 blocos, navegação por teclado (`Enter`/`Space`/setas/`Home`/`End`), barra compacta de escopo multiempresa e retry de erros — preservando abertura com seleção vazia e carregamento somente após clique. Novo seletor reutilizável `CadastroEntitySelect.jsx` adotado em `ColaboradorForm.jsx` gravando `cargo_id`, `departamento_id` e `turno_id` oficiais. Proposta de consolidação de módulos equivalentes documentada no PR para decisão antes de qualquer remoção.
- **Validação concluída (zero dados reais):** `npm run typecheck`, `npm run build`, `npm run lint`, `npm run audit:baseline`, `git diff --check` e suíte completa `npm test` (3.065/3.065 após `npm --prefix server ci`), incluindo `tests/dashboard-mounted-states.test.js` no Chrome real (Grupo, troca CPA → 3Z, zero confirmado, perfil restrito, erro, agregado sintético e drill-down) + 4 capturas sanitizadas no PR.
- **Pronto para integração pelo Codex:** pacote frontend completo na branch `cursor/frontend-dashboard-cadastros-3cfd` pronto para revisão/merge na próxima versão geral da VPS de teste; pendente no backend apenas o endpoint oficial de agregados operacionais do período para trocar o selo `"Derivado de listagem"` por `"Agregados oficiais"`.
