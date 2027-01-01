## Continuidade vigente - decisao desktop temporario (2026-10-28)

<!-- Historico preservado da frente342 5d1fa0fc; o checkpoint inicial prevalece. -->
## Decisao vigente - Central de Vendas360 no acesso Pedidos (2026-11-10)

Decisao expressa10/11 substitui a orientacao05/11: Central de Vendas360 ocupa
o acesso Pedidos; retirar a entrada separada Orcamento do menu, nao os registros,
servicos ou historicos. Layout versao6 aprovado azul/branco, duas grades simultaneas,
Cliente360 retratil/destacavel e12colunas; texto prevalece sobre imagem. Requisitos
e mapa reutilizado em COMERCIAL_360.md; nao criar outro manual/central/importador.
Compatibilidade dos acessos anteriores por redirecionamento quando necessario.
Cursor e escritor da interface/composicao; Codex responde por legado/backend e
revisao independente. Preservar Orcamento
e Pedido como agregados distintos, vinculados por conversao canonica idempotente.
Entrada em uso e gates do PLANO_GO_LIVE continuam prioritarios; omnicanal completo
nao e requisito implicito para liberar o nucleo. GitHub oficial, desktop existente
para codigo e Codespace unico para validacao quando houver canal/franquia.

### Mapa dirigido de reaproveitamento e provas

Base inspecionada342/0891a340; candidata401/b888 preservada. Esta tabela descreve
contratos/codigo e provas ja registradas, NAO integra pacotes nem homologa provedores.
Funcional significa apenas o percurso/ambiente indicado; parcial nao significa
ausente. Referencias antigas de ondas abaixo permanecem programa, nao autorizacao.

| Frente | Reuso existente / contrato | Estado comprovado e proxima dependencia |
|---|---|---|
| Nucleo comercial | `src/pages/Comercial.jsx`, `orcamentoService.ts`, `pedidoService.ts`, rotas `/api/v1/orcamentos`, `/api/v1/pedidos`, conversao e historico | Funcional nos ensaios sinteticos ja registrados; preservar snapshots, contexto e persistencia unica. Nao equivale ao ciclo com clientes reais HML |
| Mestres e preco/condicao | Cliente/ClienteEmpresa, Produto/Unidade, TabelaPreco e CondicaoPagamento canonicos |100clientes reais persistidos apenas no PG HML; API/Auth/browser ainda pendentes. Dados de outras entidades nao podem ser chamados de reais por heranca |
| Atendimento/chatbot | `ChatbotAtendimento`, `HubAtendimento`, `atendimentoConversaPolicy`, consumidores existentes | Parcial: codigo de conversa/transbordo/contexto; comentario100% ou icone nao prova canal externo. Conectar ao nucleo, nao criar terceiro hub |
| GoTo/telefonia | Onda18 deste programa | Integracao nao comprovada. Busca dirigida nos paths de codigo nao localizou adaptador GoTo; isso nao prova ausencia global. Fixar contrato/provider/canal antes de implementar |
| Site/e-commerce/portal | `OrcamentoSite`, `siteOrigemPolicy`, `PortalCliente`; consumidor `paymentStatusManager` | Parcial: checkout/origem e placeholder de pagamento presentes. Nao e provedor real de pagamento ou segunda verdade de Pedido |
| Marketplaces | `SincronizacaoMarketplaces`, `SincronizacaoMarketplacesAtiva`, `marketplacePedidoPolicy` | Simulacao explicita por `createMarketplaceSimulationOrders`/stamp de simulacao. Nao importar como dados reais nem anunciar marketplace conectado |
| CRM | `clienteCentral360CrmProjection`, `crmOportunidadePolicy`, flag `ENABLE_CRM_HTTP` | Parcial: projecao minimizada e backend condicionado; contrato `/capabilities` distingue frontend/backend. Habilitacao/schema/conversao no ambiente exigem prova propria |
| Financeiro/pagamentos | `integracaoBoletos`, rotas/servicos bancarios existentes, `paymentStatusManager` | Parcial: caminhos simulado/real sao distintos. Configuracao nao comprova cobranca, baixa ou conciliacao. Nenhum efeito externo autorizado na HML |
| Fiscal/A1 | `integracaoNFe`, cofre A1 preservado e contratos fiscais existentes | Parcial/dependente de provedor, certificado e empresa juridica. Nao inferir emissao por Grupo ou pelo nome de biblioteca; gates fiscais/A1 preservados |
| Estoque/reserva | contratos de Produto/Pedido e `expedicaoPersistentPorts` | Parcial por dominio: saldo de Expedicao nao e disponibilidade/reserva comercial. `createApp` recebe portas de Expedicao opcionais; existencia de arquivo nao comprova wiring ou saldo de abertura |
| Producao | `requer_producao` nos itens e componentes/ondas de engenharia ja existentes | Parcial: flag/encaminhamento nao comprovam apontamento, CAD, corte/dobra, fabricacao ou montagem. Preservar as frentes, liberar por percurso |
| Entregas | `ExpedicaoService`, repositorio PG, rotas `/api/v1/entregas`, historico/separacao/registro/devolucao | Contratos presentes; efeitos de pedido/estoque dependem de portas e schema efetivos. Nao somar essa prova aos ensaios comerciais como E2E unico |

### Lotes de dados e dependencias concretas

- Cliente100: manter a MESMA carga HML e historicos inativos.100enderecos incompletos/
  4CEP_FORMAT bloqueiam somente acoes dependentes;5emails preservados. Nao inventar
  numero/pais/finalidade nem criar vinculo empresarial para fazer um fluxo passar.
- Fornecedor: reutilizar `FornecedorService`/`PostgresFornecedorRepository`,
  `fornecedorImportSchema` e `server/schema-candidates/fornecedor_master.sql`.
  Servico exige Grupo e permissoes explicitas importar+criar, locks por identidade/
  codigo/documento, replay identico e reversao CAS por lote/revisao/fingerprint.
  Atualizado15/11: router/app JA montam fornecedorRoutes GETpontual/importar/reverter,
  sob ENABLE_FORNECEDOR_HTTP OFFdefault+sessao verificada. Nao usar contrato reduzido
  de importacao como savegenerico daUI; nao anunciar tela/HMLhomologada. Replay
  exige importar+criar revalidados apos audit; revogacao SQL/rollback testados em
  fixtures. Proxima prova: HTTP no PostgreSQLrestrito EXISTENTE, separado do PGlite.
  Namespace HML precisa envelope/RBAC proprio antescarga;nenhumDDL/grantoperacional.
- Produto: reutilizar `pilot-functional-products.mjs`, mapeadores/pins e aprovacao
  privada existentes. Executor historico cria contexto sintetico: NAO executa-lo
  cegamente ou reapontar seus pointers para a HML CPA. Conferir o lote e os IDs
  nativos de classe/unidade; sem fator inventado, PC distinto de UN, unidade teste
  excluida. Derivar schema minimo do caminho realmente consumido; nao aplicar
  todas as migrations de Produto/041 por conveniencia. Quantidades aptas atuais
  nao reconferidas por falta de canal: desconhecido, nao zero.
- Compras/documentos/financeiro historicos: consulta/conferencia primeiro, mantendo
  IDs/vinculos/procedencia; eventos que geram titulo, baixa, fiscal ou saldo seguem
  empresa proprietaria e gates proprios. Nao atribuir CPA/3Z por nome ou palpite.

### Aceite, integracao e proximo item

Auth HML precisa provedor REAL e alvo fisico/path comprovados antes de READY;
nao IdP sintetico ou fallback operacional. Perfil HML user documentado nao passa
o guard de visao Grupo; nao promover a admin. Falta proposta especifica de acesso
Grupo com permissoes canonicas e impacto nos consumidores, sem aplicacao inferida.
API/session/company pode ser provada independentemente quando o canal voltar.

Codex registra pareceres por SHA; Cursor permanece escritor da mesma401. Ports
de489/488/508 dependem dos negativos no consumidor montado e CI da composicao,
nao acumulacao de PRs tomada como integracao.511/26f96d1b tem contraprovas novas
de zero falso e cache compartilhado, parecer6662661405; corrigir antes de port.
Provas de callbacks/AST/cache nao sao React montado, HTTP/PG ou navegador.
Estado de acesso, reservas e proxima acao no STATUS/HANDOFF, sem outro manual.

## Historico - decisao desktop temporario (2026-10-28)

Desenvolvimento no clone desktop independente existente; Codespace unico reservado
para validacao integrada e navegacao quando houver franquia, sem habilitar gastos.
GitHub segue canonico, VPS separada por gates. Lista unica e resultados vigentes no
STATUS/HANDOFF. Codex: backend/contratos/persistencia/legado; Cursor: interface,
formularios/navegacao/recuperacao. Um escritor por checkout e reservas na PR342.
Nao presumir WIP/staging/chaves remotos locais nem reconstruir trabalho inacessivel.
Preservados programa, visual azul-claro com funcionalidades, IDs/codigos/vinculos
e contratos atuais; nenhuma nova aprovacao visual ou carga acompanha a retomada.

## Historico #342/#344/#350 (2026-10-24)

Retomada no Codespace unico e branch de consolidacao, base4ab7a61b. Defeito de
captura assincrona na correcao canonica do nome inativo reproduzido e corrigido:
comando/prova/contexto capturados antes do await, sem mudar RBAC/CAS/auditoria
transacional/replay/reversao. Foco10 e raiz2279 PASS; backend532 PASS/24SKIP;
checks locais exit0. CI do novo SHA/revisao independente sao gates separados.
Provas, comandos e limites no topo de HANDOFF/STATUS. Cursor3502d1f289f/CI4505
verde, sem editar/integrar branch ou conceder aprovacao visual. Previa nao
iniciada nesta retomada. Backup e pilotos344 ja concluidos NAO devem ser
repetidos por instrucoes historicas de canal ausente abaixo. Dados reais privados,
revisao40009 com zero liberados operacionalmente; cinco gates e agendamento
LegadoPAUSED preservados. Proximo passo segue ligacao canonica de revisoes
explicitamente autorizadas, primeiro isolada; este ajuste nao a declara pronta.

## #347 — proposta navegável entregue para revisão (2026-10-23)

Área Comercial existente, opt-in DEV proposta=comercial360, objetos sintéticos em
memória e gravação bloqueada. Reuso do editor/pickers/cálculo/rascunho, com nova
composição azul-clara; corrigido bloqueio de clique do diálogo em janela multitarefa.
Prévia5173 PRIVATE, hostname exato e SHA servido via /__erp_preview. Roteiro,
capturas sanitizadas, testes e limites no topo do HANDOFF/STATUS. Aprovação visual
PENDENTE antes de adoção ampla; nenhum registro recuperado ou dado operacional.
#3480409d3f7 tem ambas CIs SUCCESS; legado344/staging seguem sem vínculo privado
já documentado, sem repetição de tentativa. PAUSED e gates mantidos.

## #348 — recuperação publicada no lote desta seção (2026-10-23)

Contrato compartilhado de leitura corrigido nos três handlers existentes;
Representantes/Personalizado reintegrados com RBAC próprio, escopo, projeção,
paginação/completude e exportação auditada. Foco56 e geral2225 PASS, checks exit0.
Detalhes/limites no topo do HANDOFF e STATUS: HTTP/local continuam indisponíveis
sem adaptador seguro, sem deploy ou recuperação de registros presumidos.
Próximo347 já autorizado: prévia privada/gate visual; legado344 segue separado,
sem canal privado e sem repetição de inventário/tentativa. PAUSED preservado.

## Recuperacao e evolucao com referencia externa — investigacao integrada (2026-10-23)

## Fila346→348→347 — execução atual (2026-10-23)

346: lacuna de sessão/cache reproduzida e corrigida no Orçamento existente,
sem refazer Produto. Gates/HTTP/persistência atuais reutilizados; testes/resultado
no topo de HANDOFF/STATUS.348: correção compartilhada server-side explicitamente
autorizada, antes de remontar abas;347: prévia privada e aprovação visual própria.
Código publicado/testado não comprova implantação ou recuperação de registros.


## Continuidade345/348 (2026-10-23)

348 bloqueada ANTES de reexpor Relatórios: handler genérico real aceita leitura
com service role sem autorização específica/empresa comprovada em duas fixtures
sintéticas; sem dados reais. Componentes preservados; não declarar recuperação.
345 segue autorizada no Codespace único: preview do rascunho usa callback/state
existentes, fatores/unidades atualizados antes de salvar; nenhum writer adicional,
SEO/slug/conversor/payload mantidos. Testes e limites no topo do HANDOFF/STATUS.
346/347 continuam sequenciais, aprovação visual exigida para redesign amplo.


Solicitacao expressa do proprietario, vinculada a issue347 existente; nao cria plano/manual paralelo. Fonte de investigacao: https://github.com/viniciuszuccaro-creator/erp-integra-novo/tree/37c6f7d39e60736cbb862d122de9be23c06db8f6 (main conferida nesse SHA). Candidata comparada: c9f1c71c31526dd1d9795627f2fbc5cd985793ff, PR342 sobre334. A referencia NAO substitui candidata/main, Auth ou persistencia. Todas as frentes do programa permanecem.

### Cobertura e limites da comparacao

