import { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import usePermissions from "@/components/lib/usePermissions";
import { useContextoVisual } from "@/components/lib/useContextoVisual";

const isPushHabilitado = () =>
  typeof window !== "undefined" &&
  "Notification" in window &&
  window.Notification.permission === "granted";

const solicitarPermissaoPush = async () => {
  if (typeof window === "undefined" || !("Notification" in window)) {
    toast.error("Este navegador não suporta notificações push");
    return false;
  }
  if (window.Notification.permission === "granted") return true;
  if (window.Notification.permission !== "denied") {
    const permission = await window.Notification.requestPermission();
    return permission === "granted";
  }
  return false;
};

const testarPushNotification = () => {
  if (!isPushHabilitado()) {
    toast.error("Permissão de notificações não concedida");
    return;
  }
  new window.Notification("🔔 Teste de Notificação", {
    body: "As notificações push estão funcionando corretamente!",
    icon: "/favicon.ico",
    badge: "/favicon.ico",
  });
};

export { isPushHabilitado, solicitarPermissaoPush, testarPushNotification };

const DEFAULT_PREFERENCES = {
  preferencias_notificacoes: {
    notificacoes_ativadas: true,
    canais: { sistema: true, email: false, push: false },
    categorias: {
      Sistema: true,
      Comercial: true,
      Financeiro: true,
      Estoque: true,
      RH: true,
      Fiscal: true,
      Geral: true,
    },
    prioridades: { Urgente: true, Alta: true, Normal: true, Baixa: false },
    horario_silencioso: { ativo: false, inicio: "22:00", fim: "08:00" },
    resumo_email: { ativo: false, frequencia: "Diário", horario: "09:00" },
    som_notificacao: true,
    notificacao_desktop: false,
  },
  configuracoes_sistema: {
    tema: "Claro",
    idioma: "pt-BR",
    timezone: "America/Sao_Paulo",
    formato_data: "DD/MM/YYYY",
    formato_moeda: "BRL",
  },
};

/**
 * Hook extraído de ConfiguracoesUsuario.jsx
 * Encapsula estado de preferências, mutations e handlers.
 */
export default function useConfiguracoesUsuario() {
  const queryClient = useQueryClient();
  const { isLoading: permissionsLoading } = usePermissions();
  const { empresaAtual, grupoAtual } = useContextoVisual();
  const groupId = grupoAtual?.id ?? null;
  const empresaId = empresaAtual?.id ?? null;

  const [saveSuccess, setSaveSuccess] = useState(false);
  const [pushHabilitado, setPushHabilitado] = useState(isPushHabilitado);
  const timerRef = useRef(null);
  const lastUserIdRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const { data: user } = useQuery({
    queryKey: ["currentUser", groupId, empresaId],
    queryFn: () => base44.auth.me(),
  });

  const [preferencesForm, setPreferencesForm] = useState(DEFAULT_PREFERENCES);
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!userId || lastUserIdRef.current === userId) return;
    lastUserIdRef.current = userId;
    setPreferencesForm((prev) => ({
      preferencias_notificacoes: user?.preferencias_notificacoes
        ? { ...prev.preferencias_notificacoes, ...user.preferencias_notificacoes }
        : prev.preferencias_notificacoes,
      configuracoes_sistema: user?.configuracoes_sistema
        ? { ...prev.configuracoes_sistema, ...user.configuracoes_sistema }
        : prev.configuracoes_sistema,
    }));
  }, [userId, user]);

  const updateUserMutation = useMutation({
    mutationFn: (data) => base44.auth.updateMe(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
      setSaveSuccess(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setSaveSuccess(false), 3000);
    },
    onError: (err) => {
      toast.error(err?.message || "Erro ao salvar preferências do usuário");
    },
  });

  const canSave = !permissionsLoading && Boolean(userId);

  const handleSave = () => {
    if (!canSave) {
      toast.error("Sessão ou permissões ainda não carregadas");
      return;
    }
    updateUserMutation.mutate(preferencesForm);
  };

  const updateNotificationPref = (path, value) => {
    const keys = path.split(".");
    setPreferencesForm((prev) => {
      const nextNotif = { ...prev.preferencias_notificacoes };
      let current = nextNotif;
      for (let i = 0; i < keys.length - 1; i++) {
        current[keys[i]] = { ...(current[keys[i]] || {}) };
        current = current[keys[i]];
      }
      current[keys[keys.length - 1]] = value;
      return { ...prev, preferencias_notificacoes: nextNotif };
    });
  };

  const updateSystemPref = (key, value) => {
    setPreferencesForm((prev) => ({
      ...prev,
      configuracoes_sistema: {
        ...prev.configuracoes_sistema,
        [key]: value,
      },
    }));
  };

  const handleSolicitarPush = async () => {
    const permitido = await solicitarPermissaoPush();
    setPushHabilitado(permitido);
    if (permitido) {
      setTimeout(() => testarPushNotification(), 500);
    }
  };

  return {
    user,
    canSave,
    preferencesForm,
    saveSuccess,
    pushHabilitado,
    updateUserMutation,
    handleSave,
    updateNotificationPref,
    updateSystemPref,
    handleSolicitarPush,
    testarPushNotification,
  };
}
