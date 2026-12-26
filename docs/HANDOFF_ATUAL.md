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

## Notas preservadas da PR #714

## HD Externo — preço por cliente #711 7/7 (12/12/2026, America/Sao_Paulo)
Recibo [7661949922](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7661949922) em `283178ab0`: 7/7 isolados em `resolveClientPrice` (formato, guards, repositórios simulados). Negar `tabela_preco`/`cliente_empresa` impede vínculo; ausente/inativo/bloqueado/desabilitado impede preço; caso apto preserva escopo/tabela/produto/unidade/data/retorno zero. `getEmpresaLinkById` com filtros ID/Grupo/Empresa/ativo (estático). Sem SQL/RBAC real. Próximo HD: consumidor comercial interno + pré-condições de autorização, separado da rota Cadastros. Sem HML. SSH/15min permanece no HD (sem monitor duplicado).

## Nuvem — #714 pronta para integração (12/12/2026, America/Sao_Paulo)
Revisão [7661933558](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7661933558): `9d029b65a` sobre `283178ab0` — TS2339 ok; 21/21 sintéticos; CI/push verdes; typecheck; frontend 3.174/3.174. Aguarda integração. Sem HML.

## Nuvem — #714 typecheck submit unknown (12/12/2026)
Pedido #601 [7661824557](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7661824557): submit diferencia canônico vs `{oportunidade,tipoConversao}` antes do acesso (TS2339). Sem HML.

## HD Externo — escopo Preços #711 7/7 (12/12/2026, America/Sao_Paulo)
Recibo [7661732147](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7661732147) em `283178ab0`: 7/7 in-memory (list/prepare/assertPermission; guards+repositório simulados). Grupo/Empresa ausentes ou divergentes bloqueiam antes/no vínculo; permissão negada impede dados; positivo: vínculo → `Cadastros.tabela_preco.visualizar` → leitura no escopo. Sem sessão/RBAC reais. Próximo HD: resolução comercial de preço por cliente (vínculo Empresa + permissão) em simulação. Sem HML.

## Nuvem — #714 seletor bloqueado em pending/sucesso (12/12/2026)
Pedido #601 [7661703198](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7661703198): `Select` “Converter em” com `disabled={pending||Boolean(result)}` (libera no erro). Sem HML.

## Nuvem — #714 trava comum no clique + hash stage45 (12/12/2026)
Pedido #601 [7661658935](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7661658935): `acquireConversionGate` no clique (dois modais do mesmo ID → um envio); hash `crmFormSubmission.js` atualizado no contrato session-native. Sem HML.

## Nuvem — #714 limpeza do mapa de travas (12/12/2026)
Pedido #601 [7661547792](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7661547792): mapa por ID só com waiters ativos (retain/release); 1.000 montagens sem envio → 0 entradas; limpa em sucesso e erro; remount com pending continua envio único. Sem HML.

## HD Externo — SSH/15 min + listagem preços #711 (19h54 BRT, 12/12/2026)
Recibo [7661522082](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7661522082) ao pedido [7661493817](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7661493817):
- Retomada nativa ACTIVE/15 min com execuções consecutivas; **um** monitor de saúde separado — sem duplicar.
- Perfil SSH inalterado: sem correspondência pública com a referência; identidade de runtime indisponível neste executor; sem retry/login recusado; sem alterar acessos. Sessão já autorizada precisa estar no executor correto para prova de leitura.
- #711 `283178ab0`: 5/5 cenários isolados de listagem de preços (handler/métodos compilados; Grupo/Empresa da query não substituem contexto; limites 1–200, padrão 50; offset ≥0; hasMore; sem consulta após negativa). Sem RBAC real. Próximo HD: preparação de escopo no serviço com autorização simulada. Sem HML.
Nuvem não tenta SSH (secrets `ERP_DEV_VPS_SSH_*` ausentes neste Environment).

## Nuvem — #714 gate: intenção distinta não herda sucesso (12/12/2026)
Contraprova #601 [7661511230](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7661511230): join da trava devolvia o resultado do Orçamento pendente ao Pedido no remount. `createCrmFormSubmissionGate` agora só compartilha a promessa se o payload for idêntico; intenção distinta rejeita sem segunda escrita nem `setResult` falso. Teste novo no form-submission. Sem HML.

## PRIORIDADE MÁXIMA — SSH + retomada 15 min → HD Externo (12/12/2026, America/Sao_Paulo)
Pedido do proprietário encaminhado na [#601](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7660604719). Escopo: diagnosticar SSH **já autorizado**; conferir identidade e sessão privada; conferir retomada automática a cada 15 minutos; **não** instalar monitores duplicados; registrar prova sanitizada no GitHub; **não** publicar credenciais, alterar permissões/`authorized_keys` nem deploy.
Estado consolidado (recibos HD):
- Monitor único ACTIVE/15 min; **retomada nativa pós-ajuste comprovada** às 19h09 BRT ([7660877801](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7660877801)).
- SSH **bloqueado**: chave pública do perfil ≠ referência documentada; sem retry; sem mudar acessos ([7660646608](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7660646608)).
- Nuvem: secrets `ERP_DEV_VPS_SSH_*` **ausentes** neste Environment — prova remota permanece com o HD no canal previamente autorizado. Sem segunda instância de monitor.
Próximo HD: prova remota só com perfil previamente autorizado verificável; contratos de preços sintéticos no artefato #711. Sem HML neste tip.

## Nuvem — ConverterOportunidade: dismiss durante pending (12/12/2026)
Correção da fila [#601 7661425316](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7661425316) na base `283178ab0`, branch `cursor/converter-oportunidade-pending-dismiss-3cfd`. Gate por oportunidade + `pendingRef`; Escape/fora/X e `onOpenChange` bloqueados durante pending; remount não inicia segunda escrita; libera após erro. `windowMode` preservado. Teste montado em `tests/crm-conversao-consumer.test.js`. Sem HML/deploy.

## Cursor — revisão CRM KPIs amostra vs total (12/12/2026)
Pedido [#601 7661427150](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7661427150), só leitura em `283178ab0`. `CRM.jsx` L53–59: `filtrarPorContexto('Oportunidade', …, 100)`. `useCRMDerivedData.jsx` deriva `totalOportunidades`, abertas, pipeline, ponderado e conversão **somente do array recebido** (`.length` / filtros). `KPIsCRM.jsx` exibe esses números como se fossem totais. Com 101 oportunidades e a única `Ganho` na posição 101, a amostra de 100 reporta conversão 0% e total 100 — não distingue amostra de universo, nem erro de zero. Não há `countEntities` paralelo para Oportunidade (existe só para Cliente L85–97). Sem alteração de código nesta revisão.