Inventarios Git completos sem truncamento comparados, filtrando src com extensoes js/jsx/ts/tsx/css: referencia953, candidata1426;99 paths/blobs iguais,456 mesmos paths alterados,398 paths exclusivos referencia,871 exclusivos candidata. Contagem inclui documentacao com extensao de codigo: nao e contagem de funcionalidades. Leitura dirigida de60 arquivos (34 referencia/26 candidata):25 paginas referencia,22 homonimas candidata e entradas de navegacao/configuracao/adaptadores. Candidata tem46 paginas contra25 referencia. Muitos paths exclusivos da referencia sao extracoes: ausencia do arquivo NAO comprova perda de capacidade nem justifica copia.

Esta e cobertura ESTRUTURAL de todos os modulos de entrada, nao comparacao comportamental completa de cada submodulo/campo/botao/relatorio/integracao. Esse detalhamento deve seguir consumidores e testes por pacote/ator/contexto; nao foi declarado completo. Nenhum arquivo de export/dado real foi lido. Nenhuma verificacao de UI rodou no Codespace por este executor; trabalho de leitura coordenadora ocorreu fora checkout, sem implementacao paralela.

### Quadro sanitizado de classificacao/prioridade

| Classe | Evidencia e destino | Estado / prioridade |
| --- | --- | --- |
| Atual com evidencias de testes | SEO/slug5ab608e6 e Conversoes990e6c9a, recibo2186/0/0 e CI4442/4443; base documentalc9f1c71c CI4448/4449 SUCCESS | Preservar; nao regredir/recopiar |
| Codigo presente mas entrada ausente | Relatorios.jsx atual importa DashboardRepresentantes sem montar a aba; nao monta Personalizado; ambos componentes canonicos existem. Referencia monta abas representantes/personalizado | Recuperacao candidata P1 issue348; gates de seguranca antes de expor |
| Exclusivo referencia, anterioridade nao provada | Documentacao.jsx, EmpresaOnboarding.jsx, OAuthConsent.jsx ausentes pelo mesmo path na candidata | Investigar equivalente/historico, NAO afirmar removido nem restaurar auth automaticamente |
| Adicional potencialmente util | Extracoes de Agenda, Cadastros, Relatorios e Layout; mapeamento entityCodeFields da referencia | Avaliar manutencao/consumidores; nao copiar modulo inteiro nem supor equivalente inferior |
| Atual deve permanecer | Auth real, tenant/RBAC/auditoria, reservas backend/IDs e precos snapshotados; consolidacao atual/Comercial360; componentes de relatorio ja possuem gates que a referencia nao substitui | Nao importar admin local/fallback/permissoes referencia |
| Fonte de registros ERP novo | Referencia possui adaptadores local-base44/snapshot/store; sao codigo, nao prova de registros. Arvore local-imports tem3 arquivos17185563bytes, conteudo nao aberto | Origem/conteudo/exposicao/integridade ainda desconhecidos; investigacao privada, nao Git publico |
| Legado ERP antigo | Inventario privado/VPS/HD da344, frente SEPARADA da recuperacao ERP novo | Canal privado ausente; transferencia/piloto NOT RUN |

Evidencia do achado de Relatorios: referencia src/pages/Relatorios.jsx linhas108-109 e161-162; candidata mesmo path linhas29 e410-564, apenas import de DashboardRepresentantes e nenhuma montagem dessas duas abas. Componentes atuais src/components/relatorios/DashboardRepresentantes.jsx e RelatorioPersonalizado.jsx devem ser reutilizados com negativos RBAC/tenant/exportacao; outros consumers encontrados foram mencoes documentais, nao navegacao funcional. Codigo existente pode conter limites de query/export e nao e liberado apenas pela restauracao da aba.

### Matriz de paginas — contagens sao somente TabsTrigger literais detectados

| Entrada | Referencia | Candidata | Evidencia estatica / pendencia |
| --- | ---: | ---: | --- |
| AdministracaoSistema | 0 | 0 | Entrada presente e alterada; equivalencia de capacidades ainda a verificar |
| Agenda | 0 | 0 | Entrada presente e alterada; equivalencia de capacidades ainda a verificar |
| CRM | 0 | 0 | Entrada presente e alterada; equivalencia de capacidades ainda a verificar |
| Cadastros | 2 | 2 | Entrada presente e alterada; equivalencia de capacidades ainda a verificar |
| Comercial | 0 | 0 | Entrada presente e alterada; equivalencia de capacidades ainda a verificar |
| Compras | 0 | 0 | Entrada presente e alterada; equivalencia de capacidades ainda a verificar |
| ConfiguracoesUsuario | 3 | 3 | Entrada presente e alterada; equivalencia de capacidades ainda a verificar |
| Contratos | 5 | 0 | Entrada presente e alterada; equivalencia de capacidades ainda a verificar |
| Dashboard | 0 | 0 | Entrada presente e alterada; equivalencia de capacidades ainda a verificar |
| Documentacao | 2 | — | Path exclusivo da referencia; equivalente/historico anterior pendentes |
| EmpresaOnboarding | 0 | — | Path exclusivo da referencia; equivalente/historico anterior pendentes |
| EntregasMobile | 0 | 0 | Entrada presente e alterada; equivalencia de capacidades ainda a verificar |
| Estoque | 0 | 0 | Entrada presente e alterada; equivalencia de capacidades ainda a verificar |
| Expedicao | 0 | 0 | Entrada presente e alterada; equivalencia de capacidades ainda a verificar |
| Financeiro | 0 | 0 | Entrada presente e alterada; equivalencia de capacidades ainda a verificar |
| Fiscal | 0 | 0 | Entrada presente e alterada; equivalencia de capacidades ainda a verificar |
| Home | 0 | 0 | Mesmo blob; funcionamento/permissoes nao homologados por isso |
| HubAtendimento | 0 | 0 | Entrada presente e alterada; equivalencia de capacidades ainda a verificar |
| OAuthConsent | 0 | — | Path exclusivo da referencia; equivalente/historico anterior pendentes |
| OrcamentoSite | 0 | 0 | Entrada presente e alterada; equivalencia de capacidades ainda a verificar |
| PortalCliente | 0 | 0 | Entrada presente e alterada; equivalencia de capacidades ainda a verificar |
| Producao | 0 | 0 | Entrada presente e alterada; equivalencia de capacidades ainda a verificar |
| ProducaoMobile | 0 | 0 | Entrada presente e alterada; equivalencia de capacidades ainda a verificar |
| RH | 0 | 0 | Entrada presente e alterada; equivalencia de capacidades ainda a verificar |
| Relatorios | 11 | 11 | Entradas recuperadas348; contrato remoto testado, sem deploy; HTTP/local bloqueados |

Abas dinamicas/configuradas por dados nao entram nessa contagem; zero nao significa pagina vazia. Para todos os modulos acima, o detalhamento deve registrar rotas/imports/consumidores, abas/campos/acoes, perm/contexto/config, teste e disponibilidade na interface antes de classificar como funcionando ou inferior. ERP implantado nao e deduzido de codigo/CI.

### Registros e codigos — investigacao sem inventar recuperacao

Distinguir definicao de entidade, registro real, auxiliar/configuracao e sintetico. Base44/snapshots/localStorage/exports sao fontes CANDIDATAS ate origem e abrangencia comprovadas. Nao ler dumps/PII em logs/chats nem republicar dados ja publicos; avaliar possivel exposicao privadamente e avisar proprietario por canal protegido se confirmada. Nenhum dado foi recuperado/copied; original protegido. Reconciliação/deduplicacao, IDs/codigos/vinculos e Grupo/Empresa obrigatorios antes de carga. Manter recuperacao ERP novo separada da importacao ERP antigo344.

Codigo numerico sequencial: mapear TODOS cadastros/campos e escopo, confrontar mecanismo backend existente e consumidores; preservar IDs tecnicos/codigos importados. entityCodeFields da referencia e apenas mapeamento de nomes, NAO reserva concorrente. Nao copiar count+1, renumerar em massa ou substituir codigo legado. Conflito exige preservar legado, reservar canonicamente e mapear/auditar. Cobertura backend de todos cadastros ainda nao afirmada.

### Pacotes coordenados e aceite

Issue347 foi ampliada para o ERP inteiro/layout, com proposta navegavel no MESMO Codespace, azul-claro e melhorias preservados, aprovacao visual antes de redesenho amplo. Fonte visual exata e comportamento anterior ainda precisam ser demonstrados, nao mera troca de cores. Comercial integrado preserva rascunhos e componentes346 existentes.

Issue348 e a primeira recuperacao coesa selecionada: reabrir capacidades Representantes/Personalizado nos componentes canonicos, primeiro teste que reproduza entrada ausente e valida RBAC granular/tenant/consulta/exportacao/auditoria/completude. Bloquear exposicao se faltar contrato seguro, nao copiar seguranca referencia. Teste pre/pós-fix, checks Regra-Mae, docs/commit/push/CI e recibo por SHA. Estado AGUARDANDO ACEITE do MESMO agente Codespace, nao implementado/encaminhado automaticamente. Nao tocar Produto345 ou Comercial346/347 sem reserva.

Coordenacao leu fonte e publicou tarefas/docs; nao possui Browser/ponte autenticada para iniciar aquele agente. Sem escritor concorrente, sem novo ambiente/billing, merge/deploy/migrations045-049/carga operacional. PAUSED legado mantido. Continuidade em347/348 e documentos existentes, nao manual novo.

# PROGRAMA COMERCIAL 360 OMNICANAL — EXECUÇÃO AUTÔNOMA

## Continuidade — conversões existentes de Produto (2026-10-22)

No Codespace único comprovado, base4456137f/PR342 sobre334, lote localizado na
aba Conversões: reutiliza o conversor de Vendas, corrige TON→PÇ e abertura com
fatores ausentes/decimais legados. Fonte persistida e escritor/auditoria atuais
preservados; SEO/slug5ab608e6 não reimplementado. Sem ativação HTTP/canal/IA.
Provas, checks, publicação e limites no topo de HANDOFF_ATUAL.md e STATUS.
Canal SSH/SFTP não configurado neste runtime: inventário privado não executado;
nenhum dado real transferido ou aberto. PAUSED e gates operacionais preservados.


## Referencia atual de coordenacao e precedencia (2026-10-22)

Este e o programa existente; nao reiniciar ondas nem criar manual paralelo.
Coordenador: **Nuvem ERP-Zuccaro-codeX**. Desenvolvimento/testes: Codespace unico
existente; clone local standby e UM escritor autorizado por checkout. Branch
codex/consolidacao-infra-20261017,PR342 draft sobre334; d425138f e base documental
deste checkpoint. Cabecalho PR33 e estados iniciais abaixo sao HISTORICOS.
Nao iniciar Gate2 pela sugestao antiga: ambiente unico -> Comercial360 -> legado.

Decisoes recebidas do proprietario e lacunas estao no topo de
[HANDOFF_ATUAL.md](HANDOFF_ATUAL.md). Preservar layout azul-claro aprovado,
funcionalidades, recuperacao/submodulos e DESENHO APROVADO antes de mudancas amplas;
codigos NUMERICOS SEQUENCIAIS em TODOS cadastros com reserva backend concorrente,
IDs/vinculos/codigos importados e mapeamento de colisao sem renumeracao silenciosa.
A experiencia Comercial360 e unica; site/app/marketplaces/chatbots/telefonia,
logistica/corte-dobra/CAD/fabricacao/montagem permanecem nas ondas previstas.

Autorizacao posterior permite staging privado remoto e acesso protegido a lotes
minimos no Codespace/Cursor fora do checkout/Git,com original RO e gates de destino,
ACL,criptografia/recuperacao,integridade/retencao. Nao e importacao operacional.
Historico comercial/financeiro com procedencia,separado de regras fiscais;
extrato nao gera titulos/baixas e sugestao IA nao e fonte oficial. Piloto
PREPARED_NOT_AUTHORIZED,agendamentoPAUSED,045-049 foraexecucaoautomatica.
Checkpoint funcional posterior (22/10): SEO/slug manuais de ProdutoFormCompleto
conectados ao escritor existente V24; Produto V22 conserva sua persistencia propria.
Execucao local no sandbox explicitamente declarado, um escritor, sem conexao
Codespace presumida. Testes/commit/CI e limites no topo do HANDOFF e STATUS;
nao e homologacao operacional, publicacao de canal ou ativacao HTTP. O registro
anterior de setter vazio descreve o planejamento em66b88c2b, nao estado atual.

### Cabecalho e baseline historicos — nao descrevem o estado atual

> Documento mestre para Codex e Cursor — CPA Ferro e Aço / ERP Zuccaro / Site CPA
> Baseline verificado em 24/09/2026: PR #33 draft, branch `codex/comercial-360`,
> Checkpoint funcional anterior `c09d69654259eafffd8ad8d2df5362f098308a53` (fundacao dos rascunhos por canal); consultar o HEAD atual da PR #33 no GitHub. Gate C operacional ainda parcial.
> Migrations 001-024 presentes no repositorio; 023 material/liga/norma foi validada em codigo/CI e nao aplicada na VPS; 024 prepara apenas rascunhos por canal, validada na CI efemera e nao aplicada na VPS.
> CI [35925364121](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/35925364121)
> verde em frontend/backend/PostgreSQL efemero. CI `35984653728` do HEAD `c09d6965` tambem SUCCESS. Nenhuma migration 016-024 foi
> homologada na VPS por essa CI; Auth, scanner real, Produto HTTP e deploy DEV
> continuam pendentes de verificacao operacional autorizada.
>
> Data de consolidação: 23/09/2026
>
> Estado factual em 24/09/2026: PR #33 aberta/draft, sem merge, base `ca4171600cc30f9922c2f8b2ccb8b22d06aa6888`. Orcamento e Pedido iniciais estao implementados; Produto/PIM/DAM seguem em execucao. Migrations 001-024 existem no codigo/CI: a 023 foi validada em codigo/CI, nao aplicada na VPS; a 024 prepara somente rascunhos por canal, tambem sem aplicacao na VPS. Web Console fornecida pelo usuario comprovou conexao efetiva da API igual ao `supabase-db` por banco/identificador do cluster; 001-015 estavam aplicadas 1x e 016+ nao constavam no inventario. Backup de 21/09 tem hash e marcador, rollback R07B preservado e 3086 livre no instante da consulta; restauracao e novo backup pre-implantacao seguem pendentes. API oficial 3080 R07B/`dev_headers`; Auth novo, scanner, Produto HTTP e deploy nao homologados.

