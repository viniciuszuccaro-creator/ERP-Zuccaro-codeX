import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';
import { toast } from 'sonner';

const CAMPOS_SENSIVEIS = ['api_key', 'senha_certificado', 'arquivo_certificado'];

/**
 * Remove segredos antes de registrar histórico ou AuditLog (AGENTS.md §6/§7).
 */
export function sanitizarConfigParaAuditoria(obj) {
  if (!obj || typeof obj !== 'object') return obj ?? null;
  const copia = { ...obj };
  for (const campo of CAMPOS_SENSIVEIS) {
    if (copia[campo]) {
      copia[campo] = '[REDACTED]';
    }
  }
  return copia;
}

/**
 * Calcula dias restantes até a data civil `YYYY-MM-DD` no fuso `America/Sao_Paulo`.
 */
export function calcularDiasRestantesCertificado(dataValidade, hojeSp = null) {
  if (!dataValidade || typeof dataValidade !== 'string') return null;
  const match = dataValidade.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  const alvoMs = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const hojeStr = hojeSp || new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
  const hMatch = hojeStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!hMatch) return null;
  const hojeMs = Date.UTC(Number(hMatch[1]), Number(hMatch[2]) - 1, Number(hMatch[3]));
  return Math.floor((alvoMs - hojeMs) / (1000 * 60 * 60 * 24));
}

const ESTADO_INICIAL_CONFIG = {
  ambiente_nfe: 'Homologação',
  provedor_nf: 'Nenhum',
  api_url: '',
  api_key: '',
  serie_nfe: '1',
  serie_nfce: '1',
  serie_nfse: '1',
  proximo_numero_nfe: 1,
  proximo_numero_nfce: 1,
  proximo_numero_nfse: 1,
  certificado_tipo: 'A1',
  senha_certificado: '',
  data_validade_certificado: '',
  cfop_padrao_dentro_estado: '5102',
  cfop_padrao_fora_estado: '6102',
  aliquota_padrao_icms: 18,
  aliquota_padrao_pis: 1.65,
  aliquota_padrao_cofins: 7.6,
  aliquota_padrao_ipi: 0,
  aliquota_padrao_iss: 5,
  observacoes_padrao_nfe: '',
  emite_nfe: true,
  emite_nfce: false,
  emite_nfse: false,
  permite_emissao_sem_estoque: false,
};

/**
 * Hook de estado, queries e mutation de configuração fiscal por empresa.
 * Fail-closed por RBAC e escopo Grupo/Empresa, sem expor segredos em auditoria.
 */
