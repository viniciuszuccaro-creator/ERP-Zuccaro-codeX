import { useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { sanitizeOnWrite } from "@/components/lib/sanitizeOnWrite";

export const ENTITY_CODE_FIELD = {
  Cliente: "codigo",
  Fornecedor: "codigo",
  Produto: "codigo",
  Transportadora: "codigo",
  Colaborador: "matricula",
  Representante: "codigo",
  Banco: "codigo_banco",
  FormaPagamento: "codigo",
  CentroCusto: "codigo",
  CentroResultado: "codigo",
  PlanoDeContas: "codigo",
  GrupoProduto: "codigo",
  TabelaPreco: "codigo",
  LocalEstoque: "codigo",
};

const NO_SCOPE_STAMP = new Set(["GrupoEmpresarial", "MoedaIndice"]);

async function auditarAcao({
  acao,
  ENTITY,
  registroId,
  empresaId,
  groupId,
  dadosAntes,
  dadosDepois,
  descricao,
}) {
  try {
    const user = await base44.auth.me().catch(() => null);
    await base44.entities.AuditLog.create({
      acao,
      modulo: "Cadastros",
      tipo_auditoria: "entidade",
      entidade: ENTITY,
      registro_id: registroId || null,
      descricao: descricao || `${acao} em ${ENTITY}`,
      usuario: user?.full_name || user?.email || "Usuário",
      usuario_id: user?.id || null,
      empresa_id: empresaId || null,
      group_id: groupId || null,
      dados_anteriores: dadosAntes || null,
      dados_novos: dadosDepois || null,
      data_hora: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[AuditLog] Falha ao auditar ação em cadastros:", err?.message || err);
  }
}

function normalizeText(value) {
  return String(value || "").trim().toLowerCase();
}

export default function useVisualizadorCRUD({
  ENTITY,
  editItem,
  empresaId,
  groupId,
  isSimple,
  canCreateCadastro,
  canEditCadastro,
  canDeleteCadastro,
  createInContext,
  updateInContext,
  deleteInContext,
  handleCloseForm,
  setIsSaving,
  readFilter,
  setNextCode,
}) {
  const checkDuplicate = useCallback(
    async (formData, isEdit, currentId) => {
      if (!ENTITY || !base44?.entities?.[ENTITY]?.filter) return null;
      const scopeFilter = NO_SCOPE_STAMP.has(ENTITY)
        ? {}
        : groupId
        ? { group_id: groupId }
        : empresaId
        ? { empresa_id: empresaId }
        : {};
      const rows = await base44.entities[ENTITY].filter(scopeFilter, "-created_date", 500);
      const codeField = ENTITY_CODE_FIELD[ENTITY];
      const codeVal = codeField ? normalizeText(formData?.[codeField]) : "";
      const nameVal = normalizeText(
        formData?.nome || formData?.razao_social || formData?.descricao || formData?.nome_regra
      );
      const dup = (rows || []).find((item) => {
        if (isEdit && currentId && item?.id === currentId) return false;
        const itemCode = codeField ? normalizeText(item?.[codeField]) : "";
        const itemName = normalizeText(
          item?.nome || item?.razao_social || item?.descricao || item?.nome_regra
        );
        return (codeVal && itemCode === codeVal) || (nameVal && itemName === nameVal);
      });
      if (dup) {
        return `Já existe um registro de ${ENTITY} com mesmo código ou nome/descrição.`;
      }
      return null;
    },
    [ENTITY, empresaId, groupId]
  );

  const getNextSequentialCode = useCallback(async (entityName, codeField, gid) => {
    try {
      const filter = NO_SCOPE_STAMP.has(entityName)
        ? { _merged: { $ne: true } }
        : { group_id: gid, _merged: { $ne: true } };
      const res = await base44.functions.invoke("entityListSorted", {
        entityName,
        filter,
        sortField: codeField,
        sortDirection: "desc",
        limit: 1,
        skip: 0,
      });
      const last = Array.isArray(res?.data) && res.data[0];
      const n = last ? parseInt(String(last[codeField]).replace(/\D/g, ""), 10) : 0;
      return String(Number.isNaN(n) ? 1 : n + 1).padStart(3, "0");
    } catch (err) {
      console.error("[getNextSequentialCode] Fallback 001:", err?.message || err);
      return String(1).padStart(3, "0");
    }
  }, []);

  const fetchNextCode = useCallback(async () => {
    const codeField = ENTITY_CODE_FIELD[ENTITY];
    if (!codeField) return;
    const next = await getNextSequentialCode(ENTITY, codeField, groupId);
    setNextCode?.(next);
  }, [ENTITY, groupId, getNextSequentialCode, setNextCode]);

  const handlePersistSubmit = useCallback(
    async (formData) => {
      if (!formData || !ENTITY) return undefined;
      if (formData._action === "delete") {
        if (!canDeleteCadastro) throw new Error("Sem permissão para excluir.");
        if (formData.id) {
          const dadosAntes = { id: formData.id, ...formData };
          await deleteInContext(ENTITY, formData.id);
          auditarAcao({
            acao: "Exclusão",
            ENTITY,
            registroId: formData.id,
            empresaId,
            groupId,
            dadosAntes,
            descricao: `Exclusão via formulário: ${ENTITY}`,
          });
        }
        handleCloseForm?.(true);
        return undefined;
      }

      if (editItem?.id && !canEditCadastro) throw new Error("Sem permissão para editar.");
      if (!editItem?.id && !canCreateCadastro) throw new Error("Sem permissão para criar.");

      if (!isSimple && !empresaId && !groupId) {
        throw new Error("Selecione uma empresa ou grupo antes de salvar.");
      }

      setIsSaving?.(true);
      try {
        const clean = sanitizeOnWrite({ ...formData });
        delete clean._action;
        if (!isSimple) {
          if (!clean.empresa_id && empresaId) clean.empresa_id = empresaId;
          if (!clean.group_id && groupId) clean.group_id = groupId;
        }

        const codeField = ENTITY_CODE_FIELD[ENTITY];
        if (codeField && !editItem?.id) {
          const isImport = Boolean(clean._importMode);
          delete clean._importMode;

          if (!isImport) {
            clean[codeField] = await getNextSequentialCode(ENTITY, codeField, groupId);
          } else if (clean[codeField] && String(clean[codeField]).trim()) {
            const codeVal = String(clean[codeField]).trim();
            const scopeFilter = NO_SCOPE_STAMP.has(ENTITY) ? {} : { group_id: groupId };
            try {
              const existing = await base44.entities[ENTITY].filter(
                { ...scopeFilter, [codeField]: codeVal },
                "created_date",
                5
              );
              if (existing && existing.length > 0) {
                clean[codeField] = await getNextSequentialCode(ENTITY, codeField, groupId);
              }
            } catch (err) {
              console.error("[VisualizadorCRUD] Erro ao verificar código importado:", err?.message || err);
              clean[codeField] = await getNextSequentialCode(ENTITY, codeField, groupId);
            }
          } else {
            clean[codeField] = await getNextSequentialCode(ENTITY, codeField, groupId);
          }
        }

        const erroDuplicata = await checkDuplicate(clean, Boolean(editItem?.id), editItem?.id);
        if (erroDuplicata) {
          throw new Error(erroDuplicata);
        }

        let savedEntity;
        if (editItem?.id) {
          if (isSimple) {
            if (groupId && !NO_SCOPE_STAMP.has(ENTITY) && !clean.group_id) {
              clean.group_id = groupId;
            }
            savedEntity = await base44.entities[ENTITY].update(editItem.id, clean);
          } else {
            savedEntity = await updateInContext(ENTITY, editItem.id, clean, "empresa_id");
          }
          auditarAcao({
            acao: "Edição",
            ENTITY,
            registroId: editItem.id,
            empresaId,
            groupId,
            dadosAntes: editItem,
            dadosDepois: clean,
          });
        } else {
          if (isSimple) {
            if (groupId && !NO_SCOPE_STAMP.has(ENTITY) && !clean.group_id) {
              clean.group_id = groupId;
            }
            savedEntity = await base44.entities[ENTITY].create(clean);
          } else {
            savedEntity = await createInContext(ENTITY, clean, "empresa_id");
          }
          auditarAcao({
            acao: "Criação",
            ENTITY,
            registroId: savedEntity?.id,
            empresaId,
            groupId,
            dadosDepois: clean,
          });
        }

        handleCloseForm?.(true);
        return savedEntity;
      } finally {
        setIsSaving?.(false);
      }
    },
    [
      ENTITY,
      editItem,
      empresaId,
      groupId,
      handleCloseForm,
      isSimple,
      canCreateCadastro,
      canEditCadastro,
      canDeleteCadastro,
      createInContext,
      updateInContext,
      deleteInContext,
      checkDuplicate,
      setIsSaving,
      readFilter,
      getNextSequentialCode,
    ]
  );

  return { fetchNextCode, handlePersistSubmit, checkDuplicate };
}
