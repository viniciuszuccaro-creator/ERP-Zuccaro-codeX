import { useState, useEffect, useRef } from "react";
import { base44, isApiKeyMode, isHttpBackendMode, isLocalOnlyMode, localApiUser } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useUser } from "./UserContext";
import { empresaPertenceAoGrupo, userTemAcessoEmpresa, userTemAcessoGrupo } from "./contextoMultiempresaPolicy";
import {
  buildHttpSessionUser,
  HTTP_CONTEXT_CHANGED,
  readErpHttpSession,
  refreshErpHttpSessionFromServer,
  switchErpHttpSessionEmpresa,
} from "@/api/erpHttpSession";

/** Contexto HTTP visível, ancorado no perfil revalidado pelo UserProvider. */
function resolveVerifiedHttpVisualContext(user, session) {
  const contexto = session?.scopeType === 'grupo' ? 'grupo' : 'empresa';
  const empty = { user: null, contexto, grupoAtual: null, empresaAtual: null, empresasDoGrupo: [] };
  if (!session?.token || !user || user.id !== session.actorId ||
      user.grupo_atual_id !== session.groupId || user.contexto_atual !== contexto ||
      (user.empresa_atual_id || null) !== (session.empresaId || null) ||
      !userTemAcessoGrupo(user, session.groupId)) return empty;

  const empresasDoGrupo = (session.empresas || []).filter(empresa =>
    empresa.status === 'Ativa' && empresaPertenceAoGrupo(empresa, session.groupId) &&
    user.empresas_vinculadas?.some(vinculo => vinculo.empresa_id === empresa.id && vinculo.ativo !== false));
  const empresaAtual = contexto === 'empresa'
    ? empresasDoGrupo.find(empresa => empresa.id === session.empresaId) ?? null
    : null;
  if (contexto === 'empresa' ? !empresaAtual : !user.pode_operar_em_grupo || session.empresaId) return empty;

  return {
    user, contexto, empresaAtual, empresasDoGrupo,
    grupoAtual: { id: session.groupId, nome_do_grupo: user.group_name, status: 'Ativo' },
  };
}

async function trocarContextoHttpComSessaoAtual(trocar) {
  const opened = readErpHttpSession();
  if (!opened) throw new Error('Sessao ausente, invalida ou expirada. Entre novamente para trocar de contexto.');
  let changed = false;
  const invalidate = () => { changed = true; };
  if (typeof window !== 'undefined') window.addEventListener(HTTP_CONTEXT_CHANGED, invalidate);
  try {
    const session = await refreshErpHttpSessionFromServer({});
    if (!session) throw new Error('Nao foi possivel revalidar a sessao. A troca de contexto nao foi realizada.');
    const active = readErpHttpSession();
    if (changed || !active || ['token', 'actorId', 'groupId', 'empresaId', 'scopeType'].some(key => active[key] !== opened[key])
        || ['token', 'actorId', 'groupId'].some(key => session[key] !== active[key])) {
      throw new Error('Contexto alterado durante a troca. Selecione o destino novamente.');
    }
    return trocar(session);
  } finally {
    if (typeof window !== 'undefined') window.removeEventListener(HTTP_CONTEXT_CHANGED, invalidate);
  }
}

