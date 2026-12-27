export const normalizeEmpresaIds = (values = []) => (Array.isArray(values) ? values : [])
  .map((item) => (typeof item === "string" ? item : item?.empresa_id || item?.id))
  .filter(Boolean);

export const perfilNoEscopo = ({ perfil, contexto, grupoAtivoId, empresaAtivaId, empresasGrupoIds = [] }) => {
  if (!perfil || !grupoAtivoId) return false;

  const vinculadas = normalizeEmpresaIds(
    perfil.empresas_vinculadas || perfil.empresas || perfil.empresas_ids || perfil.empresas_grupo_ids
  );
  const perfilGroupId = perfil.group_id || perfil.grupo_id || perfil.groupId || perfil.grupoId;
  const perfilEmpresaId = perfil.empresa_id || perfil.empresaId || perfil.empresa_atual_id;
  if (perfilGroupId && perfilGroupId !== grupoAtivoId) return false;
  if (contexto === "grupo") {
    return perfilGroupId === grupoAtivoId
      || empresasGrupoIds.includes(perfilEmpresaId)
      || vinculadas.some((id) => empresasGrupoIds.includes(id));
  }

  if (!empresaAtivaId) return false;
  if (perfilEmpresaId || vinculadas.length) {
    return perfilEmpresaId === empresaAtivaId || vinculadas.includes(empresaAtivaId);
  }
  return perfilGroupId === grupoAtivoId;
};

export const usuarioNoEscopo = ({ usuario, contexto, grupoAtivoId, empresaAtivaId, empresasGrupoIds = [] }) => {
  if (!usuario || !grupoAtivoId) return false;

  const grupoUsuario = usuario.group_id || usuario.grupo_id || usuario.grupo_atual_id;
  if (grupoUsuario && grupoUsuario !== grupoAtivoId) return false;

  const vinculadas = normalizeEmpresaIds(
    (Array.isArray(usuario.empresas_vinculadas) ? usuario.empresas_vinculadas : [])
      .filter((vinculo) => vinculo && vinculo.ativo !== false)
  );
  if (contexto === "grupo") {
    return grupoUsuario === grupoAtivoId ||
      empresasGrupoIds.includes(usuario.empresa_id) ||
      empresasGrupoIds.includes(usuario.empresa_atual_id) ||
      vinculadas.some((id) => empresasGrupoIds.includes(id));
  }

  return Boolean(empresaAtivaId && (
    usuario.empresa_id === empresaAtivaId ||
    usuario.empresa_atual_id === empresaAtivaId ||
    vinculadas.includes(empresaAtivaId)
  ));
};

export const PERFIL_FORM_DEFAULT = {
  nome_perfil: "",
  descricao: "",
  nivel_perfil: "Operacional",
  escopo_acesso: "grupo_empresa",
  setores_permitidos: [],
  permissoes: {},
  ativo: true,
};

/** @typedef {Omit<Partial<typeof PERFIL_FORM_DEFAULT>, 'permissoes' | 'setores_permitidos'> & {
 * permissoes?: Record<string, Record<string, string[]>>,
 * setores_permitidos?: string[]
 * } & Record<string, unknown>} PerfilFormInput
 */

export const normalizeSetoresPerfil = (valor = []) => {
  const origem = Array.isArray(valor) ? valor : String(valor || "").split(",");
  return origem
    .map((item) => String(item || "").trim())
    .filter(Boolean);
};

export const buildPerfilFormState = (perfil = {}) => ({
  nome_perfil: perfil.nome_perfil || "",
  descricao: perfil.descricao || "",
  nivel_perfil: perfil.nivel_perfil || "Operacional",
  escopo_acesso: perfil.escopo_acesso || perfil.nivel_acesso_contexto || "grupo_empresa",
  setores_permitidos: normalizeSetoresPerfil(perfil.setores_permitidos || perfil.departamentos_permitidos || []),
  permissoes: perfil.permissoes || {},
  ativo: perfil.ativo !== false,
});

export const buildPerfilStats = ({ perfis = [], usuarios = [] }) => {
  const totalUsuarios = usuarios.length;
  const usuariosComPerfil = usuarios.filter((usuario) => usuario.perfil_acesso_id).length;
  const usuariosSemPerfil = totalUsuarios - usuariosComPerfil;
  const cobertura = totalUsuarios > 0 ? Math.round((usuariosComPerfil / totalUsuarios) * 100) : 0;

  return {
    totalPerfis: perfis.length,
    perfisAtivos: perfis.filter((perfil) => perfil.ativo !== false).length,
    totalUsuarios,
    usuariosComPerfil,
    usuariosSemPerfil,
    cobertura,
  };
};

