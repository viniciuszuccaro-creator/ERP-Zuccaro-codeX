---
name: erp-continue
description: "Retoma a tarefa vigente do ERP Zuccaro pelo último progresso comprovado. Use quando o usuário pedir para continuar, retomar ou enviar CONTINUE no contexto do ERP."
---

# Continuar o ERP Zuccaro

1. Identifique o pedido vigente e o papel desta sessão. Aplique `AGENTS.md` e a seção vigente do plano de go-live. Use STATUS, HANDOFF e a PR pertinente como evidência de progresso e de reservas. Uma retomada preserva o escopo e as autorizações existentes.
2. Retome o primeiro passo executável do lote atribuído. Confira branch, HEAD, alterações locais e últimas evidências quando pertinentes. Preserve as reservas e siga a prioridade da fila. Se o lote bloquear, informe a dependência e avance apenas para uma tarefa independente já autorizada e atribuída. O coordenador distribui novos lotes.
3. Execute e valide no ambiente autorizado. Em coordenação somente leitura, confira as evidências e publique orientação apenas quando o pedido autorizar o canal e houver novidade que exija ação. Em trabalho de dados, diferencie transferência, extração, prévia, carga e aceite. Em publicação, diferencie CI, pacote, SHA servido e aceite. Use o procedimento vigente para HML, VPS final, cargas, migrações e permissões. Preserve dados privados fora do GitHub.
4. Devolva responsável, SHA ou versão, evidência, bloqueio e próximo passo. O coordenador consolida STATUS/HANDOFF e opera Git no checkout compartilhado. Cada executor devolve sua entrega e segue o fluxo Git da sua área isolada quando atribuída.
5. Prossiga com as etapas autorizadas na sessão sem depender de outro CONTINUE. Encerre com um ponto de retomada quando concluir, houver pausa, limite real de execução ou faltar dependência para todo o trabalho atribuído. Confira o resultado de operações iniciadas sempre que o ambiente permitir.

Use as demais skills como apoio técnico, dentro das regras do ERP e dos contratos vigentes.
