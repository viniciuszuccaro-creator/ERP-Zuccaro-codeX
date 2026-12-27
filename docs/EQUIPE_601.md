# Equipe de execução da PR #601

Consulte as atribuições dos perfis na [operação coordenada](../PLANO_GO_LIVE.md#operação-coordenada-de-desenvolvimento--29112026) e as configurações em [`.codex/agents/`](../.codex/agents/). O primário usa erp_coordenador, reserva até dois executores por lote e uma vaga separada para erp_revisor_integracao. Só o coordenador publica o resultado consolidado. A sessão de monitoramento e a revisão por evento permanecem separadas.

## Ponto de entrada por aplicativo

O [AGENTS.md](../AGENTS.md) é a Regra Mãe para qualquer aplicativo.

- **Codex e Cursor** abrem o repositório pela raiz e carregam o `AGENTS.md`.
- **Antigravity** abre o repositório pela raiz e usa a
  [regra de workspace](../.agents/rules/erp-regra-mae.md), que remete ao `AGENTS.md`.
- **Outros aplicativos** carregam o `AGENTS.md` quando o cliente oferece esse
  recurso. Quando não houver leitura automática, indique o arquivo na tarefa
  inicial ou na configuração do workspace, mantendo o texto no repositório.

Ao testar um cliente, peça que ele identifique o caminho da Regra Mãe, o SHA
do checkout e o modo vigente no [handoff](HANDOFF_ATUAL.md) antes de executar
a primeira tarefa.

## Perfis e skills por tarefa

Os perfis nomeiam responsabilidades. A autorização vigente e as reservas
definem quem pode agir e em qual ambiente. Na sessão principal, o coordenador
distribui trabalho quando a atribuição permitir. Cada executor usa o perfil
da sua frente. Para RBAC, encaminhe o parecer defensivo ao perfil
`erp_seguranca`. Para qualidade de fluxos, use `erp_qa_seguranca`. Para
indicadores, `erp_dashboards` confere a regra e os totais, enquanto
`erp_desempenho_kpis` mede o custo e o tempo das consultas.

| Situação | Skill | Aplicação no ERP |
| --- | --- | --- |
| Retomar uma tarefa | [erp-continue](../.agents/skills/erp-continue/SKILL.md) | Localizar o SHA, a última evidência e a etapa autorizada. |
| Executar teste de navegador | [playwright-cli](../.agents/skills/playwright-cli/SKILL.md) | Usar cenários e ambientes autorizados, com os testes existentes como primeira referência. |
| Revisar interface e acessibilidade | [web-design-guidelines](../.agents/skills/web-design-guidelines/SKILL.md) | Aplicar as recomendações de acessibilidade e UX ao recorte em revisão. |
| Diagnosticar desempenho React | [vercel-react-best-practices](../.agents/skills/vercel-react-best-practices/SKILL.md) | Aplicar recomendações compatíveis com o frontend React/Vite e confirmar o efeito com medições. |

Para legado, publicação, fiscal e controle de acesso, consulte o perfil e os
procedimentos vigentes apontados pelo plano e pelo handoff. Crie uma skill
específica quando um procedimento recorrente estiver sendo omitido e a nova
skill puder apontar para a referência canônica sem duplicar instruções.

## Repasse manual

Consulte o modo vigente no [quadro de retomada](HANDOFF_ATUAL.md#quadro-de-retomada)
e siga a autorização descrita na [Regra Mãe](../AGENTS.md). No modo manual,
entregue a tarefa ao executor no chat indicado pelo proprietário. A PR #601
mantém o histórico de orientações, evidências e recibos da execução atribuída.
Para retomar, confira o SHA, a atribuição e o último recibo antes de agir.

### Nuvem

Consulte a integração atual, valide a pendência em fontes do projeto e procure
reservas, branches e PRs existentes. O lote de correção é isolado e recebe testes
focados, revisão e PR para integração. Vincule o recibo ao comentário de origem,
quando houver, com o marcador `[NUVEM-601 ID]`.

### HD Externo

No chat atribuído, confira o pacote e siga os
[procedimentos do quadro de retomada](HANDOFF_ATUAL.md#quadro-de-retomada).
Registre recebimento, staging, publicação e aceite conforme a fase comprovada.

## Procedimento condicionado a autorização de agendamento

Use as instruções abaixo somente após nova autorização do proprietário e
confirmação do modo vigente no quadro de retomada.

### Gatilho da Nuvem

Na configuração agendada, os marcadores da #601 são `[ERP-601 NUVEM FILA]`,
`[ERP-601 NUVEM KPIS]` e `[ERP-601 NUVEM EQUIPE]`. O cabeçalho
**ERP Zuccaro - Nuvem** depende do gatilho autorizado e configurado.
Valide a origem do pedido e o escopo no projeto antes de agir. Vincule o
recibo ao comentário de origem e descarte o próprio recibo como entrada.

### Monitor do HD Externo

Um único processo no Windows do operador usa Node 22.13+ com node:sqlite e GitHub CLI autenticada com a conta do proprietário. No checkout revisto, execute primeiro `node --test scripts/erp-601-hd.test.mjs`, depois `node scripts/erp-601-hd.mjs --check`. O segundo comando testa leitura da PR e saúde pública da API sem comentar. Para atender pedidos use `node scripts/erp-601-hd.mjs --watch`. Para execução avulsa use `--once`.

Use o arquivo salvo em disco. A entrada padrão não inicia o monitor. Na sessão do operador execute `./scripts/ativar-erp-601-hd.ps1` no PowerShell para testar, criar um atalho na inicialização do próprio usuário e iniciar uma única instância. A pasta precisa permanecer acessível. Para parar, remova apenas o atalho ERP-Zuccaro-601.lnk da pasta de inicialização do usuário e encerre o monitor identificado pelo caminho do script. Não use conta administrativa. Verifique localmente o primeiro recibo. Use a mesma conta e pasta temporária local. A trava SQLite permanece durante todo o monitor e o sistema operacional a libera no encerramento. Não apague a trava durante a execução. Antes de trocar uma versão antiga, confirme o encerramento da instância anterior e não duplique o agendamento. --check não reserva a instância.

A cada três minutos o processo procura a primeira linha exata [ERP-601 HD SAUDE] em comentário original da conta do proprietário com menos de 24 horas. Só atende o pedido mais recente e relê a conversa antes de responder. Um recibo [HD-601 ID] encerra esse pedido, inclusive em falha. Em caso de falha, confira a causa local e peça outra verificação com novo comentário. Sem processo em execução, a tarefa do HD permanece pendente. Quando o computador está desligado, somente o processamento na nuvem permanece disponível.

A única operação remota do processo é a consulta pública de /health e /ready da HML e o recibo na #601. Não verifica a interface ou o backup, não usa credenciais do ERP, não aceita shell remoto e não altera infraestrutura. Nunca divulgue chaves, identificadores privados, respostas brutas ou dados reais. Somente o HD opera a HML e a VPS final exige aceite de Vinícius.

### Habilitação da coordenação no monitor do HD

O monitor aceita somente o proprietário por padrão. Após identificar pela API autenticada a conta ou aplicação de coordenação autorizada para este repositório, o operador pode configurar `ERP_601_HD_COORDINATOR` no ambiente do usuário como `User:<id>` ou `Bot:<id>` e reiniciar a mesma instância instalada. Conferir o ID e o tipo no GitHub e executar `--check` antes do piloto. Essa configuração habilita somente o marcador exato `[ERP-601 HD SAUDE]` na #601. O recibo continua a ser publicado pela identidade do monitor já autorizada. O piloto de coordenação exige um pedido e uma releitura com recibo único.