export function useContextoGrupoEmpresa() {
  const isRemoteApiKeyMode = isApiKeyMode && !isLocalOnlyMode && !isHttpBackendMode;
  const { user: verifiedUser, isLoading: loadingVerifiedUser, error: verifiedUserError } = useUser();
  const [localUser, setUser] = useState(null);
  const [localContexto, setContexto] = useState(() => {
    try {
      return localStorage.getItem('contexto_atual') || 'empresa';
    } catch {
      return 'empresa';
    }
  });
  const [isLoadingContexto, setIsLoadingContexto] = useState(true);
  const [localGrupo, setGrupoAtual] = useState(null);
  const [localEmpresa, setEmpresaAtual] = useState(null);
  const contextLoadVersion = useRef(0);
  const queryClient = useQueryClient();

  const httpContext = isHttpBackendMode
    ? resolveVerifiedHttpVisualContext(
      loadingVerifiedUser || verifiedUserError ? null : verifiedUser,
      readErpHttpSession(),
    )
    : null;
  const user = httpContext ? httpContext.user : localUser;
  const contexto = httpContext ? httpContext.contexto : localContexto;
  const grupoAtual = httpContext ? httpContext.grupoAtual : localGrupo;
  const empresaAtual = httpContext ? httpContext.empresaAtual : localEmpresa;

  const resolveSessionUser = async () => isRemoteApiKeyMode ? localApiUser : base44.auth.me();

  const carregarGrupoPorIdOuPadrao = async (currentUser, isCurrent = () => true) => {
    const grupoId = currentUser?.grupo_atual_id || currentUser?.grupo_padrao_id || localStorage.getItem('group_atual_id');
    if (!grupoId || !userTemAcessoGrupo(currentUser, grupoId)) {
      return null;
    }

    const grupos = await base44.entities.GrupoEmpresarial.filter({ id: grupoId });
    if (!isCurrent()) return null;
    if (grupos[0]) {
      setGrupoAtual(grupos[0]);
      try { localStorage.setItem('group_atual_id', grupos[0].id); } catch { /* Estado em memoria permanece valido. */ }
      return grupos[0];
    }

    return null;
  };

  useEffect(() => {
    if (isHttpBackendMode) return;
    carregarContextoInicial();
    return () => { contextLoadVersion.current += 1; };
  }, []);

  const carregarContextoInicial = async () => {
    const version = ++contextLoadVersion.current;
    const isCurrent = () => version === contextLoadVersion.current;
    setIsLoadingContexto(true);
    try {
      const currentUser = await resolveSessionUser();
      if (!isCurrent()) return;
      if (!currentUser) {
        setUser(null);
        setGrupoAtual(null);
        setEmpresaAtual(null);
        return;
      }
      setUser(currentUser);

      // Detecta contexto: prioridade user.contexto_atual, senão localStorage
      const ctxPersistido = (() => {
        try { return localStorage.getItem('contexto_atual'); } catch { return null; }
      })();
      const ctx = currentUser.contexto_atual || ctxPersistido || 'empresa';
      setContexto(ctx);
      try { localStorage.setItem('contexto_atual', ctx); } catch { /* Estado em memoria permanece valido. */ }

      if (ctx === 'grupo') {
        setEmpresaAtual(null);
        await carregarGrupoPorIdOuPadrao(currentUser, isCurrent);
      } else {
        const grupo = await carregarGrupoPorIdOuPadrao(currentUser, isCurrent);
        if (!isCurrent()) return;
        const groupId = grupo?.id || currentUser.grupo_atual_id || currentUser.grupo_padrao_id;
        let empresaId = currentUser.empresa_atual_id || currentUser.empresa_padrao_id || localStorage.getItem('empresa_atual_id');
        // HTTP: se ainda sem empresa, auto-seleciona a primeira vinculada (desbloqueia GuardRails).
        if (!empresaId && Array.isArray(currentUser.empresas_vinculadas) && currentUser.empresas_vinculadas.length > 0) {
          const first = currentUser.empresas_vinculadas.find((v) => {
            const id = typeof v === 'string' ? v : v?.empresa_id;
            return id && (v?.ativo !== false);
          });
          empresaId = typeof first === 'string' ? first : first?.empresa_id;
        }
        if (empresaId && groupId) {
          const empresas = await base44.entities.Empresa.filter({ id: empresaId });
          if (!isCurrent()) return;
          const empresa = empresas[0];
          if (empresa && empresaPertenceAoGrupo(empresa, groupId) && userTemAcessoEmpresa(currentUser, empresa)) {
            setEmpresaAtual(empresa);
            try { localStorage.setItem('empresa_atual_id', empresa.id); } catch { /* Estado em memoria permanece valido. */ }
          } else {
            // Uma Empresa antes autorizada não pode sobreviver à recusa do novo contexto.
            setEmpresaAtual(null);
            try { localStorage.removeItem('empresa_atual_id'); } catch { /* Estado em memoria permanece valido. */ }
          }
        } else {
          setEmpresaAtual(null);
        }
      }
    } catch (error) {
      if (!isCurrent()) return;
      console.error("Erro ao carregar contexto:", error);
      if (isRemoteApiKeyMode) {
        setUser(localApiUser);
        setContexto('empresa');
      }
    } finally {
      if (isCurrent()) setIsLoadingContexto(false);
    }
  };

  const trocarParaGrupo = useMutation({
    /** @param {string} grupoId */
    mutationFn: async (grupoId) => {
      if (isHttpBackendMode) {
        return trocarContextoHttpComSessaoAtual(session => {
          const serverUser = session && buildHttpSessionUser(session);
          if (!serverUser?.pode_operar_em_grupo || session.groupId !== grupoId) {
            throw new Error('Grupo não autorizado para este perfil');
          }
          switchErpHttpSessionEmpresa({ empresaId: null, profiles: session.profiles });
          return { id: grupoId, nome_do_grupo: session.groupName, status: 'Ativo' };
        });
      }
      const grupos = await base44.entities.GrupoEmpresarial.filter({ id: grupoId });
      const grupo = grupos[0];
      if (!grupo || !userTemAcessoGrupo(user, grupoId)) {
        throw new Error("Você não tem acesso a este grupo. Configure os vínculos em Cadastros > Acesso.");
      }

      if (isRemoteApiKeyMode) {
        return grupo;
      }

      await base44.auth.updateMe({
        contexto_atual: 'grupo',
        grupo_atual_id: grupoId
      });
      
      await base44.entities.AuditLog.create({
        usuario: user.full_name,
        usuario_id: user.id,
        acao: 'Troca de Contexto',
        modulo: 'Sistema',
        descricao: `Mudou para contexto de GRUPO: ${grupo?.nome_do_grupo || grupoId}`,
        grupo_id: grupoId,
        data_hora: new Date().toISOString()
      });

      return grupo;
    },
    onSuccess: (grupo) => {
      setContexto('grupo');
      setGrupoAtual(grupo);
      setEmpresaAtual(null);
      setUser((prev) => prev ? { ...prev, contexto_atual: 'grupo', grupo_atual_id: grupo?.id || prev.grupo_atual_id } : prev);
      try { localStorage.setItem('contexto_atual', 'grupo'); } catch { /* Estado em memoria permanece valido. */ }
      try { if (grupo?.id) localStorage.setItem('group_atual_id', grupo.id); } catch { /* Estado em memoria permanece valido. */ }
      queryClient.invalidateQueries();
      // Evitar reload completo; atualizar queries e deixar GuardRails liberar
    },
    onError: (error) => {
      // V21.7: Mostrar erro amigável
      console.error("Erro ao trocar grupo:", error);
      alert(error.message);
    }
  });

  const trocarParaEmpresa = useMutation({
    /** @param {string} empresaId */
    mutationFn: async (empresaId) => {
      if (isHttpBackendMode) {
        return trocarContextoHttpComSessaoAtual(session => {
          const empresa = session.empresas?.find(e => e.id === empresaId)
            ?? session.profiles?.find(p => p.group_id === session.groupId && p.empresa_id === empresaId)
              ?.empresas?.find(e => e.id === empresaId)
            ?? session.profiles?.find(p => p.group_id === session.groupId && p.empresa_id === null)
              ?.empresas?.find(e => e.id === empresaId);
          if (!empresa) throw new Error('Empresa selecionada nao consta nas autorizacoes atuais deste perfil.');
          if (empresa.group_id !== session.groupId || empresa.status !== 'Ativa') {
            throw new Error('Empresa fora do Grupo ativo ou indisponivel nesta sessao.');
          }
          const next = switchErpHttpSessionEmpresa({ empresaId, profiles: session.profiles });
          return next?.empresas?.find(e => e.id === empresaId) || empresa;
        });
      }
      const empresas = await base44.entities.Empresa.filter({ id: empresaId });
      const empresa = empresas[0];
      if (!empresa || !userTemAcessoEmpresa(user, empresa)) {
        throw new Error("Você não tem acesso a esta empresa. Configure os vínculos em Cadastros > Acesso.");
      }

      if (isRemoteApiKeyMode) {
        return empresa;
      }

      await base44.auth.updateMe({
        contexto_atual: 'empresa',
        empresa_atual_id: empresaId
      });
      
      await base44.entities.AuditLog.create({
        usuario: user.full_name,
        usuario_id: user.id,
        acao: 'Troca de Contexto',
        modulo: 'Sistema',
        descricao: `Mudou para contexto de EMPRESA: ${empresa?.nome_fantasia || empresa?.razao_social || empresaId}`,
        empresa_id: empresaId,
        data_hora: new Date().toISOString()
      });

      return empresa;
    },
    onSuccess: (empresa) => {
      if (isHttpBackendMode) {
        const active = readErpHttpSession();
        const current = active?.empresas?.find(e => e.id === empresa.id && e.group_id === active.groupId && e.status === 'Ativa');
        if (!current || active.empresaId !== empresa.id || active.groupId !== empresa.group_id) return;
        empresa = current;
      }
      setContexto('empresa');
      setEmpresaAtual(empresa);
      setUser((prev) => prev ? { ...prev, contexto_atual: 'empresa', empresa_atual_id: empresa?.id || prev.empresa_atual_id } : prev);
      try { localStorage.setItem('contexto_atual', 'empresa'); } catch { /* Estado em memoria permanece valido. */ }
      try { if (empresa?.id) localStorage.setItem('empresa_atual_id', empresa.id); } catch { /* Estado em memoria permanece valido. */ }
      queryClient.invalidateQueries();
      // Sem reload completo
    },
    onError: (error) => {
      // V21.7: Mostrar erro amigável
      console.error("Erro ao trocar empresa:", error);
      alert(error.message);
    }
  });

  const { data: empresasLocais = [] } = useQuery({
    queryKey: ['empresas-grupo', grupoAtual?.id],
    queryFn: async () => {
      if (!grupoAtual?.id) return [];
      return await base44.entities.Empresa.filter({
        $or: [
          { group_id: grupoAtual.id },
          { grupo_id: grupoAtual.id },
        ],
        status: 'Ativa'
      });
    },
    enabled: !isHttpBackendMode && !!grupoAtual?.id,
  });

  const empresasDoGrupo = httpContext ? httpContext.empresasDoGrupo : empresasLocais;

  const obterPoliticaPadrao = async (tipoDocumento) => {
    if (!grupoAtual) return null;

    const politicas = await base44.entities.PoliticaDistribuicao.filter({
      grupo_id: grupoAtual.id,
      tipo_documento: tipoDocumento,
      ativa: true,
      padrao_para_tipo: true
    });

    return politicas[0] || null;
  };

  const calcularDistribuicao = (valorTotal, politica, empresas = null) => {
    if (!politica) return [];

    const empresasParaRatear = empresas || empresasDoGrupo;
    const distribuicao = [];

    if (politica.criterio === 'percentual') {
      empresasParaRatear.forEach(empresa => {
        const participante = politica.empresas_participantes?.find(
          p => p.empresa_id === empresa.id
        );
        if (participante && participante.ativo) {
          const valor = (valorTotal * participante.percentual) / 100;
          distribuicao.push({
            empresa_id: empresa.id,
            empresa_nome: empresa.nome_fantasia || empresa.razao_social,
            valor: valor,
            percentual: participante.percentual
          });
        }
      });
    } else if (politica.criterio === 'fixo_por_empresa') {
      empresasParaRatear.forEach(empresa => {
        const participante = politica.empresas_participantes?.find(
          p => p.empresa_id === empresa.id
        );
        if (participante && participante.ativo) {
          distribuicao.push({
            empresa_id: empresa.id,
            empresa_nome: empresa.nome_fantasia || empresa.razao_social,
            valor: participante.valor_fixo,
            percentual: (participante.valor_fixo / valorTotal) * 100
          });
        }
      });
    }

    return distribuicao;
  };

  const ratearDocumento = async (entidade, documentoId, distribuicao) => {
    const titulosGerados = [];

    for (const dist of distribuicao) {
      const docs = await base44.entities[entidade].filter({ id: documentoId });
      const docOriginal = docs[0];

      const novaTitulo = {
        ...docOriginal,
        id: undefined,
        created_date: undefined,
        updated_date: undefined,
        // Preserva o grupo do documento original (nunca ratear com group_id null)
        group_id: docOriginal.group_id || docOriginal.grupo_id || grupoAtual?.id || null,
        empresa_id: dist.empresa_id,
        origem: 'empresa',
        documento_grupo_id: documentoId,
        valor: dist.valor,
        valor_original_grupo: docOriginal.valor,
        percentual_rateio: dist.percentual,
        rateado_para_empresas: false,
        sincronizar_baixa_com_grupo: true
      };

      const created = await base44.entities[entidade].create(novaTitulo);
      titulosGerados.push({
        ...dist,
        titulo_id: created.id,
        status: created.status
      });
    }

    await base44.entities[entidade].update(documentoId, {
      rateado_para_empresas: true,
      distribuicao_realizada: titulosGerados
    });

    return titulosGerados;
  };

  const sincronizarBaixaParaEmpresas = async (entidade, documentoGrupoId, valorPago) => {
    const docs = await base44.entities[entidade].filter({ id: documentoGrupoId });
    const docGrupo = docs[0];
    
    if (!docGrupo || !docGrupo.distribuicao_realizada || docGrupo.distribuicao_realizada.length === 0) {
      return;
    }

    const percentualPago = valorPago / docGrupo.valor;

    for (const dist of docGrupo.distribuicao_realizada) {
      const valorPagoEmpresa = dist.valor * percentualPago;
      
      await base44.entities[entidade].update(dist.titulo_id, {
        valor_pago: valorPagoEmpresa,
        status: percentualPago >= 1 ? 'Pago' : docGrupo.status,
        data_pagamento: percentualPago >= 1 ? new Date().toISOString().split('T')[0] : null
      });
    }
  };

  const sincronizarBaixaParaGrupo = async (entidade, documentoEmpresaId) => {
    const docsEmpresa = await base44.entities[entidade].filter({ id: documentoEmpresaId });
    const docEmpresa = docsEmpresa[0];
    
    if (!docEmpresa || !docEmpresa.documento_grupo_id) {
      return;
    }

    const docsGrupo = await base44.entities[entidade].filter({ id: docEmpresa.documento_grupo_id });
    const docGrupo = docsGrupo[0];
    
    let totalPago = 0;
    let todosPagos = true;

    for (const dist of docGrupo.distribuicao_realizada) {
      const docsItem = await base44.entities[entidade].filter({ id: dist.titulo_id });
      const doc = docsItem[0];
      totalPago += doc.valor_pago || 0;
      if (doc.status !== 'Pago' && doc.status !== 'Recebido') {
        todosPagos = false;
      }
    }

    await base44.entities[entidade].update(docGrupo.id, {
      valor_pago: totalPago,
      status: todosPagos ? 'Pago' : 'Pendente'
    });
  };

  return {
    user,
    contexto,
    grupoAtual,
    empresaAtual,
    empresasDoGrupo,
    estaNoGrupo: contexto === 'grupo',
    estaEmEmpresa: contexto === 'empresa',
    podeOperarEmGrupo: user?.pode_operar_em_grupo || false,
    podeVerTodasEmpresas: user?.pode_ver_todas_empresas || false,
    trocarParaGrupo,
    trocarParaEmpresa,
    obterPoliticaPadrao,
    calcularDistribuicao,
    ratearDocumento,
    sincronizarBaixaParaEmpresas,
    sincronizarBaixaParaGrupo,
    isLoading: isHttpBackendMode ? loadingVerifiedUser : isLoadingContexto || !user
  };
}

export default useContextoGrupoEmpresa;
