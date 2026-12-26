# Matriz do Legado por Tela — Frontend × Contrato HTTP/BFF × RBAC

- **Base canônica:** `codex/casa-fechamento-hml-20261114` @ `b2632b5e`
- **Referências:** [`docs/LEGADO_MAPEAMENTO_CANONICO_RASCUNHO.md`](LEGADO_MAPEAMENTO_CANONICO_RASCUNHO.md), [`docs/HANDOFF_ATUAL.md`](HANDOFF_ATUAL.md) e PR `#601`
- **Escopo:** priorização dos seis domínios operacionais — **Clientes e Endereços**, **Fornecedores**, **Produtos de Revenda**, **Obras**, **Preços** e **Contas a Receber**.
- **Regra de coordenação:** nenhuma tela implementa persistência para campo sem contrato HTTP/BFF acordado com a Nuvem (Codex) e sem preservação de dados existentes (fail-closed, sem descarte silencioso e sem storage paralelo). Apenas dados sintéticos em provas; dados reais permanecem fora do GitHub.

---

## 1. Clientes e Endereços

- **Telas / Componentes oficiais:**
  - `src/components/cadastros/CadastroClienteCompleto.jsx` (Dados Gerais, Contatos, Endereços, Fiscal/Revisão)
  - `src/components/cadastros/GerenciarEnderecosClienteForm.jsx` (CRUD de locais em rascunho + commit via API)
  - `src/components/cadastros/ClienteLocaisRevisao.jsx` (revisão de locais recuperados/incompletos)
- **Adapter / Contrato HTTP:** `src/api/clienteHttpPayload.js` ↔ `server/src/repositories/clienteTypes.ts`, `server/src/repositories/clienteLocalTypes.ts`, `server/src/services/clienteService.ts`, `server/src/services/clienteLocalService.ts`, `server/src/services/clienteLocalBatch.ts`
- **Status HTTP:** **ATIVO** (`GET/POST/PATCH /api/v1/clientes`, `GET/POST/PATCH /api/v1/clientes/:id/locais`, `POST /api/v1/clientes/:id/locais/sync`, `PUT /api/v1/clientes/:id/contatos`). Candidata `117b6ac0` comprovada 6/6 no clone sintético (`61a6017e`) e publicada anteriormente. HML agora serve `f59946e3`; aceite autenticado da grade e do formulário em Grupo CPA, CPA e 3Z ainda pendente.

