import { useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { ENTITY_CODE_FIELD } from "@/components/cadastros/config/entityCodeFields";
import { sanitizeOnWrite } from "@/components/lib/sanitizeOnWrite";

export { ENTITY_CODE_FIELD };

const NO_SCOPE_STAMP = new Set([
  'GrupoEmpresarial', 'MoedaIndice',
]);

async function auditarAcao({ acao, ENTITY, registroId, empresaId, groupId, dadosAntes, dadosDepois, descricao }) {
  try {
    const user = await base44.auth?.me?.().catch(() => null);
    await base44.entities?.AuditLog?.create?.({
      acao,
      modulo: 'Cadastros',
      tipo_auditoria: 'entidade',
      entidade: ENTITY,
      registro_id: registroId || null,
      descricao: descricao || `${acao} em ${ENTITY}`,
      usuario: user?.full_name || user?.email || 'Usuário',
      usuario_id: user?.id || null,
      empresa_id: empresaId || null,
      group_id: groupId || null,
      dados_anteriores: dadosAntes || null,
      dados_novos: dadosDepois || null,
      data_hora: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Auditoria Cadastros falhou:', err);
  }
}

export default function useVisualizadorCRUD({
  ENTITY, editItem, empresaId, groupId, isSimple,
  canCreateCadastro, canEditCadastro, canDeleteCadastro,
  createInContext, updateInContext, deleteInContext,
  handleCloseForm, setIsSaving,
  setNextCode,
}) {
  const checkDuplicate = useCallback(async (formData, isEdit, currentId) => {
    const api = base44.entities?.[ENTITY];
    if (!api?.filter) return null;
    const scopeFilter = NO_SCOPE_STAMP.has(ENTITY) ? {} : (groupId ? { group_id: groupId } : {});
    const codeField = ENTITY_CODE_FIELD[ENTITY];
    const checks = [];
    if (codeField && formData?.[codeField]) {
      checks.push({ field: codeField, value: String(formData[codeField]).trim(), label: 'código' });
    }
    if (formData?.cnpj) {
      checks.push({ field: 'cnpj', value: String(formData.cnpj).trim(), label: 'CNPJ' });
    }
    if (formData?.cpf) {
      checks.push({ field: 'cpf', value: String(formData.cpf).trim(), label: 'CPF' });
    }
    for (const c of checks) {
      const existing = await api.filter({ ...scopeFilter, [c.field]: c.value }, 'created_date', 10);
      const list = Array.isArray(existing) ? existing : existing?.items || [];
      const dup = list.find((row) => !isEdit || row.id !== currentId);
      if (dup) {
        return `Já existe um registro de ${ENTITY} com o mesmo ${c.label} (${c.value}).`;
      }
    }
    return null;
  }, [ENTITY, groupId]);

  const getNextSequentialCode = useCallback(async (entityName, codeField, gid) => {
    try {
      const filter = NO_SCOPE_STAMP.has(entityName)
        ? { _merged: { $ne: true } }
        : { group_id: gid, _merged: { $ne: true } };
      const res = await base44.functions.invoke("entityListSorted", {
        entityName, filter,
        sortField: codeField, sortDirection: "desc", limit: 1, skip: 0,
      });
      const last = Array.isArray(res?.data) && res.data[0];
      const n = last ? parseInt(String(last[codeField]).replace(/\D/g, ''), 10) : 0;
      return String(isNaN(n) ? 1 : n + 1).padStart(3, '0');
    } catch {
      return String(1).padStart(3, '0');
    }
  }, []);

  const fetchNextCode = useCallback(async () => {
    const codeField = ENTITY_CODE_FIELD[ENTITY];
    if (!codeField) return;
    const next = await getNextSequentialCode(ENTITY, codeField, groupId);
    setNextCode?.(next);
  }, [ENTITY, groupId, getNextSequentialCode, setNextCode]);

  const handlePersistSubmit = useCallback(async (formData) => {
    if (!formData || !ENTITY) return;
    if (formData._action === "delete") {
      if (!canDeleteCadastro) throw new Error("Sem permissão para excluir.");
      if (formData.id) {
        const dadosAntes = { id: formData.id, ...formData };
        await deleteInContext(ENTITY, formData.id);
        auditarAcao({ acao: 'Exclusão', ENTITY, registroId: formData.id, empresaId, groupId, dadosAntes, descricao: `Exclusão via formulário: ${ENTITY}` });
      }
      handleCloseForm(true);
      return;
    }
    if (editItem?.id && !canEditCadastro) throw new Error("Sem permissão para editar.");
    if (!editItem?.id && !canCreateCadastro) throw new Error("Sem permissão para criar.");

    if (!isSimple && !empresaId && !groupId) {
      throw new Error("⚠️ Selecione uma empresa ou grupo antes de salvar.");
    }

    setIsSaving(true);
    try {
      let clean = sanitizeOnWrite({ ...formData });
      delete clean._action;
      if (!isSimple) {
        if (!clean.empresa_id && empresaId) clean.empresa_id = empresaId;
        if (!clean.group_id  && groupId)   clean.group_id   = groupId;
      }
      const codeField = ENTITY_CODE_FIELD[ENTITY];
      if (codeField && !editItem?.id) {
        const isImport = !!clean._importMode;
        delete clean._importMode;

        if (!isImport) {
          clean[codeField] = await getNextSequentialCode(ENTITY, codeField, groupId);
        } else if (clean[codeField] && String(clean[codeField]).trim()) {
          const codeVal = String(clean[codeField]).trim();
          const scopeFilter = NO_SCOPE_STAMP.has(ENTITY) ? {} : { group_id: groupId };
          try {
            const existing = await base44.entities[ENTITY].filter(
              { ...scopeFilter, [codeField]: codeVal },
              'created_date', 5
            );
            const list = Array.isArray(existing) ? existing : existing?.items || [];
            if (list.length > 0) {
              clean[codeField] = await getNextSequentialCode(ENTITY, codeField, groupId);
            }
          } catch {
            clean[codeField] = await getNextSequentialCode(ENTITY, codeField, groupId);
          }
        } else {
          clean[codeField] = await getNextSequentialCode(ENTITY, codeField, groupId);
        }
      }
      const erroDuplicata = await checkDuplicate(clean, !!(editItem?.id), editItem?.id);
      if (erroDuplicata) {
        throw new Error(erroDuplicata);
      }
      let savedEntity;
      if (editItem?.id) {
        if (isSimple) {
          if (groupId && !NO_SCOPE_STAMP.has(ENTITY) && !clean.group_id) clean.group_id = groupId;
          savedEntity = await base44.entities[ENTITY].update(editItem.id, clean);
        } else {
          savedEntity = await updateInContext(ENTITY, editItem.id, clean, "empresa_id");
        }
        auditarAcao({ acao: 'Edição', ENTITY, registroId: editItem.id, empresaId, groupId, dadosAntes: editItem, dadosDepois: clean });
      } else {
        if (isSimple) {
          if (groupId && !NO_SCOPE_STAMP.has(ENTITY) && !clean.group_id) clean.group_id = groupId;
          savedEntity = await base44.entities[ENTITY].create(clean);
        } else {
          savedEntity = await createInContext(ENTITY, clean, "empresa_id");
        }
        auditarAcao({ acao: 'Criação', ENTITY, registroId: savedEntity?.id, empresaId, groupId, dadosDepois: clean });
      }
      handleCloseForm(true);
      return savedEntity;
    } finally {
      setIsSaving(false);
    }
  }, [ENTITY, editItem, empresaId, groupId, handleCloseForm, isSimple, canCreateCadastro, canEditCadastro, canDeleteCadastro, createInContext, updateInContext, deleteInContext, checkDuplicate, setIsSaving, getNextSequentialCode]);

  return { fetchNextCode, handlePersistSubmit, checkDuplicate };
}
