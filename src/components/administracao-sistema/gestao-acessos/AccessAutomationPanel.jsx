import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import usePermissions from "@/components/lib/usePermissions";
import { Bot, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";

export default function AccessAutomationPanel({
  accessScope,
  podeExecutar,
}) {
  const [running, setRunning] = useState(null);
  const [lastResult, setLastResult] = useState(null);

  const { hasPermission, canEdit, isLoading: permLoading } = usePermissions();
  const canExecute =
    typeof podeExecutar === "boolean"
      ? podeExecutar
      : !permLoading &&
        (hasPermission?.("Administracao.Acessos.editar") ||
          canEdit?.("Administracao", "Acessos"));

  const runAutomation = async (name, functionName) => {
    if (!canExecute) {
      toast.error("Sem permissão para executar automações de acesso.");
      return;
    }
    if (!accessScope?.contextoValido) {
      toast.error("Selecione um grupo ou empresa válido antes de executar.");
      return;
    }
    setRunning(name);
    try {
      const res = await base44.functions.invoke(functionName, {
        group_id: accessScope?.groupId || null,
        empresa_id: accessScope?.empresaId || null,
        scope: accessScope?.scope || "atual",
        __sensitive: true,
      });
      setLastResult({ name, data: res?.data || {} });
      toast.success(`${name} executado com sucesso.`);
    } catch (err) {
      toast.error(err?.message || `Erro ao executar ${name}.`);
    } finally {
      setRunning(null);
    }
  };

  return (
    <div className="w-full rounded-lg border border-purple-200 bg-purple-50/40 p-4 space-y-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Bot className="w-4 h-4 text-purple-700" />
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Automação Inteligente de Acessos
            </h3>
            <p className="text-xs text-slate-500">
              Executa rotinas existentes de otimização, segurança e alertas no escopo atual.
            </p>
          </div>
        </div>
        <span className="rounded bg-purple-100 text-purple-700 px-2 py-0.5 text-xs font-medium">
          IA + Governança
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={Boolean(running) || !accessScope?.contextoValido || !canExecute}
          onClick={() => runAutomation("Otimizador de permissões", "permissionOptimizer")}
          data-action="RBAC.automation.permissionOptimizer"
          data-sensitive="true"
          className="inline-flex items-center px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <Sparkles className="w-4 h-4 mr-2" />
          {running === "Otimizador de permissões" ? "Otimizando..." : "Otimizar Permissões"}
        </button>

        <button
          type="button"
          disabled={Boolean(running) || !accessScope?.contextoValido || !canExecute}
          onClick={() => runAutomation("Alertas de segurança", "securityAlerts")}
          data-action="RBAC.automation.securityAlerts"
          data-sensitive="true"
          className="inline-flex items-center px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <ShieldCheck className="w-4 h-4 mr-2" />
          {running === "Alertas de segurança" ? "Analisando..." : "Analisar Alertas"}
        </button>
      </div>

      {lastResult && (
        <div className="rounded-lg border border-purple-200 bg-white p-3 text-xs text-slate-600">
          <p className="font-semibold text-slate-900">
            Última execução: {lastResult.name}
          </p>
          <p className="mt-1 break-words">Resultado registrado para o escopo atual.</p>
        </div>
      )}
    </div>
  );
}
