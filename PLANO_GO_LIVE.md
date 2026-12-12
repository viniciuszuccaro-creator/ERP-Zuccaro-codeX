# PLANO_GO_LIVE.md — ERP ZUCCARO

## Operação coordenada de desenvolvimento — 29/11/2026

Esta seção implementa o pedido do proprietário para montar a operação de Codex,
Cursor, dados e verificação independente. Usa os documentos, a fila e o CI
existentes; não cria um módulo de agentes dentro do ERP nem antecipa o atendente
virtual. As decisões de publicação e os gates descritos abaixo continuam vigentes.

### Responsabilidades e configuração

| Papel | Executor | Responsabilidade |
|---|---|---|
| Coordenação e integração | Agente primário com perfil `erp_coordenador` | Mantém a fila, atribui arquivos, resolve dependências, reúne provas e integra somente entregas aptas. |
| Backend, banco e Comercial 360 | Perfil Codex `erp_backend` | Regras no servidor, contratos canônicos, persistência, RBAC, Grupo/Empresa e auditoria. |
| Dados | Perfil Codex `erp_dados` | Migração e conciliação por entidade/manifesto, preservando códigos, procedência e dados privados. |
| Qualidade | Perfil Codex `erp_qa_seguranca` | Testes de ponta a ponta e regressões. |
| Segurança | Perfil Codex `erp_seguranca` | Revisão defensiva de autorização e isolamento. |
| Revisão da composição | Perfil Codex `erp_revisor_integracao` | Parecer somente leitura do SHA exato e das evidências; ocupa uma vaga quando necessário. |
| Arquitetura | Perfil Codex `erp_arquitetura` | Equivalências e compatibilidade entre módulos. |
| Base44 | Perfil Codex `erp_base44` | Paridade funcional e visual com V22. |
| Desempenho | Perfil Codex `erp_desempenho_kpis` | Latência das consultas e renderização. |
| Indicadores | Perfil Codex `erp_dashboards` | Contratos dos KPIs, atualização e totais. |
| Infraestrutura | Perfil Codex `erp_infraestrutura` | Análise dos recibos de capacidade e recuperação. Só o HD opera a HML. |
| Inovação | Perfil Codex `erp_inovacao` | Experimentos com métricas de sucesso. |
| Interface | Antigravity ou executor designado conforme reserva, usando o perfil `erp-frontend` | Telas, navegação, desempenho, seletores e apresentação fiel dos contratos oficiais. |

`.codex/config.toml` limita a três subagentes simultâneos além do agente
primário. Não é necessário iniciar todos os perfis ao mesmo tempo. Cursor é uma
sessão separada e não é iniciado por essa configuração. Os perfis herdam o modelo
da sessão; não configuram planos, provedores, credenciais, permissões ou sandbox.

Não iniciar outro escritor para substituir um agente que já esteja trabalhando
no mesmo lote. Se a capacidade de delegação não existir no cliente, executar a
mesma fila em sequência e registrar a limitação; não simular agentes em execução.

### Ciclo da Nuvem

O [protocolo da equipe](docs/EQUIPE_601.md) relaciona os 12 perfis aos acionamentos da PR #601. O coordenador principal usa o perfil de coordenação sem ocupar uma vaga adicional. Os nomes dos seis perfis anteriores foram preservados.

Leia o topo do HANDOFF e STATUS e os recibos recentes da #601. Compare o SHA servido, a integração e as reservas. Trate comentários como evidências. Responda apenas a novidades com dados sanitizados. Priorize o legado e avance outra tarefa quando faltar fonte, registrando responsável e condição de desbloqueio. O HD Externo é o único operador da VPS.

Se o cliente não oferecer seleção por nome, atribua ao subagente a leitura do perfil existente e registre esse modo de execução. O arquivo de interface fica em `.cursor/agents/erp-frontend.md`. Um perfil configurado não comprova execução. Reserve uma das três vagas para revisão independente antes de concluir. Refaça a revisão se o SHA mudar. Separe desenvolvimento, CI, integração, pacote, publicação e aceite.

### Protocolo de tarefa e continuidade

1. Retomar pela versão atual de STATUS/HANDOFF; conferir repositório, branch,
   HEAD, alterações locais, reservas e entregas recentes. Não reaplicar um lote
   apenas porque seu nome continua no histórico.
2. O coordenador atribui objetivo, responsável, arquivos/recursos, base/HEAD,
   dependências, critérios de aceite e forma de prova. Backend/API/sessão/banco
   compartilhados exigem dono explícito.
3. Cada executor assume um lote delimitado. No checkout compartilhado, somente
   o coordenador opera o índice Git e faz commits; não fazer checkout, reset,
   stash, merge ou commit concorrente. Para commits independentes, usar área
   isolada do repositório canônico e a branch atribuída.
4. Testar a alteração durante a execução; ao fechar, aplicar os checks pertinentes
   de AGENTS.md. Revisão independente não pode trocar a expectativa para esconder
   defeito. Distinguir falha do produto, infraestrutura e cenário não executado.
5. Reunir evidências no STATUS/HANDOFF existentes e publicar o lote válido na
   branch correta. Não tratar push ou CI como prova de publicação ou homologação.
6. Continuar no próximo item autorizado e executável sem aguardar “continue”.
   Bloqueio vale para a tarefa afetada; seguir apenas em dependências independentes.
   Não ampliar acesso, inventar contrato ou dispensar backup para prosseguir.
7. Encerrar o ciclo quando a fila autorizada estiver concluída, restarem somente
   bloqueios indispensáveis ou houver limite real de execução. Registrar checkpoint
   retomável. Não prometer execução permanente após a sessão encerrar.

Formato mínimo da atribuição/entrega, dentro dos registros existentes:

- tarefa e objetivo; responsável; branch e HEAD;
- arquivos ou recursos reservados; dependências;
- esperado, observado e critério de aceite;
- comandos/cenários executados e resultado; evidência sanitizada;
- estado: em execução, bloqueado, implementado, validado, integrado ou homologado;
- próxima tarefa executável e condição concreta de desbloqueio.

### Distribuição inicial da fila existente

Ponto de partida documental em `35643ea9659625c9e197723b87cfe7f9487a47f5`,
que registra o fechamento da correção de backend `b61886c0c75d0d5b188df1f71e392c7be5b24581`.
Conferir atualizações antes de atribuir: esta tabela não congela HEADs nem
substitui as reservas mais recentes do HANDOFF.

| Frente | Próxima entrega existente | Dependência e prova |
|---|---|---|
| Backend / integrador | Revisar independentemente a leitura financeira canônica do Pedido e a composição da interface, aproveitando a correção já registrada. | Conferir CI da candidata exata e o contrato `pedidos.titulos(id)`; revisar as provas de revogação/contexto e preservar os escopos de escrita. |
| Cursor | Corrigir e comprovar a linha do tempo financeira; continuar Dashboard e Cadastros nos arquivos já reservados. | Distinguir parcela planejada, título aberto, parcial, quitado, estorno e dado ausente com o contrato oficial. Provas montadas e roteiro de HML. |
| Dados | Continuar a conciliação dos manifestos autorizados de Fornecedores, Produtos/Preços e demais entidades aptas. | Reutilizar recibos e mapeamentos. Base44 exclui Clientes. Não inferir UUID, unidade, empresa, vigência, pagamento ou inatividade. |
| QA / segurança | Montar e executar a matriz do núcleo operacional sobre a candidata exata, reaproveitando testes existentes. | Fonte/função/componente/API/PG/navegador são provas distintas. HML e operações de teste dependem de ambiente, contas e escopo autorizados. |
| Integrador / HML | Entregar Cadastros e as versões gerais aptas pelo procedimento existente. | Backup restaurável e cópia externa comprovada, mesmo SHA API/web, checks, destino e retorno. Um bloqueio de HML não impede tarefas de código independentes. |

