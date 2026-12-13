# Auditoria Visual, Consolidação de Módulos e Validação do Comercial 360

- **Base canônica:** `codex/casa-fechamento-hml-20261114` @ `7fac4752`
- **Versão servida atual na HML (referência):** `1936c057` (candidata oficial `117b6ac0` pronta no D:, aguardando folga no volume Docker para instalação pelo HD Externo)
- **Referências:** `src/Layout.jsx`, `src/pages/`, `docs/HANDOFF_ATUAL.md`, `docs/evidence/c360-*`, PRs `#601`, `#628`, `#633`–`#636`, `#646`–`#652`
- **Escopo:** Etapa 4 — comparativo por seção (HML × evidências V22/Base44 e dossiê visual), proposta de consolidação de módulos equivalentes sem perda de fluxos/links, e validação dos estados e integração visual do **Comercial 360** do Orçamento à Quitação.

---

## 1. Mapa por seção — Módulos, Rotas, Aparência, Permissões e Divergências

| Seção (`Layout.jsx`) | Módulo / Rota | Aparência / Padrão Visual (V22/dossiê vs HML) | Permissão / RBAC | Divergências e PRs em curso |
| --- | --- | --- | --- | --- |
| **Principal** | `Dashboard` (`/Dashboard`) | Cards KPI + atalhos operacionais | `Dashboard.visualizar` / contexto ativo | PR `#650` (atalhos fail-closed sem contexto), `#636` (atalho Relatórios no contexto ativo), `#635` (valor/ticket em centavos) |
| **Principal** | `Dashboard Corporativo` (`/DashboardCorporativo`) | Visão consolidada Grupo/Empresas | Perfil autorizado de Grupo/Admin | PR `#628` (rótulo explícito de pedidos no Dashboard Corporativo); **sobreposição parcial** com `/Dashboard` (ver seção 2) |
| **Principal** | `Relatórios e Análises` (`/Relatorios`) | Abas analíticas + filtros por período | `Relatorios.visualizar` + permissão por aba | PR `#631` (autorização do atalho Relatórios do Período) e `#633` (aba Vendas usando resumo oficial de Pedidos) |
| **Principal** | `Agenda e Calendário` (`/Agenda`) | Calendário responsivo | Sessão autenticada + escopo | Sem divergência crítica nesta rodada |
| **Principal** | `CRM - Relacionamento` (`/CRM`) | Funil/oportunidades + conversão para Comercial | `CRM.visualizar` / `editar` | Integrado com `oportunidades` (`040_crm_oportunidades.sql`) |
| **Principal** | `Hub de Atendimento` (`/HubAtendimento`) e `Chatbot de Atendimento` (`/ChatbotAtendimento`) | Dois itens no menu lateral no grupo `principal` | Atendimento / Chatbot | **Sobreposição de finalidade** (duas entradas no menu para Atendimento/Chatbot — ver consolidação na seção 2); PR `#634` preserva filtros dos links legados do Hub |
| **Cadastros** | `Cadastros Gerais` (`/Cadastros`) | 6 blocos em accordions colapsados, lazy load, `WindowModal` com barra azul aprovada | `Cadastros.visualizar` + RBAC granular por entidade e ação (`cliente_local.*`, etc.) | Validado 7/7 no clone (`0bcde495` e `0bcde495 + #646` `cc27a032`); PR `#646` do Cursor melhora `data-tile-state` e `openTiming` |
| **Operacional** | `Comercial e Vendas` (`/Comercial`) | Launchpad 100% azul uniforme (`color: blue`, PR `#257`), Central Vendas 360 v6 (12 colunas + grades simultâneas + timeline 7 etapas) | `Comercial.*` + fail-closed em Aprovações (`#649`) e botão Cadastro no Cliente 360 (`#651`) | PRs `#647` (zera filtros do shell ao trocar CPA↔3Z), `#648` (próxima ação Revisar), `#649` e `#651` em revisão |
| **Operacional** | `Estoque e Almoxarifado` (`/Estoque`) | Launchpad padrão azul (`color: blue`) | `Estoque.*` | Saldo legado de 224 itens Revenda aguarda relatório de inventário SCI com Empresa/local/unidade |
| **Operacional** | `Compras e Suprimentos` (`/Compras`) | Launchpad padrão azul (`color: blue`) | `Compras.*` | Fluxo compra → recebimento → estoque → financeiro preservado |
| **Operacional** | `Expedição e Logística` (`/Expedicao`) | Launchpad padrão azul (`color: blue`) + entregas/romaneios | `Expedição.*` | PR `#625` (criação fracionada por Pedido) aberta |
| **Operacional** | `Produção e Manufatura` (`/Producao` + `/ProducaoMobile`) | Launchpad padrão azul + visão mobile | `Produção.*` | Separado de `ProducaoMobile` (superfície chão de fábrica) |
| **Administrativo** | `Financeiro e Contábil` (`/Financeiro`) | Abas Contas a Receber, Contas a Pagar, Caixa Central, Conciliação | `Financeiro.*` + PR `#652` (tiles sensíveis do Caixa fail-closed sem permissão de baixa) | Contas a Receber ainda sem rota HTTP canônica montada em `router.ts` (ver `docs/MATRIZ_LEGADO_POR_TELA.md`); existe página paralela histórica `FinanceiroEtapa4.jsx` |
| **Administrativo** | `Recursos Humanos` (`/RH`) | Painel RH / Ponto | `RH.*` | Dados salariais exigem permissão sensível |
| **Administrativo** | `Fiscal e Tributário` (`/Fiscal`) | NF-e / Config fiscal | `Fiscal.nfe.*` (NF-e bloqueada no Grupo; exige Empresa jurídica) | Regra de faturamento por Empresa comprovada em `centralVendas360Flow` |
| **Administrativo** | `Gestão de Contratos` (`/Contratos`) | Gestão contratual | `Contratos.*` | Sem duplicação de menu |
| **Sistema** | `Administração do Sistema` (`/AdministracaoSistema?tab=integracoes`) | Abas Acessos, Segurança, Integrações | `Sistema.*` / `Administracao.*` | Páginas avulsas `Empresas.jsx` e `Integracoes.jsx` sobrepõem funções já presentes em `Cadastros` (Bloco 5) e `AdministracaoSistema` |