export const filterPerfisByBusca = (perfis = [], busca = "") => {
  const termo = String(busca || "").trim().toLowerCase();
  if (!termo) return perfis;
  return perfis.filter((perfil) => String(perfil.nome_perfil || "").toLowerCase().includes(termo));
};

export const countPermissoesTotal = (permissoes = {}) => Object.values(permissoes || {})
  .reduce((total, modulo) => total + Object.values(modulo || {})
    .reduce((subtotal, secao) => subtotal + (secao?.length || 0), 0), 0);

/** @param {{perfil?: PerfilFormInput & {id?: string, nome?: string}, usuarios?: {perfil_acesso_id?: string}[]}} options */
export const buildPerfilCardInfo = ({ perfil = {}, usuarios = [] }) => {
  const usuariosVinculados = usuarios.filter((usuario) => usuario.perfil_acesso_id === perfil.id);

  return {
    permissoesTotal: countPermissoesTotal(perfil.permissoes),
    usuariosVinculados,
    usuariosVinculadosTotal: usuariosVinculados.length,
    ativo: perfil.ativo !== false,
    nome: perfil.nome_perfil || perfil.nome || "Perfil",
  };
};

export const countPermissoesModulo = (permissoes = {}, modulo) => Object.values(permissoes?.[modulo] || {})
  .reduce((total, secao) => total + (secao?.length || 0), 0);

/** @param {{formPerfil?: PerfilFormInput, grupoAtivoId?: string | null, empresaAtivaId?: string | null}} options */
export const buildPerfilFormSubmitPayload = ({ formPerfil = {}, grupoAtivoId, empresaAtivaId }) => ({
  ...formPerfil,
  nivel_acesso_contexto: formPerfil.escopo_acesso,
  acesso_grupo: formPerfil.escopo_acesso === "grupo" || formPerfil.escopo_acesso === "grupo_empresa",
  acesso_empresas: ["empresa", "grupo_empresa", "setores"].includes(formPerfil.escopo_acesso),
  departamentos_permitidos: formPerfil.setores_permitidos || [],
  group_id: grupoAtivoId || null,
  grupo_id: grupoAtivoId || null,
  ...(empresaAtivaId ? { empresa_id: empresaAtivaId } : {}),
});

export const togglePermissaoState = ({ permissoes = {}, modulo, secao, acao }) => {
  const novasPerms = { ...permissoes };
  if (!novasPerms[modulo]) novasPerms[modulo] = {};
  if (!novasPerms[modulo][secao]) novasPerms[modulo][secao] = [];

  const marcada = novasPerms[modulo][secao].includes(acao);
  novasPerms[modulo][secao] = marcada
    ? novasPerms[modulo][secao].filter((item) => item !== acao)
    : [...novasPerms[modulo][secao], acao];

  return novasPerms;
};

export const toggleSecaoPermissoesState = ({ permissoes = {}, modulo, secao, acoes = [] }) => {
  const novasPerms = { ...permissoes };
  if (!novasPerms[modulo]) novasPerms[modulo] = {};

  const todasAcoes = acoes.map((item) => item.id);
  const temTodas = todasAcoes.every((acao) => novasPerms[modulo][secao]?.includes(acao));
  novasPerms[modulo][secao] = temTodas ? [] : [...todasAcoes];

  return novasPerms;
};

export const toggleModuloPermissoesState = ({ permissoes = {}, modulo, estruturaSistema = {}, acoes = [] }) => {
  const novasPerms = { ...permissoes };
  const todasAcoes = acoes.map((item) => item.id);
  const secoes = Object.keys(estruturaSistema[modulo]?.secoes || {});
  const tudoMarcado = secoes.every((secao) => todasAcoes.every((acao) => novasPerms[modulo]?.[secao]?.includes(acao)));

  novasPerms[modulo] = {};
  secoes.forEach((secao) => {
    novasPerms[modulo][secao] = tudoMarcado ? [] : [...todasAcoes];
  });

  return novasPerms;
};

export const toggleGlobalPermissoesState = ({ permissoes = {}, estruturaSistema = {}, acoes = [] }) => {
  const todasAcoes = acoes.map((item) => item.id);
  const algumVazio = Object.keys(estruturaSistema).some((modulo) => Object.keys(estruturaSistema[modulo].secoes)
    .some((secao) => !permissoes?.[modulo]?.[secao] || permissoes[modulo][secao].length < todasAcoes.length));
  const novasPerms = {};

  Object.keys(estruturaSistema).forEach((modulo) => {
    novasPerms[modulo] = {};
    Object.keys(estruturaSistema[modulo].secoes).forEach((secao) => {
      novasPerms[modulo][secao] = algumVazio ? [...todasAcoes] : [];
    });
  });

  return novasPerms;
};

