/**
 * Biblioteca de Integração NF-e Real
 * Suporta: eNotas.io, NFe.io, Focus NFe
 */

import { base44 } from '@/api/base44Client';
import { normalizeIdentifier } from '@/components/lib/contextoMultiempresaPolicy';
import { inspectIntegrationConfig, readOwnedIntegrationRecord } from './integrationConfigurationPolicy';

/**
 * Verifica se a integração está configurada
 */
async function verificarConfiguracao(empresaId, groupId) {
  const scopedEmpresaId = normalizeIdentifier(empresaId);
  const scopedGroupId = normalizeIdentifier(groupId);
  if (!scopedEmpresaId || !scopedGroupId) {
    return { configurado: false, erro: 'Grupo e empresa obrigatorios para configuracao de integracoes' };
  }

  const chave = `integracoes_${scopedEmpresaId}`;
  const registros = await base44.entities.ConfiguracaoSistema.filter({ chave, categoria: 'Integracoes', empresa_id: scopedEmpresaId, group_id: scopedGroupId }, undefined, 1);

  const cfg = readOwnedIntegrationRecord(registros, scopedEmpresaId, scopedGroupId);
  if (!cfg) {
    return { configurado: false, erro: 'Configuração de integrações não encontrada' };
  }

  const integracao = cfg.integracao_nfe || {};
  const estado = inspectIntegrationConfig(integracao, 'integracao_nfe');

  if (!estado.ativo) {
    return { configurado: false, erro: 'Integração NF-e não está ativa', config: cfg };
  }

  if (!estado.configurado) {
    return { configurado: false, erro: 'API Key não configurada', config: cfg };
  }

  return { configurado: true, config: cfg, integracao };
}

/**
 * Emitir NF-e via eNotas.io
 */
async function emitirNFeENotas(nfe, config) {
  const { data } = await base44.functions.invoke('nfeActions', { action: 'emitir', nfe });
  return data;
}

/**
 * Emitir NF-e via NFe.io
 */
async function emitirNFeNFeIO(nfe, config) {
  const { data } = await base44.functions.invoke('nfeActions', { action: 'emitir', nfe });
  return data;
}

/**
 * Consultar Status NF-e
 */
async function consultarStatusNFe(nfeId, empresaId, chaveAcesso) {
  const { data } = await base44.functions.invoke('nfeActions', { action: 'status', nfeId, empresaId, chaveAcesso });
  return data;
}

/**
 * Cancelar NF-e
 */
export async function cancelarNFe(nfeId, empresaId, justificativa) {
  const { data } = await base44.functions.invoke('nfeActions', { action: 'cancelar', nfeId, empresaId, justificativa });
  return data;
}

/**
 * Emitir Carta de Correção
 */
async function emitirCartaCorrecao(nfeId, empresaId, correcao) {
  const { data } = await base44.functions.invoke('nfeActions', { action: 'carta', nfeId, empresaId, correcao });
  return data;
}

/**
 * Função principal de emissão
 */
export async function emitirNFe(nfe, empresaId) {
  const { data } = await base44.functions.invoke('nfeActions', { action: 'emitir', nfe, empresaId });
  return data;
}

/**
  * Gerar chave de acesso simulada (44 dígitos)
  */
function gerarChaveAcessoSimulada() {
  const uf = '35'; // SP
  const aamm = new Date().toISOString().substr(2, 5).replace('-', '');
  const cnpj = '00000000000000';
  const mod = '55';
  const serie = '001';
  const numero = String(Math.floor(Math.random() * 999999999)).padStart(9, '0');
  const tpEmis = '1';
  const codigo = String(Math.floor(Math.random() * 99999999)).padStart(8, '0');
  
  const chave = uf + aamm + cnpj + mod + serie + numero + tpEmis + codigo;
  const dv = calcularDVChave(chave);
  
  return chave + dv;
}

/**
 * Calcular dígito verificador da chave
 */
function calcularDVChave(chave) {
  const multiplicadores = [4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  let soma = 0;
  
  for (let i = 0; i < 43; i++) {
    soma += parseInt(chave[i]) * multiplicadores[i];
  }
  
  const resto = soma % 11;
  return resto === 0 || resto === 1 ? 0 : 11 - resto;
}

export default {
  emitirNFe,
  consultarStatusNFe,
  cancelarNFe,
  emitirCartaCorrecao,
  verificarConfiguracao
};