---

## 2. Proposta de consolidação de módulos com mesma finalidade (para a Nuvem/Codex)

Conforme `AGENTS.md` §1.1, §1.3 e §13 (uma única entrada de menu por finalidade, sem apagar código ainda consumido e preservando 100% dos links legados, filtros e permissões):

1. **Hub de Atendimento + Chatbot de Atendimento (`HubAtendimento.jsx` × `ChatbotAtendimento.jsx`)**
   - **Situação atual:** duas entradas paralelas no menu `principal`.
   - **Proposta:** manter **uma única entrada no menu** (`Hub de Atendimento` → `/HubAtendimento`) contendo aba/painel oficial do Chatbot; preservar `/ChatbotAtendimento` como rota compatível/redirect com repasse integral de query params e filtros (alinhado à PR `#634` `12d93cba`) e mesmo RBAC.
2. **Portal do Cliente (`PortalCliente.jsx` × `portal.jsx`)**
   - **Situação atual:** dois arquivos de página de portal em `src/pages/`.
   - **Proposta:** consolidar `PortalCliente.jsx` como única implementação canônica e manter `portal.jsx` apenas como alias/redirect de compatibilidade.
3. **Financeiro (`Financeiro.jsx` × `FinanceiroEtapa4.jsx`)**
   - **Situação atual:** página histórica `FinanceiroEtapa4.jsx` coexiste em `src/pages/` ao lado de `Financeiro.jsx`.
   - **Proposta:** após inventário de consumidores/testes, redirecionar `/FinanceiroEtapa4` para `/Financeiro` preservando query params e RBAC fail-closed.
4. **Empresas e Integrações (`Empresas.jsx`, `Integracoes.jsx` × `Cadastros.jsx` / `AdministracaoSistema.jsx`)**
   - **Situação atual:** páginas isoladas sobrepõem `Cadastros → Bloco 5 Organizacional → Empresas` e `AdministracaoSistema?tab=integracoes`.
   - **Proposta:** manter as entradas oficiais únicas no menu e converter rotas legadas `/Empresas` e `/Integracoes` em redirecionamentos autenticados que preservam filtros e permissões.