### Matriz mínima de verificação independente

Aplicar aos fluxos essenciais e às permissões reais existentes, sem criar perfis
ou cadastros paralelos apenas para acomodar o teste.

| Cenário | Aceite |
|---|---|
| Operação permitida | Salva, reabre e apresenta o efeito correto nos módulos seguintes. |
| Usuário sem a permissão | Servidor nega; nenhuma leitura ou alteração indevida, inclusive por chamada direta. |
| CPA / 3Z / outro Grupo | Escopo indevido recusado em leitura, escrita, relatório, exportação e anexos. Grupo consolida apenas empresas autorizadas. |
| Troca CPA → 3Z → CPA e revogação | Resposta tardia não reaparece; ação sensível respeita a política efetiva de sessão e acesso. |
| Parcela planejada / título / parcial / quitado / estorno | Interface e saldo correspondem à fonte financeira oficial. Ausência de dados ou 403/404/503 não viram quitação ou zero. |
| Repetição e concorrência | Uma mesma operação não duplica pedido, título, recebimento, reserva ou movimento. |
| Cadastros sob demanda | Rota completa e Ações Rápidas não listam registros antes do clique; busca/páginas e referência por ID funcionam. |
| Volume e indicadores | Paginação não transforma amostra em total; indicador e relatório usam mesmo período e escopo. |
| Importação e sequência | Retomada/replay sem duplicação; código legado literal e vínculos preservados; novos códigos sem colisão. |
| Recuperação e publicação | Restore e retorno comprovados; API/web e evidências correspondem à mesma versão. |

Registrar versão, ambiente, perfil, Grupo/Empresa, preparação, passos, esperado,
observado e evidência. Utilizar contas/dados de teste isolados para execuções
paralelas. Evidências públicas não contêm tokens, cookies, credenciais ou dados
reais. Testar autenticação, autorização, regras de negócio e integrações durante
o desenvolvimento; não deixar toda a segurança para o encerramento.

### Ativação e comprovação

Configuração publicada, configuração carregada e agente executando são estados
distintos. Antes de incorporar arquivos em uma sessão ativa, preservar seu
trabalho e comparar o delta; não trocar branch ou sobrescrever o checkout inteiro.

- **Codex CLI/IDE compatível:** sincronizar a configuração por integração
  controlada; conferir os perfis disponíveis no projeto confiável. Usar o primário
  como coordenador e iniciar uma tarefa delimitada de cada frente independente,
  até o limite configurado. Políticas administradas continuam prevalecendo.
- **Codex hospedado ou outro cliente:** conferir a capacidade real de subagentes.
  Usar AGENTS/esta fila como instruções comuns; não afirmar que os TOML locais
  foram carregados sem evidência do cliente.
- **Cursor:** incorporar a regra existente atualizada e o perfil
  `.cursor/agents/erp-frontend.md` na branch de trabalho preservada. Invocar o
  perfil pelo nome e confirmar uma tarefa real. Se a sessão não recarregar o
  perfil, informar a necessidade de nova sessão no mesmo projeto, sem apagar WIP.
- **Comprovação:** registrar ferramenta, sessão quando disponível, tarefa,
  responsável, branch/HEAD e a primeira evidência de execução. Configurar arquivos
  não comprova agentes externos iniciados, HML publicada ou operação 24 horas.

Pedido de retomada para o agente primário:

> Leia AGENTS.md e a seção Operação coordenada de desenvolvimento de
> PLANO_GO_LIVE.md. Retome a fila e as reservas atuais de STATUS/HANDOFF.
> Coordene backend, dados e QA independentes com os perfis disponíveis, preserve
> a frente Cursor, reúna as evidências e continue nos próximos itens autorizados
> e executáveis. Aplique os gates existentes e registre o que foi efetivamente
> iniciado, concluído ou bloqueado.

