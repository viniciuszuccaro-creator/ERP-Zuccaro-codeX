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
| `withLock(run)` | Mantém a trava exclusiva de publicação do host durante a verificação, a troca e eventual retorno. Libera a trava em caso de sucesso ou erro. |
| `restorationReceipt()` | Lê o recibo do HD para o backup designado. Confere procedência pelo canal autorizado, identidade da janela, SHA-256 do backup e prova da restauração em destino isolado. |
| `rollbackReceipt()` | Lê o recibo do ensaio operacional no destino autorizado. Confere o par, os hashes, API e web na versão de retorno, os aliases e as respostas de saúde e prontidão. |
| `activate(service, sha, aliases)` | Ativa somente o serviço indicado com o artefato já conferido. Conserva os aliases daquele serviço. |
| `restore(service, sha, aliases)` | Recupera o serviço indicado a partir do retorno conferido. Pode ser chamado após falha parcial ou após a outra recuperação falhar. |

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
