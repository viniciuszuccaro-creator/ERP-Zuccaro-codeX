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

## Homologação local e VPS reservada ao ERP final

Por decisão do proprietário (30/12/2026), a homologação foi retirada da VPS TESTE e centralizada exclusivamente no diretório local **`D:\ERP-Zuccaro-Homologacao-Local`** (branch `codex/casa-fechamento-hml-20261114`). A VPS (`srv1982741`) fica reservada exclusivamente para o **ERP final**, que só será publicado após OK explícito do proprietário depois do aceite local.

1. Manter o repositório de homologação exclusivamente em `D:\ERP-Zuccaro-Homologacao-Local` (`git pull --ff-only origin codex/casa-fechamento-hml-20261114`), com PostgreSQL compatível com o dump e SQL Server isolado para ler cópias do backup oficial de 28/12/2026. Conferir o espaço, o SHA-256 do original e o acesso ao pacote privado.
2. Restaurar o PostgreSQL em instância local isolada, subir a API e a interface a partir de `D:\ERP-Zuccaro-Homologacao-Local` e validar login, permissões de grupo e empresa, cadastros, edição de endereços e recuperação.
3. Fazer as cargas-piloto na homologação local (`D:\ERP-Zuccaro-Homologacao-Local`) e registrar resultados. Preservar a cópia recuperável e a rota de retomada em outro computador.
4. Somente após o aceite local completo e o OK explícito do proprietário, publicar o **ERP final** na VPS (`srv1982741`). A retirada de volumes antigos na VPS requer confirmação de que pertencem exclusivamente à homologação e de que o retorno/backup está disponível.

### Linha de base dos cadastros da homologação

As contagens abaixo foram conferidas no banco e no esquema servidos pela API da VPS TESTE. A conciliação por código legado anterior incluiu ativos e inativos. Use o recorte ativo para a carga operacional e preserve a situação cadastral na restauração.

| Cadastro | Total no banco | Ativos | Inativos |
| --- | ---: | ---: | ---: |
| Clientes | 18.697 | 18.657 | 40 |
| Produtos | 2.368 | 273 | 2.095 |
| Fornecedores | 810 | 789 | 21 |

Os 2.368 códigos de produto são o universo conciliado no banco. Os 273 ativos são o catálogo operacional atual. Revise os 2.095 inativos separadamente antes de decidir qualquer ativação. Os 810 fornecedores representam o cadastro completo. A primeira validação local deve repetir os dois recortes e testar a listagem pela aplicação.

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
- Executar primeiro na homologação local. Registrar quantos registros foram inseridos, atualizados, rejeitados ou já estavam conciliados. Reexecutar o mesmo lote e confirmar que não gera duplicatas.
- Conferir uma amostra pela interface e verificar valores agregados e diferenças por chave. Validar permissões de consulta e edição com o perfil de homologação.
- Em caso de divergência, suspender o lote seguinte e preservar o relatório. Reverter o lote por identificador quando a operação permitir. Se for necessário restaurar o ponto de recuperação, validar o banco e a aplicação antes de retomar.
- O aceite da homologação local precede qualquer publicação em produção. A validação e a autorização de produção são etapas posteriores do plano.

### Primeira execução proposta

Executar os lotes 0 e 1 na homologação local, começando pela conferência dos cadastros que já existem. Resolver as diferenças de grupo, empresa e chaves de cliente, fornecedor e material antes de habilitar os lotes de estoque, fiscal e financeiro.

### Limpeza autorizada do ensaio antigo da EMP03

Em 29/12/2026, o proprietário autorizou a exclusão somente dos dois arquivos de banco de um ensaio antigo da EMP03. O contêiner do ensaio estava parado e a verificação das montagens Docker não encontrou uso ativo dos arquivos. A checagem auxiliar de processos abertos não produziu um resultado válido. A recuperação imediata dos blocos confirmou que os arquivos excluídos não permaneceram retidos em uso.

Foram removidos apenas o MDF e o LDF desse ensaio. Os hashes dos 18 relatórios e arquivos de evidência, do backup oficial de 28/12/2026 e do dump de recuperação do ERP novo foram conferidos após a exclusão. O espaço livre na partição principal subiu de 2.711.580.672 para 11.012.898.816 bytes, um ganho medido de 8.301.318.144 bytes. O ERP de homologação segue ativo. A retomada local da área de trabalho vigente ainda precisa ser validada antes de qualquer desativação adicional.

## Retomada da homologação local

