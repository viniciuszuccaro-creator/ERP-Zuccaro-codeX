# Prévia fiscal R2 em HML

Em 14/12/2026, API e web servem `283178ab0`. O supervisor privado conferiu oito artefatos offline. Ele fixa a API `1936c057`. A ponte fixa o backup `3e7ce19f` e 38 provas. O HD registrou a proteção `6c94dec0` com 39 provas. A prévia operacional da ponte atual está bloqueada. [Recibo](https://github.com/viniciuszuccaro-creator/ERP-Zuccaro-codeX/pull/601#issuecomment-7696171233)

## Identidade e decisão

- Preservar os 1.469 locais fiscais incompletos e inativos, manifesto `9e310bb0` e índice `6241d9ce`. O escopo histórico da decisão cobre esse lote na HML e o operador HD Externo. A prova para o novo corte deve indicar expressamente a qual pacote, destino e proteção se aplica. Registrar a decisão de escrita separadamente da prévia.
- Comparar o conjunto de nomes qualificados das 38 provas antigas com o conjunto das 39 atuais. Identificar cada tabela adicionada, removida ou renomeada. Validar identidade do banco, schema, cluster, imagem e papel. No corte atual, exigir que cada nome qualificado, contagem e hash de conteúdo coincida entre a proteção restaurada e o snapshot de verificação. O total de tabelas serve como controle adicional.
- O HD entrega no canal privado a interface de verificação do supervisor e da ponte, os SHA-256 integrais e a lista de nomes qualificados das duas gerações. A Nuvem prepara uma revisão de prévia a partir dos bytes conferidos. Conservar os artefatos e os recibos antigos.

## Ensaio e repasse

1. Em clone descartável, usar somente dados sintéticos. Conferir o pacote offline, a prova de restauração e o comparação por nome qualificado. Exercitar quatro recusas independentes: pacote, schema, destino e backup divergentes. Incluir a troca de uma tabela mantendo 39 entradas.
2. Na execução autorizada pelo HD, fixar o par API/web servido e a proteção do mesmo corte. Rodar a prévia com papel efetivo autorizado, transação READ ONLY e RLS ativa. Conferir as 1.469 pré-imagens e contar colisões, checkpoints, auditorias, políticas e ACLs. Confirmar a reserva de espaço vigente.
3. Publicar na #601 apenas o identificador do verificador, os hashes sanitizados e os totais. O recibo da prévia termina antes da abertura da janela e da gravação do lote. R3 mantém manifesto e decisão próprios.