| Campo de origem (legado) | Campo editável no ERP (tela / BFF) | Perfil autorizado (RBAC) | Validação após salvar | Status / Contrato |
| --- | --- | --- | --- | --- |
| `CODIGOCLIENTE` / `legacy_id` / `source_system` | `codigo` (sequencial interno) + metadados imutáveis de procedência (`codigo_legado`, `legacy_id`, `source_system`, `migration_batch`) | `Cadastros.Cliente.visualizar` / `criar` / `editar` (`cadastros.cliente.*`); `importar` explícito | `PATCH /api/v1/clientes/:id` preserva `codigo`, `legacy_id` e procedência; releitura em nova sessão confirma igualdade | **Alinhado** |
| `RAZAOSOCIAL`, `NOMEGUERRA`, CPF/CNPJ, IE/IM, e-mail, telefone/celular | `Dados Gerais` (`razao_social`, `nome_fantasia`, `nome`, `tipo`, `documento`, `inscricao_estadual`, `inscricao_municipal`, `email`, `telefone`, `celular`, `status`, `observacoes`) | `Cadastros.Cliente.editar` (perfil restrito somente `visualizar` recebe botão `Editar` desabilitado e HTTP `403`) | Validação CPF/CNPJ (`chk_clientes_documento_tipo`), unicidade por Grupo (`uq_clientes_group_documento`), auditoria atômica e releitura via `GET /api/v1/clientes/:id` | **Alinhado** |
| `ClientesTelefones` (canais estruturados) | Aba `Contatos` → `contatos[]` JSONB (`tipo`, `nome`, `cargo`, `departamento`, `valor`, `ramal`, `principal`, `observacao`) | `Cadastros.Cliente.editar` (`PUT /api/v1/clientes/:id/contatos` com CAS `expectedVersion`) | CAS de 64 hex impede sobrescrita concorrente; validação `clienteContatoSchema` rejeita e-mail inválido sem perda dos demais canais | **Alinhado** (5 e-mails legados em revisão de formato) |
| Endereço `CADASTRAL` (pendente comprovação nativa em `CADCLI.EXE` / EXETPS) | `Dados Gerais` exibe resumo somente leitura (`#cliente-endereco-cadastral`) + botão `Abrir endereços do cliente` → aba `Endereços` (`nome`/`apelido`, `cep`, `logradouro`, `numero`, `complemento`, `bairro`, `cidade`, `uf`/`estado`, `pais`, `referencia`/`observacoes`, `latitude`, `longitude`, `coordinate_source`, `finalidades`) | `Cadastros.cliente_local.visualizar` / `criar` / `editar` / `inativar` / `principal` (`Cliente.editar` **não** concede edição de locais) | `POST /api/v1/clientes/:id/locais/sync` ou `PATCH /api/v1/clientes/:id/locais/:localId` pelo ID persistido; releitura em nova sessão; preserva `FISCAL`, `COBRANCA` e `ENTREGA` intactos; perfil restrito retorna HTTP `403` | **Tela e BFF alinhados (`117b6ac0`)**; origem nativa real pendente pelo HD Externo |
| Endereços `FISCAL`, `COBRANCA`, `ENTREGA`, `CORRESPONDENCIA`, `OUTRO` | Aba `Endereços` + `ClienteLocaisRevisao` (para incompletos `endereco_incompleto=true`) | `Cadastros.cliente_local.*` (alterar `tipo_endereco`/finalidade ou `principal` exige `cliente_local.principal`) | Finalidades distintas preservadas (`finalidadesDoEndereco`); `OUTRO` único por cliente; incompletos não ganham defaults sintéticos nem ativação automática | **Alinhado** |
| Extras logísticos da UI (`horario_inicio`, `horario_fim`, `contato_nome`, `contato_telefone`, `tipo_descarga`, `janela_entrega_preferencial`, `mapa_url`) | Exibidos em `GerenciarEnderecosClienteForm.jsx`, porém **bloqueados fail-closed** em HTTP (`CLIENTE_HTTP_UNSUPPORTED_FIELDS` / 422) | N/A até extensão BFF | Bloqueio antes da escrita sem descarte silencioso | **Combinar contrato com a Nuvem** se operação exigir persistência no BFF |
| Elegibilidade `Cliente × Empresa` (`3Z` / `CPA`) | `cliente_empresas` (`situacao_comercial`, `habilitado_operacao`, `bloqueado`, `tabela_preco_id`, `condicao_pagamento_id`) | `cadastros.cliente-empresa.*` (`visualizar`, `criar`, `editar`, `inativar`, `restaurar`, `bloquear`) | Releitura na troca `3Z → CPA` mantém mestre compartilhado e escopo da Empresa | **Pendente regra/export legado** (17.472 mestres com 0 vínculos na prévia HML) |

---

## 2. Fornecedores

- **Telas / Componentes oficiais:** `src/components/cadastros/CadastroFornecedorCompleto.jsx` + seções (`FornecedorDadosGeraisSection`, `FornecedorContatoEnderecoSection`, `FornecedorBancarioSection`, `PainelDinamicoFornecedor.jsx`).
- **Adapter / Contrato HTTP:** `src/api/httpApiClient.js` (`fornecedores.list` e `fornecedores.get`, linhas 1138–1145) ↔ `server/src/api/fornecedorRoutes.ts`, `server/src/repositories/fornecedorTypes.ts`, `server/src/services/fornecedorService.ts`.
- **Status HTTP:** **SOMENTE LEITURA + IMPORTAÇÃO/REVERSÃO** (marcador de leitura conferido no runtime HML `f59946e3`; `fornecedorRoutes.ts:20` proíbe explicitamente usar o contrato reduzido de importação como salvamento geral da UI).

