# Roteiro de Aceite Sintético na HML — ERP Zuccaro (V22.1 + Central 360 v6 + KPIs)

> **Pré-requisitos:** HML publicada com as entregas integradas em `codex/casa-fechamento-hml-20261114` (incluindo PRs **#793**, **#796**, **#797**, **#798**, **#799**). Usar exclusivamente **massa sintética** em **Grupo CPA**, **CPA** e **3Z**.

---

## 1. Visual Azul-Claro V22.1, Teclado e Responsividade
1. Acessar `/Dashboard`, `/Comercial`, `/Estoque`, `/Compras` e `/Cadastros` em desktop (1280×820) e mobile (390×844).
2. Confirmar sidebar azul-claro (`V22.1 • Sistema Completo`), destaque ativo azul com texto branco legível e badge de contexto em `ModuleLayout` (azul-claro para Empresa, roxo para Grupo).
3. Navegar por teclado (`Tab`, `Enter`, `Espaço`, `Ctrl+K`) verificando foco visível (`focus-visible:ring-2`) e ausência de cortes horizontais/verticais.

## 2. Cadastros Rápidos e Dados Editáveis (Clientes, Produtos, Fornecedores)
1. Abrir `/Cadastros` em **Grupo CPA**, **CPA** e **3Z** e confirmar zero listagens antecipadas antes do clique na entidade.
2. Abrir **Clientes**, **Produtos** e **Fornecedores**: confirmar carga paginada rápida (`limit=20`), buscar por código e por nome, avançar para a página 2 e alternar **CPA → 3Z → CPA** (sem resposta tardia da empresa anterior sobrescrevendo a atual).
3. Editar endereço **CADASTRAL** de Cliente sintético mantendo endereços fiscal, cobrança e entrega separados; salvar, reabrir em nova sessão e confirmar persistência.

## 3. Dashboards, KPIs e Drill-Down
1. Em **Comercial**, **Compras**, **Estoque**, **Financeiro**, **Produção** e **Expedição**, confirmar os estados explícitos (`sem_contexto`, `carregando`, `negado`, `indisponivel`, `zero`, `pronto`) e centavos exatos no Financeiro.
2. Clicar (e acionar via `Enter`) nos cartões de KPI para confirmar drill-down acessível.
3. Comparar os totais dos cartões com as grades correspondentes (Clientes ativos/total, Estoque, Financeiro).

## 4. Central de Vendas 360° (Versão 6) e Copiloto IA
1. Abrir `/Comercial` → **Central de Vendas360°**: confirmar abertura padrão em **Orçamentos em Aberto**, opções de **Produção**, **Entrega**, **Retira** e **Entregues**, e as 12 colunas aprovadas.
2. Selecionar orçamento/pedido e conferir grades simultâneas de **Corte e Dobra / Montagem** e **Materiais de Revenda** + painel **Cliente 360°** à direita.
3. Abaixo do Cliente 360°, conferir **Ações Rápidas** (`Fechar Orçamento`, `Duplicar`, `Reaproveitar Item`, `Enviar PDF`, `Nota / Boleto`, `Entrega / Pgto`, `Avanço Produção`, `Reagendar Romaneio`, `Abrir Mapa e Detalhes de Entregas`) e **Copiloto 360°** (resumo, próxima ação, rascunho com confirmação humana explícita e `Bot → Humano`).
4. Testar botão **2º Monitor** (`?windowMode=1`) abrindo janela separada.
5. Repetir com **perfil restrito**: confirmar bloqueio `fail-closed` das ações não autorizadas e exibição clara do motivo.

## 5. Administração do Sistema, Contexto e Sessão Renovada
1. Abrir `/AdministracaoSistema`: confirmar no cabeçalho `Grupo`, `Empresa` selecionada, `Contexto efetivo` (`Grupo` vs `Empresa`) e perfil RBAC.
2. Simular sessão expirada (`401`) / acesso negado (`403`) / conflito (`409`): confirmar retorno seguro ou mensagem legível sem vazamento de token.