5. **Dashboards (`Dashboard.jsx` × `DashboardCorporativo.jsx` × `DashboardFechamentoPedidos.jsx`)**
   - **Situação atual:** `Dashboard` e `Dashboard Corporativo` aparecem separados no menu `principal`, e `DashboardFechamentoPedidos` existe como rota avulsa mapeada para `Comercial`.
   - **Proposta:** manter papel distinto bem definido (ou abas sob `/Dashboard`: Operacional vs Corporativo) preservando os links `/DashboardCorporativo` e `/DashboardFechamentoPedidos` sem quebrar atalhos existentes.
6. **16 páginas históricas de certificação/validação/demo (`Validador*`, `Certificacao*`, `Demo*`, `StatusSistemaV21_6`, `TesteGoldenThread`, `LimparDados`)**
   - **Proposta:** fora do menu lateral; auditar consumidores e restringir acesso estritamente (fail-closed `admin` / bloqueio de `LimparDados` fora de ambiente sintético controlado) antes de qualquer arquivamento autorizado.

---

## 3. Validação do Comercial 360 (do Orçamento à Quitação) e integração visual

### 3.1 Estados do fluxo oficial (7 etapas)
Validado em `src/components/comercial/centralVendas360Flow.js`, `CentralVendas360Shell`, `OrcamentosTab`, `PedidosTab` (`PedidoCanonicoPanel`) e `CentralCliente360Panel`:

1. **Orçamento (`ABERTO`):** tabela de 12 colunas (contrato visual v6), ações `Imprimir`/`Enviar`/`Fechar`/`Mais` sem fingir sucesso; **Fechar Orçamento ≠ Cancelar** (conversão backend separada do cancelamento).
2. **Pedido:** `PedidoCanonicoPanel` no modo HTTP, particionamento simultâneo de itens (Revenda/Produção) sem inventar tipo, seleção de cliente/obra pelo mesmo contrato canônico sem fonte paralela.
3. **Aprovação / Estoque:** ações sensíveis protegidas por RBAC (com reforço fail-closed na PR `#649`).
4. **Faturamento / NF-e:** regra multiempresa confirmada — emissão de NF-e bloqueada na visão consolidada do Grupo; exige Empresa jurídica responsável (`3Z` ou `CPA`).
5. **Expedição / Entrega parcial:** composição `Cliente → Orçamento → Pedido → Expedição` com entrega parcial, devolução, cancelamento e repetição sem duplicação já comprovada no backend (`0f674683` — 10/10 testes).
6. **Financeiro / Caixa / Baixa parcial → Quitação:** integração visual ligada na timeline de 7 etapas e com tiles sensíveis fail-closed em revisão na PR `#652`; a persistência HTTP de **baixa parcial, quitação e saldo zero em nova sessão** depende da montagem final do contrato HTTP de Contas a Receber/títulos na Nuvem (ver `docs/MATRIZ_LEGADO_POR_TELA.md`).
7. **Cliente 360 / Pós-venda:** navegação `CentralCliente360 → Orçamento / Pedido / Cadastro` validada com descarte de respostas tardias (inclusive `A → B → A`), bloqueio de ID adulterado e proteção RBAC (PR `#651`).

### 3.2 Provas executadas no SHA `7fac4752`
Executada a suíte de fluxo, contrato visual v6, padrão azul e montagem em **Chrome real**:
- `tests/comercial-360-flow.test.js`
- `tests/central-vendas360-layout-v6-591.test.js`
- `tests/comercial-azul-padrao-visual.test.js`
- `tests/mounted-cadastro-select-and-comercial360.test.js` (**Chrome real montado**: timeline 7 etapas, detalhe, RBAC, filtros, posição e `CadastroEntitySelect` com ID fora da página/homônimo/resposta atrasada)
- `tests/central-cliente-360-pagina-ui.test.js`
- `tests/central-cliente-360-pedido-navigation.test.js`
- **Resultado:** **41/41 PASS** (0 fail, 0 skip).

### 3.3 Validação pendente na HML servida (Etapa 5)
- A HML ainda serve `1936c057` (aguardando folga de disco e publicação da candidata `117b6ac0` + integração das PRs `#646`–`#652`).
- Assim que o HD Externo publicar a candidata oficial em HML, repetir a validação visual das seções e do Comercial 360 na versão servida e publicar o roteiro exato de teste para o Vinícius.
