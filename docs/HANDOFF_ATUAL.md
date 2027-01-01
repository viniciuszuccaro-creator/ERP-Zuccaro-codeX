# Handoff atual

## Quadro de retomada

Atualize a linha da frente quando mudar a versão servida, o aceite, o
responsável ou a condição de desbloqueio. Confira o último recibo antes de
agir e vincule a evidência vigente na própria linha. Registre decisões e
recibos no [STATUS_DO_PROJETO](../STATUS_DO_PROJETO.md). O STATUS também indica onde consultar os repasses anteriores.

**Destino único para homologação:** `D:\ERP-Zuccaro-Homologacao-Local` no Windows (branch `codex/homologacao-local-20261229`, atualizada pelo executor `"ERP ZUCCARO - HD Externo"` via `git fetch origin && git checkout codex/homologacao-local-20261229 && git pull --ff-only origin codex/homologacao-local-20261229`). Encaminhe todas as novas entregas de teste para esse projeto. A VPS fica reservada ao ERP final. Qualquer publicação nela requer o OK explícito do proprietário para o SHA e o pacote que passaram pela homologação local.

**Canal oficial de repasses e recibos:** [#1146](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/issues/1146). A #601 permanece como referência histórica.

| Frente | Última evidência revisada | Próxima entrega |
| --- | --- | --- |
| Homologação local | Branch `codex/homologacao-local-20261229` em `f18cee1f` (inclui [#1292](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/1292) — padronização do modal de clientes). Base anterior `4e1b58964` passou nos cinco grupos de CI. [Execução](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/actions/runs/52649145926) | No Windows (`D:\ERP-Zuccaro-Homologacao-Local`), o executor `"ERP ZUCCARO - HD Externo"` atualiza a partir de `codex/homologacao-local-20261229` e registra SHA, resultado dos testes e possibilidade de retorno. Validar login e leitura em duas sessões de empresas distintas. |
| Integração e pacote | A composição da [#1145](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/1145) reúne pré-voo, Legado/Base44 e Dashboard/Financeiro. | Integrar os recortes aprovados à branch de homologação e validar o conjunto antes de atualizar o projeto Windows. Registrar separadamente CI, revisão instalada e aceite local. |
| Legado | Backup oficial de 28/12/2026. O recibo de homologação local registra que o anexo de EMP03 e EXETPS depende da identidade SQL autorizada. [Recibo](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/issues/1146#issuecomment-8205443741) | Restaurar em ambiente isolado autorizado, confirmar origem, vínculo e corte e comparar os totais com o recorte ativo antes de aceitar qualquer carga. |
| Base44 | A matriz de paridade estática do ERP Integra em `7f35614e` foi integrada na [#1143](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/1143). | Conferir na homologação local os recortes e rotas instalados por perfil, empresa e período. |
| ERP final | Publicação condicionada ao OK do proprietário. | Após o OK, publicar na VPS o artefato aprovado e registrar versão, verificação de saúde e retorno. |

O [histórico do projeto](../STATUS_DO_PROJETO.md) preserva os recibos anteriores.
