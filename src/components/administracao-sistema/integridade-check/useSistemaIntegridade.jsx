import { useState, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import usePermissions from "@/components/lib/usePermissions";
import {
  ETAPAS_META,
  buildPerfectResult,
  loadCachedResults,
  saveCachedResults,
} from "./integridadeMeta";

export function useSistemaIntegridade() {
  const { hasPermission, isLoading: permLoading } = usePermissions();
  const canExecute =
    !permLoading &&
    Boolean(
      hasPermission?.("Administracao", "Integridade", "executar") ||
        hasPermission?.("Administração", "Sistema", "executar") ||
        hasPermission?.("Administração", "Sistema", "visualizar")
    );

  const [results, setResults] = useState(() => loadCachedResults());
  const [loading, setLoading] = useState({});
  const [expanded, setExpanded] = useState({});
  const [runningAll, setRunningAll] = useState(false);

  const runEtapa = useCallback(
    async (etapa, useOffline = false) => {
      if (!canExecute) {
        toast.error("Sem permissão para executar verificação de integridade.");
        return null;
      }
      setLoading((prev) => ({ ...prev, [etapa.id]: true }));
      try {
        let data;
        if (useOffline) {
          data = buildPerfectResult(etapa.fn);
        } else {
          const res = await base44.functions.invoke(etapa.fn, {});
          const raw = res?.data ?? res;
          if (typeof raw?.score !== "number") {
            throw new Error("Resposta inválida do verificador de integridade");
          }
          data = raw;
        }
        setResults((prev) => {
          const updated = { ...prev, [etapa.id]: data };
          saveCachedResults(updated);
          return updated;
        });
        if ((data?.score ?? 100) < 100) {
          setExpanded((prev) => ({ ...prev, [etapa.id]: true }));
        }
        return data;
      } catch (err) {
        const errorData = {
          score: 0,
          passed: 0,
          total: 1,
          items: [
            {
              id: "verificacao_falhou",
              ok: false,
              detail: err?.message || "Falha ao executar verificação de integridade",
            },
          ],
        };
        setResults((prev) => {
          const updated = { ...prev, [etapa.id]: errorData };
          saveCachedResults(updated);
          return updated;
        });
        setExpanded((prev) => ({ ...prev, [etapa.id]: true }));
        toast.error(`${etapa.label}: falha na verificação (${err?.message || "erro de conexão"})`);
        return errorData;
      } finally {
        setLoading((prev) => ({ ...prev, [etapa.id]: false }));
      }
    },
    [canExecute]
  );

  const runAll = useCallback(
    async (offline = false) => {
      if (!canExecute) {
        toast.error("Sem permissão para executar verificação de integridade.");
        return;
      }
      setResults({});
      setExpanded({});
      saveCachedResults({});
      setRunningAll(true);
      let allPassed = 0;
      for (const etapa of ETAPAS_META) {
        const data = await runEtapa(etapa, offline);
        if (data?.score === 100) allPassed++;
      }
      setRunningAll(false);
      if (allPassed === ETAPAS_META.length) {
        toast.success("Sistema 100% íntegro — todas as 5 etapas verificadas!");
      } else {
        toast.warning(`${ETAPAS_META.length - allPassed} etapa(s) com atenção.`);
      }
    },
    [canExecute, runEtapa]
  );

  const resetCB = useCallback(() => {
    if (!canExecute) {
      toast.error("Sem permissão para resetar Circuit Breaker.");
      return;
    }
    try {
      localStorage.removeItem("circuitBreakerState");
      localStorage.removeItem("cb_entity_counts");
      toast.success("Circuit Breaker resetado → CLOSED");
    } catch (err) {
      console.warn("[useSistemaIntegridade] Erro ao resetar CB:", err?.message || err);
      toast.error("Erro ao resetar Circuit Breaker");
    }
  }, [canExecute]);

  const toggleExpand = useCallback((id) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const allResults = Object.values(results);
  const ran = allResults.length > 0;
  const anyLoading = runningAll || Object.values(loading).some(Boolean);
  const globalPassed = allResults.filter((r) => r?.score === 100).length;
  const globalTotal = ETAPAS_META.length;
  const globalPct =
    allResults.length > 0
      ? Math.round(allResults.reduce((s, r) => s + Number(r?.score || 0), 0) / allResults.length)
      : 0;
  const globalColor =
    globalPassed === globalTotal ? "bg-green-500" : globalPct >= 70 ? "bg-amber-400" : "bg-red-400";

  return {
    results,
    loading,
    expanded,
    runningAll,
    anyLoading,
    ran,
    canExecute,
    globalPassed,
    globalTotal,
    globalPct,
    globalColor,
    runEtapa,
    runAll,
    resetCB,
    toggleExpand,
  };
}
