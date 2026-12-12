# MCP de consulta da HML

Proposta isolada para o operador da homologação. Não muda o bootstrap, o banco
ou o proxy do ERP. Não requer o computador do HD ligado durante a consulta.
Não instalar em produção. A ativação na VPS final exige outra configuração,
credenciais próprias e aceite da HML pelo proprietário.

## O que retorna

- `hml_saude` coteja a versão da API em `/health` e `/ready` e exige banco pronto.
- `hml_clientes_habilitados` retorna a quantidade de clientes que podem operar
  na empresa fixada para a credencial. O endpoint de Clientes com `limit=0`
  conta cadastros do Grupo. Para contar vínculos elegíveis, esta versão pede
  a menor página operacional permitida, valida a empresa e usa o total da API.
  Uma linha pode transitar pelo processo. Ela não vai para o cliente MCP nem
  para os logs. Se o requisito for zero linhas até no transporte interno,
  adiar a ativação dessa consulta até a API oferecer contagem operacional sem linhas.
- Sem parâmetros, escrita, SQL, acesso SSH ou seleção de destino pelo cliente.
  Falha, falta de permissão ou escopo divergente nunca viram total zero.

## Ensaio isolado

Usar Linux e Node 22 ou superior atualizado, sem instalar dependências.
Executar `node --test scripts/erp-mcp-hml.test.mjs` na raiz. Testes sintéticos.
O servidor roda com `node scripts/erp-mcp-hml.mjs`. O HD é o único operador.

## Preparação na HML

1. Confirmar versão, espaço, proteção e retorno. Usar o proxy HTTPS existente
   e conferir os caminhos reais da API. Não trocar a versão do ERP para ensaiar.
   Reservar somente o caminho exato `/mcp` se disponível. Nenhuma porta pública
   adicional. Validar a configuração do proxy antes de recarregar.
2. Executar como usuário de serviço sem privilégios, sem acesso a chaves SSH,
   banco, volumes do ERP ou socket Docker. Ouvir só em 127.0.0.1:18761.
   Definir ERP_HML_ORIGIN com a origem HTTPS canônica sem barra final,
   resolvida pela VPS. Preservar Host e Origin no proxy, sem redirecionar
   para outros serviços. Aplicar limite de taxa e tamanho no proxy. Não
   registrar cabeçalhos, parâmetros, conteúdo das respostas ou solicitações.
3. Usar um principal de consulta aprovado com permissão mínima para Clientes,
   uma empresa por instância e uma credencial MCP exclusiva por responsável.
   O servidor autentica a chave da ponte pelo hash e usa uma sessão diferente
   na API. Não delegar uma conta administrativa. Não compartilhar a chave entre
   pessoas nem disponibilizar o serviço como intermediário público sem controle.
4. Injetar ERP_MCP_GRANT como caminho absoluto para um JSON de execução em
   diretório privado, arquivo regular do usuário de serviço, modo 0600.
   Campos obrigatórios são `environment` igual a `hml`, `profile`, `group`,
   `company` (UUIDs validados pela API), `validUntil` (epoch em milissegundos),
   `apiToken` (sessão de leitura do ERP) e `keyHash` (SHA-256 hexadecimal
   minúsculo da chave MCP aleatória de 32 bytes codificada em base64url sem
   padding, hash do texto sem nova linha). A chave original fica no cofre do
   cliente. Nunca colocar credenciais no Git, chat, Drive ou argumentos.
   Não registrar valor de sessão, nem ao preparar o arquivo.
5. Esta versão não emite OAuth nem renova a sessão do ERP. Usar um cliente
   compatível com Bearer pré-configurado e a rotina protegida de renovação
   do operador. Limitar a validade à da sessão. Antes de operação contínua,
   comprovar renovação e revogação com troca atômica do arquivo, sem interação
   no computador pessoal. Sem essa prova, manter como piloto de curta duração.
   Auditar em destino interno restrito com retenção limitada. Os registros
   contêm identificadores de escopo, correlação e resultado. Não exportar à PR.

## Aceite e retorno

Registrar o endereço HTTPS completo do MCP no cliente da Nuvem com o token
provido pelo cofre. Confirmar suporte do cliente antes da publicação.
Verificar inicialização, descoberta das duas ferramentas, status, versão
e contagem contra a API no mesmo contexto. Ensaiar recusa sem chave, com
credencial vencida e com perfil sem acesso à empresa. Repetir em outra
empresa autorizada, com credencial distinta e sem reusar resultados.
Com o PC desligado, repetir após a renovação. Nunca publicar totais ou IDs.
Se houver erro, retirar só a rota isolada, parar a ponte, revogar sua chave
e revalidar a saúde do ERP. Preservar acesso anterior e backups.