---

## 1. Finalidade

Este documento é a fila oficial e executável do Comercial 360 da CPA Ferro e Aço. Ele consolida o núcleo comercial, a operação industrial e os canais digitais em um único programa, evitando entregas pequenas que dependam repetidamente da palavra “próximo”.

O programa deve transformar o ERP Zuccaro na fonte central de verdade para:

- clientes, contatos, obras, projetos e oportunidades;
- produtos revendidos, matérias-primas, componentes, retalhos, kits e produtos fabricados;
- imagens, vídeos, documentos, desenhos técnicos, arquivos CAD, manuais e certificados;
- preços, tabelas, promoções, descontos, margens, crédito e condições de pagamento;
- estoque físico, disponível, reservado, em produção, em trânsito, retalhos e sucata;
- orçamentos, pedidos, pagamentos, notas fiscais, produção, entrega e pós-venda;
- site, portal B2B, aplicativo, chatbots, redes sociais e marketplaces;
- auditoria, permissões, integrações e indicadores.

Site, aplicativo, chatbot e marketplaces não podem manter uma segunda verdade comercial independente. Eles consomem e atualizam o núcleo canônico por APIs idempotentes, auditáveis e multiempresa.

---

## 2. Destinatários e modo obrigatório de execução

Toda instrução deste documento é destinada conjuntamente ao **Codex e ao Cursor**.

### 2.1 Execução contínua

1. Ler este documento completamente antes de modificar código.
2. Executar as ondas na ordem de dependência indicada.
3. Nesta continuidade, uma unica frente e um escritor por checkout. Paralelismo historico nao autoriza nova frente sem decisao expressa do proprietario.
4. Não parar após inventário, diagnóstico, documento, teste local ou commit intermediário.
5. Após cada checkpoint estável: revisar, testar, commitar, fazer push e confirmar o remoto.
6. Acompanhar a CI; corrigir automaticamente falhas corrigíveis.
7. Continuar para o próximo checkpoint sem aguardar mensagem do usuário.
8. Parar somente diante de bloqueio externo real, ação de produção, dado real, credencial ausente ou decisão comercial materialmente ambígua.

### 2.2 Checkpoint obrigatório

Cada checkpoint deve registrar:

- objetivo e escopo;
- dependências;
- riscos e rollback;
- arquivos/tabelas/rotas afetados;
- critérios de aceite;
- testes executados;
- commit local e remoto;
- workflow e resultado;
- status: `PENDENTE`, `EM_EXECUÇÃO`, `CONCLUÍDO`, `BLOQUEADO` ou `NÃO APLICÁVEL`.

### 2.3 GitHub

- Código, migrations, scripts, documentação e relatórios sanitizados devem terminar no GitHub.
- Não deixar trabalho concluído somente no HD interno ou externo.
- Não fazer push direto em `main`.
- Usar PRs, revisão, CI, rollback e gates.
- Não declarar conclusão sem commit, push, confirmação do SHA remoto e CI final.
- Atualizar a descrição da PR quando o escopo ou estado real mudar.

### 2.4 Dados reais e backup legado

- O backup real do ERP antigo nunca deve ir ao GitHub.
- Localizá-lo somente quando autorizado, procurando a pasta `BACKUP ERP ANTIGO - CODEX` em qualquer letra de unidade (`D:`, `E:`, etc.).
- Até autorização explícita: somente descoberta/leitura controlada; não alterar, mover, executar, importar ou copiar os dados reais.
- Nunca versionar dumps, PII, documentos de clientes, `.env`, tokens, chaves ou credenciais.
- GitHub pode conter apenas schemas, mapeamentos, scripts, hashes, métricas agregadas e amostras completamente sintéticas/sanitizadas.

---

## 3. Regra-Mãe

1. Não criar módulos, entidades, telas, services, repositories ou fontes de verdade paralelas.
2. Inventariar e evoluir o que já existe.
3. Não apagar funcionalidade válida; refatorar e migrar com compatibilidade.
4. Alterações estruturais são permitidas quando melhorarem a arquitetura e possuírem migration, testes e rollback.
5. `Grupo` consolida; `Empresa` opera, vende, fatura, emite NF e movimenta estoque.
6. Toda tabela, consulta, cache, operação, arquivo e integração deve respeitar `groupId` e `empresaId`.
7. RBAC granular e fail-closed no backend e no frontend.
8. Nenhum wildcard global deve liberar operação crítica do Comercial 360.
9. Auditoria transacional com ator, grupo, empresa, request ID, ação, antes/depois sanitizados e data/hora.
10. Cross-tenant deve retornar resposta segura, sem revelar existência do registro.
11. Valores monetários usam precisão decimal; servidor recalcula totais.
12. Operações externas e conversões são idempotentes.
13. RLS + FORCE RLS, constraints, FKs compostas e privilégios mínimos no PostgreSQL.
14. Soft delete/restauração onde o domínio permitir; documentos comerciais e fiscais nunca são apagados para simular cancelamento.
15. Paginação, filtros, ordenação e busca nas listagens.
16. Frontend responsivo, acessível, com loading, vazio, erro recuperável e bloqueio visual coerente com RBAC/estado.
17. IA recomenda e prepara; ações críticas exigem regra determinística e, quando aplicável, aprovação humana.
18. Arquivo técnico lido por IA nunca segue diretamente para produção.

---

## 4. Modelo operacional do Comercial 360

O Comercial 360 é a central de trabalho do vendedor, mas os módulos especializados continuam donos de suas regras e dados. Comercial orquestra, não duplica:

- Cadastros: Cliente, ClienteEmpresa, ClienteLocal, Obra, Produto, Unidade, Marca, Tabela de Preço e Condição de Pagamento.
- CRM: lead, oportunidade, atividade, relacionamento e comunicação.
- Estoque: saldo, lote, localização, reserva, separação, retalho e sucata.
- Engenharia: projeto, revisão, desenho, BOM, roteiro e aprovação.
- Produção: OP, apontamento, inspeção, consumo, perdas e produto acabado.
- Financeiro: crédito, recebimento, caixa, cobrança, conciliação e inadimplência.
- Fiscal/Faturamento: tipo de NF, emissão, faturamento parcial/total e devolução.
- Expedição/Logística: carga, rota, veículo, motorista, entrega, comprovante e logística reversa.
- Integrações: site, aplicativo, chat, telefonia, pagamentos e marketplaces.

### 4.1 Visão única do vendedor

Na Central Comercial 360, exibir em uma experiência integrada:

- dados e contatos do cliente;
- grupo econômico/empresas autorizadas;
- situação comercial e crédito;
- endereços, mapa, obras e projetos;
- histórico de ligações, mensagens, leads, oportunidades e negociações;
- orçamentos e versões;
- pedidos e origem/canal;
- produção, separação, entrega/retirada e mapa;
- notas, boletos, PIX, recebimentos e pendências relevantes;
- reclamações, devoluções, garantia e recompra;
- indicadores de margem, desconto, frequência e churn.

---

## 5. Fluxos canônicos

### 5.1 Comercial

`LEAD → OPORTUNIDADE → ORÇAMENTO → APROVAÇÃO → PEDIDO → RESERVA/SEPARAÇÃO → PRODUÇÃO (quando aplicável) → PRONTO → RETIRADA ou EXPEDIÇÃO → FATURAMENTO PARCIAL/TOTAL → FINALIZADO`

- Não usar “Fechado” como estado final visível; usar **Finalizado**.
- Orçamento/Pedido em aberto pode ser alterado conforme RBAC.
- Após reserva, produção ou faturamento, mudanças materiais exigem revisão/versionamento e aprovação.
- Cancelamento preserva registro, motivo, ator e histórico.

### 5.2 Oportunidades

Status mínimos: `OPEN`, `IN_PROGRESS`, `WAITING_CUSTOMER`, `WAITING_SELLER`, `WON`, `LOST`, `CANCELLED`.

Sinais mínimos: `QUOTE_WAITING`, `NEGOTIATION_OPEN`, `BETTER_PRICE_REQUESTED`, `ARMACAO_WAITING_SELLER`, `CUSTOM_ITEM_NEEDS_REVIEW`, `ORDER_PENDING`, `CHAT_WAITING_AGENT`, `REPURCHASE_SIGNAL`, `MATERIAL_LIST_SUBMITTED`, `PROJECT_SUBMITTED`.

### 5.3 Engenharia

`UPLOAD/CONFIGURAÇÃO → EXTRAÇÃO → CONFIANÇA/EVIDÊNCIA → CONFERÊNCIA DO CLIENTE → REVISÃO TÉCNICA → APROVAÇÃO → ORÇAMENTO → PEDIDO → OP → PRODUÇÃO → INSPEÇÃO`

---

## 6. Trilhas de execução e paralelismo seguro

Após a Onda 0, estas trilhas podem avançar em paralelo com contratos versionados:

- **Trilha A — Núcleo comercial:** Ondas 3 a 7.
- **Trilha B — Produto/PIM e canais:** Ondas 1, 2, 15 a 18.
- **Trilha C — Engenharia/produção:** Ondas 9 a 14.
- **Trilha D — Logística/fiscal/financeiro:** Ondas 8, 19 e 20.
- **Trilha E — Segurança/observabilidade/testes:** transversal e Onda 23.
- **Trilha F — Legado/VPS:** Ondas 24 a 26, bloqueadas até seus gates.

Nenhuma trilha pode inventar contratos duplicados. APIs, eventos e schemas compartilhados devem ser definidos antes da implementação paralela.

---

## 6.1 Referências canônicas e precedência

Este programa consolida, sem substituir nem duplicar, `AGENTS.md`, `COMERCIAL_360.md`, `COMERCIAL_360_V1_EXECUCAO_AUTONOMA.md`, `COMERCIAL_360_V1_DEPLOY.md`, `CONSOLIDACAO_SITE_CPA_ERP_RUNTIME_04.md`, `OPERACAO_DEV_VPS.md`, `HANDOFF_ATUAL.md`, `PLANO_GO_LIVE.md` e `STATUS_DO_PROJETO.md`. Em divergência, prevalecem segurança/integridade, Regra-Mãe, código e migrations comprovados, CI e handoff operacional mais recente.

## 6.2 Baseline comprovado reutilizável

- Orçamento canônico: migration 016, repositories, service, TenantGuard, RBAC, auditoria, HTTP, frontend, filtros, impressão/PDF e compartilhamento revisável.
- Pedido canônico inicial: migration 017, repositories, service, HTTP, frontend, histórico, workflow inicial e conversão idempotente de Orçamento.
- PostgreSQL efemero: migrations 001-024 validadas na CI `35984653728`, incluindo a 023 previamente validada em `35925364121`. Seeds e suites PostgreSQL sao sinteticos e nao comprovam implantacao no DEV real.
- Produto/PIM/DAM no código: classificação, conteúdo técnico/comercial/SEO, workflow, variantes/equivalentes, outbox e formulário V22 opt-in; reserva/confirmacão de upload privado mantém mídia em QUARENTENA. `MalwareScanPort` é contrato fail-closed, sem scanner real integrado. Produto HTTP permanece desligado por padrão.
- Auth no código: validação Bearer pelo Supabase Auth self-hosted e resolução de `auth_user_id` para `profiles.id`; falta homologação do endpoint/vínculos/escopo no DEV real. O MCP Hostinger confirmou a saude dos containers VPS, mas nao fornece SQL interno. A Web Console nao foi operavel por esta sessao; as evidencias de banco/3080 acima foram fornecidas pelo usuario.
- Deploy: runbook e scripts parametrizados de canário, smoke e rollback preparados, mas não executados. Nenhuma mudança de VPS, bucket, migration real ou 3080 decorre deste baseline.
- Varredura preparada em codigo: `SupabaseStorageAdapter.scan()` envia INSTREAM por socket local configurado ao clamd e exige tamanho/SHA-256 do objeto privado; sem socket falha fechado. Os testes usam clamd sintetico. Nao ha scanner real verificado, integracao de liberacao/publicacao ou configuracao na VPS; `CLEAN` nao e aprovacao comercial.
- Este baseline é fundação das Ondas 1, 4 e 5; não representa conclusão integral de nenhuma delas.

## 6.3 Controle executável das ondas

