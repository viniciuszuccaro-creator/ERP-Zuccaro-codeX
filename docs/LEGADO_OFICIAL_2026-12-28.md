# Fonte oficial do ERP legado e plano de transferência

## Decisão do proprietário

O **backup do ERP legado de 28/12/2026** é a última cópia oficial e a única fonte autorizada para inventário, conciliação e preparação de carga no novo ERP. Preserve o arquivo original e use cópias de trabalho em ambiente isolado. Fotografias anteriores, ensaios e relatórios históricos servem como evidência, sem substituir a origem. Qualquer nova fonte ou corte requer decisão explícita do proprietário e atualização deste registro.

## Como retomar em outro computador

1. Clone ou sincronize o repositório canônico e abra este documento pela referência em `AGENTS.md` ou no quadro de retomada.
2. Com a conta autorizada do projeto, localize a pasta privada **ERP legado - backup 28-12-2026** no Google Drive. Abra **02 - Localizador privado e retomada do ERP legado 28-12-2026.md**. O localizador contém a localização do original, o nome do arquivo, a impressão SHA-256, o mapa das 13 partes e a localização da cópia verificada na VPS TESTE. Se faltar acesso, solicite a pasta ao proprietário pelo canal privado do projeto.
3. Use os caminhos do localizador como referências. Se a letra do disco mudar, procure pelo nome exato e valide o tamanho e o SHA-256. Use a cópia já verificada na VPS TESTE quando houver acesso. Se precisar recompor as partes do Drive, siga o manifesto privado e valide o arquivo final antes de extrair.
4. Receba a senha de extração pelo canal seguro do projeto e use o prompt sem eco. Os caminhos privados, vínculos do Drive, arquivos de dados e credenciais ficam no localizador privado e nos canais autorizados.

