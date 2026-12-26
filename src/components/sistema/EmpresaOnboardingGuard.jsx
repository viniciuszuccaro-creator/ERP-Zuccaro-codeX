import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "@/components/lib/UserContext";
import { base44 } from "@/api/base44Client";

/**
 * Guard que verifica se há empresas cadastradas GLOBALMENTE (não por contexto).
 * Redireciona para /EmpresaOnboarding apenas se NENHUMA empresa existir no sistema.
 */
export default function EmpresaOnboardingGuard({ children }) {
  const { user } = useUser();
  const navigate = useNavigate();
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await base44.entities.Empresa.list("-updated_date", 1);
        if (!cancelled && (!res || res.length === 0)) {
          navigate("/EmpresaOnboarding");
        }
      } catch (err) {
        console.error("[EmpresaOnboardingGuard] check error:", err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, navigate]);

  return children;
}