| Onda | Estado inicial | Dependências imediatas | Próximo checkpoint | Risco principal | Rollback |
| --- | --- | --- | --- | --- | --- |
| 0 | CONCLUÍDO | baseline V1 | `COMERCIAL_360_ONDA_0_CONTRATOS.md` | duplicar fonte de verdade | revert documental |
| 1 | EM EXECUÇÃO | Onda 0 concluída | concluir scanner real, reconciliação de órfãos e liberação/publicação separadas no Produto/DAM existentes; homologar Auth antes de ativar HTTP | publicar mídia sem varredura ou misturar IDs | manter opt-in desligado e mídia em QUARENTENA |
| 2 | EM EXECUÇÃO | 0/1 | consulta read-only por ClienteEmpresa integrada; faltam snapshot comercial, margem, desconto e alçadas | alterar snapshot histórico | preservar preços dos itens já gravados |
| 3 | PENDENTE | Onda 0 concluída | contrato em `COMERCIAL_360_ONDA_3_CLIENTE_CRM.md`; implementar read model no existente | expor dados financeiros | RBAC fail-closed |
| 4 | PENDENTE | baseline comprovado | versões, anexos e aprovações faltantes | regressão no Orçamento atual | preservar fluxo V1 |
| 5 | PENDENTE | 0 concluída; 1/3/4 | contrato em `COMERCIAL_360_ONDA_5_PEDIDO_OMNICANAL.md`; ampliar Pedido V1 | agregado paralelo | preservar Pedido V1 |
| 6 | PENDENTE | 2/3/5 | crédito e pagamentos oficiais | baixa duplicada | compensação/idempotência |
| 7 | PENDENTE | 1/5 | disponibilidade e reserva | overselling | liberar reserva |
| 8 | PENDENTE | 1/7 | abastecimento ligado à venda | custo divergente | desacoplar sugestão |
| 9 | PENDENTE | 0 concluída; 1/3 | contrato em `COMERCIAL_360_ONDA_9_ENGENHARIA_ARQUIVOS.md`; migrar telas existentes | arquivo técnico virar produção | revisão humana obrigatória |
| 10 | PENDENTE | 9 | Armação 2.0 no motor existente | cálculo técnico incorreto | manter lançamento manual |
| 11 | PENDENTE | 9/10 | corte/dobra vergalhão e chapa | plano inseguro | aprovação técnica |
| 12 | PENDENTE | 1/9/11 | BOM/roteiro/fabricação | produto duplicado | versionamento/revisão |
| 13 | PENDENTE | 7/11/12 | corte, retalho e sucata | saldo incorreto | transação/estorno |
| 14 | PENDENTE | 5/9/12/13 | produção canônica | baixa indevida | apontamento reversível |
| 15 | EM EXECUÇÃO (in-repo claim/lease+projeção; publisher real bloqueado) | 0 concluída; 1/2/7 | contrato em `COMERCIAL_360_ONDA_15_CATALOGO_OUTBOX.md`; claim/lease/ops locais + projeção allowlisted; falta publisher real/reconciliação | divergência de canal | replay/reconciliação |
| 16 | PENDENTE | 3/5/6/15 | evoluir Site/Portal existentes | segunda verdade | desligar adaptador |
| 17 | PENDENTE | 16/20 | vistas móveis sobre mesmas APIs | conflito offline | fila idempotente |
| 18 | PENDENTE | 3/5/15 | evoluir Hub/Chatbot existentes | bot executar ação crítica | transferência humana |
| 19 | PENDENTE | 5/6/7/15 | adaptadores marketplace | pedido/estoque paralelo | pausar publicação |
| 20 | PENDENTE | 5/7 | evoluir Expedição/Roteirizador/App | entrega sem prova | retornar estado anterior |
| 21 | PENDENTE | 5/6/20 | faturamento/fiscal por Empresa | emissão jurídica errada | bloquear emissão |
| 22 | PENDENTE | 3/5/20/21 | pós-venda integrado | perda de rastreabilidade | preservar ocorrência |
| 23 | PENDENTE | contratos/eventos | BI/IA/observabilidade explicáveis | KPI de página parcial | desabilitar automação |
| 24 | PENDENTE | ondas implementadas | homologação integral sintética | aprovação falsa por skip | gate bloqueado |
| 25 | BLOQUEADO | autorização + staging | migração legado | PII/perda de dados | origem intocável |
| 26 | BLOQUEADO | merge + autorização VPS | canário/implantação/go-live | indisponibilidade/perda | backups e runtime anterior |

## 6.4 Matriz inicial de rastreabilidade

| Requisito | Fonte canônica existente | Lacuna inicial | Onda | Contrato/API/tela | Teste/gate |
| --- | --- | --- | --- | --- | --- |
| Produto/PIM | Produto, Cadastros, V22, StoragePort, canais e outbox existentes | scanner real, reconciliacao de orfaos, aprovacao/publicacao separadas; gate Auth DEV | 1 | ampliar Produto/DAM existentes; sem entidade paralela | tenant, RBAC, upload, versao, CI 001-024 e Gate C |
| Preço/condição | TabelaPreco e CondicaoPagamento | custo/margem/alçadas/canal | 2 | services atuais e snapshots | monetário, vigência, aprovação |
| Cliente 360/CRM | Cliente, ClienteEmpresa, ClienteLocal, Obra e CRM | visão agregada e sinais | 3 | consultas dos módulos donos | RBAC sensível e paginação |
| Orçamento | agregado/HTTP/frontend migration 016 | versões, anexos e aprovações | 4 | `/api/v1/orcamentos` e Comercial | R08C, HTTP, frontend |
| Pedido | agregado/HTTP/frontend migration 017 | canais, crédito, reserva e marcos críticos | 5 | `/api/v1/pedidos` e Comercial | R09, idempotência, estados |
| Pagamento/crédito | Financeiro e policies existentes | vínculo canônico com Pedido | 6 | Financeiro proprietário | webhook repetido/estorno |
| Estoque/reserva | Estoque e movimentação existentes | reserva omnicanal/ATP | 7 | Estoque proprietário | concorrência/overselling |
| Engenharia | projetos, produção e leitura assistida existentes | revisão/evidência/aprovação | 9 | projeto/revisão congelada | arquivo sintético e gate humano |
| Fabricação | Produção, formulários e otimizadores existentes | BOM/roteiro/custo realizado | 10–14 | Produção proprietária | cálculo, perda, rastreio |
| Catálogo/canais | Site CPA gateway, Portal, Chatbot e marketplace policies | outbox/reconciliação | 15–19 | APIs versionadas/adaptadores | replay, assinatura, dead-letter |
| Logística | Expedição, roteirização e App Motorista | vínculo integral ao Pedido | 20 | módulo logístico existente | prova, reversa, tenant |
| Fiscal | NotaFiscal e emissão existentes | faturamento parcial/multiempresa | 21 | empresa jurídica emissora | certificado/série/estoque corretos |
| Pós-venda | ocorrências, portal e atendimento | fluxo unificado | 22 | visão na Central 360 | SLA, evidências, autorização |
| BI/IA | relatórios, dashboards e agentes existentes | eventos/qualidade/SLO | 23 | leitura agregada paginada | explicabilidade e menor privilégio |
| Legado/VPS | runbooks e staging local | autorização externa | 25–26 | fora do GitHub para dados | reconciliação, backup e rollback |

# ONDAS DE IMPLEMENTAÇÃO

## Onda 0 — Inventário, arquitetura e contratos

### Entregas

- Inventariar ERP, Site CPA/Base44, páginas, rotas, entidades, migrations, APIs e integrações existentes.
- Mapear requisitos contra funcionalidades existentes, parciais, ausentes e duplicadas.
- Consolidar modelo de dados, estados, eventos, RBAC, auditoria e ownership por módulo.
- Criar matriz de rastreabilidade requisito → entidade → tela → API → teste → gate.
- Definir versionamento de API, idempotency key, correlation/request ID, outbox e webhooks.
- Definir OpenAPI/contratos compartilhados e estratégia de compatibilidade.
- Registrar ADRs das decisões estruturais.

### Aceite

- Nenhum módulo paralelo planejado.
- Toda frente possui dono canônico.
- Todos os requisitos deste documento aparecem na matriz.
- PR e CI verdes antes de iniciar migrations novas.

---

## Onda 1 — Cadastro mestre de produto, PIM e DAM

### Produto universal

Um cadastro canônico deve suportar, sem duplicação indevida:

- mercadoria para revenda;
- matéria-prima;
- componente/insumo;
- produto intermediário;
- produto fabricado;
- kit/pacote;
- serviço agregado;
- retalho/saldo;
- sucata.

### Dados mínimos

- código/SKU interno, código de barras e SKU por canal;
- nome interno e nomes comerciais por canal;
- descrições técnica, comercial e SEO;
- categorias e aplicações;
- material, liga, norma, bitola, espessura, largura, altura, comprimento e peso;
- unidades `PÇ`, `MT`, `M²`, `M³`, `KG`, `TON` e conversões controladas;
- embalagem, múltiplos, quantidade mínima e política de fracionamento;
- NCM, origem e atributos fiscais;
- imagens, galeria, vídeos, 360°, desenho, manual, certificado e arquivos CAD;
- variações e produtos equivalentes/substitutos;
- canais autorizados e conteúdo específico por canal;
- versão, responsável, aprovação e vigência.

### DAM

- Armazenamento seguro de arquivos e metadados.
- Hash, MIME, tamanho, antivírus, autorização e expiração de URL.
- Versões e vínculo com produto/projeto/pedido/OP.
- Nunca armazenar binário sensível diretamente em log ou GitHub.

---

## Onda 2 — Preço, custo, margem, desconto e condições

- Tabela de preço nomeada e multiempresa.
- Preço por cliente, segmento, empresa, região, canal e vigência.
- Preço para site, B2B, marketplace, balcão, vendedor e contrato.
- Custos de compra, médio, reposição, produção, máquina, mão de obra, perdas, embalagem, comissão, frete e taxas do canal.
- Margem mínima e alvo.
- Desconto percentual/valor por item e no total.
- Acréscimos, frete e impostos estimados.
- Alçadas por vendedor/supervisor/gestor.
- Condição à vista sem aprovação de supervisor quando a regra permitir.
- Condições e parcelas atômicas.
- Histórico e vigência; nunca alterar retroativamente snapshot de venda.
- Promoções, cupons e contratos B2B.
- Simulação antes de gravar e recálculo definitivo no servidor.

---

## Onda 3 — Cliente 360, CRM, leads e oportunidades

- Cliente/ClienteEmpresa/contatos/locais/obras como fonte única.
- Busca por nome, CPF/CNPJ, telefone, e-mail e número de pedido.
- Endereço com latitude/longitude, validação e mapa.
- Lead originado de site, app, telefone, vendedor, WhatsApp, Telegram, Instagram, Messenger, marketplace ou importação.
- Deduplicação segura de leads/clientes.
- Distribuição automática e manual de leads.
- Funil, tarefas, agenda, retorno e SLA.
- Histórico unificado de contatos e canais.
- Oportunidades, sinais, motivos de ganho/perda e próxima ação.
- Obra, projeto, etapa, pavimento, posição e centro de custo.
- Visão comercial de crédito, atraso, compras, margem, entregas e reclamações.
- Churn, recompra e recomendação como sugestão, não ação automática.

---

## Onda 4 — Orçamento 360

Preservar e evoluir o backend/HTTP já validado.

### Funções

- Listar, pesquisar, filtrar, criar, versionar, editar, consultar, imprimir, compartilhar e cancelar.
- ClienteEmpresa, local, obra/projeto, vendedor e empresa emissora.
- Origem/canal/campanha e identificador externo.
- Validade, prazo estimado e Data de Entrega do Cliente.
- Itens de revenda, serviços, fabricados, kits e projetos.
- Peso, quantidade, unidade, preços, descontos, acréscimos, frete e impostos estimados.
- Tabela e condição de pagamento visíveis pelo nome.
- Snapshots comerciais e técnicos.
- Anexos, imagens, desenhos e revisões.
- Aprovação de desconto/margem/crédito.
- PDF/visual de impressão profissional e envio auditado.
- Conversão idempotente em Pedido, preservando o original.

### Frontend

- Menu e RBAC visual.
- Listagem/paginação/filtros.
- Formulário reutilizável com totais em tempo real.
- Detalhe, versões, histórico e ações permitidas por estado.
- Proteção contra duplo envio e abandono de formulário alterado.

---

## Onda 5 — Pedido 360 omnicanal

### Origem única

Pedidos manuais, de orçamento, site, portal B2B, app, chatbot, marketplace ou importação usam o mesmo agregado canônico.

### Campos e regras

- empresa, número sequencial, cliente, contato, local, obra/projeto e vendedor;
- origem, canal, `externalOrderId`, idempotency key e campanha;
- tipo: revenda, Armado, Corte e Dobra, fabricação, kit, serviço ou misto;
- itens, snapshots, pesos, preços, descontos, acréscimos, frete e totais;
- Entrega ou Retirada com confirmação editável de endereço;
- Data de Entrega do Cliente em pedido, produção, separação, expedição, romaneio e filtros;
- condição de pagamento, crédito e autorização;
- Tipo de NF exigido somente ao fechar/transferir, alterável no Faturamento conforme permissão;
- status, histórico, anexos e observações;
- faturamento parcial e entrega parcial;
- seleção múltipla para operações compatíveis;
- bloqueio de alterações após marcos críticos, salvo revisão autorizada;
- cancelamento com motivo, impacto e rollback/domínio compensatório.

### Venda Armado/Solto

- Manter fluxos separados e claros.
- Tabela nomeada pode afetar Armado segundo a regra atual, sem alterar indevidamente revenda.
- Produto Armado segue Produção → Pronto → Entrega/Retirada.
- Corte e Dobra pode existir sem serviço Armado.

---

