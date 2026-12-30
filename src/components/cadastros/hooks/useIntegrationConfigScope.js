import { useRef } from 'react';
import { useUser } from '@/components/lib/UserContext';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import { normalizeIdentifier } from '@/components/lib/contextoMultiempresaPolicy';
import useCadastroFormScopeGuard from './useCadastroFormScopeGuard';

/** @param {{group_id?: unknown, grupo_id?: unknown, empresa_id?: unknown}|null|undefined} record */
export default function useIntegrationConfigScope(record, expectedGroupId, expectedEmpresaId) {
  const { contextoCanonico, contextoValido, isLoading } = useContextoVisual();
  const { groupId, empresaId } = contextoCanonico;
  const { user, isLoading: loadingUser } = useUser();
  const actorId = user?.id || null;
  const ready = contextoValido && !isLoading && !loadingUser && Boolean(actorId);
  const { isCurrent } = useCadastroFormScopeGuard(ready ? groupId : null, empresaId);
  const openedActor = useRef(null);
  const activeActor = useRef(null);
  activeActor.current = ready ? actorId : null;
  if (activeActor.current && !openedActor.current) openedActor.current = activeActor.current;
  const groupMarkers = [record?.group_id, record?.grupo_id, expectedGroupId].map(normalizeIdentifier);
  const recordEmpresa = normalizeIdentifier(record?.empresa_id);
  const windowMatches = expectedEmpresaId === undefined || normalizeIdentifier(expectedEmpresaId) === empresaId;
  const canUseScope = () => ready && activeActor.current === openedActor.current && windowMatches
    && groupMarkers.every(marker => marker === null || marker === groupId)
    && (recordEmpresa === null || recordEmpresa === empresaId)
    && isCurrent();

  return { groupId, empresaId, canUseScope };
}
