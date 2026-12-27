# Handoff atual

## Quadro de retomada

Atualize a linha da frente quando mudar a versão servida, o aceite, o
responsável ou a condição de desbloqueio. Confira o último recibo antes de
agir e vincule a evidência vigente na própria linha. Registre decisões e
recibos no [STATUS_DO_PROJETO](../STATUS_DO_PROJETO.md). O STATUS também indica onde consultar os repasses anteriores.

| Frente | Última evidência revisada | Próxima entrega |
| --- | --- | --- |
| VPS TESTE | API e web em `283178ab0`, banco pronto no `/ready`. TAR de Cadastros `aabbdf099c369b47f3e1ee7cc272c5c064fe03b9` relido por SFTP, com 2.240 arquivos e SHA-256 `b849388fd3121c0ecaaf470fbe8bf5889d4b26f623d8b53022ffc1fbc0c043dc`. [Preflight do HD](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8103635414) | Nuvem/HML entrega executor aprovado para o par. HD comprova capacidade nos volumes, restauração isolada e retorno no destino. Com o aceite, publica manualmente e verifica os SHAs, banco, login e Cadastros. [Repasse vigente](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8103660309) |
| Legado | Acervo original de cinco pares MDF/LDF conferido. Lote `7959934841-clientes-01` sem gravação. A última tentativa encontrou a VM de legado parada e acesso negado à pasta isolada. [Inventário do HD](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8103770935) | SQL/Financeiro libera a sessão isolada para CPA ou Grupo CPA, confirma restauração, corte, vínculo e totais. Nuvem prepara a prévia da primeira empresa apta. HD aplica e relê após o aceite. [Pedido ao operador](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8104675090) |
| Base44 | A [matriz em rascunho](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/1122) registra paridade estática do ERP Integra em `7f35614e`. [Inventário inicial de rotas](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8094523866) | Nuvem confirma a revisão publicada e integra os recortes aceitos. HD verifica a revisão servida por empresa, perfil e período. |
| Modo de execução | O proprietário solicitou instruções no chat para repasse manual após retirar o gatilho. | Respeitar o modo vigente. Registrar configurações, rodadas e resultados separadamente quando houver nova autorização. |