| Campo de origem (legado) | Campo editável no ERP (tela / BFF) | Perfil autorizado (RBAC) | Validação após salvar | Status / Contrato |
| --- | --- | --- | --- | --- |
| `CODIGOFORNEC`, `CGCFORNEC`, `tipo_pessoa`, `nome`, `razao_social`, `nome_fantasia`, `email`, `telefone`, `whatsapp`, `contato_responsavel` | `CadastroFornecedorCompleto.jsx` (seção Dados Gerais e Contato) / BFF hoje aceita apenas `POST /api/v1/fornecedores/importar` e leitura `GET /api/v1/fornecedores[/:id]` | `Cadastros.Fornecedor.visualizar` / `criar` / `editar` (RBAC por campo: `documento`, `contato`) | Hoje a escrita geral via UI **não** possui `POST/PATCH /api/v1/fornecedores` | **Combinar contrato com a Nuvem** (`POST/PATCH /api/v1/fornecedores` + revisão otimista `revision`) |
| Endereço principal e `endereco_cobranca` (`endereco`, `bairro`, `cidade`, `estado`, `cep`) | `FornecedorContatoEnderecoSection` (`canEditBilling`) | `Cadastros.Fornecedor.editar` + permissão de campo cobrança | Conferir releitura via `GET /api/v1/fornecedores/:id` e preservação de `legacy_id`/`codigo_legado` | **Combinar contrato com a Nuvem** (edição HTTP) |
| Campos fiscais (`inscricao_estadual`, `inscricao_municipal`, `rg`, `simples_nacional`, `regime_tributario`) | Exibidos em `CadastroFornecedorCompleto.jsx` (`canEditRg`, `canEditSimplesNacional`) — **ausentes** em `fornecedorTypes.ts` | `Cadastros.Fornecedor.editar` + permissões de campo sensível | Não descartar nem persistir fora do BFF | **Combinar contrato com a Nuvem** (extensão de schema/migration) |
| Dados bancários (`banco`, `agencia`, `conta`, `chave_pix`, favorecido) | Exibidos em `FornecedorBancarioSection` (`canEditBankData`) — **ausentes** em `fornecedorTypes.ts` | Permissão própria de dados bancários (`canEditBankData`) + auditoria obrigatória | Exige validação server-side, máscara/auditoria sanitizada e releitura em nova sessão | **Combinar contrato com a Nuvem** antes de habilitar edição HTTP |
| Baixas históricas de Fornecedores (`9.963` CPA + `141` 3Z) | Escopo histórico/auditoria (não editável no formulário de cadastro) | Janela/decisão específica de acesso e carga (HD Externo + Nuvem) | Zero alteração em saldo atual, títulos ou pagamentos | **Separado do formulário** |

---

## 3. Produtos de Revenda

- **Telas / Componentes oficiais:** `src/components/cadastros/ProdutoFormV22_Completo.jsx` (e `VisualizadorProdutos.jsx`, `ProdutoEmpresaOperacaoSection`, `ProdutoRelationsDamSection`, `AbaConversoesProduto.jsx`, `AbaEcommerceProduto.jsx`).
- **Adapter / Contrato HTTP:** `getHttpProdutoApi` (`VITE_ERP_HTTP_PRODUTO=true` opt-in; lista ainda com `frontendHttp: false` em `/api/v1/meta`) ↔ `server/src/repositories/produtoTypes.ts`, `server/src/services/produtoService.ts`, `server/src/services/produtoMidiaFlow.ts`.
- **Status HTTP:** **PREPARADO NO BFF** (`006`–`008`, `018`–`024`, `041_produto_empresas_operacao.sql`), opt-in no formulário; grade de Produtos ainda depende de PR `#620` (`4068f692`, Unidade e Classificação) e ativação controlada.

