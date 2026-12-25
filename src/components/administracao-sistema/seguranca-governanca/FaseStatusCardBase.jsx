import React, { useState, useEffect, useCallback } from "react";
import {
  CheckCircle2,
  XCircle,
  Loader2,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Info,
  Zap,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import usePermissions from "@/components/lib/usePermissions";

function StatusRow({ item, itemMeta, groupColors, defaultGroup }) {
  const [open, setOpen] = useState(false);
  const meta = itemMeta[item.id] || { label: item.id, group: defaultGroup };
  const groupBadgeClass = groupColors[meta.group] || "bg-slate-100 text-slate-600";

  return (
    <div className="border-b border-slate-200 last:border-0">
      <button
        type="button"
        className="w-full flex items-center gap-3 py-2.5 px-2 hover:bg-slate-50 transition-colors text-left"
        onClick={() => setOpen((o) => !o)}
      >
        <div className="shrink-0">
          {item.ok === true && <CheckCircle2 className="w-4 h-4 text-green-500" />}
          {item.ok === false && <XCircle className="w-4 h-4 text-red-500" />}
        </div>
        <div className="flex-1 min-w-0 flex items-center gap-2 flex-wrap">
          <span
            className={`text-sm font-medium truncate ${
              item.ok ? "text-slate-800" : "text-red-700"
            }`}
          >
            {meta.label}
          </span>
          <span className={`text-xs font-medium px-2 py-0.5 rounded shrink-0 ${groupBadgeClass}`}>
            {meta.group}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`text-xs font-medium px-2 py-0.5 rounded ${
              item.ok ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
            }`}
          >
            {item.ok ? "✓ OK" : "✗ Falha"}
          </span>
          {item.detail &&
            (open ? (
              <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            ))}
        </div>
      </button>
      {open && item.detail && (
        <div className="px-8 pb-2.5">
          <div className="flex items-start gap-1.5 text-xs text-slate-500 bg-slate-50 rounded-lg px-3 py-2">
            <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" />
            <span>{item.detail}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function ScoreCircle({ score }) {
  const color = score >= 100 ? "#22c55e" : score >= 80 ? "#f59e0b" : "#ef4444";
  const r = 26;
  const c = 32;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (score / 100) * circumference;
  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={64} height={64} className="-rotate-90">
        <circle cx={c} cy={c} r={r} stroke="#e2e8f0" strokeWidth={6} fill="none" />
        <circle
          cx={c}
          cy={c}
          r={r}
          stroke={color}
          strokeWidth={6}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute text-sm font-bold" style={{ color }}>
        {score}%
      </span>
    </div>
  );
}

export default function FaseStatusCardBase({
  title,
  fnName,
  icon: IconComp,
  iconColorClass = "text-blue-600",
  loadingText = "Verificando...",
  successTitle = "Fase concluída com 100%!",
  successSubtitle = "",
  itemMeta = {},
  groupOrder = [],
  groupColors = {},
  defaultGroup = "Geral",
  initialItems = null,
  initialScore = null,
  autoRun = true,
  podeExecutar,
}) {
  const { hasPermission, canEdit, isLoading: permLoading } = usePermissions();
  const canRun =
    typeof podeExecutar === "boolean"
      ? podeExecutar
      : !permLoading &&
        (hasPermission?.("Admin.Seguranca.visualizar") ||
          hasPermission?.("Administracao.Seguranca.visualizar") ||
          canEdit?.("Administracao", "Seguranca"));

  const [items, setItems] = useState(() => (Array.isArray(initialItems) ? initialItems : []));
  const [score, setScore] = useState(() =>
    typeof initialScore === "number" ? initialScore : null
  );
  const [loading, setLoading] = useState(false);
  const [lastRun, setLastRun] = useState(null);
  const [error, setError] = useState(null);

  const runChecks = useCallback(async () => {
    if (!canRun) return;
    setLoading(true);
    setError(null);
    try {
      const res = await base44.functions.invoke(fnName, {});
      const data = res?.data;
      if (!data || typeof data.score !== "number") {
        throw new Error("Resposta inválida do servidor");
      }
      setItems(data.items || []);
      setScore(data.score);
      setLastRun(
        new Date().toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo" })
      );
    } catch (e) {
      setError(e?.message || "Erro ao executar verificação");
    } finally {
      setLoading(false);
    }
  }, [canRun, fnName]);

  useEffect(() => {
    if (autoRun && canRun) {
      runChecks();
    }
  }, [autoRun, canRun, runChecks]);

  const grouped = groupOrder
    .map((g) => ({
      group: g,
      items: items.filter((i) => (itemMeta[i.id]?.group || defaultGroup) === g),
    }))
    .filter((g) => g.items.length > 0);

  const passed = items.filter((i) => i.ok).length;
  const total = items.length;

  return (
    <div className="w-full h-full flex flex-col rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="px-4 pt-4 pb-3 shrink-0 border-b border-slate-100">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            {IconComp && <IconComp className={`w-5 h-5 ${iconColorClass}`} />}
            <div>
              <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
              {lastRun && <p className="text-xs text-slate-400">Verificado às {lastRun}</p>}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {score !== null && <ScoreCircle score={score} />}
            {score !== null && (
              <div className="text-right">
                <p
                  className={`text-xs font-semibold ${
                    score === 100
                      ? "text-green-600"
                      : score >= 80
                      ? "text-amber-600"
                      : "text-red-600"
                  }`}
                >
                  {score === 100 ? "✓ Completo" : score >= 80 ? "Quase lá" : "Atenção"}
                </p>
                <p className="text-xs text-slate-400">
                  {passed}/{total} itens
                </p>
              </div>
            )}
            <button
              type="button"
              onClick={runChecks}
              disabled={loading || !canRun}
              title={canRun ? "Atualizar verificação" : "Sem permissão para executar verificação"}
              className="h-8 w-8 inline-flex items-center justify-center rounded-md hover:bg-slate-100 disabled:opacity-40"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-600 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {score !== null && (
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-2">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                score === 100 ? "bg-green-500" : score >= 80 ? "bg-amber-400" : "bg-red-500"
              }`}
              style={{ width: `${score}%` }}
            />
          </div>
        )}
      </div>

      <div className="flex-1 overflow-auto px-4 py-4">
        {loading && items.length === 0 && (
          <div className="flex items-center justify-center py-8 gap-2 text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-sm">{loadingText}</span>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg mb-3 text-sm text-red-700">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {score === 100 && !loading && (
          <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg mb-3">
            <Zap className="w-4 h-4 text-green-600 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-green-700">{successTitle}</p>
              {successSubtitle && <p className="text-xs text-green-600">{successSubtitle}</p>}
            </div>
          </div>
        )}

        {grouped.map(({ group, items: gItems }) => (
          <div key={group} className="mb-4 last:mb-0">
            <div className="flex items-center gap-2 mb-1">
              <span
                className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                  groupColors[group] || "bg-slate-100 text-slate-600"
                }`}
              >
                {group}
              </span>
              <span className="text-xs text-slate-400">
                {gItems.filter((i) => i.ok).length}/{gItems.length}
              </span>
            </div>
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              {gItems.map((item) => (
                <StatusRow
                  key={item.id}
                  item={item}
                  itemMeta={itemMeta}
                  groupColors={groupColors}
                  defaultGroup={defaultGroup}
                />
              ))}
            </div>
          </div>
        ))}

        {!loading && items.length === 0 && !error && (
          <div className="text-center py-6 text-slate-400 text-sm">
            {canRun
              ? "Clique em atualizar para executar a verificação."
              : "Sem permissão para executar verificação de segurança."}
          </div>
        )}
      </div>
    </div>
  );
}