## Onda 6 — Crédito, pagamento, caixa e cobrança

- Análise de crédito por ClienteEmpresa/Empresa.
- Limite, comprometido, disponível, atraso, bloqueio e exceções aprovadas.
- Venda futura condicionada ao crédito.
- PIX, boleto, cartão, link de pagamento e recebimentos presenciais.
- Link com antifraude, identificação de pedido/CNPJ/pagador e evidências.
- Webhooks idempotentes; nunca confiar apenas no retorno do navegador.
- Caixa com abertura obrigatória.
- Centralização de recebimentos e liquidações.
- Proibir exclusão/baixa fora da data sem fluxo autorizado.
- Conciliação de cartão, boleto, PIX e banco.
- Cobrança: envio NF+boleto, lembrete D-2 e histórico.
- Nenhum chatbot confirma pagamento sem validação no provedor/financeiro.

---

## Onda 7 — Estoque, disponibilidade, reserva e separação

- Estoque físico, disponível, reservado, em separação, produção, trânsito e qualidade.
- Saldo por Grupo/Empresa, depósito, endereço, lote e unidade.
- Conversões e peso teórico/real.
- Reserva idempotente por pedido/canal.
- Expiração/liberação de reserva.
- Prevenção de overselling omnicanal.
- Sem estoque: bloquear transferência e destacar item em vermelho.
- Alternativos/equivalentes exigem aceite e registro.
- Separação com coletor, etiquetas e QR Code.
- Inventário, divergência, ajuste e auditoria.
- Estoque detalhado para Compras e reposição múltipla.

---

## Onda 8 — Compras e abastecimento ligados ao Comercial

- Necessidade gerada por venda, estoque mínimo, produção ou projeto.
- Cotação unificada e comparação por preço, prazo, imposto, frete e qualidade.
- Pedido de compra em unidade e/ou kg com conversão.
- Sugestão de reposição múltipla.
- Reserva futura ligada ao pedido de venda.
- Follow-up de fornecedor e previsão de chegada.
- Recebimento, lote, qualidade e divergência.
- Atualização de custo e impacto controlado em preço/margem.

---

## Onda 9 — Engenharia, projetos e arquivos técnicos

- Projeto, revisão, versão, responsável, situação e aprovação.
- Upload seguro de PDF, DWG, DXF, JPG/PNG e preparação futura para IFC/BIM.
- Extração de peças, medidas, bitolas, estribos, dobras, reforços e referências.
- Resolver variáveis, referências cruzadas e medidas derivadas.
- Preservar origem, página/camada, evidência e nível de confiança.
- Tabela editável para conferência/correção do cliente e equipe.
- Revisão técnica humana obrigatória antes de orçamento/produção.
- Comparar versões e registrar divergências.
- Desenho de fabricação, montagem, vista explodida e manual.
- Aprovação/assinatura do cliente quando necessária.

---

## Onda 10 — Monte sua Armação 2.0

- Viga, Coluna, Estaca, Bloco e Sapata.
- Ferro principal de 6,3 a 25,0 mm; estribos 4,2/5,0 mm, mantendo cadastro configurável.
- Cálculo base de estribos: `floor(comprimento(cm) / distância(cm)) + 1`, validado por regras técnicas/revisão.
- Campos de medidas, bitolas, espaçamentos, ganchos, dobras, emendas e reforços.
- Visualização 2D/3D atualizada pelas medidas.
- Peças, posições, etapa, ponto da obra, pavimento e cronograma.
- Lista de materiais, peso, plano de corte, perdas, sobras e preço.
- Salvar configuração versionada; enviar ao vendedor/ERP/produção sem redigitação.
- Leitura de projeto segue o gate humano da Onda 9.

---

## Onda 11 — Corte e dobra de vergalhão e chapa

### Vergalhão

- posições, formatos, medidas, ângulos, bitola, quantidade e peso;
- plano de corte por barras disponíveis;
- otimização, emendas permitidas, perdas e sobras;
- etiquetas por peça/posição/obra;
- inspeção e certificado/lote.

### Chapa

- material/liga, espessura, largura, comprimento e peso;
- corte, dobra, furação, recorte, solda e acabamento;
- desenho 2D/3D e arquivos CAD anexados;
- nesting/plano de corte;
- número, ângulo, raio, tolerância e sentido das dobras;
- tempo de setup, máquina e operador;
- simulação de custo, preço, capacidade e prazo;
- inspeção dimensional e rastreabilidade da peça.

---

## Onda 12 — Fabricação de peças, kits e produtos próprios

O sistema deve permitir usar qualquer material vendido pela CPA como matéria-prima de produtos, incluindo tubos/metalon, perfis, chapas, cantoneiras, barras, vergalhões, telas, treliças, arames e acessórios.

### Exemplos

- mãos francesas, suportes, bases, cavaletes, racks, prateleiras e bancadas;
- estacas, cercamentos, portões e estruturas simples;
- kits de serralheria/construção;
- peças cortadas/dobradas e estruturas de metalon;
- produto montado, desmontado, kit ou instalação no local.

### Engenharia do produto

- BOM/lista de materiais multinível;
- roteiro: corte, furação, dobra, solda, usinagem, pintura, inspeção, embalagem e montagem;
- desenhos de fabricação e montagem;
- versão/revisão e substitutos aprovados;
- máquinas, ferramentas, habilidades e tempos;
- consumíveis: arame MIG, eletrodo, gás, discos, tinta e embalagem;
- terceirização de operação;
- custo previsto e realizado;
- qualidade, retrabalho, não conformidade e garantia.

### Rendimento

Exemplo obrigatório: uma barra de 6 m pode gerar 10 mãos francesas. Calcular:

- cortes e espessura da serra;
- quantidade possível;
- perda operacional;
- sobra aproveitável;
- sucata;
- material, mão de obra, máquina, consumíveis, acabamento e embalagem;
- custo unitário, margem e preço.

---

## Onda 13 — Otimização de corte, retalhos e sucata

- Otimizar barras de 6/12 m, tubos, metalons, perfis, cantoneiras, vergalhões, chapas e bobinas.
- Priorizar combinação economicamente adequada entre material inteiro e retalho.
- Considerar kerf/espessura de corte, garras, perdas técnicas e orientação.
- Explicar o plano e permitir revisão humana.
- Retalho útil retorna ao estoque com material, medidas, peso, lote, localização, custo proporcional, foto e disponibilidade.
- Outlet CPA para retalhos/saldos por tipo, espessura/bitola, comprimento, conservação e peso.
- Sucata inviável controlada por classificação e peso.
- Comparar orçado × reservado × consumido × produzido × sucata.

---

## Onda 14 — Produção e chão de fábrica

- Ordem de Produção originada de pedido/projeto aprovado.
- Capacidade finita por máquina, turno e equipe.
- Fila e prioridade por Data de Entrega do Cliente.
- Separação/baixa de matéria-prima e consumíveis.
- Apontamento de início, pausa, término, quantidade, perda e motivo.
- Etapas, posições e dependências.
- Etiquetas/QR Code, lote e rastreabilidade.
- Inspeção dimensional/qualidade e liberação.
- Retrabalho e não conformidade.
- Manutenção preventiva/corretiva das máquinas.
- Impressão do Armado somente em Produção; registrar usuário/impressora/data e impedir reimpressão não autorizada.
- Alertar Vendas quando estiver pronto para entrega/retirada.

---

## Onda 15 — Catálogo omnicanal e sincronização

Distribuir do ERP para site, portal, app, chatbots e marketplaces:

- produto/SKU e variações;
- imagens, vídeos, desenhos, manuais e certificados;
- descrições e atributos;
- preço/promoção conforme canal/cliente;
- estoque disponível e prazo;
- peso, dimensões, embalagem e frete;
- kit, montagem e serviços;
- situação de publicação.

### Hub de integração

- fila/outbox transacional;
- versão enviada por canal;
- sucesso, erro, tentativas e próxima tentativa;
- dead-letter e reprocessamento;
- rate limit e idempotência;
- reconciliação ERP × canal;
- alerta de divergência;
- webhooks verificados e auditados.

A unicidade global de `integration_events.idempotency_key` ja existe na migration 001 e o emissor Produto usa `ON CONFLICT`; a implementacao em memoria espelha essa semantica. Claim/lease de `produto.publicado` (tenant-scoped, lease token derivado, retry/dead-letter, reclaim, reprocessamento, descarte `cancelled`, list/metrics com filtro produtoId, recibo idempotente, batch fake, HTTP/UI prepared) esta no service/HTTP sem worker externo; entrega por canal e reconciliacao externa continuam pendentes.

Contrato de claim/lease (implementado no repositorio, sem ativacao externa): reutilizar `integration_events` da migration 018; selecionar apenas evento `produto.publicado` no Grupo/Empresa explicitos, com `FOR UPDATE SKIP LOCKED`, limite e ordem estavel. O lease impede dois consumidores simultaneos, recupera expirados e respeita `attempts/max_attempts`; confirmacao, retry e dead-letter exigem o mesmo token/versao de lease para barrar resposta atrasada. Dead-letter so volta a `pending` via `reprocessar` (preserva eventId/schemaVersion) ou vai a `cancelled` via `descartar`. Todo resultado deve ser auditado sem payload sensivel; falha transacional nao pode confirmar publicacao.

Esse contrato ainda nao habilita worker cron, canal, rede, bucket ou publicacao externa. Antes de consumidor real: identidade de servico, recibo do canal externo, testes PostgreSQL de concorrencia ampla. Gate DEV/Auth/Storage permanece separado.


---

## Onda 16 — Site CPA, e-commerce e portal B2B

### Jornadas

1. Comprar online.
2. Montar lista e enviar para vendedor/orçamento.
3. Monte sua Armação/projeto técnico para orçamento e produção.

### Site/e-commerce

- catálogo, busca técnica e visual, filtros e SEO;
- preço e estoque autorizados;
- carrinho, frete, checkout e pagamento;
- B2B/B2C conforme política;
- pedido idempotente no ERP;
- analytics/campanhas sem expor dados sensíveis.

### Portal do Cliente

- contas empresariais, usuários e permissões;
- obras, projetos, listas recorrentes e aprovações;
- orçamentos, pedidos, notas, boletos, PIX e pagamentos;
- entrega em tempo real, comprovantes e ocorrências;
- documentos, certificados, desenhos e manuais;
- chat, suporte, devolução e assinatura;
- SSO/autenticação e isolamento multiempresa.

---

## Onda 17 — Aplicativo e operação móvel

- Aplicativo do cliente com catálogo, orçamento, pedido, pagamento, rastreio e suporte.
- Aplicativo/vista operacional para vendedor.
- Aplicativo do motorista com rota, navegação, comprovantes, fotos e ocorrências.
- Operações offline controladas, sincronização idempotente e conflitos explícitos.
- Push notification e preferências de comunicação.
- Mesmas APIs e regras do ERP; nenhuma base comercial paralela.

---

## Onda 18 — Vendas conversacionais, chatbot e GoTo

### Canais

- WhatsApp;
- Telegram;
- Instagram Direct;
- Facebook Messenger;
- chat do site;
- aplicativo;
- canais futuros via adaptadores.

### Chatbot vendedor

- identificar cliente ou criar lead;
- catálogo, imagens, dados técnicos, preço, estoque e prazo;
- recomendar produto/aplicação dentro de regras;
- receber lista, projeto e arquivos;
- montar carrinho/orçamento e gerar PDF;
- solicitar aprovação de vendedor/desconto/crédito;
- converter em pedido de forma idempotente;
- gerar link de pagamento;
- informar produção, separação, faturamento e entrega;
- abrir pós-venda;
- transferir ao humano com contexto completo.

### Segurança

- consentimento, opt-in/opt-out e LGPD;
- templates oficiais;
- mascaramento e retenção;
- bot não altera preço, crédito, produção, cancelamento ou pagamento fora das regras;
- mensagens automáticas críticas passam por gates.

### GoTo/telefonia

- identificar cliente por telefone;
- screen-pop da Central 360;
- click-to-call;
- registrar chamada, duração, atendente, resultado e retorno;
- vínculo lead/cliente/oportunidade/orçamento/pedido;
- gravação ou link somente conforme permissão, política e LGPD;
- métricas de atendimento e SLA.

---

## Onda 19 — Marketplaces

- Adaptadores para Mercado Livre, Shopee, TikTok Shop e canais futuros.
- Vínculo SKU/anúncio/variação.
- Publicação de catálogo e mídia.
- Preço, promoção, comissão, tarifa e margem por canal.
- Estoque/reserva sincronizados.
- Importação idempotente de pedido.
- Pagamento, fiscal, etiqueta, separação e expedição.
- Perguntas/mensagens integradas ao CRM.
- Cancelamento, devolução, reclamação e reputação.
- Conciliação financeira e de taxas.
- Nunca permitir pedido/estoque paralelo sem reconciliação com ERP.

---

## Onda 20 — Expedição, roteirização, motorista e instalação

- Separar Entregas e Retiradas.
- Relatório de entregas futuras.
- Seleção múltipla para roteirizador.
- Painel por cidade/região/data/status.
- Geocodificação, mapa e validação do endereço.
- Peso, volume, capacidade, restrição, janela e prioridade.
- Roteirização com caminhão, motorista, placa, sequência e previsão.
- GPS/rastreamento quando disponível.
- Romaneio com fonte legível, assinatura e documento do recebedor.
- Fotos nítidas da mercadoria e do canhoto.
- Etiquetas de separação.
- Tentativa, não entrega, falta, avaria, devolução e logística reversa.
- Histórico completo e mensagem ao cliente.
- Instalação no local: equipe, agenda, peças numeradas, desenho/manual, checklist, fotos antes/depois e aceite.
- Integração de conclusão com faturamento e financeiro.

