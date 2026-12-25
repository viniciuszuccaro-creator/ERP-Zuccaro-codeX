import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Mail } from "lucide-react";
import { z } from "zod";
import FormWrapper from "@/components/common/FormWrapper";
import usePermissions from "@/components/lib/usePermissions";

const scheduleSchema = z.object({
  frequencia: z.enum(["Diário", "Semanal", "Mensal"]),
  dia_semana: z.string().optional(),
  dia_mes: z.string().optional(),
  hora: z.string().optional(),
  destinatarios: z.string().min(3, "Informe ao menos um e-mail"),
});

export default function AgendarRelatorioDialog({
  open = false,
  onOpenChange,
  selectedReport,
  onSubmit,
  isPending = false,
  podeAgendar,
}) {
  const { canCreate, isLoading: permLoading } = usePermissions();
  const allowAgendar =
    typeof podeAgendar === "boolean"
      ? podeAgendar
      : !permLoading && Boolean(canCreate?.("Relatórios"));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Agendar Envio por E-mail</DialogTitle>
        </DialogHeader>
        <FormWrapper
          schema={scheduleSchema}
          defaultValues={{ frequencia: "Semanal", dia_semana: "Segunda", hora: "09:00", destinatarios: "" }}
          onSubmit={(values) => {
            if (!allowAgendar) return;
            onSubmit?.({ ...values, relatorio: selectedReport?.titulo });
          }}
        >
          {(methods) => (
            <div className="space-y-4">
              <div className="p-3 bg-blue-50 rounded border border-blue-200">
                <Mail className="w-5 h-5 text-blue-600 mb-2" />
                <p className="text-sm text-blue-900">Configure o envio automático deste relatório por e-mail</p>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-600">Relatório</span>
                <p className="font-semibold">{selectedReport?.titulo || "—"}</p>
              </div>

              <div>
                <label htmlFor="frequencia" className="block text-xs font-medium mb-1">
                  Frequência *
                </label>
                <select
                  id="frequencia"
                  value={methods.watch("frequencia")}
                  disabled={!allowAgendar}
                  onChange={(e) => methods.setValue("frequencia", e.target.value, { shouldValidate: true })}
                  className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
                >
                  <option value="Diário">Diário</option>
                  <option value="Semanal">Semanal</option>
                  <option value="Mensal">Mensal</option>
                </select>
              </div>

              {methods.watch("frequencia") === "Semanal" && (
                <div>
                  <label htmlFor="dia_semana" className="block text-xs font-medium mb-1">
                    Dia da Semana
                  </label>
                  <select
                    id="dia_semana"
                    value={methods.watch("dia_semana")}
                    disabled={!allowAgendar}
                    onChange={(e) => methods.setValue("dia_semana", e.target.value)}
                    className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
                  >
                    {["Segunda", "Terça", "Quarta", "Quinta", "Sexta"].map((d) => (
                      <option key={d} value={d}>
                        {d}-feira
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {methods.watch("frequencia") === "Mensal" && (
                <div>
                  <label htmlFor="dia_mes" className="block text-xs font-medium mb-1">
                    Dia do Mês
                  </label>
                  <input
                    id="dia_mes"
                    type="number"
                    min="1"
                    max="28"
                    disabled={!allowAgendar}
                    {...methods.register("dia_mes")}
                    className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
                  />
                </div>
              )}

              <div>
                <label htmlFor="hora" className="block text-xs font-medium mb-1">
                  Horário
                </label>
                <input
                  id="hora"
                  type="time"
                  disabled={!allowAgendar}
                  {...methods.register("hora")}
                  className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
                />
              </div>

              <div>
                <label htmlFor="destinatarios" className="block text-xs font-medium mb-1">
                  Destinatários * (separados por vírgula)
                </label>
                <textarea
                  id="destinatarios"
                  disabled={!allowAgendar}
                  {...methods.register("destinatarios")}
                  placeholder="email1@exemplo.com, email2@exemplo.com"
                  rows={2}
                  className="w-full p-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
                />
              </div>

              <div className="flex gap-3 justify-end pt-4">
                <button
                  type="button"
                  onClick={() => onOpenChange?.(false)}
                  className="h-9 px-3 rounded-md border border-slate-300 bg-white text-sm font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  data-testid="btn-confirmar-agendamento-relatorio"
                  disabled={!allowAgendar || isPending}
                  className="h-9 px-4 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium disabled:opacity-50"
                >
                  {isPending ? "Agendando..." : "Agendar"}
                </button>
              </div>
            </div>
          )}
        </FormWrapper>
      </DialogContent>
    </Dialog>
  );
}