A cópia local do ERP TESTE foi restaurada em PostgreSQL 16. A API com Supabase Auth local confirmou login e revalidação, perfil de grupo com duas empresas ativas e perfil de empresa limitado à empresa atribuída. O resumo autenticado retornou 810 fornecedores, com 789 ativos. Outra seleção de grupo e a tentativa de escrita em modo de leitura receberam HTTP 403. Em uma base descartável, 21 testes de escrita sintética, edição de endereços, auditoria e isolamento passaram. [Prova de leitura](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/issues/1146#issuecomment-8204457682) · [Prova operacional sintética](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/issues/1146#issuecomment-8204532693)

O SQL Server LocalDB 2025 abriu as cópias de trabalho do backup oficial em uma instância local isolada. A conferência registrou 777 tabelas em EMP03 e 990 em EXETPS. DF, EMP01, EMP02, EMP04 e EMP05 também foram anexadas para consulta em modo somente leitura. O guia privado `RETOMADA-HOMOLOGACAO-LOCAL.md` registra a instância, o procedimento de anexo e os recibos.

O piloto de fornecedores conciliou 21 candidatos ativos da EXETPS. Foram cadastrados 12 no primeiro lote e seis no segundo, todos no escopo do Grupo CPA. O segundo lote teve origem corroborada por 398 referências no contas a pagar da EMP03 e pelo cruzamento das empresas do grupo por CNPJ. As referências financeiras foram usadas como evidência de origem. Restam três candidatos na fila de revisão.

O ERP local passou de 810 para 828 fornecedores, dos quais 807 ativos. A API autenticada confirmou criação, reenvio idempotente, recusa sem sessão, isolamento de grupo e conflito para alteração da identidade legada. O ponto de recuperação da homologação após o lote 01 foi restaurado em banco temporário, com 822 fornecedores e auditoria verificada. O ponto após o lote 02 também passou em restauração integral, com 828 fornecedores, 807 ativos e os 18 cadastros importados no escopo do grupo. A auditoria recuperada registrou 12 criações e 24 reenvios do lote 01 e seis criações e seis reenvios do lote 02. O dump, o SHA-256 e o recibo estão na área privada de recuperação local. [Recibo do preparo das bases](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/issues/1146#issuecomment-8203482101)

A VPS TESTE continua disponível até o aceite local. Os dados, arquivos de banco, manifestos nominais e segredos ficam no acervo privado.

## Conferência local após o terceiro lote

As nove bases do backup oficial foram abertas para consulta local. As contagens por base conferiram com o inventário de 4.655 tabelas, das quais 601 contêm dados. A consulta complementar em AUDITORIA e TEMP não confirmou a origem dos três fornecedores pendentes nem do candidato a cliente. Esses quatro cadastros seguem em revisão.

A conciliação de 3.073 vínculos Produto–Fornecedor encontrou 2.591 coincidências de cadastro por código e documento. Entre os vínculos sem correspondência, sete referenciam um único fornecedor ativo com documento válido. Entradas e pedidos da EMP03 confirmaram origem operacional no Grupo CPA. A API local gravou o cadastro no escopo de grupo e reutilizou o registro no reenvio. A homologação passou a 829 fornecedores, 808 ativos. Os vínculos de materiais e as referências financeiras ficaram no acervo de evidência.

Os 2.368 produtos do legado coincidem por código com o ERP local. A situação difere em 2.069 itens. Dos 2.068 rascunhos ativos na origem e desabilitados no ERP, 1.042 têm saldo positivo na empresa e vínculos ativos de unidade e grupo de produto. Cruzando os preços SCI com notas emitidas da EMP03, 55 itens têm uma única tabela positiva observada, com empresa e unidade conciliadas. As cinco tabelas propostas e os 55 itens passaram no contrato da API. A planilha privada aguarda decisão comercial. Um ensaio sintético confirmou a reversão conjunta de produto, preço e auditoria em caso de falha e o bloqueio de duplicidade no reenvio. Nenhum dos 55 produtos foi habilitado.

O dump após o lote 03 foi restaurado integralmente em banco temporário. A conferência recuperou os 829 fornecedores, os 808 ativos e os 19 cadastros importados no escopo do grupo. A auditoria dos três lotes também conferiu, com 19 criações e 31 reenvios.

A homologação remota segue disponível até o aceite local. A planilha, os extratos, os dumps e os manifestos com dados ficam na área privada de trabalho.

### Piloto Cliente–Empresa e Central 360

A conciliação de notas com situação Emitida no backup oficial, código e documento do cliente ativo e CNPJ da empresa no destino identificou 1.697 pares candidatos em duas empresas. O piloto local gravou um vínculo por empresa pelo serviço de ClienteEmpresa, com origem MIGRACAO e habilitação comercial desativada. A repetição reutilizou os vínculos e a base registrou dois eventos de auditoria de criação.

A Central 360 respondeu HTTP 200 na empresa vinculada e HTTP 404 para o mesmo cliente na outra empresa. A consulta de Locais no grupo retornou HTTP 200 para ambos os pilotos, com um local no primeiro e zero no segundo. A consulta em empresa retornou HTTP 403 por inelegibilidade operacional. Sem sessão, Locais respondeu HTTP 401.

O backup local após o segundo piloto teve SHA-256 conferido e restauração completa em banco temporário, removido depois da conferência. A restauração recuperou os dois vínculos, dois eventos de auditoria associados, 18.697 clientes e 829 fornecedores. Os recibos ficam na área privada da homologação em D:. O aceite funcional do operador continua sendo a condição para retirada da VPS TESTE.
