import { useUser } from "./UserContext";
import { useContextoVisual } from "./useContextoVisual";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";

const NIVEIS_ACESSO = ['Nenhum', 'Visualizar', 'Editar', 'Criar', 'Excluir', 'Aprovar'];
const ACOES_POR_NIVEL = ['visualizar', 'editar', 'criar', 'excluir', 'aprovar'];

/**
 * Hook para verificar permissões contextuais baseadas em empresa, módulo e ação
 * Substitui o usePermissions com suporte multi-empresa
 */
export function usePermissoesEmpresa() {
  const { user } = useUser();
  const { contextoCanonico, contextoValido, isLoading: carregandoContexto } = useContextoVisual();
  const empresaAtual = contextoCanonico.scopeType === 'empresa' ? contextoCanonico.empresaId : null;
  const grupoAtual = contextoCanonico.groupId;
  const consultaAtiva = Boolean(user?.id && empresaAtual && grupoAtual && contextoValido && !carregandoContexto);

  const consulta = useQuery({
    queryKey: ['permissoes-empresa', user?.id, empresaAtual, grupoAtual],
    queryFn: () => base44.entities.PermissaoEmpresaModulo.filter({
      usuario_id: user.id,
      empresa_id: empresaAtual,
      ativo: true
    }),
    enabled: consultaAtiva,
  });
  const permissoes = consultaAtiva && consulta.isSuccess
    ? consulta.data.filter((item) => item.usuario_id === user.id && item.empresa_id === empresaAtual
      && item.ativo === true && (!item.group_id || item.group_id === grupoAtual))
    : [];

  const obterNivelAcesso = (modulo, submodulo = null, aba = null) => {
    const regras = permissoes.filter((regra) => regra.modulo === modulo
      && (regra.submodulo || null) === submodulo && (regra.aba || null) === aba);
    if (regras.length === 0) return NIVEIS_ACESSO[0];

    const nivel = Math.min(...regras.map((regra) => Math.max(0, NIVEIS_ACESSO.indexOf(regra.nivel_acesso))));
    return NIVEIS_ACESSO[nivel];
  };

  const temPermissao = (modulo, acao, submodulo = null, aba = null) => {
    // Fail-closed: role admin / acesso_consolidado nao bypassam matriz
    const indiceAcao = ACOES_POR_NIVEL.indexOf(acao.toLowerCase());
    return indiceAcao >= 0 && indiceAcao < NIVEIS_ACESSO.indexOf(obterNivelAcesso(modulo, submodulo, aba));
  };

  /**
   * Verifica se pode visualizar um módulo
   */
  const podeVisualizar = (modulo, submodulo = null, aba = null) => {
    return temPermissao(modulo, 'visualizar', submodulo, aba);
  };

  /**
   * Verifica se pode editar
   */
  const podeEditar = (modulo, submodulo = null, aba = null) => {
    return temPermissao(modulo, 'editar', submodulo, aba);
  };

  /**
   * Verifica se pode criar
   */
  const podeCriar = (modulo, submodulo = null, aba = null) => {
    return temPermissao(modulo, 'criar', submodulo, aba);
  };

  /**
   * Verifica se pode excluir
   */
  const podeExcluir = (modulo, submodulo = null, aba = null) => {
    return temPermissao(modulo, 'excluir', submodulo, aba);
  };

  /**
   * Verifica se pode aprovar
   */
  const podeAprovar = (modulo, submodulo = null, aba = null) => {
    return temPermissao(modulo, 'aprovar', submodulo, aba);
  };

  /**
   * Registrar log de auditoria automaticamente
   */
  const registrarLog = async (acao, modulo, entidade = null, registroId = null, detalhes = null) => {
    if (!consultaAtiva) return;
    try {
      await base44.entities.AuditLog.create({
        usuario: user?.full_name || user?.email,
        usuario_id: user?.id,
        acao: acao,
        modulo: modulo,
        entidade: entidade,
        registro_id: registroId,
        descricao: detalhes?.descricao,
        dados_anteriores: detalhes?.dados_anteriores,
        dados_novos: detalhes?.dados_novos,
        empresa_id: empresaAtual,
        empresa_nome: user?.empresas_vinculadas?.find(e => e.empresa_id === empresaAtual)?.empresa_nome,
        data_hora: new Date().toISOString()
      });
    } catch (error) {
      console.error('Erro ao registrar log de auditoria:', error);
    }
  };

  return {
    user,
    empresaAtual,
    permissoes,
    isAdmin: user?.role === 'admin',
    temAcessoConsolidado: user?.acesso_consolidado || false,
    temPermissao,
    podeVisualizar,
    podeEditar,
    podeCriar,
    podeExcluir,
    podeAprovar,
    obterNivelAcesso,
    registrarLog,
    isLoading: carregandoContexto || (consultaAtiva && consulta.isPending)
  };
}

/**
 * Componente para proteger ações baseado em permissões multi-empresa
 */
export function AcaoProtegidaEmpresa({ 
  children, 
  modulo, 
  acao,
  submodulo = null,
  aba = null,
  fallback = null,
  showMessage = false
}) {
  const { temPermissao, isLoading } = usePermissoesEmpresa();

  if (isLoading) {
    return fallback || null;
  }

  const permitido = temPermissao(modulo, acao, submodulo, aba);

  if (!permitido) {
    if (showMessage) {
      return (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-700">
            Você não tem permissão para {acao} em {modulo}
            {submodulo && ` > ${submodulo}`}
            {aba && ` > ${aba}`}
          </p>
        </div>
      );
    }
    return fallback;
  }

  return <>{children}</>;
}

export default usePermissoesEmpresa;