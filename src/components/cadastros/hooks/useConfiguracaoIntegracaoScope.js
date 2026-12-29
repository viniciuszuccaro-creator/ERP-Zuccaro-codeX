import { useRef } from 'react';
import { useUser } from '@/components/lib/UserContext';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import useCadastroFormScopeGuard from './useCadastroFormScopeGuard';

export default function useConfiguracaoIntegracaoScope(registro, { grupoSolicitado, empresaSolicitada, scope }) {
  const { user } = useUser();
  const { contextoCanonico, contextoValido: escopoValido, isLoading } = useContextoVisual();
  const { groupId, empresaId } = contextoCanonico;
  const { isCurrent } = useCadastroFormScopeGuard(isLoading ? null : groupId, empresaId);
  const atorInicial = useRef(null);

  if (user?.id && escopoValido && !isLoading && !atorInicial.current) atorInicial.current = user.id;

  const contextoValido = Boolean(user?.id && atorInicial.current === user.id && escopoValido && !isLoading
    && [grupoSolicitado, scope?.group_id, registro?.group_id, registro?.grupo_id].every(id => id == null || id === groupId)
    && [empresaSolicitada, registro?.empresa_id].every(id => id == null || id === empresaId)
    && (!scope || (scope.empresa_id || null) === (empresaId || null)));

  return { contextoValido, isCurrent, actorId: user?.id, groupId, empresaId };
}
