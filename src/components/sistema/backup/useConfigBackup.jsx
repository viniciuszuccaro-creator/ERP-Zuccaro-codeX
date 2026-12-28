import { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { useUser } from "@/components/lib/UserContext";
import usePermissions from "@/components/lib/usePermissions";
import { sanitizeOnWrite } from "@/components/lib/sanitizeOnWrite";
import { avaliarReciboBackup } from "@/components/lib/viradaProducaoPolicy";

export default function useConfigBackup({ empresaId, grupoId } = {}) {
  const queryClient = useQueryClient();
  const { user } = useUser();
  const { empresaAtual, grupoAtual, contexto } = useContextoVisual();
  const { isAdmin, hasPermission, isLoading: permissionsLoading } = usePermissions();

  const grupoAtivoId = grupoId || grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaAtivaId = empresaId || (contexto !== "grupo" ? empresaAtual?.id : null) || null;
  const scopeId = `${contexto || 'empresa'}:${grupoAtivoId || 'none'}:${empresaAtivaId || 'none'}`;
  const scope = empresaAtivaId ? { empresa_id: empresaAtivaId } : grupoAtivoId ? { group_id: grupoAtivoId } : {};
  const contextoValido = Boolean(empresaAtivaId || grupoAtivoId);

  const podeEditarBackup = !permissionsLoading && (isAdmin() || hasPermission('Sistema', 'Configurações', 'editar') || hasPermission('Sistema', 'Configuracoes', 'editar') || hasPermission('Sistema', 'Backup', 'editar'));
  const podeExecutarBackup = !permissionsLoading && (isAdmin() || hasPermission('Sistema', 'Configurações', 'executar') || hasPermission('Sistema', 'Configuracoes', 'executar') || hasPermission('Sistema', 'Backup', 'executar'));

  const buildDefaultConfig = () => ({
    empresa_id: empresaAtivaId || null, group_id: grupoAtivoId || null,
    ativo: true, frequencia: 'Diário', horario_execucao: '02:00', dia_semana: 'Domingo', dia_mes: 1,
    tipo_backup_padrao: 'Completo', retencao_dias: 30, provider_storage: 'Base44 Cloud',
    criptografia_ativa: true, algoritmo_criptografia: 'AES-256-GCM', compressao_ativa: true,
    algoritmo_compressao: 'gzip', nivel_compressao: 6, incluir_anexos: true, incluir_logs: true,
    validar_integridade: true, replicacao_geografica: false, notificar_email: true,
    notificar_apenas_erro: false, emails_notificacao: [], modulos_incluir: []
  });

  const { data: config, isLoading } = useQuery({
    queryKey: ['config-backup', scopeId, user?.id],
    queryFn: async () => {
      const configs = await base44.entities.ConfiguracaoBackup.filter(scope);
      if (configs.length > 0) return configs[0];
      return buildDefaultConfig();
    },
    enabled: contextoValido,
  });

  const [formData, setFormData] = useState(() => config || buildDefaultConfig());
  const [salvando, setSalvando] = useState(false);

  const lastKeyRef = useRef(null);
  useEffect(() => {
    const syncKey = config ? `${scopeId}:${config.id || 'default'}` : null;
    if (config && syncKey !== lastKeyRef.current) {
      lastKeyRef.current = syncKey;
      setFormData(config);
    }
  }, [config, scopeId]);

  const salvarMutation = useMutation({
    mutationFn: async (data) => {
      const stamped = sanitizeOnWrite({ ...data, empresa_id: empresaAtivaId || null, group_id: grupoAtivoId || null });
      const result = config?.id
        ? await base44.entities.ConfiguracaoBackup.update(config.id, stamped)
        : await base44.entities.ConfiguracaoBackup.create(stamped);
      const me = await base44.auth.me();
      await base44.entities.AuditLog.create({
        usuario: me?.full_name || me?.email || 'Usuario', usuario_id: me?.id || null,
        acao: config?.id ? 'Edicao' : 'Criacao', modulo: 'Backup', entidade: 'ConfiguracaoBackup',
        registro_id: result?.id || config?.id, empresa_id: empresaAtivaId || null, group_id: grupoAtivoId || null,
        descricao: 'Configuracao de backup atualizada', dados_novos: stamped, sucesso: true,
        data_hora: new Date().toISOString()
      });
      return result;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['config-backup', scopeId, user?.id] }); toast.success('✅ Configuração salva com sucesso!'); },
    onError: () => toast.error('❌ Erro ao salvar configuração'),
    onSettled: () => setSalvando(false)
  });

  const registrarAuditoriaBackup = async ({ acao, backup, descricao, sucesso, dados }) => {
    const me = await base44.auth.me();
    await base44.entities.AuditLog.create({
      usuario: me?.full_name || me?.email || 'Usuario', usuario_id: me?.id || null,
      acao, modulo: 'Backup', entidade: 'BackupAutomatico', registro_id: backup?.id,
      empresa_id: empresaAtivaId || null, group_id: grupoAtivoId || null,
      descricao, dados_novos: dados, sucesso, data_hora: new Date().toISOString()
    });
  };

  const executarBackupManualMutation = useMutation({
    mutationFn: async () => {
      const agora = new Date().toISOString();
      // O backend carimba número, hash, resumo e snapshot (applyBackupOnCreate) e rejeita backup concluído inválido.
      const backup = await base44.entities.BackupAutomatico.create(sanitizeOnWrite({
        group_id: grupoAtivoId, empresa_id: empresaAtivaId, tipo_backup: 'Completo',
        escopo: empresaAtivaId ? 'empresa' : 'grupo', status: 'Concluido', trigger: 'Manual',
        origem_backup: 'erp_novo', modulos_incluidos: ['Todos'],
        provider_storage: formData.provider_storage || 'Base44 Cloud',
        criptografado: formData.criptografia_ativa, automatico: false, executado_por: 'Sistema',
        data_hora_inicio: agora, data_hora_fim: agora
      }));
      const recibo = avaliarReciboBackup(backup);
      if (!recibo.concluido || !recibo.integro) {
        await registrarAuditoriaBackup({
          acao: 'Execucao', backup, sucesso: false,
          descricao: `Backup manual sem recibo íntegro (${backup?.numero_backup || backup?.id || 'sem número'})`,
          dados: { numero_backup: backup?.numero_backup, status: backup?.status, hash_integridade: backup?.hash_integridade }
        });
        throw new Error('BACKUP_RECIBO_INVALIDO');
      }
      await registrarAuditoriaBackup({
        acao: 'Execucao', backup, sucesso: true,
        descricao: `Backup manual concluido (${backup.numero_backup})`,
        dados: { numero_backup: backup.numero_backup, hash_integridade: backup.hash_integridade, quantidade_total_registros: backup.quantidade_total_registros, restauravel: recibo.restauravel }
      });
      return backup;
    },
    onSuccess: (backup) => {
      queryClient.invalidateQueries({ queryKey: ['backups', scopeId] });
      toast.success('✅ Backup concluído com recibo íntegro', { description: backup?.numero_backup });
    },
    onError: (error) => toast.error(
      error?.message === 'BACKUP_RECIBO_INVALIDO'
        ? '❌ Backend não devolveu recibo íntegro; o backup não foi considerado concluído'
        : '❌ Erro ao executar backup manual'
    )
  });

  const handleSalvar = () => {
    if (!contextoValido) { toast.error('Selecione um grupo ou empresa antes de salvar.'); return; }
    if (!podeEditarBackup) { toast.error('Sem permissao para editar configuracoes de backup.'); return; }
    setSalvando(true);
    salvarMutation.mutate(formData);
  };

  const handleExecutarBackup = () => {
    if (!contextoValido) { toast.error('Selecione um grupo ou empresa antes de executar backup.'); return; }
    if (!podeExecutarBackup) { toast.error('Sem permissao para executar backup manual.'); return; }
    executarBackupManualMutation.mutate();
  };

  const calcularProximoBackup = () => {
    if (!formData.ativo) return 'Desativado';
    const hoje = new Date();
    const [hora, minuto] = (formData.horario_execucao || '02:00').split(':');
    const proximo = new Date(hoje);
    proximo.setHours(parseInt(hora, 10), parseInt(minuto, 10), 0, 0);
    if (proximo <= hoje) proximo.setDate(proximo.getDate() + 1);
    return proximo.toLocaleString('pt-BR');
  };

  return {
    config, isLoading, formData, setFormData, salvando,
    contextoValido, podeEditarBackup, podeExecutarBackup,
    salvarMutation, executarBackupManualMutation,
    handleSalvar, handleExecutarBackup, calcularProximoBackup,
    empresaAtivaId, grupoAtivoId, scopeId
  };
}
