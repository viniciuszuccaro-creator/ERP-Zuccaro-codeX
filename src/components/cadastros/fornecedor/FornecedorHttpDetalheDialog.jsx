import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { buildFornecedorHttpDetailSections } from "./fornecedorHttpDetalheModel";

export default function FornecedorHttpDetalheDialog({ open, onClose, isPending, isError, data }) {
  if (!open) return null;
  const sections = buildFornecedorHttpDetailSections(data);

  return (
    <Dialog open onOpenChange={(nextOpen) => { if (!nextOpen && onClose) onClose(); }}>
      <DialogContent
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto"
        style={{ zIndex: 1000000000 }}
        overlayStyle={{ zIndex: 999999999 }}
      >
        <DialogHeader>
          <DialogTitle>Fornecedor</DialogTitle>
        </DialogHeader>
        {isPending && <span role="status">Carregando…</span>}
        {isError && <p role="alert">Não foi possível consultar o fornecedor.</p>}
        {data && (
          <div className="space-y-4">
            <p
              className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600"
              data-fornecedor-http-mode="read-only"
            >
              Consulta oficial em modo somente leitura. Edição de fornecedores via API aguarda liberação do contrato de escrita.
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
      </DialogContent>
    </Dialog>
  );
}
