import React from "react";
import { useQuery } from "@tanstack/react-query";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import {
  Building2,
  ArrowDownUp,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  RefreshCw,
  Zap,
} from "lucide-react";

export default function DashboardMultiempresaStatus({
  autoLoad = true,
  initialStats = null,
  initialGrupo = null,
}) {
  const { grupoAtual: ctxGrupo, empresasDoGrupo = [], filterInContext } = useContextoVisual();
  const { user } = usePermissions();
  const grupoAtual = initialGrupo || ctxGrupo;
  const userId = user?.id || null;

  const { data: empresasCache = [] } = useQuery({
    queryKey: ["multiempresa-status-empresas", userId, grupoAtual?.id || null],
    queryFn: () => filterInContext("Empresa", {}, "-created_date", 50),
    enabled: Boolean(autoLoad && grupoAtual?.id),
    staleTime: 300000,
  });

  const { data: stats = initialStats, isFetching, refetch } = useQuery({
    queryKey: ["multiempresa-status-v2", userId, grupoAtual?.id || null],
    queryFn: async () => {
      if (!grupoAtual?.id) return null;
      const since = Date.now() - 24 * 60 * 60 * 1000;

      const [logsRes] = await Promise.allSettled([
        filterInContext("AuditLog", {}, "-data_hora", 100),
      ]);

      const allLogs = logsRes.status === "fulfilled" ? logsRes.value || [] : [];
      const allEmps = Array.isArray(empresasCache) ? empresasCache : [];

      const recent = allLogs.filter(
        (l) => new Date(l?.data_hora || l?.created_date || 0).getTime() >= since
      );

      const propagacoes = recent.filter((l) =>
        /propag|sincroniz|syncBidirect/i.test(l?.descricao || "")
      ).length;
      const erros = recent.filter((l) =>
        /erro|error|failed/i.test(l?.descricao || "")
      ).length;
      const operacoes = recent.length;
      const ativas = allEmps.filter((e) => e.status === "Ativa" || !e.status).length;
      const inativas = allEmps.length - ativas;

      const deductions = Math.min(erros * 5, 40);
      const integridade = Math.max(0, 100 - deductions);

      return {
        propagacoes,
        erros,
        operacoes,
        ativas,
        inativas,
        total: allEmps.length,
        integridade,
      };
    },
    enabled: Boolean(autoLoad && grupoAtual?.id),
    initialData: initialStats,
    staleTime: 300000,
    refetchInterval: 600000,
  });

  if (!grupoAtual?.id) return null;

  const s = stats;
  const intOk = !s || s.integridade >= 80;

  return (
    <div
      className={`w-full rounded-lg border p-3 ${
        intOk
          ? "border-blue-100 bg-gradient-to-r from-blue-50/50 to-indigo-50/50"
          : "border-amber-200 bg-amber-50/40"
      }`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <Building2 className="w-4 h-4 text-blue-600" />
          <span className="text-sm font-semibold text-slate-800">
            {grupoAtual.nome_do_grupo || grupoAtual.nome || "Grupo"}
          </span>
          <span className="rounded bg-blue-100 text-blue-700 border border-blue-200 px-1.5 py-0.5 text-[10px] font-medium">
            Grupo
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-600 ml-auto">
          <span className="flex items-center gap-1">
            <Building2 className="w-3 h-3 text-indigo-500" />
            <strong className="text-slate-900">
              {s?.ativas ?? empresasDoGrupo.length}
            </strong>
            <span>ativa(s)</span>
            {s?.inativas > 0 && (
              <span className="text-amber-600">/ {s.inativas} inativa(s)</span>
            )}
          </span>

          <span className="text-slate-300">·</span>

          <span className="flex items-center gap-1">
            <ArrowDownUp className="w-3 h-3 text-purple-500" />
            <strong className="text-slate-900">{s?.propagacoes ?? "–"}</strong>
            <span>propag. 24h</span>
          </span>

          <span className="text-slate-300">·</span>

          <span className="flex items-center gap-1">
            <TrendingUp className="w-3 h-3 text-green-500" />
            <strong className="text-slate-900">{s?.operacoes ?? "–"}</strong>
            <span>ops 24h</span>
          </span>

          {s && (
            <>
              <span className="text-slate-300">·</span>
              <span
                className={`flex items-center gap-1 font-semibold ${
                  s.integridade >= 80 ? "text-green-600" : "text-amber-600"
                }`}
              >
                <Zap className="w-3 h-3" />
                {s.integridade}% íntegro
              </span>
            </>
          )}

          {s?.erros > 0 ? (
            <span className="inline-flex items-center gap-1 rounded bg-red-50 text-red-700 border border-red-200 px-1.5 py-0.5 text-[10px]">
              <AlertCircle className="w-2.5 h-2.5" />
              {s.erros} erro(s)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded bg-green-50 text-green-700 border border-green-200 px-1.5 py-0.5 text-[10px]">
              <CheckCircle2 className="w-2.5 h-2.5" />
              OK
            </span>
          )}

          <button
            type="button"
            onClick={() => refetch()}
            className="p-0.5 rounded hover:bg-slate-100"
            title="Atualizar"
          >
            <RefreshCw
              className={`w-3 h-3 text-slate-400 ${isFetching ? "animate-spin" : ""}`}
            />
          </button>
        </div>
      </div>
    </div>
  );
}