---

## Onda 21 — Faturamento, fiscal e devolução

- Tipo de NF definido ao fechar/transferir e alterável no Faturamento com permissão/auditoria.
- Faturamento parcial ou total por quantidade/entrega.
- Seleção múltipla segura.
- NF-e/NFS-e conforme natureza da operação.
- Regras por Empresa, cliente, produto, serviço e canal.
- Vínculo pedido → entrega → NF → cobrança.
- Devolução por unidade com peso teórico/real.
- Travamentos e autorização para NF de devolução.
- Carta de correção/cancelamento conforme regra fiscal.
- Nunca inventar regra tributária; parametrizar e homologar com responsável fiscal.

---

## Onda 22 — Pós-venda, garantia e relacionamento

- Reclamação, ocorrência, assistência, garantia, troca e devolução.
- Vínculo com cliente, pedido, item, lote, produção, entrega e atendimentos.
- Fotos, documentos e evidências.
- SLA, responsável, causa, ação corretiva e custo.
- Pesquisa de satisfação.
- Reposição/reentrega e logística reversa.
- Alertas de recompra, churn e oportunidade.
- Histórico disponível na Central 360 e no Portal.

---

## Onda 23 — BI, IA, automações e observabilidade

### Indicadores

- funil, conversão e tempo por etapa;
- vendas, margem, desconto e comissão;
- vendedor, cliente, produto, canal, região e empresa;
- orçado × pedido × reservado × produzido × faturado × entregue × recebido;
- capacidade, eficiência, perdas, sucata e retrabalho;
- estoque, giro, ruptura e excesso;
- prazo prometido × realizado;
- frete, rota e entrega;
- inadimplência, cobrança e conciliação;
- chatbot, telefone e SLA;
- marketplace, taxas, reputação e devolução.

### IA

- recomendação de produtos e próxima ação;
- detecção de anomalias de margem, preço, crédito, estoque, produção e financeiro;
- previsão de demanda, churn e atraso;
- leitura assistida de projetos;
- otimização de corte e rota;
- resumo de atendimento;
- sugestões sempre explicáveis e auditadas.

### Observabilidade

- logs estruturados e sanitizados;
- métricas, traces, correlation ID e dashboards;
- tela de erros com tela/usuário/data/hora/request ID;
- monitoramento de filas/webhooks e alertas;
- runbooks e SLOs.

---

## Onda 24 — Segurança, testes e homologação integral

### Segurança

- RBAC backend/frontend por ação e Empresa.
- TenantGuard e 404 cross-tenant.
- RLS/FORCE, privilégios mínimos e secrets fora do repositório.
- validação estrita de payload e upload;
- rate limit, antifraude, CSRF/CORS/autenticação conforme arquitetura;
- LGPD: finalidade, consentimento, retenção, exportação e anonimização quando aplicável;
- auditoria imutável e sanitizada.

### Testes

- unitários, contratuais, integração, PostgreSQL, HTTP e frontend;
- E2E das jornadas balcão, orçamento, site, chatbot, marketplace, produção, entrega e pagamento;
- isolamento Grupo/Empresa;
- RBAC positivo/negativo;
- idempotência, concorrência, rollback e sequência;
- valores monetários, unidades e conversões;
- arquivos técnicos e aprovação humana;
- estoque/reserva e overselling;
- webhooks e reconciliação;
- acessibilidade, responsividade e performance;
- migrations em PostgreSQL efêmero e dados apenas sintéticos;
- backup/restore e disaster recovery em ambiente autorizado.

---

## Onda 25 — Migração do ERP antigo

### Gate obrigatório

Somente iniciar leitura/importação real após autorização e ambiente de staging isolado.

### Processo

1. Descobrir formato, engine, arquivos, volumes e hashes sem alterar a origem.
2. Criar inventário sanitizado.
3. Mapear origem → canônico.
4. Criar perfil de qualidade e regras de deduplicação.
5. Construir ETL idempotente, reexecutável e auditável.
6. Testar com dados sintéticos.
7. Executar cópia de trabalho protegida, nunca sobre o original.
8. Importar para staging.
9. Reconciliar contagens, valores, saldos, clientes, produtos, pedidos, financeiro e documentos.
10. Homologação amostral e assinatura dos responsáveis.
11. Planejar delta/cutover e rollback.

Dados reais permanecem fora do GitHub.

---

## Onda 26 — VPS, canário, implantação e go-live

### Não executar automaticamente sem autorização

- backup oficial e hashes;
- auditoria inicial somente leitura;
- migrations pendentes;
- imagem imutável e rotulada com SHA;
- canário em porta isolada;
- health, ready, meta, smoke e E2E;
- rollback testado;
- promoção controlada;
- observação pós-deploy;
- documentação do estado comprovado.

### Gates

- Gate A: código/PR/revisão.
- Gate B: CI frontend/backend/PostgreSQL.
- Gate C: auditoria VPS somente leitura.
- Gate D: canário.
- Gate E: migrations/compatibilidade autorizadas.
- Gate F: promoção e smoke oficial.
- Gate G: dados legado/staging.
- Gate H: homologação do negócio.
- Gate I: go-live e estabilização.

Não alterar a porta 3080, executar migration/seed real, promover container ou mesclar PR sem o gate correspondente.

---

## 7. Matriz RBAC mínima

Para cada recurso, considerar pelo menos:

- visualizar;
- criar;
- editar;
- cancelar/inativar/restaurar quando aplicável;
- aprovar desconto;
- aprovar margem;
- aprovar crédito;
- alterar preço;
- reservar/liberar estoque;
- aprovar projeto;
- liberar produção;
- apontar/inspecionar produção;
- faturar/cancelar NF;
- receber/estornar;
- roteirizar/entregar;
- publicar canal;
- exportar/importar;
- visualizar custo/margem/dados financeiros;
- administrar integrações.

A interface oculta/bloqueia ações não autorizadas, mas somente o backend decide.

---

## 8. Critério de conclusão do Comercial 360

O programa não está concluído apenas porque Orçamento e Pedido funcionam. A conclusão exige:

- matriz de rastreabilidade sem requisito órfão;
- fonte única e ausência de módulos paralelos;
- jornadas balcão, site, portal, app, chatbot e marketplace homologadas;
- catálogo/mídia/preço/estoque sincronizados e reconciliados;
- orçamento/pedido/crédito/reserva/produção/entrega/faturamento integrados;
- engenharia, Armado, Corte e Dobra, CAD, BOM, kits e fabricação validados;
- logística, pagamento, fiscal e pós-venda operacionais;
- multiempresa, RBAC, RLS e auditoria aprovados;
- testes e CI verdes;
- segurança e observabilidade aprovadas;
- scripts de deploy/rollback prontos;
- migração legado reconciliada quando autorizada;
- VPS promovida somente após todos os gates;
- documentação e handoff refletindo fatos comprovados.

---

## 9. Definição de pronto por checkpoint

Um checkpoint só pode ser marcado `CONCLUÍDO` quando:

1. implementação e migration necessárias existem;
2. revisão contra Regra-Mãe passou;
3. testes direcionados e regressão passaram;
4. typecheck, lint, build e `git diff --check` passaram;
5. PostgreSQL efêmero passou quando aplicável;
6. segurança/tenant/RBAC/auditoria foram testados;
7. documentação/status foram atualizados;
8. commit e push foram feitos;
9. SHA remoto foi confirmado;
10. CI finalizou verde;
11. nenhum dado real/segredo foi enviado;
12. rollback está descrito ou testado conforme risco.

---

## 10. Relatório consolidado obrigatório

```text
PROGRAMA ..................... COMERCIAL 360 OMNICANAL
DOCUMENTO .................... docs/PROGRAMA_COMERCIAL_360_OMNICANAL_EXECUCAO_AUTONOMA.md
BASE INICIAL ................. a329c8751323890fd5737e4d3f6d659b10dca52c
BRANCHES/PRS ................. <lista>
ONDAS CONCLUÍDAS ............. <lista>
ONDAS EM EXECUÇÃO ............ <lista>
ONDAS BLOQUEADAS ............. <lista e motivo real>
COMMITS ...................... <lista completa por checkpoint>
WORKFLOWS .................... <ids/links/resultados>
REGRA-MÃE .................... <resultado>
MULTIEMPRESA/RBAC/RLS ........ <resultado>
AUDITORIA .................... <resultado>
CLIENTE/CRM .................. <resultado>
ORÇAMENTO .................... <resultado>
PEDIDO ....................... <resultado>
PREÇO/CRÉDITO/PAGAMENTO ...... <resultado>
ESTOQUE/RESERVA .............. <resultado>
ENGENHARIA/CAD ............... <resultado>
ARMAÇÃO 2.0 .................. <resultado>
CORTE E DOBRA ................ <resultado>
FABRICAÇÃO/BOM/KITS .......... <resultado>
PRODUÇÃO ..................... <resultado>
PIM/DAM/CATÁLOGO ............. <resultado>
SITE/PORTAL/APP .............. <resultado>
CHATBOT/WHATSAPP/REDES ....... <resultado>
GOTO/TELEFONIA ............... <resultado>
MARKETPLACES ................. <resultado>
EXPEDIÇÃO/ROTAS/MOTORISTA .... <resultado>
FISCAL/FATURAMENTO ........... <resultado>
PÓS-VENDA .................... <resultado>
BI/IA/OBSERVABILIDADE ........ <resultado>
TESTES FRONTEND .............. <total/pass/fail/skip>
TESTES BACKEND ............... <total/pass/fail/skip>
POSTGRESQL/MIGRATIONS ........ <resultado>
MIGRAÇÃO LEGADO .............. <não iniciada/preparada/homologada>
VPS/CANÁRIO/PROMOÇÃO ......... <resultado>
DADOS REAIS NO GITHUB ........ NÃO
BLOQUEIOS REAIS .............. <lista objetiva>
PRÓXIMO GATE ................. <gate e ação exata>
```

---

## 11. Ordem imediata de execução

1. Preservar PR #33 draft, confirmar branch/HEAD/CI e corrigir baselines documentais sem declarar implantação.
2. Gate C: obter evidência sanitizada da VPS por ferramenta MCP VPS read-only ou Web Console; não usar SSH nem inferir estado da 3080.
3. Onda 1: evoluir Produto V22, DAM e StoragePort existentes com scanner real desativado por padrão, testes sintéticos e bloqueio de publicação sem evidência; não ativar Produto HTTP.
4. Avançar contratos independentes das Ondas 2/3/4/5 em lotes isolados, sem mídia publicada, estoque real, pagamentos ou dados da VPS.
5. Atualizar status/PR por macrocheckpoint, testar, commitar, fazer push, confirmar SHA remoto e CI; manter Ondas 4/5 parciais.
6. Solicitar gate próprio antes de migration real, bucket, ClamAV na VPS, canário, merge ou promoção.
7. Não aguardar mensagem de “próximo” entre checkpoints liberados; parar nos gates externos descritos.

---

## 12. Controle de mudanças deste documento

Novos requisitos não devem ser perdidos em chats. Sempre que surgir melhoria:

1. registrar na matriz de rastreabilidade;
2. classificar a onda e dependências;
3. verificar duplicidade/conflito;
4. atualizar este documento no GitHub;
5. implementar em checkpoint rastreável;
6. testar e registrar o resultado.

Este documento é vivo, mas suas alterações também obedecem à Regra-Mãe, revisão e versionamento.


## CODEX — pacote CRM HTTP 040 (2026-10-10)

Workspace/branch próprios `comercial360-crm-http-20261010` / `codex/crm-http-canonico-20261010`.
Base c125c4db, descendente da candidata Cursor #261; main conferida baba91a6 ainda sem #261.
Numeração/ownership 040 reservados em6100290423; policy única extraída pelo Cursor em c125c4db,
importada do domínio server e reexportada pelo wrapper frontend. UI/store/C360 permanecem intactos.
Implementado: Oportunidade HTTP create/get/list/patch/inativar/restaurar, busca por ID legado,
vínculo de Orçamento existente (sem documento paralelo), códigos via reserveEntityCodigo,
idempotência, CAS/versionamento, histórico e auditoria no executor compartilhado.
Campos existentes preservados: descrição, responsável textual (não identidade de autorização),
previsão, próxima ação, interesse em produtos e orçamento informado pelo cliente. PATCH omitido/
undefined não limpa campos; null explícito limpa somente campo autorizado. Decimais como strings.
IDs legados e referências de Interacao/documentos não viram UUID fictício; legacy_store_id TEXT
é único por Grupo/Empresa. Sem backfill/importação/dual-write ou corte automático.
040: RLS/FORCE company-scoped, FKs compostas, sem grants PUBLIC. Grants das provas são fixtures,
não homologação DEV. ENABLE_CRM_HTTP=false por padrão; habilitação/corte exigem revisão, CI,
migration/grants/runtime homologados, backup/reconciliação/rollback e mapa de IDs/códigos.
10 testes locais focados PASS (inclui PGlite com papel NOSUPERUSER/NOBYPASSRLS).
Suite PostgreSQL real adicionada ao runner obrigatório com gate de banco isolado, sem skip flag;
prova concorrência/retry/CAS/rollback de auditoria/RLS e Cliente→Orçamento server-priced→CRM.
Migrations aplicadas/025–037/026 e branches Cursor não alterados. Nenhum deploy/VPS/canal neste lote.
Revisão do HEAD final e CI ainda requeridas. Não declarar CRM/onda implantados por esta preparação.

