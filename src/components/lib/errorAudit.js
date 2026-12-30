import { base44 } from "@/api/base44Client";

export async function sendErrorAudit(payload) {
  if (!await base44.auth.isAuthenticated()) return;
  const response = await base44.functions.invoke('auditError', payload);
  const receipt = response?.data ?? response;
  if (receipt?.ok !== true || receipt.local === true) {
    throw new Error('A auditoria de erro não confirmou a gravação.');
  }
}
