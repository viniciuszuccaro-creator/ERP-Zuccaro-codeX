# AGENTS.md — ERP ZUCCARO

## Comece aqui: Codex e Cursor

Sincronize o repositório canônico e consulte a seção vigente
[Publicação automática na VPS de teste](PLANO_GO_LIVE.md#publicação-automática-na-vps-de-teste--decisão-do-proprietário-em-27112026)
na branch de integração `codex/casa-fechamento-hml-20261114`. Leia o topo de
[`STATUS_DO_PROJETO.md`](STATUS_DO_PROJETO.md) e
[`docs/HANDOFF_ATUAL.md`](docs/HANDOFF_ATUAL.md) para retomar do último estado
comprovado. Codex conduz integração e publicação; Cursor trabalha na interface
em sua branch, para integração.

Quando o usuário pedir `CONTINUE` no ERP, siga o procedimento de
[retomada do projeto](.agents/skills/erp-continue/SKILL.md) dentro do escopo
vigente. Use as skills externas como apoio técnico sob as regras deste arquivo
e os contratos do projeto.

A operação em quatro frentes está definida em
[Operação coordenada de desenvolvimento](PLANO_GO_LIVE.md#operação-coordenada-de-desenvolvimento--29112026).
O agente primário coordena a fila existente e pode delegar tarefas independentes
aos perfis de `.codex/agents/`; o Cursor usa `.cursor/agents/erp-frontend.md`.
Esses arquivos configuram os executores de desenvolvimento, não agentes dentro
do ERP. Preservar as autorizações e os controles de segurança da sessão.

## 0. FINALIDADE, ESCOPO E PRIORIDADE

Este arquivo contém as regras permanentes e obrigatórias para Codex, Cursor, agentes de IA, automações e desenvolvedores que alterem este repositório. Seu escopo é todo o repositório, salvo instrução mais específica em `AGENTS.md` localizado em subdiretório.

Antes de alterar código, ler este arquivo e cumprir as regras aplicáveis. Não repetir no chat todo o conteúdo deste arquivo: usá-lo como contexto permanente.

Objetivo: evoluir o ERP Zuccaro rapidamente e com baixo consumo de contexto, sem duplicar estruturas, quebrar fluxos, perder dados ou enfraquecer multiempresa, RBAC, segurança, auditoria, rastreabilidade, responsividade e integrações.

Quando houver conflito entre conveniência técnica e estas regras, preservar segurança, integridade de dados e Regra-Mãe. Se uma solicitação exigir violação de regra crítica, parar e registrar `BLOCKED`, motivo e alternativa segura.

Após cada lote válido: atualizar status, commitar e fazer push para o GitHub. Não encerrar lote só no disco local.

---

# 1. REGRA-MÃE — OBRIGATÓRIA E INVIOLÁVEL

## 1.1 Proibição de criação paralela

É proibido criar módulo, tela, página, funcionalidade, componente, hook, serviço, entidade, endpoint, função backend, relatório, dashboard, rotina ou automação quando já existir implementação com propósito igual ou semelhante.

Antes de criar algo:
1. pesquisar nomes e finalidades relacionadas;
2. localizar implementação existente e consumidores;
3. verificar rotas, imports, hooks, entidades, funções e integrações;
4. melhorar/refatorar o existente;
5. criar somente se não houver equivalente viável ou se a extração for necessária à refatoração.

Se for indispensável criar arquivo/componente auxiliar, registrar por que não havia equivalente, o que foi reutilizado e como se integra ao fluxo atual.

Não criar versões como `ComercialV2`, `FinanceiroNovo`, `DashboardNovo`, `PortalCliente2`, `RoteirizadorNovo`, `ChatbotNovo` para evitar corrigir o existente.

Toda proposta de módulo deve registrar a finalidade, a rota e a fonte de dados oficiais, além da função equivalente encontrada e da decisão de reaproveitamento. A revisão deve verificar, por navegação, que o menu tem uma única entrada para a mesma finalidade e que os links legados continuam acessíveis com as permissões previstas.

## 1.2 Refatoração de estruturas grandes

Arquivos acima de aproximadamente 400–600 linhas, ou cuja complexidade comprometa manutenção/testes, devem ser divididos quando forem tocados e quando isso for seguro. Extrair hooks, helpers, schemas, validators, componentes, serviços e funções puras reutilizáveis, preservando interface pública e comportamento.

## 1.3 Nunca apagar funcionalidades

Não apagar/remover/desativar de forma irreversível funcionalidades, botões, abas, campos, páginas, relatórios, integrações, dados históricos ou código legado ainda consumido.

Antes de retirar algo: inventário → consumidores → equivalência → migração → testes → homologação → autorização.

## 1.4 Não quebrar fluxos existentes

Preservar fluxos como:
- pedido → estoque → aprovação → faturamento → NF → financeiro → entrega → WhatsApp;
- compra → recebimento → estoque → financeiro;
- produção → apontamento → estoque → expedição;
- entrega → motorista → prova → ocorrência → ERP.

---

# 2. POLÍTICA DE ECONOMIA DE CRÉDITOS, TOKENS E CONTEXTO

Esta política é obrigatória para Codex e deve ser seguida também no Cursor sempre que a ferramenta suportar comportamento equivalente.

## 2.1 Princípio

Usar o menor contexto e o menor número de operações necessários para resolver completamente a tarefa atual, sem reduzir segurança ou qualidade.

## 2.2 Antes de trabalhar

1. Ler `AGENTS.md` como regra permanente.
2. Ler somente a parte necessária de `PLANO_GO_LIVE.md`, `PLANO_MELHORIA_ERP_ZUCCARO.md` e `STATUS_DO_PROJETO.md` relacionada à tarefa.
3. Não reler documentos inteiros quando a seção/tarefa já estiver identificada.
4. Não auditar o repositório inteiro para tarefa localizada.
5. Começar pelos arquivos explicitamente relacionados à tarefa.
6. Expandir a busca apenas quando dependência real exigir.
7. Reutilizar diagnóstico já registrado no status quando ainda for válido.

## 2.3 Unidade de trabalho

Cada executor trabalha em UMA tarefa, Gate, subgate ou defeito por vez, salvo quando dependências inseparáveis exigirem um lote pequeno conjunto. O coordenador pode distribuir tarefas independentes em paralelo, com responsáveis e arquivos reservados.

Ao concluir, verificar e registrar o lote, continuar no próximo item autorizado e executável da fila vigente. Não depender de uma nova mensagem de “continue”. O coordenador atribui o próximo item aos subagentes; cada subagente devolve sua entrega e não cria uma fila paralela.

Não aproveitar uma tarefa para “melhorar” módulos não relacionados.

Não refatorar código saudável fora do escopo apenas por preferência estética.

## 2.4 Busca econômica

Preferir esta sequência:
1. arquivo/caminho informado;
2. símbolos/imports diretamente relacionados;
3. consumidores diretos;
4. testes relacionados;
5. somente então busca mais ampla.

Não abrir dezenas de arquivos apenas para produzir relatório. Não repetir pesquisas que já deram resposta suficiente.

## 2.5 Respostas econômicas

Ao concluir, responder de forma objetiva. Não repetir código inteiro nem este AGENTS.md. Informar apenas diagnóstico, arquivos alterados, mudança, testes, resultado, pendências e próximo passo.

## 2.6 Testes em duas camadas

Durante desenvolvimento de lote pequeno:
- executar primeiro testes focados e baratos;
- usar lint/typecheck direcionados quando disponíveis;
- não executar repetidamente a suíte completa após cada edição mínima.

No fechamento de lote/Gate ou antes de commit de mudança relevante, executar os checks obrigatórios definidos na seção 16.

Mudança exclusivamente documental pode dispensar testes de aplicação quando comprovadamente não altera runtime; nesse caso executar ao menos `git diff --check` e registrar a justificativa. Mudança de código não pode usar essa exceção.

## 2.7 Evitar trabalho duplicado entre Codex e Cursor

Antes de iniciar, verificar `STATUS_DO_PROJETO.md` e commits recentes relacionados à tarefa. Não reimplementar nem reaudar integralmente trabalho já homologado sem evidência de regressão.

Codex deve ser preferido para lotes autônomos e completos; Cursor pode ser usado para correções locais e edição assistida. Não fazer os dois analisarem o mesmo módulo inteiro sem necessidade.

## 2.8 Limite de expansão

Se a tarefa inicialmente localizada revelar impacto amplo:
- não transformar silenciosamente em auditoria geral;
- registrar dependências encontradas;
- corrigir apenas o necessário para manter integridade;
- propor tarefa separada para o restante.

---

# 3. PROTOCOLO OBRIGATÓRIO DE EXECUÇÃO

## 3.1 Antes da edição

O agente deve determinar:
- objetivo exato;
- problema atual;
- causa provável ou confirmada;
- estruturas existentes a reutilizar;
- arquivos diretamente envolvidos;
- entidades e campos afetados;
- consumidores downstream;
- risco multiempresa;
- permissões necessárias;
- auditoria necessária;
- testes mínimos.

## 3.2 Durante a edição

Fazer a menor alteração segura que resolva completamente a tarefa. Preservar compatibilidade. Evitar mudanças massivas de formatação, renomeações sem necessidade e diffs ruidosos.

## 3.3 Quando parar

Parar a tarefa afetada e marcar `BLOCKED` quando faltar requisito indispensável, credencial, contrato de API, decisão fiscal/financeira, dado de produção, acesso ou quando a única forma de continuar violar segurança/integridade.

Registrar a dependência exata, a evidência e a condição de desbloqueio. O coordenador continua somente em outro item autorizado e independente. Se não houver item executável, apresentar o bloqueio concreto. Não inventar comportamento, credenciais ou autorizações para contornar bloqueio.

## 3.4 Concorrência entre agentes

Codex e Cursor podem trabalhar no mesmo repositório, mas não devem editar simultaneamente o mesmo arquivo/lote sem coordenação. Antes de alterar arquivo crítico, verificar estado/commit recente. Evitar sobrescrever trabalho de outro agente. Nunca desfazer mudança desconhecida apenas para fazer a própria solução passar.

Antes de delegar, o coordenador define tarefa, responsável, base/HEAD, arquivos ou recursos reservados, dependências, critérios de aceite e evidência. Reservas externas existentes no HANDOFF e nas PRs devem ser respeitadas. Subagentes não podem remover ou assumir uma reserva alheia por conta própria.

No checkout compartilhado, somente o coordenador opera o índice Git, commits e mudanças de branch; os subagentes devolvem alterações e evidências dos arquivos atribuídos. Escritores que precisem de commits próprios usam áreas de trabalho isoladas e branches atribuídas do mesmo repositório canônico. Não fazer checkout/reset/stash sobre alterações desconhecidas.

O coordenador reúne os resultados e atualiza STATUS/HANDOFF do lote para evitar escritores simultâneos nesses arquivos. Verificação independente pode analisar qualquer área atribuída, mas não concede posse para editar código reservado. Uma tarefa de teste não autoriza operações reais ou destrutivas.

## 3.5 Repositório canônico, handoff de ferramentas e VPS DEV

`viniciuszuccaro-creator/ERP-Zuccaro-codeX` é a fonte canônica de código e
histórico. Codex e Cursor são ferramentas intercambiáveis e devem sempre usar
um clone sincronizado desse repositório. Antes de editar, confirmar repositório,
branch, HEAD e `git status`, e ler `docs/OPERACAO_DEV_VPS.md` e
`docs/HANDOFF_ATUAL.md`.

Na VPS de teste (HML), a publicação automática de API e web juntas está
autorizada na branch de entrega quando os checks aplicáveis do SHA exato e
as verificações de destino, backup e retorno passarem, conforme o plano
vigente. Isso não autoriza publicação implícita fora da HML. A promoção
à VPS final exige aceite do proprietário e usa o mesmo pacote e hashes.
Cargas, migrações e alterações de acesso exigem suas autorizações específicas.
Outros acessos à VPS DEV continuam sujeitos à autorização explícita. Divergência
entre GitHub, workspace, VPS ou handoff exige parar e diagnosticar; não resetar,
forçar push, reaplicar migration ou recriar container silenciosamente. Nunca
registrar segredos nos documentos.

Contrato de acesso Cursor/Codex (host, paths, pubkey, nomes dos secrets,
rebuild/rollback): `docs/OPERACAO_DEV_VPS.md` § «Acesso operacional Cursor /
Codex». Credenciais ficam em Runtime Secrets do Environment
(`ERP_DEV_VPS_SSH_PRIVATE_KEY`, `ERP_DEV_VPS_SSH_USER`) — nunca no Git nem no
chat. Após qualquer operação VPS: atualizar `docs/HANDOFF_ATUAL.md`,
`STATUS_DO_PROJETO.md` e evidência sanitizada em `docs/vps/evidence/`, com
commit/push; não deixar só no disco do agente.

---

# 4. MULTIEMPRESA ABSOLUTA

Toda leitura, criação, alteração, exclusão lógica, aprovação, relatório, importação, exportação, integração, job, webhook, IA e automação deve operar com contexto explícito de Grupo e Empresa quando aplicável.

## 4.1 Contrato canônico

Toda operação deve considerar:
- `groupId` / `group_id`;
- `empresaId` / `empresa_id`;
- `scopeType` quando aplicável;
- usuário autenticado;
- permissões efetivas.

Normalizar nomes legados progressivamente sem quebrar consumidores.

## 4.2 Grupo → Empresas

Cadastro compartilhado criado no Grupo deve ficar disponível às empresas autorizadas/selecionadas conforme regra da entidade. Isso não significa copiar fisicamente operações para todas as empresas. Preferir mestre + vínculo/visibilidade/parametrização.

## 4.3 Empresa → Grupo

Operação criada na Empresa aparece consolidada no Grupo preservando a empresa proprietária. O Grupo consolida; a Empresa opera.

## 4.4 Faturamento pelo Grupo

Faturamento iniciado na visão do Grupo deve emitir NF exclusivamente pela empresa jurídica responsável, usando identidade fiscal, certificado, série, estoque e regras daquela empresa. Nunca emitir NF por identidade genérica do Grupo.

## 4.5 Bloqueios

Backend deve bloquear:
- empresa que não pertence ao grupo;
- empresa não autorizada ao usuário;
- IDs adulterados na request;
- localStorage manipulado;
- acesso cruzado indevido;
- cliente acessando outro cliente;
- motorista acessando entrega não atribuída;
- export/download fora do escopo.

Frontend não é mecanismo de segurança.

---

# 5. RBAC GRANULAR — FRONTEND E BACKEND

Toda tela, módulo, submódulo, aba, seção, campo, botão, ação, endpoint, exportação, importação, integração e dado sensível deve ter controle de permissão.

Preferir chaves granulares, por exemplo:
- `comercial.pedido.visualizar`
- `comercial.pedido.criar`
- `comercial.pedido.editar`
- `comercial.pedido.aprovar`
- `comercial.pedido.desconto.aprovar`
- `financeiro.caixa.baixa-manual`
- `financeiro.contas-pagar.aprovar`
- `fiscal.nota.emitir`
- `fiscal.nota.cancelar`
- `administracao.acessos.editar`

Separar visualizar, criar, editar, inativar, restaurar, aprovar, rejeitar, emitir, cancelar, receber, pagar, conciliar, estornar, importar, exportar, configurar, executar e administrar acessos.

Dados sensíveis como custo, margem, salário e dados bancários exigem permissão própria quando aplicável.

Segregação de funções:
- criador não aprova o próprio pagamento quando política exigir;
- desconto fora da alçada exige outro aprovador;
- criador da compra não aprova a própria compra quando política exigir;
- administrador de permissões não pode apagar auditoria;
- cancelamento fiscal exige permissão específica.

Permissões devem ser fail-closed em operações sensíveis: enquanto perfil/permissão não estiver carregado, não liberar ação crítica.

---

# 6. SEGURANÇA OBRIGATÓRIA

Toda alteração deve reforçar segurança.

Backend deve aplicar schema, sanitização, allowlist de campos, limites, validação de documentos, datas, valores, percentuais, IDs, URLs e arquivos.

Nunca confiar em input do frontend, importação, webhook, XML, planilha, site, marketplace, chatbot ou IA.

Uploads: validar extensão, MIME, tamanho, conteúdo, quantidade, origem, permissão e Grupo/Empresa. Não gravar segredo, token ou URL temporária em auditoria.

Perfis privilegiados devem usar política forte de sessão; quando suportado, MFA, expiração, revogação e controle de dispositivo.

Webhooks/integrações: assinatura, idempotência, proteção contra replay, timeout, retry limitado, fila morta, logs sanitizados e alerta de falha persistente.

Nunca colocar segredo/API key/token em código frontend, commit, log, prompt, screenshot ou documentação.

---

# 7. AUDITORIA COMPLETA

Ações relevantes devem registrar:
- usuário/perfil;
- data/hora;
- módulo/entidade/registro;
- ação;
- antes/depois;
- `groupId` e `empresaId`;
- origem;
- correlação;
- sucesso/falha;
- justificativa quando necessária.

Auditar criar, editar, aprovar, rejeitar, inativar, restaurar, emitir, cancelar, receber, pagar, conciliar, estornar, preço, desconto, permissão, integração, export sensível, importação e migração.

`catch {}` ou equivalente silencioso é proibido em persistência, auditoria, integração, segurança e operação crítica. Falha deve ser tratada, comunicada, registrada e causar rollback/bloqueio quando necessário.

---

# 8. CADASTROS GERAIS COMO FONTE MESTRE

Cadastros Gerais é a fonte mestre consumida por Comercial, Financeiro, Compras, Estoque, Fiscal, Produção, Logística, RH, Chatbot, Portal, Site e Marketplace.

Não criar cadastro paralelo em cada módulo.

Todo registro que exija código deve ter código interno sequencial único controlado pelo backend. Nunca usar `count + 1` no frontend. Reserva deve ser segura contra concorrência.

Importação do ERP antigo com conflito:
1. preservar código original/legado;
2. detectar conflito;
3. reservar próximo código interno;
4. registrar mapeamento;
5. impedir sobrescrita silenciosa;
6. auditar;
7. gerar relatório de conflito.

Duplicidade deve considerar, conforme entidade, código, descrição normalizada, documento, e-mail, identificador externo e chaves compostas. Não mesclar destrutivamente de forma automática.

---

# 9. FUNCIONALIDADE DE PONTA A PONTA

Tela aberta não significa funcionalidade pronta. Todo fluxo deve comprovar:
entrada → validação → autorização → persistência → estado → integração downstream → auditoria → tratamento de erro → reabertura correta → relatório/KPI correto.

Todo botão, switch, toggle, checkbox, radio, select, combobox, input, upload, menu e ação de tabela deve ser funcional. Testar visualização, permissão, interação, loading, persistência, reabertura, Grupo/Empresa, erro, auditoria e duplo clique/idempotência.

Controle que muda visualmente e não persiste é defeito.

---

# 10. LAYOUT, RESPONSIVIDADE E MULTITAREFA

Telas, páginas, modais e containers principais devem respeitar `w-full`, `h-full`, flex/grid responsivo, redimensionamento, tablet/desktop/celular quando aplicável, abas fixas, conteúdo rolável e rodapé acessível.

Evitar alturas rígidas que cortem conteúdo. Preservar estado ao minimizar/maximizar/restaurar janelas quando o fluxo existente oferecer multitarefa.

---

# 11. CONSULTAS, PAGINAÇÃO, CACHE E KPIs

Não calcular total/KPI usando apenas primeira página carregada.

Usar:
- paginação server-side;
- busca server-side em grandes volumes;
- contagem/agregação separada da listagem;
- queryKey incluindo usuário + grupo + empresa + filtros relevantes;
- cancelamento/invalidação ao trocar contexto;
- exportação de todos os registros filtrados;
- drill-down reproduzindo exatamente o KPI.

Evitar N+1 e carregamento integral de entidade apenas para contar/somar.

---

# 12. IA E AGENTES NO ERP

IA deve reutilizar a camada existente e respeitar RBAC/multiempresa do usuário.

Pode sugerir, classificar, prever, resumir, detectar anomalias, auxiliar preenchimento, interpretar projeto, recomendar compra, prever atraso, explicar indicador e apoiar migração.

Não executar sem política, autorização e confirmação: pagamento, baixa, emissão/cancelamento NF, alteração de preço, desconto, permissão, estoque, fiscal, bloqueio de cliente ou inativação crítica.

Agentes previstos quando a arquitetura existente suportar: Comercial, Financeiro, Fiscal, Compras, Estoque, Produção, Logística, Atendimento, Auditoria, Segurança, Migração e Diretoria.

Princípio do menor privilégio: agente nunca recebe mais acesso que o usuário que o invocou. Registrar ferramentas usadas, ação proposta/executada, contexto e resultado em operações sensíveis.

---

# 13. SITE, CHATBOT, PORTAL, MARKETPLACE, ROTEIRIZADOR E MOTORISTA

Site próprio já existente deve ser integrado; não criar outro site.

Chatbot: reutilizar/consolidar `ChatbotAtendimento`, `HubAtendimento` e estruturas equivalentes existentes; não criar terceiro centro paralelo.

Portal: melhorar `PortalCliente`/portal existente; não criar outro.

Marketplace: completar estrutura existente de catálogo, estoque, preço, pedido, cliente, frete, NF, taxas, conciliação, devolução e erros.

Roteirizador + App Motorista devem formar fluxo único: ERP → rota → veículo → motorista → app → entrega → prova → ocorrência/reversa → ERP.

---

# 14. MIGRAÇÃO DO ERP ANTIGO

Prioridade:
1. exportação nativa;
2. CSV/Excel/XML/PDF estruturado;
3. Power Automate Desktop para telas sem exportação;
4. agente visual como apoio/exceção;
5. staging;
6. validação e reconciliação;
7. lote piloto;
8. produção.

Preservar ID/código antigo, origem, data, lote, mapeamento antigo→novo, responsável e status de validação.

Nunca migrar diretamente para produção sem staging e relatório de divergência. Migração deve ser reexecutável/idempotente sempre que tecnicamente possível.

## 14.1 Exemplos / sintéticos ≠ dados operacionais / legado real

- **Exemplos e cadastros auxiliares** já construídos no ERP novo (DEV/sintético) devem ser preservados quando úteis: verificar origem, consistência e vínculos antes de qualquer limpeza. Quantidades em telas/screenshots variam por versão — não forçar reprodução de contagens fixas (ex.: 11, 91, 14).
- **Listagem vazia por contexto, permissão ou store local** não autoriza recriar registros, reseed destrutivo nem duplicar códigos/IDs. Diagnosticar filtro/escopo/RBAC primeiro. Antes de concluir que registros “desapareceram”, comparar **navegador × API × banco** no mesmo `groupId`/`empresaId`.
- **Edição de cadastro:** distinguir falha/carga incompleta de campos realmente ausentes no registro; não sobrescrever valor útil da grade com string vazia da hidratação parcial.
- **Carga real do ERP antigo** (produtos, clientes, fornecedores e demais entidades) ocorre em **staging privado**, a partir do backup original preservado. Reutilizar o mapeador/contratos existentes (sem mapper paralelo). Separar comprovados de quarentena; não bloquear o lote inteiro por conflitos de uma parte. Reutilizar cadastros auxiliares do ERP novo somente com correspondência comprovada; apresentar conflitos e lacunas — não substituir tudo indiscriminadamente.
- **Separar** registros de exemplo/fictícios dos operacionais. Não misturar clientes/produtos de demonstração com a carga real; não apagar exemplos com referências sem inventário e análise.
- **Dados reais e credenciais ficam fora do GitHub.** Evidências publicadas são sanitizadas. Recuperação/carga operacional seguem gates vigentes, com backup e reversão.

---

# 15. BANCO, INTEGRIDADE E OPERAÇÕES DESTRUTIVAS

Preferir inativação/arquivamento a delete físico. Não executar migração destrutiva, drop, truncate, limpeza em massa, renumeração automática, merge destrutivo ou sobrescrita de produção sem plano de rollback, backup e autorização.

Mudanças de schema devem preservar compatibilidade durante transição quando houver consumidores ativos. Operações financeiras, fiscais, estoque e auditoria exigem rastreabilidade e reversão por fluxo de negócio, não apagamento.

---

# 16. TESTES E VALIDAÇÃO

## 16.1 Desenvolvimento focado

Durante edição, executar testes diretamente relacionados à mudança primeiro.

## 16.2 Fechamento de lote de código

Executar conforme scripts disponíveis e aplicabilidade:
1. `npm run audit:baseline`
2. `npm test`
3. `npm run lint`
4. `npm run typecheck`
5. `npm run build`
6. `git diff --check`

Não inventar sucesso. Se um comando não existir, falhar por infraestrutura ou possuir erro anterior não relacionado, registrar exatamente.

## 16.3 Segurança mínima

Testar quando aplicável:
- usuário autorizado;
- não autorizado;
- Grupo;
- Empresa A/B;
- ID adulterado;
- URL direta;
- repetição/duplo clique;
- falha backend;
- auditoria.

## 16.4 Não mascarar baseline

Não alterar teste, regra de lint, baseline, configuração ou expectativa apenas para fazer pipeline ficar verde sem corrigir a causa. Mudança de baseline exige justificativa técnica explícita.

---

# 17. GIT, COMMITS E DIFERENÇAS

Antes de editar, verificar estado atual. Não sobrescrever alterações de terceiros.

Preferir commits pequenos, coerentes e reversíveis. Não misturar vários módulos independentes no mesmo commit. Não fazer formatação global ou alteração de fim de linha que produza diff gigante sem necessidade.

Não reescrever histórico, fazer force push, reset destrutivo ou apagar branch sem autorização explícita.

Após commit de lote válido, fazer push somente para a branch de trabalho confirmada. Não usar `main` como destino implícito. A integração segue a branch, os responsáveis e os gates do plano vigente; push não equivale a merge, deploy ou aceite. Não deixar commits só na máquina local. Não esperar o usuário pedir push. Se as validações do lote falharem, não commitar nem enviar.

Mensagem de commit deve descrever a finalidade, não apenas “ajustes”.

---

# 18. STATUS E RELATÓRIO DE ENTREGA

Ao concluir lote relevante, atualizar `STATUS_DO_PROJETO.md` sem reescrever histórico desnecessariamente.

Registrar:
- tarefa/ID;
- objetivo;
- causa raiz;
- arquivos alterados;
- estruturas reutilizadas;
- mudança implementada;
- multiempresa/RBAC/segurança/auditoria afetados;
- testes e resultados;
- commit;
- pendências/riscos;
- próximo passo recomendado.

Resposta final do agente deve ser curta e verificável. Nunca apenas “implementado com sucesso”.

## 18.1 COMMIT E PUSH OBRIGATÓRIOS EM TODO LOTE

Cada lote concluído com validações deve ser gravado no GitHub imediatamente. Não deixar commit só na máquina local. Não esperar o usuário pedir “push”.

Sequência obrigatória:

1. Atualizar `STATUS_DO_PROJETO.md` com o lote, testes e o próximo passo da ordem P0/P1/P2.
2. Executar as validações da seção 16 conforme o escopo.
3. Se as validações do lote falharem: não fazer commit e não fazer push.
4. `git add` somente dos arquivos do lote.
5. `git commit` com mensagem curta em português, no estilo do repositório, explicando o porquê.
6. Fazer push para a branch de trabalho confirmada, preservando a branch do outro executor.
7. Informar o hash do commit e confirmar que o push chegou ao remoto.

Regras:

- Trabalhar em checkout do repositório canônico `ERP-Zuccaro-codeX`, ligado a `origin`, na localização autorizada pelo plano vigente. Não usar a pasta de backup do legado como projeto nem gravar artefatos da tarefa no C:.
- Não misturar lotes não relacionados no mesmo commit.
- Não usar `--no-verify`, force push, amend de commit já enviado, nem alterar `git config`.
- Se o push falhar (auth, divergência, rede), reportar o erro e o comando; não marcar o lote como entregue no GitHub.

---

# 19. ORDEM DE PRIORIDADE ATÉ GO-LIVE

Enquanto o sistema não estiver liberado para operação real, seguir esta ordem sem pular etapa.

Ao concluir um item, seguir automaticamente o próximo item autorizado e executável, a menos que o usuário peça parar. Priorizar P0, depois P1 e P2, respeitando dependências, reservas e a ordem vigente em `PLANO_GO_LIVE.md`. Um bloqueio não dispensa seu gate e não paralisa tarefas independentes. Consultar o plano para o Gate correspondente (Gate 1 autenticação, Gate 2 RBAC, Gate 3 multiempresa, Gate 4 auditoria, e assim por diante).

## P0 — BLOQUEADORES
1. segurança/autenticação;
2. RBAC;
3. multiempresa;
4. auditoria;
5. Cadastros Gerais;
6. Comercial;
7. Estoque;
8. Financeiro;
9. Fiscal;
10. Produção essencial;
11. Expedição essencial;
12. backup/rollback;
13. testes;
14. migração piloto.

## P1 — OPERAÇÃO COMPLETA
Compras, CRM, logística avançada, roteirizador, app motorista, portal, chatbot, site integrado, marketplaces e relatórios executivos.

## P2 — AUTOMAÇÃO/INTELIGÊNCIA
IA transversal, agentes, previsões, anomalias e automações avançadas.

Não iniciar P1/P2 amplo se houver P0 crítico aberto, exceto tarefa explicitamente autorizada ou necessária para fechar P0.

---

# 20. CRITÉRIO DE PRONTO

Tarefa só está pronta quando:
- resolve o requisito;
- não quebra fluxo existente;
- respeita Grupo/Empresa;
- respeita RBAC frontend/backend;
- valida/sanitiza;
- audita ações relevantes;
- persiste/reabre corretamente;
- trata falhas;
- evita duplicidade;
- não introduz regressão conhecida;
- passa testes aplicáveis;
- atualiza status quando necessário.

---

# 21. PROIBIÇÕES FINAIS

É proibido:
- duplicar módulo/versão;
- confiar só no frontend para segurança;
- usar localStorage como autorização;
- ignorar/esconder erro crítico;
- usar mock como solução definitiva;
- apagar histórico;
- emitir NF pelo Grupo;
- misturar empresas;
- conceder à IA privilégio maior que o usuário;
- migrar sem rastreabilidade;
- alterar teste para esconder defeito;
- executar comando destrutivo sem autorização;
- ampliar silenciosamente o escopo;
- marcar concluído sem validação.

Estas regras fazem parte permanente da arquitetura e governança do ERP Zuccaro.