CRM 040 — evidencia de fechamento do runtime 0481e940: CI push3585/run38078234619 e
PR3586/run38078299051 SUCCESS frontend/backend. Runner nativo PostgreSQL R40CRM:
2 PASS/0 FAIL/0 SKIP, papel NOSUPERUSER/NOBYPASSRLS/NOLOGIN em schema isolado.
Backend local completo 317 PASS/0 FAIL/18 skips existentes sem URL; R40 real nao
adiciona skip e foi executado obrigatoriamente na CI. Evidencia sanitizada em
`docs/evidence/crm-http-040-pg-ci-20261010.txt`. Codigo permanece desligado por
padrao e sem cutover/deploy/migration operacional. Revisao final ainda requerida.
### Codex — CRM → Pedido canônico (2026-10-10)
Base #267 e3194fb1, branch codex/crm-pedido-integrado-20261010; coordenação de arquivos liberada por Cursor em6101860020. Reutiliza montagem/repositórios/serviços atuais, executor terceiro argumento e lock opcional quarto/default false. Sem UI/store/C360/policy paralela.
Vínculo de Pedido existente valida ClienteEmpresa, estado ativo EM_ABERTO, tenant/RBAC/audit, CAS e replay. Avança CRM já vinculado a Orçamento somente se Pedido aponta exatamente ao mesmo Orçamento; Ganho manual não permite contornar fechamento. Mantém orçamento e referências legadas separadas; não cria/edita documento, preço, produção ou estoque no endpoint CRM.
Migration040 continua candidata não aplicada; inclui legacy_pedido_id readonly HTTP. Nenhuma025–039 alterada, 026 permanece fail-closed. CI real R40 ampliada Cliente→Orçamento→Pedido pelos serviços atuais, preço snapshotado, replay concorrente e cancelamento sob lock; prova local SQL de auditoria/rollback/escopo. Fixture não homologa grants DEV.
ENABLE_CRM_HTTP permanece OFF. Merge/deploy/importação/corte dependem de revisão/CI/backup/reconciliação/runtime e grants. Sem carga de dados reais ou ativação de canais neste lote.

### Codex — Produto Grupo→Empresa→Orçamento/Pedido (migration041)
Ownership e numeração liberados por Cursor6102648260. Branch codex/produtos-grupo-empresa-20261010, base de conteúdo2698d806/local5a4bc9b4 com árvore igual. Reutiliza ProdutoRepository/ProdutoService e facade backend existentes; nenhuma implementação paralela ou edição de UI/store/facades reservadas.
041 cria apenas vínculo operacional explícito, com IDs/FKs Grupo+Empresa, RLS/FORCE, REVOKE PUBLIC, CAS/versionamento e auditoria. Sem backfill/default de habilitação. getById mantém filtro de empresa; getForOperation usa executor da venda, aceita mestre somente com vínculo ativo/habilitado e empresa Ativa, mantém locks compartilhados até commit. Produtos já pertencentes à empresa preservam comportamento anterior. Habilitação não modifica preço/estoque/master nem documentos gravados.
API GET/PUT empresa-operacao exige contexto empresa/RBAC explícito, nega wildcard/campos de tenant fabricados e valida payload. Flags ENABLE_PRODUTO_EMPRESA/CRM seguem OFF por default; dados apenas sintéticos. 326 backend PASS/0FAIL/18DB skips preexistentes sem URL; typecheck/build/lint/audit PASS. R41 preparado no runner PG obrigatório (execução CI pendente) para provar fluxo pelos serviços Cliente→Orçamento→Pedido, preço servidor/snapshot, replay, isolamento no papel sem bypass e revogação concorrente aguardando commit da venda.
Nenhuma001–040 alterada, 025–037/026 preservadas; 041 candidata não aplicada. Sem deploy/importação/ativação/canais/grants DEV. Gates/revisão/CI/backup/rollback/reconciliação operacionais ainda exigidos. Leitura inicial do console confirmou somente containers esperados; isso não equivale a identidade completa/homologação do banco.

## CODEX — Central 360 e reconciliação das ondas existentes (2026-10-12)
Codex workspace Comercial autorizado, branch codex/comercial-central-contexto-20261012 sobre3187af8475184917cf4b9b678c83085568b76b6c2b1. Ownership261/6125690626. OutrochatComercial não identificado na listagem atual; execução neste workspace jáautorizada, nenhum encaminhamento/recebimento presumido. UI CentralCliente360Panel/store/policies pertencem à coordenaçãoCursor e não alterados; solicitação decoordenação registrada.
Onda3/24: teste reproduziu404 da requisição inicial ao alterar Grupo/Empresa/ator/paginação duranteawait vínculoClienteEmpresa. Central360Service.get captura contexto e opções antes da primeira espera; continua consultando serviços canônicos e RBAC real, preserva blocos/metadados/PII/paginação, não caches permissões. Teste antesfixFAIL e após7HTTP/memóriaPASS/0FAIL/0SKIP; R40persistido3PASS, matrizmutaçãotardia de Grupo/empresa/ator/requestId/limit mantémempresa/vínculo/2CRM/páginaoriginal. Backend370PASS/0FAIL/18PGlocal, typecheck/build/lintPASS; PGrealCI obrigatórioHEADfinal. Mudança cirúrgica sem módulo paralelo ou remoçãodecampo.
Mapeamento da ordem A–E ao programa existente (não renumera ondas): A→24/26 candidata317+deltagate318 e base304 explícitas; B→2/4/5 cicloCliente/quote/edit/convert/Pedido/status/cancel jáprovado315–318; C→7/20 contratos/código existentes207/036/037, não inventar porta nova; D→3/23 readmodelcanônico/Central; E→9–19 Engenharia/Produção/PIM/canais proprietários existentes. Referência integrada31725b9093 CI4154SUCCESS,3187af847 CI4167SUCCESS;316originalpreservada, deltasLegado305–312 separados, #264ancestralpreservada. Reviews316/317/318 semparecer novo, CursorHEADfinal continua gate.
Destino autorizado pelo mecanismo alternativo WebConsole: consoleacessível/shellidle, checkout6a4b304f087804ab1fb56ade5f4f4c30a5624c41, trackedDirty0/untracked1 preservado, API3080ready200/SPA3081HTTP200 comprovadossomenteleitura. Corrige bloqueio anterior: ausênciaMCPHostinger nãoé ausênciaautorização nem impedeWebConsole. Nãoexpôsenv/credenciais/conteúdoarquivo privado, não atualizoucheckout/promoveucontainer. ClusterDB/Auth/data/papéis/labels/digests/backupfrescorecuperável ainda não verificados, precheck parcial nãohomologaVPS.
C inventário207506a5d3: portasPedido/estoque jápersistentes executorcompartilhado/poritem/audit/idempotência/compensação, migration037não cria saldoabertura, baselineausente/insuficiente bloqueia. Contrato de unidade/fonte saldo ainda operacional não comprovado; 026histórico failclosed. Não integrar stack207silenciosamente ouativar. E: scanner/canal/providerrealnão homologado/credenciaisnão disponíveis; códigoexistenteStorage/outbox/Produção mantido, semsimulaçãofuncionamento externo. InventárioWorkspace antigoExpedição apresentouGitdubiousownership (contas distintas); nãoalterarACL/safe.directoryglobal, usarisolado se próximo pacote.
Próximas ações liberadas: precisãoquantitativa no contratoExpedição existente emworkspace isolado se defeitoreproduzido; revisão/mínimopriv/destino+backup/rollback antescanário; coordenaçãoUI entregas/financeirocanônicos e legadoseparado. SHA/PR/CI final na PR. Implementação/teste publicado nãointegrado/implantado/homologado/importado, dadosreais/backupsoriginaisintactos.

## CODEX — Projeção canônica PIM/catálogo validada (2026-10-12)
Codex Onda1/15/24, branch codex/comercial-catalogo-projecao-estrita-20261012 sobre3195568e3a9e49f7dd75d866b0f0f1165ff8a4373a7 CI4200SUCCESS. Ownership261/6126361176. Reutiliza assertSafeCatalogProjection/buildProdutoCatalogProjection/claimlease/process/retry/deadletter/reprocesso/recibo existentes. ProdutoService/ProdutoTypes/UI/branchesCursorintactos; não novo módulo/provider/endpoint.
Falhasreproduzidas antesfix: objeto dentro descricaoComercial escapava para payload apesar de signedUrl/tenant/secret proibidos; Boolean('false') virava true. Validator agora exige registro e aplica schemascanônicos ProdutoCreate dos campos projetados, sem coagir boolean/número/objetos/arrays, com limites/UUID/finito/positivo/nãonegativo/textos próprios. Erro sanitizado menciona só chavepermitida; valoresprivados não são emitidos. Camposunknown continuamstrip/forwardcompat, schemaVersion'1'/nulo/ausente/defaultslegados mantidos. CampoWorkflow/schemaVersion não aceitam objetos; autorização/publicaçãoéoutrogate e não relaxada.
17focosPASS/0FAIL/0SKIP, matrizobjetoemcampo permitido/array/stringfalse/multiplozeroNaNnegativo/schema inválido/defaults/unknownstrip. Fluxo completoProduto→revisão→aprovação→PUBLICADO interno→outboxenvenenada→retrysemrecibo→deadletter→correção→reprocessoautorizado→recibo único→duploprocessonãoduplica. ApenasFakeCatalogPublisher dafixturesemrede; não afirma publicação externa. Backend372PASS/0FAIL/18PGlocal/typecheck/build/lint/buildfrontend/diffPASS. PGrealR10 existente ampliado com payloadJSONBmalformado persistido, claim/rejeição/faildeadletter/correção/reprocesso/confirm/idempotência; CI finalobrigatória, nenhumaSkip removida/retorno falsointroduzido.
OndaE conjuntoimplementado validação/catalog outbox dos contratos existentes; providerreal continuaCATALOG_EXTERNAL_PUBLISHER_BLOCKEDmesmo canalflagcredencialtrue, scanner/CAD/produção/engines semcontrato persistente/homologação continuam pendentes, não simulados. OndaD319validada, OndaC320precisãoquantitativaembranchisolada207 comnovoHEADcompatibilidade/CIfinal emexecução. OndaA317+318referências preservadas, formalreviews316–319consultadas vazias; parecerindependente não presumido. OndaBfluxocanônico/rollback/mínimoprivPG játestado em317/318, nãohomologaVPS.
DestinoalternativoWebConsole comprovoureadonlyAPI/SPA200,checkout6a4b304f087804ab1fb56ade5f4f4c30a5624c41 e1untracked/0tracked preservados; imagemAPIsha256:63d0d8f7375a1980dc37a5c7923f74b33145ef8d9630e154671495b52438bd23,fullrevisionlabelnão confirmado. Cluster/Auth/papéis/digests/backup atualfaltamprova, nenhumVPSwrite. AusênciaMCPnãoéfaltadeautorização. Dadosreais/backupsoriginaisintactos/importação0,026failclosed/unidade/saldobaseline nãoinferidos.
Próximaação: reviewHEADfinal desta capacidade e composição dasbranches aprovadas319/320/esta semperderoriginais; conferirSQLmínimopriv/destino ebackupreversãoantescanário; UI financeira/entregaCentral coordenaçãoCursor261/6125690626 pendente. SHA/PR/CI final naPR. Pacoteimplementado/testado/publicado ≠ integrado/implantado/homologado/recuperado/importado operacionalmente.

## Composição isolada #331 + Expedição #332/#333 — 2026-10-17

Branch `codex/comercial-composicao-20261017`, base #331 `b3a683bba1bdd8dc3870ce4ba4eeb87430b3e561`. Proveniência e critérios em `docs/COMPOSICAO_COMERCIAL_EXPEDICAO_20261017.md`. Port funcional seletivo da #333 `1ba4c4d25ef35d554f2a446f1c07294b574296ec`, que inclui #332 `bf6c0068288d152d88451ff52d6234d39940143e`; não é merge integral das bases históricas. Originais preservadas, sem edição na branch Cursor. Implementado em candidata; integração, implantação e homologação pendentes. Migration 026 histórica não alterada/ativada.

Percurso sintético persistido Cliente → Orçamento editado → conversão concorrente única → Pedido editado/status → separação → romaneio/despacho → parcial → devolução, mais Pedido direto/replay/cancelamento. Testa preço servidor, snapshot, tenant/RBAC, revogação dentro da transação, falha de auditoria/rollback e saldo sintético. Corrigidos data serializada, executor da autorização, quantidades entregues por item e catálogo explícito Expedição. Backend geral: 410 pass/23 skips por ausência local de PostgreSQL externo; suites PostgreSQL obrigatórias e sem skip na CI. Foco backend 25/25, rechecagem 16/16, frontend Expedição 59/59, compatibilidade histórica migrations 1/1 PGlite. CI do novo SHA e parecer Cursor ainda necessários.

