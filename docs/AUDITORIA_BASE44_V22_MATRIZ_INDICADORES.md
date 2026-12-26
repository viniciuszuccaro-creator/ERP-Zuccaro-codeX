# Auditoria Base44 (V22.1 `5f8083af` × ERP Integra `12748216` × HML `283178ab`) e Inventário de Indicadores

> **Base de comparação:**
> - **Base44 V22.1 histórica:** `viniciuszuccaro-creator/erp-integra-novo@5f8083af2d933ae916169cb2aa99af7deb8777a8` (06/11/2026, 998 arquivos em `src/`, 25 páginas em `src/pages/`, 28 rotas em `src/pages.config.js`).
> - **ERP Integra recente:** `viniciuszuccaro-creator/erp-integra-novo@12748216a63d1d6497b1d2da29a033e6777a80feb` (14/12/2026, 1.059 arquivos em `src/`, 25 páginas em `src/pages/` + Central de Vendas 360 v6 em `src/components/comercial/central-vendas-360/`).
> - **ERP atual (integração HML):** `viniciuszuccaro-creator/ERP-Zuccaro-codeX@283178ab` (`codex/casa-fechamento-hml-20261114`, 1.576 arquivos em `src/`, 46 arquivos em `src/pages/`, 34 rotas em `src/pages.config.js`).

---

## 1. Matriz por Tela — Base44 (`5f8083af` / `12748216`) × HML (`283178ab`)

