import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '@/components/lib/UserContext';
import usePermissions from '@/components/lib/usePermissions';
import { base44 } from '@/api/base44Client';
import { avaliarNecessidadeOnboarding } from './onboardingGuardPolicy';

/**
 * Guard que verifica se há empresas ou grupos cadastrados GLOBALMENTE.
 * Redireciona para /EmpresaOnboarding apenas em instalação nova comprovada
 * para perfil administrador, nunca em falha de API, resposta não autoritativa ou perfil restrito.
 */
export default function EmpresaOnboardingGuard({ children }) {
  const { user } = useUser();
  const { isAdmin, isLoading: permissionsLoading } = usePermissions();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user?.id || permissionsLoading) return undefined;
    const admin = isAdmin();
    if (!admin) return undefined;

    let cancelled = false;
    (async () => {
      try {
        const [empresas, grupos] = await Promise.all([
          base44.entities.Empresa.list('-updated_date', 1),
          base44.entities.GrupoEmpresarial.list('-updated_date', 1),
        ]);
        const decisao = avaliarNecessidadeOnboarding({
          user,
          isAdmin: admin,
          empresas,
          grupos,
          erroApi: false,
        });
        if (!cancelled && decisao.deveRedirecionar) {
          navigate('/EmpresaOnboarding');
        }
      } catch (err) {
        console.warn('[EmpresaOnboardingGuard] Falha ao verificar instalação:', err?.message || err);
      }
    })();
    return () => { cancelled = true; };
  }, [user, isAdmin, permissionsLoading, navigate]);

  return children;
}
