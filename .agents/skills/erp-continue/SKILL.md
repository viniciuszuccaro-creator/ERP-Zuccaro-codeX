---
name: erp-continue
description: Retoma uma tarefa atribuída do ERP Zuccaro a partir do último ponto comprovado quando o usuário pede para continuar.
---

# Retomar trabalho no ERP Zuccaro

1. Leia a regra canônica em [AGENTS.md](../../../AGENTS.md) e o quadro de retomada
   em [HANDOFF_ATUAL](../../../docs/HANDOFF_ATUAL.md). Confirme o objetivo, o SHA,
   a atribuição, as reservas e o modo de execução vigente.
2. Compare o último recibo com o estado real. Execute a próxima etapa já
   autorizada. Se estiver bloqueada, avance em uma etapa independente e
   registre o impedimento reproduzido, responsável e condição de retomada.
3. Para publicação e carga, use os procedimentos vinculados no handoff.
   Confirme a evidência de cada etapa antes de atualizar seu estado.
4. Devolva resultado, evidência, dependência e próximo passo pelo canal
   autorizado. Uma retomada manual permanece no chat solicitado. Agendamento,
   novo repasse e execução em outro ambiente seguem o escopo vigente.

Para homologação visual, use os testes de navegador existentes e a ferramenta
de navegador disponível no ambiente autorizado. Aplique guias de acessibilidade
ou desempenho React ao recorte pertinente e valide as recomendações no runtime
real do ERP.
