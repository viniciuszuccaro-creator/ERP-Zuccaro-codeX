import { base44 } from "@/api/base44Client";

export async function sendErrorAudit(payload, isCurrent = () => true) {
  if (!isCurrent() || !await base44.auth.isAuthenticated() || !isCurrent()) return;
  const response = await base44.functions.invoke('auditError', payload);
  const receipt = response?.data ?? response;
  if (receipt?.ok !== true || receipt.local === true) {
    throw new Error('A auditoria de erro não confirmou a gravação.');
  }
}
