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

## Inventário integral e aceite por lote

O HD registra uma linha por **banco, variante, tabela, entidade, estabelecimento e período** no manifesto privado. A linha conserva a origem, o corte com hora e fuso, a chave nativa, o alvo autorizado, as transformações, as dependências e os totais reconciliados. O recibo sanitizado registra somente contagens, versão do mapeamento, hashes e códigos de exceção. Tabela não consultada fica como pendente. Total zero exige consulta concluída no corte.

| Origem | Regra de vínculo para inventário e prévia |
| --- | --- |
| EMP01 | CPA na primeira onda. Confirmar estabelecimento pelo vínculo nativo antes de carimbar a Empresa de destino. |
| EMP03 | Grupo CPA na primeira onda. Para o recorte fiscal, aplicar a decisão do proprietário: 0 = Grupo CPA histórico, com vínculo à CPA somente quando comprovado, 1 = CPA, 2 = 3Z, 3 = preservação na origem e fora da carga operacional. Exigir titularidade nativa em cada documento. Divergências seguem em quarentena. |
| EMP02 | 3Z permanece inventariada. Comprovar seus próprios vínculos e cortes antes de preparar a carga. |
| EMP04 e EMP05 | Os nomes MDF/LDF são rótulos da fonte. Operador SQL identifica origem, variante, período e titularidade independentemente do mapa fiscal da EMP03. |

| Cobertura a conferir em cada fonte | Chave, transformação e conciliação |
| --- | --- |
| Clientes, contatos, telefones, e-mails, endereços fiscais e de entrega, obras e vínculos Cliente–Empresa | `Clientes.CODIGOCLIENTE` preservado e chaves nativas dos filhos. Conciliar titularidade, finalidade, pai e estabelecimento antes de vincular. |
| Fornecedores, produtos, preços, unidades e conversões | Código nativo e vínculo com Empresa ou Grupo conforme o mestre. Conciliar vigência dos preços, unidade de origem, fator de conversão e arredondamento oficial. |
| Saldos e movimentos de estoque | Produto, unidade, local, Empresa, data e chave do movimento. Conciliar posição de abertura, entradas, saídas, estornos e saldo no corte. |
| Pedidos e notas | Chave nativa por documento e item, vínculo fiscal, Empresa e emitente. Manter número de pedido e número fiscal em campos distintos, com apresentação de seis casas. Tratar `999.999` como marcador de pedido sem NF emitida e preservar seu sequencial. |
| Duplicatas a receber e a pagar, cartão a receber, baixas e estornos | Título, parcela, evento, modalidade e titularidade. Financeiro valida valores em centavos, situação e saldo no mesmo corte da origem por Empresa. |
| Históricos, anexos e entidades adicionais | Inventariar toda tabela encontrada, inclusive auxiliares. Guardar chave, dependência, procedência e integridade. Anexo exige vínculo e acesso comprovados antes de liberar leitura ou carga. |

**Primeiro lote `7959934841-clientes-01`.** Reutilizar `group_id|empresa_id|origem|entidade|codigo_legado`. O operador SQL confirma restauração isolada, fonte, corte e mapa por estabelecimento. Nuvem prepara a prévia por Empresa com manifesto, entradas, elegíveis, conflitos, reusos e quarentena fechando com a origem. O HD confere a gravação e a releitura após a autorização específica. Na retomada e na reexecução do mesmo manifesto, exigir zero novas gravações e nenhum recibo duplicado. Cadastros aptos podem avançar enquanto o Financeiro confirma seu corte. [Contrato do lote](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8101557955) · [Estado da origem](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8101520343)

### Cobertura conferida pelo HD em 27/12/2026

O inventário de trabalho tem 15 recortes: 11 em inventário, um em conciliação
e três em revisão. Os totais abaixo são controles de origem. Período nativo,
corte transacional com fuso, titularidade e saldos são campos distintos.
Onde faltam exame ou confirmação, registre pendência no manifesto privado.

| Origem e entidade | Contagem observada | Período e saldo | Próximo aceite |
| --- | --- | --- | --- |
| EMP01/CPA · Clientes EXETPS | 22.895 códigos literais: 19.365 exclusivos do recorte fiscal, 66 compartilhados e 3.464 fora do recorte | Exportação histórica. Corte transacional pendente. Saldo não aplicável. | Obter snapshot consistente do clone TESTE, confirmar origem, estabelecimento e corte. Sinalizar as 66 chaves e os 12 candidatos com documentos repetidos, sem deduplicar pelo documento. |
| EMP01/CPA · notas e pedidos no código 1 | 139.249 notas e 25 pedidos nos controles existentes | Datas nativas preservadas. Conversão e corte pendentes. | Conferir chaves e titularidade, preservando número e apresentação de pedido e NF separadamente. |
| EMP03/Grupo CPA · notas | 231.601 notas: 242 no código 0, 221.240 no 1, 9.828 no 2 e 291 no 3 | Períodos e corte por estabelecimento pendentes. | Preservar 0 como histórico e somente vincular a CPA com evidência própria. Aplicar o mapa fiscal vigente aos demais códigos. |
| EMP03/Grupo CPA · propostas e duplicatas | 242.146 propostas e 238.790 duplicatas em controles independentes | Corte e posição SCI pendentes. Não inferir saldos ou titularidade pela contagem de notas. | Reconciliar chaves, períodos, parcelas, pagamentos, baixas e estornos no mesmo corte do SCI. |
| Acervo · Fornecedores e Produtos | Duas capturas de 1.061 códigos de Fornecedores e uma captura com 2.360 linhas de Produtos | Fornecedores em horários distintos de 09/10 UTC. Corte operacional pendente. | Comparar as capturas pela chave nativa sem somar os Fornecedores. Validar fonte, estabelecimento e manifesto de Produtos separadamente. |

O lote CPA permanece sem aplicação. A conciliação de cadastros pode avançar
independentemente da posição financeira quando tiver seus próprios aceites.
Vincule o snapshot, os hashes, a revisão do importador e os totais da prévia
ao manifesto. Na reaplicação autorizada, confira zero novas inserções e nenhum recibo novo.

