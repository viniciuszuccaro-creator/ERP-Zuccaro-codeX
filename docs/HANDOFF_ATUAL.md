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

## Notas preservadas da PR #664

**Sincronizador para HD externo — candidata do Codex.** A cópia gerenciada pode apontar para uma subpasta privada do `D:` no Windows. O guard mantém a prova de ACL, origem, caminho regular, espaço, restauração e tamanho/SHA-256 antes do ACK. Outros consumidores, inclusive A1, mantêm a regra anterior. Os 8/8 testes locais passaram. A contraprova do sincronizador simulou o transporte e confirmou que bytes divergentes não geram ACK, enquanto a cópia íntegra é relida e gera recibo. Próximo: HD Externo valida a ACL real e, em clone autorizado, confirma leitura de volta, hash e ACK para backup gerenciado já restaurado. O ACK vigente de `3e7ce19f` requer seu tar e recibo correspondentes no diretório gerenciado da VPS. A candidata de sincronização não substitui a regra de proteção fresca.

Com 21.607.890.944 bytes livres após staging de Clientes, faltam 135.380.993 bytes para o limite inicial do agendador e 1.155.044.422 bytes para o mínimo de captura/restauração gerenciada. Atualizar a medição antes de operar.

**Recuperação pelo Drive — prova sintética da Nuvem.** Uma cópia criptografada de 1.936 bytes foi enviada à pasta privada, recuperada e comparada pelo SHA-256. A descriptografia produziu 1.917 bytes idênticos ao dump de origem. PostgreSQL 16 sem rede restaurou 2/2 registros, inclusive os zeros à esquerda. Cifrado e dump recuperado ocuparam 4.096 bytes alocados cada. A base após restauração mediu 7.814.167 bytes, com relação de teste de 32.768 bytes. Esses são números do ensaio sintético; WAL, volumes e artefatos da HML têm dimensionamento próprio. Chave e recibo detalhado do Drive permanecem privados.

| Operação | Evidência e proteção aplicável |
| --- | --- |
| Instalar `117b6ac0` | Staging já medido pelo HD Externo em 29.827.072 bytes alocados. Verificar folga do runtime novo e proteção restaurável pelo procedimento vigente. A contraprova do Drive não gera ACK para a HML. |
| Retornar API/web | Usar o par e a configuração preservados de `1936c057`, sem restauração de banco. Confirmar com HD Externo espaço incremental para logs/temporários e disponibilidade das imagens ou contêineres preservados. |
| Restaurar banco | O HD Externo verifica integridade e restauração da cópia específica com ambiente isolado. Para o fluxo gerenciado na VPS, permanece o mínimo de 22.762.935.366 bytes livres no recorte medido. A cópia do Drive é redundância recuperável, sujeita à confirmação do arquivo real e à admissão no procedimento aplicável. |
| R2 | Revalidar proteção gerenciada fixada, pré-imagens, folga e autorização por lote. A prova sintética de recuperação não libera escrita. |
