import { subscribeErpHttpContext } from "@/api/erpHttpSession";
import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { useUser } from "@/components/lib/UserContext";
import { stampUsuarioPiloto } from "@/components/lib/pilotoOperacaoPolicy";
import {
  createInitialUserAccessForm,
  normalizeEmpresaIds,
  sanitizeCurrencyLimit,
  sanitizeList,
  sanitizePhone,
  sanitizeText,
} from "./gestao-usuarios/gestaoUsuarioPolicy";
import UserAccessFormSections from "./gestao-usuarios/UserAccessFormSections";

/**
 * @typedef {ReturnType<typeof createInitialUserAccessForm>} UserAccessFormData
 * @typedef {Record<string, unknown> & {
 *   id: string,
 *   email?: string,
 *   full_name?: string,
 *   name?: string,
 *   perfil_acesso_id?: string,
 *   perfil_acesso_nome?: string,
 *   nivel_acesso_contexto?: string,
 *   escopo_acesso?: string,
 *   acesso_grupo?: boolean,
 *   acesso_empresas?: boolean,
 *   empresas_vinculadas?: unknown[],
 *   restricoes_adicionais?: unknown,
 *   autenticacao_dois_fatores?: boolean,
 *   cargo?: string,
 *   departamento?: string,
 *   usuario_piloto?: boolean,
 *   papel_piloto?: string,
 *   propagacao_grupo_empresas?: boolean,
 *   origem_contexto?: string,
 * }} UserRecord
 * @typedef {Record<string, unknown> & { id: string, ativo?: boolean, nome_perfil?: string, nivel_perfil?: string }} ProfileRecord
 * @typedef {Record<string, unknown> & { id: string, nome_fantasia?: string, razao_social?: string, cidade?: string, estado?: string }} CompanyRecord
 * @typedef {{ usuario: UserRecord, perfis?: ProfileRecord[], empresas?: CompanyRecord[], canEdit?: boolean, onClose?: () => void, onSuccess?: () => void }} GestaoUsuariosProps
 * @typedef {{ escopoAcesso: string, empresasSelecionadas: string[], empresasPermitidas: Set<string>, acessoEmpresas: boolean }} ResolveEmpresasOptions
 * @typedef {{ antes: Record<string, unknown>, depois: Record<string, unknown> }} AuditChangeOptions
 * @typedef {{ acao: string, motivo: string, detalhes?: Record<string, unknown> }} AuditBlockOptions
 */

