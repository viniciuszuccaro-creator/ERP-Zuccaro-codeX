# Paridade Base44 (`68fcb5ede1b2b91deabbae52`) vs Candidata HML `460b711f5`

- **Aplicativo de referência:** Base44 ERP Integra (`68fcb5ede1b2b91deabbae52`, snapshot local `/tmp/erp-integra-novo` @ `1274821`)
- **Candidata HML comparada:** `codex/casa-fechamento-hml-20261114` (`460b711f57169468a2f0dc8e3cdb0d21e5412ba0`)
- **VPS TESTE:** sem acesso direto nesta sandbox remota; comparação validada via Chrome headless `1280x800` com dados sintéticos e verificação estática/AST. Validação autenticada na VPS TESTE segue com o HD após empacotamento pela Nuvem.

---

## 1. Módulos em Azul Claro (`bg-gradient-to-br from-slate-50 to-blue-50`)

- **Shell principal:** [AppLayoutShell.jsx](file:///home/antigravity/viniciuszuccaro-creator/ERP-Zuccaro-codeX/src/components/layout/AppLayoutShell.jsx) aplica `bg-gradient-to-br from-slate-50 to-blue-50` e gradiente azul no cabeçalho/marca (`from-blue-500 to-blue-600`).
- **Páginas já com fundo azul-claro na `460b711f5`:** `Dashboard`, `DashboardCorporativo`, `Cadastros`, `Contratos`, `HubAtendimento`, `ChatbotAtendimento`, `ConfiguracoesUsuario`, `Empresas`, `OrcamentoSite`.

---

## 2. Cadastros Gerais (`/cadastros`)

- **Estrutura e abas:** `Cadastros.jsx` mantém as duas abas principais (`cadastros` com permissão `Cadastros.visualizar` e `apps-externos` com `Sistema.Integracoes.visualizar`), busca global e os **6 blocos em acordeão** (`Bloco1Pessoas`, `Bloco2Produtos`, `Bloco3Financeiro`, `Bloco4Logistica`, `Bloco5Organizacional`, `Bloco6Tecnologia`).
- **Paridade 1:1 de blocos e entidades:** todos os títulos/entidades dos 6 blocos na referência Base44 existem na `460b711f5`.
- **Diferença positiva (HML mais completa):** a HML preserva `VisualizadorUniversalEntidadeV24`, `openCadastroEntityWindow`, navegação por teclado (`handleCadastroTileKeyDown`), acessibilidade (`cadastroTileAriaLabel`) e leituras HTTP oficiais de KPIs (`fornecedorReadApi`, `countHttpCatalogProdutos`), sem quebrar RBAC nem escopo `groupId`/`empresaId`.

### Capturas comparativas (`1280x800`, dados sintéticos)
- Candidata HML `460b711f5`: `docs/evidencias/cadastros-hml-460b711f5.png`

---

## 3. Dashboard (`/dashboard`)

- **Layout e cores:** `Dashboard.jsx` utiliza `bg-gradient-to-br from-slate-50 to-blue-50`, `DashboardHeader` (com intervalo do período `periodoRange`, botão de atualização manual e acesso a Relatórios), `DashboardExecutiveTopSection`, `DashboardKPIStrip`, `StatsSection`, `ChartsSection`, `FinancialSummary` e `QuickAccessModulesGrid`.
- **Indicadores e fórmulas:** na `460b711f5`, `useDashboardDerivedData.jsx` delega para `computeDashboardDerivedKpis` em `src/components/lib/dashboardKpiPolicy.js` e consolida pedidos via `fetchOfficialPedidoResumo` (`dashboardPedidoResumoClient.js`), garantindo que contagens não dependam apenas da primeira página carregada e respeitem `groupId`/`empresaId`.
- **Troca de empresa, filtros e RBAC:** `ProtectedSection` (`Dashboard.ver`, `Expedição.ver`, `Sistema.ver`, `Estoque.ver`) e `buildDashboardQueryKey` invalidam e isolam os dados ao alternar entre `Grupo CPA`, `CPA` e `3Z`.
- **Widgets do `#1053` já presentes na `460b711f5`:** `DashboardResumoTab.jsx`, `DashboardIAInsightsStrip.jsx`, `DashboardMetasProgress.jsx`, `DashboardMultiempresaStatus.jsx`, `ERPHealthBanner.jsx`, `PedidosResumoPanel.jsx`.

### Capturas comparativas (`1280x800`, dados sintéticos)
- Candidata HML `460b711f5`: `docs/evidencias/dashboard-hml-460b711f5.png`
- Referência Base44: `docs/evidencias/dashboard-base44-ref.png`

---

## 4. Documentacao, OAuthConsent e EmpresaOnboarding (Inventário Base44 vs HML)

| Página Base44 | Função na Referência | Situação na `460b711f5` | PR / Reuso / Próximo Passo |
| --- | --- | --- | --- |
| `Documentacao` | Central de documentação técnica (Visão Geral, Padrões Técnicos, Cadastros Blocos, Roadmap) | Ainda não publicada na `460b711f5` | Recuperada em **PR `#1169`** (`86dcb0dc`, CI verde) com `sistema/documentacao/*` e `RBACButton.jsx`. |
| `OAuthConsent` | Tela de consentimento OAuth/Auth | Ainda não publicada na `460b711f5` | Recuperada em **PR `#1116`** (`1397bbaf`, CI verde) junto com `AuthLayout.jsx`. |
| `EmpresaOnboarding` | Fluxo inicial de criação da primeira empresa quando instalação nova | Ainda não publicada na `460b711f5` | Página em **PR `#1116`** (`1397bbaf`, CI verde) e guarda fail-safe em **PR `#1125`** (`ed2d2ae4`, CI verde, `onboardingGuardPolicy.js`: redireciona apenas para admin com `Empresa=[]` e `GrupoEmpresarial=[]` autoritativos e sem erro de API). |

---

## 5. Lista de Módulos/Rotas Recuperados em PRs Abertas (prontas para integração pela Nuvem)

- **Administração / Sistema / Segurança / Backup / Onboarding:** `#1124` (`d1d8b78c`), `#1125` (`ed2d2ae4`), `#1116` (`1397bbaf`), `#1167` (`49d89177`), `#1105`, `#1106`, `#1110`, `#1113`, `#1169` (`86dcb0dc`).
- **IA / Integrações / UI / Layout / Libs:** `#1126` (`aa2e45a3`), `#1128`, `#1134`, `#1135`, `#1136`, `#1137` (`6d24b555`), `#1138`, `#1139` (`25b49bd0`), `#1168` (`986be403`).
- **Operacionais (Cadastros, Produção, RH, Relatórios, Hub Atendimento, Pesquisa/Mobile):** `#1099`, `#1101`, `#1103`, `#1104`, `#1129`, `#1130`, `#1131`, `#1132`, `#1133`.

## 6. Lacunas Restantes
1. Integração pela **Nuvem** das PRs abertas (em especial `#1116`, `#1124`–`#1126`, `#1137`, `#1139`, `#1167`–`#1169`, preferindo `#1167` sobre `#1107`).
2. Definição do contrato oficial no backend para estado de "instalação nova" antes de ativar `EmpresaOnboardingGuard` no `Layout`.
3. Publicação do pacote oficial pela **Nuvem** e conferência autenticada pelo **HD Externo** na homologação Windows em `D:\ERP-Zuccaro-Homologacao-Local`. Registrar na #1146 o SHA servido de API e web, saúde e resultado de login e leitura em duas sessões de empresas distintas. Verificar o escopo de `Grupo CPA`, `CPA`, `3Z` e perfil restrito conforme o roteiro aplicável.

## 7. Conferência da homologação Windows em 01/01/2027

Comparei a listagem de `src/pages` do ERP Integra no Base44 com os arquivos
rastreados e o registro de rotas da composição Windows `8e062932`.
As 25 páginas têm arquivos correspondentes e 23 têm rotas registradas.

| Registro na composição | Páginas do inventário Base44 |
| --- | --- |
| Rotas operacionais | Agenda, Cadastros, Comercial, Compras, Contratos, CRM, Estoque, Expedição, Financeiro, Fiscal, Produção, Relatórios e RH |
| Rotas de administração e atendimento | Administração do Sistema, Configurações do Usuário, Dashboard, Documentação e Hub de Atendimento |
| Rotas de entrada e canais | Home, Entregas Mobile, Orçamento Site, Portal Cliente e Produção Mobile |
| Arquivos sem rota registrada | `OAuthConsent.jsx` e `EmpresaOnboarding.jsx` |

O consentimento usa os endpoints Base44 de consulta do pedido e autorização
da concessão. O backend local não implementa esses endpoints. A confirmação
funcional depende do provedor e do contrato de identidade, cliente, escopos
e retorno.

O cadastro inicial tem uma guarda isolada em `EmpresaOnboardingGuard.jsx`.
Ela ainda está fora do fluxo principal. O cadastro operacional em Empresas
reutiliza `EmpresaForm`. A ativação do cadastro inicial depende de confirmação
autoritativa de instalação vazia, perfil administrativo e vínculo à primeira
empresa após a criação.

O HD Externo confere a versão instalada em
`D:\ERP-Zuccaro-Homologacao-Local`. O aceite funcional exige login e leitura em
duas sessões de empresas distintas, com verificação dos módulos prioritários
por perfil e empresa. O inventário comprova arquivos e rotas registrados.
A equivalência de dados, permissões e fluxos depende desse aceite.

[Repasse do pacote 8e062932 na #1146](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/issues/1146#issuecomment-8278307225)
