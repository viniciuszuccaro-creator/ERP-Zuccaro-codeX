import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import usePermissions from "@/components/lib/usePermissions";
import CentralPerfisAcesso from "@/components/sistema/CentralPerfisAcesso";
import RelatorioPermissoes from "@/components/sistema/RelatorioPermissoes";
import { base44 } from "@/api/base44Client";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { useUser } from "@/components/lib/UserContext";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import AccessReviewExplanation from "./AccessReviewExplanation";
import { buildAccessReviewFindings } from "./accessReviewFindings";
import AccessMembershipHistory from "./AccessMembershipHistory";
import AlterarStatusVinculoForm from "./AlterarStatusVinculoForm";
import { accessMembershipApi } from "@/api/accessMembershipHttp";
import { HTTP_CONTEXT_CHANGED, readErpHttpSession } from "@/api/erpHttpSession";
import { resolveErpBackendMode } from "@/api/runtimeBackend";
import { Button } from "@/components/ui/button";
import { perfilNoEscopo } from "@/components/sistema/central-perfis-acesso/rbacScopeUtils";
import { isUserInAccessScope, normalizeEmpresaIds } from "./accessScope";
import SoDChecker from "@/components/administracao-sistema/gestao-acessos/SoDChecker";
import UsuariosTab from "@/components/administracao-sistema/gestao-acessos/UsuariosTab";
import { Shield, Users, BarChart3, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export default function GestaoAcessosIndex() {
  const { hasPermission, isAdmin, isLoading: carregandoPermissoes } = usePermissions();
  const podeVer = isAdmin() || hasPermission('Sistema', ['Controle de Acesso'], 'visualizar');
  const { filterInContext, createInContext, empresaAtual, contextoCanonico, contextoValido: escopoValido, isLoading: carregandoContexto, contexto, empresasDoGrupo = [] } = useContextoVisual();
  const { user } = useUser();
  const [searchParams, setSearchParams] = useSearchParams();
  const accessTab = searchParams.get("acesso")?.trim().toLowerCase();
  const legacyUsersTab = searchParams.get("tab")?.trim().toLowerCase() === "usuarios";
  const validAccessTab = ["perfis", "usuarios", "sod", "relatorios"].includes(accessTab);
  const tab = legacyUsersTab ? "usuarios" : validAccessTab ? accessTab : "perfis";
  const { groupId, empresaId } = contextoCanonico;
  const scopeKey = [user?.id ?? null, contexto, groupId, contexto === 'grupo' ? null : empresaAtual?.id ?? null];
  const contextoValido = Boolean(user?.id && escopoValido && !carregandoContexto && !carregandoPermissoes);
  const podeConsultarLegado = podeVer && contextoValido && Boolean(user?.id);
  const registroNoEscopo = (perfil) => perfilNoEscopo({
    perfil,
    contexto,
    grupoAtivoId: groupId,
    empresaAtivaId: empresaAtual?.id,
    empresasGrupoIds: empresasDoGrupo.map((empresa) => empresa.id).filter(Boolean),
  });

  const vinculosViaApi = resolveErpBackendMode() === 'http'
    && import.meta.env.VITE_ERP_HTTP_ACCESS_MEMBERSHIPS === 'true';
  const [versaoSessaoVinculos, setVersaoSessaoVinculos] = useState(0);
  React.useEffect(() => {
    if (!vinculosViaApi) return;
    const revalidarSessao = () => setVersaoSessaoVinculos((versao) => versao + 1);
    window.addEventListener(HTTP_CONTEXT_CHANGED, revalidarSessao);
    return () => window.removeEventListener(HTTP_CONTEXT_CHANGED, revalidarSessao);
  }, [vinculosViaApi]);
  const sessaoVinculos = vinculosViaApi ? readErpHttpSession() : null;
  const actorId = sessaoVinculos?.actorId;
  const podeConsultarVinculos = vinculosViaApi && podeVer && contextoValido && !!actorId
    && actorId === user.id
    && sessaoVinculos.groupId === groupId
    && (sessaoVinculos.empresaId || null) === (empresaId || null);
  const podeExplicarAcessos = podeConsultarVinculos
    && import.meta.env.VITE_ERP_HTTP_ACCESS_REVIEW_AI === 'true'
    && hasPermission('IA', ['acessos_revisao'], 'visualizar');
  const podeInativarVinculos = podeConsultarVinculos && !!empresaId
    && hasPermission('Sistema', ['Controle de Acesso'], 'inativar');
  const podeReativarVinculos = podeConsultarVinculos && !!empresaId
    && hasPermission('Sistema', ['Controle de Acesso'], 'restaurar');
  const podeConcederLeitura = podeConsultarVinculos && !!empresaId
    && hasPermission('Sistema', ['Controle de Acesso'], 'criar');
  const podeRevogarLeitura = podeConsultarVinculos && !!empresaId
    && hasPermission('Sistema', ['Controle de Acesso'], 'revogar');
  const vinculos = useInfiniteQuery({
    queryKey: ['vinculos-acesso-http', groupId, empresaId, actorId, versaoSessaoVinculos],
    initialPageParam: undefined,
    enabled: podeConsultarVinculos && (tab === 'usuarios' || tab === 'relatorios'),
    refetchInterval: 30_000,
    queryFn: ({ pageParam, signal }) => accessMembershipApi({
      groupId, empresaId, actorId, after: pageParam, signal,
    }),
    getNextPageParam: (page) => page.meta.nextCursor ?? undefined,
    gcTime: 0,
    retry: false,
  });

  const vinculosDisponiveis = podeConsultarVinculos && vinculos.data
    && (vinculos.isSuccess || vinculos.isFetchNextPageError);
  const erroConsultaVinculos = podeConsultarVinculos && vinculos.isError && !vinculos.isFetchNextPageError && (
    <div className="flex flex-wrap items-center gap-3">
      <p role="alert">Não foi possível consultar os vínculos neste contexto.</p>
      <Button variant="outline" disabled={vinculos.isFetching} onClick={() => void vinculos.refetch()}>
        Tentar novamente
      </Button>
    </div>
  );

  const resumoVinculos = vinculosDisponiveis ? vinculos.data.pages[0]?.meta.summary : undefined;
  const atividadeVinculos = vinculosDisponiveis ? vinculos.data.pages[0]?.meta.activity : undefined;
  const revisaoAcessos = buildAccessReviewFindings(resumoVinculos, atividadeVinculos);

  const getDadosContexto = () => ({
    contexto: contexto || 'sem-contexto',
    contexto_valido: contextoValido,
    group_id: groupId,
    empresa_id: empresaAtual?.id || null,
    empresas_grupo: empresasDoGrupo.length,
    permissao: 'Sistema.Controle de Acesso.visualizar',
    pode_visualizar: podeVer,
  });

  const auditarGestaoAcessos = async ({ acao, descricao, dadosNovos = {}, sucesso = true, tipo = 'seguranca' }) => {
    try {
      await createInContext('AuditLog', {
        usuario: user?.full_name || user?.email || 'Usuario',
        usuario_id: user?.id || null,
        empresa_id: empresaAtual?.id || null,
        group_id: groupId,
        empresa_nome: empresaAtual?.nome_fantasia || empresaAtual?.razao_social || null,
        acao,
        modulo: 'Sistema',
        tipo_auditoria: tipo,
        entidade: 'Controle de Acesso',
        descricao,
        dados_novos: {
          ...getDadosContexto(),
          ...(dadosNovos || {}),
        },
        sucesso,
        data_hora: new Date().toISOString(),
      });
    } catch (error) {
      console.warn("Falha ao auditar gestao de acessos:", error);
    }
  };

  React.useEffect(() => {
    if (podeVer || carregandoPermissoes || carregandoContexto) return;
    void auditarGestaoAcessos({
      acao: 'Bloqueio por permissão',
      descricao: 'Tentativa de acessar Gestao de Acessos sem permissão de visualizacao.',
      dadosNovos: { motivo: 'permissao_negada' },
      sucesso: false,
    });
  }, [podeVer, carregandoPermissoes, carregandoContexto, groupId, empresaAtual?.id]);

  const handleTabChange = (next) => {
    const params = new URLSearchParams(window.location.search);
    params.set("tab", "acessos");
    params.set("acesso", next);
    setSearchParams(params, { replace: true });
    void auditarGestaoAcessos({
      acao: contextoValido ? 'Visualizacao' : 'Alerta contexto incompleto',
      descricao: `Aba visualizada: ${next}`,
      dadosNovos: {
        aba_anterior: tab,
        aba_solicitada: next,
        motivo: contextoValido ? null : 'contexto_obrigatorio',
      },
      sucesso: contextoValido,
      tipo: 'ui',
    });
  };

  // Hooks SEMPRE antes de qualquer return condicional
  const consultaPerfis = useQuery({
    queryKey: ['perfis-acesso', scopeKey],
    queryFn: async () => {
      const scoped = await filterInContext('PerfilAcesso', {}, '-updated_date', 500);
      if (scoped.length) return scoped.filter(registroNoEscopo);
      const rows = await base44.entities.PerfilAcesso.list('-updated_date', 500);
      const filtrados = rows.filter(registroNoEscopo);
      void auditarGestaoAcessos({
        acao: 'Fallback consulta perfis RBAC',
        descricao: 'Consulta de perfis usou fallback direto e filtragem de escopo no cliente.',
        dadosNovos: {
          total_bruto: rows.length,
          total_no_escopo: filtrados.length,
          motivo: 'filterInContext_sem_resultado',
        },
        sucesso: true,
        tipo: 'seguranca',
      });
      return filtrados;
    },
    enabled: !vinculosViaApi && podeConsultarLegado,
  });
  const consultaUsuarios = useQuery({
    queryKey: ['usuarios', scopeKey],
    queryFn: async () => {
      const rows = await base44.entities.User.list();
      const scope = { contextoValido, groupId, empresasIds: empresasDoGrupo.map((e) => e.id).filter(Boolean) };
      let usuariosSemMarcadorEscopo = 0;
      const filtrados = rows.filter((u) => {
        const empresasVinculadas = normalizeEmpresaIds(u.empresas_vinculadas);
        const temMarcadorEscopo = Boolean(
          u.group_id || u.grupo_id || u.grupo_atual_id || u.empresa_id || u.empresa_atual_id || empresasVinculadas.length
        );
        if (!temMarcadorEscopo) {
          usuariosSemMarcadorEscopo += 1;
          return false;
        }
        return isUserInAccessScope(u, scope, contexto, empresaAtual);
      });
      if (usuariosSemMarcadorEscopo > 0) {
        void auditarGestaoAcessos({
          acao: 'Alerta usuarios sem escopo',
          descricao: 'Consulta de usuarios encontrou registros sem marcador multiempresa explicito. Registros omitidos da consulta por escopo.',
          dadosNovos: {
            total_bruto: rows.length,
            total_no_escopo: filtrados.length,
            usuarios_sem_marcador_escopo: usuariosSemMarcadorEscopo,
          },
          sucesso: false,
          tipo: 'seguranca',
        });
      }
      return filtrados;
    },
    enabled: !vinculosViaApi && podeConsultarLegado,
  });
  const consultaEmpresas = useQuery({
    queryKey: ['empresas-ga', scopeKey],
    queryFn: () => filterInContext('Empresa', {}, 'nome_fantasia', 500),
    enabled: !vinculosViaApi && podeConsultarLegado,
  });

  if (carregandoPermissoes || carregandoContexto) {
    return <p role="status">Carregando contexto e permissões de acesso…</p>;
  }

  if (!podeVer) {
    return (
      <div className="p-6 flex flex-col items-center gap-3 text-center">
        <AlertTriangle className="w-10 h-10 text-amber-500" />
        <p className="font-semibold text-slate-800">Acesso Restrito</p>
        <p className="text-sm text-slate-500">Você não tem permissão para acessar a Gestão de Acessos.</p>
      </div>
    );
  }

  const { data: perfis = [] } = consultaPerfis;
  const { data: usuarios = [] } = consultaUsuarios;
  const { data: empresas = [] } = consultaEmpresas;
  const indicadoresConfirmados = podeConsultarLegado && consultaPerfis.isSuccess && consultaUsuarios.isSuccess;
  const consultasRelatorio = [consultaPerfis, consultaUsuarios, consultaEmpresas];
  const relatorioConfirmado = podeConsultarLegado && consultasRelatorio.every((consulta) => consulta.isSuccess);
  const falhaRelatorio = consultasRelatorio.some((consulta) => consulta.isError);

  // Estatísticas rápidas para o banner de status do RBAC
  const usuariosNoEscopo = usuarios;
  const usuariosSemPerfil = usuariosNoEscopo.filter(u => !u.perfil_acesso_id && u.role !== 'admin').length;
  const perfisAtivos = perfis.filter(p => p.ativo !== false).length;

  return (
    <div className="w-full h-full flex flex-col gap-3 min-h-0 overflow-hidden">
      {/* Banner RBAC com estatísticas */}
      {!vinculosViaApi && indicadoresConfirmados && <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="p-3 flex items-center gap-3">
            <Shield className="w-8 h-8 text-blue-600 flex-shrink-0" />
            <div>
              <p className="text-xs text-blue-600 font-medium">RBAC Ativo</p>
              <p className="text-lg font-bold text-blue-900">{perfisAtivos} perfil(is)</p>
            </div>
          </CardContent>
        </Card>
        <Card className={usuariosSemPerfil > 0 ? 'border-amber-200 bg-amber-50' : 'border-green-200 bg-green-50'}>
          <CardContent className="p-3 flex items-center gap-3">
            {usuariosSemPerfil > 0
              ? <AlertTriangle className="w-8 h-8 text-amber-600 flex-shrink-0" />
              : <CheckCircle2 className="w-8 h-8 text-green-600 flex-shrink-0" />}
            <div>
              <p className={`text-xs font-medium ${usuariosSemPerfil > 0 ? 'text-amber-600' : 'text-green-600'}`}>
                {usuariosSemPerfil > 0 ? 'Sem perfil atribuído' : 'Todos com perfil'}
              </p>
              <p className={`text-lg font-bold ${usuariosSemPerfil > 0 ? 'text-amber-900' : 'text-green-900'}`}>
                {usuariosSemPerfil > 0 ? `${usuariosSemPerfil} usuário(s)` : `${usuariosNoEscopo.length} usuário(s)`}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 bg-slate-50">
          <CardContent className="p-3 flex items-center gap-3">
            <Users className="w-8 h-8 text-slate-600 flex-shrink-0" />
            <div>
              <p className="text-xs text-slate-600 font-medium">Total de Usuários</p>
              <p className="text-lg font-bold text-slate-900">{usuariosNoEscopo.length}</p>
            </div>
          </CardContent>
        </Card>
      </div>}

      {/* Aviso se há usuários sem perfil */}
      {!vinculosViaApi && indicadoresConfirmados && usuariosSemPerfil > 0 && (
        <div className="flex items-start gap-2 px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 w-full">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 text-amber-600 mt-0.5" />
          <span>
            <strong>{usuariosSemPerfil} usuário(s)</strong> sem perfil RBAC atribuído.
            Acesse a aba <strong>Usuários</strong> para corrigir.
          </span>
        </div>
      )}

      <Tabs value={tab} onValueChange={handleTabChange} className="w-full h-full min-h-0 flex flex-col">
        <div className="w-full overflow-x-auto pb-1 -mx-1 px-1">
          <TabsList className="grid w-full h-auto grid-cols-2 gap-1 bg-slate-100 p-1 rounded-lg sm:inline-flex sm:w-auto" aria-label="Abas de gestão de acessos">
            <TabsTrigger value="perfis" data-action="RBAC.tab.perfis" data-permission="Sistema.Controle de Acesso.visualizar" className="min-h-11 sm:min-h-0 text-xs px-2.5 sm:px-4 py-1.5 whitespace-nowrap rounded-md data-[state=active]:bg-blue-600 data-[state=active]:text-white">
              <Shield className="w-3.5 h-3.5 mr-1" />
              Perfis RBAC
              {!vinculosViaApi && indicadoresConfirmados && <Badge className="ml-1.5 text-[9px] bg-blue-100 text-blue-700 px-1">{perfisAtivos}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="usuarios" data-action="RBAC.tab.usuarios" data-permission="Sistema.Controle de Acesso.visualizar" className="min-h-11 sm:min-h-0 text-xs px-2.5 sm:px-4 py-1.5 whitespace-nowrap rounded-md data-[state=active]:bg-blue-600 data-[state=active]:text-white">
              <Users className="w-3.5 h-3.5 mr-1" />
              Usuários
              {!vinculosViaApi && indicadoresConfirmados && usuariosSemPerfil > 0 && (
                <Badge className="ml-1.5 text-[9px] bg-amber-100 text-amber-700 px-1">{usuariosSemPerfil} pendentes</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="sod" data-action="RBAC.tab.sod" data-permission="Sistema.Controle de Acesso.visualizar" className="min-h-11 sm:min-h-0 text-xs px-2.5 sm:px-4 py-1.5 whitespace-nowrap rounded-md data-[state=active]:bg-blue-600 data-[state=active]:text-white">
              <AlertTriangle className="w-3.5 h-3.5 mr-1" />
              SoD
            </TabsTrigger>
            <TabsTrigger value="relatorios" data-action="RBAC.tab.relatorios" data-permission="Sistema.Controle de Acesso.visualizar" className="min-h-11 sm:min-h-0 text-xs px-2.5 sm:px-4 py-1.5 whitespace-nowrap rounded-md data-[state=active]:bg-blue-600 data-[state=active]:text-white">
              <BarChart3 className="w-3.5 h-3.5 mr-1" />
              Relatórios
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="perfis" className="mt-3 w-full flex-1 min-h-0 overflow-auto">
          <div className="w-full h-full overflow-x-auto">
            <CentralPerfisAcesso key={JSON.stringify([...scopeKey, versaoSessaoVinculos])} />
          </div>
        </TabsContent>

        <TabsContent value="usuarios" className="mt-3 w-full flex-1 min-h-0 overflow-auto">
          <div className="w-full h-full">
            {vinculosViaApi ? (
              <section className="space-y-3 p-3">
                <h3 className="font-semibold">Vínculos de acesso</h3>
                {!podeConsultarVinculos && <p>Selecione um contexto com sessão ativa.</p>}
                {podeConsultarVinculos && vinculos.isLoading && <p role="status">Carregando vínculos…</p>}
                {erroConsultaVinculos}
                {vinculosDisponiveis && (
                  <>
                    {resumoVinculos && (
                      <p className="text-sm text-slate-600">
                        {resumoVinculos.ativos} ativos · {resumoVinculos.inativos} inativos
                      </p>
                    )}
                    {!vinculos.data.pages[0].data.length && <p role="status">Nenhum vínculo encontrado.</p>}
                    <ul className="divide-y" aria-busy={vinculos.isFetching}>
                      {vinculos.data.pages.flatMap((page) => page.data).map((vinculo) => (
                        <li key={`${groupId}:${empresaId ?? "grupo"}:${actorId}:${versaoSessaoVinculos}:${vinculo.id}`} className="py-2 text-sm">
                          <span className="font-medium">{vinculo.full_name || 'Usuário sem nome'}</span>
                          <span className="ml-2">{vinculo.role} · {vinculo.ativo ? 'Ativo' : 'Inativo'}</span>
                          <span className="ml-2">
                            {vinculo.empresa_id
                              ? empresasDoGrupo.find((empresa) => empresa.id === vinculo.empresa_id)?.nome_fantasia
                                || (vinculo.empresa_id === empresaId ? empresaAtual?.nome_fantasia : null)
                                || vinculo.empresa_id
                              : 'Grupo'}
                          </span>
                          {vinculo.temPermissaoEditarAcessos === true && (
                            <Badge variant="outline" className="ml-2">Permissão para editar acessos</Badge>
                          )}
                          {((podeInativarVinculos && vinculo.elegivelParaInativacao === true) ||
                            (podeReativarVinculos && vinculo.elegivelParaReativacao === true)) && (
                            <AlterarStatusVinculoForm key={String(vinculo.ativo)} action={vinculo.ativo ? "inativar" : "restaurar"} vinculo={vinculo} groupId={groupId} empresaId={empresaId}
                              actorId={actorId} onChanged={() => vinculos.refetch()} />
                          )}
                          {((podeConcederLeitura && vinculo.elegivelParaConcederLeitura === true) ||
                            (podeRevogarLeitura && vinculo.elegivelParaRevogarLeitura === true)) && (
                            <AlterarStatusVinculoForm key={vinculo.elegivelParaRevogarLeitura ? "revogar-leitura" : "conceder-leitura"}
                              action={vinculo.elegivelParaRevogarLeitura ? "revogar" : "conceder"}
                              vinculo={vinculo} groupId={groupId} empresaId={empresaId}
                              actorId={actorId} onChanged={() => vinculos.refetch()} />
                          )}
                          <AccessMembershipHistory id={vinculo.id} version={vinculo.version} groupId={groupId} empresaId={empresaId} actorId={actorId} />
                        </li>
                      ))}
                    </ul>
                    {vinculos.isFetchNextPageError && (
                      <p role="alert">Não foi possível carregar a próxima página.</p>
                    )}
                    {vinculos.hasNextPage && (
                      <Button type="button" variant="outline" className="min-h-11" disabled={vinculos.isFetching}
                        onClick={() => void vinculos.fetchNextPage({ cancelRefetch: false })}>
                        {vinculos.isFetchingNextPage
                          ? 'Carregando…'
                          : vinculos.isFetchNextPageError ? 'Tentar próxima página novamente' : 'Carregar mais'}
                      </Button>
                    )}
                  </>
                )}
              </section>
            ) : podeConsultarLegado ? <UsuariosTab key={JSON.stringify(scopeKey)} /> : null}
          </div>
        </TabsContent>

        <TabsContent value="sod" className="mt-3 w-full flex-1 min-h-0 overflow-auto">
          <div className="w-full h-full overflow-x-auto">
            <SoDChecker key={JSON.stringify([...scopeKey, versaoSessaoVinculos])} />
          </div>
        </TabsContent>

        <TabsContent value="relatorios" className="mt-3 w-full flex-1 min-h-0 overflow-auto">
          <div className="w-full h-full overflow-x-auto">
            {vinculosViaApi ? (
              <section className="space-y-3 p-3">
                <h3 className="font-semibold">Resumo de vínculos de acesso</h3>
                {!podeConsultarVinculos && <p>Selecione um contexto com sessão ativa.</p>}
                {podeConsultarVinculos && vinculos.isLoading && <p role="status">Carregando resumo…</p>}
                {erroConsultaVinculos}
                {vinculosDisponiveis && (resumoVinculos ? (
                  <dl className="grid max-w-sm grid-cols-2 gap-3 rounded-lg border p-3">
                    <div><dt>Ativos</dt><dd className="font-semibold">{resumoVinculos.ativos}</dd></div>
                    <div><dt>Inativos</dt><dd className="font-semibold">{resumoVinculos.inativos}</dd></div>
                    {Number.isInteger(resumoVinculos.administradoresAtivos) && (
                      <div className="col-span-2">
                        <dt>Vínculos administrativos ativos</dt>
                        <dd className="font-semibold">{resumoVinculos.administradoresAtivos}</dd>
                      </div>
                    )}
                  </dl>
                ) : <p role="status">Resumo indisponível neste servidor.</p>)}
                {vinculosDisponiveis && atividadeVinculos && (
                  <section className="space-y-2">
                    <h4 className="font-medium">Alterações auditadas nos últimos {atividadeVinculos.days} dias</h4>
                    <dl className="grid max-w-sm grid-cols-2 gap-3 rounded-lg border p-3">
                      <div><dt>Inativações</dt><dd className="font-semibold">{atividadeVinculos.inativacoes}</dd></div>
                      <div><dt>Reativações</dt><dd className="font-semibold">{atividadeVinculos.reativacoes}</dd></div>
                      {Number.isInteger(atividadeVinculos.concessoesLeitura) && Number.isInteger(atividadeVinculos.revogacoesLeitura) && (
                        <>
                          <div><dt>Concessões de leitura</dt><dd className="font-semibold">{atividadeVinculos.concessoesLeitura}</dd></div>
                          <div><dt>Revogações de leitura</dt><dd className="font-semibold">{atividadeVinculos.revogacoesLeitura}</dd></div>
                        </>
                      )}
                    </dl>
                  </section>
                )}
                {vinculosDisponiveis && revisaoAcessos.length > 0 && (
                  <section className="space-y-2">
                    <h4 className="font-medium">Pontos para revisão de acesso</h4>
                    <ul className="space-y-2">
                      {revisaoAcessos.map(({ key, evidence, review }) => (
                        <li key={key} className="rounded-lg border p-3 text-sm">
                          <p className="font-medium">{evidence}</p>
                          <p>{review}</p>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                {podeExplicarAcessos && vinculosDisponiveis && (
                  <AccessReviewExplanation key={JSON.stringify([groupId, empresaId, actorId, versaoSessaoVinculos])}
                    groupId={groupId} empresaId={empresaId} actorId={actorId} />
                )}
              </section>
            ) : (
              <section className="space-y-3 p-3">
                {!podeConsultarLegado && <p>Selecione um contexto com sessão ativa.</p>}
                {podeConsultarLegado && falhaRelatorio && (
                  <div className="flex flex-wrap items-center gap-3">
                    <p role="alert">Não foi possível carregar todos os dados do relatório.</p>
                    <Button type="button" variant="outline"
                      disabled={consultasRelatorio.some((consulta) => consulta.isFetching)}
                      onClick={() => void Promise.all(consultasRelatorio.filter((consulta) => consulta.isError)
                        .map((consulta) => consulta.refetch()))}>
                      Tentar novamente
                    </Button>
                  </div>
                )}
                {podeConsultarLegado && !falhaRelatorio && !relatorioConfirmado && (
                  <p role="status">Carregando relatório…</p>
                )}
                {relatorioConfirmado && <RelatorioPermissoes perfis={perfis} usuarios={usuariosNoEscopo} empresas={empresas} />}
              </section>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

