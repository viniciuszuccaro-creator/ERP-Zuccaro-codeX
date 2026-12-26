# Handoff atual

## Quadro de retomada

Atualize a linha da frente quando mudar a versão servida, o aceite, o
responsável ou a condição de desbloqueio. Confira o último recibo antes de
agir e vincule a evidência vigente na própria linha. Registre decisões e
recibos no [STATUS_DO_PROJETO](../STATUS_DO_PROJETO.md). O STATUS também indica onde consultar os repasses anteriores.

| Frente | Última evidência revisada | Próxima entrega |
| --- | --- | --- |
| VPS TESTE | API em `283178ab0`, banco ok no `/ready`. Candidata `3c193c58` em staging, com ensaio isolado de troca e retorno. | Nuvem/HML entrega aceite do executor, destino do retorno e backup. HD publica a candidata autorizada e verifica API/web, banco e login. [Recibo](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8097084003) |
| Legado | Lote `7959934841-clientes-01` em preparação. | SQL/Financeiro comprova corte e vínculo. Nuvem valida prévia e executor. HD aplica, relê e confere a retomada. [Inventário](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8095730694) |
| Base44 | Referência ERP Integra `12748216a63d`, com matriz inicial de rotas. | Nuvem fecha os recortes de paridade. HD verifica no navegador por empresa, perfil e período. [Rotas](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-8094523866) |
| Modo de execução | O proprietário solicitou instruções no chat para repasse manual após retirar o gatilho. | Respeitar o modo vigente. Registrar configurações, rodadas e resultados separadamente quando houver nova autorização. |

Procedimentos: [publicação e retorno](OPERACAO_DEV_VPS.md#publicação-e-retorno-na-vps-teste),
[migração e conciliação](../PLANO_GO_LIVE.md#migração-e-conciliação-do-legado).

## Notas preservadas da PR #712

## PRIORIDADE MÁXIMA — diagnóstico SSH + retomada 15 min (12/12/2026)
**Para Codex / HD Externo** (coordenação na [PR #601](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601)):
1. Diagnosticar a conexão SSH **anteriormente autorizada** (não reprovisionar; não gerar chave nova; não colar segredo no chat/GitHub).
2. Verificar a identidade configurada e a sessão privada vigentes (Runtime Secrets / alias canônico em `docs/OPERACAO_DEV_VPS.md`).
3. Verificar a retomada automática a cada **15 minutos**.
4. **Não** instalar monitores duplicados — uma instância; ver `docs/EQUIPE_601.md`.
5. Registrar no GitHub (#601 e tip deste HANDOFF) a **prova sanitizada** de funcionamento (ok/falha, identidade pública/fingerprint se já documentado, horário America/Sao_Paulo).
6. Proibido: publicar credenciais, alterar permissões/authorized_keys/sshd, deploy, carga HML.
**Estado Nuvem (Cursor):** neste Environment Cloud Agent os secrets `ERP_DEV_VPS_SSH_*` estão ausentes — a prova SSH operacional fica com o HD Externo no canal já autorizado. Desenvolvimento frontend independente continua em paralelo.

## Caixa PDV — fail-closed (Nuvem, paralelo) (12/12/2026)
[PR #712](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/712): esconde NF-e, boleto e botões de baixa sem permissão; grants canônicos `contas_receber`/`contas_pagar`. 72/72. Pedido SSH na #601. Sem VPS/SSH neste lote de código.
