# Relatório Financeiro do módulo — contrato da opção B (#921)

Base de integração `c9a67d08`. Referência de paridade das fórmulas e da tela: #921 `e32c18fc3`. Este contrato orienta a implementação. A API descrita ainda não está publicada.

## Fonte e completude

O relatório consome os agregados no servidor a partir das carteiras operacionais autorizadas de Receber e Pagar. Usar o mesmo universo canônico da operação, com identidade estável por empresa, título e parcela. Excluir históricos consultáveis e lotes SCI ainda sem aceite da carteira operacional. O contrato SQL candidato de Contas a Receber por Pedido documenta um recorte; falta comprovar a cobertura do módulo inteiro e a fonte SQL de Contas a Pagar. Antes de implementar o adaptador, validar tabelas ou serviço, colunas, forma de pagamento, estados, autorização e cobertura por empresa. Evitar somar carteiras sobrepostas ou substituir uma carteira por um subconjunto de pedidos.

O servidor retorna um agregado de uma leitura consistente, com resultado completo por fonte solicitada. O navegador recebe um resumo de tamanho limitado pelas categorias, sem percorrer páginas de títulos. Leitura incompleta, indisponível ou incompatível retorna estado explícito de erro, com diagnóstico sanitizado. Zero só pode vir de um conjunto comprovadamente completo. Registros sem empresa, vínculo, data ou valor comprovado ficam fora do agregado operacional quando forem casos conhecidos de quarentena. Uma falha de integridade em registros operacionais impede declarar completude.

## Interface versionada proposta

`GET /api/v1/financeiro/relatorios/resumo` no roteador autorizado existente. Filtros permitidos: `periodoInicio`, `periodoFim` (opcionais, dia civil `YYYY-MM-DD`), `clienteId` (opcional, só para Receber), `formaRecebimento` (opcional, só para Receber) e `formaPagamento` (opcional, só para Pagar, após comprovação do campo canônico). Datas inválidas, ordem invertida, filtros desconhecidos ou cliente fora do escopo são recusados. Grupo, empresa e identidade vêm da sessão/contexto canônico, sem confiar em IDs livres na consulta.

- Empresa: somente títulos da empresa selecionada e ativa, com autorização específica.
- Grupo: consolidar somente empresas ativas e explicitamente autorizadas do grupo selecionado. Uma carteira de outra empresa nunca aparece por correspondência parcial de ID ou ausência de proprietário.
- Verificar acesso ao relatório e leitura da carteira no servidor a cada pedido. Se uma carteira for vedada, devolver estado de acesso restrito para ela, sem números ou metadados dos títulos. Ausência de acesso ao próprio relatório retorna 403. Exportação continua com autorização separada. Auditar ator, escopo, operação e resultado, com as mesmas regras de minimização do ERP.
- A resposta identifica filtros efetivos e data civil de referência. Cada carteira tem estado `completo`, `restrito` ou `indisponivel`. Só `completo` fornece valores. Contagens são inteiros e valores monetários são strings em centavos com sinal quando aplicável. Respostas restritas ou indisponíveis não incluem zeros de substituição.
- A chave de cache inclui carteira, cliente/empresa/grupo, período, identidade, revisão da sessão/política e todos os filtros efetivos da carteira. Incluir `formaRecebimento` em Receber e `formaPagamento` em Pagar. Se a consulta retornar ambas as carteiras em conjunto, incluir os dois filtros na chave. Na troca de contexto ou revogação, descartar a resposta tardia. Sem fallback para baixar o histórico.

## Fórmula e reaproveitamento

| Finalidade | Fonte e regra | Componente existente |
| --- | --- | --- |
| Formas de recebimento | Receber, estado Recebido, agrupado por forma oficial, ausente como Outros. Paridade com `centavosRecebidos` da #921, incluindo zero líquido por desconto integral. Validar quais registros usam fallback histórico antes de considerar valor nominal como recebido. O corte dessa tela é por vencimento, inclusive. | `src/components/financeiro/RelatorioFinanceiro.jsx` |
| Efetividade e tipos de baixa | Contagem de cobrança gerada e paga e indicadores automática/manual conforme `calcularRelatorioFinanceiro` da #921. Manter numerador e denominador explícitos. | Mesmo relatório do módulo |
| Aging de provisão | Receber pendente, por vencimento civil, com intervalos de hoje até +30, +31 até +60 e +61 até +90. A referência do servidor é o dia civil de São Paulo. Vencidos e acima de 90 não entram nessas faixas. | Mesmo relatório do módulo |
| Carteira a Pagar | Totais autorizados para os filtros de período, pela fonte canônica separada. Agrupar por forma oficial de pagamento quando esse campo estiver comprovado. Cliente e forma de recebimento nunca filtram essa carteira. | Mesmo relatório, preservando finalidade |
| Inadimplência e seu detalhamento | Receber vencido segundo `isDashboardReceivableOverdue`, mesma empresa/grupo e universo completado na data civil de referência. Preservar títulos vencidos anteriores ao período selecionado, conforme o cartão e o detalhamento atuais. Os filtros de vencimento do relatório do módulo não delimitam esse KPI. A provisão futura e a inadimplência têm fórmulas próprias. Quando migrados ao mesmo contrato, cartão e detalhamento reutilizam a função autorizada de inadimplência. | Dashboard e rota `Relatorios?tab=financeiro&kpi=inadimplencia`, sem mudar link ou permissão |
| Estoque | Usar a fonte e regra já integradas quando indicador e escopo forem equivalentes. Estoque baixo e valor disponível/reservado são métricas distintas. | Estoque, Dashboard e detalhamento atual, com paridade comprovada antes de compartilhar componente |

Datas que já são dias civis válidos permanecem com esse dia. Timestamps são convertidos para `America/Sao_Paulo` antes da comparação; a implementação SQL pode usar limites de intervalo equivalentes para manter uso de índice. O relatório do módulo aplica seu período ao vencimento. No KPI de inadimplência, manter o período no link existente e manter o cálculo sobre o universo de vencidos na data de referência. Reusar componentes do relatório apenas onde a finalidade e permissão coincidirem.

## Aceite da implementação

- Fim inclusivo em 20/12/2026 inclui `2026-12-20`, `2026-12-20T15:00:00Z` e `2026-12-21T02:00:00Z`, exclui `2026-12-21` e `2026-12-21T03:00:00Z`.
- R$ 10,10 + R$ 10,20 resulta em `2030` centavos. Desconto integral mantém zero. O cenário de 501 títulos da #921 agrega `51025` centavos em uma resposta, sem baixar página de títulos.
- Referência 20/12/2026: vencidos, hoje e limites D+30/31/60/61/90/91 caem nas faixas previstas. Grupo consolida somente as empresas autorizadas; troca CPA/3Z, resposta atrasada e revogação não reutilizam números de outro contexto.
- A inadimplência deve preservar a fixture de `dashboard-overhaul-contracts.test.js`: período de novembro, vencidos de agosto, setembro e novembro incluídos, total R$ 1.000,00 no cartão e no detalhamento.
- Em Pagar, alternar forma A → B → A com cache e totais de 1000 → 2500 → 1000 centavos. Mudança isolada em Pagar preserva o resultado de Receber.
- Exercitar ausência de linhas, fonte indisponível, falha parcial, acesso negado por domínio, exportação sem autorização e filtros inválidos. Conferir planos e volume em ambiente isolado antes de homologar.
