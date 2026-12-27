const validCount = (value) => Number.isSafeInteger(value) && value >= 0;

export function buildAccessReviewFindings(summary, activity) {
  const findings = [];
  if (validCount(summary?.ativos) && validCount(summary?.administradoresAtivos) &&
      summary.administradoresAtivos > 0 && summary.administradoresAtivos <= summary.ativos) {
    findings.push({
      key: 'administradores',
      evidence: `${summary.administradoresAtivos} de ${summary.ativos} vínculos ativos têm papel administrativo.`,
      review: 'Confirme se cada vínculo administrativo ainda é necessário para a função exercida.',
    });
  }
  if (activity?.days === 30 && validCount(activity.inativacoes) && validCount(activity.reativacoes) &&
      activity.reativacoes > 0) {
    findings.push({
      key: 'reativacoes',
      evidence: `${activity.reativacoes} reativações auditadas nos últimos 30 dias.`,
      review: 'Confira a justificativa e a autorização no histórico do vínculo reativado.',
    });
  }
  return findings;
}