O inventário físico e nominal foi concluído na VPS TESTE e conferido com o recibo. A conclusão do inventário permite planejar a transferência. A execução de cada lote segue os critérios de aceite abaixo e o [plano de go-live](../PLANO_GO_LIVE.md#migração-e-conciliação-do-legado).

## Ponto de partida

O inventário de 28/12/2026 foi conferido na VPS TESTE. São 1.377 arquivos catalogados e 4.655 tabelas em nove bases. Entre as 601 tabelas com dados, 16 têm destino identificado e 585 aguardam decisão. As 4.054 tabelas vazias terão a estrutura preservada no acervo. O inventário registra 302 arquivos TPS e 1.057 binários para preservação e avaliação de dependências.

## Ordem proposta

1. **Fixar a linha de base.** Registrar a versão do ERP, o grupo e a empresa da VPS TESTE. Conferir o original com seu SHA-256 e criar um ponto de recuperação do PostgreSQL antes de qualquer nova carga.
2. **Conferir as cargas existentes.** Comparar chaves, contagens e vínculos dos cadastros, estoque, compras, fiscal e financeiro com os manifestos. Marcar cada conjunto como já conciliado, passível de complemento ou sujeito a revisão. Impedir duplicações quando um lote for reaplicado.
3. **Decidir o destino das 585 tabelas pendentes.** Priorizar as 30 maiores, que concentram 89,8% dos registros pendentes, respeitando a ordem de dependências. Para cada tabela, registrar se irá para o ERP, para um histórico consultável ou para o acervo com acesso restrito. Registrar também a chave, o grupo, a empresa, o volume e o critério de aceite. Nos nove nomes TPS com variantes de tamanho ou CRC, preservar as ocorrências até validar sua origem.
4. **Executar em lotes na VPS TESTE.** Começar por cadastros e vínculos, avançar para saldos e históricos de estoque, compras e documentos fiscais, depois financeiro e auditoria. Ajustar essa ordem quando o mapa de dependências apontar pré-requisitos diferentes. Preservar os códigos legados e a procedência.
5. **Conferir antes de avançar.** Validar unicidade, diferenças por chave, vínculos por empresa, totais financeiros e de estoque e integridade dos anexos. Preservar em acervo as exceções, incluindo os 32.010 itens sem cabeçalho localizado nas bases consultadas. Registrar as exceções que exigem decisão antes de liberar cada lote.
6. **Preparar recuperação.** Documentar como desfazer cada lote sem afetar os demais. Se houver divergência, interromper o lote, preservar a evidência e restaurar o ponto de recuperação quando necessário.

## Pendências de fonte e aceite

- Os arquivos dos anexos referenciados dependem de uma fonte externa autorizada. As referências e os arquivos recuperados devem ser conciliados separadamente.
- As alterações posteriores a 28/12/2026 dependem de uma cópia mais recente ou de outra fonte que comprove as mudanças.
- Confirmar o destino operacional das 585 tabelas e quem valida cada lote antes da execução.

Inventário e comprovação da restauração na [issue #1146](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/issues/1146#issuecomment-8195015913).

## Escopo por base

| Base | Tabelas | Vazias | Com dados | Destino identificado | Destino pendente |
|---|---:|---:|---:|---:|---:|
| AUDITORIA | 3 | 0 | 3 | 0 | 3 |
| DF | 3 | 3 | 0 | 0 | 0 |
| EMP01 | 731 | 630 | 101 | 0 | 101 |
| EMP02 | 720 | 658 | 62 | 0 | 62 |
| EMP03 | 777 | 614 | 163 | 14 | 149 |
| EMP04 | 691 | 686 | 5 | 0 | 5 |
| EMP05 | 702 | 696 | 6 | 0 | 6 |
| EXETPS | 990 | 730 | 260 | 2 | 258 |
| TEMP | 38 | 37 | 1 | 0 | 1 |
| **Total** | **4.655** | **4.054** | **601** | **16** | **585** |

## Área de trabalho local, homologação na VPS

O ERP e o PostgreSQL de homologação permanecem na **VPS TESTE**. A extração, a análise e as cópias de trabalho do legado passam para o computador local depois de validadas. A fonte continua sendo exclusivamente o backup de 28/12/2026.

| Etapa | Evidência necessária para avançar |
| --- | --- |
| Preparar o computador local | Confirmar o SHA-256 da cópia oficial e capacidade. Preparar ambiente isolado com SQL Server autorizado para anexar cópias e ferramentas PostgreSQL compatíveis com o dump de recuperação. |
| Preservar evidências | Guardar o inventário, manifestos, exportações privadas, o dump de recuperação da homologação, os recibos e as chaves de conciliação em cópia cifrada. Conferir integridade e acesso. Registrar o caminho no localizador privado. |
| Validar a retomada local | Extrair cópias do arquivo oficial e validar a leitura de EMP03 e EXETPS em modo somente leitura. Conferir as contagens de 777 e 990 tabelas e repetir a conferência por código de cliente, fornecedor e material. Validar a restauração do dump em instância isolada compatível. |
| Transferir a área do legado | Depois do aceite local, verificar contêineres, montagens e outras dependências na VPS. Desativar apenas a área de trabalho isolada do legado e medir o espaço recuperado. Preservar o ERP, seu PostgreSQL, a cópia oficial e o ponto de recuperação. |
| Voltar ao trabalho | Sincronizar o repositório, consultar o quadro de retomada e abrir o localizador privado. Ler o último recibo e confirmar a origem, o ambiente ativo, a localização do pacote, a evidência de validação e o próximo lote. |

O dump da VPS TESTE já foi restaurado em ensaio isolado na própria VPS. A verificação local independente é a próxima evidência. Os dados brutos e as diferenças por registro ficam no armazenamento autorizado. O repositório recebe procedimentos, estado e contagens agregadas. Se o pacote local usar proteção vinculada ao perfil Windows, mantenha uma rota de recuperação autorizada para outro computador antes de desativar a área da VPS.

## Lotes de entrada no ERP

Preservar as 601 tabelas com dados no acervo consultável do legado, com acesso por grupo e empresa. As 16 tabelas com destino identificado entram primeiro na conferência de carga. As 585 restantes entram no ERP operacional conforme o mapeamento de campos, chaves, vínculos e regras de negócio for validado. Usar a fila por volume como critério de desempate entre tabelas com dependências já atendidas. EXETPS, EMP03 e EMP01 concentram 508 das 585 decisões.

| Lote | Escopo | Critério de aceite |
|---|---|---|
| 0 | Fixar a origem, versões e ambiente. Criar o ponto de recuperação e conferir a restauração em instância isolada. | Recibo de restauração, SHA-256 do pacote e lista de versões registrados. |
| 1 | Mapas de grupo e empresa, clientes, fornecedores, endereços, produtos e unidades. Priorizar os vínculos usados pelos lotes seguintes. | Chaves legadas preservadas, vínculos por empresa conferidos e edição de endereço validada em sessão autenticada. |
| 2 | Saldos de abertura, movimentos e transferências de estoque. | Saldos conciliados por produto e estabelecimento. Movimentos históricos consultáveis sem reaplicação sobre o saldo de abertura. |
| 3 | Compras e fiscal, com cabeçalhos, itens e referências de anexos. Manter os documentos faltantes na fila de recuperação. | Itens ligados aos cabeçalhos corretos, totais conciliados por empresa e período, documentos históricos sem reemissão. |
| 4 | Contas a pagar e a receber, ajustes e históricos de baixa. | Chaves e valores conciliados por empresa, situação e vencimento. Sem geração de pagamentos, cobranças ou lançamentos operacionais a partir do histórico. |
| 5 | Produção, propostas, pedidos, romaneios, auditoria e demais cadastros auxiliares. | Destino definido por família. Os 32.010 itens sem cabeçalho identificado ficam disponíveis no acervo com a exceção registrada, até que o vínculo seja comprovado. |
| 6 | Anexos recuperados, dados posteriores ao backup e conferência integrada. | Procedência e integridade dos arquivos verificadas. Alterações posteriores aplicadas apenas após conciliação com uma fonte autorizada. |

### Execução e recuperação por lote

- Registrar origem, empresa, chave de deduplicação, destino, contagens esperadas e critérios de aceite antes de rodar a carga.
- Executar primeiro na VPS TESTE. Registrar quantos registros foram inseridos, atualizados, rejeitados ou já estavam conciliados. Reexecutar o mesmo lote e confirmar que não gera duplicatas.
- Conferir uma amostra pela interface e verificar valores agregados e diferenças por chave. Validar permissões de consulta e edição com o perfil de homologação.
- Em caso de divergência, suspender o lote seguinte e preservar o relatório. Reverter o lote por identificador quando a operação permitir. Se for necessário restaurar o ponto de recuperação, validar o banco e a aplicação antes de retomar.
- O aceite da VPS TESTE precede qualquer publicação em produção. A validação e a autorização de produção são etapas posteriores do plano.

### Primeira execução proposta

Executar os lotes 0 e 1 na VPS TESTE, começando pela conferência dos cadastros que já existem. Resolver as diferenças de grupo, empresa e chaves de cliente, fornecedor e material antes de habilitar os lotes de estoque, fiscal e financeiro.

### Limpeza autorizada do ensaio antigo da EMP03

Em 29/12/2026, o proprietário autorizou a exclusão somente dos dois arquivos de banco de um ensaio antigo da EMP03. O contêiner do ensaio estava parado e a verificação das montagens Docker não encontrou uso ativo dos arquivos. A checagem auxiliar de processos abertos não produziu um resultado válido. A recuperação imediata dos blocos confirmou que os arquivos excluídos não permaneceram retidos em uso.

Foram removidos apenas o MDF e o LDF desse ensaio. Os hashes dos 18 relatórios e arquivos de evidência, do backup oficial de 28/12/2026 e do dump de recuperação do ERP novo foram conferidos após a exclusão. O espaço livre na partição principal subiu de 2.711.580.672 para 11.012.898.816 bytes, um ganho medido de 8.301.318.144 bytes. O ERP de homologação segue ativo. A retomada local da área de trabalho vigente ainda precisa ser validada antes de qualquer desativação adicional.
