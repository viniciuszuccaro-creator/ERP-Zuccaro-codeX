import React, { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { readErpHttpSession } from "@/api/erpHttpSession";
import { patchFornecedorHttp } from "@/api/fornecedorHttpWrite";
import usePermissions from "@/components/lib/usePermissions";
import {
  buildFornecedorHttpDetailSections,
  buildFornecedorHttpPatch,
  createFornecedorHttpDraft,
} from "./fornecedorHttpDetalheModel";

const EDIT_FIELDS = [
  { key: "nome", label: "Nome", group: "identificacao" },
  { key: "razao_social", label: "Razão social", group: "identificacao" },
  { key: "nome_fantasia", label: "Nome fantasia", group: "identificacao" },
  { key: "tipo_fornecedor", label: "Tipo de fornecedor", group: "classificacao" },
  { key: "categoria", label: "Categoria", group: "classificacao" },
  { key: "email", label: "E-mail", group: "contato" },
  { key: "telefone", label: "Telefone", group: "contato" },
  { key: "whatsapp", label: "WhatsApp", group: "contato" },
  { key: "contato_responsavel", label: "Contato responsável", group: "contato" },
  { key: "endereco", label: "Endereço", group: "endereco" },
  { key: "bairro", label: "Bairro", group: "contato" },
  { key: "cidade", label: "Cidade", group: "endereco" },
  { key: "estado", label: "UF", group: "endereco", maxLength: 2 },
  { key: "cep", label: "CEP", group: "endereco", maxLength: 12 },
];

const BILLING_EDIT_FIELDS = [
  { key: "endereco", label: "Endereço (Cobrança)" },
  { key: "bairro", label: "Bairro (Cobrança)" },
  { key: "cidade", label: "Cidade (Cobrança)" },
  { key: "estado", label: "UF (Cobrança)", maxLength: 2 },
  { key: "cep", label: "CEP (Cobrança)", maxLength: 12 },
];

export default function FornecedorHttpDetalheDialog({ open, onClose, isPending, isError, data }) {
  const queryClient = useQueryClient();
  const perms = usePermissions();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [conflict, setConflict] = useState(false);

  useEffect(() => {
    setEditing(false);
    setDraft(null);
    setSaveError(null);
    setConflict(false);
  }, [open, data?.id, data?.revision]);

  if (!open) return null;

  const editFlagEnabled = import.meta.env.VITE_ERP_HTTP_FORNECEDOR_EDIT === "true";
  const session = readErpHttpSession();
  const isGroupScope = Boolean(session?.groupId && !session?.empresaId);
  const canEditMaster = Boolean(
    perms && !perms.isLoading && (
      (typeof perms.hasPermission === "function" && perms.hasPermission("Cadastros", "fornecedor", "editar"))
      || (typeof perms.canEdit === "function" && perms.canEdit("Cadastros", "Fornecedor"))
    )
  );
  const isAdminUser = typeof perms?.isAdmin === "function" && perms.isAdmin();
  const canEditContato = isAdminUser
    || (typeof perms?.hasFieldPermission === "function" && perms.hasFieldPermission("Cadastros", "Pessoas", "Fornecedor", "contato", "editar"));
  const canEditBilling = isAdminUser
    || (typeof perms?.hasFieldPermission === "function" && perms.hasFieldPermission("Cadastros", "Pessoas", "Fornecedor", "endereco_cobranca", "editar"));
  const canStartEdit = Boolean(editFlagEnabled && isGroupScope && canEditMaster && data?.id && Number.isSafeInteger(data?.revision));
  const sections = buildFornecedorHttpDetailSections(data);

  const handleStartEdit = () => {
    setDraft(createFornecedorHttpDraft(data));
    setSaveError(null);
    setConflict(false);
    setEditing(true);
  };

  const handleReload = () => {
    setEditing(false);
    setDraft(null);
    setSaveError(null);
    setConflict(false);
    queryClient.invalidateQueries({ queryKey: ["fornecedor-http-detalhe"] });
    queryClient.invalidateQueries({ queryKey: ["viz-v33", "Fornecedor"] });
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!data || !draft || saving) return;
    setSaveError(null);
    setConflict(false);
    let patch;
    try {
      patch = buildFornecedorHttpPatch(data, draft, { canEditContato, canEditBilling });
    } catch (err) {
      setSaveError(err.message);
      return;
    }
    if (!patch) {
      setEditing(false);
      return;
    }
    setSaving(true);
    try {
      await patchFornecedorHttp(data.id, patch);
      setEditing(false);
      setDraft(null);
      await queryClient.invalidateQueries({ queryKey: ["fornecedor-http-detalhe"] });
      await queryClient.invalidateQueries({ queryKey: ["viz-v33", "Fornecedor"] });
    } catch (err) {
      if (err?.status === 409 || err?.code === "FORNECEDOR_REVISION_CONFLICT") {
        setConflict(true);
        setSaveError("Registro alterado por outra sessão. Recarregue antes de salvar.");
      } else {
        setSaveError(err?.message || "Não foi possível salvar o fornecedor.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(nextOpen) => { if (!nextOpen && onClose) onClose(); }}>
      <DialogContent className="w-full max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between gap-2 pr-6">
            <DialogTitle>Fornecedor</DialogTitle>
            {canStartEdit && !editing && (
              <button
                type="button"
                onClick={handleStartEdit}
                data-action="Cadastros.Fornecedor.editar-http"
                className="rounded border border-blue-600 bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700"
              >
                Editar
              </button>
            )}
          </div>
        </DialogHeader>
        {isPending && <span>Carregando...</span>}
        {isError && <p role="alert">Não foi possível consultar o fornecedor.</p>}
        {data && !editing && (
          <div className="space-y-4">
            <p
              className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600"
              data-fornecedor-http-mode={canStartEdit ? "editable-group" : "read-only"}
            >
              {canStartEdit
                ? "Edição controlada habilitada no contexto de Grupo. Documento, código legado, dados fiscais e bancários permanecem protegidos."
                : "Consulta oficial em modo somente leitura. Edição de fornecedores via API requer contexto de Grupo e permissão autorizada."}
            </p>
            {sections.map((section) => (
              <section key={section.id} data-fornecedor-section={section.id} className="space-y-2 border-t border-slate-100 pt-3 first:border-t-0 first:pt-0">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{section.title}</h3>
                <dl className="grid grid-cols-1 gap-x-4 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
                  {section.fields.map(([field, label, value]) => (
                    <React.Fragment key={field}>
                      <dt className="text-slate-500">{label}</dt>
                      <dd className="min-w-0 break-words text-slate-900" data-fornecedor-field={field}>{value}</dd>
                    </React.Fragment>
                  ))}
                </dl>
              </section>
            ))}
          </div>
        )}
        {data && editing && draft && (
          <form onSubmit={handleSave} className="space-y-4" data-fornecedor-http-form="edit">
            {saveError && (
              <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 flex items-center justify-between gap-2">
                <span>{saveError}</span>
                {conflict && (
                  <button
                    type="button"
                    onClick={handleReload}
                    className="rounded border border-red-300 bg-white px-2 py-1 text-xs font-medium text-red-800 hover:bg-red-100 shrink-0"
                  >
                    Recarregar
                  </button>
                )}
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {EDIT_FIELDS.map(({ key, label, group, maxLength }) => {
                const disabled = saving || (group === "contato" && !canEditContato);
                return (
                  <label key={key} className="flex flex-col gap-1 text-xs text-slate-600">
                    <span>{label}</span>
                    <input
                      type="text"
                      value={draft[key] ?? ""}
                      maxLength={maxLength}
                      disabled={disabled}
                      onChange={(e) => setDraft((prev) => ({ ...prev, [key]: e.target.value }))}
                      className="rounded border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-500"
                      data-fornecedor-input={key}
                    />
                  </label>
                );
              })}
            </div>
            <fieldset className="space-y-2 border-t border-slate-100 pt-3" disabled={saving || !canEditBilling}>
              <legend className="text-xs font-semibold uppercase tracking-wide text-slate-500">Endereço de Cobrança</legend>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {BILLING_EDIT_FIELDS.map(({ key, label, maxLength }) => (
                  <label key={key} className="flex flex-col gap-1 text-xs text-slate-600">
                    <span>{label}</span>
                    <input
                      type="text"
                      value={draft.endereco_cobranca?.[key] ?? ""}
                      maxLength={maxLength}
                      onChange={(e) => setDraft((prev) => ({
                        ...prev,
                        endereco_cobranca: { ...prev.endereco_cobranca, [key]: e.target.value },
                      }))}
                      className="rounded border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-500"
                      data-fornecedor-billing-input={key}
                    />
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => { setEditing(false); setDraft(null); setSaveError(null); setConflict(false); }}
                disabled={saving}
                className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                data-action="Cadastros.Fornecedor.salvar-http"
                className="rounded bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? "Salvando..." : "Salvar alterações"}
              </button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