| Campo de origem (legado) | Campo editável no ERP (tela / BFF) | Perfil autorizado (RBAC) | Validação após salvar | Status / Contrato |
| --- | --- | --- | --- | --- |
| Código legado, código de barras, descrição, `tipo_item='Revenda'`, `unidade_medida` / `unidade_principal`, `grupo_produto` / `grupo_legado`, `marca_id` | `ProdutoFormV22_Completo.jsx` ↔ `produtoCreateSchema` / `PATCH /api/v1/produtos/:id` | `Cadastros.Produto.visualizar` / `criar` / `editar` / `inativar` | Preserva `codigo`, `codigo_legado`, `source_system`, `unidade_medida_id` e `grupo_produto_id`; releitura em nova sessão na grade e no formulário | **Alinhado no BFF**; integrar `#620` para grade |
| Campos técnicos e comerciais (`material`, `liga`, `norma_tecnica`, `descricao_tecnica`, `descricao_comercial`, `titulo_seo`, `descricao_seo`, `embalagem_tipo`, `multiplo_venda`, `quantidade_minima_venda`, `permite_fracionamento`, `unidades_secundarias`, `fatores_conversao`) | Abas Técnica, Conversões e E-commerce em `ProdutoFormV22_Completo.jsx` ↔ `produtoTypes.ts` | `Cadastros.Produto.editar`; workflow de catálogo usa `aprovar-conteudo`, `publicar`, `reprocessar`, `descartar` | Validação numérica não negativa / positiva (`multiplo_venda > 0`), auditoria e releitura via API | **Alinhado** |
| Operação por Empresa (`habilitado_operacao`, `ativo` em `produto_empresas`) | `ProdutoEmpresaOperacaoSection` (`041_produto_empresas_operacao.sql`, `ENABLE_PRODUTO_EMPRESA`) | `Cadastros.Produto.vincular-empresa` | Isolamento por Empresa (`3Z` ≠ `CPA`); nunca habilita automaticamente todas as empresas | **Alinhado no BFF** (ativação controlada) |
| Mídias / Fotos (`produto_midias` DAM) | `ProdutoRelationsDamSection` (upload direto na aba principal está `disabled={isHttpBackendMode}`) | `Cadastros.Produto.editar` | Reserva de upload + `sha256` + MIME/tamanho validados no backend (`020`–`022`) | **Alinhado via DAM** (não reativar upload legado em HTTP) |
| Preço de venda / custo no cadastro de Produto | **Não** persistir no mestre `produtos` (regra canônica) | Custo/margem exigem permissão própria; preço pertence a `tabelas_preco` | Alteração de produto não sobrescreve tabela de preço vigente | **Regra fechada** |
| Saldo de estoque inicial (224 códigos Revenda) | Estoque por Empresa/local/unidade de saldo (módulo Estoque, fora do mestre Produto) | Permissão específica de Estoque/Migração | Aguarda relatório de inventário SCI com Empresa, local, unidade do saldo e corte | **Bloqueado por fonte nativa** |

---

## 4. Obras

- **Telas / Componentes oficiais:** **não há formulário dedicado de cadastro/edição de Obra em `src/components/cadastros/`**. Hoje Obras são consumidas em leitura/seleção em `src/components/comercial/CentralCliente360Panel.jsx` e `src/components/comercial/PedidoCanonicoPanel.jsx`.
- **Adapter / Contrato HTTP:** `server/src/api/router.ts:776-945` (`/api/v1/clientes/:clienteId/obras`, `/empresas/:empresaId`, `/locais/:localId`, `/locais/:localId/principal`) ↔ `server/src/repositories/obraTypes.ts`, `server/src/services/obraService.ts`.
- **Status HTTP:** **ATIVO NO BFF** (`012_obras.sql`); **falta camada de escrita na UI e no `httpApiClient.js`**.

| Campo de origem (legado) | Campo editável no ERP (tela / BFF) | Perfil autorizado (RBAC) | Validação após salvar | Status / Contrato |
| --- | --- | --- | --- | --- |
| Nome da obra, status, observação (`35.309` chaves legadas; `84` sem Cliente único) | BFF: `nome`, `status` (`OBRA_STATUS`), `observacao`, `confirm_possible_duplicate`, `origem`, `legacy_id`/`legacy_code`/`source_system`/`migration_batch` — **sem tela de edição ainda** | `obraService.ts`: `visualizar`, `criar`, `editar`, `inativar`, `restaurar` | `PATCH /api/v1/clientes/:clienteId/obras/:obraId` + releitura em nova sessão | **Combinar UI + contrato de cliente HTTP com a Nuvem** (reaproveitar `CentralCliente360` / aba do Cliente, sem duplicar módulo) |
| Endereços da Obra (`obra_locais`) | BFF exige `locais[]` com `cliente_local_id` (UUID já persistido em `cliente_locais`), `uso_na_obra` (`OBRA_USOS`) e exatamente 1 `principal=true` | `vincular-local`, `principal` | Nunca duplicar endereço fora de `cliente_locais`; rejeitar `(cliente_local_id, uso_na_obra)` duplicado | **Alinhado no BFF**; falta seletor na UI |
| Vínculo `Obra × Empresa` (`obra_empresas`) | BFF: `POST/DELETE/restore /api/v1/clientes/:clienteId/obras/:obraId/empresas/:empresaId` | `vincular-empresa` | Isolamento por Empresa (`3Z` ≠ `CPA`) | **Alinhado no BFF**; pendente confirmação de Empresa/finalidade na fonte legada (EMP03) |