Limites abertos: typecheck global frontend (base #331 1660 diagnósticos; primeira composição 1741, exige reconciliação, não declarar verde); suíte root Windows sem Bash teve 53 falhas/1014 e nova execução com Git Bash ficou presa no precheck VPS, interrompida sem alterar testes. Exigir CI Linux. Nenhum banco operacional, VPS, provider, importação real ou backup foi modificado. Retomada: fechar diagnósticos do delta, CI PostgreSQL/Linux e parecer Cursor do SHA final; manter portas operacionais reservadas até gates canônicos.

## Checkpoint executado — Pedido: motivo obrigatório (2026-10-25)

Reserva344/6399158275: lacuna entre contrato Onda5/UI existente e backend
resolvida no PedidoService canônico. Motivo ausente agora retorna422 antes
da transação; histórico/auditoria/tenant/RBAC e snapshots preservados.
Contraprova anterior reproduzida; serviço+HTTP15PASS e checks do pacote
registrados em HANDOFF/STATUS e recibo344/342. Nenhuma integração downstream
ou gate operacional é considerado concluído por esta mudança.

## Roteiro de evolução da Central de Vendas 360° e integração de canais

Este roteiro reúne as próximas capacidades e seus critérios de aceite. A Central
de Vendas 360° é o ponto de trabalho do vendedor. Ela mostra o contexto e
encaminha as ações para os serviços e telas oficiais de cada módulo. A composição
visual e as decisões vigentes permanecem em [Comercial 360](COMERCIAL_360.md).

### Reaproveitamento e escopo funcional

| Frente | Onde evoluir | Capacidades e aceite |
| --- | --- | --- |
| Central de Vendas 360° | Central atual e serviços de orçamento e pedido | Consultar cliente, contatos, últimas vendas, compras recorrentes, disponibilidade, tabela e condições comerciais. Criar, revisar e converter orçamento em pedido pelos fluxos existentes. Exibir histórico de atendimento, margem com frete, comissão, desconto e taxas, pendências de aprovação, situação fiscal, financeira e de entrega. Validar teclado e toque. |
| Cadastros, estoque e compras | Cadastros Gerais, Estoque e Compras | Usar identificadores mestres de cliente, produto, SKU e variante. Revisar duplicidades com prévia dos vínculos antes de consolidar. Reservar estoque ao vender, liberar ao cancelar, sugerir reposição por giro e prazo e usar leitura de código de barras no inventário. |
| Site, loja e B2B | [Site CPA Ferro e Aço](https://github.com/viniciuszuccaro-creator/cpa-ferro-e-a-o) e [plano CPA](PLANO_CPA_B2B_MARKETPLACE_ERP.md) | Integrar catálogo, saldo, preço, checkout, Pix, cartão, boleto, frete, cupons, pedidos e rastreio. Incluir orçamento B2B, preço por cliente e recompra. |
| Marketplaces | Administração do Sistema → Integrações → Marketplaces e fluxo de Pedidos | Mapear SKU, anúncios e variantes. Sincronizar preço e estoque. Receber pedidos, acompanhar despacho, cancelamentos, devoluções, comissões, taxas e repasses. Mostrar falhas operacionais com reprocessamento. |
| Atendimento e comunicação | Atendimento, cadastro do cliente e abas atuais de Integrações | WhatsApp Business oficial com consentimento, modelos e histórico. GoTo Connect para telefonia com associação de chamadas ao cliente conforme permissão. E-mail, filas, prazos e chamadas acessíveis pela Central conforme o perfil. |
| Governo e serviços fiscais | Fiscal, NF-e e certificado A1 existentes | SEFAZ por empresa, emissão, consulta, eventos fiscais, cancelamento e vencimento de certificado. Avaliar outros serviços governamentais conforme operação e autorização. |
| Bancos, pagamentos e financeiro | Financeiro e Boletos/PIX existentes | Integrar PSPs, adquirentes e bancos autorizados. Conciliar Pix, boleto, cartão, extratos, liquidações e repasses. Tratar estornos, chargebacks e divergências com revisão humana. |
| Expedição e logística | Expedição, Transportadoras e Maps existentes | Cotar frete, gerar despacho, rastrear entrega e registrar ocorrências. Vincular devoluções ao pedido, ao estoque e ao financeiro. |
| Portal do cliente e aplicativo | Portais e clientes existentes, após inventário | Cliente aprova orçamento, acompanha pedido, baixa documentos, repete compra ou abre chamado. Equipe consulta estoque, vende em campo, aprova, confere expedição e registra visitas. Avaliar modo offline por fluxo e sincronizar com tratamento de conflito. |
| Pendências, automações e documentos | Tarefas, notificações, aprovações e Documentação existentes | Reunir proposta sem retorno, desconto em aprovação, cobrança e documento vencendo. Configurar regras por empresa. Ler PDFs, sugerir vínculos e preservar versões. |
| IA e gestão | IA, Dashboard e Relatórios existentes | Responder com fontes e links autorizados. Preparar resumo diário, proposta ou ação para revisão. Consolidar indicadores por empresa e permitir detalhamento, filtros salvos e relatórios programados. |
| Gestão de Acessos | RBAC e auditoria existentes | Revisar permissões efetivas, delegação temporária, revogação e autenticação reforçada em operações sensíveis. Validar duas empresas com sessões reais e perfis distintos. |

Antes de abrir uma implementação, localizar rota, consumidores, permissões,
entidades e serviço oficial. Registrar o motivo quando for indispensável criar
uma estrutura. Preservar links existentes, histórico e efeitos de faturamento.

### API, MCP e ingestão rápida

- Evoluir a API existente com contratos versionados, documentação e credenciais
  por parceiro ou serviço, com escopo de empresa e operação. Usar webhooks para
  pedidos, pagamento, estoque e expedição com validação de origem e reenvio.
- Aproveitar importações existentes para enviar lotes pelo ERP ou pela API.
  Validar origem, esquema, empresa e duplicidades, mostrar prévia,
  registrar o resultado e permitir retomar registros com erro.
- Usar o MCP como interface das mesmas operações autorizadas da API.
  Começar com consulta e rascunho. Exigir confirmação explícita para publicar
  preços, movimentar estoque, cancelar pedidos ou alterar o financeiro.
- Proteger segredos no servidor, auditar ator e empresa, aplicar limites
  de volume e acompanhar falhas, atrasos e tentativas. Um pedido recebido
  duas vezes deve resultar em um único pedido, uma reserva e uma cobrança.

### Ordem de entrega e homologação

1. Inventariar conectores no gerenciamento existente e registrar por empresa a
   configuração, escopos, teste e evidência. Usar os atalhos oficiais para
   WhatsApp, Marketplaces, NF-e, Boletos/PIX, Transportadoras e Maps.
2. Homologar o mesmo SKU no site CPA e em um marketplace, da publicação à
   conciliação. Exercitar última unidade com vendas simultâneas, reenvio,
   cancelamento e devolução.
3. Completar a Central de Vendas 360° para o vendedor operar esse fluxo e
   validar os pontos de entrada do portal e do aplicativo.
4. Incorporar as primeiras automações, importação rápida, IA e MCP. Medir
   erros, demora e duplicidade antes de expandir canais e parceiros.

Registrar cada entrega com PR, versão, teste e pendências. O ERP ZUCCARO -
HD Externo aplica o pacote em `D:\ERP-Zuccaro-Homologacao-Local`.
A publicação na VPS final aguarda o OK do proprietário.

### Primeira entrega — inventário e conferência por empresa

A entrada oficial é **Administração do Sistema → Integrações**. O endereço legado
de Integrações usa o mesmo componente e preserva o acesso granular. A lista
abaixo reúne as abas e os fluxos existentes. A situação de conexão precisa ser
conferida na empresa selecionada.

| Canal | Entrada ou fluxo existente | Evidência de homologação por empresa |
| --- | --- | --- |
| WhatsApp Business | WhatsApp e Status | Conta e número de teste autorizados. Mensagem para destinatário de teste e confirmação registrada no atendimento. |
| Marketplaces | Marketplaces e Status | Conta de homologação, canal ativo e vínculo de SKU. Importar pedido, repetir o evento e confirmar o mesmo pedido e a mesma reserva. |
| Governo / NF-e | NF-e e Status | Ambiente fiscal de homologação e certificado da empresa. Consultar status e registrar retorno sem emitir em produção. |
| Bancos / pagamentos | Boletos/PIX, Financeiro e Status | Conta de teste por empresa. Conferir cobrança, retorno, baixa única e conciliação. |
| Transportadoras e mapas | Transportadoras e Maps | Cotação e rota de teste com endereço permitido. Conferir retorno no fluxo de expedição. |
| Site CPA | Gateway do ERP e [repositório do site](https://github.com/viniciuszuccaro-creator/cpa-ferro-e-a-o) | URL do gateway da homologação, credenciais de serviço e empresa autorizada. Validar catálogo e pedido no site real. A prova externa exige configurar os dois lados. |
| GoTo Connect | Atendimento e cadastro do cliente são os pontos de reutilização | Confirmar a conta GoTo e o contrato disponível de eventos de chamada. Registrar teste de associação ao cliente antes de declarar conexão operacional. |
| API, MCP e parceiros | APIs já existentes e Gestão de Acessos | Inventariar rotas, escopos e credenciais por operação. Validar consultas autorizadas e rejeição entre empresas antes de liberar uma ferramenta a parceiros. |

**Repasse ao ERP ZUCCARO - HD Externo.** Na versão instalada em
`D:\ERP-Zuccaro-Homologacao-Local`, abrir Integrações com duas sessões reais de
empresas distintas. Para cada linha aplicável, registrar SHA servido, empresa,
canal, ambiente do provedor, perfil, operação, resultado, horário e
identificador de correlação. Registrar o requisito exato quando a configuração
estiver pendente. Usar identificadores de teste no recibo e manter credenciais
fora do relatório. O ensaio combinado do mesmo SKU só pode ser aceito depois
dos retornos externos do site e do marketplace.

No ensaio da base `97535d996`, passaram 85 testes focados de navegação de
Integrações, gateway do site CPA, catálogo, pedidos, pagamentos e contratos de
marketplace. O ensaio usou dados sintéticos, sem contas externas conectadas.
O CI geral da homologação e o recibo do Windows condicionam o pacote aplicável.

### Ensaio do mesmo SKU entre Site CPA e Marketplace

O teste de homologação sintética consulta o catálogo pelo fluxo existente do
Site CPA e usa o SKU retornado na função existente de importação do marketplace.
A prova compara o identificador do produto ERP nos dois canais. Passaram 86
testes focados de navegação, site e marketplace. A sincronização local de
marketplaces gera pedidos simulados, que a importação rejeita. Para homologar
uma venda externa, é necessário um canal de teste autorizado que entregue um
pedido real ao fluxo de importação, além da configuração do site CPA e do
provedor de pagamento de homologação. O teste de SKU cobre mapeamento de produto.
A disputa pela última unidade, a expedição e a conciliação externas aguardam
o ensaio com os canais conectados.

#### Roteiro de aceite para o HD Externo

Use exclusivamente a instalação local e contas de teste. Confirme `/ready` e
registre as revisões servidas pela API e pela web. Na empresa de teste, selecione
um SKU com saldo de uma unidade e confirme o mesmo ID de produto nos dois
canais. Registre o saldo inicial e confirme que outra empresa tem seu próprio
saldo e configuração.

1. Envie um pedido por canal pelo caminho normal. Se ambos entrarem como
   pendentes, faça as duas aprovações em paralelo. O aceite exige uma única
   reserva efetiva, saldo sem valor negativo e resultado explícito para o
   pedido que ficou sem disponibilidade.
2. Reenvie o mesmo evento do marketplace. Confirme o mesmo identificador de
   pedido no ERP, sem nova reserva ou título financeiro. Registre também a
   rejeição da operação com uma sessão da outra empresa.
3. Despache o pedido aceito no módulo Expedição. Repita a confirmação para
   conferir que a movimentação de estoque ocorreu uma única vez. Execute o
   cancelamento de um pedido reservado antes do despacho e a devolução em um
   pedido já despachado, em cenários independentes. Confira a liberação ou
   reversão correspondente e o histórico.
4. Confirme o pagamento no ambiente de teste e confira o título, o valor
   liquidado e as taxas por canal. Reenvie o evento de liquidação e confirme
   uma única baixa. Registre o ajuste financeiro aplicável na devolução.

No recibo, inclua empresa, SKU, saldos por etapa, identificadores de pedido,
reserva, despacho e título, horário, revisão servida e resultado de cada
cenário. Se o site, marketplace ou pagamento não estiver disponível, registre
o canal faltante e preserve o resultado parcial.

O módulo existente de Expedição passou em seis testes com PGlite, cobrindo
isolamento e RBAC, numeração concorrente, despacho repetido, devolução e
reversão em falhas. Esses testes são evidência do módulo Expedicao. A
concorrência pela última unidade entre canais exige o ensaio acima.

No Site CPA, catálogo e checkout usam a mesma regra de disponibilidade.
Quando o saldo líquido e a disponibilidade informada coexistem, prevalece
o menor valor. Assim, um campo de disponibilidade desatualizado não permite
criar pedido acima do estoque líquido. Esta verificação é anterior à
persistência do pedido. A reserva concorrente na aprovação continua sendo
um cenário de aceite separado.

O teste PostgreSQL persistente de Expedição inclui dois pedidos distintos
disputando a última unidade do mesmo produto. O aceite automatizado exige
um despacho bem-sucedido, saldo final zero, erro explícito de estoque para o
outro despacho e ausência de movimento ou evento de pedido na operação
rejeitada. Essa prova cobre a baixa transacional no despacho. O comportamento
da reserva na aprovação pelos canais externos segue no ensaio conectado.
