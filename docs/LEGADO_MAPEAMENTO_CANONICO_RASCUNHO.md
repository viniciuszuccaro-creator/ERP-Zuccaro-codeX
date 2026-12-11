# Legado → canônico — rascunho de mapeamento (somente sintético)

## Precedencia atual - 22/10/2026

A autorizacao posterior do proprietario permite staging privado remoto protegido
e lotes minimos fora do checkout no Codespace/Cursor. Gates/evidencias e bloqueios
atuais em [descoberta existente](LEGADO_BACKUP_DESCOBERTA_SOMENTE_LEITURA.md#preparacao-privada-vigente---22102026).
Nao ha transferencia ou importacao operacional autorizada automaticamente por
este documento. Reutilizar o mapeador e persistencia existentes; dados reais/
mapas/manifestos privados foraGit. Piloto PREPARED_NOT_AUTHORIZED e PAUSED.
Faixas de migrations/main/PR33 abaixo sao historicas e precisam revalidacao no
destino antes de operacao;045-049 nao devem executar automaticamente.

A fila de execução e suas dependências estão no [HANDOFF atual](HANDOFF_ATUAL.md). As contagens do inventário registram o recorte da fonte. A elegibilidade para ensaio depende da chave nativa, do escopo de destino e dos vínculos oficiais. A conciliação identifica o que já existe, o que entra no lote, o que foi excluído e o que permanece pendente. A escrita em HML segue as aprovações de cada lote.

## Inventário conciliado em 03/12/2026

As contagens são expectativas para reproduzir o **mesmo recorte de origem**. O HD Externo registra variante, Empresa, corte, filtro, tamanho e SHA na leitura privada. A Nuvem valida contrato, testes e empacotamento. A fila operacional e os recibos estão no [HANDOFF](HANDOFF_ATUAL.md).

| Domínio e origem | Chave e escopo | Destino e campos | Contagem e condição para seguir |
| --- | --- | --- | --- |
| Clientes, EXETPS | Código nativo literal e identidade documental conciliada no Grupo. Uso por Empresa via vínculo oficial. | clientes e cliente_empresas. Nome, documento, RG, IE e e-mail; preservar ID e procedência. | 22.895 nativos, 18.458 exportados, 4.437 fora do export. Separar documento inválido, duplicado, ausência e identidades ambíguas. As 1.500 reativações e IE têm decisões próprias. Excluir Base44. |
| Contatos e fiscal, EXETPS | Código de Cliente e chave da linha de origem. Grupo do mestre, Empresa do vínculo quando exigido. | Contatos canônicos e extensões do Cliente. Canal/valor, logradouro, complemento, bairro, cidade, UF, CEP, número comprovado. | 48.568 chaves únicas na origem, 48.134 com Cliente único e 434 sem vínculo único comprovado (recibo e4b5c762). O lote anterior conciliou 41.737 canais. Nos códigos já processados, dos 198 campos fora do lote, um repete valor sob outra chave e 197 passaram por validação canônica: zero aptos, 175 e-mails com formato inválido e 22 telefones com erro de texto (recibos dba4dca9 e 7b4c6055). O recorte de 17.722 campos produziu quatro canais válidos com lacuna comprovada no backup, no mesmo mestre ativo. O pacote privado 676870ba foi aplicado na HML pelo HD Externo: quatro canais em um mestre ativo do Grupo CPA, um evento de auditoria, checkpoint 73b87edd e revogação do acesso temporário comprovada (recibo ea22ab09). Preservar canais já conciliados e edições posteriores. ENDERECO é fiscal; ENDERECOCOBRANCA, COMENTARIO e STRINGLIVRE6 ficam preservados na origem. |
| Fornecedores, EXETPS | Código literal, documento e UUID conciliado no Grupo. | Mestre Fornecedor para código, nome, documento e contatos mapeados. | 1.061 no catálogo de origem; 789 mestres conciliados. Conferir recortes e não calcular elegibilidade por diferença. |
| Baixas históricas de Fornecedores, EMP03 | Chave nativa por evento, fornecedor vinculado por documento e nota de origem, Empresa comprovada. | Histórico com procedência, data, valor e vínculo do Fornecedor. | 12.621 na origem, 107 fora do recorte inicial, 2.410 exclusões do recorte restante e 10.104 no manifesto. Prévias e escrita dependem dos recibos da #626. |
| Produtos de Revenda, export histórico | Código literal, classe, unidade e Grupo. Vínculo Produto–Empresa quando comprovado. | produtos e produto_empresas. Descrição, unidade, classificação, grupo, setor e disponibilidade pelo contrato do destino. | 1.208 candidatos, 270 códigos comuns, 52 com descrição e unidade iguais. Zero novos aptos; falta mapa oficial de classe, escopo e IDs. |
| Obras e locais, ClientesObras e ajustes | CODIGOCLIENTE/ITEM/SEQUENCIA mais Empresa comprovada. | Vínculos de Obra e locais de entrega do Cliente conforme o contrato canônico, com endereço e finalidade comprovados. | 35.309 chaves de Obra sem duplicata, 35.225 com Cliente único e 84 sem vínculo único comprovado na origem. Dos 3.096 ajustes, zero coincidiram por Cliente/Item/Sequência; 1.536 têm candidato único por Cliente/Item e 1.560 não corresponderam (recibo e4b5c762). Falta confirmar a semântica da sequência e o vínculo de Empresa. |
| Preços vigentes, SCI e Base44 | SCI por tabela/classe/material. Base44 por ID nativo de tabela/produto. Destino exige escopo, unidade, vigência e vínculo de Produto. | tabelas_preco, itens e vínculos. Código literal, preço, data de vigência e identidade do item. | SCI tem seis cabeçalhos e 5.162 itens com cabeçalho e material únicos, sem repetição de Tabela/Material. Em 3.567 itens há relação nativa Grupo/Classe única na fonte pesquisada (recibo 1ce70069). Destino ainda exige ID do Produto, unidade, Empresa, situação e vigência. Base44: 500 itens no recorte, zero aptos. Confirmar procedência e escopo do literal 001. |
| Ajustes históricos de Preços | Chave nativa de evento, Produto, unidade e Empresa histórica comprovados. | Projeção de leitura histórica descrita abaixo. | Oito ajustes no manifesto, isolados de preço vigente e snapshots de Pedido. Aceite autenticado do contrato histórico pendente. |
| Compras, documentos fiscais e Pedidos, EMP01–05 | Chave nativa por documento/pedido e item, Empresa, Cliente ou Fornecedor comprovados. | Compras e fiscal conforme contrato documentado. Pedido, itens e snapshots de preço/endereço com origem e data comercial. | Pedidos amostrados 28/0/250 em EMP01/02/03; EMP04/05 sem linhas nas tabelas correspondentes. Confirmar cobertura, período, documento e itens. |
| Estoque e movimentos | Chave de evento e item da origem ainda a confirmar. Exigir Produto, unidade, Empresa e local. | Estoque/Movimento do contrato existente. Quantidade, unidade, tipo, motivo, data e referência do evento. | Contagem e semântica pendentes no acervo. Preservar registros sem mapa. Saldo inicial exige conciliação de movimentos e corte. |
| Contas a Receber, EMP01–05 | Chave por título/parcela e Empresa. Cruzar documento, Cliente, Pedido e modalidade. | Título e histórico de eventos por Empresa. Valor original, vencimento, recebimento, fonte e corte. | 141.963/7.901/238.790 duplicatas em EMP01/02/03 e 78.634 parcelas de cartão EMP03. EMP04/05 vazias no recorte. Na conferência EMP03, 66 dos 7.130 títulos sem baixa tiveram 317 eventos de retorno bancário vinculados pela chave composta. Falta conciliar ocorrência, sequência, estorno, relatório nativo e cartão antes de tratar qualquer evento como pagamento ou saldo. |
| Contas a Pagar, baixas e estornos | Título/parcela de Fornecedor, Empresa, evento literal e referência à baixa original no estorno. | Contrato financeiro oficial a confirmar para a carteira. Manter o histórico das 10.104 baixas em seu destino histórico próprio. | Export, contagens, destino operacional e saldo por Empresa/modalidade/corte sem recibo disponível. HD Externo localiza e exporta o relatório nativo de pagar separadamente. Nuvem cruza título, parcela, baixa, estorno e saldo antes de definir o lote. |
| Auditoria legada, pacote do acervo | Identidade de evento, data e Empresa a confirmar no leitor isolado. Preservar o identificador literal quando comprovado. | Inventário privado para preservação e consulta histórica. Destino de aplicação pendente. | Contagem de eventos e cobertura temporal pendentes. Após conferir tamanho e hash, separar eventos da origem de registros duplicados, variantes e artefatos de ferramenta. |
| Demais históricos e variantes | Chave nativa e variante do arquivo. Recebimento físico por caminho, bytes e SHA. | Inventário privado e proveniência até comprovar contrato, identidade e finalidade. | Os 1.857 caminhos inventariados cobrem as variantes arquivadas. Contagem por entidade e destino ainda em aberto nos recortes sem mapeamento. |

### Lotes prioritários — 07/12/2026

| Domínio / Empresa | Origem / extraído | Apto / ensaiado | Gravado em HML / conciliado | Saldo pendente e próxima ação |
| --- | --- | --- | --- | --- |
| Reativação de Clientes, Grupo CPA | Coorte de 1.500 | 1.500 no manifesto e no ensaio | 1.500 gravados e conferidos, recibo `e1f1ce39` | Zero a reaplicar. Falta aceite autenticado do formulário. |
| Locais fiscais inativos, R2 | 1.469 na coorte | 1.469 ensaiados e conciliados em clone | Zero neste lote | A escrita R2 foi autorizada no escopo já registrado. Os 1.469 aguardam proteção aceita e capacidade, com revalidação das pré-imagens. Fornecedores tem decisão própria. Prévia HML em leitura no checkpoint `9ea84aa4`: 1.469/1.469 pré-imagens e zero colisões. HD Externo confirma admissão da restauração `a6138c4f` ou capacidade para a rotina oficial. |
| Baixas históricas, CPA | 9.963 no manifesto `e9af1359` | 9.963 ensaiadas e conciliadas em clone | Zero | 9.963 aguardam pacote fixado, proteção vigente e decisões de acesso e escrita. |
| Baixas históricas, 3Z | 141 no mesmo manifesto | 141 ensaiadas e conciliadas em clone | Zero | 141 aguardam as mesmas condições. |

As contagens de Fornecedores nesta tabela são do manifesto por Empresa. A origem anterior à seleção continua no inventário acima. O recibo `977e8071` cobre retomada após 1.000, 9.104 novas na retomada, 11 lotes de auditoria e repetição sem novos registros. A conferência financeira se limita às tabelas presentes no snapshot.

### Situação dos lotes para publicação — 10/12/2026

| Domínio / Empresa | Origem e export | ERP e carga comprovada | Apto ou pendente |
| --- | --- | --- | --- |
| Clientes EXETPS / Grupo CPA | 22.895 códigos no export nativo; CSV inicial 18.458 | 17.472 mestres e 5.423 em revisão/histórico; 1.500 reativações aplicadas e conferidas | Zero reativações a reaplicar. HD Externo comprova os vínculos Cliente–Empresa na origem e entrega o manifesto privado do próximo delta. HML serve `6b3f0c10`; falta aceite autenticado da grade e da edição CADASTRAL nesse SHA. Versão servida não altera a conciliação do lote. |
| Endereços e contatos / Grupo CPA | 22.895 códigos com ENDERECO, 395 logradouros de cobrança; 48.568 chaves de contato | 41.737 canais conciliados no recorte anterior; quatro canais aplicados no delta de um mestre | 434 contatos sem Cliente único e 197 valores rejeitados no recorte validado. HD Externo comprova fonte CADASTRAL e preserva entrega, fiscal e cobrança. |
| Endereços fiscais R2 / Grupo CPA | 1.489 candidatos no recorte, 1.469 no manifesto | 1.469 pré-imagens verificadas, zero gravados | 1.469 ensaiados. HD Externo revalida pacote, proteção e destino atual; 20 exceções ficam separadas. |
| Fornecedores EXETPS / Grupo CPA | 1.061 na origem; 790 no CSV histórico | 789 mestres conciliados | Reconciliar diferenças por código/documento e escopo; HD Externo confirma delta elegível. |
| Baixas de Fornecedores / CPA e 3Z | 12.621 eventos na origem, 10.104 no manifesto: 9.963 CPA e 141 3Z | Zero gravados em HML | 10.104 ensaiados. HD Externo reconfirma vínculos, delta, proteção e decisões de acesso e escrita. |
| Revenda / Grupo CPA | 1.208 candidatos; 270 códigos comuns no recorte de comparação | 273 ativos conciliados no cadastro HML | Zero novos aptos. HD Externo comprova classe, unidade e escopo de Empresa; Nuvem resolve pelo ID oficial e preserva código literal. |
| Preços SCI e Base44 / Empresa a provar | SCI: 6 cabeçalhos e 5.162 itens; Base44: 500 itens no recorte | Carga e contagem real em HML sem recibo | Nuvem exige tabela, ID Produto/unidade, Empresa e vigência. Origem de `001` segue pendente; Base44 tem zero aptos no recorte. |
| Obras / Empresa a provar | 35.309 chaves e 3.096 ajustes na origem | Sem contagem real de carga ou aceite em HML | 35.225 obras com Cliente único, 84 ambíguas e zero ajustes coincidentes pela chave completa. HD Externo confirma Empresa e sequência. |
| Estoque e transferências / corte e Empresa a provar | 1.473 linhas de saldo e quatro eventos EMP03 identificados no recorte | Sem carga conciliada nesse recorte | HD Externo demonstra Produto, unidade, local e pontas. Nuvem concilia saldo e eventos separadamente. |
| Pedidos / EMP01–05 | Amostra nativa: 28/0/250 em EMP01/02/03; EMP04/05 sem linhas nas tabelas do recorte | Existentes, gravados e conciliados no ERP a comprovar por documento e corte | HD Externo comprova cobertura, Empresa, chave de pedido e itens. Nuvem compara por chave e preserva snapshots. |
| Compras / EMP01–05 | Total e export por documento/item pendentes | Existentes, gravados e conciliados a comprovar | HD Externo comprova origem, corte, Empresa e chave do documento. Nuvem valida vínculos oficiais de Fornecedor, Produto e unidade. |
| Fiscal / EMP01–05 | Total e export por documento/item pendentes | Existentes, gravados e conciliados a comprovar | HD Externo confirma documento fiscal, Empresa, situação e corte. Nuvem mapeia evento/documento e vínculo auditado antes da prévia. |
| Contas a Receber / EMP01–05 | 141.963 / 7.901 / 238.790 duplicatas em EMP01/02/03 e 78.634 parcelas de cartão EMP03; EMP04/05 sem linhas no recorte | Sem saldo conciliado ou lote de carteira confirmado | HD Externo restabelece o leitor isolado SCI (VirtualBox parado no recibo de 11/12) e entrega relatório nativo por Empresa, modalidade e corte. Nuvem concilia título, parcela, baixa e estorno. |
| Contas a Pagar / Empresa a provar | Export nativo e contagens pendentes | Sem recibo de gravação e conciliação da carteira | HD Externo localiza relatório de pagar. Nuvem mantém baixas históricas de Fornecedores no destino histórico próprio. |
| Demais históricos e variantes | Inventário de 1.857 caminhos, com 14 objetos conferidos no recorte HD/Drive | Carga por entidade sem recibo | HD Externo preserva fontes. Nuvem vincula contrato e escopo à medida que cada origem for comprovada. |

Valores sem recibo são pendências de evidência. A carga e o aceite autenticado têm recibos próprios. Os passos detalhados e as exceções seguem na fila operacional abaixo e no [HANDOFF](HANDOFF_ATUAL.md).

**SCI — Executor do HD (11/12).** O par EMP03 de 8.301.314.048 bytes tem recibo SHA-256. A VM descartável com 2 vCPUs parou em `DXE_AP` com vídeo 0×0 inclusive após o teste com x2APIC e VBoxSVGA. As alternativas locais ainda não comprovaram leitura do catálogo SQL. Próximo do HD: disponibilizar leitor Windows isolado funcional sobre cópia verificada ou obter exportação nativa autorizada por Empresa, modalidade e corte. O recebimento do acervo continua registrado separadamente de extração, conciliação e carga. [Recibo do HD](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7621542711)

### Próxima carga real com chaves comprovadas

**R2 fiscal, Grupo CPA.** Manifesto `9e310bb0`, executor `6241d9ce` e decisão própria `2c03e560`. A prévia conciliou 1.469/1.469 mestres, zero colisões e zero gravados. O clone provou retomada após um commit, reexecução sem escrita e reversão com auditoria. Priorizar a atualização dessa prévia, com os mesmos IDs, pré-imagens, operador e destino. O HD Externo mede folga e revalida a proteção vinculada ao R2 antes de abrir a janela. A medição de staging de Preços não libera essa operação. As 20 exceções continuam fora do manifesto. Usar somente a finalidade FISCAL inativa, com comprovante de carga e eventual reversão vinculados ao manifesto.

**Retomada em `6b3f0c10` (11/12).** O recibo de publicação confirma API/web e proteção `e2f65735` para a troca de runtime. O próximo passo de R2 é uma prévia somente leitura do manifesto `9e310bb0` contra o destino vigente. HD Externo registra o SHA, as 1.469 pré-imagens, as colisões e a proteção e folga específicas de R2. Até esse recibo, a última prévia conciliada segue como referência histórica. [Recibo de runtime](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7619436093).

**Prévia R2 no destino vigente.** O HD Externo executa a ponte READ ONLY vinculada a `3e7ce19f` e o verificador de pré-imagens `a3f162c1`. O recibo deve registrar o SHA servido, 38/38 tabelas equivalentes, 17.472 mestres, 1.469/1.469 pré-imagens iguais, zero colisões, zero checkpoints ou auditorias de aplicação e ACL fechada. Reconferir os hashes privados da abertura, carga e fechamento. Medir folga no filesystem do Docker no momento da operação e considerar WAL e temporários acima da reserva de 20 GiB. A proteção `0940a570` está na fila da troca de API/web. Se a prévia divergir, registrar a diferença antes de qualquer abertura. Reversão depende do recibo de aplicação e da decisão própria.

**Próximo recorte independente.** O histórico de Fornecedores tem 9.963 eventos CPA e 141 3Z com vínculos oficiais conciliados para o manifesto `e9af1359`, sem gravação em HML. A Nuvem prepara revisão do delta e o HD Externo confirma delta renderizado, ator e proteção; histórico sem efeito em saldo, títulos ou pagamento.

### Cobertura do export de Clientes

O CSV histórico abrange 18.458 dos 22.895 códigos nativos. Entre os 4.437 fora daquele CSV, os rótulos nativos eram 4.276 Ativo, 159 Potencial e 2 Inativo. Eram 4.414 sem documento estruturalmente válido. Dos 23 com documento válido, 22 participam de repetições envolvendo oito documentos distintos. O filtro que produziu o CSV histórico permanece sem prova. [Confronto da população original](OPERACAO_DEV_VPS.md#delta-de-enriquecimento-e-destino-efetivo-2026-11-11).

O export nativo posterior `ae900bee` cobre os 22.895 códigos. A comparação por código literal no Grupo reconciliou 17.472 aos mestres e 5.423 à revisão/histórico, sem sobreposição nem código faltante nesse corte. O export `32de10ea` também confirmou 22.895 códigos, com ENDERECO preenchido e 395 logradouros de cobrança, sem campo CADASTRAL explícito. Para preparar novo delta útil, HD Externo verifica chaves privadas e finalidade nativa. Nuvem preserva a separação entre mestre e histórico e exclui os códigos já processados.

### Próximo lote de Clientes

A coorte de 1.500 já foi gravada e fica fora de reexecuções operacionais. O aceite autenticado da grade e do formulário no SHA efetivamente servido é a próxima tarefa da coorte. O recibo da publicação em HML identifica `6b3f0c10`. [Publicação confirmada pelo HD](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7619436093). A Nuvem demonstrou em PostgreSQL 16 descartável aplicação, retomada, repetição com zero novas inserções e reversão de 5.001 mestres sintéticos em 11 lotes. Para preparar o próximo delta real, o HD Externo entrega um manifesto privado com chave literal, Empresa comprovada, finalidade e corte. A Nuvem compara com a origem já registrada no destino, separa os ambíguos e testa o lote elegível antes da decisão de escrita.

Endereço CADASTRAL usa o detalhe e o formulário oficiais de Cliente. O lote preserva as finalidades fiscal, cobrança e entrega. O ensaio em `117b6ac0` confirmou que a edição cadastral pode ser relida e que o reenvio preserva a edição posterior. A origem do complemento real ainda precisa de prova no SCI. R2 preserva manifesto, proteção e recibo próprios.

### Datas da carteira SCI — 08/12/2026

Movimento, vencimento e baixa usam a data civil obtida somando os dias da origem a `1800-12-28`, conforme o SQL nativo registrado em `e9b974a9`. Para baixa, zero representa ausência de data. Preservar o valor original para auditoria, sem inferir Empresa pelo nome da base. HD Externo deve conferir amostras e totais com o relatório nativo no mesmo corte por Empresa e modalidade antes de liberar qualquer carga.

### Contrato mínimo do recibo da carteira SCI — 08/12/2026

| Registro | Campos e regra de conciliação |
| --- | --- |
| Cabeçalho do relatório | Empresa comprovada na origem, data de corte inclusiva, modalidade, filtros aplicados e identificação do relatório/export. Reproduzir o mesmo recorte no destino. |
| Título e parcela | Identificador literal de origem, parcela, documento, chave do Cliente, datas de movimento e vencimento, valor original e saldo no corte. Resolver Cliente pelo ID canônico no escopo autorizado. Vincular Pedido quando comprovado. Manter chaves ambíguas na conciliação privada. |
| Baixa e estorno | Identificador do evento, referência à parcela e à baixa original em caso de estorno, tipo, data efetiva e valor. Manter remessa, retorno bancário e comprovante da operadora como referências de conciliação da modalidade. Repetições do mesmo evento entram uma vez. |
| Totais por Empresa, modalidade e corte | Conferir quantidade de títulos e parcelas, valor original, baixas, estornos e saldo. Registrar ajustes separadamente quando comprovados pelo relatório. Explicar divergências e informar quantidades conciliadas, ambíguas e pendentes. Manter valores e registros individuais no canal privado. |

O HD Externo gera o recibo a partir do SCI isolado. O Codex prepara a prévia a partir do relatório e dos eventos conciliados. Uma parcela exibida em mais de uma exportação deve ser vinculada à mesma obrigação quando houver prova de identidade. A carga fica pendente até a conciliação das diferenças e a decisão de escrita aplicável.

### Fechamento do corte SCI antes da prévia

O HD Externo entrega os relatórios de Receber e Pagar em recortes separados, com Empresa, modalidade, corte inclusivo e filtros declarados. A Nuvem confere as parcelas e os eventos uma vez por chave nativa, preservando a referência da baixa original no estorno. Valores em dinheiro são conciliados em centavos. Quando a modalidade usa a regra saldo = principal − baixas + estornos, comparar a soma calculada com o saldo do relatório. Registrar descontos, juros e outros ajustes em linhas próprias, conforme o efeito comprovado na origem. Um ajuste sem classificação fica pendente. Informar a diferença por Empresa e modalidade, inclusive quando o relatório e o destino usam filtros distintos. A publicação no GitHub recebe apenas contagens e situação da conciliação.

### Contraprova sintética da prévia SCI — 10/12/2026

Corte inclusivo em 30/11/2026. Todas as chaves, empresas e quantias abaixo são sintéticas. As quantias estão em centavos.

| Empresa fictícia | Modalidade | Parcela | Principal | Baixas até o corte | Estornos até o corte | Saldo calculado | Saldo relatório | Diferença |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A | Boleto | 0007/01 | 10000 | 4000 | 1000 | 7000 | 7000 | 0 |
| A | Cartão | 0008/01 | 8000 | 2500 | 0 | 5500 | 5400 | 100 |
| B | Boleto | 0007/01 | 6000 | 6000 | 0 | 0 | 0 | 0 |

A mesma chave literal em outra empresa representa outra obrigação. Uma segunda linha de export com o mesmo evento de baixa de 4000 em A/Boleto conta uma vez somente depois de confirmar a identidade. O estorno de 1000 referencia essa baixa. Uma baixa de 700 lançada em 01/12 fica fora do corte. A diferença de 100 em A/Cartão fica pendente até existir ajuste comprovado na fonte. As duas linhas conciliadas são elegíveis apenas no ensaio de cálculo.

O extrator do HD Externo entrega o relatório real por empresa, modalidade e corte pelo canal privado. A prévia real compara a origem com títulos, parcelas e eventos já gravados pelas chaves canônicas e informa contagens de conciliados, já existentes, divergentes e pendentes. O GitHub recebe essas contagens e a situação, sem valores privados.

### Conciliação de Clientes — 08/12/2026

- **Identidade EXETPS:** os 22.895 códigos literais do export `ae900bee` foram localizados no mesmo Grupo, com 17.472 em mestres ativos e 5.423 na fila de revisão/histórico, sem sobreposição. Preservar os zeros à esquerda e evitar reaplicar as duas populações. A promoção da fila, os vínculos Cliente–Empresa e a finalidade cadastral dependem de prova nativa. [Recibo](HANDOFF_ATUAL.md).
- **E-mail:** no recorte de 3.795, 3.790 já conciliados e cinco rejeitados no valor pelo validador da versão servida `1936c057`. Zero aptos. O HD Externo deve comprovar a correção na origem e repetir a validação antes de propor um delta. Preservar a fila anterior de 197 rejeições, com chaves distintas. [Recibo](HANDOFF_ATUAL.md).

### Recibos de origem e de ensaio

- O recibo inicial `197c87f9` conciliou 20 caminhos MDF/LDF acima de 256 MiB e apontou seis variantes distintas. O recibo posterior no HANDOFF fecha o saldo desses seis objetos por pacotes e diferencial verificados: 1.073.689.781 bytes transferidos HD → VPS, zero objetos sem cobertura nesse recorte. Não é inventário integral nem prova de abertura SQL. EMP03 permanece representada por diferencial na VPS; a cópia de trabalho no HD foi relida por SHA-256.

- Clientes EXETPS: binário `5244d0cc` ensaiado nos 1.500 registros do manifesto `93a8f8dc`. Aplicação, retomada, repetição, auditoria, reversão e proteção de edição posterior passaram no clone. O lote foi aplicado na HML `1936c057` com três checkpoints e 1.500 auditorias; leitura pós-carga confirmada no recibo `e1f1ce39`. Não reaplicar. Aceite de grade e formulário no navegador continua separado.
- EMP03: o pacote de 1.091.300.460 bytes chegou à VPS privada com SHA-256 igual à origem. MDF e LDF somam 8,3 GB extraídos. A leitura da variante existente e a recepção do pacote são evidências distintas. Os recibos dos quatro pares no HD representam duas variantes e nenhum SHA-256 corresponde ao par de trabalho de Obras na VPS. O par da VPS permanece preservado e referenciado pelo leitor. Carteira de Clientes continua pendente de export do SCI por Empresa e corte. Transferência de EMP01 iniciada, com recibo final a confirmar.
- Auditoria, TEMP e TIDDF permanecem no inventário, com contagem de registros, chave, escopo e destino canônico pendentes. Instaladores, ferramentas e variantes brutas ficam no inventário físico do HD. Vendedores e condições comerciais exigem ID canônico e equivalência comprovada antes de qualquer vínculo.

### Fila de execução por domínio e empresa — 04/12/2026

A tabela acima mantém chaves, contratos e inventário. Abaixo está o estágio comprovado para execução. EMP01–05 identificam a origem. A correspondência com CPA ou 3Z exige vínculo oficial demonstrado. Os recibos usam etapas cumulativas quando há prova: conferência no HD, recebimento na VPS privada, extração, conciliação em clone, carga HML e aceite. Campo sem recibo permanece pendente.

| Domínio e escopo | Responsável pela próxima ação | Estágio e prova | Bloqueio e próxima ação |
| --- | --- | --- | --- |
| Clientes, Grupo e vínculos por Empresa | HD Externo | Manifesto `93a8f8dc` aplicado em HML `1936c057` com runtime `5244d0cc`, executor `8567b877` e proteção `9ee3363d`. Três commits de 500, 1.500 auditorias e três checkpoints. Leitura pós-carga com RLS confirmou os 1.500 IDs em Grupo CPA, CPA e 3Z (`e1f1ce39`). Total de 17.472 ativos, zero inativos. | O repositório compilado confirmou busca por código e duas páginas distintas nos três contextos. No seletor operacional, CPA e 3Z retornaram zero elegíveis e a leitura estrutural confirmou zero vínculos. HD Externo deve comprovar vínculos Cliente–Empresa na origem e preparar prévia separada. Confirmar grade e seletor separadamente com login e filtros equivalentes. A inicialização do navegador retornou erro 3. O lote já está aplicado. [Recibo](HANDOFF_ATUAL.md#clientes--1500-reativados-e-conciliados-na-hml-04122026). |
| Contatos de Clientes | HD Externo | EXETPS: 48.568 chaves, 434 sem Cliente único. Lote anterior com 41.737 canais conciliados. Quatro canais de um mestre ativo do Grupo CPA aplicados em HML (`ea22ab09`) e reconferidos no clone restaurado de `15d69ea3` (`59e9f71f`). O outro recorte tem 197 rejeições confirmadas: 175 e-mails e 22 telefones. | Buscar correção comprovada na origem ou outro recorte. Comparar chaves nativas com IDs e canais atuais por Grupo e vínculo de Empresa. Segregar rejeições e excluir os canais já conciliados ao preparar o próximo delta. |
| Endereço fiscal de Clientes, EXETPS | HD Externo | 22.895 códigos nativos extraídos e conferidos no HD. Na amostra de 30 contra `f450a827`, 17 locais fiscais inativos coincidem, 11 códigos seguem na fila de revisão e dois mestres sem local fiscal estão no pacote privado `055ecff3`. [Recibo](HANDOFF_ATUAL.md#endereço-fiscal--retomada-somente-leitura-pela-pr-641-05122026). | Pré-imagens dos 34 campos conferidas em leitura na HML (2/2), sem local ou finalidade fiscal visível no recorte. Ensaio sintético de endereço incompleto com finalidade FISCAL aprovado em `6e7caa50`. Clone restaurado comprovado em `392b5bf2`: duas criações inativas, zero duplicatas, duas reversões e zero escritas ao repetir a reversão. Próximo do HD Externo: fixar manifesto e delta para HML, revalidar prévia e proteção do destino e solicitar aprovação específica. Cópia externa do backup mais recente conferida por SHA e tamanho em `edcd9246`; cobertura do estado vigente ainda pendente. Os dois candidatos não coincidem com os planos históricos de 10.871 e 5.000 por Grupo/ID mestre ou Grupo/código literal (`485ccde8`). O gerador original reproduziu todas as 15.871 chaves dos dois planos mantendo o código literal. As duas chaves definitivas não colidiram no clone restaurado (`9e3c0c12`). Aplicação, reexecução e reversão com as chaves definitivas passaram no clone (`6babc9e4`). A leitura ao vivo encontrou zero colisões em locais. O papel efetivo ainda não permite verificar o registro de importação na HML. Abertura e fechamento privados fixados ao destino HML e com SHA conferível em `e2d799c1`; ambos recusaram o clone. Prévia autorizada em `0a75d565` confirmou zero colisões no registro e nos locais, e 38/38 tabelas equivalentes ao backup. API em serviço `1936c057` e permissões explícitas verificadas em leitura; dossiê privado de revisão `73d7f2c6` vinculou proposta, abertura, fechamento e backup (`535465ec`). Diário de recuperação passou 4/4 em simulação (`b007b174`) e o fechamento após interrupção restaurou a ACL no clone PostgreSQL (`9f560381`). Executor integrado passou no clone com interrupção após o primeiro commit: fechamento recuperado, retomada de uma linha e criação da outra, replay sem duplicatas e reversão das duas (`a3097315`). Prévia unificada aprovada em leitura (`42d8ac79`). O worker HML separado recusou três decisões inválidas antes de conectar (`dfc20b13`). Supervisor R2 e worker de teste passaram no clone PostgreSQL com trava exclusiva, retomada após interrupção, reexecução sem duplicar e ACL restaurada (`4e0cf779`). Próximo do HD Externo: fixar adaptador operacional e recibo para HML, revalidar destino e proteção e apresentar decisão específica. A abertura deve conferir colisão no registro com visibilidade integral antes de conceder acesso. Nuvem verificou 11/11 testes sintéticos de backup e cópia externa. Nenhuma carga na HML. Número e país seguem sem prova. |
| Lote de locais fiscais inativos de Clientes, EXETPS | HD Externo | Dos 1.489 candidatos, 20 em revisão (1 UF, 17 logradouros e 2 bairros). Prévia em HML com 1.469/1.469 mestres e zero colisões. Manifesto definitivo `9e310bb0` em clone nativo: 1.469 criações auditadas, 1.469 reexecuções sem escrita, 1.469 reversões auditadas e repetição sem escrita. Ator restrito recusado e ACL restaurada. Backup fresco `b5d56cfc` restaurado, 38/38 tabelas equivalentes e cópia no HD conferida por tamanho e SHA-256. [Recibo](HANDOFF_ATUAL.md). | 0 gravados em HML. Recuperação da janela após interrupção comprovada em clone com variantes próprias de SQL (`429d19af`). Pacote operacional privado `cc933f05` vinculado a manifesto, janela, proteção, destino e operador, com 27/27 testes offline (`042b5164`). Ensaio integrado R2 `6241d9ce` concluído em clone (`1819dc6ad`): trava exclusiva, recuperação de fechamento após um commit, retomada 1 + 1.468 criações e 1.469 auditorias, repetição sem escrita e permissões restauradas. 28/28 testes offline. Backup `3e7ce19f` reconferido ao vivo, 38/38 tabelas. Pacote R2 recebido na área privada de revisão, 10/10 arquivos conferidos (`7f6fca09`). Das 20 exceções, 19 passaram em revisão com ajuste apenas de espaços e aguardam decisão própria; 1 UF ainda requer fonte fiscal (`3071a8f1`). Aplicação autorizada por Vinícius para `9e310bb0`/`6241d9ce` somente na HML (`2c03e560`); bloqueada por folga abaixo de 20 GiB. HD Externo deve obter capacidade e reconferir pacote, destino, SHA da API, backup `3e7ce19f`, pré-imagens e folga antes de abrir a janela. Reutilizar a mesma autorização para o mesmo escopo. Escopo exclusivo de criação fiscal inativa, separado do R3, de CADASTRAL e de entrega. |
| Endereço cadastral de Clientes | HD Externo | Importação, edição e releitura passaram em ensaio sintético da [PR #643](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/643). Clone `acb0e13b` reconstruído e tar `61174c77` reconferido no HD. Entrada direta em CPA passou com login, zero listagens antes do clique, busca por código e duas páginas distintas. Composição local #640 + #643 sobre `92f221d1`: 42/42 testes de sessão/interface e 9/9 em PostgreSQL 16 isolado, com edição cadastral e preservação após reimportação. [Recibo da composição](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7485714898). | O [ensaio autenticado sintético](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7551073222) comprovou leitura e edição do endereço CADASTRAL pelo formulário oficial e separação das quatro finalidades. O HD Externo deve repetir o roteiro no SHA servido e localizar a fonte real com finalidade CADASTRAL e chave de Cliente comprovadas. |
| Fornecedores, Grupo CPA | HD Externo | Recibo `c19777df`: dos 1.061 registros, 790 pertencem ao export candidato e 271 ao histórico separado. Dos 790, 789 correspondem aos mestres do manifesto `4905483e` e uma linha corresponde à exclusão registrada. Zero novo delta neste universo. | Revisar apenas novos insumos documentados. Os 271 históricos permanecem com a origem e as baixas da PR #626 seguem na linha própria. |
| Baixas de Fornecedores, EMP03, duas Empresas do manifesto | HD Externo | Manifesto `e9af1359` relido na VPS e vínculos revalidados em HML somente leitura (`d56f5d97`): 9.963 + 141 eventos, 128/128 e 8/8 vínculos, 789 fornecedores preservados e tabela de histórico ausente. IDs oficiais confirmados em somente leitura: CPA 9.963 e 3Z 141. Verificador vinculado a manifesto, destino, Grupo e ator passou 14/14 e recusou rótulos no lugar dos IDs (`21c5e972`). Ensaio integrado sintético de volume em PostgreSQL 16 sob trava real (`59b31886`): recuperação após 1.000, 10.104 eventos conciliados e 11 auditorias, replay sem escrita e acesso temporário encerrado. Chave de armazenamento conferida no manifesto real, zero colisões entre Empresas. Deltas candidatos recuperados (`c5905e81`): criação `2670a27e`, abertura `fd5857eb` e fechamento `6492b97a`. Variantes com destino de clone comprovaram RLS forçada, permissões por coluna e fechamento repetível, sem criar histórico. Falta vincular os hashes à ponte operacional, à comparação de acesso #642, ao supervisor e à proteção atual, com recuperação após falha e decisões específicas de acesso e escrita. Comparação e restauração da seção de acesso passaram 11/11 em teste offline (`98ef0f82`). No clone, RLS impediu a leitura do perfil pelo operador restrito antes de qualquer UPDATE. A prévia HML confirmou RLS forçada em `profiles`, sem política UPDATE/ALL nem login restrito com leitura e atualização de `permissoes`. Acesso dedicado passou em clone (`3612e448`): chamador sem acesso direto a profiles, função limitada a perfil/Grupo, RLS forçada, recusa de atualização direta e modo divergente, seção irmã preservada e objetos temporários removidos. Ensaio integrado sintético (`cb2040a7`): função #642 vinculada ao manifesto; interrupção após 1.000, fechamento recuperado sem escrita, 10.104 eventos em 11 auditorias e repetição sem escrita nem abertura. Delta de acesso vinculado à HML em revisão `0d38d350` (`94b422c8`): prévia `7f532713`, aplicação `af1fc0da`, limpeza `5a3c701a`. Variantes de clone recusaram UPDATE direto, impediram limpeza antes do fechamento e removeram objetos temporários. Em Linux, o helper da credencial temporária passou em recuperação entre processos sob trava e bloqueou retirada antes do fechamento simulado (`a4ee7b6d`). Integração da credencial ao supervisor passou em teste Linux com banco simulado (`2600896d`): recuperação sem carga, preservação do arquivo e recibo quando a prova de fechamento falha e retirada só após sucesso. Recuperação confirmada em PostgreSQL isolado com dados sintéticos após abertura e após revogação parcial (`01f79091`, `1b43869f`): retomada sem reabrir login, zero sessões e eventos, credencial retirada após comprovar fechamento. Em clone Windows R7 restaurado, variantes dos SQLs de acesso comprovaram restauração da seção, recusa de credencial antiga após NOLOGIN e remoção dos objetos temporários (`e904b23a`). Clone R8 (`791eb53f`) comprovou fechamento repetível da tabela antes da restauração do perfil e revogação da credencial; zero baixas gravadas. Clone R9 (`730ce431`): interrupção do processo filho após commit e recibo durável de fechamento da tabela. O supervisor conferiu o recibo e a ACL, repetiu o fechamento sem reabrir, restaurou a seção, revogou a credencial e removeu os objetos temporários. Zero baixas. Clone R10 (`ccdbb5a7`): outro processo recuperou a credencial protegida no HD, conferiu ACL/RLS, restaurou o perfil, removeu os objetos temporários e só então retirou a credencial. O supervisor de ensaio permaneceu ativo e forneceu a credencial administrativa do clone. Clone R11 (`d5fac585`): duas interrupções, recuperação das credenciais protegidas sem senha herdada, fechamento idempotente e hash agregado das permissões preservado. Zero baixas; controlador de ensaio permaneceu ativo. Componente Linux e credencial durável passaram em PostgreSQL 17 sintético isolado (`74413ad1`): duas interrupções, recuperação sem reabrir login, retirada após limpeza, RLS forçada e zero eventos. Backup `3e7ce19f` restaurado em PostgreSQL 17 Linux isolado (`0cc05588`): 17.472 Clientes, 789 Fornecedores, RLS forçada em perfis e tabela histórica ausente. Clone Linux restaurado (`296cfba9`): SQLs #642 vinculados ao destino de teste, interrupção após fechamento da tabela, retomada sem nova escrita, permissões restauradas e objetos temporários removidos. Zero baixas. Próximo do HD Externo: reunir autenticação por credencial durável, recibo e execução da carga no clone, revalidar o backup atual e encaminhar decisões específicas de acesso e escrita. Fixar proteção e folga e encaminhar decisões separadas de acesso e escrita. `e9af1359`: 9.963 e 141 em clone com aplicação, repetição e reversão; HML em leitura, zero existentes. Leitura estrutural `cc9dac3b` confirmou 128/128 e 8/8 vínculos oficiais. A prévia atual vinculada ao ator e destino em `1936c057` confirmou 9.963 + 141 pendentes, zero existentes e zero escritas (`e5d20fe0`). Modelo de abertura `b4ff647c` conferido. Delta privado renderizado `20f7f96f` ainda não localizado na VPS. [Recibo da PR #626](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/626#issuecomment-7388970767). | Recuperar o delta renderizado pelo canal privado e registrar seu SHA-256 integral, conferir ator, papel efetivo e identidade do destino e vincular proteção restaurada vigente a esta operação. A proteção pós-reativação `f450a827` conferiu 38/38 tabelas da HML no recibo `fbc15ef3`. O tar de ensaio `7b7e850c` passou na conferência SHA-256 na Nuvem. A prévia de leitura está concluída. O delta renderizado integra a decisão de escrita. A aplicação exige aprovação do executor, manifesto e delta exatos. Uma reversão exige decisão própria vinculada ao recibo da aplicação. Histórico sem efeito em saldo ou pagamento. A PR #642 (`3f76444f`) passou em ensaio sintético de RBAC com papel restrito. HD Externo deve repetir com o papel efetivo no clone restaurado antes da decisão de escrita. |
| Revenda, Grupo e vínculos por Empresa | HD Externo | 273 Produtos conciliados e ativos em HML. Dos 1.208 candidatos do export `44412eb3`, 270 códigos coincidem e 52 também coincidem em unidade e descrição. A revisão `08d46d20` tem 37 classes pendentes e zero autorizadas. | Obter evidência oficial de classe, Grupo, Setor e vínculo Produto–Empresa. Zero novos elegíveis no último recibo. Nuvem prepara o delta depois da conciliação desses vínculos. |
| Obras e ajustes por Empresa | HD Externo | 35.309 chaves de Obra, 84 sem Cliente único na origem. Dos 3.096 ajustes (`e4b5c762`), zero cruzam a chave completa, 1.536 têm candidato único só por Cliente/Item, e 1.560 não têm esse cruzamento. | Confirmar finalidade, Empresa e semântica da sequência na fonte. Manter os cruzamentos parciais pendentes. Nuvem revisa o delta depois do vínculo comprovado. |
| Locais de entrega de Clientes, recorte já criado em clone | HD Externo | Plano `af4003dc`, mapa `e4595fa5` e recibo `3de1a928`: 117 locais únicos e inativos na pós-imagem. A revisão dirigida `0581c860` encontrou nove eventos candidatos para oito locais, sem número ou país explícitos. | Obter documento ou export nativo de entrega com número separado e chave verificável. Cruzar UUID e pós-imagem com o estado atual e preservar edições posteriores. Manter os 117 inativos enquanto o complemento não estiver comprovado. |
| Preços SCI/Base44 por tabela e Empresa | Nuvem | SCI: seis cabeçalhos e 5.162 itens únicos por Tabela/Material. Desses, 3.567 têm Grupo/Classe único comprovado. Os 1.595 restantes aguardam essa evidência na fonte. Oito ajustes têm manifesto próprio. Base44: 500 itens e zero aptos. | O HD Externo comprova o escopo da Empresa, a situação e a vigência na origem. A Nuvem cruza material com ID oficial de Produto, unidade e vínculo Produto–Empresa antes de emitir a prévia. Preservar o literal `001` e manter procedência e vínculo pendentes até comprovação. |
| Saldos de Estoque de Revenda | HD Externo | `SALDOS-REVENDA-001`: 1.473 linhas, 316 com correspondência por código em 270 Produtos, 1.157 sem correspondência. Das 316, 224 são ocorrências únicas e 92 são repetidas, sendo 84 com saldo divergente. Zero aptos. [Recibo](HANDOFF_ATUAL.md#revenda--ocorrências-repetidas-separadas-05122026). | Priorizar o relatório nativo das 224 por Empresa, unidade, local e corte. A [migração 041](../server/migrations/041_produto_empresas_operacao.sql) define o vínculo ativo e habilitado para Produto compartilhado, com Empresa ativa do mesmo Grupo e unidade canônica compatível. A tabela está ausente no schema HML conferido. Nuvem conferiu os pacotes de clone `77403099` e `56bd6690`: ambos contêm o repositório compilado que consulta `produto_empresas`, e nenhum tar inclui o SQL 041. A presença do código no pacote não prepara o schema. Nuvem, base `ad0c24a2`: 2/2 no ensaio da migração 041 em PostgreSQL 16 descartável, incluindo o fluxo Produto de Grupo → Empresa → Orçamento → Pedido, sob RLS. A lista privada das 224 linhas está conferida no HD e na VPS. Falta cruzá-la com os relatórios nativos. O HD Externo confirmou a chave única `empresas(id, group_id)` na HML e ensaiou a 041 com rollback no clone restaurado (`2a0eb977`). A contraprova `428d6392` validou bloqueio restrito com o papel efetivo. Falta validar a política candidata com POST autenticado no tar exato. |
| Transferências de Estoque, EMP03 | HD Externo | Revalidação em `85cc927a7`: 10/10 testes de movimentos, saldo absoluto, escopo e vínculo de pontas. Nuvem, `82d6bd18`: 21/21 testes sintéticos da política de movimentos e disponibilidade. Confirmados replay por origem, escopo, distinção entre saldo absoluto e delta e recusa de unidade sem conversão comprovada.  `TRANSFERENCIAS-EMP03-001`: quatro chaves, oito códigos de Produto, uma entrada e uma saída conciliadas em eventos distintos. Zero eventos com as duas pontas. [Recibo](HANDOFF_ATUAL.md#transferências-emp03--fonte-candidata-de-origem-e-destino-05122026). | O relatório SCI associa `ESTOQUEORIGEM` e `ESTOQUEDESTINO` a `Empresas.CODIGOEMPRESA` no cabeçalho EXETPS (`96f44b18`). Para os quatro eventos EMP03, o HD Externo ainda precisa comprovar a ponte entre `NRLANCAMENTO` e `NUMEROTI` no leitor isolado e identificar os locais das duas pontas. Consulta privada de `AuditoriaSistema` validada no ScriptDom (`600cd2f3`), pendente de execução pelo HD Externo em leitor isolado com as três bases de trabalho em somente leitura. O formulário atual cria `TransferenciaFilial` e movimentos operacionais. O destino do histórico ainda precisa ser definido e validado sem alterar saldo atual. Validar Produto, data, quantidade e unidade antes do pareamento. Manter eventos separados do saldo no corte. |
| Compras, fiscal e Pedidos, EMP01–05 | Nuvem | Recortes de origem no inventário acima. | Resolver documento, Empresa, item e vínculos oficiais; conciliar por documento e corte. |
| Contas a Receber, EMP01–05 | HD Externo | Contagens de origem inventariadas; `finance-temp.tar.gz` cobre MDF/LDF de TID_TEMP, com variante distinta preservada. Nuvem, `69c1cffc`: 20/20 testes sintéticos de títulos e API passaram, incluindo reexecução de baixa, preservação do histórico no estorno, identidade por parcela e isolamento por Empresa. | Obter relatório nativo de Clientes por Empresa, modalidade e corte. CTARECEB.exe comprova a conversão nativa de movimento/vencimento/baixa a partir de 1800-12-28 (`e9b974a9`); baixa zero não é data de pagamento. A faixa de movimento da EMP03 termina em 2026-08-19, o que não define um corte aceito nem prova saldo. Em EMP03, conciliar separadamente 7.130 títulos sem baixa e 367 parcelas de cartão sem baixa. Boleto exige chave de remessa/retorno do banco e período. Cartão exige comprovante de operadora e liame com Empresa e parcela. Conciliar eventos, estornos e saldo antes de liberar lote. |
| EMP03 — variante de trabalho de Obras na VPS | HD Externo | Par de 8.301.314.048 bytes arquivado no HD, com SHA-256 de ambos os arquivos conferido por leitura integral. O contêiner encerrado de Obras ainda referencia o diretório da VPS. [Recibo](HANDOFF_ATUAL.md#hd-externo--variante-emp03-arquivada-e-conferida-04122026). | Validar abertura em cópia de trabalho no leitor isolado e comprovar ausência de dependência do contêiner antes de qualquer retirada. A cópia original e a montagem seguem preservadas. Zero bytes liberados na VPS. |
| Tars físicos históricos PostgreSQL 16 | HD Externo | Dois tars da VPS arquivados no HD e conferidos por SHA-256: 349.614.080 e 349.552.640 bytes. Ambos abriram isoladamente. No controle de cinco bancos e 122 tabelas, 121 contagens coincidiram. Uma tabela histórica tem 500 linhas no corte `26dd7e5c` e 200 no `9660c0f4`, com os 200 IDs e horários confirmados no maior. [Recibo](HANDOFF_ATUAL.md#hd-externo--controles-dos-cortes-históricos-pg16-04122026). | Preservar ambos os cortes, apurar a divergência e preservar a imagem PostgreSQL 16.15 referenciada no procedimento de recuperação. Mesmo se os três arquivos liberassem 865.280.000 bytes, faltariam 507.540.550 bytes para o backup novo na medição registrada. [Dependências e folga](HANDOFF_ATUAL.md#hd-externo--collation-de-origem-e-dependência-de-recuperação-04122026). PGDATA ativo fora do escopo. Zero bytes liberados. O backup novo continua pendente. |
| Runtimes e evidências do executor Chrome | HD Externo | Pacote Chrome/Node de 260.684.487 bytes e ZIP Chrome de Fornecedores de 208.082.347 bytes arquivados no HD com SHA-256 conferido. Dois logs e nove arquivos de trabalho foram arquivados à parte. [Recibos](HANDOFF_ATUAL.md#hd-externo--runtimes-antigos-arquivados-no-hd-04122026). | Confirmar dependências e os bytes efetivamente recuperáveis no volume do agendador antes de avaliar retirada. Os pacotes de runtime não abrangem perfis, checkouts ou caches. Zero bytes liberados. A proteção nova continua pendente. |
| Par MDF/LDF EMP03 | HD Externo | 8.301.314.048 bytes representados na VPS por par-base de variante distinta mais pacote diferencial de 12.068.011 bytes. Reconstrução em fluxo conferiu ambos os hashes do par do HD. O tar autônomo e a cópia integral preparada permanecem no HD. [Recibo](HANDOFF_ATUAL.md). | Preservar o par-base, o manifesto e os blocos. A confirmação do transporte não confirma abertura SQL. Priorizar leitor SQL x86-64 isolado com acesso ao HD, que já tem 137.388.457.984 bytes livres. Falta confirmar um runtime compatível no HD. Se a opção for a VPS, usar volume privado separado com 20 GiB efetivamente livres. Os seis arquivos somam 14.227.734.528 bytes e deixam 7.247.101.952 para runtime, logs e exports. A partição atual compartilha o espaço do backup e o leitor parado contém outra variante. HD Externo valida a opção disponível e os hashes antes de abrir as cópias. |
| Cinco itens do acervo acima de 256 MiB fora do recorte MDF/LDF | HD Externo | Três tars de Auditoria, EMP01 e EMP03 já conferidos na VPS, 1.975.294.213 bytes. A mídia SQL Server e o ZIP PostgreSQL de ensaio somam 1.843.127.592 bytes e ficam no HD. [Recibo](HANDOFF_ATUAL.md#hd-externo--fila-dos-cinco-itens-grandes-não-sql-reconciliada-04122026). | Reaproveitar os tars na VPS sem novo envio. Manter os outros dois itens no HD enquanto não houver dependência comprovada. O recibo de 05/12 confirma cobertura das seis variantes MDF/LDF deste recorte e 1.073.689.781 bytes de transporte histórico. A EMP03 foi conferida por reconstrução em fluxo. A abertura em leitor isolado segue pendente. |
| Extração antiga do legado na VPS | HD Externo | 1.839/1.839 arquivos equivalentes no HD por caminho, tamanho e SHA-256. Retirada autorizada e executada somente na extração. Ganho medido de 2.442.518.528 bytes. [Recibo](HANDOFF_ATUAL.md#hd-externo--espaço-liberado-e-backup-fresco-restaurado-04122026). | Folga após backup: 23.769.460.736 bytes. Preservar a folga antes de qualquer envio bruto. |
| Auditoria, TEMP, TIDDF, instaladores, ferramentas e demais históricos | HD Externo | Mantidos no inventário físico de 1.857 caminhos. | Preservar variantes e resolver proveniência, chave, escopo e contrato antes de propor carga. |

Prova sintética da Nuvem em `3657d40a`: 21 testes de política de movimentos e disponibilidade passaram. Cobrem repetição pela mesma origem, isolamento por Empresa, pontas no mesmo Grupo, ajuste como saldo absoluto e unidades incompatíveis. O HD Externo ainda precisa conciliar as 1.473 linhas de saldo e os quatro eventos EMP03 com os IDs oficiais e o corte de origem.

Os 1.500 Clientes têm recibo de carga `e1f1ce39` e seguem para aceite de grade e formulário. As 10.104 baixas históricas de Fornecedores têm ensaio e prévia e aguardam delta privado conferido, proteção e decisão de escrita. Cada operação mantém seu próprio recibo. A prova histórica `15d69ea3` validou 38/38 tabelas e controles de acesso em clone. A proteção fresca depende da folga dinâmica registrada no [HANDOFF](HANDOFF_ATUAL.md).

## Ordem de ensaio e conciliação em 03/12/2026

1. Confirmar Grupo e Empresas pelos IDs oficiais e congelar origem, corte e filtro por manifesto. Guardar código legado como texto, inclusive zeros à esquerda. Para novos códigos internos, usar a sequência atômica do contrato aplicável. Separar registros sem correspondência e manter as variantes no inventário.
2. Preservar os 1.500 mestres já reativados e conferir a grade e o formulário no SHA servido. Clientes novos seguem a conciliação por identidade no Grupo. Aplicar contatos, documentos, fiscal e locais depois de resolver o ID do mestre, com deduplicação por chave nativa e comparação de edições posteriores. Obras dependem da semântica da sequência e de Empresa comprovada.
3. Conciliar Fornecedores e Produtos de Revenda como mestres compartilháveis. Conferir Documento/Grupo e Código/Grupo respectivamente, segregar divergências de identidade, classe e unidade, e resolver vínculos oficiais de Empresa antes dos movimentos. Para as 10.104 baixas históricas, conferir contagem, unicidade e soma por Empresa e fonte, mantendo o efeito em saldo atual igual a zero.
4. Conciliar Preços depois do vínculo Produto–Empresa. Conferir cabeçalhos, itens, unidade, vigência e escopo em conjunto. Manter ajustes históricos separados. A Tabela 001 fica pendente de procedência e escopo comprovados.
5. Conciliar Compras, Pedidos, fiscal e Estoque por Empresa, documento, item, unidade e data. Verificar totais por documento e integridade de cada vínculo. Estoque exige corte e fechamento de saldo com o relatório da origem. Preservar registros sem cobertura comprovada.
6. Conciliar Contas a Receber por Empresa, modalidade, título/parcela, eventos, estornos e corte. Comparar a soma dos movimentos com o relatório nativo e conservar os históricos sem classificação quando faltar evidência de saldo. Demais históricos ficam no inventário até confirmar contagem, chave e destino.

Cada recibo apresenta total de origem, já existente, criado, atualizado, excluído ou ignorado com motivo e pendente. Conferir vínculo, valores e totais por Empresa em cada grupo, além de replay, retomada e reversão por lote. HD Externo executa os ensaios com dados privados e registra os recibos sanitizados. Nuvem entrega contratos e executores.

## Contrato e referencia historica preservados

**Status:** `CONTRATO DE STAGING SINTÉTICO / SEM IMPORTAÇÃO REAL`
**Onda:** 25 (bloqueada)
**Política existente (não duplicar):** `src/components/lib/migracaoErpPolicy.js`
**Inventário:** `scripts/legado/inventario-backup-erp-antigo.sh`

Este documento **não** autoriza importação. Serve para alinhar Cursor ↔ Codex
quando o inventário do HD externo existir.

---

## 1. Princípios

1. Cadastros Gerais / agregados PostgreSQL já canônicos são a fonte de destino.
2. Preservar `codigo_legado` / `legacy_id` / `legacy_code` / `lote_migracao`.
3. Destino inicial = `staging` (`MIGRACAO_DESTINO_STAGING`).
4. Conflito → reservar código interno novo + mapeamento; nunca sobrescrita silenciosa.
5. Strip de segredos via `stripSegredosMigracao` / `SECRET_MIGRACAO_KEYS`.
6. Dados reais fora do GitHub; testes só sintéticos.
7. Cliente, Fornecedor e Produto são mestres compartilhados no Grupo: `empresa_id`
   não é exigido nem preenchido por inferência da empresa legada. O código de
   empresa da origem permanece como procedência, não como autorização de uso.
   Operações e vínculos fiscais continuam exigindo empresa comprovada.
8. Produto exige mapa explícito `classe|unidade` para tipo e unidade canônicos;
   sem mapa fica em quarentena. Código legado igual com conteúdo divergente é
   conflito, não reuso nem sobrescrita.

---

## 2. Matriz origem → destino (hipótese até inventário)

Preencher a coluna “Formato/origem observada” **somente** após o inventário
somente leitura. Valores abaixo são **candidatos** do ERP canônico atual.

| Domínio legado (rótulo) | Destino canônico | Pré-requisito PG | Notas |
|---|---|---|---|
| Empresa / filial | `empresas` + `groups` | 001 | tenant raiz = group |
| Cliente / pessoa | `clientes` | 009 | documento único no grupo |
| Cliente×empresa | `cliente_empresas` | 009–010 | elegibilidade; sem crédito/preço improvisado |
| Endereço / local | `cliente_locais` + finalidades | 011 | sem finalidade OBRA |
| Obra / obra cliente | `obras` + `obra_empresas` + `obra_locais` | 012 | sem endereço duplicado |
| Produto / item | `produtos` (+ PIM/DAM na PR #33) | 006–008 (+018–024 na PR) | sem preço no master |
| Tabela de preço | `tabelas_preco` / itens / empresas | 013 | `codigo_tabela_legado` já existe no legado UI |
| Condição pagamento | `condicoes_pagamento` | 014–015 | |
| Orçamento | agregado 016 (PR #33) | 016 | só após Gate E |
| Pedido / venda | agregado 017 (PR #33) | 017 | snapshot preço/endereço |
| Conta pagar/receber | entidades financeiras existentes | staging + reconciliação | `PENDING_MANUAL_RECONCILIATION` |
| NF | NotaFiscal + reconciliação fiscal | staging | permissões `Fiscal.Migracao.*` |
| Código empresa legado `0` | **quarentena** (não propaga) | — | `avaliarQuarentenaLegado` |
| Vendedor | **não** criar `Vendedor` paralelo | Colaborador/Pessoa | bloqueado até identidade canônica |
| Contato / telefone | **não** inventar Contato2 | Pessoa canônica futura | PII |

---

## 3. Migrations e destino DEV (evidência atual)

| Faixa | Repo `main` | PR #33 | VPS (evidência Gate C histórica) |
|---|---|---|---|
| 001–015 | sim | sim | aplicadas 1× |
| 016–024 | não (ainda) | sim | **ausentes** |

Gate E (futuro, autorizado): aplicar **somente** faltantes da **main** pós-merge,
nunca da branch feature. CI efêmera ≠ DEV.

---

## 4. Campos de rastreio obrigatórios no destino

Reutilizar `stampMigracaoRecord`:

- `origem_migracao` = `erp_antigo` (ou lote_csv/planilha/nfe_xml)
- `lote_migracao` / `migration_batch`
- `codigo_legado`
- `destino_migracao` = `staging` até homologação
- `status_migracao` = `PENDING_MANUAL_RECONCILIATION` quando exigir conciliação

---

## 5. Chave idempotente (sintético)

Composição (alinhada ao Gate 18 / `migracaoErpPolicy`):

```text
group_id|empresa_id|origem_migracao|entidade|codigo_legado
```

Implementação local (sem HD/import): `buildChaveIdempotenteMigracaoLegado` e
`mapLegadoLoteSintetico` em `scripts/legado/mapear-registro-sintetico.mjs`.
Duplicata no lote → reuso; reconciliação via `buildReconciliacaoMigracao`.

## Ajustes históricos de Preços — contrato para revisão

O [recibo da contraprova](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/commit/907e11c2) confirma oito de oito vínculos únicos de Empresa histórica, Produto e Unidade no clone restaurado. A [contraprova HTTP da Nuvem](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7621997563) passou em `98b06c85` com dados sintéticos, incluindo troca de Empresa no mesmo pool, recusa de perfil sem acesso e preservação do preço vigente e do snapshot do pedido.

Os oito eventos do recorte `0e1f390e` pertencem ao histórico de Preços. A consulta futura fica no módulo de Preços e usa uma projeção histórica própria. O destino vigente da migration 013 segue responsável por tabelas e itens aplicáveis a vendas.

- Identidade do evento: fonte, Grupo, Empresa histórica e chave nativa literal. A repetição da chave com conteúdo igual reaproveita o evento. Divergência vai para conciliação.
- Vínculos: Produto e Unidade por ID oficial, validados no mesmo Grupo. Exigir o vínculo de origem e a Empresa do evento, inclusive quando o Produto for mestre compartilhado. Preservar o código literal.
- Acesso inicial: leitura por Empresa explícita e autorizada. A consolidação depende de contrato próprio. O hash `adaccaf5` identifica o recibo privado do protótipo. A prova de ACL está no recibo `25f1bd7f`. O teste HTTP deve conferir página, isolamento, ausência de escrita e ausência de efeito no preço aplicado ao pedido.
- Para preparar carga, o HD Externo confere os vínculos individuais no manifesto privado. A Nuvem valida o contrato, a autorização e a deduplicação com dados sintéticos antes de propor escrita.

**Lote `0e1f390e`:** manifesto e mapa `aeaefa7b` recuperados no acervo privado, com SHA-256 conferidos. Uma Empresa histórica, oito chaves únicas coincidentes e zero divergências entre os arquivos. Os oito vínculos foram comprovados no clone anterior. A nova prévia em leitura fica vinculada a uma restauração isolada da HML. A revisão HTTP `a2cafce2` exige `Cadastros.historico_ajustes_preco.visualizar` e Empresa explícita. A procedência da Tabela vigente 001 segue em fila própria. [Recibo do HD](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7624025033)

| Campos comprovados na origem | Projeção candidata e conferência |
|---|---|
| `CODIGOTABELA`, `CODIGOMATERIAL`, `SEQUENCIA` | Preservar os três componentes literais e sua ordem. Compor a identidade estável do evento com origem, Grupo e Empresa histórica. Resolver Produto/Unidade pelos IDs canônicos, com as exceções conciliadas à parte. |
| `TIPOALTERACAO` | Identificar os valores do catálogo nativo antes de definir a conversão. Preservar o literal da origem e separar modalidade desconhecida. |
| `CONTEUDOANTERIOR`, `CONTEUDOATUAL` | Preservar o par no histórico. Antes de expor no contrato normal, confirmar formato e significado por modalidade. O valor vigente continua no contrato operacional de Preços. |
| `DATALANCAMENTO`, `HORALANCAMENTO` | Preservar data e hora de origem e comprovar a interpretação do fuso antes de projetar um instante. |
| `MOTIVO`, `USUARIOLANCAMENTO` | Preservar na evidência privada. Confirmar finalidade e autorização de exposição antes de incluir na resposta HTTP. |

O schema candidato atual cobre identidade e vínculos. A projeção dos outros campos depende da prévia com os totais de vínculo, conflitos e tipos de origem comprovados. [Roteiro da prévia](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7624050170)

### Roteiro do ensaio HTTP em clone

1. Criar oito eventos sintéticos na projeção histórica, com IDs mestres de Produto e Unidade e Empresa de origem explícita. Incluir um Produto compartilhado no Grupo e chaves com zeros à esquerda.
2. Montar a consulta no módulo de Preços, com autorização no servidor e paginação de ordem determinística. Com duas páginas, verificar total, limite, ausência de sobreposição e preservação literal das chaves.
3. Verificar ausência de linhas da Empresa de origem para a sessão da outra Empresa e recusa sem Empresa explícita ou sem permissão. Repetir com operador autorizado em ambas as Empresas para verificar que o filtro segue a Empresa selecionada.
4. Capturar o retorno de `GET /api/v1/tabelas-preco/preco-cliente` e o snapshot de um pedido sintético antes e depois das leituras. Comparar tabela, Produto, Unidade, preço unitário e total. Conferir que as contagens de histórico e de tabelas vigentes ficam iguais após o ensaio.
5. Registrar os resultados por cenário. A linha de base em `998cb2f0` passou nos nove testes de `server/tests/runtime-onda2-preco-snapshot.test.ts`. A prova HTTP depende da implementação da projeção e da rota de histórico.

## 6. Estado do piloto e próximos passos

Em 10/10/2026, a `main` do GitHub estava em `baba91a6` e o merge `861513cd`
da #264 era descendente dela em branch Cursor, ainda não ancestral da `main`.
Este lote parte de `861513cd` em branch Codex isolada, preservando #254/#261.
O HD foi detectado neste computador, mas a leitura de `04_REPORTS` foi negada
pelo sistema de arquivos. Nenhum relatório real foi extraído, carregado ou
publicado. A PR #211 mantém o verificador e staging isolado existentes; este
lote ajusta apenas o mapeador/consumidor canônicos já presentes no repositório.

Checkpoint posterior no mesmo dia: `03_STAGING` e legivel. Headers SQL
CODIGOCLIENTE/RAZAOSOCIAL/NOMEGUERRA, CODIGOFORNEC/CGCFORNEC e
CODIGOMATERIAL/CODIGOCLASSE/UNIDADE foram incorporados ao mapper existente,
com testes inteiramente sinteticos; codigo original e fantasia entram no
fingerprint. Os arquivos de origem privados permanecem completos e intocados;
o stub de transformacao nao representa carga completa de todos os campos.
Dry-run privado examinou 20 registros de cada entidade: Cliente 20 mapeados,
Fornecedor 20 mapeados, Produto 20 em quarentena por mapa classe/unidade ausente.
Nao houve persistencia isolada nem operacional: recuperados/importados = 0.
Referencia de destino existe no manifesto privado, mas nao foi revalidada nesta
rodada. Manifestos indicam extracao nova/hash verificados e origem SQL read-only;
linhagem historica, crosswalk de Grupo/Empresa e equivalencia de unidades seguem
nao comprovados. Nao tratar presenca de classe/unidade como autorizacao de uso.

1. Liberar leitura somente de `04_REPORTS` no host do HD e executar o verificador
   da #211 sem tocar na origem; manter `importAuthorized=false`.
2. Validar manifesto/procedência e mapa jurídico privado; conferir destino e
   backup restauro-testado antes de qualquer carga isolada de entidades reais.
3. Ensaio isolado: extração → transformação → deduplicação → carga → consulta →
   edição/reabertura → reconciliação → retry → reversão, com evidência sanitizada.
4. Separar históricos sem empresa identificada dos saldos operacionais e exigir
   validação fiscal/financeira para notas, títulos, parcelas, cartões e recebimentos.
4. Staging isolado só com gate Onda 25.

Revisao Cursor 6100174767: os tres bloqueios foram reproduzidos/corrigidos.
Operacoes rejeitam empresa divergente nas opcoes, exigem codigo juridico e
destino identico ao crosswalk (nao basta a chave existir). Tipo de Produto e
persistido em `tipo_item` com rotulo canonico; mapas explicitos aceitam chave ou
rotulo conhecidos via policy existente, sem default de Revenda. Toda duplicata
em quarentena recebe auditoria. 30 focados PASS; novo SHA/CI/revisao obrigatorios.

## CODEX — Identidade canônica do legado sobre Comercial 038–042 (2026-10-11)
Responsável Codex, workspace legado separado, branch codex/legado-identidade-canonica-20261011. Recebimento e primeira ação comprovados: Cursor2616109078451 liberou contrato/arquivos; composição local integra pais PR284 c13238605976b26b1635a1384fc1d8087812ec20 e PR280 612c2055aa9e1371ac902a8957205023655759fa, sem main/branch Cursor. Main baba91a6b0d5d626edd607b8cd3522927e1904ab revalidada. Preserva integração264 e migrations001–042; somente043 aditiva nova.
Cliente e Produto usam identidade (group_id,source_system,codigo_legado), índices únicos parciais, código numérico interno separado e metadados originais. Serviços/repositórios canônicos existentes: leitura por chave antes criar, permissão importar explícita sem wildcard, mestre Grupo, procedência imutável, divergência documento/chave ou identidade ambígua exige reconciliação. Memória preservada com mesma unicidade. Produto adiciona apenas metadados nulos, sem backfill, habilitação ProdutoEmpresa, classificação histórica, saldo ou grant. Fornecedor continua sem contrato persistente canônico; não criar módulo paralelo.
Provas sintéticas: identidade/retry Cliente, documento diferente com mesma chave, chave diferente com mesmo documento, concorrência Cliente e Produto, isolamento entre Grupos, papel SQL NOSUPERUSER/NOBYPASSRLS com policies somente fixture, RBAC importar negado, empresa não ganha uso automático, edição preserva código/procedência, falha de auditoria Produto reverte registro+sequência, migration idempotente e histórico duplicado preservado/DDL bloqueado. PGlite é prova local; runner LEGACY_IDENTITY exige PostgreSQL real isolado no CI e zero skip. Auth LOGIN real permanece prova da composição279; fixture não homologa privilégios/grants/destino VPS.
PR283 4f1e8e0/CI3779 SUCCESS/review6109194757 e PR284 c1323860/CI3782 SUCCESS/review6109219552 sem bloqueio de código. Fonte04_REPORTS continua EPERM por leitura .NET e Node autorizadas; original preservado. Nenhuma recuperação/importação real, merge main, migration DEV ou deploy neste lote. Rollback de código mantém colunas/metadados aditivos; não excluir dados para reverter.
Próximo pacote executável: adaptador persistente Produto no consumidor existente, classe/unidade comprovadas, consulta/edição/reabertura/reconciliação/idempotência/reversão em destino sintético isolado. Revisão do SHA final bloqueia apenas integração/implantação. Fonte privada e fornecedor bloqueiam somente os respectivos itens; históricos sem empresa continuam separados dos saldos.
## CODEX — Produto legado: piloto persistido e ciclo completo (2026-10-11)
Responsável Codex, workspace legado separado, branch codex/legado-produto-piloto-persistente-20261011 sobre PR285 HEAD1be11f748408288186e5c48a7a97916bbc1a8d5a/tree25a9231358a5e4e865eaf9c32977f0321d3749b0. Base285 CI3794/run38143891259 SUCCESS; LEGACY_IDENTITY3PASS/0FAIL/0SKIP PostgreSQL real+PGlite+memória, Cursor6109602523 confirmou fechamento das chaves brancas. Ownership/primeiraação2616109479716, sem editar branch Cursor.
Reutiliza consumidor legado, mapper/catálogo classe/unidade, ProdutoService/repos canônicos e UnidadeMedidaService existente. Adaptador exige mestre Grupo, importar e visualizar unidade explícitos, mapa revisado e unidade viva ativa no mesmo Grupo; mantém código original/ID legado/fonte/lote, código numérico interno e não habilita ProdutoEmpresa. Retry equivalente reaproveita ID; divergência, inativo, unidade inválida ou mapping fabricado exigem reconciliação, sem writeretry de falha audit.
Relação de unidade importada revalidada sob FOR SHARE e mesmo executor da criação/edição/audit; alteração empresarial continua isolada. Privilégio fixture mínimo SELECT + UPDATE(updated_at) somente para lock; teste comprova ausência UPDATE amplo/de nome. Nenhum grant operacional. PATCH existente permite reabertura exclusivamente ativo:true sobre inativo com editar+restaurar sem wildcard; campos preservados. PATCH ativo:false exige inativar; auditoria restore/soft_delete corresponde à transição. Sem endpoint/módulo/TenantCrud/migration nova.
36focados e35mapper/consumer PASS/0FAIL/0SKIP; backend completo351PASS/0FAIL/18skipsPGpreexistentes(369), typecheck/build/lint/audit/diffPASS. Provas: carga/consulta/edit/reabertura/reversão, idempotência/concorrência, mapa explícito, unidade inativa e snapshot obsoleto, RBAC/tenant HTTP, rollback de criação+sequência/inativação/restauração quando audit falha, procedência preservada, origem intocada e sem vínculos empresariais automáticos. RunnerLEGACY_PRODUCT obrigatório PostgreSQL real isolado com zero skip; CI/revisão do SHA publicado ainda exigidos, não reutilizar selo285.
Implementado/testado sintético; não integrado em main, implantado, homologado na VPS, recuperado ou importado real. Fonte04_REPORTS EPERM permanece somente seu bloqueio. Reversão por inativação mantém ID/código/referências/metadados; rollback de código não remove colunas/dados.
Próximo pacote executável: atomicidade de edição/inativação/restauração de Cliente existente, fechando ressalva285 de audit após escrita, mantendo executor/lock/RBAC e memória; provas de falha audit/concorrência/isolamento. Autorização contínua não libera merge/deploy sem gates/review/CI/backup/reversão.


Revisão Cursor do HEAD 32dd1355: mapa vivo, FOR SHARE, retry sem nova escrita e rollback de audit confirmados. Correção no ProdutoService: mestre importado não muda para empresa_id; reabertura exige editar+restaurar sem curinga global. ClienteService mantém o mesmo guarda antigo e segue no pacote separado. Sem DEV, grant operacional, endpoint ou migration.


## CODEX — Cliente: ciclo persistente atômico (2026-10-11)
Responsável Codex, workspace legado separado, branch codex/legado-cliente-lifecycle-atomico-20261011. Recebimento e primeira ação: contrato/arquivos liberados por Cursor2616109648417; base28632dd1355109fc18494cb13b648ce4e26755f224d, correção Cursor169b8e9174544ac8159cd0289b54153315e81fd3 preservada na composição sem sobrescrever a branch dele. PR286 CI3796/run38144210227 SUCCESS, LEGACY_PRODUCT2PASS/0FAIL/0SKIP no PostgreSQL real isolado do HEAD32dd; selo não cobre automaticamente a correção169b.
ClienteService e repositórios existentes compartilham executor, lock FOR UPDATE, mutação e auditoria na edição/inativação/restauração; falha audit reverte registro, campos e estado. Memória serializa transações e mantém rollback sem apagar operação concorrente bem-sucedida. Contratos opcionais compatíveis, endpoints e TenantCrud preservados. RBAC revalidado após preparo e dentro da transação; mestre importado permanece no Grupo mesmo com empresa válida. Auditoria negativa de documento duplicado continua fora da mutação e persiste após rejeição. Identidade/procedência/código/IDs e campos não editados preservados.
23focados PASS/0FAIL/0SKIP após composição da correção Cursor; backend anterior354PASS/0FAIL/18skipsPGpreexistentes, nova suíte completa em validação após delta. TypecheckPASS; build/lint/audit/diff obrigatórios antes publicação. Provas SQL isoladas no runner LEGACY_IDENTITY obrigatório incluem concorrência de campos, rollback audit em todas transições, isolamento/RBAC, lock sem executor rejeitado e nenhuma query de mutação fora do executor. CI/revisão do HEAD final ainda exigidos.
Implementado/testado sintético; não integrado em main, implantado, homologado na VPS, recuperado/importado real. Fonte04_REPORTS EPERM e Fornecedor sem contrato persistente canônico bloqueiam somente seus itens; nenhum dado privado publicado. Próximo pacote independente: reconciliação do piloto persistido Cliente/Produto por identidade, IDs/código/metadados e estado, sem considerar contagens equivalência, com relatórios sanitizados e testes de retry/reversão/divergência. Gates de merge/migration/VPS e backup/reversão mantidos.

Validação final após composição169b: backend355PASS/0FAIL/18skipsPGpreexistentes(373), 23focadosPASS/0FAIL/0SKIP, typecheck/build/lint/audit/diffPASS. Não remover skips locais nem aceitar skip na suíte PostgreSQL obrigatória de CI; publicação/revisão no SHA final pendentes.


## CODEX — Reconciliação do piloto persistido por conteúdo (2026-10-11)
Responsável Codex, branch codex/legado-reconciliacao-persistida-20261011, base PR287 HEADef4b14f2c8aa94ceed07a867905b50ef378c7e38/treeb9eacef0fe4cc65498f4a5de5bd86f989b225db6. Primeira ação: implementação no consumidor existente, ownership2616109905476; mainbaba91a6b0d5d626edd607b8cd3522927e1904ab revalidada. PR287CI3806/run38145720927SUCCESS frontend/backend; PostgreSQL real LEGACY_IDENTITY6PASS/0FAIL/0SKIP e LEGACY_PRODUCT3PASS/0FAIL/0SKIP. Revisão2876109845963 em andamento, não é autorização de integração.
Snapshot privado de Cliente/Produto preserva identidade, ID/código numérico, conteúdo canônico e ativo/inativo; reconciliação usa serviços canônicos existentes, Group-only e visualizar explícito sem wildcard. Chave duplicada/ID repetido/snapshot inválido bloqueiam antes leitura; erros de permissão não viram ausência. Identidade ambígua fica divergência explícita. Relatório público contém somente índice/entidade/resultado/campos e totais, nenhum valor/ID/nome/documento/fonte/lote; nunca autoriza importação por equivalência/contagem. Leituras por registro não são snapshot global, declarado no contrato. Campos opcionais ausentes e null são semanticamente equivalentes, compatível memória/PostgreSQL.
Provas em fixtures existentes: carga/consulta/idempotência/reabertura/reversão, alteração de campo com contagem igual, estado inativo, isolamento/identidade, RBAC, ambiguidades/ausências/entrada adulterada, origem imutável e relatório sem PII. LEGACY_IDENTITY/PRODUCT no runner real isolado permanecem obrigatórios sem skip. Não altera serviços/repos/TenantCrud/router/schema, não cria módulo paralelo. CI/revisão exigidos no SHA publicado.
Implementado/testado sintético; nenhuma recuperação/importação real, merge main, implantação ou homologação VPS. Fonte04_REPORTS EPERM permanece bloqueada; Fornecedor/históricos/saldos aguardam contratos/fonte/mapa comprovados. Próximo item liberado após revisão da composição: preparar preflight canônico de destino/privilégios/backup/reversão para piloto real privado; gates de acesso/dados não são liberados por testes de CI. Frente Comercial preservada, sem editar branches Cursor.

Validação final: backend356PASS/0FAIL/18skipsPGlocaispreexistentes(374), reconciliação6focadosPASS/0FAIL/0SKIP, typecheck/build/lint/audit/diffPASS. Cursor2876109845963/6109891677 aceitou HEADef4b14f2 com CI3806 e provas reais isoladas6/3/17 sem skip; revisão deste novo lote e CI próprio obrigatórias.