/** @param {GestaoUsuariosProps} props */
export default function GestaoUsuariosAvancada({ 
  usuario, 
  perfis = [], 
  empresas = [],
  canEdit = false,
  onClose,
  onSuccess 
}) {
  const queryClient = useQueryClient();
  const { empresaAtual, contextoCanonico, contextoValido: contextoVisualValido, isLoading: carregandoContexto, updateInContext, createInContext } = useContextoVisual();
  const { user } = useUser();
  const { groupId, empresaId, scopeType: contexto } = contextoCanonico;
  const [sessionRevision, setSessionRevision] = useState(0);
  const origem = JSON.stringify([user?.id, groupId, empresaId, contexto, usuario.id, sessionRevision]);
  const contextoDisponivel = contextoVisualValido && !carregandoContexto && Boolean(user?.id);
  const [origemInicial, setOrigemInicial] = useState(() => contextoDisponivel ? origem : null);
  if (origemInicial === null && contextoDisponivel) setOrigemInicial(origem);
  const contextoValido = contextoDisponivel && origemInicial === origem;
  const controlesDesabilitados = !contextoValido || !canEdit;
  const empresasNoEscopo = contexto === "grupo" ? empresas : empresas.filter((empresa) => empresa.id === empresaId);
  const revisaoEdicao = React.useRef(0);
  React.useLayoutEffect(() => {
    const unsubscribe = subscribeErpHttpContext(() => {
      revisaoEdicao.current += 1;
      setSessionRevision(revision => revision + 1);
    });
    return () => {
      unsubscribe();
      revisaoEdicao.current += 1;
    };
  }, [origem, contextoValido, canEdit]);
  /** @param {ResolveEmpresasOptions} options */
  const resolveEmpresasVinculadas = ({ escopoAcesso, empresasSelecionadas, empresasPermitidas, acessoEmpresas }) => {
    const existentes = normalizeEmpresaIds(usuario.empresas_vinculadas);
    const foraDoEscopo = existentes.filter((id) => !empresasPermitidas.has(id));
    if (!acessoEmpresas) {
      if (foraDoEscopo.length) {
        throw new Error("Altere o tipo de acesso em um contexto que inclua todas as empresas vinculadas.");
      }
      return [];
    }

    if (empresasSelecionadas.some((id) => !empresasPermitidas.has(id) && !foraDoEscopo.includes(id))) {
      throw new Error("Revise as empresas vinculadas: há uma empresa indisponível no contexto atual.");
    }
    const selecionadasNoEscopo = empresasSelecionadas.filter((id) => empresasPermitidas.has(id));
    if (selecionadasNoEscopo.length || foraDoEscopo.length) return [...selecionadasNoEscopo, ...foraDoEscopo];

    if (contexto !== "grupo" && empresaAtual?.id && empresasPermitidas.has(empresaAtual.id)
      && (escopoAcesso === "empresa" || escopoAcesso === "setores")) {
      return [empresaAtual.id];
    }

    throw new Error("Selecione explicitamente as empresas que o usuário poderá acessar.");
  };
  /** @param {Partial<UserRecord> & Record<string, unknown>} data */
  const auditSnapshot = (data = {}) => ({
    perfil_acesso_id: data.perfil_acesso_id || null,
    perfil_acesso_nome: data.perfil_acesso_nome || null,
    nivel_acesso_contexto: data.nivel_acesso_contexto || data.escopo_acesso || null,
    acesso_grupo: !!data.acesso_grupo,
    acesso_empresas: !!data.acesso_empresas,
    empresas_vinculadas: normalizeEmpresaIds(data.empresas_vinculadas),
    restricoes_adicionais: data.restricoes_adicionais || null,
    autenticacao_dois_fatores: !!data.autenticacao_dois_fatores,
    cargo: data.cargo || "",
    departamento: data.departamento || "",
    usuario_piloto: !!data.usuario_piloto,
    papel_piloto: data.papel_piloto || null,
    propagacao_grupo_empresas: !!data.propagacao_grupo_empresas,
    origem_contexto: data.origem_contexto || contexto || null
  });
  /** @param {AuditChangeOptions} options */
  const auditarAlteracaoUsuario = async ({ antes, depois }) => {
    try {
      await createInContext("AuditLog", {
        usuario: user?.full_name || user?.name || user?.email || "Usuário local",
        usuario_id: user?.id || user?.email || null,
        empresa_id: empresaId,
        group_id: groupId,
        grupo_id: groupId,
        acao: "Alteracao de acesso de usuario",
        modulo: "Controle de Acesso",
        entidade: "User",
        entidade_id: usuario?.id || null,
        descricao: `Alteracao de RBAC e escopo do usuario ${usuario?.email || usuario?.full_name || usuario?.id}`,
        dados_anteriores: antes,
        dados_novos: depois,
        detalhes: {
          contexto,
          contexto_valido: contextoValido,
          groupId,
          empresaId,
          alvo_usuario_id: usuario?.id || null,
          alvo_usuario_email: usuario?.email || null
        },
        data_hora: new Date().toISOString()
      });
    } catch (error) {
      console.warn("Falha ao auditar alteracao avancada de usuario:", error);
    }
  };
  /** @param {AuditBlockOptions} options */
  const auditarBloqueioUsuario = async ({ acao, motivo, detalhes = {} }) => {
    try {
      await createInContext("AuditLog", {
        usuario: user?.full_name || user?.name || user?.email || "Usuário local",
        usuario_id: user?.id || user?.email || null,
        empresa_id: empresaId,
        group_id: groupId,
        grupo_id: groupId,
        acao,
        modulo: "Controle de Acesso",
        entidade: "User",
        entidade_id: usuario?.id || null,
        tipo_auditoria: "seguranca",
        descricao: motivo,
        dados_novos: {
          contexto,
          contexto_valido: contextoValido,
          groupId,
          empresaId,
          canEdit,
          contextoValido,
          alvo_usuario_id: usuario?.id || null,
          alvo_usuario_email: usuario?.email || null,
          ...detalhes
        },
        data_hora: new Date().toISOString()
      });
    } catch (error) {
      console.warn("Falha ao auditar bloqueio de usuario:", error);
    }
  };
  const [formData, setFormData] = useState(() => createInitialUserAccessForm(usuario));

  const atualizarUsuarioMutation = useMutation({
    onMutate: () => revisaoEdicao.current,
    /** @param {ReturnType<typeof createInitialUserAccessForm>} data */
    mutationFn: async (data) => {
      if (!contextoValido) {
        throw new Error("Selecione um grupo ou uma empresa vinculada ao grupo antes de alterar acesso de usuario.");
      }
      if (!canEdit) {
        throw new Error("Sem permissão para alterar acesso de usuário.");
      }
      const perfilId = data.perfil_acesso_id === "sem-perfil" ? null : data.perfil_acesso_id;
      const perfilSelecionado = perfis.find(p => p.id === perfilId && p.ativo !== false);
      const mantendoPerfilOriginal = perfilId === (usuario.perfil_acesso_id || null);
      if (perfilId && !perfilSelecionado && !mantendoPerfilOriginal) {
        throw new Error("Selecione um perfil ativo disponível neste contexto.");
      }
      const escopoOriginal = usuario.nivel_acesso_contexto || usuario.escopo_acesso || "empresa";
      const escopoAcesso = data.nivel_acesso_contexto || escopoOriginal;
      if (contexto !== "grupo" && escopoAcesso !== escopoOriginal) {
        throw new Error("Altere o tipo de acesso no contexto do grupo.");
      }
      const acessoGrupo = escopoAcesso === "grupo" || escopoAcesso === "grupo_empresa";
      const acessoEmpresas = escopoAcesso === "empresa" || escopoAcesso === "grupo_empresa" || escopoAcesso === "setores";
      const restricoesSanitizadas = {
        ...data.restricoes_adicionais,
        limite_aprovacao_valor: sanitizeCurrencyLimit(data.restricoes_adicionais?.limite_aprovacao_valor),
        departamentos_permitidos: sanitizeList(data.restricoes_adicionais?.departamentos_permitidos),
        centros_custo_permitidos: sanitizeList(data.restricoes_adicionais?.centros_custo_permitidos)
      };
      const empresasPermitidas = new Set(empresasNoEscopo.map((empresa) => empresa.id).filter(Boolean));
      const empresasSelecionadas = normalizeEmpresaIds(data.empresas_vinculadas);
      const empresasVinculadas = resolveEmpresasVinculadas({
        escopoAcesso,
        empresasSelecionadas,
        empresasPermitidas,
        acessoEmpresas
      });
      const empresasNomes = empresas
        .filter(e => empresasVinculadas.includes(e.id))
        .map(e => e.nome_fantasia || e.razao_social);

      const antes = auditSnapshot(usuario);
      const payload = {
        ...data,
        cargo: sanitizeText(data.cargo, 120),
        departamento: sanitizeText(data.departamento, 120),
        telefone: sanitizePhone(data.telefone),
        restricoes_adicionais: restricoesSanitizadas,
        nivel_acesso_contexto: escopoAcesso,
        escopo_acesso: escopoAcesso,
        ...(contexto === "grupo" ? { acesso_grupo: acessoGrupo, propagacao_grupo_empresas: escopoAcesso === "grupo_empresa" } : {}),
        acesso_empresas: acessoEmpresas,
        perfil_acesso_id: perfilId,
        perfil_acesso_nome: perfilSelecionado?.nome_perfil || (perfilId && mantendoPerfilOriginal ? usuario.perfil_acesso_nome : null) || null,
        empresas_vinculadas: acessoEmpresas ? empresasVinculadas : [],
        empresas_vinculadas_nomes: acessoEmpresas ? empresasNomes : [],
        origem_contexto: contexto,
        ...(groupId ? { group_id: groupId } : {}),
        ...(empresaId ? { empresa_id: empresaId } : {}),
        ...stampUsuarioPiloto({}, /** @type {{ piloto?: boolean }} */ ({ piloto: data.usuario_piloto === true, papel: data.papel_piloto })),
      };
      const revisao = revisaoEdicao.current;
      const result = await updateInContext('User', usuario.id, payload);
      if (revisaoEdicao.current !== revisao) return result;
      await auditarAlteracaoUsuario({ antes, depois: auditSnapshot({ ...usuario, ...payload }) });
      return result;
    },
    onSuccess: (_result, _variables, revisao) => {
      const contextoAtual = revisao === revisaoEdicao.current;
      const refetchType = contextoAtual ? 'active' : 'none';
      queryClient.invalidateQueries({ queryKey: ['usuarios'], refetchType });
      queryClient.invalidateQueries({ queryKey: ['perfil-acesso'], refetchType });
      if (!contextoAtual) return;
      toast.success("Usuário atualizado com sucesso!");
      if (onSuccess) onSuccess();
      if (onClose) onClose();
    },
    onError: (error, _variables, revisao) => {
      if (revisao !== revisaoEdicao.current) return;
      toast.error("Erro ao atualizar: " + error.message);
    }
  });

  /** @param {string} empresaId */
  const toggleEmpresa = (empresaId) => {
    if (controlesDesabilitados) {
      toast.error("Sem permissão para alterar empresas vinculadas.");
      void auditarBloqueioUsuario({
        acao: "Bloqueio empresas vinculadas",
        motivo: "Tentativa de alterar empresas vinculadas sem contexto ou permissão.",
        detalhes: { empresa_tentada_id: empresaId, nivel_acesso_contexto: formData.nivel_acesso_contexto }
      });
      return;
    }
    if (formData.nivel_acesso_contexto === "grupo") {
      toast.error("Acesso somente grupo não permite vincular empresas.");
      void auditarBloqueioUsuario({
        acao: "Bloqueio empresas em acesso somente grupo",
        motivo: "Tentativa de vincular empresa quando o usuario esta com acesso somente grupo.",
        detalhes: { empresa_tentada_id: empresaId, nivel_acesso_contexto: formData.nivel_acesso_contexto }
      });
      return;
    }
    setFormData(prev => {
      const empresas = prev.empresas_vinculadas || [];
      const index = empresas.indexOf(empresaId);
      
      if (index > -1) {
        return { ...prev, empresas_vinculadas: empresas.filter(e => e !== empresaId) };
      } else {
        return { ...prev, empresas_vinculadas: [...empresas, empresaId] };
      }
    });
  };

  /** @param {'departamentos_permitidos' | 'centros_custo_permitidos'} campo @param {unknown} valor */
  const setRestricaoLista = (campo, valor) => {
    const lista = String(valor || "")
      .split(",")
      .map((item) => sanitizeText(item, 60))
      .filter(Boolean)
      .slice(0, 50);
    setFormData({
      ...formData,
      restricoes_adicionais: {
        ...formData.restricoes_adicionais,
        [campo]: lista
      }
    });
  };

  /** @param {import('react').FormEvent<HTMLFormElement>} e */
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!contextoValido) {
      toast.error("Selecione um grupo ou uma empresa vinculada ao grupo antes de alterar acesso de usuario.");
      void auditarBloqueioUsuario({
        acao: "Bloqueio salvar usuario sem contexto",
        motivo: "Tentativa de salvar usuario RBAC sem grupo ou empresa vinculada ao grupo."
      });
      return;
    }
    if (!canEdit) {
      toast.error("Sem permissão para alterar acesso de usuário.");
      void auditarBloqueioUsuario({
        acao: "Bloqueio salvar usuario sem permissão",
        motivo: "Tentativa de salvar usuario RBAC sem permissão de edicao."
      });
      return;
    }
    atualizarUsuarioMutation.mutate(formData);
  };

  if (carregandoContexto) return <p role="status">Carregando contexto de acesso…</p>;
  if (!contextoValido) return <p role="status">Reabra a edição do usuário no contexto ativo.</p>;

  return (
    <form onSubmit={handleSubmit} className="space-y-6 w-full h-full overflow-auto p-6">
      <UserAccessFormSections
        usuario={usuario}
        formData={formData}
        setFormData={setFormData}
        controlesDesabilitados={controlesDesabilitados}
        podeAlterarTipoAcesso={contexto === "grupo"}
        perfis={perfis}
        empresas={empresasNoEscopo}
        toggleEmpresa={toggleEmpresa}
        setRestricaoLista={setRestricaoLista}
        onClose={onClose}
        isPending={atualizarUsuarioMutation.isPending}
      />
    </form>
  );
}