Procedimentos: [publicação e retorno](OPERACAO_DEV_VPS.md#publicação-e-retorno-na-vps-teste),
[migração e conciliação](../PLANO_GO_LIVE.md#migração-e-conciliação-do-legado).

## Notas preservadas da PR #601

## 05/12/2026 — Handoff PR #601: Recorte 104 (mojibake/cobrança/sync/locais pt-BR)
- **Branch / PR:** `cursor/frontend-dashboard-cadastros-3cfd` (PR #601). Zero diff em `server/*`, `src/api/*`, `VisualizadorUniversalEntidadeV24.jsx`, `Relatorios.jsx`, `Expedicao.jsx`.
- **Delta:** Mojibake PriceBrain/seletor/caixa; Gerar Cobrança; marketplaces sync; ClienteLocaisRevisao; chamados; apontamento OP.
- **Roteiro HML curto:** PriceBrain análise preço; seletor produtos produção; Gerar Cobrança cancelar; sync marketplaces; revisão locais cliente.
- **Próximo:** HML; consolidação DashboardCorporativo sob Nuvem.

## 05/12/2026 — Handoff PR #601: Recorte 103 (RBAC/compras/financeiro pt-BR)
- **Delta:** Guard RBAC; solicitação compra (null→ção); Central Aprovações; Convidar Usuário; importação migração; títulos receber/pagar.
- **Roteiro HML curto:** Portal dashboard sem sessão; criar solicitação; aprovar pedido com fechamento; convidar usuário e-mail inválido; enviar títulos ao Caixa.

## 05/12/2026 — Handoff PR #601: Recorte 102 (PedidosTab/comercial pt-BR)
- **Delta:** PedidosTab fail-closed/auditoria pt-BR + mojibake; ComissoesTab; HistoricoProdutosCliente; NotasFiscaisTab.
- **Roteiro HML curto:** Pedidos exclusão/edição sem permissão; Central de Aprovações; Ações Rápidas; comissão aprovar; histórico sem sessão.

## 05/12/2026 — Handoff PR #601: Recorte 101 (expedição/portal/pagamento pt-BR)
- **Delta:** Separação IA; formulário/config expedição; previsão logística; link pagamento; portal fatura/sessão; motorista.
- **Roteiro HML curto:** Separação finalizar; scanner código; Gerar previsão logística; link pagamento inválido; portal fatura; app motorista sem permissão.
- **Próximo:** HML; PedidosTab pt-BR; consolidação DashboardCorporativo sob Nuvem.

## 05/12/2026 — Handoff PR #601: Recorte 100 (portal/relatórios/chatbot pt-BR)
- **Delta:** Portal sessão/notificações/orçamento; exportações CSV; agendamento relatórios; chatbot permissão; IA governança/churn.
- **Roteiro HML curto:** Portal documentos sem sessão; notificações; export relatório vendas cancelar; chatbot sem permissão; IA governança.

## 05/12/2026 — Handoff PR #601: Recorte 99 (produção/régua/reposição pt-BR)
- **Delta:** Kanban produção/expedição; apontamento; IA reposição; régua cobrança; título válido; alçada aprovação.
- **Roteiro HML curto:** Kanban sem permissão; liberar OP; IA reposição sem contexto; régua confirmar sugestões; Gerar cobrança valor inválido.

## 05/12/2026 — Handoff PR #601: Recorte 98 (extrato + inventário pt-BR)
- **Delta:** ExtratoBancarioImportDialog (vínculo/operação/páginas); inventário fail-closed; janela Liquidação de Títulos.
- **Roteiro HML curto:** Extrato abrir vínculo/desfazer; Analisar páginas; Inventário salvar sem permissão; Caixa liquidar títulos.

## 05/12/2026 — Handoff PR #601: Recorte 97 (portal/financeiro pt-BR)
- **Delta:** Portal sem cliente; PIX indisponível; títulos/cobrança/gateway; bloqueio por permissão.
- **Roteiro HML curto:** Portal histórico sem cliente; Boletos PIX; Gerar cobrança sem gateway; Contas pagar título ausente.

## 05/12/2026 — Handoff PR #601: Recorte 96 (pt-BR UI restante)
- **Delta:** Usuário Ativo/piloto/local; extrato bancário; inventário; limpar seleção NF; previsão logística.
- **Roteiro HML curto:** Usuário form ativo; Extrato import lançamento; Caixa fluxo diário; NF limpar seleção; Portal documentos sem vínculo.

## 05/12/2026 — Handoff PR #601: Recorte 95 (alertas permissão pt-BR)
- **Delta:** Mensagens fail-closed de permissão/contexto com acentuação; cartões/entregas/relatórios.
- **Roteiro HML curto:** Cartões a compensar sem permissão; Inadimplência; Entregas; Relatório financeiro; Top10 histórico.

## 05/12/2026 — Handoff PR #601: Recorte 94 (Labels Observações/Descrição)
- **Delta:** Labels pt-BR em boletos/integração/NF-e/ocorrências/caixa liquidação.
- **Roteiro HML curto:** Config boletos Observações; NF-e observações; Liquidar contas títulos; Config financeira logística salvar.

## 05/12/2026 — Handoff PR #601: Recorte 93 (pt-BR + Input aria)
- **Delta:** Textos pt-BR; Inputs sem Label; checkbox conciliação em lote.
- **Roteiro HML curto:** Régua cobrança; Top10 histórico; Boletos Produção rótulo; Liquidar títulos; Conciliação em lote selecionar.

## 05/12/2026 — Handoff PR #601: Recorte 91 (table HTML aria + pt-BR)
- **Delta:** Tabelas HTML nomeadas; textos pt-BR em expedição/comercial/financeiro; switch aprovação automática.
- **Roteiro HML curto:** Cartões a compensar; Extrato import; Frete pedido; Separação IA finalizar; Config integração.

## 05/12/2026 — Handoff PR #601: Recorte 90 (Progress aria-label contextual)
- **Delta:** Progress bars com nome acessível específico (wizard pedido, crédito, SLA, estoque, portal).
- **Roteiro HML curto:** Wizard pedido progresso; Limite crédito; Monitor SLA; Portal pedidos; Estoque disponível.

## 05/12/2026 — Handoff PR #601: Recorte 89 (Table aria-label lote restante)
- **Delta:** Tabelas restantes nomeadas; labels polidos em compras/caixa/entregas.
- **Roteiro HML curto:** Movimentações estoque; Entregas; Ponto; Backups; Empresas; Compras compacta.
- **Próximo:** HML; Progress a11y; consolidação DashboardCorporativo sob Nuvem.

## 05/12/2026 — Handoff PR #601: Recorte 88 (Table aria-label lote 1)
- **Delta:** Tabelas nomeadas em conciliação, orçamentos, estoque, comissões, acessos, produção.
- **Roteiro HML curto:** Conciliação tabela; Orçamentos; Controle estoque; Comissões; Acessos.
- **Próximo:** HML; restante Tables; consolidação DashboardCorporativo sob Nuvem.

## 05/12/2026 — Handoff PR #601: Recorte 87 (TabsList aria-label lote restante)
- **Delta:** TabsList restantes nomeadas (Cadastros, DashboardCorporativo, PedidoTabsNav, sistema/admin).
- **Roteiro HML curto:** Cadastros abas; Dashboard corporativo; Pedido tabs; Config segurança; Produto form.

## 05/12/2026 — Handoff PR #601: Recorte 86 (TabsList aria-label lote 1)
- **Delta:** 25 TabsList nomeadas em módulos operacionais.
- **Roteiro HML curto:** ModuleTabs; Conciliação bancária abas; Nota fiscal abas; Controle estoque; Portal documentos.
- **Próximo:** HML; restante TabsList; consolidação DashboardCorporativo sob Nuvem.

## 05/12/2026 — Handoff PR #601: Recorte 85 (títulos pt-BR + empty status)
- **Delta:** Títulos de expedição/sistema; empty conciliado; dashboard sem dados.
- **Roteiro HML curto:** Separação IA título; Config financeira logística; Painel conciliação vazio; Dashboard tempo real sem KPI.

## 05/12/2026 — Handoff PR #601: Recorte 84 (empty states role=status)
- **Delta:** Estados vazios anunciáveis em conciliação/cartões/rotas/fiscal/tags/bitolas.
- **Roteiro HML curto:** Cartões a compensar vazio; Conciliação vazia; Roteirização sem rota; Tags chatbot vazias.

## 05/12/2026 — Handoff PR #601: Recorte 83 (aria-label Button size=icon)
- **Delta:** Nomes acessíveis em botões só-ícone (Excluir/Editar/Adicionar/Anexar/Aprovar etc.).
- **Roteiro HML curto:** Orçamentos ações de linha; Entregas ícones; Templates chatbot; Contas a pagar aprovar; Hub anexar.

## 05/12/2026 — Handoff PR #601: Recorte 82 (toasts/attrs pt-BR restantes)
- **Delta:** Toasts de cotação/solicitação/separação/configuração; aria backup; placeholders produção.
- **Roteiro HML curto:** Cotação criada; Separação IA; Config NF-e; Central Integrações; backup produção.
- **Próximo:** HML; icon buttons sem nome acessível; consolidação DashboardCorporativo sob Nuvem.

## 05/12/2026 — Handoff PR #601: Recorte 81 (labels/aria/title pt-BR)
- **Delta:** Labels, aria-labels, titles e placeholders com acentuação; toasts de integração/auditoria.
- **Roteiro HML curto:** Configuração WhatsApp/Boletos ativa; NF-e emissão produção; relações produto; cobrança gateway.

## 05/12/2026 — Handoff PR #601: Recorte 80 (useToast + NotificationCenter)
- **Delta:** useToast titles/descriptions pt-BR; NotificationCenter filtro de abas.
- **Roteiro HML curto:** Caixa permissão; Contas Pagar baixa múltipla; otimizar corte; sino notificações abas.

## 05/12/2026 — Handoff PR #601: Recorte 79 (toasts/alerts gerais pt-BR)
- **Delta:** acentuação em toasts/alerts/confirms de financeiro, chatbot, fiscal, logística, sistema, admin, IA (62 arquivos).
- **Roteiro HML curto:** link pagamento; transcrever áudio; motor fiscal; ocorrência logística; config segurança; PIX copiado.

## 05/12/2026 — Handoff PR #601: Recorte 78 (Cadastros alerts pt-BR)
- **Delta:** alerts/toasts de Cadastros com acentuação (45 arquivos; V24 intocado).
- **Roteiro HML curto:** Cargo/Empresa/Região/Produto/Banco salvar sem permissão; campos obrigatórios.
- **Próximo:** HML; toasts fora de Cadastros; consolidação DashboardCorporativo sob Nuvem.

## 05/12/2026 — Handoff PR #601: Recorte 77 (AdminTabs + toasts pt-BR)
- **Delta:** AdminTabs mobile; toasts inventário/portal/entrega/OP/cartões/motorista.
- **Roteiro HML curto:** Admin Sistema abas no celular; inventário salvar/aprovar; portal XML/PIX; app motorista assinatura.
- **Próximo:** HML; alerts de cadastros restantes; consolidação DashboardCorporativo sob Nuvem.

## 05/12/2026 — Handoff PR #601: Recorte 76 (Tabs/Portal/Sonner/video)
- **Delta:** TabsList padrão; PortalTabsNav mobile; Sonner fechar; video ponto biométrico.
- **Roteiro HML curto:** Portal cliente abas no celular; toast fechar; RH ponto facial câmera.

## 05/12/2026 — Handoff PR #601: Recorte 75 (ExportMenu/Scroll/Alert/Radio)
- **Delta:** ExportMenu pt-BR; ScrollBar; Alert live; Radio NF-e; toast PIX.
- **Roteiro HML curto:** Exportar sem dados/contexto; Gerar NF-e escopo; portal copiar PIX; listas com scroll.

## 05/12/2026 — Handoff PR #601: Recorte 74 (Progress/Slider/OTP + Export)
- **Delta:** Progress/Slider/OTP defaults a11y; ExportButton; wizard pedido progresso.
- **Roteiro HML curto:** Wizard pedido barra progresso; Exportar CSV/JSON; OTP 2FA se aplicável.

## 05/12/2026 — Handoff PR #601: Recorte 73 (menu icons + Download pt-BR)
- **Delta:** ícones decorativos em menus; Baixar XML/documento; ExportMenu aria-label.
- **Roteiro HML curto:** Histórico import XML baixar; Fornecedor documentos baixar/remover; Exportar CSV/PDF.

## 05/12/2026 — Handoff PR #601: Recorte 72 (Calendar/FilterBar/Select)
- **Delta:** Calendar pt-BR; FilterBar Button+aria; Select scroll/chevron; PedidoTabsNav ícones.
- **Roteiro HML curto:** DatePicker Agenda/CRM; filtros FilterBar; select longo com scroll; abas pedido.

## 05/12/2026 — Handoff PR #601: Recorte 71 (UI primitives pt-BR)
- **Delta:** breadcrumb/carousel/pagination/sidebar a11y em português.
- **Roteiro HML curto:** Sidebar alternar; paginação shadcn; carrossel prev/next; breadcrumb ellipsis.

## 05/12/2026 — Handoff PR #601: Recorte 70 (ResizableHandle + DialogTitle)
- **Delta:** ResizableHandle nomeado; DialogTitle em diálogos sem título; Fechar pt-BR no Dialog.
- **Roteiro HML curto:** Ctrl+K pesquisa; painel logístico regras/simular/relatório; Pedidos entrega diálogos; redimensionar painéis Comercial/Dashboard.

## 05/12/2026 — Handoff PR #601: Recorte 69 (Textarea aria-label)
- **Delta:** Textareas nomeadas (fechamento NF-e, modelos WhatsApp expedição, SEO produto, chamados).
- **Roteiro HML curto:** Fechamento observações NF-e; Config Expedição modelos; portal chamado; SEO produto.

## 05/12/2026 — Handoff PR #601: Recorte 68 (file Inputs + Skeleton)
- **Delta:** file Inputs nomeados; Skeleton decorativo oculto; wrappers de loading com status.
- **Roteiro HML curto:** Hub anexar; remessa retorno; import planilha estoque; chat anexar.

## 05/12/2026 — Handoff PR #601: Recorte 67 (Checkbox cobertura total)
- **Delta:** Checkboxes restantes nomeados; cobertura total no frontend não reservado.
- **Roteiro HML curto:** Gerar OP selecionar peça; vincular empresa usuário; filtro só futuras; OC tabela.

## 05/12/2026 — Handoff PR #601: Recorte 66 (Checkbox DataTable/XML)
- **Delta:** Checkboxes DataTable, anexos comunicação, opções import XML, campos relatório, cotação fornecedores.
- **Roteiro HML curto:** DataTable selecionar todos; import XML opções; relatório personalizado campos.
- **Próximo:** HML; Checkboxes de lote restantes; consolidação DashboardCorporativo sob Nuvem.

## 05/12/2026 — Handoff PR #601: Recorte 65 (Switches dinâmicos)
- **Delta:** Switches dinâmicos com aria-label; cobertura total Switch no frontend não reservado.
- **Roteiro HML curto:** Multicanal ativar canal; WhatsApp event toggles; Permissões granulares; Canais origem; prefs categorias.

## 05/12/2026 — Handoff PR #601: Recorte 64 (Switch Label-depois)
- **Delta:** +23 Switches (prefs notificação, canais IA/SLA, item produção, 2FA/piloto).
- **Roteiro HML curto:** Configurações Usuário toggles; Canais IA Usar histórico; Item Produção Gerar OP.

## 05/12/2026 — Handoff PR #601: Recorte 63 (Progress + range)
- **Delta:** Progress UI progressbar; ConfiguracaoCanais Temperatura range nomeado.
- **Roteiro HML curto:** qualquer barra Progress; canais IA temperatura.

## 05/12/2026 — Handoff PR #601: Recorte 62 (time Inputs + alert)
- **Delta:** horário AgendamentoRelatorios; horários por dia ConfiguracaoCanais; role=alert Armado/Corte-Dobra.
- **Roteiro HML curto:** Agendar relatório horário; canais WhatsApp horários seg–dom; formulário armado sem IA.

## 05/12/2026 — Handoff PR #601: Recorte 61 (Checkbox aria-label)
- **Delta:** ~31 Checkboxes com aria-label (EnviarComunicacao anexos, Configuração Cobrança, Romaneio, Fiscal cliente).
- **Roteiro HML curto:** Modal comunicação anexos NF-e/Boleto; Cobrança ativar empresa; Liquidação em lote selecionar todos.

## 05/12/2026 — Handoff PR #601: Recorte 60 (Switch aria-label)
- **Delta:** ~184 Switches com aria-label do Label vizinho (Cadastros forms, Portal, Chatbot roteamento, etc.).
- **Roteiro HML curto:** Cargo Form switch Ativo; Aba e-commerce Exibir no Site; Roteamento Inteligente toggles.
- **Próximo:** HML; Checkbox; consolidação DashboardCorporativo sob Nuvem.

## 05/12/2026 — Handoff PR #601: Recorte 59 (selectselect/ButtonButton + a11y)
- **Delta:** 23 `<selectselect`→`<select`; 3 `ButtonButton`→`Button`; toast/chat/estrelas/WindowModal a11y; busy Processando/Buscando.
- **Roteiro HML curto:** Painel logístico ocorrência (select Tipo); Recebimento remover item; Toast fechar; Avaliação fornecedor estrelas; Chatbot FAB.
- **Próximo:** HML; Switch labels; consolidação DashboardCorporativo sob Nuvem.

## 05/12/2026 — Handoff PR #601: Recorte 58 (loading status/busy)
- **Delta:** role=status + aria-busy em ~47 loadings (Portal, Comercial 360, AppLayout, Financeiro, etc.).
- **Roteiro HML curto:** Portal pedidos loading; shell AppLayout; Central Cliente 360 carregando.
- **Próximo:** HML; Button size=icon sem aria-label; consolidação DashboardCorporativo sob Nuvem.

## 05/12/2026 — Handoff PR #601: Recorte 57 (empty states status)
- **Delta:** role=status em empty states (~225); BitolasDisponiveis; NotificationCenter sem status aninhado.
- **Roteiro HML curto:** Empresas lista vazia; Hub sem conversas; Produção bitolas; sino de notificações vazio.

## 05/12/2026 — Handoff PR #601: Recorte 56 (date Inputs)
- **Delta:** aria-label em Inputs type=date sem id (caixa/extrato, pedido, inventário, logística).
- **Roteiro HML curto:** extrato período; pedido data solicitada; relatório logístico início/fim.
- **Próximo:** empty states; HML; consolidação DashboardCorporativo sob Nuvem.

## 05/12/2026 — Handoff PR #601: Recorte 55 (inputMode number)
- **Delta:** inputMode numeric/decimal em type=number (~427 campos).
- **Roteiro HML curto:** ItemProdução quantidades; Produto peso; Produção Mobile apontamento.

## 05/12/2026 — Handoff PR #601: Recorte 54 (autoComplete email/password)
- **Delta:** autoComplete em emails e passwords/API keys (Cliente, Motorista, Gateways, NFe, WhatsApp, Backup, etc.).
- **Roteiro HML curto:** cadastro cliente e-mail; motorista login; gateway API key.
- **Próximo:** inputMode number; HML; consolidação DashboardCorporativo sob Nuvem.

## 05/12/2026 — Handoff PR #601: pós-R53 + suite
- **Branch / PR:** `cursor/frontend-dashboard-cadastros-3cfd` (PR #601).
- **Suite:** `npm test` 3042 pass / 196 fail (snapshots “unchanged” por a11y intencional; sem mascarar baseline).
- **Fix:** SelectTrigger certificado em ConfigFiscalAutomatica (id correto).
- **Próximo:** HML Nuvem; consolidação DashboardCorporativo/Chatbot×Hub.

## 05/12/2026 — Handoff PR #601: Recorte 53 (Label ↔ Select shadcn)
- **Delta:** ~290 Label htmlFor + SelectTrigger id; filtros/agendamento relatórios; config expedição; conciliação manual.
- **Roteiro HML curto:** filtros globais de relatórios; config WhatsApp expedição; conciliação decisão.
- **Próximo:** suite completa; HML; consolidação DashboardCorporativo sob Nuvem.

## 05/12/2026 — Handoff PR #601: Recorte 52 (SelectTrigger ↔ htmlFor)
- **Delta:** SelectTrigger com id nos formulários Label+Select; limpeza de ids que colidiam com Input.
- **Roteiro HML curto:** Agenda status; Configurações idioma/timezone; Cliente tipo; Centro de custo status.

## 05/12/2026 — Handoff PR #601: Recorte 51 (Label htmlFor restante)
- **Delta:** varredura Label+Input/Textarea htmlFor restante (~546); ContratoForm ids nos SelectTrigger.
- **Roteiro HML curto:** ContratoForm; CaixaCentral; formulários Cadastros/Financeiro tocados no lote.

## 05/12/2026 — Handoff PR #601: Recorte 50 (Label htmlFor lote 2)
- **Delta:** ~158 Label htmlFor (Produto/Empresa/Armado/Endereços/Fiscal/Chatbot/Cobrança/Banco/Backup/Apontamento/OC).
- **Roteiro HML curto:** ProdutoForm; Empresa; Armado padrão; Ordem de compra.
- **Próximo:** restantes Label+htmlFor; suite completa; HML.

## 05/12/2026 — Handoff PR #601: Recorte 49 (Label htmlFor formulários)
- **Delta:** ~210 Label htmlFor↔id em formulários prioritários (Cadastros/Comercial/RH/CRM/Portal/Produção Mobile).
- **Roteiro HML curto:** Cliente PrincipalTab; Representante; Produção Mobile apontamento; Portal configurações.
- **Próximo:** restantes Label+htmlFor; suite completa; HML; consolidação DashboardCorporativo sob Nuvem.

## 05/12/2026 — Handoff PR #601: Recorte 48 (selects nativos restantes)
- **Delta:** aria-label nos selects nativos restantes (Financeiro/Relatórios/Chatbot/Expedição/Sistema/etc.).
- **Roteiro HML curto:** detector anomalias período; conciliação conta; romaneio motorista; dashboard performance.
- **Próximo:** Label+htmlFor restantes; suite completa; HML; consolidação DashboardCorporativo sob Nuvem.

## 05/12/2026 — Handoff PR #601: Recorte 47 (ícones restantes + selects)
- **Delta:** cobertura dos `size="icon"` restantes; selects Contas/Roteirização/Rentabilidade.
- **Roteiro HML curto:** fechar detalhes cliente/fornecedor; ponto aprovar/rejeitar; contas pageSize; rota motorista/veículo.

## 05/12/2026 — Handoff PR #601: Recorte 46 (listagens, OP, Chatbot, Assinatura)
- **Delta:** aria-label em ações de listagem (~59 ícones); FormularioOrdemProducao; Templates/Canais; AssinaturaEletronicaModal.
- **Roteiro HML curto:** Entregas ações; Comissões aprovar; Orçamentos editar; OP selects; Assinatura campos.

## 05/12/2026 — Handoff PR #601: Recorte 45 (Agenda, Hub, Aprovação, Kanban, Portal)
- **Delta:** Agenda nav; Hub filtros/composer; Aprovação Descontos; Kanban empresa; Plano Contas edit; Portal sino; modais financeiro; Extrato; paginação.
- **Roteiro HML curto:** Agenda ←/→; Hub canal/prioridade/anexo; Aprovação Descontos filtros; Kanban empresa; Portal notificações.

## 05/12/2026 — Handoff PR #601: Recorte 44 (EmptyState, Notificações, Dashboard, CEP)
- **Delta:** EmptyState status; NotificationCenter; Dashboard Corporativo filtros; BuscaCEP; Conciliação lote; Ctrl+K.
- **Roteiro HML curto:** sino de notificações; Dashboard Corporativo período/empresa; CEP no cadastro; Ctrl+K.

## 05/12/2026 — Handoff PR #601: Recorte 43 (placeholders lote + CRM/Fiscal/Painel)
- **Delta:** lote `…` no frontend (exceto V24); CRM listas; PlanoContas; Painel Logístico; FiltrosCompras.
- **Roteiro HML curto:** CRM → oportunidades/interações/campanhas; Fiscal plano de contas; Painel logístico busca.

## 05/12/2026 — Handoff PR #601: Recorte 42 (RBAC, Contratos, Entregas, Chatbot)
- **Delta:** buscas RBAC/perfis/usuários; Contratos; EntregasListagem; Chatbot templates/base/pedido.
- **Roteiro HML curto:** Sistema → acessos/perfis; Contratos busca; listagem entregas; Chatbot templates.

## 05/12/2026 — Handoff PR #601: Recorte 41 (Estoque tabs, Portal, Produção)
- **Delta:** buscas Estoque (solicitações/recebimento/requisições/lotes); Portal pedidos/FAQ/docs; SeletorProdução UTF-8.
- **Roteiro HML curto:** Estoque abas → busca; Portal → pedidos/FAQ; Produção → seletor produto.

## 05/12/2026 — Handoff PR #601: Recorte 40 (switcher, pesquisa, estoque, compras, auditoria)
- **Delta:** EmpresaSwitcher + PesquisaUniversal; Timeline; Movimentações; OC/Fornecedores; Logs Auditoria.
- **Roteiro HML curto:** trocar empresa → busca; Ctrl+K pesquisa universal; Estoque movimentações; Compras OC/fornecedores; Auditoria usuário.

## 05/12/2026 — Handoff PR #601: Recorte 39 (placeholders … Agenda/Comercial/Financeiro)
- **Delta:** Agenda/ProducaoMobile + lote Comercial/Financeiro sem `placeholder="..."` (exceto V24 reservado).
- **Roteiro HML curto:** Agenda → filtro usuário/meet; Produção mobile observação; wizard pedido selects.

## 05/12/2026 — Handoff PR #601: Recorte 38 (pages Empresas/Site/Hub + Financeiro)
- **Delta:** busca Empresas/OrcamentoSite/Hub; mensagens Hub/Chatbot; placeholders ContaPagar/Receber/Movimento.
- **Roteiro HML curto:** `/Empresas` busca; site catálogo + checkout contato; Hub busca/mensagem; Contas a Pagar selects.

## 05/12/2026 — Handoff PR #601: Recorte 37 (placeholders … forms Cadastros)
- **Delta:** placeholders tipográficos em Gateway/Operador/Empresa/Grupo/Representante/WhatsApp/Boletos/Integração e seções Produto; UTF-8 contábil.
- **Roteiro HML curto:** abrir forms Cadastros → placeholders com `…`; Produto → conta contábil.

## 05/12/2026 — Handoff PR #601: Recorte 36 (buscas Financeiro/Comercial restantes)
- **Delta:** Conciliação/Multicanal/PDV; Revenda/TabelaPreço/Histórico; VisualizadorUniversal; SearchInputIsolado.
- **Roteiro HML curto:** PDV → buscar produto/cliente; Conciliação → busca; Visualizador Cadastros → busca.

## 05/12/2026 — Handoff PR #601: Recorte 35 (buscas Comercial/Fiscal + FormaPagamento)
- **Delta:** buscas tipadas Clientes/Pedidos/Entrega/Retirada/Produto/Comissões/NF; selects FormaPagamento `…`.
- **Roteiro HML curto:** Comercial → buscas; Notas Fiscais → busca; Forma de Pagamento → gateway/banco.

## 05/12/2026 — Handoff PR #601: Recorte 34 (buscas Cadastros compartilhadas + Despesas)
- **Delta:** TableUniversal/EntitySelect busca tipada; Formas/Despesas/Origem Pedido; selects Despesa `…`.
- **Roteiro HML curto:** tabela universal → busca; seletor entidade → busca; Formas de Pagamento/Despesas/Origem.

## 05/12/2026 — Handoff PR #601: Recorte 33 (Gateways/Filial/forms + Remessa + Produto)
- **Delta:** Gateways busca tipada; Filial e forms Cadastros com labels/`…`; Produto selects; Remessa banco acessível.
- **Roteiro HML curto:** Gateways → busca; Filial/Segmento/Tabela Preço; Remessa → banco; Produto → selects.

## 05/12/2026 — Handoff PR #601: Recorte 32 (endereço Cliente + ContatoB2B + Representantes)
- **Delta:** endereço principal tipado no Cliente Completo; ContatoB2B com labels/tel/email; Representantes busca tipada; empty contatos com status.
- **Roteiro HML curto:** Cliente → endereço; Contato B2B → e-mail/tel; Representantes → busca/filtros.

## 05/12/2026 — Handoff PR #601: Recorte 31 (nomes Cliente + KPIs/Header Financeiro)
- **Delta:** nome/razão/fantasia tipados + selects `…` no Cliente Completo; Header/KPIs Financeiro com region/aria-label/ícones ocultos.
- **Roteiro HML curto:** `/Cadastros` Cliente → nomes e selects; `/Financeiro` header consolidado + cards KPI anunciados.

## 05/12/2026 — Handoff PR #601: Recorte 30 (cards bloco Cadastros + docs Cliente)
- **Delta:** cards dos 6 blocos com aria-label; CNPJ/CPF/CEP tipados no Cliente Completo.
- **Roteiro HML curto:** `/Cadastros` focar cards de bloco; abrir Cliente → CNPJ/CPF/CEP com type/inputMode corretos.

## 05/12/2026 — Handoff PR #601: Recorte 29 (limpar busca + empty Pagar + títulos)
- **Delta:** Cadastros limpar busca acessível; Contas a Pagar empty status; PedidoTitulosHttp busy/labels/tabela.
- **Roteiro HML curto:** busca Cadastros → Limpar; Contas a Pagar lista vazia anunciada; detalhe pedido → Consultar títulos com Carregando….

## 05/12/2026 — Handoff PR #601: Recorte 28 (SearchInput + LaunchpadCard a11y)
- **Delta:** SearchInput `type=search` + aria; Cadastros busca universal tipográfica; LaunchpadCard com `aria-label` Abrir.
- **Roteiro HML curto:** `/Cadastros` busca universal tipada; `/Financeiro` cards com rótulo acessível no foco.

## 05/12/2026 — Handoff PR #601: Recorte 27 (filtros DataTable + busca Orçamentos)
- **Delta:** filtros de coluna tipados no DataTable; Orçamentos com buscas `type=search` e placeholders `…`.
- **Roteiro HML curto:** Contas a Receber filtrar coluna; Orçamentos pesquisar número/cliente/produto tipado.

## 05/12/2026 — Handoff PR #601: Recorte 26 (busca Pedidos + destaque deep-link)
- **Delta:**
  1. PedidoCanonicoPanel: buscas tipadas + aria nos filtros.
  2. DataTable `focusedRowId` → Contas a Receber destaca `conta_receber_id` do deep-link 360.
- **Roteiro HML curto:** deep-link com título existente → linha com `data-deeplink-focus=true`; lista de pedidos com busca tipada.

## 05/12/2026 — Handoff PR #601: Recorte 25 (a11y Contas a Pagar + busca Central 360)
  1. Contas a Pagar: busca tipada + matcher id/pedido/fornecedor; limpa na troca de empresa.
  2. Central 360: pesquisa/responsável com `type=search`.
- **Roteiro HML curto:** `/Financeiro` Contas a Pagar → buscar por id; trocar CPA↔3Z limpa busca; `/Comercial` pesquisa universal tipada.

## 05/12/2026 — Handoff PR #601: Recorte 24 (deep-link Financeiro vazio fail-closed)
- **Delta:** banner `financeiro-deeplink-empty` quando o foco `pedido_id`/`conta_receber_id` não casa título na listagem — sem presumir quitação.
- **Roteiro HML curto:** deep-link com id inexistente no contexto → alerta âmbar + lista vazia; Limpar foco restaura busca.

## 05/12/2026 — Handoff PR #601: Recorte 23 (tile Abrir `carregando` na troca de empresa)
  1. `cadastrosSearchFilter.resolveCadastroTileState` + labels `Carregando…`.
  2. `/Cadastros` propaga `contextoCarregando` aos blocos 1–6.
  3. Tiles desabilitados com `data-tile-state=carregando` / `aria-busy` durante sync HTTP (não confundir com RBAC).
- **Roteiro HML curto:** `/Cadastros` CPA → trocar 3Z → tiles `Carregando…` até barra `data-cadastros-contexto-estado=ativo` → Abrir Cliente/Produto liberado.

## 05/12/2026 — Handoff PR #601: Recorte 22 (deep-link 360 → Financeiro)
  1. `financeiroLaunchpadAccess`: parse/gate/search do deep-link oficial do Comercial 360.
  2. `/Financeiro` abre Contas a Receber com foco `pedido_id`/`conta_receber_id` (fail-closed por contexto/RBAC).
  3. Contas a Receber: banner de foco + filtro por id/pedido/parcela; limpa na troca de empresa.
- **Roteiro HML curto:** `/Comercial` → timeline Financeiro → URL com `pedido_id`/`conta_receber_id` → Contas a Receber filtrado; trocar CPA↔3Z deve limpar foco residual; URL de outra empresa não abre título.

## 05/12/2026 — Handoff PR #601: Recorte 21 (a11y 360 parcial/conversão + importados)
  1. Timeline: `role="status"` em entrega parcial e demais estados; CTAs com `aria-label`/focus-visible.
  2. Conversão Orçamento→Pedido: labels associadas a Operação/Data/Local.
  3. Cliente importados: e-mail/tel tipados + placeholders `…`.
- **Roteiro HML curto:** `/Comercial` pedido com entrega parcial → badge + CTA com rótulo acessível; Fechar orçamento → campos rotulados; Cliente → e-mail/tel com type correto.

## 05/12/2026 — Handoff PR #601: Recorte 20 (prova Chrome descarte + a11y conversão)
  1. Chrome: `HTTP_CONTEXT_CHANGED` limpa espelho Cadastral + cards Endereços; reopen restaura.
  2. Orçamentos 360: `Carregando/Salvando/Fechando…` + `aria-busy` na conversão.
- **Roteiro HML curto:** Cliente aberto → trocar empresa no seletor → espelho/endereços limpam até reabrir; Orçamento → Fechar → botão Confirmar com estado busy tipográfico.

## 05/12/2026 — Handoff PR #601: Recorte 19 (descarte locais + a11y Endereços)
  1. Troca de empresa/grupo: `HTTP_CONTEXT_CHANGED` limpa catálogo/rascunho de locais (espelho Cadastral não fica stale).
  2. Formulário Endereços alinhado a Contatos/Fornecedor (labels, autocomplete, types, placeholders `…`).
- **Roteiro HML curto:** abrir Cliente → aba Endereços → Adicionar → conferir labels/tel/url; trocar CPA→3Z com formulário aberto → espelho/lista de endereços limpam até reabrir.
- **Próximo:** suite completa; HML autenticada; consolidação DashboardCorporativo sob Nuvem.

## 05/12/2026 — Handoff PR #601: Recorte 18 (espelho Cadastral Cliente + skills #641)
  1. Cliente: espelho CADASTRAL/FISCAL de `cliente_locais` nos campos Endereço Principal (leitura HTTP); edição na aba Endereços; prova Chrome abrir→editar→salvar→reabrir.
  2. Skills #641 @ `6b4d863c7` confirmadas (`web-design-guidelines`, `vercel-react-best-practices`, `playwright-cli`, `erp-continue`); CONTINUE aplicado.
  3. Comercial 360 conversão/parcial: já coberto (Recortes 12–15); suite flow verde.
- **Roteiro HML (Vinícius):** `docs/evidence/cliente-cadastral-mirror-roteiro-vinicius-20261205.txt` — Dados Gerais espelha Cadastral; editar na aba Endereços; Salvar/reabrir; read-only; CPA→3Z.
- **Evidências:** `docs/evidence/cliente-cadastral-mirror-chrome-20261205.png`, `docs/evidence/skills-piloto-641-confirmacao-20261205.txt`.
- **Dependência Nuvem:** se GET locais sem CADASTRAL e MASTER sem endereço — devolver evidência sanitizada (campo/finalidade ausente no BFF). HML conversão 4xx/5xx.
- **Próximo:** HML autenticada do espelho; consolidação DashboardCorporativo/Chatbot×Hub sob Nuvem.

## 05/12/2026 — Handoff PR #601: Recorte 17 (Chrome quickAccess + contexto 360 + Fornecedor a11y)
  1. Prova Chrome: cards Acesso Rápido CPA/3Z com `data-drilldown-url` período/empresa/`origem=dashboard`.
  2. Central 360: badge Escopo Grupo/Empresa + data-attrs no cabeçalho.
  3. Fornecedor contato: type/autocomplete/placeholders `…`.
- **Roteiro HML curto:** `/Dashboard` → inspecionar card Comercial; `/Comercial` → badge Escopo; `/Cadastros` Fornecedor → e-mail/tel com type correto.
- **Próximo:** HML autenticada; consolidação DashboardCorporativo/Chatbot×Hub sob Nuvem.

## 05/12/2026 — Handoff PR #601: Recorte 16 (quickAccess + motivo timeline + Pedido oficial)
  1. Dashboard: cards Acesso Rápido usam `shortcutUrls` + `handleNavigateDirect`; `data-drilldown-url`; peel/hash Dashboard preservado.
  2. Comercial 360: timeline compacta mostra motivo de etapa bloqueada; Pedido prioriza mensagem oficial da API.
- **Roteiro HML curto:** `/Dashboard` mudar período/empresa → card Comercial `data-drilldown-url` com query; `/Comercial` Grupo sem empresa → etapa Faturamento bloqueada com hint visível (não só tooltip).
- **Próximo:** HML autenticada CPA/3Z; consolidação DashboardCorporativo sob Nuvem.

## 05/12/2026 — Handoff PR #601: Recorte 15 (Abrir blocos 2–6 + mensagem oficial conversão)
  1. Cadastros: Bloco2–6 (incl. tile Produtos e App Motorista) alinhados ao gate do Bloco1 — Abrir sem `data-permission`, com `data-tile-state`.
  2. Comercial 360: `errorMessage` da conversão prioriza corpo oficial da API; prova sintética 409/422 com Alert inline.
- **Roteiro HML curto:** `/Cadastros` → Abrir em Produtos/Financeiro/Logística/Organizacional/Tecnologia ≠ “Acesso negado” com perfil módulo; `/Comercial` 3Z converter orçamento com 409 de vínculo → ler texto oficial no Alert (não só toast genérico).
- **Próximo:** HML autenticada CPA/3Z; peel `quickAccess` Dashboard se Nuvem autorizar; consolidação DashboardCorporativo.

## 05/12/2026 — Handoff PR #601: Recorte 14 (skills + Clientes Abrir + contexto 360 + inventário v22)
  1. Skills de `codex/skills-erp-piloto` (`web-design-guidelines`, `vercel-react-best-practices`, `playwright-cli`, `erp-continue`) no checkout da PR; evidência `docs/evidence/skills-piloto-web-design-20261205.txt`.
  2. Cadastros Clientes: Button Abrir sem `data-permission` que mascarava `canViewEntity` (`Bloco1Pessoas.jsx` + `data-tile-state`); Contatos com labels/`type`/autocomplete (`GerenciarContatosClienteForm.jsx`).
  3. Comercial 360: badge de empresa sempre visível na timeline (`data-empresa-contexto`).
  4. Inventário v22 ampliado no `STATUS_DO_PROJETO.md` (Home, Hub×Chatbot, portal, FinanceiroEtapa4 órfão) — zero tela paralela.
- **HD Externo / login autenticado:** fora do escopo deste Cloud Agent (clone GitHub interno). Latência Cadastros: baseline `openTimingMs` ~121 ms (Recorte 11, sintético).
- **Roteiro HML curto:** `/Cadastros` CPA → tile Clientes `data-tile-state=liberado`, Abrir ≠ “Acesso negado”, Network 0 antes do clique → abrir Contatos e conferir labels; `/Comercial` → timeline com badge empresa/grupo; conversão 3Z e parcial = HML Nuvem.
- **Próximo:** HML 4xx/5xx conversão; `quickAccess` peel após Nuvem; consolidação DashboardCorporativo/Home/Chatbot.

## 05/12/2026 — Handoff PR #601: Recorte 13 (Chrome atalhos + parcial timeline + peel erros)
- **Delta (provas, sem nova tela):**
  1. Dashboard montado: clique atalho Comercial no Grupo preserva período/contexto; CPA/3Z com `data-drilldown-url` período+empresa; seed localStorage para `entityGuard`.
  2. Timeline montada: entrega parcial 3Z (8º cenário) com badge/CTA Expedição.
  3. Peel fonte: Alert inline Orçamento/Pedido + toast.
- **Capturas:** `docs/evidence/dashboard-atalhos-chrome-mounted-20261205.png`, `docs/evidence/comercial360-entrega-parcial-chrome-20261205.png`.
- **Roteiro HML:** `/Dashboard` Grupo → Atalho Comercial (URL com periodo/group); CPA trimestre → inspecionar `data-drilldown-url`; `/Comercial` 3Z pedido parcial → timeline; falha save → Alert.
- **Próximo:** HML 4xx/5xx real na conversão; alinhar `quickAccess` do Dashboard (exige peel/hash) após ok Nuvem; consolidação DashboardCorporativo.

## 05/12/2026 — Handoff PR #601: Recorte 12 (entrega parcial 3Z + erros inline + atalhos Dashboard)
  1. Comercial 360: `resolvePedidoEntregaParcial` + etapa Expedição `parcial` / `estadoOperacional=entrega_parcial` / CTA Continuar Entrega Parcial (só com evidência oficial).
  2. `PedidoTimelineFluxo`: estilo/badge `parcial`.
  3. Erros inline: Orçamento (`orcamento-action-error` / `orcamento-conversion-error`) e Pedido (`pedido-form-error`) sem perder rascunho.
  4. Dashboard: `shortcutUrls` no view-model propagados aos atalhos com `periodo` + `group_id`/`empresa_id` + `scopeType` + `origem=dashboard`.
- **Roteiro HML curto:** `/Comercial` 3Z pedido com entrega parcial → badge/CTA; falha save/convert → Alert inline; `/Dashboard` mudar período → atalho Comercial/Relatórios leva query do período/contexto.
- **Capturas:** `docs/evidence/comercial360-entrega-parcial-3z-20261205.png`, `docs/evidence/dashboard-atalhos-periodo-contexto-20261205.png`.
- **Próximo:** prova Chrome montada dos atalhos; HML real de conversão com 4xx/5xx; consolidação DashboardCorporativo após Nuvem.

## 05/12/2026 — Handoff PR #601: Recorte 11 (Bugbot + elegibilidade cliente 3Z + inventário Base44)
  1. Dashboard: loading de contexto sem exigir `hasContextoAtivo` quando a sessão HTTP ainda tem `groupId` (troca limpa visual sem alerta enganoso).
  2. Cadastros: alias `grupo_id` no `groupId`; `openTimingMs` medido no teste montado; alias coberto no Chrome.
  3. Fornecedor: omit de campos legado/proveniência vazios no create.
  4. Comercial 360: `explainClienteEmpresaPickerEmpty` + aviso em Orçamento/Pedido quando o cliente existe em Cadastros mas não é elegível na empresa (3Z).
  5. Inventário inicial Dashboard duplicado vs Base44 v22 registrado no `STATUS_DO_PROJETO.md` (ação: não criar paralelo; consolidar sob Nuvem).
- **Roteiro HML curto:** `/Cadastros` Network 0 antes do clique → troca Grupo CPA→CPA→3Z → Produtos busca/paginação; `/Comercial` Orçamento/Pedido na 3Z buscar cliente bloqueado e ler aviso `data-cliente-picker-empty`; `/Dashboard` trocar empresa e ver `Carregando contexto…` sem “selecione Grupo/Empresa”.
- **Próximo:** entrega parcial + feedback de erros na cadeia 3Z; consolidação visual azul-claro dos dashboards paralelos após decisão da Nuvem.

## 30/11/2026 — Handoff PR #601: Recortes 7 a 10 (`2baa8d6c6` → `4eab5ec92`) + Capturas Sintéticas + Roteiro HML
- **Branch / PR:** `cursor/frontend-dashboard-cadastros-3cfd` (PR #601, base `codex/casa-fechamento-hml-20261114`). Zero diff em caminhos reservados ao Codex (`server/*`, `src/api/*`, `src/components/cadastros/VisualizadorUniversalEntidadeV24.jsx`, `src/pages/Relatorios.jsx`, `src/pages/Expedicao.jsx`, `.cursor/*`, `.codex/*`, `AGENTS.md`, `PLANO_*.md`, `docs/vps/evidence/*`).
- **Commits liberados sobre `5fdbdf34`:**
  1. `2baa8d6c6` — Cadastros Gerais (`src/pages/Cadastros.jsx`): badge/banner `Carregando contexto…` durante troca de Empresa sem exibir alerta enganoso de seleção de contexto; Produtos de Revenda (`src/components/cadastros/VisualizadorProdutos.jsx`): colunas **Unidade**, **Tipo** e **Classificação**, faixa de escopo/carregamento e legenda de indisponibilidade (`—` ≠ zero). Prova Chrome real em `tests/mounted-cadastros-layout-acoes.test.js` (0 chamadas antes do clique, troca `Grupo CPA → CPA → 3Z` descartando resposta atrasada de `CPA`).
  2. `ce6a424d8` — Fornecedores (`src/components/cadastros/CadastroFornecedorCompleto.jsx`, `src/components/cadastros/fornecedor/FornecedorFormSections.jsx`): preservação de `codigo_legado` com zeros à esquerda (`"000456"`), campo bloqueado `#fornecedor_codigo_legado` com procedência, campo `#whatsapp`, modo somente leitura real (`data-fornecedor-readonly="true"` + `<fieldset disabled>`) e alerta inline de erro preservando rascunho. Prova Chrome real em `tests/mounted-fornecedor-edicao.test.js`.
  3. `f1e70b378` — Financeiro Comercial 360 (`src/components/comercial/centralVendas360Flow.js`, `src/components/comercial/pedido/PedidoTitulosHttp.jsx`): colunas `Parcela | Modalidade | Situação | Vencimento | Valor original | Valor recebido | Saldo`, estados distintos (**Planejamento financeiro**, **Boleto em aberto**, **Cartão em aberto**, **Em aberto**, **Baixa parcial**, **Quitado**, **Estornado**, **Indisponível**) em aritmética `BigInt`, exclusão de `estornado`/`indisponivel` da baixa, nota de contrato para modalidade ausente e prova Chrome real em container `390px` com teclado `Enter`/`Esc` e preservação de filtros/foco (`tests/comercial-360-flow.test.js`, `tests/mounted-cadastro-select-and-comercial360.test.js`, `tests/pedido-titulos-http-mounted.test.js`).
  4. `0084651c7` — Dashboard (`src/pages/Dashboard.jsx`, `src/components/dashboard/DashboardExecutiveTopSection.jsx`, `src/components/dashboard/DashboardMultiempresaBanner.jsx`): propaga `isLoadingContexto` e exibe `Carregando contexto da empresa…` / `Atualizando contexto…` na troca de Empresa sem alerta enganoso. Prova Chrome real em `tests/dashboard-mounted-states.test.js`.
  5. `4eab5ec92` — Alinhamento de peels autorizados (`CadastroFornecedorCompleto.jsx`, `tests/cadastro-query-payload-boundaries.test.js`, `tests/helpers/restoreDashboardCadastroCounts.js`) mantendo 100% dos hash pins SHA-256 originais inalterados.
- **Dependências de backend encaminhadas ao Codex:**
  1. `GET /api/v1/pedidos/:id/titulos`: retornar `modalidade`/`forma_pagamento` oficial e campo/status explícito de `estornado` (mais eventos de baixa/estorno).
  2. `Fornecedor`: contrato HTTP de edição/criação, múltiplos contatos/endereços (alinhado ao `/locais` de Clientes) e histórico de compras paginado por período/Empresa.
  3. `Dashboard`: agregados oficiais de período (Empresa e Grupo por `empresa_id`) para Faturamento (NF-e), Recebimentos/Contas a Receber, Contas a Pagar, Fluxo de Caixa, Estoque, Produção e Expedição.
  4. Mantidos: `periodo_inicio`/`periodo_fim` e listagem em Grupo em `GET /api/v1/pedidos` para Histórico de Compras; alinhamento RBAC singular/plural do botão `Produtos` em `/Cadastros`; campos HTTP pendentes de Clientes (`condicao_comercial`, `configuracao_fiscal`, vínculos comerciais, `documentos[]`, extras logísticos de `cliente_locais`).
- **Validação completa (dados sintéticos ≠ homologação real HML):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.119/3.119 PASS (0 FAIL, 0 SKIP, 0 TODO)**, `npm run lint` PASS (0 erros), `npm run typecheck` PASS, `npm run build` PASS (13.68s), `git diff --check` PASS.
- **Roteiro curto para homologação HML (CPA e 3Z):**
  1. `/Cadastros`: abrir com Network limpo → confirmar 0 chamadas antes do clique → trocar `Grupo CPA ↔ CPA ↔ 3Z` e confirmar estado `Carregando contexto…` (sem alerta enganoso) → abrir Produtos de Revenda e conferir Unidade/Tipo/Classificação e `—` para campos sem evidência.
  2. `/Cadastros → Clientes e Fornecedores`: abrir registro importado (`codigo_legado` com zeros à esquerda) → validar telefone/WhatsApp/e-mail/endereço principal/múltiplos locais → editar, salvar e reabrir → testar perfil somente leitura e erro de salvamento preservando rascunho → em Cliente abrir aba `Histórico` sob demanda e testar detalhe + `Esc`.
  3. `/Comercial` (Comercial 360): conferir fila por equipe (Empresa responsável, etapa, motivo, responsável, próxima ação), abrir pedido Revenda e Produção via `Enter`/`Esc` inclusive em tela estreita `390px` → abrir seção Financeiro e validar colunas `Parcela | Modalidade | Situação | Vencimento | Valor original | Valor recebido | Saldo` e estados distintos.
  4. `/Dashboard`: validar troca rápida de Empresa (`Carregando/Atualizando contexto…`), separação `Pedidos ≠ Faturamento (NF-e) ≠ Recebimentos`, estados `zero confirmado`, `parcial`, `indisponível` e `sem acesso`, e ida/volta para `/Relatorios` preservando filtros.

## 30/11/2026 — Handoff PR #601: Bugbot 6/6 Medium Fechados (Comercial 360, Clientes e Produtos)
- **Branch / PR:** `cursor/frontend-dashboard-cadastros-3cfd` (PR #601, base `codex/casa-fechamento-hml-20261114`). Zero diff em caminhos reservados ao Codex.
- **Delta adicional sobre `a899dfb96` (todos os achados Medium do Bugbot fechados + testes):**
  1. **`centralVendas360Flow.js` + `PedidoTimelineFluxo.jsx`:** `resolvePedidoProducaoState` distingue `producao`, `revenda` e `indefinido` e delega `indefinido` a `stageStatus(3, rank >= 4, false)`: linhas anteriores à Produção exibem `Itens pendentes` sem fabricar `Revenda`/`N/A`, e linhas já avançadas (`PRONTO_ENTREGA`/`FINALIZADO`) não bloqueiam pedidos concluídos (`status: 'concluido'`, badge `Itens não carregados`).
  2. **`CentralVendas360Shell.jsx`:** `onHttpContextChanged` normaliza `groupId`/`empresaId`/`token`/`actorId`, tratando transições `Grupo ↔ Empresa` (`'' ↔ uuid`) para invalidar seleção/snapshots obsoletos.
  3. **`PedidoCanonicoPanel.jsx`:** `show(row)` captura `epochAtOpen`, limpa o snapshot financeiro do shell com `epochAtOpen` e só republica o detalhe hidratado (`api.get`) se `selectionEpochLiveRef.current === epochAtOpen` (zero ressurreição de seleção limpa durante `api.get` em voo).
  4. **`CadastroClienteCompleto.jsx`:** `formFieldsLocked` desabilita campos/ações em todas as abas (`Dados Gerais`, `Endereço Principal (Fiscal)`, `Contatos`, `Endereços`, `Financeiro`, `Fiscal` e `Anexos`) em modo somente leitura/carregamento/incompleto, preservando `ClienteLocaisRevisao` sob RBAC próprio `cliente_local` e integridade SHA-256 (`tests/helpers/clienteLocalOperationalRemainder.js`).
  5. **`ClienteDadosImportadosSection.jsx`:** escalares `nome_social`, `email`, `telefone`, `celular` e `codigo_legado` passam a ser omitidos do payload quando originalmente ausentes (enviam `null` somente em limpeza explícita de valor pré-existente).
  6. **`VisualizadorProdutos.jsx`:** modal de setor exibe estados de carregamento/erro/vazio de `SetorAtividade`, desabilita envio sem setor resolvido e feedback via toast (preservando `tests/production-command-types.test.js` via `tests/helpers/iaResponseValidationRemainder.js`).
- **Validação completa (dados sintéticos ≠ homologação real HML):** `npm run audit:baseline` PASS, `npm run lint` PASS (0 erros), `npm run typecheck` PASS, `npm run build` PASS, `TZ=America/Sao_Paulo npm test` **3.114/3.114 PASS (0 FAIL, 0 SKIP)**, `git diff --check` PASS.

## 30/11/2026 — Handoff PR #601: Bugbot `562ed9c87` (Saldo `"0.000000"` em `PedidoTitulosHttp` + `origem` Persistível em Clientes)
- **Branch / PR:** `cursor/frontend-dashboard-cadastros-3cfd` (PR #601, sincronizada com `origin/codex/casa-fechamento-hml-20261114` via `562ed9c87`). Zero diff em caminhos reservados ao Codex.
- **Delta adicional (2 achados Medium do Bugbot):**
  1. **`PedidoTitulosHttp.jsx`:** `hasOpenOfficialSaldo` passa a usar `parseOfficialMoneyMicros` (`BigInt` 6 casas decimais), tratando `"0.000000"` como quitado (sem botão `Registrar baixa`), alinhado ao `PedidoTimelineFluxo`. Validado em Chrome real (`tests/mounted-cadastro-select-and-comercial360.test.js`, cenário `quitado6`).
  2. **`ClienteDadosImportadosSection.jsx`:** removida a opção selecionável `Não informada` (`__none__`) que não persistia no contrato HTTP não-nulável de `clientes.origem`; o `Select` mantém placeholder `"Não informada (padrão ERP)"` quando vazio e lista somente os valores válidos de `CLIENTE_ORIGEM_OPTIONS`. Validado em Chrome real (`tests/mounted-cliente-importado-edicao.test.js`).

## 30/11/2026 — Handoff PR #601: Sincronização Limpa com Base + Bugbot `detailOnly`/Editar + Estabilidade CI
- **Branch / PR:** `cursor/frontend-dashboard-cadastros-3cfd` (PR #601, sincronizada sem conflitos com `origin/codex/casa-fechamento-hml-20261114` via `a96aef0bd`). Zero diff em caminhos reservados ao Codex (`server/*`, `src/api/*`, `VisualizadorUniversalEntidadeV24.jsx`, `Relatorios.jsx`, `Expedicao.jsx`, `.cursor/*`, `.codex/*`, `AGENTS.md`, `PLANO_*.md`, `docs/vps/evidence/*`).
- **Delta adicional (`f3d03df39` + `c3674bfd0`):**
  1. **`PedidoCanonicoPanel` `detailOnly={true}` + retorno ao detalhe ao fechar `Editar` (`f3d03df39`):** no Histórico de Compras do Cliente, `PedidoCanonicoPanel` não consulta nem renderiza a listagem geral da empresa (`Novo pedido`/tabela de outros clientes — zero flash na abertura/fechamento); fechar `pedido-form-dialog` (`Fechar`/`Escape`) após abrir `Editar` pelo detalhe retorna ao `pedido-detail-dialog` sem expulsar o usuário do Histórico; 1 `Escape` no detalhe fecha via `onDetailClosed`. Comprovado em teste montado no Chrome com `PedidoCanonicoPanel` real (`tests/mounted-cliente-historico-compras.test.js`).
  2. **Race em `tests/mounted-cadastros-layout-acoes.test.js` (`c3674bfd0`):** aguarda desmontagem da janela de Clientes antes de restaurar CPA e disparar `HTTP_CONTEXT_CHANGED`, eliminando `/clientes` residual durante o passo de Produto no CI `frontend` (5/5 rodadas PASS).
- **Validação completa (dados sintéticos ≠ homologação real HML):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.113/3.113 PASS (0 FAIL, 0 SKIP)**, `npm run lint` PASS, `npm run typecheck` PASS, `npm run build` PASS, `git diff --check` PASS.

## 30/11/2026 — Handoff PR #601: 10/10 Achados Bugbot Resolvidos (Histórico, Clientes e Comercial 360)
- **Branch / PR:** `cursor/frontend-dashboard-cadastros-3cfd` (PR #601, base `codex/casa-fechamento-hml-20261114`). Zero diff em `server/*`, `src/api/*`, `VisualizadorUniversalEntidadeV24.jsx`, `Relatorios.jsx`, `Expedicao.jsx`, `.cursor/*`, `.codex/*`, `AGENTS.md`, `PLANO_*.md`.
- **Rodada de hardening pós-Bugbot sobre `0ac551bb0`:**
  1. **Histórico de Compras (`f5581b242` + `c3195fa8c`):** `PedidoCanonicoPanel` conectado via `onDetailClosed={handleCloseDetail}`: 1º `Escape` respeita diálogos filhos (`pedido-cancel-dialog`, `pedido-status-dialog`, `pedido-form-dialog`); sem diálogo filho, 1 único `Escape` (ou `Fechar`) fecha o modal e retorna direto à lista filtrada do Histórico sem expor listagem geral; filtro de período reseta `currentPage=1` e mantém `PaginationControls` visível quando outra página ainda pode ter resultados; datas `YYYY-MM-DD` / `T00:00:00Z` formatadas e filtradas por dia civil local sem deslocamento em `America/Sao_Paulo`.
  2. **Clientes (`371cf255f`):** edição/criação de contatos preserva semântica omit-aware (sem injetar `""` nem `principal: false` ausente); `origem` aceita retorno a `Não informada`.
  3. **Comercial 360 (`b2ef8704b`):** `Enter` abre detalhe read-only (`show(row)`); pedido `CANCELADO` marca `Aprovação` como `cancelado`; `PedidoTitulosHttp` exige `pedido_id` consistente quando integrado ao timeline (preservando `tests/pedido-titulos-http-mounted.test.js`); `local_entrega` listado sob equipe `Comercial`; `fila_financeiro` não envia UUID de orçamento como `pedido_id`.
  4. **Estabilidade CI (`25fbd2b15`):** `tests/mounted-cadastros-layout-acoes.test.js` aguarda renderização DOM (além do request HTTP) nas buscas por nome de Cliente e Produto, eliminando o flake do job `erp-runtime-ci / frontend`.
- **Validação completa (dados sintéticos ≠ homologação real HML):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.112/3.112 PASS (0 FAIL, 0 SKIP)**, `npm run lint` PASS (0 erros), `npm run typecheck` PASS, `npm run build` PASS, `git diff --check` PASS.
- **Dependências de contratos para o Codex (inalteradas, prontas para coordenação):** período server-side e listagem paginada em Grupo no `GET /api/v1/pedidos` para Histórico de Compras; alinhamento RBAC singular/plural do botão `Produtos` em `Cadastros`; campos HTTP pendentes de Clientes e agregados oficiais de Dashboard Base44.

## 30/11/2026 — Handoff PR #601: Recortes 5, 6 e 1C (Clientes Múltiplos Endereços, Histórico de Compras e Comercial 360)
- **Novos recortes independentes prontos sobre `62f9b04e9`:**
  1. **Recorte 5 — Clientes múltiplos endereços com finalidade clara (`804e6e20d`):** `GerenciarEnderecosClienteForm.jsx` exibe explicitamente todas as finalidades oficiais (`Finalidade: Entrega`, `Cobrança (Principal)`, `Obra`, etc.) com suporte a vários endereços de entrega (`cliente_locais`). `tests/mounted-cliente-importado-edicao.test.js` monta o formulário completo real (contatos + endereços reais sem mock), validando 3 contatos (`departamento`/`ramal`), 3 endereços com finalidades explícitas, `codigo_legado` com zero à esquerda, erros `503`/`409`, salvar/reabrir e modo somente leitura.
  2. **Recorte 6 — Histórico de Compras vinculado ao Cliente (`18f683d42`):** `src/components/comercial/ClienteHistoricoPedidosSection.jsx` + `src/components/cadastros/CadastroClienteCompleto.jsx` (aba `Histórico` existente). Carrega **somente ao abrir a aba** (0 chamadas antes do clique), consome `pedidos.list` oficial paginado com `PaginationControls`, exibe **Data, Código, Empresa, Situação, Valor**, filtros por código/situação/período/Empresa, abre o detalhe oficial `PedidoCanonicoPanel` preservando filtros, página, rolagem e foco na volta/`Escape`, e distingue `vazio`, `indisponivel`, `restrito` e `carregando`. Provado no Chrome real em `tests/mounted-cliente-historico-compras.test.js`.
  3. **Recorte 1C — Comercial 360 fila por equipe (`1835e6109`):** `centralVendas360Flow.js` + `CentralVendas360Shell.jsx` exibem **código, Cliente, Empresa responsável, etapa, motivo, responsável e próxima ação permitida** em cada item da fila por equipe, provado no Chrome real em `tests/mounted-cadastro-select-and-comercial360.test.js`.
- **Contratos faltantes encaminhados ao Codex (além dos já registrados no Recorte 4):**
  1. **Histórico de Compras — período server-side (`GET /api/v1/pedidos`):** aceitar `periodo_inicio` e `periodo_fim` na listagem paginada por `cliente_id` sem exigir `incluir_resumo=true` (`httpApiClient.js:761`). Hoje o frontend filtra a página carregada e exibe aviso explícito quando `hasMore=true`.
  2. **Histórico de Compras — consolidado por Cliente em visão de Grupo (`GET /api/v1/pedidos`):** permitir listagem paginada por `cliente_id` (com `empresa_id` opcional dentre as autorizadas) retornando `empresa_id`/`empresa_nome` em escopo `grupo` (`server/src/middleware/requestContext.ts:100`). Hoje o frontend orienta escolher uma Empresa autorizada no filtro e marca o consolidado de Grupo como indisponível (sem vazio falso).
  3. **Cadastros Gerais — botão `Produtos` (singular vs plural):** alinhar `Bloco2Produtos.jsx:231` (`Cadastros.Produto.visualizar`) com `usePermissions.jsx` `SECTION_ALIASES` / payload de `/api/v1/auth/session` sob governança RBAC do Codex.
  4. **Clientes (campos ainda sem contrato HTTP) e Dashboard Base44 (agregados oficiais):** preservados conforme lista do Recorte 4 abaixo.
- **Validação completa (dados sintéticos ≠ homologação real HML):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.111/3.111 PASS (0 FAIL, 0 SKIP)**, `npm run lint` PASS (0 erros), `npm run typecheck` PASS, `npm run build` PASS, `git diff --check` PASS.
- **Roteiro curto de homologação na HML:**
  1. **Clientes (`/Cadastros → Clientes`):** abrir cliente importado (`codigo_legado` com zero à esquerda, ex.: `000123`) → conferir telefone/celular/e-mail e Endereço Principal na aba Dados Gerais → na aba Endereços conferir `Finalidade: ...` e múltiplos locais de entrega → na aba Contatos conferir múltiplos contatos (`departamento`/`ramal`) → editar, salvar e reabrir → testar perfil somente leitura e erro de salvamento preservando rascunho.
  2. **Histórico de Compras (detalhe do Cliente → aba `Histórico`):** com DevTools Network aberto, confirmar **0 chamadas** a `/api/v1/pedidos` antes de clicar em `Histórico` → abrir `Histórico` e conferir paginação, Data/Código/Empresa/Situação/Valor, filtros (código/situação/período/Empresa) → clicar em `Ver detalhe`, conferir `PedidoCanonicoPanel`, pressionar `Esc` e confirmar filtros + foco preservados → validar cliente sem pedidos (`vazio`), falha simulada (`indisponivel`) e perfil sem `Comercial.Pedido.visualizar` (`restrito`).
  3. **Cadastros Gerais (`/Cadastros`):** entrada com todas as entidades fechadas e 0 requisições de lista (mesmo com `Ações Rápidas` montado) → abrir Clientes e Produtos (após alinhamento RBAC do Codex) → busca por código/nome, paginação, total filtrado, teclado, seletores oficiais (incluindo ID fora da página) e troca `CPA ↔ 3Z`.
  4. **Comercial 360 (`/Comercial`):** validar fila por equipe com código, Cliente, Empresa responsável, etapa, motivo, responsável e próxima ação → testar Revenda e Produção, tela menor, teclado (`Esc` em 2 níveis) e retorno preservando filtros/foco/posição.
  5. **Dashboard Base44 (`/Dashboard`):** primeira tela com período, escopo (`Grupo CPA` × Empresa) e separação `Pedidos × Faturamento (NF-e) × Recebimentos` → estados `zero confirmado`, `parcial`, `indisponível` e `sem acesso` → ir a `/Relatorios` e voltar ao `/Dashboard` confirmando filtros preservados.

## 30/11/2026 — Handoff PR #601: Recorte 4 (Clientes Importados Editáveis) + Diagnóstico Botão Produtos + Roteiro HML
- **Novo recorte independente pronto (`022f684e2`) — Formulário de Clientes Importados:**
  - **Arquivos:** `src/components/cadastros/ClienteDadosImportadosSection.jsx`, `src/components/cadastros/CadastroClienteCompleto.jsx`, `src/components/cadastros/GerenciarContatosClienteForm.jsx`, `tests/helpers/clienteLocalOperationalRemainder.js`, `tests/cadastros-reopen-cliente-fornecedor-completo-behavioral.test.js`, `tests/mounted-cliente-importado-edicao.test.js`.
  - **Entrega:** exibe e permite editar campos MASTER suportados (`nome_social`, `codigo_legado` preservando zeros à esquerda e bloqueado quando procedência importada é imutável no backend, `origem`, `email`, `telefone`, `celular`, `inscricao_produtor_rural`, `numero_caixa_postal`, `cep_caixa_postal`, `caixa_postal_cobranca` omit-aware + metadados `source_system`/`legacy_id`/`migration_batch` quando presentes), expõe `departamento` e `ramal` em múltiplos contatos (`GerenciarContatosClienteForm.jsx`), reforça modo somente leitura (`data-cliente-readonly="true"` + desabilitação de campos MASTER preservando RBAC próprio de `ClienteLocaisRevisao`) e alerta inline de erro de salvamento (`data-cliente-save-error="true"`) preservando rascunho.
  - **Prova Chrome real (`tests/mounted-cliente-importado-edicao.test.js`):** abrir PJ importado com `codigo_legado: "000123"` e campo ausente (`caixa_postal_cobranca`), editar campos MASTER e contato (`departamento`/`ramal`), validar erros `503`/`409` preservando rascunho, salvar e reabrir confirmando persistência e zeros à esquerda; validar PF não-importado com `codigo_legado: "00987"`; validar modo somente leitura com 0 gravações.
- **Solicitações/contratos encaminhados ao Codex:**
  1. **Clientes — campos ainda sem contrato HTTP de gravação:** `condicao_comercial` (aba Financeiro), `configuracao_fiscal` (aba Fiscal), `vendedor_responsavel_id`/`indicador_id`/`regiao_atendimento_id`, `motivo_inatividade`, `documentos[]` (anexos — hoje fail-closed `422`) e extras logísticos de `cliente_locais` (`horario_inicio`, `horario_fim`, `contato_nome`, `contato_telefone`, `tipo_descarga`, `janela_entrega_preferencial`, `mapa_url`).
  2. **Cadastros Gerais — botão `Produtos` desabilitado (diagnóstico sem ampliar acesso pelo frontend):** `Bloco2Produtos.jsx:231-233` envia `data-permission="Cadastros.Produto.visualizar"`, avaliado em `button.jsx:57-89` via `hasPermissionKey("Cadastros.Produto.visualizar")`. Em `usePermissions.jsx:50-142`, `SECTION_ALIASES` mapeia `cliente`/`clientes` → `'pessoas'` e `departamento`/`cargo`/`turno` → `'organizacional'`, **mas não mapeia `produto`/`produtos`** (nem `servico`, `setoratividade`, `grupoproduto`, `marca`, `tabelapreco`, `kitproduto`, `catalogoweb`, `unidademedida`). Quando `/api/v1/auth/session` retorna `user.permissoes.Cadastros.produtos` sem curinga nem chave singular `produto`, `getNodeByPath(perms.Cadastros, ["Produto"])` retorna `undefined` → `false`, travando o botão como `Acesso negado` mesmo com o backend autorizando `Cadastros.produto.visualizar`. **Contrato esperado:** alinhamento canônico sob responsabilidade do Codex entre o payload de `user.permissoes` e os aliases/chaves de `usePermissions.jsx` mantendo fail-closed.
  3. **Dashboard Base44 — agregados pendentes:** endpoints oficiais agregados de período (Empresa e Grupo com decomposição por `empresa_id`) para Faturamento (NF-e), Recebimentos, Contas a Receber, Contas a Pagar, Inadimplência, Fluxo de Caixa, Estoque, Produção (OPs) e Expedição (Entregas/OTD).
  4. **Comercial 360 — contratos pendentes:** eventos explícitos de estorno em `/api/v1/pedidos/:id/titulos` e contador agregado de pendências por equipe/etapa quando necessário além da página carregada.
- **Validação completa (dados sintéticos ≠ homologação real HML):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.110/3.110 PASS (0 FAIL, 0 SKIP)**, `npm run lint` PASS (0 erros), `npm run typecheck` PASS, `npm run build` PASS, `git diff --check` PASS.
- **Roteiro para repetir na HML (Clientes + Cadastros + Comercial 360 + Dashboard):**
  1. **Clientes importados (`/Cadastros → Clientes`):** abrir cliente importado com `codigo_legado` iniciado por zero (ex.: `000123`) → conferir `codigo_legado` intacto e bloqueado (se `source_system` presente), campos `nome_social`, `email`/`telefone`/`celular`, `inscricao_produtor_rural`/caixa postal e campos ausentes em branco sem erro → editar campo permitido + contato (`departamento`/`ramal`), salvar, fechar e reabrir confirmando valores → validar usuário somente leitura (banner + campos/Salvar bloqueados) e simular erro de salvamento (alerta inline + rascunho intacto).
  2. **Cadastros Gerais (`/Cadastros`):** abrir com DevTools Network limpo → confirmar 0 requisições de listagem com tudo fechado e `Ações Rápidas` montado → expandir e abrir Clientes (e Produtos após alinhamento de permissão pelo Codex) → testar busca por código/nome, paginação, total filtrado, seleção fora da página em seletores oficiais e troca `CPA ↔ 3Z`.
  3. **Comercial 360 (`/Comercial`):** testar filtros por código/nome, Empresa, etapa, responsável e equipe na fila de pendências → abrir Revenda (`Produção = Não aplicável`, parcela planejada sem título ≠ quitada) e Produção (etapa real) via teclado → testar `Esc` no diálogo filho e no detalhe confirmando restauração de foco/rolagem e filtros.
  4. **Dashboard (`/Dashboard`):** verificar primeira dobra `Pedidos × Faturamento (NF-e) × Recebimentos`, escopo `Grupo CPA` (`CPA` × `3Z`) e troca para empresa individual / perfil restrito / tela 390px → mudar período para `Trimestre`, ir para `/Relatorios` por um indicador e voltar ao `/Dashboard` confirmando filtros preservados.

## 30/11/2026 — Handoff PR #601 (Recortes 1B, 2B e 3B + Roteiro HML CPA e 3Z)
- **Novos recortes independentes prontos (sobre `0ab4b6c39`):**
  1. **Recorte 1B — Comercial 360 (`77d076f22`):** filtro de pendências por equipe (**Todas / Comercial / Produção / Expedição / Financeiro**), destaque da **Empresa responsável** na visão de Grupo (pendências + cabeçalho do detalhe), filtros responsivos em tela menor, e `Escape` em 2 etapas (1º `Escape` fecha apenas diálogo filho de transição/cancelamento mantendo detalhe aberto; 2º `Escape` fecha detalhe e restaura foco/rolagem). Provado no Chrome real (`tests/mounted-cadastro-select-and-comercial360.test.js`).
  2. **Recorte 2B — Dashboard Base44 (`544009199`):** badge de escopo na faixa executiva `Pedidos × Faturamento (NF-e) × Recebimentos` (`DASHBOARD_PIN` preservado), prova Chrome real para estado **`carregando`** (distinto de `parcial`, `indisponivel`/`erro`, `sem_acesso` e `zero_confirmado`) e **tela menor (390px)** sem estouro horizontal (`tests/dashboard-mounted-states.test.js`).
  3. **Recorte 3B — Cadastros Gerais (`fe78e490d`):** prova Chrome real de rede HTTP (`tests/mounted-cadastros-layout-acoes.test.js`) confirmando **0 chamadas de rede** com `Cadastros` + `AcoesRapidasGlobal` montados antes da escolha da entidade, carregamento exclusivo da página/entidade clicada (`Cliente` e `Produto`, sem `SetorAtividade` na abertura), busca por código e nome, paginação, total filtrado, erro HTTP 503 + `Tentar novamente`, reabertura e troca `CPA → 3Z` compatível com `a8de719c`.
- **Validação completa (dados sintéticos ≠ homologação real HML):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.109/3.109 PASS (0 FAIL, 0 SKIP)**, `npm run lint` PASS (0 erros), `npm run typecheck` PASS, `npm run build` PASS, `git diff --check` PASS.
  - **Comercial 360:** (a) eventos oficiais de estorno de recebimento no endpoint `/api/v1/pedidos/:id/titulos` (cenário: título com baixa parcial ou integral seguido de estorno total/parcial precisa expor evento/marcador explícito além de saldo); (b) contador agregado oficial de pendências por etapa/equipe quando desejado além da página carregada.
  - **Dashboard Base44:** agregados oficiais de período (Empresa e Grupo com decomposição por `empresa_id`) para **Faturamento (NF-e)**, **Recebimentos**, **Contas a Receber**, **Contas a Pagar**, **Inadimplência**, **Fluxo de Caixa**, **Estoque**, **Produção (OPs)** e **Expedição (Entregas/OTD)**.
  - **Sessão `a8de719c` na HML:** concluir aceite autenticado alternando `Grupo CPA → CPA → 3Z → CPA` sem negativa espúria em `/Cadastros`, `/Dashboard` e `/Comercial`.
- **Roteiro curto para o Codex repetir na HML (CPA e 3Z):**
  1. **Comercial 360:** no **Grupo CPA**, buscar por código e por nome de cliente, filtrar por Empresa (`CPA` e `3Z`), etapa, responsável e período; na fila de pendências testar os botões `Comercial`, `Produção`, `Expedição`, `Financeiro` e conferir o destaque da Empresa responsável; abrir detalhe via `Enter` em um pedido de **Revenda** (`Produção = Não aplicável`, parcela planejada sem título ≠ quitada) e um de **Produção** (etapa real); abrir diálogo filho (Avançar/Cancelar), teclar `Esc` (deve fechar só o diálogo filho) e `Esc` novamente (fecha detalhe e devolve foco/scroll na linha).
  2. **Dashboard Base44:** testar **Grupo CPA** (verificar decomposição oficial `CPA` × `3Z` e faixa `Pedidos × Faturamento (NF-e) × Recebimentos`), alternar `CPA ↔ 3Z`, testar **perfil restrito** e **tela menor (~390px)**; trocar período para `Trimestre`, abrir `/Relatorios` por um indicador e retornar ao `/Dashboard` confirmando período e contexto preservados.
  3. **Cadastros Gerais:** abrir `/Cadastros` com DevTools Network limpo e confirmar **0 requisições** de entidades com tudo fechado e `Ações Rápidas` montado; clicar em **Clientes** e depois **Produtos**, validar que só carrega a entidade/página clicada, buscar por código e por nome, paginar, fechar/reabrir e alternar **`CPA ↔ 3Z`** confirmando isolamento + preservação de seleção fora da página nos seletores oficiais.

## 30/11/2026 — Handoff PR #601: 3 Recortes Prontos (Comercial 360, Cadastros Gerais e Dashboard)
- **Recortes liberados para revisão/port controlado do Codex:**
  1. **Recorte 1 — Comercial 360 (`a9f88d11e`):** corrige os 3 bloqueadores de `#601/7263280149` e `#601/7263256127` (**P1** zero inferência em campos nulos/ausentes, **P2** validação estrita de `pedido_id` + `(pedido_id, parcela)` sem duplicidade, e **CI `Timeout: close prod detail`** com `Escape` determinístico + restauração de rolagem e foco na lista), além da etapa **Aprovação** na linha do tempo de 8 etapas. Arquivos: `src/components/comercial/{centralVendas360Flow.js,PedidoTimelineFluxo.jsx,pedido/PedidoTitulosHttp.jsx,PedidoCanonicoPanel.jsx}`, `tests/{comercial-360-flow.test.js,mounted-cadastro-select-and-comercial360.test.js}`.
  2. **Recorte 2 — Cadastros Gerais (`ee919d69e` + `b000371f6`):** remove query `SetorAtividade` em segundo plano (`enabled: contextoValido && isSetorModalOpen`), prioriza `codigo` e `codigo — nome` em `VisualizadorProdutos.jsx`, ajusta `SelectContent` para viewports estreitos em `CadastroEntitySelect.jsx`, corrige cleanup `ENOTEMPTY` da CI `46311856099` em `tests/mounted-cadastros-layout-acoes.test.js` (provando colapso/reabertura por teclado com zero consultas antes do clique) e registra peel exato em `tests/helpers/iaResponseValidationRemainder.js` mantendo intacto o hash de `tests/production-command-types.test.js`.
  3. **Recorte 3 — Dashboard (`adca3a197`):** posiciona a separação explícita **Valor de Pedidos × Faturamento (NF-e) × Recebimentos** na primeira dobra executiva (`DashboardExecutiveTopSection.jsx`), completa badges de estado (`Carregando`, `Parcial`, `Indisponível`, `Sem acesso`, `Zero confirmado`) em `DashboardKPIStrip.jsx` mantendo `DASHBOARD_PIN` intacto, e valida no Chrome real o ciclo `/Dashboard (trimestre) → /Relatorios → volta ao /Dashboard` preservando período e contexto (`tests/dashboard-mounted-states.test.js`).
- **Validação completa (dados sintéticos ≠ homologação real HML):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.108/3.108 PASS (0 FAIL, 0 SKIP)**, `npm run lint` PASS (0 erros), `npm run typecheck` PASS, `npm run build` PASS, `git diff --check` PASS.
- **Dependências de backend / coordenação Codex:** (a) agregados oficiais de período para Financeiro (Faturamento NF-e, Contas a Receber/Pagar, Recebimentos, Inadimplência, Fluxo de Caixa), Estoque, Produção e Expedição; (b) eventos oficiais de estorno de recebimento quando expostos no contrato HTTP; (c) continuidade da reprodução controlada da negativa de `/Cadastros` na 3Z em HML (`ca3cc7e47` — estado de carregamento/sessão/decisão local anterior ao guard durante troca de empresa, sem alterar grants).
- **Roteiro objetivo para HML (pós-integração Codex):**
  1. **Comercial 360:** filtrar por código/cliente, Empresa, responsável, etapa e período; conferir pendências (motivo/responsável/etapa/próxima ação); abrir detalhe de pedido **Revenda** (Produção = Não aplicável) e **Produção** (etapa real) via `Enter`, conferir parcela planejada sem título como pendente (nunca quitada), testar `Escape` e confirmar retorno preservando filtros, rolagem e foco.
  2. **Cadastros Gerais:** abrir `/Cadastros` com rede limpa e confirmar 0 chamadas de listagem antes do clique; expandir bloco e clicar em Clientes/Produtos (buscar por código e nome, paginar, fechar/reabrir, trocar Empresa CPA ↔ 3Z e testar perfil restrito + tela menor).
  3. **Dashboard:** alternar Grupo CPA → CPA → 3Z e perfil restrito; verificar separação `Valor de Pedidos × Faturamento (NF-e) × Recebimentos` na primeira dobra; alterar período para `Trimestre`, clicar em indicador → confirmar `/Relatorios` com mesmo período e contexto → voltar ao `/Dashboard` confirmando filtros preservados.

## 29/11/2026 — Handoff Comercial 360 + Regressões Bugbot PR #601 (Validação Chrome Real Revenda/Produção)
- **Branch / PR preservados:** `cursor/frontend-dashboard-cadastros-3cfd` (PR #601, base `codex/casa-fechamento-hml-20261114`). Zero diff em caminhos reservados ao Codex (`server/*`, `src/api/*`, `VisualizadorUniversalEntidadeV24.jsx`, `Relatorios.jsx`, `Expedicao.jsx`, `.cursor/*`, `.codex/*`, `AGENTS.md`, `PLANO_*.md`).
- **Correções entregues (6 arquivos existentes `src/` + 2 arquivos `tests/`):**
  - `src/components/comercial/CentralVendas360Shell.jsx` e `src/components/comercial/PedidoCanonicoPanel.jsx`: propagação do snapshot oficial de `GET /api/v1/pedidos/:id/titulos` do detalhe até a fila de pendências (`buildCentralPendencias`) e timeline compacta do shell, com purge fail-closed em troca de situação/contexto/sessão, revogação de permissão e `'erp-http-context-changed'`; exibição visível do `motivo` + `etapa` + `responsável` + `próxima ação` na barra de pendências.
  - `src/components/comercial/centralVendas360Flow.js` e `src/components/comercial/PedidoTimelineFluxo.jsx`: título com estorno registrado e `saldo === 0.00` permanece `estornado` (jamais `titulo_aberto`/`quitado`); exposição e exibição explícita de `Responsável` e `motivo` no detalhe da linha do tempo em **Revenda** e **Produção**.
  - `src/components/comercial/pedido/PedidoTitulosHttp.jsx`: erro `503`/rede em `GET /titulos` (`clearRowsOnError: true`) limpa tabela antiga mantendo coerência fail-closed com a linha do tempo, sem afetar o retry idempotente de `POST /titulos/baixa`.
  - `src/components/cadastros/CadastroEntitySelect.jsx`: preserva `<SelectItem className="hidden" aria-hidden="true">` para `matchedOption` quando filtrado pela busca inline para que `SelectValue` no trigger mantenha sempre o rótulo oficial `codigo — descricao`.
- **Evidências (dados sintéticos ≠ homologação real HML):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.107/3.107 PASS (0 FAIL, 0 SKIP)**, `npm run typecheck` PASS, `npm run lint` PASS (0 erros), `npm run build` PASS, `git diff --check` PASS. Capturas sanitizadas anexadas na PR #601 (`/opt/cursor/artifacts/comercial360-producao-pendencia-detalhe-20261129.png` e `/opt/cursor/artifacts/comercial360-revenda-parcela-planejada-20261129.png`).
- **Para o Codex:** PR #601 está pronta para revisão técnica/port controlado e deploy; os 4 achados do Bugbot sobre `dce835941` foram corrigidos e cobertos por testes de regressão no Chrome real.

## 29/11/2026 — Handoff Frontend PR #601: Timeline Financeira (`b618`), Separação Dashboard, Cadastros/Layout e Sincronização PR #602/#603
- **Coordenação incorporada (sem reintegrar PRs nem editar branch Codex):** merge limpo de `origin/codex/casa-fechamento-hml-20261114` em `86228926a6d404b69742128c1fd5e6c82b22e39f` — inclui PR #602 (`47764211dbe9b54883636b004ff4773939c1ffe2` / árvore `664f1d644dd8f2a54d5f50ef7bcd68d2dc59c1b2`), PR #603 (`86228926a6d404b69742128c1fd5e6c82b22e39f` / `5ae1baa9a`) e runtime `b61886c0c75d0d5b188df1f71e392c7be5b24581`. Arquivos de coordenação adotados com zero diff vs `86228926a`: `.cursor/rules/regra-mae-erp-zuccaro.mdc`, `.cursor/agents/erp-frontend.md`, `AGENTS.md`, `PLANO_GO_LIVE.md`, `PLANO_MELHORIA_ERP_ZUCCARO.md` e `.codex/*`.
- **Diferença entre perfil configurado e reconhecido/invocado:** `.cursor/agents/erp-frontend.md` está **configurado e versionado** nesta branch, porém **não foi recarregado/reconhecido** em `<available_subagent_types>` nesta sessão ativa do Cursor Cloud Agent e, portanto, **não foi invocado como subagente nomeado**. O executor atual operou diretamente sob as regras de `erp-frontend.md` e prosseguirá na fila frontend autorizada; uma nova sessão Cursor descobrirá o perfil nativamente.
- **Commits de código prontos para revisão/port controlado pelo Codex (`cursor/frontend-dashboard-cadastros-3cfd`, base `codex/casa-fechamento-hml-20261114`):** `4d4784917`, `dd4988db7`, `e9db8cddc`, `eb752a921`. **Zero diff** em `server/*`, `src/api/*`, `VisualizadorUniversalEntidadeV24.jsx`, `Relatorios.jsx`, `Expedicao.jsx` ou nos arquivos de coordenação.
- **Arquivos/hunks prontos por frente (19 arquivos `src/tests`):**
  1. **Comercial 360 — Fechamento do resíduo P1 financeiro + contrato `b618` (`pedidos.titulos(id)`):** `src/components/comercial/{centralVendas360Flow.js,PedidoTimelineFluxo.jsx,pedido/PedidoTitulosHttp.jsx,PedidoCanonicoPanel.jsx,CentralVendas360Shell.jsx}`, `tests/{comercial-360-flow.test.js,mounted-cadastro-select-and-comercial360.test.js}`. Contratos exercitados em Chrome real (dados sintéticos sobre `createHttpApiClient` → `GET /api/v1/pedidos/:id/titulos`): `404 TITULO_NAO_ENCONTRADO` → `parcela_planejada` (nunca `quitado`), `200` com strings decimais e chave `pedido_id+parcela` → `titulo_aberto` / `baixa_parcial` / `quitado` (aritmética `BigInt` micro-units), `403` (revogação durante leitura) → limpa tabela + `indisponivel`, `409` (troca de contexto) → limpa tabela + `indisponivel`, `503` → `indisponivel` sem zero fabricado, e troca `CPA → 3Z` descartando resposta tardia.
  2. **Dashboard (`/Dashboard`) — Separação explícita de domínios fail-closed:** `src/components/dashboard/{DashboardHeader.jsx,dashboardViewModel.js,FinancialSummary.jsx}`, `src/pages/Dashboard.jsx`, `tests/{dashboard-overhaul-contracts.test.js,dashboard-mounted-states.test.js,helpers/restoreDashboardCadastroCounts.js}`. Separa `Valor de Pedidos`, `Faturamento (NF-e)`, `Títulos a Receber`, `Títulos a Pagar` e `Recebimentos` com badges `Parcial`/`Indisponível`, badge de escopo/período no header e `DASHBOARD_PIN` preservado.
  3. **Cadastros (`/Cadastros`) e Seletores:** `src/components/cadastros/CadastroEntitySelect.jsx`, `src/components/ui/PaginationControls.jsx`, `src/pages/Cadastros.jsx`, `src/components/AcoesRapidasGlobal.jsx`, `tests/{cadastros-ux-keyboard.test.js,mounted-cadastros-layout-acoes.test.js}`. Busca inline sem acento, estado vazio + `"Limpar busca"`, erro+retry e prova montada em Chrome real com `Layout` + `AcoesRapidasGlobal` confirmando zero consultas de rede antes do clique no bloco.
- **Evidências (dados sintéticos ≠ homologação real HML):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.105/3.105 PASS (0 FAIL, 0 SKIP)**, `npm run typecheck` PASS, `npm run lint` PASS (0 erros, 2 warnings pré-existentes), `npm run build` PASS, `git diff --check` PASS. Capturas sanitizadas anexadas na PR #601 (`/opt/cursor/artifacts/comercial360-timeline-financeira-20261129.png` e `/opt/cursor/artifacts/dashboard-separacao-oficial-20261129.png`) representam provas sintéticas de montagem de componente e contrato HTTP, não login Supabase nem banco operacional em HML (`a305a143`).
- **Dependências de API (Codex):** agregados oficiais do período para Financeiro (Faturamento NF-e, Contas a Receber, Contas a Pagar, Inadimplência, Fluxo de Caixa, Recebimentos), Estoque, Produção e Expedição; eventos oficiais de estorno de recebimento quando disponíveis no backend.
- **Próxima tarefa independente autorizada na fila frontend:** aprimorar UX, consumo dos parâmetros de navegação vindos do Comercial 360 (`pedido_id`/`parcela`/`conta_receber_id`), estados fail-closed e provas montadas em Chrome real na tela existente de **Financeiro** (`/Financeiro`), sem alterar caminhos reservados ao Codex.

## Handoff Explícito de Hunks Frontend PR #601 para Port Controlado (`c457e9f29` + `46ad78856`, 2026-11-29)
- **Divisão permanente de trabalho para as próximas retomadas (determinada pelo usuário em 29/11/2026):**
  - **Cursor (frontend e visual):** implementar e melhorar frontend e experiência visual na branch `cursor/frontend-dashboard-cadastros-3cfd` (PR #601), indicando no PR o commit exato, os trechos/arquivos de interface prontos para port controlado e os testes executados (sem editar `server/*`, `src/api/*`, `VisualizadorUniversalEntidadeV24.jsx`, `Relatorios.jsx` ou `Expedicao.jsx` e preservando headers documentais do Codex).
  - **Codex (revisão, integração, backend, dados e publicação):** revisar os trechos frontend indicados no PR #601, integrar ao backend na branch de integração (`codex/casa-fechamento-hml-20261114`), validar o pacote completo e publicar na VPS de teste (HML). Em paralelo, publicar **Cadastros Gerais** assim que a cópia externa do backup estiver confirmada.
- **Liberação ao Codex (`codex/casa-fechamento-hml-20261114` em `3b591cdbf`):** liberados explicitamente os hunks frontend abaixo para port controlado sem copiar a branch inteira e preservando integralmente headers documentais do Codex, `server/*`, `src/api/*`, `VisualizadorUniversalEntidadeV24.jsx`, `Relatorios.jsx` e `Expedicao.jsx`.
- **Recortes prontos para port controlado:**
  1. **Dashboard (`/Dashboard`, contrato `d1efa9b5e` `api.pedidos.list`, aceite dirigido `c457e9f29` / CI `46296946523` SUCCESS):** `src/pages/Dashboard.jsx`, `src/components/dashboard/{dashboardPedidoResumoClient.js,dashboardViewModel.js,DashboardHeader.jsx,DashboardExecutiveTopSection.jsx,DashboardKPIStrip.jsx,DashboardAlertsBar.jsx,DashboardAcoesRapidas.jsx,DashboardMultiempresaBanner.jsx,StatsSection.jsx,KPIsOperacionaisSection.jsx,SecondaryKPIsSection.jsx}`, `src/components/lib/dashboardKpiPolicy.js`, `src/components/relatorios/{FiltrosPeriodoEmpresa.jsx,RelatorioVendas.jsx,RelatorioFinanceiro.jsx,RelatorioEstoque.jsx,RelatorioProducao.jsx,RelatorioDRE.jsx}`, `tests/{dashboard-overhaul-contracts.test.js,dashboard-mounted-states.test.js}`, `tests/helpers/restoreDashboardCadastroCounts.js`.
  2. **Comercial 360 prático (`/Comercial`, inclui correção Bugbot `46ad78856`):** `src/components/comercial/{centralVendas360Flow.js,centralVendas360Layout.js,CentralVendas360Shell.jsx,PedidoCanonicoPanel.jsx,PedidoTimelineFluxo.jsx,OrcamentosTab.jsx}`, `tests/{comercial-360-flow.test.js,mounted-cadastro-select-and-comercial360.test.js}`. (`FINALIZADO` sem `nota_fiscal_id` mantém Faturamento como `atual` e respeita bloqueio de NF-e no Grupo.)
  3. **Cadastros Gerais (`/Cadastros`) e Seletores Oficiais (`46ad78856`):** `src/pages/Cadastros.jsx`, `src/components/cadastros/{CadastroEntitySelect.jsx,cadastrosSearchFilter.js}`, `src/components/cadastros/blocks/Bloco{1Pessoas,2Produtos,3Financeiro,4Logistica,5Organizacional,6Tecnologia}.jsx`, `src/components/rh/ColaboradorForm.jsx`, `src/components/ui/SearchInput.jsx`, `tests/cadastros-ux-keyboard.test.js` (com guarda confirmando abertura vazia em `/Cadastros` + `AcoesRapidasGlobal` sem consulta antecipada).
- **Proposta de consolidação de telas equivalentes (sem apagar sem aprovação):** `DashboardCorporativo.jsx` / `DashboardFechamentoPedidos.jsx` / `Home.jsx` → `Dashboard.jsx`; `FinanceiroEtapa4.jsx` → `Financeiro.jsx`; `portal.jsx` → `PortalCliente.jsx`; `ChatbotAtendimento.jsx` → `HubAtendimento.jsx`.
- **Dependências de API pendentes no Codex (sem inventar zero):** agregados oficiais do período para Financeiro (Faturamento NF-e, Contas a Receber, Contas a Pagar, Inadimplência, Fluxo de Caixa, Recebimentos), Estoque, Produção e Expedição (compatíveis com `normalizeDashboardAggregateContract`).
- **Validação (dados 100% sintéticos):** `npm run audit:baseline` PASS, `TZ=America/Sao_Paulo npm test` **3.100/3.100 PASS (0 FAIL, 0 SKIP)**, `npm run typecheck` PASS, `npm run lint` PASS (0 erros), `npm run build` PASS, `git diff --check` limpo.
- **Integração com o port do Codex:** a branch `cursor/frontend-dashboard-cadastros-3cfd` incorporou `origin/codex/casa-fechamento-hml-20261114` (`b238313c3`, port dos 42 paths de `c457e9f29`) sem force push. O port não continha a correção Bugbot `46ad78856`; ela foi reaplicada por cima da versão integrada em `centralVendas360Flow.js` e nos testes de `comercial-360-flow` e `cadastros-ux-keyboard`. Conflitos somente em `STATUS_DO_PROJETO.md` e `docs/HANDOFF_ATUAL.md`, resolvidos mantendo os dois lados. Protegidos (`server/*`, `src/api/*`, `VisualizadorUniversalEntidadeV24.jsx`, `Relatorios.jsx`, `Expedicao.jsx`): zero diff.

## Handoff Frontend — Wiring Real da Sessão (`8c50424ef`), Comercial 360 (`47a6c6d9a`) e Seletores (`cursor/frontend-dashboard-cadastros-3cfd`, 2026-11-29)
- **Branch / PR / Commits de código:** `cursor/frontend-dashboard-cadastros-3cfd` (PR #601, base `codex/casa-fechamento-hml-20261114`, sincronizada com `11d33eee3`). Commits desta rodada: `8c50424ef` (encerra o achado P1 do Codex no SHA `55a5544e`) e `47a6c6d9a` (exibe `etapa`, `responsavel` e `motivo` nas pendências do Comercial 360 e cobre abrir/fechar/reabrir + lista vazia no Chrome real em `CadastroEntitySelect`). Zero alterações em `server/*`, `src/api/*`, `VisualizadorUniversalEntidadeV24.jsx`, `Relatorios.jsx` ou `Expedicao.jsx`; HML permanece intacta em `a305a143`.
- **Correção da ligação à sessão e prova real no Chrome (`TZ=America/Sao_Paulo npm test` 3.098/3.098 PASS, foco 51/51 PASS, `audit:baseline`, `typecheck`, `lint`, `build` e `git diff --check` verdes):**
  1. **`dashboardPedidoResumoClient.js`:** usa fábrica oficial `createHttpApiClient({ getScope: () => readErpHttpSession() || {}, fetchImpl: (...args) => globalThis.fetch(...args) })` e `api.pedidos.list`, preservando o singleton global `httpApiClient` inalterado para os demais consumidores. Valida alinhamento da sessão antes/depois e nunca grava Bearer literal na `queryKey` (`buildErpSessionFingerprint`).
  2. **Prova montada no Chrome real SEM `aggregateOverride` (`tests/dashboard-mounted-states.test.js`):** percorre `<Dashboard /> → fetchOfficialPedidoResumo → createHttpApiClient({ getScope }) → pedidos.list → readFornecedor → window.fetch` (com `persistErpHttpSession`, `switchErpHttpSessionEmpresa`, `clearErpHttpSession` e transporte HTTP sintético), comprovando: chamada real enviada com `Authorization` + `X-Group-Id` + `X-Empresa-Id` (Empresa CPA 201 oficial + Financeiro `parcial`), Grupo em `somente_resumo` (`limit=0&offset=0`, `data: []`, sem `X-Empresa-Id`, decomposição CPA 120 + 3Z 81), 3Z (`zero_confirmado`), campos nulos (`503` → `Indisponível`, nunca `R$ 0,00`), HTTP `403` (`sem_acesso`), perfil restrito (`0` fetches + `sem_acesso`), `CPA → 3Z → CPA` com resposta tardia rejeitada (`409 CONTEXT_CHANGED`), revogação de sessão em runtime (`clearErpHttpSession()` + `HTTP_CONTEXT_CHANGED`) purgando dados imediatamente e 201 elegíveis com página de 200 sem resumo oficial (`parcial`).
  3. **Comercial 360 prático e Cadastros Gerais / `CadastroEntitySelect.jsx`:** preservados e revalidados no Chrome real (busca código/nome, Empresa, etapa, Responsável, período, pendências, linha do tempo de 7 etapas Revenda vs Produção, preservação de filtros/posição, abertura vazia em `/Cadastros` com consulta somente após clique, lookup por ID fora da página, homônimo e `referencia_indisponivel`).
- **Dependências de API pendentes no Codex (sem inventar zero):** agregados oficiais do período para Financeiro (Faturamento NF-e, Contas a Receber, Contas a Pagar, Inadimplência, Fluxo de Caixa, Recebimentos), Estoque, Produção e Expedição (compatíveis com `normalizeDashboardAggregateContract`; enquanto pendentes, permanecem em derivado/parcial diferenciados de `valor_de_pedidos`).
- **Roteiro curto de homologação na VPS (após integração pelo Codex):**
  1. **Dashboard (`/Dashboard`):** validar Grupo CPA (`somente_resumo` + decomposição CPA/3Z clicável), CPA, 3Z, perfil restrito, troca de período e drill-down para `/Relatorios` com retorno preservando filtros.
  2. **Comercial 360 (`/Comercial`):** testar busca por código/nome, filtros por Empresa/Responsável/etapa/período, abrir 1 pedido de **Revenda** e 1 pedido com **Produção**, conferir linha do tempo e próxima ação permitida, voltar e confirmar filtros/posição preservados.
  3. **Cadastros Gerais (`/Cadastros`) e Seletores:** confirmar abertura sem entidade selecionada, navegar por teclado (`/` + setas + `Enter`), abrir entidade após clique e conferir `codigo — descricao` + preservação do ID oficial em formulários.

## Handoff Frontend — Dashboard (SDK `d1efa9b5e`), Comercial 360 Prático e Seletores (`cursor/frontend-dashboard-cadastros-3cfd`, 2026-11-29)
- **Branch / PR / Commits:** `cursor/frontend-dashboard-cadastros-3cfd` (PR #601, base `codex/casa-fechamento-hml-20261114`, sincronizada com `f0f4f38c2`). Commits de código: `3e3975664` (Dashboard + normalizador estrito + relatórios), `6bdb83ea0` (`CadastroEntitySelect` A→B→A + revogação), `5dbae59d4` (Comercial 360 prático + testes montados). Zero alterações em `server/*`, `src/api/*`, `VisualizadorUniversalEntidadeV24.jsx`, `Relatorios.jsx` ou `Expedicao.jsx`; HML permanece intacta em `a305a143`.
- **Tudo validado com dados sintéticos (`TZ=America/Sao_Paulo npm test` 3.096/3.096 PASS, `audit:baseline`, `typecheck`, `lint`, `build` e `git diff --check` verdes):**
  1. **Dashboard (`/Dashboard`, contraprova Codex encerrada):** `dashboardPedidoResumoClient.js` usa exclusivamente `httpApiClient.pedidos.list` (`d1efa9b5e`, sem `fetch` próprio), envia período e `excluirCancelados: true` explicitamente e usa `limit: 0, offset: 0` no escopo `grupo` (`meta.modo === 'somente_resumo'`, preservando `data: []` como página suprimida e exibindo a decomposição clicável por Empresa em `DashboardMultiempresaBanner.jsx`). `normalizePedidoResumoContract` rejeita `null`/incompletos sem promover a `0`, exige 6 casas decimais e soma `BigInt` exata por Empresa; `dashboardViewModel.js` exibe `Indisponível` para nulos. `CANONICAL_API_LIST_CAP = 200` identifica 200/201 como `Parcial`; `activeScopeEpoch` + `httpSessionEpoch` em `Dashboard.jsx` protegem `CPA → 3Z → CPA` contra resposta tardia; `toComparableLocalIsoDate` distingue `DATE` civil de `TIMESTAMPTZ` no Dashboard e nos 4 relatórios.
  2. **Comercial 360 prático (tela existente):** busca por código/nome, filtros por Empresa, etapa, **Responsável** e período, fila de pendências com origem identificada, detalhe do pedido com linha do tempo oficial de 7 etapas (diferenciando **Revenda** vs **Com Produção**), **Empresa responsável**, pendência de parametrização (`condicao_pagamento_id`/`cliente_local_id`), **Próxima ação permitida** respeitando RBAC/bloqueio de NF-e no Grupo, e preservação de filtros/posição ao fechar detalhe.
  3. **Cadastros Gerais e `CadastroEntitySelect.jsx`:** preservada abertura vazia e consulta apenas após clique + teclado/busca; `CadastroEntitySelect` assina `HTTP_CONTEXT_CHANGED` (`contextEpoch` contra resposta tardia A→B→A), detecta revogação de sessão (`sessao_revogada` fail-closed removendo cache), resolve ID salvo fora da página pela referência oficial (`getInContext`) exibindo `codigo — descricao` e estado `referencia_indisponivel`.
- **Dependências de API pendentes no Codex (sem inventar zero):** agregados oficiais do período para Financeiro (Faturamento NF-e, Contas a Receber, Contas a Pagar, Inadimplência, Fluxo de Caixa, Recebimentos), Estoque, Produção e Expedição (compatíveis com `normalizeDashboardAggregateContract`; enquanto pendentes, permanecem com diferenciação explícita frente a `valor_de_pedidos`).
- **Roteiro curto de homologação para o Vinícius na VPS (após integração pelo Codex):**
  1. **Dashboard (`/Dashboard`):** testar Grupo CPA (ver decomposição CPA + 3Z em `somente_resumo` e clicar numa empresa), alternar CPA ↔ 3Z, validar perfil restrito, trocar período e abrir drill-downs em `/Relatorios` conferindo filtros preservados no retorno.
  2. **Comercial 360 (`/Comercial`):** filtrar por Empresa, Responsável, etapa e período; abrir um pedido de **Revenda** (Produção `Não aplicável`, próxima ação → Expedição) e um **Com Produção** (ver pendência de parametrização e próxima ação permitida); fechar detalhe e confirmar preservação dos filtros e da posição.
  3. **Cadastros Gerais (`/Cadastros`) e Seletores:** confirmar abertura sem entidade carregada, navegar por teclado (`/` + setas + `Enter`), abrir uma entidade após clique e validar em formulários (`ColaboradorForm` / `PedidoCanonicoPanel`) exibição `codigo — descricao` e preservação do ID oficial.

## Handoff Frontend — Dashboard, Comercial 360 e Seletores Oficiais (`cursor/frontend-dashboard-cadastros-3cfd`, 2026-11-29)
- **Branch / PR:** `cursor/frontend-dashboard-cadastros-3cfd` (PR #601, base `codex/casa-fechamento-hml-20261114`, sincronizada via merge `8a912ad1e`). Zero alterações em `server/*`, `src/api/*`, `VisualizadorUniversalEntidadeV24.jsx`, `Relatorios.jsx` ou `Expedicao.jsx`. HML permanece intacta em `a305a143`.
- **O que já passou (100% validado com dados sintéticos, `npm test` 3.088/3.088 PASS, `audit:baseline`, `typecheck`, `lint`, `build` e `git diff --check` verdes):**
  1. **Dashboard (`/Dashboard`, revisão PR #601):** propagação real de `amostraLimitada` por domínio até a UI (`parcial` / `"Amostra parcial (totalização indisponível)"` — nunca confirma total/zero truncado); consumo read-only do resumo oficial de Pedidos do Codex (`GET /api/v1/pedidos?incluir_resumo=true&...`, escopo `empresa`, fail-closed, `AbortSignal`) via `dashboardPedidoResumoClient.js`, exibindo `"Oficial"` em Pedidos e `"Pedidos oficiais • Demais derivados"` sem promover demais domínios; drill-down de cada KPI abre `/Relatorios` com período e escopo sincronizados; 9 cenários montados no Chrome real (`tests/dashboard-mounted-states.test.js`) cobrindo Grupo CPA, CPA, 3Z, perfil restrito, erro, zero confirmado, amostra parcial, resposta atrasada CPA → 3Z e drill-down.
  2. **Comercial 360 (tela existente):** `CentralVendas360Shell.jsx`, `PedidoCanonicoPanel.jsx`, `OrcamentosTab.jsx`, `PedidoTimelineFluxo.jsx` e `centralVendas360Flow.js` entregam busca por código/nome, filtros por Empresa autorizada, etapa e período, faixa de pendências operacionais, detalhe do pedido com linha do tempo oficial de 7 etapas (Orçamento → Pedido → Estoque → Produção → Expedição/Retirada → Faturamento NF-e → Financeiro) respeitando RBAC fail-closed e bloqueio de NF-e no Grupo, e preservação de filtros/página/scroll ao voltar do detalhe.
  3. **Cadastros Gerais e `CadastroEntitySelect.jsx`:** preservada abertura vazia e consulta apenas após clique + navegação por teclado/busca; `CadastroEntitySelect` agora isola `queryKey` por ator/sessão/escopo, resolve ID salvo fora da página de 200 itens pela referência oficial (`getInContext` + fallback `filterInContext`) sem sequestro por homônimo, exibe `codigo — descricao` e destaca `referencia_indisponivel` preservando o ID salvo. Validado no Chrome real (`tests/mounted-cadastro-select-and-comercial360.test.js`).
- **Dependências de API pendentes para o Codex:**
  1. Resumo consolidado oficial de Pedidos no escopo `grupo` (hoje `dashboardPedidoResumoClient.js` fica fail-closed em `grupo` e exibe derivado/parcial).
  2. Agregados oficiais do período para Financeiro (Contas a Receber, Contas a Pagar, Inadimplência, Fluxo de Caixa), Estoque, Produção e Expedição (compatíveis com `normalizeDashboardAggregateContract` em `src/components/lib/dashboardKpiPolicy.js`; enquanto pendentes, continuam em derivado/parcial sem fabricar zero).
- **Roteiro curto para validação do Vinícius na VPS (após integração pelo Codex):**
  1. **Dashboard (`/Dashboard`):** alternar Grupo CPA → CPA Matriz → 3Z Filial; conferir contagens canônicas, badge `"Oficial"` nos KPIs de Pedidos na empresa, mudança de período (`Hoje`/`Esta Semana`/`Este Mês`/`Trimestre`/`Ano`), alerta de amostra parcial quando houver limite, e clique em KPIs abrindo `/Relatorios` com período/empresa iguais.
  2. **Comercial 360 (`/Comercial`):** filtrar por Empresa, período e etapa, buscar por código e por nome, abrir `"Abrir detalhe"` em um pedido, conferir a linha do tempo de 7 etapas (e bloqueio de NF-e no Grupo), fechar o detalhe e confirmar que busca, filtros e posição na lista permanecem preservados.
  3. **Cadastros Gerais (`/Cadastros`) e Formulários:** abrir sem carregamento prévio (seleção vazia), testar atalho `/` + setas/Enter, clicar em Clientes/Produtos para carregar após clique; em `ColaboradorForm`, verificar seletores oficiais exibindo `codigo — descricao` e preservação do ID.

## Handoff Frontend — Dashboard e Cadastros Gerais (`cursor/frontend-dashboard-cadastros-3cfd`, 2026-11-28)
- **Escopo entregue em branch separada:** `cursor/frontend-dashboard-cadastros-3cfd` criada sobre `codex/casa-fechamento-hml-20261114`. Zero arquivos em `C:`, zero dados reais/sensíveis, zero alterações em `server/*`, `src/api/*` ou `VisualizadorUniversalEntidadeV24.jsx`. HML segue intocada em `a305a143`.
- **Pronto para o Codex integrar na próxima versão geral da VPS de teste:**
  1. **Dashboard (`/Dashboard`):** cabeçalho compacto, seletor de período, banner multiempresa com troca Grupo/CPA/3Z, alertas operacionais, 8 KPIs fail-closed (`sem_contexto`/`sem_acesso`/`carregando`/`erro`/`zero_confirmado`/`ok`), atalhos rápidos preservados, correção de `initialData: []` + `staleTime` que bloqueava fetch inicial, `ticketMedio` sem cancelados e drill-down para `/Relatorios` sincronizado com `FiltrosPeriodoEmpresa` e os 4 relatórios.
  2. **Cadastros Gerais (`/Cadastros`) e seletores oficiais:** busca acento-insensível com atalho `/`, auto-expansão sem rede via catálogo estático dos 6 blocos, navegação por teclado nos blocos/cards, barra compacta de escopo e retry explícito — preservando seleção vazia ao abrir e carregamento apenas após clique. `CadastroEntitySelect.jsx` reutilizado em `ColaboradorForm.jsx` com IDs oficiais (`cargo_id`, `departamento_id`, `turno_id`).
- **Dependência de backend registrada para o Codex:** contagens canônicas já usam `countEntities` + `buildContextFilter`; falta expor o endpoint/função oficial de agregados operacionais do período compatível com `normalizeDashboardAggregateContract` (`src/components/lib/dashboardKpiPolicy.js`). Enquanto pendente, o Dashboard deriva das listagens escopadas e exibe o selo honesto `"Derivado de listagem"`.
- **Proposta de consolidação de módulos equivalentes (aguardando aprovação antes de remover legado):** manter `Dashboard` (absorver widgets de `DashboardCorporativo`), `HubAtendimento` (unificar `ChatbotAtendimento`), `PortalCliente` (unificar `portal`), `Financeiro` (unificar `FinanceiroEtapa4`) e formulários mais completos (`ProdutoFormV22_Completo`, `RepresentanteFormCompleto`, `FormaPagamentoFormCompleto`, `TabelaPrecoFormCompleto`, `EmpresaFormCompleto`, `ChatbotIntentForm`).
- **Evidências e checks:** `typecheck`, `build`, `lint`, `audit:baseline`, `git diff --check` e 3.065/3.065 testes verdes (incluindo Chrome real em `tests/dashboard-mounted-states.test.js`); 4 capturas sanitizadas anexadas ao PR.
