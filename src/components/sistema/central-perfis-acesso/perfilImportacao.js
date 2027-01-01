import { formatoPermissoesPerfilValido } from './segregacaoPerfil.js';

const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
/** Valida a estrutura do arquivo antes de enviar qualquer perfil para gravação. */
export function lerPerfisImportados(dados) {
  if (!Array.isArray(dados?.perfis) || !dados.perfis.length) {
    throw new Error('Arquivo sem perfis válidos para importar.');
  }
  return dados.perfis.map((perfil, indice) => {
    if (!isObject(perfil)) throw new Error(`Perfil ${indice + 1} inválido.`);
    const { nome_perfil, descricao, nivel_perfil, permissoes, ativo } = perfil;
    if (typeof nome_perfil !== 'string' || !nome_perfil.trim()
      || (descricao != null && typeof descricao !== 'string')
      || (nivel_perfil != null && typeof nivel_perfil !== 'string')
      || (ativo != null && typeof ativo !== 'boolean')
      || (permissoes != null && !formatoPermissoesPerfilValido(permissoes))) {
      throw new Error(`Perfil ${indice + 1} contém campos inválidos.`);
    }
    return {
      nome_perfil: nome_perfil.trim(),
      descricao: descricao ?? '',
      nivel_perfil: nivel_perfil || 'Operacional',
      permissoes: permissoes ?? {},
      ativo: ativo ?? true,
    };
  });
}

export function montarArquivoPerfis(perfis, dataExportacao = new Date().toISOString()) {
  return {
    versao: '1.0',
    data_exportacao: dataExportacao,
    perfis: lerPerfisImportados({ perfis }),
  };
}
