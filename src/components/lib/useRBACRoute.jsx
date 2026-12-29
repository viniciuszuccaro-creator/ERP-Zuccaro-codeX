import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import usePermissions from '@/components/lib/usePermissions';

export function useRBACRoute(moduleName, requiredAction = 'ver') {
  const navigate = useNavigate();
  const { user, isLoadingAuth } = useAuth();
  const { hasPermission, isLoading: loadingPermissions } = usePermissions();

  useEffect(() => {
    if (isLoadingAuth || loadingPermissions) return;

    if (!user) {
      navigate('/');
      return;
    }

    if (user.role === 'admin') return;

    const allowed = hasPermission(moduleName, null, requiredAction);
    if (!allowed) {
      console.warn(`[RBAC] Acesso negado: ${user?.full_name} tentou acessar ${moduleName}/${requiredAction}`);
      navigate('/');
    }
  }, [user, isLoadingAuth, loadingPermissions, moduleName, requiredAction, navigate, hasPermission]);

  return {
    isAuthorized: !isLoadingAuth && !loadingPermissions && (user?.role === 'admin' || hasPermission(moduleName, null, requiredAction)),
    isLoading: isLoadingAuth || loadingPermissions,
    user
  };
}