export default function useConfigFiscal({ empresaId: empresaIdProp, groupId: groupIdProp } = {}) {
  const queryClient = useQueryClient();
  const { empresaAtual, grupoAtual, filterInContext, createInContext, updateInContext } = useContextoVisual();
  const { hasPermission, canEdit, isLoading: loadingPerms, user } = usePermissions();

  const empresaId = empresaIdProp || empresaAtual?.id || null;
  const groupId = groupIdProp || grupoAtual?.id || null;
  const podeConfigurar =
    !loadingPerms &&
    Boolean(
      hasPermission('Fiscal', 'tabelas_fiscais', 'configurar') ||
        canEdit('Fiscal', 'tabelas_fiscais')
    );

  const { data: empresa = null } = useQuery({
    queryKey: ['config-fiscal-empresa-info', groupId, empresaId],
    queryFn: async () => {
      const list = await base44.entities.Empresa.filter({ id: empresaId }, undefined, 1);
      return Array.isArray(list) ? list[0] || null : null;
    },
    enabled: Boolean(empresaId),
  });

  const { data: config = null } = useQuery({
    queryKey: ['config-fiscal', groupId, empresaId],
    queryFn: async () => {
      const list = await filterInContext('ConfigFiscalEmpresa', { empresa_id: empresaId }, undefined, 1);
      return Array.isArray(list) ? list[0] || null : null;
    },
    enabled: Boolean(empresaId),
  });

  const [formData, setFormData] = useState(ESTADO_INICIAL_CONFIG);

  useEffect(() => {
    if (!config) return;
    setFormData({
      ambiente_nfe: config.ambiente_nfe ?? config.ambiente ?? 'Homologação',
      provedor_nf: config.provedor_nf ?? 'Nenhum',
      api_url: config.api_url ?? '',
      api_key: config.api_key ?? '',
      serie_nfe: config.serie_nfe ?? '1',
      serie_nfce: config.serie_nfce ?? '1',
      serie_nfse: config.serie_nfse ?? '1',
      proximo_numero_nfe: config.proximo_numero_nfe ?? 1,
      proximo_numero_nfce: config.proximo_numero_nfce ?? 1,
      proximo_numero_nfse: config.proximo_numero_nfse ?? 1,
      certificado_tipo: config.certificado_tipo ?? 'A1',
      senha_certificado: config.senha_certificado ?? '',
      data_validade_certificado: config.data_validade_certificado ?? '',
      cfop_padrao_dentro_estado: config.cfop_padrao_dentro_estado ?? '5102',
      cfop_padrao_fora_estado: config.cfop_padrao_fora_estado ?? '6102',
      aliquota_padrao_icms: config.aliquota_padrao_icms ?? 18,
      aliquota_padrao_pis: config.aliquota_padrao_pis ?? 1.65,
      aliquota_padrao_cofins: config.aliquota_padrao_cofins ?? 7.6,
      aliquota_padrao_ipi: config.aliquota_padrao_ipi ?? 0,
      aliquota_padrao_iss: config.aliquota_padrao_iss ?? 5,
      observacoes_padrao_nfe: config.observacoes_padrao_nfe ?? '',
      emite_nfe: config.emite_nfe !== false,
      emite_nfce: Boolean(config.emite_nfce),
      emite_nfse: Boolean(config.emite_nfse),
      permite_emissao_sem_estoque: Boolean(config.permite_emissao_sem_estoque),
    });
  }, [config]);

  const salvarMutation = useMutation({
    mutationFn: async () => {
      if (!podeConfigurar) {
        throw new Error('Sem permissão para alterar configuração fiscal.');
      }
      if (!empresaId) {
        throw new Error('Selecione uma empresa antes de salvar a configuração fiscal.');
      }

      const diasExpiracao = calcularDiasRestantesCertificado(formData.data_validade_certificado);
      const alertas = [];
      if (diasExpiracao !== null && diasExpiracao < 30) {
        alertas.push({
          tipo: 'certificado_vencendo',
          mensagem: `Certificado expira em ${diasExpiracao} dias`,
          data: new Date().toISOString(),
        });
      }
      if (!formData.arquivo_certificado && formData.certificado_tipo === 'A1') {
        alertas.push({
          tipo: 'configuracao_incompleta',
          mensagem: 'Certificado A1 não enviado',
          data: new Date().toISOString(),
        });
      }

      const resolvedGroupId = groupId || empresa?.group_id || empresa?.grupo_id || null;
      const formSanitizado = sanitizarConfigParaAuditoria(formData);
      const anteriorSanitizado = sanitizarConfigParaAuditoria(config);

      const dadosCompletos = {
        empresa_id: empresaId,
        group_id: resolvedGroupId,
        empresa_nome: empresa?.nome_fantasia || empresa?.razao_social || '',
        razao_social: empresa?.razao_social || '',
        nome_fantasia: empresa?.nome_fantasia || '',
        cnpj: empresa?.cnpj || '',
        inscricao_estadual: empresa?.inscricao_estadual || '',
        inscricao_municipal: empresa?.inscricao_municipal || '',
        regime_tributario: empresa?.regime_tributario || 'Simples Nacional',
        cnpj_emitente: empresa?.cnpj || '',
        uf_emitente: empresa?.endereco?.estado || '',
        ...formData,
        certificado_expira_em_dias: diasExpiracao,
        alertas,
        data_ultima_verificacao_certificado: new Date().toISOString(),
        historico_alteracoes: [
          ...(Array.isArray(config?.historico_alteracoes) ? config.historico_alteracoes : []),
          {
            data: new Date().toISOString(),
            usuario: user?.email || 'Sistema',
            campo_alterado: 'configuracao_geral',
            valor_anterior: JSON.stringify(anteriorSanitizado || {}),
            valor_novo: JSON.stringify(formSanitizado),
          },
        ],
      };

      if (config?.id) {
        const result = await updateInContext('ConfigFiscalEmpresa', config.id, dadosCompletos);
        return { ...result, __auditAction: 'Edicao', __auditPrevious: anteriorSanitizado };
      }
      const result = await createInContext('ConfigFiscalEmpresa', dadosCompletos);
      return { ...result, __auditAction: 'Criacao', __auditPrevious: null };
    },
    onSuccess: async (result) => {
      queryClient.invalidateQueries({ queryKey: ['config-fiscal', groupId, empresaId] });
      try {
        await createInContext('AuditLog', {
          usuario: user?.full_name || user?.email || 'Sistema',
          usuario_id: user?.id || null,
          empresa_id: empresaId || null,
          group_id: groupId || empresa?.group_id || empresa?.grupo_id || null,
          acao: result?.__auditAction || 'Edicao',
          modulo: 'Fiscal',
          entidade: 'ConfigFiscalEmpresa',
          registro_id: result?.id || config?.id || null,
          descricao: 'Configuração fiscal da empresa salva',
          dados_anteriores: result?.__auditPrevious || null,
          dados_novos: sanitizarConfigParaAuditoria(formData),
          sucesso: true,
          data_hora: new Date().toISOString(),
        });
      } catch (auditErr) {
        console.error('[Fiscal] Falha ao auditar:', auditErr);
        toast.warning('Configuração salva, mas houve falha ao registrar log de auditoria.');
      }
      toast.success('Configuração fiscal salva!');
    },
    onError: (error) => {
      toast.error('Erro ao salvar configuração fiscal', {
        description: String(error?.message || error),
      });
    },
  });

  const diasRestantes = calcularDiasRestantesCertificado(formData.data_validade_certificado);
  const certificadoValido = diasRestantes !== null && diasRestantes > 0;

  return {
    empresa,
    config,
    formData,
    setFormData,
    salvarMutation,
    certificadoValido,
    diasRestantes,
    podeConfigurar,
  };
}
