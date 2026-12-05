---
name: erp-continue
description: "Retoma e executa o trabalho pendente do ERP Zuccaro a partir do último checkpoint comprovado. Use quando o usuário disser CONTINUE, continue, continuar, retome ou pedir explicitamente para usar erp-continue no ERP."
---

# Continuar o ERP Zuccaro

1. Leia `AGENTS.md`, o topo de `STATUS_DO_PROJETO.md` e `docs/HANDOFF_ATUAL.md`. Consulte a seção aplicável de `PLANO_GO_LIVE.md`. Preserve o objetivo e as restrições mais recentes do usuário. Confira a branch, o SHA, o trabalho local pendente e a evidência mais recente antes de repetir uma ação.
2. Retome o primeiro passo executável da frente ativa. Use a prioridade e o responsável da fila oficial. Em caso de bloqueio, registre o insumo faltante e avance para a próxima frente independente dentro do seu papel. Preserve trabalho de terceiros e um responsável por operação.
3. Execute o passo, valide a saída no ambiente correto e registre evidência. Para o legado, diferencie arquivo recebido, extração, conciliação, prévia, carga em HML e aceite com login. Preserve códigos de origem e dados privados fora do GitHub. Para versões, diferencie CI, pacote, SHA servido e aceite. Siga os controles de escrita, acesso e publicação vigentes. A VPS final depende do aceite em HML.
4. Continue com as etapas liberadas na mesma sessão. Use as skills pertinentes ao trabalho da vez. Preserve a divisão de responsabilidades: Nuvem integra e prepara a versão, HD Externo opera dados e VPS, Cursor implementa e valida a interface conforme os contratos acordados.
5. Ao concluir uma rodada, registre o que foi executado, quem é o responsável, SHA ou versão, evidência verificável, bloqueio e próximo passo na fila existente. Se houver uma operação já iniciada, confira o resultado antes de encerrar. Pare quando concluir o objetivo, faltar uma dependência concreta em todas as frentes autorizadas ou o usuário pedir pausa.

Trate CONTINUE como retomada do objetivo vigente dentro das autorizações existentes. Resuma o avanço comprovado e o que ficou pendente. Em verificações de coordenação, encaminhe somente mudanças comprovadas pelo canal autorizado e evite instruções duplicadas.
