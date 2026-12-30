import { useState, useCallback, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { ETAPAS_META } from "./integridadeMeta";

export function useSistemaIntegridade() {
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  const [results, setResults] = useState({});
  const [loading, setLoading] = useState({});
  const [expanded, setExpanded] = useState({});
  const [runningAll, setRunningAll] = useState(false);

  const runEtapa = useCallback(async (etapa) => {
    setLoading(prev => ({ ...prev, [etapa.id]: true }));
    try {
      const response = await base44.functions.invoke(etapa.fn, {});
      if (!active.current) return null;
      const result = response?.data ?? response;
      if (!Number.isFinite(result?.score) || result.score < 0 || result.score > 100
        || !Array.isArray(result.items) || result.items.length === 0
        || result.items.some(item => typeof item?.id !== 'string')
        || (result.score === 100 && result.items.some(item => item.ok !== true))) {
        throw new Error("Resultado de integridade inválido");
      }
      setResults(prev => ({ ...prev, [etapa.id]: result }));
      if (result.score < 100) setExpanded(prev => ({ ...prev, [etapa.id]: true }));
      return result;
    } catch {
      if (!active.current) return null;
      const result = { unavailable: true, items: [] };
      setResults(prev => ({ ...prev, [etapa.id]: result }));
      setExpanded(prev => ({ ...prev, [etapa.id]: true }));
      return result;
    } finally {
      if (active.current) setLoading(prev => ({ ...prev, [etapa.id]: false }));
    }
  }, []);

  const runAll = useCallback(async () => {
    setResults({});
    setExpanded({});
    setRunningAll(true);
    let allPassed = 0;
    for (const etapa of ETAPAS_META) {
      const data = await runEtapa(etapa);
      if (!active.current) return;
      if (data?.score === 100) allPassed++;
    }
    setRunningAll(false);
    if (allPassed === ETAPAS_META.length) {
      toast.success("Todas as etapas de integridade foram verificadas.");
    } else {
      toast.warning(`${ETAPAS_META.length - allPassed} etapa(s) com atenção ou sem resultado.`);
    }
  }, [runEtapa]);

  const resetCB = useCallback(() => {
    try {
      localStorage.removeItem('circuitBreakerState');
      localStorage.removeItem('cb_entity_counts');
      toast.success("Circuit Breaker resetado → CLOSED");
    } catch (_) {
      toast.error("Erro ao resetar Circuit Breaker");
    }
  }, []);

  const toggleExpand = useCallback((id) => {
    setExpanded(prev => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const allResults = Object.values(results);
  const ran = allResults.length > 0;
  const anyLoading = runningAll || Object.values(loading).some(Boolean);
  const globalPassed = allResults.filter(r => r?.score === 100).length;
  const globalTotal = ETAPAS_META.length;
  const globalPct = allResults.length > 0
    ? Math.round(allResults.reduce((s, r) => s + (r?.score || 0), 0) / allResults.length)
    : 0;
  const globalColor = globalPassed === globalTotal ? "bg-green-500"
    : globalPct >= 70 ? "bg-amber-400" : "bg-red-400";

  return {
    results, loading, expanded, runningAll, anyLoading, ran,
    globalPassed, globalTotal, globalPct, globalColor,
    runEtapa, runAll, resetCB, toggleExpand,
  };
}