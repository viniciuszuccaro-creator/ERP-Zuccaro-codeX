/** A mutação pertence ao contexto de origem mesmo quando a resposta chega após a navegação. */
export function invalidatePedidoAfterWrite(queryClient, { groupId, empresaId, actorId }, active) {
  if (!groupId || !empresaId || !actorId) return Promise.resolve();
  const sameActor = active?.groupId === groupId && active?.actorId === actorId;
  const companyActive = sameActor && active.empresaId === empresaId;
  const groupActive = sameActor && !active.empresaId && active.scopeType === 'grupo';
  return Promise.all([
    queryClient.invalidateQueries({
      queryKey: ['pedidos-http', groupId, empresaId, actorId],
      refetchType: companyActive ? 'active' : 'none',
    }),
    queryClient.invalidateQueries({
      queryKey: ['pedidos-http', groupId, null, actorId, 'resumo-comercial', 'grupo'],
      refetchType: groupActive ? 'active' : 'none',
    }),
  ]);
}