[Triagem CPA](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/issues/1146#issuecomment-8129486596) · [Recibo de inventário](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/issues/1146#issuecomment-8130721261) · [Controles EMP03](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/issues/1146#issuecomment-8130145527) · [Capturas de Fornecedores e Produtos](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/issues/1146#issuecomment-8130628599)

## Primeira onda — 15/12/2026 BRT

O [recibo do HD na #601](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7732738713) atualiza a prioridade e os bloqueios. Os quadros anteriores de aptidão e autorização abaixo valem para seus respectivos cortes.

| Fonte e destino | Inventário | Próxima prévia |
| --- | --- | --- |
| EMP01 · CPA | 141.963 duplicatas | HD obtém relatório SCI e corte. |
| EMP03 · Grupo CPA | 238.790 duplicatas e, separadamente, 78.634 parcelas de cartão | HD abre o par exato em volume isolado e comprova titularidade por registro. |
| EMP02 · 3Z | Preservar recibos e exceções | Retomar na migração completa, fora da primeira onda. |

CPA e Grupo tiveram **zero novos registros aptos, gravados ou conferidos**. Com os exports SCI, a Nuvem cruza título, parcela, baixas, estornos e saldo por Empresa, modalidade e corte inclusivo. A prévia em leitura concilia em centavos, mantém duplicatas, cartão, boletos e Contas a Pagar separados por credor e modalidade e identifica juros e descontos em rubricas próprias. Divide as linhas entre existentes, divergentes e candidatas antes de qualquer decisão de escrita. Sem titularidade comprovada, o registro de EMP03 permanece na conciliação privada, inclusive quando houver uma empresa de destino sugerida.

- **EXETPS** — 2.639 relações Cliente–Condição, zero órfãs, 2.617 padrões e 22 sem padrão. Falta comprovar Empresa. Zero aptas por Empresa e zero gravadas. Preservar as 1.500 reativações e os 117 locais sem reaplicar. Complementos exigem prova nativa.
- **Fornecedores** — a prévia histórica `e9af1359` inclui 9.963 eventos CPA e 141 de 3Z. Os 10.104 ensaiados em clone, com zero gravados na HML, não comprovam saldo operacional.
- **R2 fiscal** — 1.469 na prévia anterior, zero gravados. O HD conferiu a cópia física da geração `7a741b19` por SHA-256, com 39 provas e restauração registrada. Faltam ACK oficial (`externalVerified=false`) e novo ensaio de retorno. O HD fecha ambos. A Nuvem verifica adaptador, ponte e worker fixados na geração antiga e vincula procedimento, pacote e decisão à proteção vigente antes de nova prévia em leitura. A geração anterior não autoriza escrita neste corte.

## Destino por família e ondas — 21/12/2026

Esta fila reaproveita os totais e recibos por corte do inventário abaixo. O contrato do [manifesto privado](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7923915839) separa aptidão, aplicação e releitura. EMP01 (CPA) e EMP03 (Grupo CPA) são a primeira onda. EMP02 (3Z) permanece na migração integral. O [HD confirmou](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7924875000) que falta restauração isolada da cópia de trabalho, catálogo, corte, variante e titularidade. Sem fonte comprovada, a fila registra pendência por família e os totais desconhecidos permanecem pendentes.

| Ordem e fonte | Destino ou guarda | Responsável e condição da próxima prévia |
| --- | --- | --- |
| 1. Clientes e vínculos por Empresa, EXETPS | Mestres em Clientes e relação Cliente–Empresa. Preservar códigos literais, inclusive zeros iniciais, procedência, reativações comprovadas e edições posteriores. | Operador da VM fornece extrato por variante/corte. Nuvem concilia chave literal, documento e vínculo de Empresa, incluindo a cobertura dos 4.437 fora do export. |
| 1. Contatos e endereços de Clientes | Canais e locais oficiais, com releitura por Cliente e finalidade CADASTRAL, FISCAL, COBRANÇA ou ENTREGA comprovada. Preservar canais e locais já conciliados. | HD fornece chaves de origem e pai único. Nuvem valida finalidade, permissões e edição. Reversão exige executor no SHA corrigido da #924 e prova local no destino isolado. |
| 1. Obras e locais, ClientesObras | Obra oficial e vínculo de Cliente/item. Ajustes sem chave completa seguem em revisão privada. | HD comprova Empresa e semântica de Cliente/Item/Sequência. Nuvem testa releitura e vínculo. |
| 1. Fornecedores e Cliente–Condição | Fornecedor mestre no Grupo. Vínculos Cliente–Condição no escopo comprovado, preservando os 22 sem padrão. | HD entrega novo extrato e titularidade. Nuvem reaproveita o universo de Fornecedores com zero delta no recibo c19777df e revisa apenas diferenças comprovadas. |
| 2. Unidades, classes, Produtos e variantes | Cadastros Gerais, Produto–Empresa e procedência. Variantes de origem ficam separadas até provar a equivalência de identidade e unidade. | HD fornece catálogo e mapa oficial. Nuvem valida classe, unidade, escopo e os vínculos operacionais com a política 041. |
| 2. Preços SCI e Base44 | Tabelas/itens vigentes com Empresa, unidade e vigência. Ajustes históricos consultáveis pelo contrato de leitura, preservando preços congelados de pedidos. | HD comprova procedência da tabela real 001 e corte. Nuvem confere os oito vínculos históricos no contrato de projeção. |
| 2. Estoque e reservas | Saldos e movimentos oficiais por Produto, Empresa, unidade e local. Reservas ativas somente com pedido e estado conciliados. | HD obtém relatório nativo #805. Nuvem distingue posição, delta e reserva, conciliando identidade, disponibilidade e corte. |
| 3. Compras, pedidos, produção, expedição e devoluções | Agregados e itens oficiais quando documento e cadeia forem comprovados. Eventos sem cadeia operacional completa ficam preservados para consulta histórica após validação do contrato. | HD fornece chaves nativas e vínculos. Nuvem concilia pedido/item/romaneio, modalidade final e etapa de Produção quando comprovada. Projeções comerciais de Armado exigem prova de identidade para evitar dupla contagem. |
| 3. Fiscal, XML e anexos | Documentos e referências oficiais com Empresa e vínculo comprovados. Originais privados e anexos com controle de acesso, integridade e releitura auditada. | HD entrega inventário por documento, evento e hash. Nuvem valida o vínculo, sem reemitir documentos históricos. Comprovante de Entrega depende de persistência e GET autorizado. |
| Paralela. Títulos, parcelas, duplicatas, cartões, boletos, contas a pagar e eventos SCI | Carteira aberta operacional somente após conciliação. Baixas, estornos, descontos, juros e retornos históricos mantêm vínculo nativo, procedência e trilha consultável. | HD entrega #802 no mesmo corte, titularidade e rubricas. Nuvem cruza chaves nativas por Empresa/modalidade, resolve sobreposições e concilia em centavos. Geração operacional #626 e baixas históricas têm recibos e decisão próprios. |
| Paralela. R2, locais fiscais inativos | Manifesto fiscal separado, 1.469 pré-imagens e zero escrita comprovada. | HD reconfirma decisão, 39 provas, proteção, SHA/esquema e 20 GiB no volume do destino. Nuvem qualifica o executor corrigido para o lote. |
| Guarda. Auditoria, MDF/LDF auxiliares, TEMP/TIDDF e variantes | Inventário privado por variante com caminho, tamanho, hash e corte. Histórico consultável após comprovar procedência, identidade e autorização; destino operacional pendente quando faltar contrato. | Operador da VM restaura em cópia de trabalho. HD entrega catálogo, contagens e classificação de duplicatas, snapshots e artefatos de ferramenta. |

Publicar cada família apta com manifesto próprio, prévia reconciliada, importador e esquema fixados e roteiro de releitura. A evidência de CI do pacote de runtime, o SHA servido e o recibo da carga são etapas independentes.

## EMP04 e EMP05 — recortes conferidos em 14/12/2026

O HD Externo conferiu os pares pelos hashes integrais e leu os snapshots exatos em clone descartável, somente leitura. Os rótulos EMP04 e EMP05 identificam fontes. A Empresa no ERP e a data de corte seguem pendentes. Preservar as variantes em separado. As contagens abaixo têm alcance de catálogo do snapshot.

| Fonte e domínio | Linhas no catálogo | Destino a avaliar após conciliação | Evidência necessária para a próxima decisão |
| --- | ---: | --- | --- |
| EMP04, observação de compra | 1 | Histórico da compra existente | Documento ou chave nativa, Empresa e correspondência com cabeçalho do destino. |
| EMP04, estoque de materiais | 1 | Conciliação de estoque por Empresa e local | Produto, unidade, titularidade, local, corte e semântica da linha. Saldo de abertura exige conciliação própria. |
| EMP04, comentário de venda | 1 | Histórico da venda existente | Chave do documento, Empresa e semântica dos campos de data antes de vincular. |
| EMP05, pedido de cercamento | 1 | Pedido ou histórico do pedido, conforme a origem | Cabeçalho e chave nativa, Empresa e corte comprovados em fonte complementar. |
| EMP05, log de nota fiscal de saída | 1 | Evidência histórica fiscal | Documento de referência, emitente, Empresa e corte em fonte nativa. |
| EMP05, sequência pedido/nota fiscal | 1 | Metadado legado para revisão | Empresa, corte e finalidade do contador. Sequências operacionais do ERP seguem o contrato oficial. |

EMP04 tem 687 tabelas no catálogo, quatro com linhas, incluindo 36 parâmetros de campos. EMP05 tem 692 tabelas, cinco com linhas, incluindo 1.587 parâmetros de módulos e 937 parâmetros de campos. Os parâmetros ficam no inventário técnico, fora das contagens transacionais. As seis linhas da tabela seguem em revisão, com zero aptas, zero incluídas em carga e sem conciliação de destino comprovada. As ausências de cabeçalho no snapshot se limitam ao recorte consultado. O HD Externo busca a prova nativa. A Nuvem valida chave, escopo e destino quando houver evidência.

[EMP04: catálogo](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7704846879) · [EMP04: vínculos](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7705809557) · [EMP05: catálogo](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7705748393) · [EMP05: vínculos](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7705768637)

## EXETPS — condições de pagamento e vínculo de Cliente em 14/12/2026

Leitura em clone somente leitura do par exato conferido pelo HD Externo. O catálogo contém 69 condições, 2.639 relações Cliente–Condição, 111 ajustes históricos, 24 linhas de fluxo Compra–Condição e 19 relações Fornecedor–Condição. Manter os três últimos conjuntos separados do padrão de Clientes. As tabelas consultadas de Condição–Empresa e de parametrização/forma de cobrança estavam vazias. Empresa de origem, corte e elegibilidade por Empresa e tipo ainda dependem de prova nativa.

Das 2.639 relações do snapshot, 2.639 têm exatamente um Cliente e uma condição na origem. Não houve órfãos, ambiguidades ou pares repetidos. Há 2.617 Clientes com um padrão positivo e 22 sem padrão. Preservar a ausência de padrão sem preencher nem apagar configurações existentes no ERP. O recorte anterior tinha 2.217 candidatos, 2.215 pares exatos e dois códigos de condição divergentes. Comparar os dois recortes por par nativo para confirmar interseção, novos pares e divergências. A diferença entre totais não mede uma carga elegível.

| Verificação da prévia | Contrato ou resultado esperado |
| --- | --- |
| Mestre do Cliente | Resolver o código de origem literal, com zeros à esquerda, para um UUID oficial no Grupo e confirmar o vínculo ativo do Cliente na Empresa de destino. Separar ausência ou ambiguidade antes de propor atualização. |
| Condição | Resolver o código de origem literal e a semântica de tipo e parcelas para um UUID canônico de `condicoes_pagamento` e conferir se a condição está ativa. Conferir as parcelas em `condicao_pagamento_parcelas` e a autorização ativa em `condicao_pagamento_empresas`. |
| Padrão do Cliente | Se a origem provar o padrão e a elegibilidade em uma Empresa, comparar com `cliente_empresas.condicao_pagamento_id` pelo contrato oficial de Cliente–Empresa. O indicador da origem não define o padrão geral da Empresa. Um valor divergente existente segue para conciliação, preservando a edição posterior. |
| Conciliação por Empresa e corte | Apresentar pares lidos, coincidentes entre recortes, divergentes, já presentes no ERP, candidatos, bloqueados por motivo e gravados. O HD fornece o recorte SCI com titularidade, tipo e corte. A Nuvem confronta IDs oficiais e prepara a prévia. A escrita exige decisão do lote. |

Neste recorte, a integridade dos pares foi comprovada na origem. Há zero vínculos aptos para carga com a evidência disponível e zero gravados por esta conferência. Manter a variante de EXETPS separada. [Par de trabalho](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7705928124) · [Catálogo](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7705964467) · [Vínculos](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7706033433) · [Cruzamento anterior](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7697690188)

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
| Auditoria legada, pacote do acervo | Identidade de evento, data e Empresa a confirmar no leitor isolado. Preservar o identificador literal quando comprovado. | Inventário privado para preservação e consulta histórica. Destino de aplicação pendente. | Contagem de eventos e cobertura temporal pendentes. Após conferir tamanho e hash, separar eventos da origem de registros duplicados, variantes e artefatos de ferramenta. |
| Demais históricos e variantes | Chave nativa e variante do arquivo. Recebimento físico por caminho, bytes e SHA. | Inventário privado e proveniência até comprovar contrato, identidade e finalidade. | Os 1.857 caminhos inventariados cobrem as variantes arquivadas. Contagem por entidade e destino ainda em aberto nos recortes sem mapeamento. |

### Lotes prioritários — 07/12/2026

| Domínio / Empresa | Origem / extraído | Apto / ensaiado | Gravado em HML / conciliado | Saldo pendente e próxima ação |
| --- | --- | --- | --- | --- |
| Reativação de Clientes, Grupo CPA | Coorte de 1.500 | 1.500 no manifesto e no ensaio | 1.500 gravados e conferidos, recibo `e1f1ce39` | Zero a reaplicar. Falta aceite autenticado do formulário. |
| Locais fiscais inativos, R2 | 1.469 na coorte | 1.469 ensaiados e conciliados em clone | Zero neste lote | 1.469 aguardam proteção aceita pelo procedimento e decisão específica de escrita R2, separada de Fornecedores. Prévia HML em leitura no checkpoint `9ea84aa4`: 1.469/1.469 pré-imagens e zero colisões. HD Externo confirma admissão da restauração `a6138c4f` ou capacidade para a rotina oficial. |
| Baixas históricas, CPA | 9.963 no manifesto `e9af1359` | 9.963 ensaiadas e conciliadas em clone | Zero | 9.963 aguardam pacote fixado, proteção vigente e decisões de acesso e escrita. |
| Baixas históricas, 3Z | 141 no mesmo manifesto | 141 ensaiadas e conciliadas em clone | Zero | 141 aguardam as mesmas condições. |

As contagens de Fornecedores nesta tabela são do manifesto por Empresa. A origem anterior à seleção continua no inventário acima. O recibo `977e8071` cobre retomada após 1.000, 9.104 novas na retomada, 11 lotes de auditoria e repetição sem novos registros. A conferência financeira se limita às tabelas presentes no snapshot.

### Situação dos lotes para publicação — 08/12/2026

| Lote | Origem e HML | Visibilidade e saldo | Responsável e próxima ação |
| --- | --- | --- | --- |
| Clientes EXETPS | 22.895 chaves reconciliadas: 17.472 mestres ativos e 5.423 na revisão/histórico. Das reativações, 1.500 gravadas e auditadas. | 1.500 IDs confirmados em leitura nos três contextos; aceite de tela em `117b6ac0` pendente. Zero vínculos operacionais elegíveis no recorte atual. | HD Externo instala após conferir folga, proteção e retorno. Para vínculos e CADASTRAL reais, comprovar a origem no SCI. |
| Locais fiscais R2 | 1.469 aptos, zero gravados. | 1.469 pendentes por folga, com escrita já autorizada no escopo. | HD Externo comprova capacidade e revalida backup e pré-imagens. |
| Fornecedores históricos | 10.104 no manifesto, zero gravados em HML. | CPA 9.963 e 3Z 141 ensaiados. As baixas pertencem ao histórico de Fornecedores. | HD Externo fecha proteção e pacote operacional antes das decisões de acesso e escrita. |
| Revenda | 1.208 candidatos no export, 273 produtos ativos conciliados em HML no cadastro existente. | Zero novos aptos no recorte. | HD Externo comprova classe, unidade e vínculo Produto–Empresa. |
| Obras e ajustes | 35.309 chaves de Obras e 3.096 ajustes na origem. | Gravação e visibilidade do lote ainda sem contagem comprovada. | HD Externo comprova Empresa e sequência antes de casar ajustes. |
| Preços | SCI: seis cabeçalhos e 5.162 itens. Histórico #630: oito eventos sintéticos no ensaio. | Cargas e visibilidade reais sem recibo neste recorte; escopo da tabela `001` pendente. | HD Externo confirma origem e ensaia o clone com perfil efetivo. |
| Contas a Receber | Contagens da fonte no inventário acima. | Totais financeiros e saldos pendentes de conciliação por Empresa, modalidade e data de corte. | HD Externo reproduz o relatório SCI por Empresa e corte e exporta separadamente duplicatas, retorno bancário e parcelas de cartão. Nuvem cruza a chave do título/parcela, remessa/retorno e comprovante para separar baixas, estornos e saldo sem dupla contagem. A inspeção estática do CTARECEB identificou os pontos de consulta, com execução e totais ainda pendentes. |

Os demais recortes, incluindo contatos, entrega, Estoque, Transferências, Compras e auditoria, seguem na fila operacional deste documento. [Evidências e condições de implantação](HANDOFF_ATUAL.md).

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

### Executar a prévia de Contas a Receber

Financeiro registra o corte transacional com hora, fuso e marcador de origem no recibo privado. Para cada estabelecimento e modalidade, prepara um arquivo de escopo aprovado com `empresa`, `modalidade` e `corte` (data civil ISO). O arquivo de extrato usa o mesmo escopo e inclui `relatorio`, `filtros`, `parcelas`, `eventos` e `totais`. Os valores monetários são inteiros em centavos. O corte e os valores devem vir da posição oficial do SCI. Conserve os códigos nativos como texto.

```sh
node scripts/legado/sci-receivables-preview.mjs "/caminho/privado/escopo.json" "/caminho/privado/extrato.json"
```

O código de saída `0` indica que a prévia conciliou. O código `1` indica divergência de saldo ou totais. O código `2` indica entrada inválida ou falha de consistência que impede a comparação. Registre o SHA do executor, a identificação sanitizada do recorte e o resumo de cada execução. Os arquivos de entrada permanecem no canal privado. O resultado registra `executavel: false` e serve à revisão do lote antes da decisão de carga.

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
| Clientes, Grupo e vínculos por Empresa | HD Externo | Manifesto `93a8f8dc` aplicado em HML `1936c057` com runtime `5244d0cc`, executor `8567b877` e proteção `9ee3363d`. Três commits de 500, 1.500 auditorias e três checkpoints. Leitura pós-carga com RLS confirmou os 1.500 IDs em Grupo CPA, CPA e 3Z (`e1f1ce39`). Total de 17.472 ativos, zero inativos. | O repositório compilado confirmou busca por código e duas páginas distintas nos três contextos. No seletor operacional, CPA e 3Z retornaram zero elegíveis e a leitura estrutural confirmou zero vínculos. HD Externo deve comprovar vínculos Cliente–Empresa na origem e preparar prévia separada. Confirmar grade e seletor separadamente com login e filtros equivalentes. A inicialização do navegador retornou erro 3. O lote já está aplicado. [Recibo](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/blob/fbe7bd5a340017895e7984417445b267dcbc4698/docs/HANDOFF_ATUAL.md#clientes--1500-reativados-e-conciliados-na-hml-04122026). |
| Contatos de Clientes | HD Externo | EXETPS: 48.568 chaves, 434 sem Cliente único. Lote anterior com 41.737 canais conciliados. Quatro canais de um mestre ativo do Grupo CPA aplicados em HML (`ea22ab09`) e reconferidos no clone restaurado de `15d69ea3` (`59e9f71f`). O outro recorte tem 197 rejeições confirmadas: 175 e-mails e 22 telefones. | Buscar correção comprovada na origem ou outro recorte. Comparar chaves nativas com IDs e canais atuais por Grupo e vínculo de Empresa. Segregar rejeições e excluir os canais já conciliados ao preparar o próximo delta. |
| Endereço fiscal de Clientes, EXETPS | HD Externo | 22.895 códigos nativos extraídos e conferidos no HD. Na amostra de 30 contra `f450a827`, 17 locais fiscais inativos coincidem, 11 códigos seguem na fila de revisão e dois mestres sem local fiscal estão no pacote privado `055ecff3`. [Recibo](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/blob/fbe7bd5a340017895e7984417445b267dcbc4698/docs/HANDOFF_ATUAL.md#endereço-fiscal--retomada-somente-leitura-pela-pr-641-05122026). | Pré-imagens dos 34 campos conferidas em leitura na HML (2/2), sem local ou finalidade fiscal visível no recorte. Ensaio sintético de endereço incompleto com finalidade FISCAL aprovado em `6e7caa50`. Clone restaurado comprovado em `392b5bf2`: duas criações inativas, zero duplicatas, duas reversões e zero escritas ao repetir a reversão. Próximo do HD Externo: fixar manifesto e delta para HML, revalidar prévia e proteção do destino e solicitar aprovação específica. Cópia externa do backup mais recente conferida por SHA e tamanho em `edcd9246`; cobertura do estado vigente ainda pendente. Os dois candidatos não coincidem com os planos históricos de 10.871 e 5.000 por Grupo/ID mestre ou Grupo/código literal (`485ccde8`). O gerador original reproduziu todas as 15.871 chaves dos dois planos mantendo o código literal. As duas chaves definitivas não colidiram no clone restaurado (`9e3c0c12`). Aplicação, reexecução e reversão com as chaves definitivas passaram no clone (`6babc9e4`). A leitura ao vivo encontrou zero colisões em locais. O papel efetivo ainda não permite verificar o registro de importação na HML. Abertura e fechamento privados fixados ao destino HML e com SHA conferível em `e2d799c1`; ambos recusaram o clone. Prévia autorizada em `0a75d565` confirmou zero colisões no registro e nos locais, e 38/38 tabelas equivalentes ao backup. API em serviço `1936c057` e permissões explícitas verificadas em leitura; dossiê privado de revisão `73d7f2c6` vinculou proposta, abertura, fechamento e backup (`535465ec`). Diário de recuperação passou 4/4 em simulação (`b007b174`) e o fechamento após interrupção restaurou a ACL no clone PostgreSQL (`9f560381`). Executor integrado passou no clone com interrupção após o primeiro commit: fechamento recuperado, retomada de uma linha e criação da outra, replay sem duplicatas e reversão das duas (`a3097315`). Prévia unificada aprovada em leitura (`42d8ac79`). O worker HML separado recusou três decisões inválidas antes de conectar (`dfc20b13`). Supervisor R2 e worker de teste passaram no clone PostgreSQL com trava exclusiva, retomada após interrupção, reexecução sem duplicar e ACL restaurada (`4e0cf779`). Próximo do HD Externo: fixar adaptador operacional e recibo para HML, revalidar destino e proteção e apresentar decisão específica. A abertura deve conferir colisão no registro com visibilidade integral antes de conceder acesso. Nuvem verificou 11/11 testes sintéticos de backup e cópia externa. Nenhuma carga na HML. Número e país seguem sem prova. |
| Lote de locais fiscais inativos de Clientes, EXETPS | HD Externo | Dos 1.489 candidatos, 20 em revisão (1 UF, 17 logradouros e 2 bairros). Prévia em HML com 1.469/1.469 mestres e zero colisões. Manifesto definitivo `9e310bb0` em clone nativo: 1.469 criações auditadas, 1.469 reexecuções sem escrita, 1.469 reversões auditadas e repetição sem escrita. Ator restrito recusado e ACL restaurada. Backup fresco `b5d56cfc` restaurado, 38/38 tabelas equivalentes e cópia no HD conferida por tamanho e SHA-256. [Recibo](HANDOFF_ATUAL.md). | 0 gravados em HML. Recuperação da janela após interrupção comprovada em clone com variantes próprias de SQL (`429d19af`). Pacote operacional privado `cc933f05` vinculado a manifesto, janela, proteção, destino e operador, com 27/27 testes offline (`042b5164`). Ensaio integrado R2 `6241d9ce` concluído em clone (`1819dc6ad`): trava exclusiva, recuperação de fechamento após um commit, retomada 1 + 1.468 criações e 1.469 auditorias, repetição sem escrita e permissões restauradas. 28/28 testes offline. Backup `3e7ce19f` reconferido ao vivo, 38/38 tabelas. Pacote R2 recebido na área privada de revisão, 10/10 arquivos conferidos (`7f6fca09`). Das 20 exceções, 19 passaram em revisão com ajuste apenas de espaços e aguardam decisão própria; 1 UF ainda requer fonte fiscal (`3071a8f1`). Aplicação autorizada por Vinícius para `9e310bb0`/`6241d9ce` somente na HML (`2c03e560`); bloqueada por folga abaixo de 20 GiB. HD Externo deve obter capacidade e reconferir pacote, destino, SHA da API, backup `3e7ce19f`, pré-imagens e folga antes de abrir a janela. Reutilizar a mesma autorização para o mesmo escopo. Escopo exclusivo de criação fiscal inativa, separado do R3, de CADASTRAL e de entrega. |
| Endereço cadastral de Clientes | HD Externo | Importação, edição e releitura passaram em ensaio sintético da [PR #643](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/643). Clone `acb0e13b` reconstruído e tar `61174c77` reconferido no HD. Entrada direta em CPA passou com login, zero listagens antes do clique, busca por código e duas páginas distintas. Composição local #640 + #643 sobre `92f221d1`: 42/42 testes de sessão/interface e 9/9 em PostgreSQL 16 isolado, com edição cadastral e preservação após reimportação. [Recibo da composição](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7485714898). | No clone autenticado, concluir a troca 3Z → CPA e, com dados sintéticos, editar pelo formulário, reler após novo login, verificar perfil restrito e preservar fiscal/entrega. O destino de endereços reais depende de prova da finalidade CADASTRAL na origem. |
| Fornecedores, Grupo CPA | HD Externo | Recibo `c19777df`: dos 1.061 registros, 790 pertencem ao export candidato e 271 ao histórico separado. Dos 790, 789 correspondem aos mestres do manifesto `4905483e` e uma linha corresponde à exclusão registrada. Zero novo delta neste universo. | Revisar apenas novos insumos documentados. Os 271 históricos permanecem com a origem e as baixas da PR #626 seguem na linha própria. |
| Baixas de Fornecedores, EMP03, duas Empresas do manifesto | HD Externo | Manifesto `e9af1359` relido na VPS e vínculos revalidados em HML somente leitura (`d56f5d97`): 9.963 + 141 eventos, 128/128 e 8/8 vínculos, 789 fornecedores preservados e tabela de histórico ausente. IDs oficiais confirmados em somente leitura: CPA 9.963 e 3Z 141. Verificador vinculado a manifesto, destino, Grupo e ator passou 14/14 e recusou rótulos no lugar dos IDs (`21c5e972`). Ensaio integrado sintético de volume em PostgreSQL 16 sob trava real (`59b31886`): recuperação após 1.000, 10.104 eventos conciliados e 11 auditorias, replay sem escrita e acesso temporário encerrado. Chave de armazenamento conferida no manifesto real, zero colisões entre Empresas. Deltas candidatos recuperados (`c5905e81`): criação `2670a27e`, abertura `fd5857eb` e fechamento `6492b97a`. Variantes com destino de clone comprovaram RLS forçada, permissões por coluna e fechamento repetível, sem criar histórico. Falta vincular os hashes à ponte operacional, à comparação de acesso #642, ao supervisor e à proteção atual, com recuperação após falha e decisões específicas de acesso e escrita. Comparação e restauração da seção de acesso passaram 11/11 em teste offline (`98ef0f82`). No clone, RLS impediu a leitura do perfil pelo operador restrito antes de qualquer UPDATE. A prévia HML confirmou RLS forçada em `profiles`, sem política UPDATE/ALL nem login restrito com leitura e atualização de `permissoes`. Acesso dedicado passou em clone (`3612e448`): chamador sem acesso direto a profiles, função limitada a perfil/Grupo, RLS forçada, recusa de atualização direta e modo divergente, seção irmã preservada e objetos temporários removidos. Ensaio integrado sintético (`cb2040a7`): função #642 vinculada ao manifesto; interrupção após 1.000, fechamento recuperado sem escrita, 10.104 eventos em 11 auditorias e repetição sem escrita nem abertura. Delta de acesso vinculado à HML em revisão `0d38d350` (`94b422c8`): prévia `7f532713`, aplicação `af1fc0da`, limpeza `5a3c701a`. Variantes de clone recusaram UPDATE direto, impediram limpeza antes do fechamento e removeram objetos temporários. Em Linux, o helper da credencial temporária passou em recuperação entre processos sob trava e bloqueou retirada antes do fechamento simulado (`a4ee7b6d`). Integração da credencial ao supervisor passou em teste Linux com banco simulado (`2600896d`): recuperação sem carga, preservação do arquivo e recibo quando a prova de fechamento falha e retirada só após sucesso. Recuperação confirmada em PostgreSQL isolado com dados sintéticos após abertura e após revogação parcial (`01f79091`, `1b43869f`): retomada sem reabrir login, zero sessões e eventos, credencial retirada após comprovar fechamento. Em clone Windows R7 restaurado, variantes dos SQLs de acesso comprovaram restauração da seção, recusa de credencial antiga após NOLOGIN e remoção dos objetos temporários (`e904b23a`). Clone R8 (`791eb53f`) comprovou fechamento repetível da tabela antes da restauração do perfil e revogação da credencial; zero baixas gravadas. Clone R9 (`730ce431`): interrupção do processo filho após commit e recibo durável de fechamento da tabela. O supervisor conferiu o recibo e a ACL, repetiu o fechamento sem reabrir, restaurou a seção, revogou a credencial e removeu os objetos temporários. Zero baixas. Clone R10 (`ccdbb5a7`): outro processo recuperou a credencial protegida no HD, conferiu ACL/RLS, restaurou o perfil, removeu os objetos temporários e só então retirou a credencial. O supervisor de ensaio permaneceu ativo e forneceu a credencial administrativa do clone. Clone R11 (`d5fac585`): duas interrupções, recuperação das credenciais protegidas sem senha herdada, fechamento idempotente e hash agregado das permissões preservado. Zero baixas; controlador de ensaio permaneceu ativo. Componente Linux e credencial durável passaram em PostgreSQL 17 sintético isolado (`74413ad1`): duas interrupções, recuperação sem reabrir login, retirada após limpeza, RLS forçada e zero eventos. Backup `3e7ce19f` restaurado em PostgreSQL 17 Linux isolado (`0cc05588`): 17.472 Clientes, 789 Fornecedores, RLS forçada em perfis e tabela histórica ausente. Clone Linux restaurado (`296cfba9`): SQLs #642 vinculados ao destino de teste, interrupção após fechamento da tabela, retomada sem nova escrita, permissões restauradas e objetos temporários removidos. Zero baixas. Próximo do HD Externo: reunir autenticação por credencial durável, recibo e execução da carga no clone, revalidar o backup atual e encaminhar decisões específicas de acesso e escrita. Fixar proteção e folga e encaminhar decisões separadas de acesso e escrita. `e9af1359`: 9.963 e 141 em clone com aplicação, repetição e reversão; HML em leitura, zero existentes. Leitura estrutural `cc9dac3b` confirmou 128/128 e 8/8 vínculos oficiais. A prévia atual vinculada ao ator e destino em `1936c057` confirmou 9.963 + 141 pendentes, zero existentes e zero escritas (`e5d20fe0`). Modelo de abertura `b4ff647c` conferido. Delta privado renderizado `20f7f96f` ainda não localizado na VPS. [Recibo da PR #626](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/626#issuecomment-7388970767). | Recuperar o delta renderizado pelo canal privado e registrar seu SHA-256 integral, conferir ator, papel efetivo e identidade do destino e vincular proteção restaurada vigente a esta operação. A proteção pós-reativação `f450a827` conferiu 38/38 tabelas da HML no recibo `fbc15ef3`. O tar de ensaio `7b7e850c` passou na conferência SHA-256 na Nuvem. A prévia de leitura está concluída. O delta renderizado integra a decisão de escrita. A aplicação exige aprovação do executor, manifesto e delta exatos. Uma reversão exige decisão própria vinculada ao recibo da aplicação. Histórico sem efeito em saldo ou pagamento. A PR #642 (`3f76444f`) passou em ensaio sintético de RBAC com papel restrito. HD Externo deve repetir com o papel efetivo no clone restaurado antes da decisão de escrita. |
| Revenda, Grupo e vínculos por Empresa | HD Externo | 273 Produtos conciliados e ativos em HML. Dos 1.208 candidatos do export `44412eb3`, 270 códigos coincidem e 52 também coincidem em unidade e descrição. A revisão `08d46d20` tem 37 classes pendentes e zero autorizadas. | Obter evidência oficial de classe, Grupo, Setor e vínculo Produto–Empresa. Zero novos elegíveis no último recibo. Nuvem prepara o delta depois da conciliação desses vínculos. |
| Obras e ajustes por Empresa | HD Externo | 35.309 chaves de Obra, 84 sem Cliente único na origem. Dos 3.096 ajustes (`e4b5c762`), zero cruzam a chave completa, 1.536 têm candidato único só por Cliente/Item, e 1.560 não têm esse cruzamento. | Confirmar finalidade, Empresa e semântica da sequência na fonte. Manter os cruzamentos parciais pendentes. Nuvem revisa o delta depois do vínculo comprovado. |
| Locais de entrega de Clientes, recorte já criado em clone | HD Externo | Plano `af4003dc`, mapa `e4595fa5` e recibo `3de1a928`: 117 locais únicos e inativos na pós-imagem. A revisão dirigida `0581c860` encontrou nove eventos candidatos para oito locais, sem número ou país explícitos. | Obter documento ou export nativo de entrega com número separado e chave verificável. Cruzar UUID e pós-imagem com o estado atual e preservar edições posteriores. Manter os 117 inativos enquanto o complemento não estiver comprovado. |
| Preços SCI/Base44 por tabela e Empresa | Nuvem | Seis cabeçalhos SCI; oito ajustes em manifesto separado. | Conferir Produto–Empresa, unidade, vigência e escopo. Tabela 001 pendente de procedência. |
| Saldos de Estoque de Revenda | HD Externo | `SALDOS-REVENDA-001`: 1.473 linhas, 316 com correspondência por código em 270 Produtos, 1.157 sem correspondência. Das 316, 224 são ocorrências únicas e 92 são repetidas, sendo 84 com saldo divergente. Zero aptos. [Recibo](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/blob/fbe7bd5a340017895e7984417445b267dcbc4698/docs/HANDOFF_ATUAL.md#revenda--ocorrências-repetidas-separadas-05122026). | Priorizar o relatório nativo das 224 por Empresa, unidade, local e corte. A [migração 041](../server/migrations/041_produto_empresas_operacao.sql) define o vínculo ativo e habilitado para Produto compartilhado, com Empresa ativa do mesmo Grupo e unidade canônica compatível. A tabela está ausente no schema HML conferido. Nuvem conferiu os pacotes de clone `77403099` e `56bd6690`: ambos contêm o repositório compilado que consulta `produto_empresas`, e nenhum tar inclui o SQL 041. A presença do código no pacote não prepara o schema. Nuvem, base `ad0c24a2`: 2/2 no ensaio da migração 041 em PostgreSQL 16 descartável, incluindo o fluxo Produto de Grupo → Empresa → Orçamento → Pedido, sob RLS. A lista privada das 224 linhas está conferida no HD e na VPS. Falta cruzá-la com os relatórios nativos. O HD Externo confirmou a chave única `empresas(id, group_id)` na HML e ensaiou a 041 com rollback no clone restaurado (`2a0eb977`). A contraprova `428d6392` validou bloqueio restrito com o papel efetivo. Falta validar a política candidata com POST autenticado no tar exato. |
| Transferências de Estoque, EMP03 | HD Externo | Nuvem, `82d6bd18`: 21/21 testes sintéticos da política de movimentos e disponibilidade. Confirmados replay por origem, escopo, distinção entre saldo absoluto e delta e recusa de unidade sem conversão comprovada.  `TRANSFERENCIAS-EMP03-001`: quatro chaves, oito códigos de Produto, uma entrada e uma saída conciliadas em eventos distintos. Zero eventos com as duas pontas. [Recibo](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/blob/fbe7bd5a340017895e7984417445b267dcbc4698/docs/HANDOFF_ATUAL.md#transferências-emp03--fonte-candidata-de-origem-e-destino-05122026). | O relatório SCI associa `ESTOQUEORIGEM` e `ESTOQUEDESTINO` a `Empresas.CODIGOEMPRESA` no cabeçalho EXETPS (`96f44b18`). Para os quatro eventos EMP03, o HD Externo ainda precisa comprovar a ponte entre `NRLANCAMENTO` e `NUMEROTI` no leitor isolado e identificar os locais das duas pontas. Consulta privada de `AuditoriaSistema` validada no ScriptDom (`600cd2f3`), pendente de execução pelo HD Externo em leitor isolado com as três bases de trabalho em somente leitura. O formulário atual cria `TransferenciaFilial` e movimentos operacionais. O destino do histórico ainda precisa ser definido e validado sem alterar saldo atual. Validar Produto, data, quantidade e unidade antes do pareamento. Manter eventos separados do saldo no corte. |
| Compras, fiscal e Pedidos, EMP01–05 | Nuvem | Recortes de origem no inventário acima. | Resolver documento, Empresa, item e vínculos oficiais; conciliar por documento e corte. |
| Contas a Receber, EMP01–05 | HD Externo | Contagens de origem inventariadas; `finance-temp.tar.gz` cobre MDF/LDF de TID_TEMP, com variante distinta preservada. Nuvem, `69c1cffc`: 20/20 testes sintéticos de títulos e API passaram, incluindo reexecução de baixa, preservação do histórico no estorno, identidade por parcela e isolamento por Empresa. | Obter relatório nativo de Clientes por Empresa, modalidade e corte. CTARECEB.exe comprova a conversão nativa de movimento/vencimento/baixa a partir de 1800-12-28 (`e9b974a9`); baixa zero não é data de pagamento. A faixa de movimento da EMP03 termina em 2026-08-19, o que não define um corte aceito nem prova saldo. Em EMP03, conciliar separadamente 7.130 títulos sem baixa e 367 parcelas de cartão sem baixa. Boleto exige chave de remessa/retorno do banco e período. Cartão exige comprovante de operadora e liame com Empresa e parcela. Conciliar eventos, estornos e saldo antes de liberar lote. |
| EMP03 — variante de trabalho de Obras na VPS | HD Externo | Par de 8.301.314.048 bytes arquivado no HD, com SHA-256 de ambos os arquivos conferido por leitura integral. O contêiner encerrado de Obras ainda referencia o diretório da VPS. [Recibo](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/blob/fbe7bd5a340017895e7984417445b267dcbc4698/docs/HANDOFF_ATUAL.md#hd-externo--variante-emp03-arquivada-e-conferida-04122026). | Validar abertura em cópia de trabalho no leitor isolado e comprovar ausência de dependência do contêiner antes de qualquer retirada. A cópia original e a montagem seguem preservadas. Zero bytes liberados na VPS. |
| Tars físicos históricos PostgreSQL 16 | HD Externo | Dois tars da VPS arquivados no HD e conferidos por SHA-256: 349.614.080 e 349.552.640 bytes. Ambos abriram isoladamente. No controle de cinco bancos e 122 tabelas, 121 contagens coincidiram. Uma tabela histórica tem 500 linhas no corte `26dd7e5c` e 200 no `9660c0f4`, com os 200 IDs e horários confirmados no maior. [Recibo](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/blob/fbe7bd5a340017895e7984417445b267dcbc4698/docs/HANDOFF_ATUAL.md#hd-externo--controles-dos-cortes-históricos-pg16-04122026). | Preservar ambos os cortes, apurar a divergência e preservar a imagem PostgreSQL 16.15 referenciada no procedimento de recuperação. Mesmo se os três arquivos liberassem 865.280.000 bytes, faltariam 507.540.550 bytes para o backup novo na medição registrada. [Dependências e folga](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/blob/fbe7bd5a340017895e7984417445b267dcbc4698/docs/HANDOFF_ATUAL.md#hd-externo--collation-de-origem-e-dependência-de-recuperação-04122026). PGDATA ativo fora do escopo. Zero bytes liberados. O backup novo continua pendente. |
| Runtimes e evidências do executor Chrome | HD Externo | Pacote Chrome/Node de 260.684.487 bytes e ZIP Chrome de Fornecedores de 208.082.347 bytes arquivados no HD com SHA-256 conferido. Dois logs e nove arquivos de trabalho foram arquivados à parte. [Recibos](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/blob/fbe7bd5a340017895e7984417445b267dcbc4698/docs/HANDOFF_ATUAL.md#hd-externo--runtimes-antigos-arquivados-no-hd-04122026). | Confirmar dependências e os bytes efetivamente recuperáveis no volume do agendador antes de avaliar retirada. Os pacotes de runtime não abrangem perfis, checkouts ou caches. Zero bytes liberados. A proteção nova continua pendente. |
| Par MDF/LDF EMP03 | HD Externo | 8.301.314.048 bytes representados na VPS por par-base de variante distinta mais pacote diferencial de 12.068.011 bytes. Reconstrução em fluxo conferiu ambos os hashes do par do HD. O tar autônomo e a cópia integral preparada permanecem no HD. [Recibo](HANDOFF_ATUAL.md). | Preservar o par-base, o manifesto e os blocos. A confirmação do transporte não confirma abertura SQL. Priorizar leitor SQL x86-64 isolado com acesso ao HD, que já tem 137.388.457.984 bytes livres. Falta confirmar um runtime compatível no HD. Se a opção for a VPS, usar volume privado separado com 20 GiB efetivamente livres. Os seis arquivos somam 14.227.734.528 bytes e deixam 7.247.101.952 para runtime, logs e exports. A partição atual compartilha o espaço do backup e o leitor parado contém outra variante. HD Externo valida a opção disponível e os hashes antes de abrir as cópias. |
| Cinco itens do acervo acima de 256 MiB fora do recorte MDF/LDF | HD Externo | Três tars de Auditoria, EMP01 e EMP03 já conferidos na VPS, 1.975.294.213 bytes. A mídia SQL Server e o ZIP PostgreSQL de ensaio somam 1.843.127.592 bytes e ficam no HD. [Recibo](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/blob/fbe7bd5a340017895e7984417445b267dcbc4698/docs/HANDOFF_ATUAL.md#hd-externo--fila-dos-cinco-itens-grandes-não-sql-reconciliada-04122026). | Reaproveitar os tars na VPS sem novo envio. Manter os outros dois itens no HD enquanto não houver dependência comprovada. O recibo de 05/12 confirma cobertura das seis variantes MDF/LDF deste recorte e 1.073.689.781 bytes de transporte histórico. A EMP03 foi conferida por reconstrução em fluxo. A abertura em leitor isolado segue pendente. |
| Extração antiga do legado na VPS | HD Externo | 1.839/1.839 arquivos equivalentes no HD por caminho, tamanho e SHA-256. Retirada autorizada e executada somente na extração. Ganho medido de 2.442.518.528 bytes. [Recibo](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/blob/fbe7bd5a340017895e7984417445b267dcbc4698/docs/HANDOFF_ATUAL.md#hd-externo--espaço-liberado-e-backup-fresco-restaurado-04122026). | Folga após backup: 23.769.460.736 bytes. Preservar a folga antes de qualquer envio bruto. |
| Auditoria, TEMP, TIDDF, instaladores, ferramentas e demais históricos | HD Externo | Mantidos no inventário físico de 1.857 caminhos. | Preservar variantes e resolver proveniência, chave, escopo e contrato antes de propor carga. |

Prova sintética da Nuvem em `3657d40a`: 21 testes de política de movimentos e disponibilidade passaram. Cobrem repetição pela mesma origem, isolamento por Empresa, pontas no mesmo Grupo, ajuste como saldo absoluto e unidades incompatíveis. O HD Externo ainda precisa conciliar as 1.473 linhas de saldo e os quatro eventos EMP03 com os IDs oficiais e o corte de origem.

Nesta fila, os recibos de 1.500 Clientes e 10.104 baixas comprovam ensaio e prévia. Carga e aceite exigem recibos próprios. A prova histórica `15d69ea3` validou 38/38 tabelas e controles de acesso em clone. A proteção fresca depende da folga dinâmica registrada no [HANDOFF](HANDOFF_ATUAL.md).

## Ordem de ensaio e conciliação em 03/12/2026

1. Confirmar Grupo e Empresas pelos IDs oficiais e congelar origem, corte e filtro por manifesto. Guardar código legado como texto, inclusive zeros à esquerda. Para novos códigos internos, usar a sequência atômica do contrato aplicável. Separar registros sem correspondência e manter as variantes no inventário.
2. Ensaiar no clone a reativação dos 1.500 mestres já existentes com o binário oficial. Clientes novos seguem a conciliação por identidade no Grupo. Aplicar contatos, documentos, fiscal e locais depois de resolver o ID do mestre, com deduplicação por chave nativa e comparação de edições posteriores. Obras dependem da semântica da sequência e de Empresa comprovada.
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

O [recibo da contraprova](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/commit/907e11c2) confirma oito de oito vínculos únicos de Empresa histórica, Produto e Unidade no clone restaurado. A próxima prova é a leitura pelo serviço HTTP, com recusa fora do escopo e preço vigente do pedido idêntico antes e depois.

Os oito eventos do recorte `0e1f390e` pertencem ao histórico de Preços. A consulta futura fica no módulo de Preços e usa uma projeção histórica própria. O destino vigente da migration 013 segue responsável por tabelas e itens aplicáveis a vendas.

- Identidade do evento: fonte, Grupo, Empresa histórica e chave nativa literal. A repetição da chave com conteúdo igual reaproveita o evento. Divergência vai para conciliação.
- Vínculos: Produto e Unidade por ID oficial, validados no mesmo Grupo. Exigir o vínculo de origem e a Empresa do evento, inclusive quando o Produto for mestre compartilhado. Preservar o código literal.
- Acesso inicial: leitura por Empresa explícita e autorizada. A consolidação depende de contrato próprio. O hash `adaccaf5` identifica o recibo privado do protótipo. A prova de ACL está no recibo `25f1bd7f`. O teste HTTP deve conferir página, isolamento, ausência de escrita e ausência de efeito no preço aplicado ao pedido.
- Para preparar carga, o HD Externo confere os vínculos individuais no manifesto privado. A Nuvem valida o contrato, a autorização e a deduplicação com dados sintéticos antes de propor escrita.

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