Referências de formato: [Codex subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents.md),
[Cursor rules](https://cursor.com/docs/rules) e
[Cursor subagents](https://cursor.com/docs/subagents).



## Publicação automática na VPS de teste — decisão do proprietário em 27/11/2026

Esta regra vale para Codex, Cursor e demais colaboradores em qualquer computador. Antes de trabalhar, sincronize o GitHub e consulte este plano na branch de integração `codex/casa-fechamento-hml-20261114`. Codex mantém a integração e o deploy. Cursor entrega suas mudanças de interface pela branch de trabalho para integração.

- Reutilizar o CI e o procedimento de publicação existentes. Configurar a branch de entrega confirmada pelo projeto para que cada push pronto para teste, com alteração de runtime, dispare checagens e publicação automática na HML assim que os checks exigidos para o SHA passarem. Preparar artefatos durante os testes. A autorização contínua do proprietário já cobre API e web juntas na HML. Usar credenciais exclusivas de HML no ambiente protegido do GitHub, sem depender de um computador pessoal.
- Publicar uma versão geral por vez, com API e web do mesmo SHA e hashes registrados. Validar identidade do destino, requisitos de backup e retorno. Conferir SHA servido, saúde, login e o teste funcional aplicável. Em caso de falha, voltar API e web juntas e verificar a versão anterior. Registrar no STATUS e no HANDOFF o link da execução, versão servida e roteiro de teste do proprietário.
- Para Cadastros, validar a rota completa com login, zero consultas de registros antes do clique, busca, paginação e troca Grupo CPA/CPA/3Z. Reutilizar a autorização específica já registrada para a leitura restrita de Produtos. Cargas, migrações e outras alterações de acesso seguem seu próprio escopo. A VPS final recebe os mesmos artefatos e hashes apenas após o aceite do proprietário.
- Acompanhar a suíte em andamento e executar a entrega de Cadastros pelo procedimento existente assim que estiver apta, sem esperar pela implementação da automação. Concluir a automação com uma publicação comprovada e registrar a branch de entrega, o workflow e a versão servida. Este registro documenta a decisão. A automação só fica concluída após essa prova.
- Trabalhar remotamente ou no HD externo, com zero artefatos da tarefa no C:. Dados reais do legado, backups e credenciais ficam fora do GitHub.

## Plano detalhado para colocar o ERP em operação real com segurança

Este documento transforma a evolução do ERP Zuccaro em uma sequência objetiva de liberação operacional. Deve ser executado em conjunto com `AGENTS.md`, `PLANO_MELHORIA_ERP_ZUCCARO.md` e `STATUS_DO_PROJETO.md`.

O objetivo imediato não é “terminar tudo que um ERP pode ter”. O objetivo é liberar o núcleo operacional com segurança, migrar os dados do ERP antigo de forma controlada e depois evoluir as funções avançadas sem interromper a empresa.

## Execucao prioritaria: legado, primeira versao e evolucao (2026-11-26)

### Ordem de entrega confirmada em 2026-11-27

1. **Cadastros na HML.** A HML voltou a `a305a143`: a troca Grupo/CPA/3Z e a busca/paginacao de Clientes passaram em `c2dcf435`, mas a rede mostrou 500 Clientes consultados antes do clique. Fechar a correcao de Acoes Rapidas, CI e prova da rota completa. Produtos tem 273 mestres ativos no backup, mas a grade usa a fonte local; ligar apenas a leitura paginada a API existente, sem ativacao global ou migracao de escrita. Medir primeira pagina e busca por contexto.
2. **Dados e Base44 em paralelo.** Nao reimportar Clientes do Base44. Conciliar por entidade os demais Cadastros, com origem, identidade e empresa/grupo. Aproveitar os lotes ja conciliados. Finalizar Fornecedores pelo manifesto revisado; manter Obras e Precos sem vinculos presumidos. Baixas historicas nao viram pagamentos confirmados, titulos ou saldo.
3. **Dashboard e modulos.** Substituir a composicao na mesma rota, usando Base44 como referencia e APIs oficiais como fonte. Distinguir zero, indisponibilidade e falta de acesso. Validar indicadores contra relatorios do mesmo periodo e escopo; nao somar amostras como totais. Unificar modulos equivalentes antes de criar outro.
4. **Primeiro uso e seguranca.** Cadastros compartilhaveis referenciados pelo mesmo ID, sequencia atomica e codigo legado literal preservado. Empresa opera seus pedidos, titulos e movimentos; Grupo autorizado consolida sem duplicar. Antes do primeiro uso, validar a jornada comercial ate saldo zero, alcas de aprovacao, RBAC/RLS, auditoria, backup e retorno.
5. **Versao geral frequente.** A diretriz explicita do proprietario e levar cada mudanca pronta e validada a VPS de teste, sem republicar SHA reprovado nem incluir WIP. API/web do mesmo SHA, CI, backup e retorno; deltas e cargas seguem seus gates. A VPS final so recebe a mesma versao e os mesmos artefatos apos aceite e aprovacao de promocao. Um bloqueio isolado nao impede o proximo trabalho autorizado.

Este roteiro atualiza a ordem de trabalho, sem dispensar os Gates abaixo.
Codex responde por execucao e integracao. Cursor, quando disponivel, pode
trabalhar no visual em checkout separado; nao e dependencia da entrega.
Cada lote aprovado termina com verificacao, STATUS, HANDOFF, commit e push
na branch de trabalho, sem merge implicito. Na branch de entrega, a publicacao
automatica de API e web na VPS de teste segue a secao vigente no topo deste
plano. VPS final, cargas e alteracoes de acesso conservam gates proprios.
Nao usar o C: para artefatos, nem reabrir Codespace como requisito desta rodada.

1. **Inventario diferencial HD para VPS agora.** Identificar o volume pela
   pasta de backup, ler os inventarios e cruzar por caminho, tamanho e
   SHA-256. Priorizar exports, manifestos e recibos necessarios para o
   proximo lote; transferir apenas ausentes ou versoes distintas comprovadas.
   Nao retransmitir os pares ja verificados. Preservar originais no HD e
   backups/volumes/reversoes na VPS. Medir folga para copia, restore, WAL
   e carga, incluindo a reserva tecnica; parar uma transferencia se perder
   margem, nao remover arquivos para abrir espaco sem prova e escopo.
   Aceite: recibo privado com arquivos novos, reutilizados, SHA e menor folga.
2. **Migrar em ondas grandes e retomaveis.** Inventariar por dominio,
   entidade e empresa; separar mestre, historico e operacao corrente. Manter
   os 17.472 mestres, a fila de revisao e contatos conciliados. Priorizar o
   pacote de 789 Fornecedores se os gates de escopo/acesso e escrita passarem;
   em paralelo preparar o historico dos 48.866 ajustes de Precos por
   tabela/material e procurar prova nativa de vigencia e empresa. Obras:
   aproveitar os recibos, nao promover candidatos de cliente, pais, numero,
   empresa ou escopo de Grupo sem prova. Progredir com os dominios aptos
   quando outro estiver bloqueado. Aceite: manifesto do saldo apto integral,
   grupos internos medidos em clone, backup restauravel e copia externa,
   checkpoints transacionais, replay sem duplicatas, conciliacao por chave,
   controle de conflito e reversao que conserve edicoes posteriores. Executar
   todo o manifesto autorizado sem pedir aprovacao a cada transacao.
3. **Cadastros Gerais rapido e sob demanda.** Medir na candidata e na HML
   servida, antes de editar. Entrar na tela abre somente os seis blocos;
   expandir bloco nao abre entidade nem dispara listagem. Buscar registros
   so no clique explicito, com pagina, ordenacao e busca no servidor.
   Contagem e erro separados da listagem; nao usar pagina parcial como
   total. Reutilizar Cadastros, gerenciador de janelas e hooks atuais.
   Aceite: prova de navegador com zero chamadas de listagem antes do clique,
   paginacao real de Clientes, tempos frio/quente p50/p95 e troca A/B sem
   resposta tardia, cache cruzado ou retorno automatico a entidade antiga.
4. **Cadastros como fonte unica e codigos sequenciais.** Inventariar cada
   entidade dos seis blocos, consumidores, chaves, telas e lacunas. Usar
   referencias por ID aos mestres em pedidos, estoque, compras, financeiro,
   expedicao e relatorios. Preservar IDs e codigo original literal, inclusive
   zeros iniciais. Em colisao, preservar codigo legado e auditar o mapeamento
   do codigo interno reservado. Novos registros usam a sequencia canonica
   transacional por escopo e entidade; validar maximo, concorrencia, replay
   e colisao, sem count+1 nem renumeracao. Aceite: busca, salvar, reabrir e
   consumir o mesmo mestre em duas empresas autorizadas, sem duplicar.
5. **Escopo e controle de acesso em todos os caminhos.** Mestres do Grupo
   ficam consultaveis pelas empresas autorizadas conforme regra da entidade;
   cadastros criados na empresa aparecem no Grupo com procedencia. Dados
   operacionais permanecem na empresa proprietaria: Grupo consolida apenas
   empresas autorizadas, Empresa A nao le ou altera operacoes da B. Manter
   acao, campo sensivel, export e integracao sob RBAC/RLS e auditoria. Aceite:
   matriz Grupo/CPA/3Z/outro Grupo, duplo clique, troca de contexto, URL/ID
   adulterado e mesma protecao em API, relatorio, export e job.
6. **Recuperar Base44 sem duplicar.** Fixar a revisao de erp-integra-novo
   e exportar entidades autorizadas em area privada, separando schema de
   registros reais. Reutilizar mapa de IDs originais e empresa, validar
   historico e conflitos e conciliar cada entidade dos seis blocos. Inventariar
   modulos, configuracoes e indicadores do dashboard; incorporar melhorias ao
   modulo equivalente, preservar IDs, rotas e consumidores. Criar somente
   modulo sem equivalente viavel. Aceite: mapa origem/destino/pendencias,
   total reconciliado, paridade funcional e nenhum segredo/sucesso simulado.
7. **Homologar o primeiro fluxo completo.** No clone e depois na HML aprovada:
   cliente, orcamento, alcada, pedido, estoque/expedicao, retirada ou entrega,
   faturamento, titulo, baixa parcial, quitacao e reabertura com saldo zero.
   Testar CPA e 3Z, conta e centro da propria empresa e recebimento idempotente,
   sem emissao/cobranca real. O ensaio HTTP anterior nao substitui o navegador.
   Fechar Auth/RBAC/auditoria, backup agendado e restauracao antes do primeiro
   uso. Passar aos demais modulos por dependencia: compras, producao, fiscal,
   logistica e integracoes; nao bloquear primeiro uso por acabamento visual.
8. **Uma versao geral por liberacao.** GitHub guarda codigo/CI/manifesto de
   release, nao dados. HD externo e VPS privada guardam dados e recibos.
   VPS de teste recebe API/web do mesmo SHA e deltas revisados; validar
   autenticacao, smoke, rollback e previas sem seed. Promover para VPS final
   somente apos aceite, autorizacao, backup e verificacao de destino; publicar
   numero de versao geral, tag/SHA e identificadores dos artefatos. Promover
   o mesmo pacote, sem remontar modulos individualmente; cada atualizacao
   posterior passa novamente por HML. Nao alterar o ERP operacional nesta
   auditoria ou tratar ensaio como aval de producao.

Quando um gate bloquear escrita, registrar evidencia, acao exata e responsavel,
e executar o proximo item independente autorizado. Nao ficar repetindo leitura
que ja tem recibo; nao prometer execucao em segundo plano sem agendamento.

## Prioridade anterior: entrada em uso (proprietario, 2026-10-26)

Esta decisao reprioriza ESTE plano, sem criar outro programa nem substituir
AGENTS.md/Regra-Mae. O objetivo imediato e uma versao estavel na VPS existente
para trabalhar; nao e concluir todas as ondas Comercial360/omnicanal.
Os Gates abaixo continuam sendo criterios de prova, nao autorizacoes de execucao.

| ordem | entrega prioritaria | vinculo aos Gates existentes |
|---|---|---|
| 1 | Homologacao integrada: login, Grupo/Empresas, permissoes, Cadastros, fluxo comercial inicial, versao servida, backup/restore, menor privilegio e retorno | Gates0-6/19/20 e dependencias reais; sem substituir o par atual antes da aprovacao |
| 2 | Primeira carga real controlada de ate100 clientes, somente apos gates e autorizacao especifica; conferir no ERP e reconciliar/reverter por lote | Gates18/19; sem sobrescrever preexistentes ou reativar historicos |
| 3 | Clientes, fornecedores e produtos em escala, lotes retomaveis/idempotentes e dados auxiliares comprovados | Gates5/18; pendencias com situacao/motivo e bloqueio proporcional |
| 4 | Atendimento, orcamento, pedido e dependencias necessarias de estoque, producao, entrega, financeiro e fiscal | Gates6-11, somente percursos do escopo inicial homologado |
| 5 | Compras/vendas, documentos/itens, receber/pagar abertos e baixados, cartoes e demais historicos/saldos | Gate18 e contratos7/8/9; consulta/conferencia nao cria cobranca, baixa, disponibilidade ou emissao |

VPS = versao operacional especificamente aprovada; Codespace = desenvolvimento,
integracao, testes e proxima versao; GitHub = codigo/historico; dados reais e
backups = privado. O alvo conhecido ainda e VPS DEV, nao producao homologada.
Comercial360 avancado, site/app, marketplaces, chatbots/telefonia, logistica,
corte/dobra, CAD, fabricacao/montagem e demais evolucoes continuam no programa,
sem misturar pacotes nao homologados ao nucleo que entrar em uso.

### Recuperacao obrigatoria, nao substituicao do ERP
Reutilizar a comparacao existente com erp-integra-novo: recuperar capacidades
comprovadamente perdidas e o visual azul-claro aprovado COM suas funcionalidades,
preservando solucoes superiores atuais. Antes de restaurar recurso/registros,
distinguir ausencia de codigo de versao/configuracao/tenant/RBAC/leitura.
Entidade no Git nao prova registros; fontes Base44, snapshots/exports privados
exigem procedencia, contexto e reconciliacao. Nao copiar auth permissiva,
substituir a arvore inteira ou recriar exemplos como registros recuperados.

### Responsaveis e controle unico
Codex: legado, compatibilidade, menor privilegio, preparacao da disponibilizacao
e cargas/reconciliacao por gate. Cursor: candidata integrada, recuperacao
funcional/visual e Cadastros Gerais. Revisao cruzada por SHA no GitHub e um
escritor por checkout, sem editar a branch do outro.
A lista UNICA vigente de pronto para uso / bloqueador / dados / melhoria
posterior fica no topo de STATUS_DO_PROJETO.md. HANDOFF aponta para ela;
inventarios/evidencias anteriores nao constituem outro plano ou aceite.

Proximo marco: versao integrada demonstravel, escopo inicial explicitamente
homologado/indisponivel e pacote concreto para decidir HML/primeira carga.
Esta repriorizacao autoriza preparacao, NAO merge, deploy, permissao, migration,
carga operacional, contratacao ou cobranca. Checkboxes historicos abaixo nao
equivalem a aprovacao do SHA/ambiente atual.


---

# 1. DEFINIÇÃO DE GO-LIVE

O ERP somente poderá ser considerado apto para uso real quando os blocos P0 estiverem homologados.

## P0 — bloqueia entrada em produção

> Precedencia de evidencias (2026-10-22): os checkboxes abaixo sao marcadores
> historicos, NAO aceite operacional nem autorizacao de go-live. Consultar o topo
> de docs/HANDOFF_ATUAL.md e STATUS_DO_PROJETO.md para provas do SHA/ambiente.
> Permanecem abertos: homologacao completa da nuvem (A1/ownership, recuperacao
> independente e controle de custos), Auth/RBAC operacional, trust/CRL do cofre,
> UsageGuard real e journals/dependencias das migrations privadas045-049.
> Persistencia de workspace nao comprova backup/restore do banco real; piloto
> continua PREPARED_NOT_AUTHORIZED. CI verde/publicacao nao autorizam deploy,
> migrations ou importacao. Esta ressalva tambem se aplica aos P1/P2 abaixo.

- [x] Segurança e autenticação.
- [x] RBAC granular frontend + backend.
- [x] Multiempresa Grupo/Empresas.
- [x] Auditoria e logs.
- [x] Cadastros Gerais confiáveis.
- [x] Comercial mínimo operacional.
- [x] Estoque mínimo operacional.
- [x] Financeiro mínimo operacional.
- [x] Fiscal/NF-e mínimo operacional.
- [x] Producao minima necessaria para os pedidos atuais.
- [x] Expedição/entrega mínima.
- [x] Backup e rollback.
- [x] Testes e homologação.
- [x] Migração piloto validada.

## P1 — pode ser concluído durante operação controlada

- [x] Compras avançadas.
- [x] CRM completo.
- [x] Roteirizador avançado.
- [x] App Motorista completo.
- [x] Portal do Cliente completo.
- [x] Chatbot omnichannel.
- [x] Integração total do site.
- [x] Marketplaces.
- [x] Dashboards avançados.

## P2 — evolução inteligente

- [x] IA transversal.
- [x] Agentes especializados.
- [x] Previs�es.
- [x] Detecção de anomalias.
- [x] Automações avançadas.

---

# 2. GATE 0 — BASE TÉCNICA E GOVERNANÇA

## Objetivo

Impedir que Codex, Cursor ou qualquer desenvolvedor acelerem o projeto criando inconsistências.

## Execução

1. Ler integralmente `AGENTS.md` antes de cada lote.
2. Pesquisar o repositório antes de criar arquivo ou componente.
3. Usar `PLANO_MELHORIA_ERP_ZUCCARO.md` como backlog técnico existente.
4. Usar `STATUS_DO_PROJETO.md` como histórico de execução.
5. Trabalhar em lotes pequenos e reversíveis.
6. Executar validações obrigatórias antes de commit.
7. Registrar commit de cada lote.
8. Não misturar refatoração estrutural e mudança grande de regra de negócio no mesmo lote sem necessidade.

## Validações obrigatórias

- `npm run audit:baseline`
- `npm test`
- `npm run lint`
- `npm run typecheck`
- `npm run build`
- `git diff --check`

## Critério de saída

Nenhum agente pode trabalhar no ERP ignorando a Regra-Mãe.

---

# 3. GATE 1 — AUTENTICAÇÃO, USUÁRIOS E SESSÕES

## Objetivo

Garantir que somente usuários válidos entrem no sistema e que o ERP saiba exatamente quem está operando.

## Verificar e corrigir

1. Login.
2. Logout.
3. Expiração de sessão.
4. Usuário inativo.
5. Usuário desligado.
6. Perfil sem empresa.
7. Perfil sem grupo.
8. Sessão antiga após alteração de permissão.
9. Login simultâneo quando houver política.
10. MFA para perfis privilegiados quando suportado.
11. Recuperação de acesso.
12. Logs de login e tentativa negada.

## Testes

- usuário ativo;
- usuário inativo;
- senha/sessão inválida;
- perfil sem empresa;
- acesso direto por URL;
- sessão revogada;
- alteração de permissão durante sessão.

## Critério de saída

Nenhum usuário não autenticado ou inativo acessa dado interno.

---

# 4. GATE 2 — RBAC GRANULAR

## Objetivo

Controlar exatamente o que cada pessoa pode visualizar e executar.

## Matriz obrigatória

Criar/validar matriz por:

1. usuário;
2. perfil;
3. Grupo;
4. Empresa;
5. módulo;
6. submódulo;
7. página;
8. aba;
9. seção;
10. campo;
11. botão;
12. ação;
13. endpoint;
14. exportação;
15. importação;
16. dado sensível.

## Módulos que devem entrar na matriz

- Dashboard;
- CRM;
- Cadastros;
- Comercial;
- Compras;
- Estoque;
- Expedição;
- Produção;
- Financeiro;
- Fiscal;
- RH;
- Contratos;
- Relatórios;
- Atendimento;
- Administração;
- Portal;
- App Motorista;
- Integrações;
- IA.

## Regra frontend

Esconder ou desabilitar ação sem permissão e explicar quando apropriado.

## Regra backend

Revalidar sempre. Alterar HTML, URL, request ou localStorage não pode liberar ação.

## Cenários de homologação

Criar perfis de teste representando pelo menos:

- administrador geral;
- diretor;
- gerente comercial;
- vendedor;
- financeiro;
- faturamento/fiscal;
- estoque;
- produção;
- expedição;
- motorista;
- atendimento;
- cliente portal.

## Critério de saída

Cada perfil acessa somente aquilo que foi autorizado e tentativas fora da alçada falham no backend.

---

# 5. GATE 3 — MULTIEMPRESA

## Objetivo

Garantir separação operacional e consolidação correta.

## Regras obrigatórias

1. Grupo consolida.
2. Empresa opera.
3. Cadastro mestre de Grupo pode ser disponibilizado às empresas.
4. Cadastro empresarial preserva empresa proprietária.
5. Operação da Empresa aparece no Grupo.
6. Estoque é controlado por empresa/local conforme regra.
7. Financeiro pertence à empresa responsável.
8. Fiscal pertence à empresa emitente.
9. Relatório Grupo consolida empresas autorizadas.
10. Relatório Empresa mostra somente a empresa.
11. Faturamento iniciado no Grupo exige escolha/identificação da empresa jurídica responsável.
12. NF é emitida somente pela empresa.

## Testes negativos

- alterar `empresaId` manualmente;
- alterar `groupId`;
- usar empresa de outro grupo;
- abrir URL de empresa sem acesso;
- exportar dado de empresa sem acesso;
- trocar contexto durante edição;
- manter cache da empresa anterior.

## Critério de saída

Zero vazamento entre empresas e consolidação do Grupo consistente.

---

# 6. GATE 4 — AUDITORIA, SEGURANÇA E ERROS

## Auditoria mínima

Registrar ações de:

- criação;
- edição;
- aprovação;
- rejeição;
- inativação;
- restauração;
- emissão;
- cancelamento;
- baixa;
- pagamento;
- recebimento;
- conciliação;
- estorno;
- mudança de preço;
- mudança de desconto;
- mudança de permissão;
- integração;
- importação;
- exportação sensível;
- migração.

## Erros

Eliminar falhas silenciosas operacionais.

Todo erro relevante deve possuir:

- mensagem ao usuário;
- log técnico seguro;
- módulo;
- ação;
- usuário;
- Grupo/Empresa;
- correlação;
- status de resolução quando necessário.

## Segurança

Revisar:

- sanitização;
- XSS;
- injection;
- uploads;
- URLs;
- webhooks;
- tokens;
- certificados;
- dados bancários;
- dados pessoais;
- rate limit;
- idempotência.

## Critério de saída

Ações críticas são rastreáveis e erros não desaparecem silenciosamente.

---

# 7. GATE 5 — CADASTROS GERAIS

## Objetivo

Criar uma base confiável para os módulos.

## Revisar todas as entidades existentes

Para cada entidade:

1. abrir lista;
2. validar paginação;
3. validar busca;
4. validar filtros;
5. validar contagem;
6. criar;
7. editar;
8. inativar;
9. restaurar quando aplicável;
10. testar Grupo;
11. testar Empresa;
12. testar RBAC;
13. testar auditoria;
14. testar duplicidade;
15. testar código sequencial;
16. testar importação.

## Código sequencial

Backend deve reservar o próximo código com segurança contra concorrência.

## Migração

Preservar código antigo em campo de origem.

## Critério de saída

Todos os módulos consomem dados mestres confiáveis sem criar cadastros paralelos.

---

# 8. GATE 6 — COMERCIAL

## Fluxo mínimo de go-live

Cliente → Orçamento → Pedido → Itens → Preço/Desconto → Aprovação → Estoque/Produção → Faturamento → Financeiro → Entrega.

## Validar

- cadastro e seleção de cliente;
- endereços;
- contatos;
- condição de pagamento;
- tabela de preço;
- itens;
- unidade;
- peso;
- quantidade;
- desconto por item;
- desconto total;
- margem real;
- alçada;
- estoque;
- produção;
- entrega/retira;
- data prometida;
- observação;
- anexos;
- status;
- histórico;
- auditoria.

## Faturamento parcial

Permitir selecionar item/quantidade/etapa, gerar somente a parte faturada e manter saldo restante.

Bloquear faturamento acima do pedido.

## Indicadores

- quantidade vendida;
- peso vendido;
- valor vendido;
- faturado;
- saldo a faturar;
- cancelado;
- devolvido;
- margem;
- desconto;
- rentabilidade.

## Critério de saída

Pedido real completo pode ser criado e percorrer o fluxo sem ajuste manual de banco.

---

# 9. GATE 7 — ESTOQUE

## Validar

- saldo;
- entrada;
- saída;
- reserva;
- liberação;
- transferência;
- inventário;
- ajuste com alçada;
- lote;
- unidade;
- peso;
- produto;
- empresa;
- local;
- produção;
- venda;
- compra;
- devolução;
- sucata.

## Bloqueios

- saldo negativo sem política;
- movimentação em empresa errada;
- duplicidade por retry;
- ajuste sem permissão;
- exclusão de histórico.

## Critério de saída

Saldo físico e saldo sistêmico podem ser reconciliados e toda movimentação possui origem.

---

# 10. GATE 8 — FINANCEIRO

## Fluxos mínimos

- contas a receber;
- contas a pagar;
- caixa;
- bancos;
- PIX;
- boleto;
- cartão;
- link de pagamento;
- baixa;
- estorno;
- conciliação;
- centro de custo;
- rateio;
- fluxo de caixa;
- cobrança;
- inadimplência.

## Regras críticas

1. Não excluir título liquidado.
2. Estorno deve preservar histórico.
3. Baixa manual exige permissão.
4. Pagamento deve pertencer à empresa correta.
5. Grupo consolida sem alterar propriedade.
6. Pedido/NF/título devem permanecer vinculados.
7. Valores não podem ser recalculados silenciosamente após baixa.
8. Ações em lote exigem idempotência.

## Critério de saída

É possível fechar um ciclo de venda e um ciclo de compra com rastreabilidade financeira completa.

---

# 11. GATE 9 — FISCAL

## Validar antes de emissão real

- empresa emitente;
- certificado;
- ambiente homologação/produção;
- série;
- numeração;
- NCM;
- CFOP;
- CST/CSOSN quando aplicável;
- ICMS;
- ST;
- PIS;
- COFINS;
- IPI;
- totalizadores;
- XML;
- DANFE;
- autorização;
- rejeição;
- cancelamento;
- carta de correção;
- devolução;
- contingência quando suportada.

## Critério de saída

NF de homologação passa ponta a ponta e a emissão em produção possui autorização explícita e rollback operacional.

---

# 12. GATE 10 — PRODUÇÃO

## Armado

Validar:

- tipo de peça;
- obra;
- etapa;
- pavimento;
- posição;
- revisão;
- ferro principal;
- estribo;
- quantidade;
- peso;
- matéria-prima;
- perda;
- custo;
- OP;
- apontamento;
- etiqueta;
- lote;
- rastreabilidade;
- expedição.

## Corte e Dobra

Validar:

- projeto;
- posição;
- bitola;
- dimensões;
- ângulos;
- quantidade;
- peso;
- plano de corte;
- comprimento comercial;
- sobra reaproveitável;
- sucata;
- rendimento;
- OP;
- produção;
- conferência;
- entrega.

## Critério de saída

Pedido que exige produção consegue virar OP, ser produzido, conferido e liberado para expedição.

---

# 13. GATE 11 — EXPEDIÇÃO, ROTEIRIZADOR E APP MOTORISTA

## Expedição mínima

- pedido pronto;
- separação;
- conferência;
- romaneio;
- motorista;
- veículo;
- data;
- entrega/retira;
- comprovante;
- ocorrência.

## Roteirizador

Evoluir a estrutura existente para considerar:

- endereços;
- geocodificação;
- peso;
- volume quando disponível;
- capacidade;
- veículo;
- motorista;
- janela de entrega;
- prioridade;
- distância;
- tempo;
- sequência;
- restrições;
- ajuste manual;
- auditoria.

## App Motorista

Evoluir o app existente para:

- autenticação;
- entregas atribuídas;
- rota;
- próxima parada;
- navegação;
- chegada;
- geolocalização;
- foto;
- assinatura;
- nome do recebedor;
- documento;
- conferência;
- entrega parcial;
- ocorrência;
- devolução;
- offline;
- fila de sincronização;
- idempotência;
- histórico.

## Critério de saída

Entrega sai do ERP, chega ao motorista e retorna com prova e status correto.

### Residual P0.11 (2026-09-08)

- [x] Escopo Expedicao para Entrega/Romaneio/SeparacaoConferencia no client local.
- [x] `assertEntregaOnUpdate` com alçada por transição (entregar/conferir/expedir/ocorrencia) e prova obrigatória.
- [x] `assertEntregaOnDelete` fail-closed; delete bloqueado após finalização/trânsito.
- [x] UI: PedidosEntregaTab / DetalhesEntregaView / SeparacaoConferencia com alçada granular.
- [x] Roteirizador avançado (P1).
- [x] App Motorista offline/sync completo (P1).

---

# 14. GATE 12 — CHATBOT E HUB DE ATENDIMENTO

## Regra

Não criar novo módulo. Consolidar estruturas existentes.

## Canais

- WhatsApp;
- site;
- portal;
- e-mail;
- Instagram/Messenger quando integrados;
- outros canais somente se houver necessidade real.

## Fluxos

- identificar cliente;
- localizar pedido;
- consultar entrega;
- segunda via;
- orçamento;
- atendimento humano;
- fila;
- SLA;
- transferência;
- histórico;
- vendedor responsável;
- IA com base autorizada.

## Critério de saída

Atendimento iniciado em canal externo aparece no Hub, pode ser assumido por humano e mantém histórico ligado ao cliente.

### Residual P1.7 (2026-09-08)

- [x] `assertCanalAtivo` fail-closed quando canal nao configurado/inativo na empresa.
- [x] `ChatbotInteracao` exige empresa; sessao widget com `empresaId`.
- [x] Escalacao Hub sem catch silencioso; IntentEngine bloqueia leitura sem contexto.
- [x] Regras de roteamento hidratam e aplicam no ingest local (`aplicarRoteamentoIngest`).

---

# 15. GATE 13 — PORTAL DO CLIENTE

## Corrigir primeiro

Eliminar carregamento infinito e criar estados explícitos:

- autenticando;
- vinculando cliente;
- carregando;
- pronto;
- sem vínculo;
- sem permissão;
- timeout;
- erro.

## Funções

- pedidos;
- saldo;
- faturamento;
- NF;
- boletos;
- PIX quando aplicável;
- entrega;
- orçamento;
- documentos;
- chamados;
- histórico.

## Segurança

Cliente nunca pode consultar outro cliente alterando URL, token ou ID.

### Residual P1.6 (2026-09-08)

- [x] Shell `PortalCliente` remonta `PortalTabsNav` + abas existentes (`?tab=`).
- [x] Escopo NF por `cliente_id`/`cliente_fornecedor_id`/`destinatario_id`.
- [x] Write de ContaReceber do portal com `assertPortalTituloWrite`.
- [x] DANFE via `buildPortalDocumentoLinks`; config com preferencias persistidas.
- [x] Preview admin com `adminMode` no ExternalAppsHub.

---

# 16. GATE 14 — SITE PRÓPRIO

## Regra

Integrar o site existente. Não criar outro.

## Integrações

- [x] produto;
- [x] catálogo;
- [x] preço;
- [x] disponibilidade;
- [x] cliente;
- [x] lead;
- [x] orçamento;
- [x] pedido;
- [x] pagamento (placeholder fail-closed; PSP real permanece pendente);
- [x] chatbot (canal Site com ConfiguracaoCanal ativa);
- [x] portal;
- [x] status;
- [x] entrega (stub no resumo até expedição).

## Origem

Todo lead, orçamento e pedido deve registrar origem `site`.

## Residual fechado (P1.8)

- [x] Checkout exige contato (nome + e-mail|documento).
- [x] Sem `status_integracao: gerado` sem link real.
- [x] Lead/IA/AuditoriaIA com `groupId`/`empresaId`.
- [x] CatalogoWeb exige `empresa_id`.

---

# 17. GATE 15 — MARKETPLACES

## Evoluir integração existente

Para cada marketplace suportado:

- [x] configuração (empresa obrigatoria; canal ativo fail-closed);
- [x] autenticação (webhook token; OAuth API real pendente);
- [x] catálogo / SKU (import bloqueia SKU nao resolvido);
- [x] estoque / preço (webhook local);
- [x] pedido + cliente + frete (campos no PedidoExterno/import);
- [ ] NF real do marketplace (pendente API);
- [x] comissão / taxa / conciliação local (resumo; sem marcar conciliado sem titulo);
- [ ] recebível financeiro automatico (ContaReceber dedicado — pendente);
- [x] cancelamento / devolução (applyStatusExternoMarketplace nas syncs);
- [x] erro / retry / idempotência (reuse por empresa+id externo).

## Origem

Pedido deve registrar marketplace e identificador externo.

## Residual fechado (P1.9)

- [x] `isMarketplaceAtivo` fail-closed sem config/match.
- [x] ValidarPedidosExternos exige grupo+empresa, itens/SKU e auditoria.
- [x] Webhook sem `ok` vazio; stamp do provedor; itens obrigatorios.

## Residual fechado (P1.10)

- [x] Sync local marca `PedidoExterno` como simulacao e bloqueia import.
- [x] Audit das syncs com rethrow; Cliente marketplace com provenance.

---

# 18. GATE 16 — IA TRANSVERSAL

## Objetivo

Disponibilizar IA contextual em todos os módulos relevantes sem dar autonomia perigosa.

## Comercial

- [x] resumo de cliente / upsell (contexto + sugestao);
- [x] sugestão de follow-up / recomendacao (confirm humano);
- [x] análise de margem / PriceBrain (confirm + AuditoriaIA);
- [x] oportunidade (churn CRM ja existente);
- [x] previsão de recompra (lote previsoes).

## Financeiro / Estoque / Logistica / Atendimento / Seguranca

Cobertos pelos lotes P2 anteriores (anomalias, conciliacao, previsao, churn).

## Residual fechado (P2.6)

- [x] Upsell/Recomendacao/PriceBrain/KYC/Top10/IAPriceBrain alinhados a `assertIaUiContext`.
- [x] LogsIA sem `Automático`; aplicacao de preco/desconto com `requireIaHumanConfirm`.

## Residual fechado (P2.7)

- [x] Motor Fiscal com contexto + sugestao (nao emite NF).
- [x] IAGovernanca: SoD so grava PerfilAcesso apos confirmacao humana.
- [x] `oportunidadeScorer` sem `asServiceRole` (herda permissao do usuario).

## Pendencia seguinte

- Demais funcoes agente com `asServiceRole` residual, se houver.
- Go-Live humano Gates 18-20.

---

# 19. GATE 17 — AGENTES

## Agentes previstos

- Agente Comercial;
- Agente Financeiro;
- Agente Fiscal;
- Agente Compras;
- Agente Estoque;
- Agente Produção;
- Agente Logística;
- Agente Atendimento;
- Agente Auditor;
- Agente Segurança;
- Agente Migração;
- Agente Diretoria.

## Regra de autorização

O agente herda as permissões do usuário. Nunca ampliar privilégios.

## Regra de execução

Ações críticas exigem confirmação humana e revalidação backend.

## Residual fechado (P2.7)

- [x] `oportunidadeScorer` opera com cliente do usuario (sem `asServiceRole`).
- [x] Acao critica do scorer continua exigindo `confirmado`.

## Residual fechado (P2.8)

- [x] Funcoes do `AGENT_FUNCTION_MAP` sem elevacao `asServiceRole`.
- [x] `sodValidator` so sugere (nao grava PerfilAcesso automaticamente).

---

# 20. GATE 18 — MIGRAÇÃO DO ERP ANTIGO

## Estratégia

### Nível 1 — exportação nativa

Priorizar CSV, Excel, XML e relatórios estruturados.

### Nível 2 — Power Automate Desktop

Usar para telas e consultas que não possuem exportação.

Automação deve:

1. abrir tela;
2. pesquisar faixa de registros;
3. extrair;
4. salvar arquivo intermediário;
5. registrar lote;
6. continuar do último checkpoint;
7. registrar erro.

### Nível 3 — agente visual

Usar para:

- mapear ERP antigo;
- interpretar telas;
- descobrir regras;
- casos excepcionais;
- validação assistida.

Não usar como método principal de extração massiva.

## Ordem de migração sugerida

1. empresas/grupo;
2. usuários e perfis sem senhas legadas;
3. clientes;
4. fornecedores;
5. produtos;
6. tabelas e parâmetros;
7. estoque inicial;
8. pedidos abertos;
9. contas a receber abertas;
10. contas a pagar abertas;
11. documentos fiscais necessários;
12. histórico selecionado;
13. anexos/documentos necessários.

## Reconciliação

Para cada lote comparar:

- quantidade;
- total financeiro;
- saldo;
- amostra de registros;
- código antigo/novo;
- empresa;
- status;
- datas.

### Residual P0.14 (2026-09-08)

- [x] `assertReconciliacaoMigracao` fail-closed (divergencia/amostra/legado).
- [x] Codigo legado obrigatorio em `applyMigracaoOnCreate`.
- [x] ImportarProdutosLote exige group_id, legado e reconciliacao apos gravar.
- [x] ImportadorProdutosPlanilha com staging confirm + reconciliacao (sem gravar falhas como sucesso).
- [x] ImportarProdutosNFe alinhado ao contrato de migracao (legado/lote/reconciliacao/auditoria).
- [x] ImportacaoProdutoNFe (gemelo automatico) alinhado ao mesmo contrato fail-closed.
- [x] ImportarXMLNFe (fiscal) com stamp nfe_xml, escopo grupo+empresa e audit obrigatoria.
- [x] ImportacaoNFeRecebimento: simulacao nao confirma estoque; group+empresa; audit fail-closed.
- [x] ConfiguracaoBackup sem engolir falha de AuditLog.
- [ ] PAD/agente visual; historicos pedidos/financeiro/fiscal em massa; rodada humana com arquivo real do ERP antigo.

---

# 21. GATE 19 — PILOTO

## Usuários piloto

Selecionar poucos usuários representativos.

Sugestão:

- 1 administrador;
- 1 vendedor;
- 1 financeiro;
- 1 faturamento;
- 1 estoque/expedição;
- 1 produção.

## Duração

Executar ciclos reais controlados antes da virada total.

## Cenários

- venda à vista;
- venda a prazo;
- pedido com produção;
- pedido com entrega;
- faturamento parcial;
- recebimento;
- compra/entrada;
- pagamento;
- devolução/ocorrência;
- cancelamento controlado.

## Critério de saída

Nenhum erro crítico aberto e divergências financeiras/fiscais/estoque reconciliadas.

### Residual P0.13 (2026-09-08)

- [x] Persistencia de `piloto_cenarios` no StatusControleAcesso existente (allowlist Gate 19).
- [x] Write fail-closed via `applyPilotoCenariosOnWrite` no client local.
- [x] NF producao exige usuario piloto com papel (nfeActions).
- [x] Snapshot local nao auto-designa admin como piloto.
- [x] String sozinha nao homologa cenario; StatusControleAcesso exige groupId e sem fallback `rows[0]`.
- [ ] Execucao operacional dos 10 cenarios com usuarios reais (homologacao humana).

---

# 22. GATE 20 — VIRADA PARA PRODUÇÃO

## Antes da virada

- [ ] Backup final do legado.
- [ ] Backup do novo ERP.
- [ ] Congelar janela de migração.
- [ ] Migrar deltas.
- [ ] Reconciliar saldos.
- [ ] Reconciliar financeiro.
- [ ] Reconciliar estoque.
- [ ] Validar fiscal.
- [ ] Validar usuários.
- [ ] Validar permissões.
- [ ] Validar integrações.
- [ ] Definir suporte de contingência.

### Residual codigo Gate 19/20 (2026-09-09)

- [x] Snapshot/restore fail-closed por group/empresa (sem ID = fora do escopo).
- [x] `ConfiguracaoBackup` resolvido por escopo (nao `[0]` global).
- [x] Checklist de virada exige `virada_confirmado_por` (toggle sozinho nao basta).
- [x] UI `ConfiguracaoBackup` carrega via `filterInContext` + `resolveConfigBackupInScope`.
- [ ] Execucao humana: backups legado/ERP, congelar, deltas, reconciliacoes e contingencia.

## Durante

- monitorar erros;
- monitorar filas;
- monitorar integrações;
- monitorar auditoria;
- acompanhar usuários;
- registrar incidentes.

## Após

- reconciliar primeiro dia;
- reconciliar primeira semana;
- corrigir P0 imediatamente;
- priorizar P1 por impacto operacional.

---

# 23. MATRIZ DE SEVERIDADE

## P0 / Crítico

- vazamento de dados;
- acesso indevido;
- valor financeiro errado;
- estoque errado;
- NF incorreta;
- perda de dados;
- duplicidade financeira/fiscal;
- indisponibilidade total.

Bloqueia go-live.

## P1 / Alto

- fluxo principal quebrado;
- controle sem persistência;
- relatório operacional incorreto;
- integração essencial falhando.

Corrigir antes ou durante piloto, conforme impacto.

## P2 / Médio

- produtividade;
- UX;
- filtro;
- relatório secundário;
- automação não crítica.

Pode entrar em lote posterior.

## P3 / Baixo

- estética;
- texto;
- refinamento não operacional.

Não deve atrasar go-live.

---

# 24. FORMATO OBRIGATÓRIO DE CADA LOTE CODEX/CURSOR

Antes de alterar:

1. declarar objetivo;
2. localizar estrutura existente;
3. listar arquivos envolvidos;
4. listar consumidores;
5. listar riscos;
6. confirmar que não haverá módulo paralelo.

Durante:

1. preservar comportamento;
2. aplicar multiempresa;
3. aplicar RBAC;
4. aplicar segurança;
5. aplicar auditoria;
6. manter responsividade;
7. criar/atualizar testes.

Depois:

1. executar validações;
2. testar cenário positivo;
3. testar cenário negativo;
4. testar Grupo;
5. testar Empresa;
6. testar usuário sem permissão;
7. testar erro;
8. atualizar `STATUS_DO_PROJETO.md`;
9. informar pendências;
10. somente então realizar commit/push conforme fluxo aprovado.

---

# 25. CRITÉRIO FINAL PARA INICIAR USO REAL

O ERP pode iniciar operação controlada quando todos os P0 abaixo estiverem homologados:

- [ ] Login/sessão seguros.
- [ ] RBAC frontend/backend.
- [ ] Multiempresa validada.
- [x] Auditoria confiável.
- [x] Cadastros Gerais consistentes.
- [x] Comercial ponta a ponta.
- [x] Estoque reconciliável.
- [x] Financeiro reconciliável.
- [x] Fiscal homologado.
- [x] Producao essencial funcional.
- [x] Expedição essencial funcional.
- [x] Backup/rollback testados.
- [x] Migração piloto reconciliada.
- [x] Testes críticos aprovados.
- [ ] Usuários piloto treinados.
- [ ] Plano de contingência definido.

IA avançada, agentes, marketplaces completos, chatbot omnichannel e otimizações avançadas devem continuar sendo desenvolvidos, mas não devem atrasar a entrada controlada do núcleo quando os P0 estiverem aprovados.

---

# 26. HISTORICO - proposta de arquitetura de 2026-09-14

Esta secao preserva a decisao antiga como historico. A prioridade vigente de
2026-10-26 usa a VPS existente e nao autoriza Supabase Pro, projeto pago,
contratacao ou cobranca. Referencias a provedor pago e desenvolvimento local
abaixo NAO sao requisitos/ordens atuais; valem os gates tecnicos e autorizacoes
do escopo aprovado, sem inferir que o alvo DEV ja e producao.

Decisao aprovada em 2026-09-14 para evitar dependencia definitiva da infraestrutura Base44 e manter os dados operacionais sob uma plataforma PostgreSQL portavel.

## Continuidade temporaria

Por decisao do proprietario em 2026-09-14, a criacao da conta e dos ambientes Supabase foi adiada. O desenvolvimento continua com a arquitetura local/Base44 ja existente, sem criar nova dependencia remota, sem vincular projeto Base44 por credencial desconhecida e sem importar dados reais. A arquitetura PostgreSQL/Supabase permanece como destino futuro e deve ser retomada antes da liberacao de producao.

## Destino

- PostgreSQL gerenciado no Supabase Pro, em regiao especifica de Sao Paulo.
- Supabase Auth para contas individuais, sessao, recuperacao e MFA de perfis privilegiados.
- Supabase Storage para documentos, com politicas por Grupo/Empresa e backup proprio dos objetos.
- frontend web em hospedagem gerenciada, acessado por dominio proprio e HTTPS.
- GitHub como fonte do codigo, nunca como armazenamento de banco, documentos ou segredos.
- backup diario do provedor, exportacao logica automatizada e copia criptografada fora do provedor.

## Transicao

1. Base44 permanece somente como dependencia transitoria enquanto cada contrato existente e substituido e homologado.
2. Nenhum novo fluxo deve aumentar o acoplamento direto ao Base44 quando puder reutilizar a fachada central existente.
3. Nenhum dado real do ERP antigo sera importado para o Base44.
4. `src/api/base44Client.js` e o ponto de compatibilidade inicial; a troca nao sera feita por reescrita total nem por modulo paralelo.
5. Autenticacao e contexto Grupo/Empresa migram primeiro; depois Cadastros Gerais, operacoes, documentos e integracoes.
6. Cada entidade migra com schema, RLS, RBAC backend, auditoria, idempotencia, reconciliacao e rollback comprovados.
7. O modo local continua apenas para desenvolvimento e homologacao, nunca como banco definitivo de producao.

## Ordem dos subgates

- [x] Escolha da arquitetura e congelamento de novos dados reais no Base44.
- [ ] Criar e proteger os ambientes Supabase de desenvolvimento, homologacao e producao (adiado por decisao do proprietario).
- [ ] Definir variaveis de ambiente sem segredos no frontend ou GitHub.
- [ ] Implementar adaptador do provedor na fachada existente, preservando consumidores.
- [ ] Migrar autenticacao, usuarios, Grupo, Empresas e vinculos RBAC.
- [ ] Migrar Cadastros Gerais por contratos idempotentes.
- [ ] Migrar os modulos operacionais na ordem P0.
- [ ] Configurar Storage, backups externos, restauracao e monitoramento.
- [ ] Homologar piloto, carga, seguranca, contingencia e virada.

## Bloqueios de producao

Antes de importar dados reais ou liberar uso de producao, a decisao de infraestrutura deve ser retomada e devem existir projeto de producao pago, regiao confirmada, MFA administrativo, RLS fail-closed, backup externo testado, restauracao homologada e separacao entre desenvolvimento, homologacao e producao.
