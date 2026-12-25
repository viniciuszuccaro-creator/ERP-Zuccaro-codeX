import React, { useState, useEffect, useCallback } from "react";
import {
  Shield,
  AlertTriangle,
  Lock,
  Eye,
  Users,
  Activity,
  TrendingUp,
  CheckCircle2,
  RefreshCw,
  Clock,
  Search,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";

function formatDateTimeSP(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

function MetricCard({
  label,
  value,
  sub,
  icon: Icon,
  color = "text-blue-600",
  bg = "bg-blue-50",
  alert = false,
}) {
  return (
    <div
      className={`flex items-center gap-3 p-3 rounded-xl border ${
        alert ? "border-red-200 bg-red-50" : "border-slate-200 bg-white"
      }`}
    >
      <div className={`p-2 rounded-lg ${bg}`}>
        <Icon className={`w-4 h-4 ${color}`} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-slate-500 truncate">{label}</p>
        <p className={`text-lg font-bold ${color}`}>{value}</p>
        {sub && <p className="text-xs text-slate-400 truncate">{sub}</p>}
      </div>
    </div>
  );
}

function AlertRow({ tipo, severidade, detalhes }) {
  const colors = {
    Alta: "bg-red-100 text-red-700",
    Crítica: "bg-red-200 text-red-800",
    Média: "bg-amber-100 text-amber-700",
    Baixa: "bg-green-100 text-green-700",
  };
  return (
    <div className="flex items-start gap-3 py-2 border-b border-slate-100 last:border-0">
      <span
        className={`text-xs font-medium px-2 py-0.5 rounded shrink-0 ${
          colors[severidade] || colors.Baixa
        }`}
      >
        {severidade}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-slate-800">{tipo}</p>
        <p className="text-xs text-slate-500">{detalhes}</p>
      </div>
    </div>
  );
}

function SodConflictRow({ perfil }) {
  const [open, setOpen] = useState(false);
  const conflitos = perfil.conflitos_sod_detectados || [];
  const maxSev = conflitos.reduce((m, c) => {
    const o = { Baixa: 1, Média: 2, Alta: 3, Crítica: 4 };
    return (o[c.severidade] || 0) > (o[m] || 0) ? c.severidade : m;
  }, "Baixa");
  const colors = {
    Alta: "bg-red-100 text-red-700",
    Crítica: "bg-red-200 text-red-900",
    Média: "bg-amber-100 text-amber-700",
    Baixa: "bg-slate-100 text-slate-600",
  };

  return (
    <div className="border border-slate-200 rounded-lg mb-2 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className={`text-xs font-medium px-2 py-0.5 rounded ${colors[maxSev]}`}>
            {maxSev}
          </span>
          <span className="font-medium text-slate-800">{perfil.nome_perfil || perfil.id}</span>
          <span className="text-xs text-slate-400">{conflitos.length} conflito(s)</span>
        </div>
        {open ? (
          <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        )}
      </button>
      {open && (
        <div className="px-3 pb-3 space-y-1.5 border-t border-slate-200 bg-slate-50">
          {conflitos.map((c, i) => (
            <div key={i} className="flex items-start gap-2 pt-2">
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded shrink-0 ${
                  colors[c.severidade] || colors.Baixa
                }`}
              >
                {c.severidade}
              </span>
              <div>
                <p className="text-xs font-mono text-slate-600">{c.regra}</p>
                <p className="text-xs text-slate-500">{c.descricao}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function HistoricoRow({ log }) {
  const dateVal = log.data_hora || log.created_date;
  return (
    <div className="flex items-start gap-3 py-2 border-b border-slate-100 last:border-0">
      <Clock className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-slate-700 truncate">
          {log.descricao || log.acao}
        </p>
        <p className="text-xs text-slate-400">
          {log.usuario} · {formatDateTimeSP(dateVal)}
        </p>
      </div>
    </div>
  );
}

export default function SecurityMetricsPanel({
  autoLoad = true,
  podeVisualizar,
  initialMetrics = null,
  initialAlerts = null,
  initialSodPerfis = null,
  initialHistorico = null,
}) {
  const { empresaAtual, grupoAtual, filterInContext } = useContextoVisual();
  const { hasPermission, canEdit, isLoading: permLoading } = usePermissions();

  const canView =
    typeof podeVisualizar === "boolean"
      ? podeVisualizar
      : !permLoading &&
        (hasPermission?.("Admin.Seguranca.visualizar") ||
          hasPermission?.("Administracao.Seguranca.visualizar") ||
          canEdit?.("Administracao", "Seguranca"));

  const [activeTab, setActiveTab] = useState("alertas");
  const [loading, setLoading] = useState(false);
  const [sodLoading, setSodLoading] = useState(false);
  const [metrics, setMetrics] = useState(initialMetrics);
  const [alerts, setAlerts] = useState(() => (Array.isArray(initialAlerts) ? initialAlerts : []));
  const [sodPerfis, setSodPerfis] = useState(() =>
    Array.isArray(initialSodPerfis) ? initialSodPerfis : []
  );
  const [historico, setHistorico] = useState(() =>
    Array.isArray(initialHistorico) ? initialHistorico : []
  );
  const [lastRun, setLastRun] = useState(null);

  const scope = {
    ...(empresaAtual?.id ? { empresa_id: empresaAtual.id } : {}),
    ...(grupoAtual?.id ? { group_id: grupoAtual.id } : {}),
  };

  const loadMetrics = useCallback(async () => {
    if (!canView) return;
    setLoading(true);
    try {
      const logs = await filterInContext(
        "AuditLog",
        { tipo_auditoria: "seguranca" },
        "-data_hora",
        200
      );

      const now = Date.now();
      const w15 = now - 15 * 60 * 1000;
      const w24 = now - 24 * 60 * 60 * 1000;
      const recent = (logs || []).filter(
        (l) => new Date(l.data_hora || l.created_date).getTime() > w15
      );
      const last24 = (logs || []).filter(
        (l) => new Date(l.data_hora || l.created_date).getTime() > w24
      );

      const bloqueios15 = recent.filter((l) => l.acao === "Bloqueio").length;
      const rlsBlocks = recent.filter((l) => /RLS:/i.test(l.descricao || "")).length;
      const piiOps = last24.filter((l) => /PII/i.test(l.descricao || "")).length;
      const offHour = last24.filter((l) => {
        const h = new Date(l.data_hora || l.created_date).getHours();
        return (h < 6 || h >= 22) && ["Criação", "Edição", "Exclusão"].includes(l.acao || "");
      }).length;
      const adminOnlyBlocks = last24.filter((l) =>
        /requer perfil admin/i.test(l.descricao || "")
      ).length;

      const perfisSod = await filterInContext(
        "PerfilAcesso",
        { requer_aprovacao_especial: true },
        "-updated_date",
        100
      ).catch(() => []);
      const sodConflitos = (perfisSod || []).reduce(
        (s, p) => s + (p.conflitos_sod_detectados?.length || 0),
        0
      );

      setMetrics({
        bloqueios15,
        rlsBlocks,
        piiOps,
        offHour,
        sodConflitos,
        adminOnlyBlocks,
        analisados: (logs || []).length,
      });

      const alertRes = await base44.functions
        .invoke("securityAlerts", { force: true, filtros: scope })
        .catch(() => ({ data: null }));
      if (alertRes?.data?.alerts > 0) {
        const alertLogs = await filterInContext(
          "AuditLog",
          { tipo_auditoria: "seguranca", entidade: "SecurityAlerts" },
          "-data_hora",
          1
        );
        setAlerts(alertLogs?.[0]?.dados_novos?.suspicious || []);
      } else {
        setAlerts([]);
      }

      setLastRun(
        new Date().toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo" })
      );
    } catch (e) {
      console.error("SecurityMetricsPanel:", e);
    } finally {
      setLoading(false);
    }
  }, [canView, filterInContext, scope.empresa_id, scope.group_id]);

  const loadSod = useCallback(async () => {
    if (!canView) return;
    setSodLoading(true);
    try {
      const perfis = await filterInContext("PerfilAcesso", {}, "-updated_date", 100);
      const comConflito = (perfis || []).filter(
        (p) => (p.conflitos_sod_detectados || []).length > 0
      );
      setSodPerfis(comConflito);
    } catch (e) {
      console.error("[seguranca-governanca] loadSod:", e);
    } finally {
      setSodLoading(false);
    }
  }, [canView, filterInContext]);

  const loadHistorico = useCallback(async () => {
    if (!canView) return;
    try {
      const logs = await filterInContext(
        "AuditLog",
        { tipo_auditoria: "seguranca" },
        "-data_hora",
        50
      );
      setHistorico(logs || []);
    } catch (e) {
      console.error("[seguranca-governanca] loadHistorico:", e);
    }
  }, [canView, filterInContext]);

  const forceSodScan = async () => {
    if (!canView) return;
    setSodLoading(true);
    try {
      await base44.functions.invoke("sodValidator", { force: true, ...scope });
      await loadSod();
    } catch (e) {
      console.error("[seguranca-governanca] forceSodScan:", e);
    } finally {
      setSodLoading(false);
    }
  };

  useEffect(() => {
    if (!autoLoad || !canView) return;
    loadMetrics();
    loadSod();
    loadHistorico();
  }, [autoLoad, canView, empresaAtual?.id, grupoAtual?.id, loadMetrics, loadSod, loadHistorico]);

  return (
    <div className="w-full h-full flex flex-col gap-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-blue-600" />
          <h3 className="font-semibold text-slate-800">Segurança em Tempo Real</h3>
          {lastRun && <span className="text-xs text-slate-400">Atualizado: {lastRun}</span>}
        </div>
        <button
          type="button"
          onClick={loadMetrics}
          disabled={loading || !canView}
          className="inline-flex items-center px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
          Analisar
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-2">
        <MetricCard
          label="Bloqueios (15min)"
          value={metrics?.bloqueios15 ?? "–"}
          icon={Lock}
          color={metrics?.bloqueios15 > 10 ? "text-red-600" : "text-blue-600"}
          bg={metrics?.bloqueios15 > 10 ? "bg-red-50" : "bg-blue-50"}
          alert={metrics?.bloqueios15 > 10}
        />
        <MetricCard
          label="Acesso Cruzado RLS"
          value={metrics?.rlsBlocks ?? "–"}
          icon={Shield}
          color={metrics?.rlsBlocks > 0 ? "text-red-600" : "text-green-600"}
          bg={metrics?.rlsBlocks > 0 ? "bg-red-50" : "bg-green-50"}
          alert={metrics?.rlsBlocks > 0}
        />
        <MetricCard
          label="Admin-Only Bloq."
          value={metrics?.adminOnlyBlocks ?? "–"}
          icon={Lock}
          sub="Escrita em entidades protegidas"
          color={metrics?.adminOnlyBlocks > 0 ? "text-red-600" : "text-green-600"}
          bg={metrics?.adminOnlyBlocks > 0 ? "bg-red-50" : "bg-green-50"}
          alert={metrics?.adminOnlyBlocks > 0}
        />
        <MetricCard
          label="Ops. PII (24h)"
          value={metrics?.piiOps ?? "–"}
          icon={Eye}
          color={metrics?.piiOps > 20 ? "text-amber-600" : "text-violet-600"}
          bg={metrics?.piiOps > 20 ? "bg-amber-50" : "bg-violet-50"}
          alert={metrics?.piiOps > 20}
        />
        <MetricCard
          label="Fora do Horário (24h)"
          value={metrics?.offHour ?? "–"}
          icon={Activity}
          color={metrics?.offHour > 5 ? "text-amber-600" : "text-slate-600"}
          bg={metrics?.offHour > 5 ? "bg-amber-50" : "bg-slate-50"}
          alert={metrics?.offHour > 5}
        />
        <MetricCard
          label="Conflitos SoD"
          value={metrics?.sodConflitos ?? "–"}
          icon={Users}
          color={metrics?.sodConflitos > 0 ? "text-red-600" : "text-green-600"}
          bg={metrics?.sodConflitos > 0 ? "bg-red-50" : "bg-green-50"}
          alert={metrics?.sodConflitos > 0}
        />
        <MetricCard
          label="Logs Analisados"
          value={metrics?.analisados ?? "–"}
          icon={TrendingUp}
          color="text-indigo-600"
          bg="bg-indigo-50"
        />
      </div>

      <div className="flex-1 flex flex-col min-h-0">
        <div className="inline-flex rounded-lg bg-slate-100 p-1 w-fit gap-1">
          <button
            type="button"
            onClick={() => setActiveTab("alertas")}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
              activeTab === "alertas" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
            }`}
          >
            <AlertTriangle className="w-3 h-3" />
            Alertas
            {alerts.length > 0 && (
              <span className="ml-1 rounded bg-red-500 text-white text-xs px-1">
                {alerts.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("sod")}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
              activeTab === "sod" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
            }`}
          >
            <Users className="w-3 h-3" />
            SoD
            {sodPerfis.length > 0 && (
              <span className="ml-1 rounded bg-amber-500 text-white text-xs px-1">
                {sodPerfis.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("historico")}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
              activeTab === "historico" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
            }`}
          >
            <Clock className="w-3 h-3" />
            Histórico
          </button>
        </div>

        {activeTab === "alertas" && (
          <div className="flex-1 overflow-auto mt-3 rounded-lg border border-slate-200 bg-white">
            <div className="px-4 pt-3 pb-2 border-b border-slate-100">
              <h4 className="text-sm font-semibold flex items-center gap-2 text-slate-800">
                {alerts.length > 0 ? (
                  <>
                    <AlertTriangle className="w-4 h-4 text-red-500" />
                    {alerts.length} alerta(s) ativo(s)
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                    Nenhum alerta ativo
                  </>
                )}
              </h4>
            </div>
            <div className="px-4 pb-4 overflow-y-auto max-h-64">
              {alerts.length === 0 && !loading && (
                <p className="text-sm text-slate-400 text-center py-4">
                  Sistema seguro nos últimos 15 minutos.
                </p>
              )}
              {alerts.map((a, i) => (
                <AlertRow key={i} {...a} />
              ))}
            </div>
          </div>
        )}

        {activeTab === "sod" && (
          <div className="flex-1 overflow-auto mt-3 rounded-lg border border-slate-200 bg-white">
            <div className="px-4 pt-3 pb-2 border-b border-slate-100 flex items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-slate-800">
                {sodPerfis.length === 0
                  ? "Nenhum conflito SoD detectado"
                  : `${sodPerfis.length} perfil(is) com conflito`}
              </h4>
              <button
                type="button"
                onClick={forceSodScan}
                disabled={sodLoading || !canView}
                className="inline-flex items-center px-2.5 py-1 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <Search className={`w-3.5 h-3.5 mr-1.5 ${sodLoading ? "animate-pulse" : ""}`} />
                Forçar Scan
              </button>
            </div>
            <div className="px-4 py-3 overflow-y-auto max-h-72">
              {sodPerfis.length === 0 && !sodLoading && (
                <p className="text-sm text-slate-400 text-center py-4">
                  Todos os perfis estão em conformidade SoD.
                </p>
              )}
              {sodPerfis.map((p) => (
                <SodConflictRow key={p.id} perfil={p} />
              ))}
            </div>
          </div>
        )}

        {activeTab === "historico" && (
          <div className="flex-1 overflow-auto mt-3 rounded-lg border border-slate-200 bg-white">
            <div className="px-4 pt-3 pb-2 border-b border-slate-100 flex items-center justify-between">
              <h4 className="text-sm font-semibold text-slate-800">
                Últimos 50 eventos de segurança
              </h4>
              <button
                type="button"
                onClick={loadHistorico}
                disabled={!canView}
                className="p-1.5 rounded-md hover:bg-slate-100 disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5 text-slate-600" />
              </button>
            </div>
            <div className="px-4 pb-4 overflow-y-auto max-h-72">
              {historico.length === 0 && (
                <p className="text-sm text-slate-400 text-center py-4">
                  Nenhum evento encontrado.
                </p>
              )}
              {historico.map((l, i) => (
                <HistoricoRow key={i} log={l} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
