/**
 * Política de decisão do EmpresaOnboardingGuard.
 * Só autoriza redirecionamento para /EmpresaOnboarding quando há instalação nova comprovada:
 * - usuário autenticado e administrador (perfil restrito nunca redireciona)
 * - sem falha de API
 * - listas de Empresa e GrupoEmpresarial retornadas como arrays vazios autoritativos.
 * @param {{ user?: { id?: string } | null, isAdmin?: boolean, empresas?: unknown, grupos?: unknown, erroApi?: boolean }} params
 */
export function avaliarNecessidadeOnboarding({ user, isAdmin, empresas, grupos, erroApi } = {}) {
  if (erroApi) return { deveRedirecionar: false, motivo: 'erro_api' };
  if (!user?.id) return { deveRedirecionar: false, motivo: 'sem_usuario' };
  if (!isAdmin) return { deveRedirecionar: false, motivo: 'perfil_restrito' };
  if (!Array.isArray(empresas) || !Array.isArray(grupos)) {
    return { deveRedirecionar: false, motivo: 'resposta_nao_autoritativa' };
  }
  if (empresas.length === 0 && grupos.length === 0) {
    return { deveRedirecionar: true, motivo: 'instalacao_nova_comprovada' };
  }
  return { deveRedirecionar: false, motivo: 'contexto_existente' };
}
