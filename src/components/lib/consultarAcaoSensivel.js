import { isSensitiveGuardAllowed } from './sensitiveActionGuardPolicy.js';

export async function consultarAcaoSensivel(request, invoke, isCurrent) {
  try {
    if (!request.valid || !isCurrent()) return false;
    const response = await invoke(request.payload);
    return isCurrent() && isSensitiveGuardAllowed(response);
  } catch {
    return false;
  }
}


// Só compara a identidade capturada durante a consulta. Nada vai para cache ou requisição.
export function lerIdentidadeSessao() {
  try {
    const storage = typeof window === 'undefined' ? null : window.localStorage;
    return JSON.stringify([
      storage?.getItem('erp_runtime_scope'),
      storage?.getItem('base44_access_token'),
    ]);
  } catch {
    return null;
  }
}
