# Integração do executor da VPS TESTE

O módulo `hml-runtime-switch.mjs` recebe o plano autorizado da janela e um
adaptador do host. O adaptador deve reutilizar os procedimentos de publicação
e retorno aprovados pela HML. A interface abaixo permite revisá-lo sem
incluir identidade de acesso, localização de arquivos privados ou credenciais
no repositório.

| Método | Contrato |
| --- | --- |
| `inspect()` | Lê a identidade efetiva do host, os SHA-256 dos artefatos, os marcadores servidos, a prontidão do banco e os aliases reais de API e web. O cálculo de capacidade usa os volumes efetivos do staging, da extração e do retorno conforme a #958. Esta operação é somente leitura. |
| `inspectIdentity()` | Lê a identidade efetiva da VPS TESTE por meio de uma fonte administrativa local vinculada ao host. Precisa funcionar com a API, a web e suas sondas indisponíveis. Nunca derive a identidade do valor esperado do plano. O retorno recusa identidade divergente antes de restaurar qualquer serviço. |
| `inspectArtifacts()` | Confere os artefatos locais e retorna os SHA-256 do candidato e do retorno. O retorno explícito exige que esta operação funcione com as sondas e os contêineres indisponíveis. |
| `prepareRollback()` | Confere os dois comandos de restauração sob a trava, antes de qualquer alteração em API ou web. |
| `withLock(run)` | Mantém a trava exclusiva de publicação do host durante a verificação, a troca e eventual retorno. Libera a trava em caso de sucesso ou erro. |
| `restorationReceipt()` | Lê o recibo do HD para o backup designado. Confere procedência pelo canal autorizado, identidade da janela, SHA-256 do backup e prova da restauração em destino isolado. |
| `rollbackReceipt()` | Lê o recibo do ensaio operacional no destino autorizado. Confere o par, os hashes, API e web na versão de retorno, os aliases e as respostas de saúde e prontidão. |
| `activate(service, sha, aliases)` | Ativa somente o serviço indicado com o artefato já conferido. Conserva os aliases daquele serviço. |
| `restore(service, sha, aliases)` | Recupera o serviço indicado a partir do retorno conferido. Pode ser chamado após falha parcial ou após a outra recuperação falhar. |

No retorno explícito, o executor confere identidade, artefatos e comandos
antes de consultar o runtime. Se a consulta inicial estiver indisponível,
usa os aliases aprovados no plano. Se a consulta retornar marcadores
inválidos, aliases ausentes ou revisão fora da janela, interrompe a
operação. O retorno só é confirmado após conferir a revisão servida pelos
dois serviços, os aliases, a saúde e a prontidão do banco.

Carregue o plano e os recibos pela via privada aprovada. Para a janela vigente,
o plano vincula o destino TESTE, o candidato `aabbdf09`, o retorno
`283178ab0`, os hashes dos dois artefatos e do backup designado, além dos
aliases esperados por serviço. O alias `erp-api` pertence à API.

O adaptador expõe três operações manuais, `preflight`, `switch` e
`rollback`. A troca exige o recibo do backup real restaurado em isolamento
e o recibo do ensaio de retorno. Ao ligar o adaptador, reproduza a recusa por
destino divergente e recibo ausente, a falha parcial de API e de web e a
recuperação dos dois marcadores. Confirme a prontidão do banco e o alias da API
no destino. Depois da troca autorizada, registre o login autenticado e o aceite
de Cadastros separadamente.

Execute `node --test tests/hml-runtime-switch.test.js` no checkout para
verificar a lógica com o adaptador simulado. Os testes de integração do host,
a revisão HML e o backup real permanecem requisitos para uso em TESTE.

## Entrada manual no Linux

O módulo privado do adaptador deve exportar `createHost()`, que retorna a
interface da tabela. Use o caminho absoluto da revisão aprovada. O plano JSON
deve pertencer ao usuário do executor e ter permissões privadas, por exemplo
`0600`. Mantenha plano e adaptador fora do Git.

```sh
node scripts/vps/hml-runtime-switch-cli.mjs preflight /caminho/privado/plano.json /caminho/privado/adaptador.mjs
```

Substitua `preflight` por `switch` ou `rollback` somente para a operação
autorizada no recibo da janela. O comando imprime o estado e o SHA verificado,
ou um código de falha sanitizado com saída diferente de zero.

## Adaptador Linux versionado

O adaptador `hml-linux-runtime-adapter.mjs` lê o perfil privado indicado por
`ERP_HML_LINUX_PROFILE`. Use um arquivo regular, de propriedade do operador
e com modo `0600`. A HML fornece o perfil aprovado com estes campos:

- `identity` contém `environment` igual a `TESTE`, `targetId`, `hostname` e
  `machineIdDigest`. O digest é o SHA-256 do conteúdo de `/etc/machine-id`
  sem a quebra de linha, conferido no canal administrativo.
- `origin` é a origem HTTPS do proxy TESTE ou HTTP em loopback. O adaptador
  consulta `/api/v1/meta`, `/.well-known/erp-version.json`, `/health` e
  `/ready`. A versão da API vem de `config.version` e o banco de
  `database` igual a `ok`.
- `network` e `containers.api` / `containers.web` identificam a rede e os
  contêineres locais. Docker é consultado pelo socket Unix local.
- `candidateTar`, `rollbackZip` e `capacityPlan` apontam aos artefatos e
  aos orçamentos privados de extração, aplicação, backup e retorno.
- `lockPath` é o diretório de trava exclusivo da operação, em área privada
  do host. `restorationReceipt` e `rollbackReceipt` são arquivos JSON
  privados produzidos e conferidos pelo operador autorizado.
- `commands.activate.api`, `commands.activate.web`, `commands.restore.api`
  e `commands.restore.web` apontam a executáveis revisados. Cada entrada
  contém `executable` absoluto, `args` e `sha256`. Os executáveis recebem
  `ERP_HML_EXPECTED_SHA` e `ERP_HML_ALIASES_JSON` e devem aplicar somente o
  serviço indicado. O pré-voo Linux confere o SHA-256 e a permissão de
  execução das quatro entradas. Uma falha identifica a entrada do perfil,
  como `commands.restore.web`. A troca confere novamente os comandos sob
  a trava e chama os executáveis diretamente.
- A inspeção Docker separa o nome do contêiner dos aliases explícitos.
  Um endpoint da web com `Aliases: null` representa uma lista vazia.
  O alias `erp-api` é obrigatório na API e vedado na web, inclusive após
  a troca ou o retorno. O adaptador também confere os serviços pelo proxy.

No host, use Node.js compatível com o projeto, Docker CLI, tar e unzip.
Comece pelo pré-voo e valide os volumes reais. O módulo faz extração temporária
para conferência de artefatos e preserva os serviços nesse modo.

```sh
ERP_HML_LINUX_PROFILE=/caminho/privado/perfil-teste.json \
  node scripts/vps/hml-runtime-switch-cli.mjs preflight \
  /caminho/privado/plano.json "$PWD/scripts/vps/hml-linux-runtime-adapter.mjs"
```

Aprovação do perfil, revisão dos executáveis, recibos reais e ensaio no
destino são requisitos da operação. O teste sintético injeta sondas e
comandos simulados para verificar as decisões do adaptador.