| Tela / Rota | Função oficial | `5f8083af` (V22.1) | `12748216` (Integra 14/12) | `283178ab` (HML) | Evidência / Lacuna / Ação |
| --- | --- | --- | --- | --- | --- |
| `Dashboard` (`/Dashboard`) | Painel operacional principal, KPIs, atalhos rápidos | Presente (menu Principal) | Presente (menu Principal) | Presente (1.501 L) | Existe na HML; falta alinhar tema azul-claro e unificar KPIs equivalentes com `DashboardCorporativo` |
| `DashboardCorporativo` (`/DashboardCorporativo`) | Visão executiva multiempresa / Grupo | Ausente | Ausente | Presente (900 L, PR #767 para Clientes Ativos) | Exclusivo da HML; manter rota e consolidar fonte oficial de KPIs |
| `Comercial` (`/Comercial`) | Orçamentos, Pedidos, Central 360, NF, Comissões | Presente (menu Operacional) | Presente + `CentralVendas360` v6 (61 novos arquivos) | Presente (565 L) + `CentralVendas360Shell` | **Lacuna:** `12748216` traz a v6 completa (12 colunas, revenda + corte/dobra, ações rápidas sob Cliente 360, mapa de entregas, Copiloto IA, 2 monitores); HML usa shell simplificado |
| `Cadastros` (`/Cadastros`) | Fonte mestre: Clientes, Produtos, Fornecedores, Tabelas, Endereços | Presente (menu Cadastros) | Presente | Presente (paginação HTTP + lazy counts) | Existe na HML; concluir UX/velocidade de abertura e tema azul-claro |
| `Estoque` (`/Estoque`) | Saldo, movimentações, solicitações, recebimento | Presente (menu Operacional) | Presente | Presente (473 L) | **Lacuna:** `Estoque.jsx` ainda possui `while (hasMore)` no fallback e KPIs sem 6 estados explícitos nem agregação HTTP por tipo/baixo/reservado/disponível |
| `Compras` (`/Compras`) | Fornecedores, Ordens de Compra, Solicitações | Presente (menu Operacional) | Presente | Presente (269 L, `fornecedorReadApi.summary`) | Existe na HML; aplicar estados explícitos nos cartões e tema azul-claro |
| `Financeiro` (`/Financeiro`) | Contas a Receber, Contas a Pagar, Caixa, Conciliação | Presente (menu Administrativo) | Presente | Presente (546 L) | Existe na HML; revisar KPIs com período completo e estorno via fluxo auditado |
| `Expedicao` (`/Expedicao`) | Romaneios, entregas, rotas, prova | Presente (menu Operacional) | Presente | Presente (643 L) | Existe na HML; integrar contagem de entregas do dia e mapa na Central 360 |
| `Producao` (`/Producao`) | Ordens de produção, apontamentos, corte/dobra | Presente (menu Operacional) | Presente | Presente (395 L) | Existe na HML; expor avanço de produção nos detalhes da Central 360 |
| `Relatorios` (`/Relatorios`) | Relatórios gerenciais e exportação | Presente (menu Principal) | Presente | Presente (779 L) | **Lacuna:** usa `filterInContext` sem contagem/paginação oficial em alguns blocos |
| `CRM` (`/CRM`) | Oportunidades, funil e relacionamento | Presente (menu Principal) | Presente | Presente | Existe na HML; preservar links e integrar conversão ao Comercial 360 |
| `Agenda` (`/Agenda`) | Agenda e calendário operacional | Presente (menu Principal) | Presente | Presente | Existe na HML |
| `HubAtendimento` (`/HubAtendimento`) | Canais omnicanal, WhatsApp, chatbot | Presente (menu Principal) | Presente | Presente (+ `ChatbotAtendimento.jsx` extra na HML) | **Consolidar:** manter `HubAtendimento` e link legado `/ChatbotAtendimento` sem criar terceiro centro |
| `Fiscal` (`/Fiscal`) | NF-e, regras fiscais por empresa | Presente (menu Administrativo) | Presente | Presente | Existe na HML |
| `RH` (`/RH`) | Colaboradores, ponto, férias | Presente (menu Administrativo) | Presente | Presente | Existe na HML |
| `Contratos` (`/Contratos`) | Gestão de contratos | Presente (menu Administrativo) | Presente | Presente | Existe na HML |
| `AdministracaoSistema` (`/AdministracaoSistema`) | Parâmetros, acessos RBAC, segurança, integrações | Presente (menu Sistema) | Presente | Presente (+ `Empresas`, `Integracoes`) | **Consolidar:** reaproveitar telas existentes e exibir contexto efetivo/empresa selecionada + motivo de bloqueio da API |
| `Documentacao` (`/Documentacao`) | Documentação técnica e padrões | Presente (rota direta) | Presente (no menu Sistema) | **Ausente** | Lacuna de rota/documentação; avaliar recuperação leve se necessário |
| `EmpresaOnboarding` (`/EmpresaOnboarding`) | Onboarding inicial da empresa | Presente (rota direta) | Presente | **Ausente** (existe guard interno) | Fluxo coberto por `Empresas` + `EmpresaOnboardingGuard` |
| `OAuthConsent` (`/OAuthConsent`) | Tela de consentimento OAuth | Presente | Presente | **Ausente** | Específico do MCP OAuth do Base44; não necessário na HML sem conector externo |
| Páginas internas/legado HML (`Certificacao*`, `Validador*`, `Demo*`, `TesteGoldenThread`, `StatusSistemaV21_6`, `LimparDados`, `FinanceiroEtapa4`, `GuiaUsoSistema`, `DashboardFechamentoPedidos`, `portal`) | Validação, demos, portal cliente | Ausentes | Ausentes | Presentes (`src/pages/`) | Não remover sem inventário; manter fora do menu operacional principal para evitar confusão |

---

## 2. Comparação Visual, Layout, Menus, Janelas e Busca (`5f8083af` × `12748216` × `283178ab`)

| Aspecto | Base44 V22.1 (`5f8083af`) / `12748216` | HML atual (`283178ab`) | Ação de recuperação |
| --- | --- | --- | --- |
| **Tema azul-claro compartilhado** | Fundo `from-slate-50 to-blue-50`, `--primary: 221.2 64% 64%`, item ativo `from-blue-600 to-blue-700`, badge empresa `bg-blue-50 text-blue-700 border-blue-200`, badge grupo `bg-purple-50 text-purple-700 border-purple-200` | `ModuleLayout.jsx` perdeu o badge colorido (`bg-slate-100 text-slate-700`) e o `grupoAtual`; sidebar/header usam cinzas neutros (`hover:bg-slate-100`, `border-slate-200`, `V21.5`) sem tokens azul-claro consistentes em cards/abas/tabelas | Aplicar tokens azul-claro em `src/index.css` (`--surface-tint`, `--accent`, `--sidebar-accent`), `AppLayoutShell.jsx` e `ModuleLayout.jsx` mantendo contraste WCAG AA |
| **Header & Atalhos** | `LayoutHeaderBar` com `MiniMapaNavegacao`, `EmpresaSwitcher`, `PesquisaUniversal (Ctrl+K)`, `AtalhosTecladoInfo`, `LanguageSwitcher`, `AcoesRapidasGlobal`, `NotificationCenter` | `AppLayoutShell.jsx` já possui esses componentes | Padronizar bordas/hover azul-claro e verificar responsividade mobile/desktop + teclado |
| **Janelas / 2 Monitores** | `WindowManager` + `MinimizedWindowsBar` + `CentralVendas360` abrindo janelas independentes | `WindowManager` existe; `CentralVendas360Shell` ainda não expõe o fluxo completo v6 multi-janela | Concluir suporte de janela destacada / dois monitores na Central 360 |
| **Central de Vendas 360** | `12748216` traz **Versão 6** completa (`src/components/comercial/central-vendas-360/`) com 12 colunas, abas Em Aberto / Produção / Entrega / Retira / Entregues, itens revenda + corte/dobra, `AcoesRapidas360` abaixo do Cliente 360, `FaixaAtendimento` (transferência bot→humano), `PainelMapaEntregas`, `PainelCopiloto` (IA) | `CentralVendas360Shell.jsx` com layout parcial; `PedidoTitulosHttp.jsx` e `centralVendas360Flow.js` reservados na fila Nuvem/Cursor (#771/#772/#773) | Integrar/adaptar os painéis faltantes da v6 sobre os contratos HTTP oficiais da Nuvem sem colidir com `PedidoTitulosHttp.jsx` |

---

## 3. Inventário de Indicadores Equivalentes (9 Módulos)

| Módulo | Indicador | Fonte / QueryKey atual | Fórmula / Filtro | Lacuna / Ação de Unificação |
| --- | --- | --- | --- | --- |
| **Dashboard** | Clientes Ativos / Total | `filterInContext('Cliente')` / `useDashboardKPIs` | Contagem em memória da amostra carregada | **Duplicado** com Comercial e DashboardCorporativo; unificar em leitura HTTP oficial (`limit=0` / `meta.total`) com 6 estados |
| **DashboardCorporativo** | Clientes Ativos, Produtos, Resumo Pedidos | `pedidos-resumo-corp`, `produtos-count-corp`, `clientes-dashboard` (PR #767 em andamento) | Resumo HTTP por Grupo/Empresa + período | Consolidar consulta compartilhada com `Dashboard` e `Comercial` |
| **Comercial** | Clientes, Pedidos, Total Vendas, Ticket Médio | `pedidos-resumo` (HTTP) + `KPIsComercial` | Ticket médio exclui cancelados (`e8f2ea83`); Clientes via `meta.total` | **Ação:** aplicar 6 estados explícitos (`kpiCardState.js`) e drill-down clicável para a grade filtrada |
| **Compras** | Fornecedores (Total/Ativos), Ordens, Total em Compras | `fornecedorReadApi.summary` + `KPIsCompras` + `ordensCompra` (100 itens) | Soma das ordens carregadas | **Ação:** aplicar 6 estados explícitos; evitar truncamento silencioso em `ordensCompra` |
| **Estoque** | Total Produtos, Revenda, Produção, Estoque Baixo, Reservado, Disponível | `countHttpCatalogProdutos` (HTTP) + `while (hasMore)` (legado) | HTTP só retorna total de catálogo ativo | **Lacuna Nuvem:** faltam agregações server-side para `revenda`, `producao`, `estoque_baixo`, `reservado` e `disponivel` |
| **Financeiro** | A Receber, A Pagar, Vencidos, Saldo | `contasReceber`, `contasPagar`, `*-count` + `KPIsFinanceiroLaunchpad` | Período e status | Garantir totais do período completo (sem depender só da página 1) e centavos exatos |
| **Produção** | Ordens Abertas, Em Produção, Atrasadas | `ordens-producao`, `ordens-producao-count` + `KPIsProducao` | Status da OP | Padronizar 6 estados explícitos e drill-down |
| **Expedição** | Entregas do Dia, Em Trânsito, Entregues, Ocorrências | `entregas`, `entregas-count`, `romaneios` + `KPIsExpedicao` | Data prevista/status | Compartilhar contador de entregas do dia com a Central de Vendas 360 |
| **Relatórios** | Totais de Clientes, Pedidos, Produtos, Financeiro | `filterInContext` em `Relatorios.jsx` | Recarrega listas em memória | Reaproveitar os mesmos hooks/contratos HTTP oficiais dos módulos para evitar divergência de números |

---

## 4. Lacunas de Contrato para a Nuvem

1. **Estoque (`/api/v1/produtos`):** endpoint de agregação/resumo retornando `total`, `revenda`, `producao`, `estoque_baixo`, `reservado` e `disponivel` por `groupId` / `empresaId` (permissão `Estoque.produtos.visualizar`).
2. **Comercial / Pedidos (`/api/v1/pedidos`):** confirmar inclusão de peso total, condição de pagamento e tipo de entrega/retira no resumo/listagem da Central 360 v6 sem N+1.
3. **Expedição (`/api/v1/entregas`):** endpoint leve de contagem de entregas do dia por empresa/grupo para o badge da Central 360.
4. **Acessos / Bloqueios:** padronizar campo de motivo legível (`code` + `reason`/`message`) nas respostas `403`/`409` para exibição clara na interface.