### Obras — contrato para o Antigravity (08/12/2026)

A entrada proposta de gestão fica na Central do Cliente 360, no contexto do Cliente e após a revisão da #651. O seletor do Pedido mantém seu uso operacional. A interface deve chamar o cliente HTTP existente em padrão de sessão e escopo, com um adaptador de Obras em `httpApiClient.js`.

- Listar com `GET /api/v1/clientes/:clienteId/obras`, usando `search`, `limit` e `offset`. No Pedido, usar `operacional=true` com Empresa selecionada. Invalidar a consulta na troca de Cliente, Empresa ou sessão.
- Criar e editar por `POST` da coleção e `PATCH /:obraId`. Usar IDs persistidos de `cliente_locais` e os vínculos de finalidade do serviço. Atualização de endereço do Cliente usa o fluxo próprio de locais.
- Vínculos operacionais usam `/empresas/:empresaId` e exigem permissão de vínculo e elegibilidade do Cliente naquela Empresa. A atribuição de EMP03 exige prova nativa. Manter os 84 registros sem Cliente único na conciliação.
- Após salvar, reler pelo ID e conferir código, endereço principal, Empresa autorizada e recusa com perfil restrito. O Codex verificou 7/7 testes dos contratos existentes, incluindo rollback de auditoria e concorrência de código/endereço principal. Antigravity prepara a ligação da tela. HD Externo confirma origem e vínculos do lote.


---

## 5. Preços (Tabelas de Preço e Ajustes Históricos)

- **Telas / Componentes oficiais:** `src/components/cadastros/TabelaPrecoFormCompleto.jsx` (e `TabelaPrecoForm.jsx`).
- **Adapter / Contrato HTTP:** `src/api/httpApiClient.js:676` (`GET /api/v1/tabelas-preco`, leitura) ↔ `server/src/repositories/tabelaPrecoTypes.ts`, `server/src/services/tabelaPrecoService.ts`; PR `#609` (`9e0a59f8`, gravação atômica cabeçalho + itens) e PR `#630` (`25d77136` / `8fb088677`, consulta somente leitura de ajustes históricos).
- **Status HTTP:** **ATIVO NO BFF PARA TABELAS VIGENTES** (`013_tabelas_preco.sql`), porém `TabelaPrecoFormCompleto.jsx` ainda usa `createInContext`/`updateInContext`/`deleteInContext` (e apaga/recria itens sequencialmente nas linhas 409–431, sem usar a rota atômica HTTP).

| Campo de origem (legado) | Campo editável no ERP (tela / BFF) | Perfil autorizado (RBAC) | Validação após salvar | Status / Contrato |
| --- | --- | --- | --- | --- |
| Cabeçalho (`nome`, `descricao`, `vigencia_inicio`, `vigencia_fim`, `moeda='BRL'`, `codigo`, `codigo_tabela_legado`) | `TabelaPrecoFormCompleto.jsx` ↔ `tabelaPrecoCreateSchema` / `tabelaPrecoUpdateSchema` | `Cadastros.TabelaPreco.visualizar` / `criar` / `editar` / `excluir`; `codigo_tabela_legado` exige `hasFieldPermission` ou admin | Validar `vigencia_fim >= vigencia_inicio`, código único concorrente, auditoria e releitura via `GET /api/v1/tabelas-preco` | **Combinar ligação HTTP atômica com a Nuvem** (integrar PR `#609` e substituir delete+recreate de itens na UI) |
| Itens da tabela (`produto_id`, `unidade_medida_id`, `preco`) | Grade de itens em `TabelaPrecoFormCompleto.jsx` ↔ `tabelaPrecoItemCreateSchema` / `tabelaPrecoItemUpdateSchema` | `Cadastros.TabelaPreco.editar` | Conferir `GET /api/v1/tabelas-preco/preco-cliente` e snapshot de Pedido intacto antes/depois | **Combinar contrato HTTP na UI** |
| Vínculo `Tabela × Empresa` (`tabela_preco_empresas`, `eh_padrao`) | Seleção de empresas/padrão na tabela ↔ `TabelaPrecoEmpresa` | `Cadastros.TabelaPreco.editar` (escopo autorizado) | Isolamento `3Z` ≠ `CPA`; padrão único por Empresa | **Alinhado no BFF** |
| Ajustes históricos de Preços (PR `#630`) | Consulta somente leitura (sem edição; nunca retroage) | Permissão específica de leitura de histórico (fail-closed) | 0 escrita (`DELETE`/`UPDATE` recusados), preço vigente e snapshot de pedido inalterados | **Aguarda integração/bootstrap `#630` pela Nuvem** antes de exibir na UI |

