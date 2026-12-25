/**
 * LayoutEffects — extrai todos os useEffect pesados do layout principal.
 * Responsabilidades: auditoria, PWA, offline, performance.
 */
import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { idbClearExpired } from "@/components/lib/useIndexedDBCache";
import usePermissions from "@/components/lib/usePermissions";

export default function LayoutEffects({
  user,
  empresaAtual,
  grupoAtual,
  moduleName,
  currentPageName,
  isOffline,
  setIsOffline,
  setIntegracoesOk,
}) {
  const queryClient = useQueryClient();
  const location = useLocation();
  const { hasPermission, isLoading: isLoadingPerms } = usePermissions();
  const userId = user?.id ?? null;
  const empresaId = empresaAtual?.id ?? null;
  const groupId = grupoAtual?.id ?? user?.data?.group_id ?? user?.group_id ?? null;

  useEffect(() => {
    const goOnline = () => setIsOffline?.(false);
    const goOffline = () => setIsOffline?.(true);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, [setIsOffline]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (!empresaId || isLoadingPerms) {
          if (!cancelled) setIntegracoesOk?.(true);
          return;
        }
        const allowed = hasPermission("Sistema", null, "ver");
        if (!allowed) {
          if (!cancelled) setIntegracoesOk?.(true);
          return;
        }
        const isAuth = await base44.auth.isAuthenticated();
        if (!isAuth) {
          if (!cancelled) setIntegracoesOk?.(true);
          return;
        }
        const res = await base44.functions.invoke("getEntityRecord", {
          entityName: "ConfiguracaoSistema",
          filter: { chave: `integracoes_${empresaId}` },
          limit: 1,
        });
        const cfg = Array.isArray(res?.data) ? res.data[0] || null : null;
        if (!cancelled) {
          setIntegracoesOk?.(
            Boolean(cfg?.integracao_nfe?.api_key && cfg?.integracao_boletos?.api_key)
          );
        }
      } catch {
        if (!cancelled) setIntegracoesOk?.(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [empresaId, isLoadingPerms, hasPermission, setIntegracoesOk]);

  useEffect(() => {
    try {
      queryClient.setDefaultOptions({
        queries: {
          staleTime: 120000,
          gcTime: 300000,
          refetchOnWindowFocus: false,
          refetchOnReconnect: false,
          retry: 0,
        },
        mutations: { retry: 0 },
      });
    } catch (e) {
      console.error("[layout] query default options catch:", e);
    }
  }, [queryClient, userId, empresaId, groupId, moduleName, currentPageName]);

  const navAuditedRef = useRef(new Set());
  useEffect(() => {
    if (!userId) return;
    const key = `${location.pathname}|${userId}`;
    if (navAuditedRef.current.has(key)) return;
    navAuditedRef.current.add(key);
    (async () => {
      try {
        if (await base44.auth.isAuthenticated()) {
          await base44.entities.AuditLog.create({
            usuario: user?.full_name || user?.email || "Usuário",
            usuario_id: userId,
            empresa_id: empresaId,
            group_id: groupId,
            acao: "Visualização",
            modulo: moduleName || "Sistema",
            tipo_auditoria: "ui",
            entidade: "Navegação",
            descricao: `Rota: ${location.pathname}`,
            data_hora: new Date().toISOString(),
          });
        }
      } catch (e) {
        console.error("[layout] nav audit catch:", e);
      }
    })();
  }, [location.pathname, userId, user?.full_name, user?.email, empresaId, groupId, moduleName]);

  useEffect(() => {
    try {
      Object.keys(sessionStorage)
        .filter((k) => k.startsWith("audit_block_"))
        .forEach((k) => sessionStorage.removeItem(k));
    } catch (e) {
      console.error("[layout] sessionStorage clear catch:", e);
    }
  }, [empresaId, groupId]);

  useEffect(() => {
    if (!moduleName || !userId || isLoadingPerms) return;
    const key = `audit_block_${moduleName}_${empresaId || "none"}`;
    try {
      const allowed = hasPermission(moduleName, null, "ver");
      if (!allowed && !sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, "1");
        base44.entities.AuditLog.create({
          usuario: user?.full_name || user?.email || "Usuário",
          usuario_id: userId,
          empresa_id:
            empresaId ||
            (typeof localStorage !== "undefined" ? localStorage.getItem("empresa_atual_id") : null),
          group_id:
            groupId ||
            (typeof localStorage !== "undefined" ? localStorage.getItem("group_atual_id") : null),
          acao: "Bloqueio",
          modulo: moduleName,
          tipo_auditoria: "seguranca",
          entidade: "Página",
          descricao: `Acesso negado ao módulo ${moduleName} (${currentPageName || ""})`,
          data_hora: new Date().toISOString(),
        }).catch((e) => console.error("[layout] audit block catch:", e));
      }
    } catch (e) {
      console.error("[layout] audit block error:", e);
    }
  }, [
    moduleName,
    currentPageName,
    userId,
    user?.full_name,
    user?.email,
    isLoadingPerms,
    hasPermission,
    empresaId,
    groupId,
  ]);

  useEffect(() => {
    const cleanup = () => {
      try {
        idbClearExpired();
      } catch (e) {
        console.error("[layout] idb cleanup catch:", e);
      }
    };
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(cleanup, { timeout: 10000 });
    } else {
      const t = setTimeout(cleanup, 8000);
      return () => clearTimeout(t);
    }
    return undefined;
  }, []);

  const deployAuditDoneRef = useRef(false);
  useEffect(() => {
    if (deployAuditDoneRef.current || !userId) return;
    deployAuditDoneRef.current = true;
    const t = setTimeout(() => {
      (async () => {
        try {
          if (await base44.auth.isAuthenticated()) {
            await base44.functions.invoke("deployAudit", {
              event: "app_loaded",
              module: moduleName || "Sistema",
              page: currentPageName,
            });
          }
        } catch (e) {
          console.error("[layout] deployAudit catch:", e);
        }
      })();
    }, 2000);
    return () => clearTimeout(t);
  }, [userId, moduleName, currentPageName]);

  useEffect(() => {
    if (!isOffline) return;
    try {
      const keys = JSON.parse(localStorage.getItem("rq_index_keys") || "[]");
      keys.forEach((k) => {
        try {
          const val = JSON.parse(localStorage.getItem(k) || "null");
          if (val != null) {
            const match = k.match(/^rq_(.*)_/);
            if (match) {
              queryClient.setQueryData(JSON.parse(match[1]), val);
            }
          }
        } catch (e) {
          console.error("[layout] offline hydrate item catch:", e);
        }
      });
    } catch (e) {
      console.error("[layout] offline hydrate catch:", e);
    }
  }, [isOffline, queryClient]);

  useEffect(() => {
    const cache = queryClient.getQueryCache();
    const indexKey = "rq_index_keys";
    const addToIndex = (k) => {
      try {
        const curr = JSON.parse(localStorage.getItem(indexKey) || "[]");
        if (!curr.includes(k)) {
          curr.push(k);
          localStorage.setItem(indexKey, JSON.stringify(curr));
        }
      } catch (e) {
        console.error("[layout] rq index catch:", e);
      }
    };
    const sub = cache.subscribe((event) => {
      try {
        if (event?.type !== "updated") return;
        const q = event.query;
        const state = q.getState?.();
        if (state?.data === undefined) return;
        const sk = `rq_${JSON.stringify(q.queryKey)}_${empresaId || ""}_${groupId || ""}`;
        localStorage.setItem(sk, JSON.stringify(state.data));
        addToIndex(sk);
      } catch (e) {
        console.error("[layout] rq subscribe catch:", e);
      }
    });
    return () => {
      if (typeof sub === "function") sub();
    };
  }, [queryClient, empresaId, groupId]);

  return null;
}
