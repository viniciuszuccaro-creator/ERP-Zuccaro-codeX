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
  if (activity?.days === 30 && validCount(activity.concessoesLeitura) &&
      validCount(activity.revogacoesLeitura) &&
      (activity.concessoesLeitura > 0 || activity.revogacoesLeitura > 0)) {
    findings.push({
      key: 'permissoes-leitura',
      evidence: `Permissões de leitura nos últimos 30 dias: ${activity.concessoesLeitura} concedidas e ${activity.revogacoesLeitura} revogadas.`,
      review: 'Confira se as alterações de leitura têm justificativa e autorização no histórico do vínculo.',
    });
  }
  return findings;
}