---

## 6. Contas a Receber

- **Telas / Componentes oficiais:** `src/components/financeiro/ContasReceberTab.jsx`, `ContaReceberForm.jsx`, `ContaReceberDadosGerais.jsx`, `ContaReceberFinanceiroSection.jsx`, `ContaReceberVinculosSection.jsx`, `contaReceberSchema.jsx`.
- **Adapter / Contrato HTTP:** **não há rota HTTP canônica montada em `server/src/api/router.ts` nem client em `src/api/httpApiClient.js`** para `ContaReceber` (há provas sintéticas de títulos/baixas/estorno na frente da Nuvem em `69c1cffc`, ainda fora do runtime principal).
- **Status HTTP:** **PENDENTE DE CONTRATO E MONTAGEM NO BFF** (a UI atual opera em contexto local/Base44).

| Campo de origem (legado) | Campo editável no ERP (tela / BFF) | Perfil autorizado (RBAC) | Validação após salvar | Status / Contrato |
| --- | --- | --- | --- | --- |
| Título / Parcela (`descricao`, `cliente_id`, `empresa_id`, `valor`, `data_emissao`, `data_vencimento`, `centro_custo_id`, `plano_contas_id`) | `ContaReceberForm.jsx` (`contaReceberSchema.jsx`) — **sem endpoint HTTP em `router.ts`** | `Financeiro.ContaReceber.visualizar` / `criar` / `editar` (fail-closed) | Validar `valor > 0`, `empresa_id` pertencente ao `group_id` autorizado, auditoria e releitura em nova sessão | **Combinar contrato HTTP completo com a Nuvem** antes de migrar a tela |
| Baixa / Recebimento parcial e quitação (`valor_recebido`, forma de pagamento, data, estorno) | Ações em `ContasReceberTab.jsx` / `CaixaCentralLiquidacao` | `Financeiro.ContaReceber.receber`/`baixar`/`liquidar`, `baixar_multiplos`, `enviar_caixa`, `exportar`; segregação de funções (criador ≠ aprovador/baixa quando política exigir) | Reenvio idempotente sem duplicata; estorno preserva histórico sem delete físico; saldo zero confirmado em nova sessão | **Combinar contrato HTTP + RBAC com a Nuvem** |
| Chaves legadas de Boleto (remessa/retorno bancário) e Cartão (operadora + parcela; `7.130` títulos + `367` parcelas EMP03) | Campos de conciliação/identidade externa — **ausentes** no schema da UI | Permissão específica de conciliação/migração | Conciliação de eventos, estornos e saldo antes de qualquer carga | **Bloqueado por fonte nativa + contrato BFF** |

### Carteira SCI e Comercial 360 — fronteira do contrato (08/12/2026)

| Operação | Contrato e prova |
| --- | --- |
| Título vinculado a Pedido | O fluxo Comercial 360 já usa `GET /api/v1/pedidos/:id/titulos` e `POST /api/v1/pedidos/:id/titulos/baixa`. A baixa recebe `parcela`, identificador `evento` e `valor` decimal. Exige empresa e permissão efetivas. Reenvio com o mesmo evento e valor relê os títulos. Valor divergente para o mesmo evento ou acima do saldo gera conflito. |
| Carteira histórica | Preparar a prévia somente após o relatório nativo do SCI por empresa, modalidade e corte conforme o [mapa canônico](LEGADO_MAPEAMENTO_CANONICO_RASCUNHO.md). Resolver o Cliente pelo ID mestre e vincular Pedido apenas com prova. Parcelas sem vínculo e chaves ambíguas ficam em revisão, com valor e motivo preservados no canal privado. |
| Estorno e conciliação | O endpoint de baixa de Pedido não cobre estorno. O contrato para a carteira precisa registrar o estorno com referência à baixa original, preservar a auditoria e reconciliar os totais no corte. Confirmar como boleto e cartão identificam eventos antes de decidir a representação persistida. |
| Aceite | No Comercial 360, conferir baixa parcial, quitação, saldo zero após nova sessão e reenvio sem duplicidade em CPA e 3Z. Na carteira SCI, comparar totais por empresa e modalidade e validar acesso restrito antes de ligar a UI. |