export const buildRbacContextData = ({ contexto, contextoValido, grupoAtivoId, empresaAtivaId, empresasGrupoIds = [] }) => ({
  contexto: contexto || "sem-contexto",
  contexto_valido: Boolean(contextoValido),
  group_id: grupoAtivoId || null,
  empresa_id: empresaAtivaId || null,
  empresas_grupo_ids: empresasGrupoIds,
  permissao_base: "Sistema.Controle de Acesso",
});

export const buildPerfilAuditPayload = ({
  acao,
  descricao,
  dadosNovos = {},
  sucesso = true,
  user,
  contexto,
  contextoValido,
  grupoAtivoId,
  empresaAtivaId,
  empresasGrupoIds = [],
  timestamp = new Date().toISOString(),
}) => ({
  usuario: user?.full_name || user?.email || "Usuario",
  usuario_id: user?.id || null,
  group_id: grupoAtivoId || null,
  empresa_id: empresaAtivaId || null,
  acao,
  modulo: "Sistema",
  entidade: "PerfilAcesso",
  tipo_auditoria: "seguranca",
  descricao,
  dados_novos: {
    ...buildRbacContextData({ contexto, contextoValido, grupoAtivoId, empresaAtivaId, empresasGrupoIds }),
    ...(dadosNovos || {}),
  },
  sucesso,
  data_hora: timestamp,
});

/** @param {{data?: PerfilFormInput, contexto: string, contextoValido: boolean,
 * perfilId?: string, criando: boolean, podeCriarPerfil: boolean, podeEditarPerfil: boolean}} options */
export const buildPerfilSaveBlock = ({
  data = {},
  contexto,
  contextoValido,
  perfilId,
  criando,
  podeCriarPerfil,
  podeEditarPerfil,
}) => {
  if (!contextoValido) {
    return {
      acao: "Bloqueio sem contexto",
      descricao: "Tentativa de salvar perfil RBAC sem contexto multiempresa completo.",
      dadosNovos: { motivo: "contexto_obrigatorio", perfil: data?.nome_perfil || null },
      mensagem: contexto === "grupo"
        ? "Selecione um grupo antes de salvar o perfil."
        : "Selecione uma empresa vinculada a um grupo antes de salvar o perfil.",
    };
  }

  if ((criando && !podeCriarPerfil) || (!criando && !podeEditarPerfil)) {
    return {
      acao: "Bloqueio por permissao",
      descricao: "Tentativa de salvar perfil RBAC sem permissao granular.",
      dadosNovos: { motivo: "permissao_negada", perfil_id: perfilId || null, criando },
      mensagem: "Sem permissao para salvar perfil de acesso.",
    };
  }

  return null;
};

export const buildPerfilDeleteBlock = ({ contexto, contextoValido, podeExcluirPerfil, perfilId }) => {
  if (!contextoValido) {
    return {
      acao: "Bloqueio sem contexto",
      descricao: "Tentativa de excluir perfil RBAC sem contexto multiempresa completo.",
      dadosNovos: { motivo: "contexto_obrigatorio", perfil_id: perfilId },
      mensagem: contexto === "grupo"
        ? "Selecione um grupo antes de excluir o perfil."
        : "Selecione uma empresa vinculada a um grupo antes de excluir o perfil.",
    };
  }

  if (!podeExcluirPerfil) {
    return {
      acao: "Bloqueio por permissao",
      descricao: "Tentativa de excluir perfil RBAC sem permissao granular.",
      dadosNovos: { motivo: "permissao_negada", perfil_id: perfilId },
      mensagem: "Sem permissao para excluir perfil de acesso.",
    };
  }

  return null;
};

/** @param {{data?: PerfilFormInput, contexto: string, contextoValido: boolean,
 * grupoAtivoId?: string | null, empresaAtivaId?: string | null, empresasGrupoIds?: string[]}} options */
export const buildPerfilRbacPayload = ({ data = {}, contexto, contextoValido, grupoAtivoId, empresaAtivaId, empresasGrupoIds = [] }) => ({
  ...data,
  contexto_valido: Boolean(contextoValido),
  group_id: grupoAtivoId || null,
  grupo_id: grupoAtivoId || null,
  ...(empresaAtivaId ? { empresa_id: empresaAtivaId } : {}),
  ...(contexto === "grupo" ? { empresas_grupo_ids: empresasGrupoIds } : {}),
});
