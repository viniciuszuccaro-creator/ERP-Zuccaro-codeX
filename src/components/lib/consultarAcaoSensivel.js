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