No backend atual, passaram 13/13 testes sintéticos de leitura de títulos e composição Comercial–Expedição. O aceite autenticado da jornada completa continua pendente. HD Externo obtém o relatório SCI. Codex prepara a prévia e o contrato da carteira após conciliar a fonte. Antigravity reutiliza o formulário oficial após esse contrato.


---

## 7. Resumo de contratos a combinar com a Nuvem (Codex) antes de alterar telas

1. **Fornecedores (`CadastroFornecedorCompleto.jsx`):** definir `POST/PATCH /api/v1/fornecedores` (além de `/importar`) incluindo decisão de schema/RBAC para campos fiscais e dados bancários.
2. **Preços (`TabelaPrecoFormCompleto.jsx`):** alinhar integração do salvamento atômico cabeçalho + itens (PR `#609`) no `httpApiClient.js` para eliminar delete+recreate sequencial na UI, e confirmar rota final somente leitura do histórico (PR `#630`).
3. **Obras:** alinhar entrada única de criação/edição de Obra (no contexto do Cliente / Central 360) consumindo `/api/v1/clientes/:clienteId/obras` e reutilizando exclusivamente `cliente_locais`.
4. **Contas a Receber (`ContasReceberTab.jsx` / `ContaReceberForm.jsx`):** aguardar montagem oficial do contrato HTTP de títulos, baixas parciais, quitação e estorno (com idempotência e RBAC granular) antes de ligar escrita HTTP na UI.
5. **Clientes — extras logísticos de `GerenciarEnderecosClienteForm.jsx`:** decidir se `horario_inicio`, `horario_fim`, `contato_nome`, `contato_telefone`, `tipo_descarga`, `janela_entrega_preferencial` e `mapa_url` entram em extensão de `cliente_locais` ou permanecem explicitamente bloqueados (`422`) em modo HTTP.

### Fornecedores — contrato de edição para revisão

A primeira entrega de edição usa os campos já persistidos no mestre de Grupo. O detalhe HTTP da #657 é a referência de leitura. O contrato proposto mantém as operações de importação e reversão vinculadas ao manifesto.

| Operação | Regra de destino e verificação |
| --- | --- |
| Atualizar fornecedor existente | `PATCH /api/v1/fornecedores/:id`, com permissão `Cadastros.fornecedor.editar` no Grupo e revisão esperada obrigatória. Validar os campos informados e a combinação final dos valores. Conferir revisão e Grupo na mesma transação da escrita. Retornar conflito para revisão antiga e reler por ID com nova sessão. |
| Campos já persistidos | Começar por nomes, contato, classificação e endereços já definidos no mestre. Preservar finalidades e valores omitidos do PATCH. Identidade legada, Grupo e procedência ficam protegidos pelo servidor. A mudança de situação usa a permissão correspondente. |
| Auditoria e reexecução | Registrar ator, revisão e campos alterados na mesma transação. Proteger dados pessoais no registro de auditoria. Repetir a carga de origem depois de uma edição e comprovar preservação do valor editado. |
| Criar fornecedor operacional | O schema candidato exige `origem=MIGRACAO`, identidade legada e lote. Antes do POST geral, revisar a evolução desse schema para separar criação operacional de importação e reservar o código de forma atômica no Grupo. |
| Fiscal e bancário | Campos fiscais e bancários ausentes continuam na matriz de conciliação privada. Antes do mapeamento, confirmar finalidade, fonte, armazenamento e permissão de leitura e alteração por campo. |

Codex fecha o contrato e a evolução do schema. Antigravity liga o formulário oficial após o contrato. HD Externo comprova os campos da fonte e executa o aceite em clone.
