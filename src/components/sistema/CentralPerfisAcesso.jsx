import { loadScopedAccessUsers } from "@/components/sistema/central-perfis-acesso/loadScopedAccessUsers";
import { HTTP_CONTEXT_CHANGED } from "@/api/erpHttpSession";
import { isHttpBackendMode } from "@/api/base44Client";
import { loadScopedAccessProfiles } from "@/components/sistema/central-perfis-acesso/loadScopedAccessProfiles";
import React, { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { toast } from "sonner";
import {
  Shield, CheckCircle, XCircle, Plus, Edit, Search,
  Trash2, RefreshCw, CheckSquare, Info
} from "lucide-react";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { ACOES, COR_CLASS, ESTRUTURA_SISTEMA } from "@/components/sistema/central-perfis-acesso/rbacPerfilConfig";
import {
  buildPerfilAuditPayload,
  buildPerfilDeleteBlock,
  buildPerfilCardInfo,
  buildPerfilFormSubmitPayload,
  buildPerfilRbacPayload,
  buildPerfilSaveBlock,
  buildPerfilStats,
  buildPerfilFormState,
  countPermissoesModulo,
  countPermissoesTotal,
  filterPerfisByBusca,
  normalizeEmpresaIds,
  normalizeSetoresPerfil,
  PERFIL_FORM_DEFAULT,
  toggleGlobalPermissoesState,
  toggleModuloPermissoesState,
  togglePermissaoState,
  toggleSecaoPermissoesState
} from "@/components/sistema/central-perfis-acesso/rbacScopeUtils";

export default function CentralPerfisAcesso() {
  const [perfilAberto, setPerfilAberto] = useState(null);
  const [usuarioAberto, setUsuarioAberto] = useState(null);
  const [busca, setBusca] = useState("");
  const [modulosExpandidos, setModulosExpandidos] = useState([]);
  const [formPerfil, setFormPerfil] = useState(PERFIL_FORM_DEFAULT);

  const queryClient = useQueryClient();
  const { contexto, contextoCanonico, contextoValido: escopoValido, isLoading: carregandoContexto, empresasDoGrupo = [], filterInContext, createInContext, updateInContext, deleteInContext } = useContextoVisual();
  const { hasPermission, isAdmin, user, isLoading: carregandoPermissoes } = usePermissions();
  const { groupId: grupoAtivoId, empresaId: empresaAtivaId } = contextoCanonico;
  const empresasGrupoIds = normalizeEmpresaIds(empresasDoGrupo);
  const scopeKey = [user?.id ?? null, contexto, grupoAtivoId, empresaAtivaId ?? null];
  const contextoValido = Boolean(user?.id && escopoValido && !carregandoContexto && !carregandoPermissoes);
  const podeCriarPerfil = !isHttpBackendMode && (isAdmin() || hasPermission('Sistema', ['Controle de Acesso'], 'criar'));
  const podeEditarPerfil = !isHttpBackendMode && (isAdmin() || hasPermission('Sistema', ['Controle de Acesso'], 'editar'));
  const podeExcluirPerfil = isAdmin() || hasPermission('Sistema', ['Controle de Acesso'], 'excluir');
  const podeConferirExclusao = contextoValido && contexto === 'grupo' && !isHttpBackendMode;
  const contextoExclusao = React.useRef(null);
  React.useLayoutEffect(() => {
    contextoExclusao.current = podeConferirExclusao && podeExcluirPerfil ? Symbol() : null;
    const invalidar = () => { contextoExclusao.current = null; };
    window.addEventListener(HTTP_CONTEXT_CHANGED, invalidar);
    return () => {
      invalidar();
      window.removeEventListener(HTTP_CONTEXT_CHANGED, invalidar);
    };
  }, [user?.id, grupoAtivoId, empresaAtivaId, podeConferirExclusao, podeExcluirPerfil]);


  const auditarPerfil = async ({ acao, descricao, dadosNovos = {}, sucesso = true }) => {
    try {
      await createInContext('AuditLog', buildPerfilAuditPayload({
        acao,
        descricao,
        dadosNovos,
        sucesso,
        user,
        contexto,
        contextoValido,
        grupoAtivoId,
        empresaAtivaId,
        empresasGrupoIds,
      }));
    } catch (error) {
      console.warn('[RBAC] Falha ao auditar perfil de acesso:', error);
    }
  };

  const { data: perfis = [], isPending: perfisPendentes, isError: erroPerfis, refetch: recarregarPerfis } = useQuery({
    queryKey: ['perfis-acesso', scopeKey],
    queryFn: () => loadScopedAccessProfiles({ contexto, grupoAtivoId, empresaAtivaId, empresasGrupoIds }),
    enabled: contextoValido,
  });

  const { data: usuarios = [], isSuccess: usuariosConferidos, isError: erroUsuarios, refetch: recarregarUsuarios } = useQuery({
    queryKey: ['usuarios', scopeKey],
    queryFn: () => loadScopedAccessUsers({ contexto, grupoAtivoId, empresaAtivaId, empresasGrupoIds }),
    enabled: contextoValido,
  });

  const salvarPerfilMutation = useMutation({
    mutationFn: async (/** @type {import('./central-perfis-acesso/rbacScopeUtils').PerfilFormInput} */ data) => {
      const perfilId = perfilAberto?.id;
      const criando = !perfilId || perfilAberto?.novo;
      const bloqueio = buildPerfilSaveBlock({
        data,
        contexto,
        contextoValido,
        perfilId,
        criando,
        podeCriarPerfil,
        podeEditarPerfil,
      });

      if (bloqueio) {
        await auditarPerfil({
          acao: bloqueio.acao,
          descricao: bloqueio.descricao,
          dadosNovos: bloqueio.dadosNovos,
          sucesso: false,
        });
        throw new Error(bloqueio.mensagem);
      }

      const payload = buildPerfilRbacPayload({ data, contexto, contextoValido, grupoAtivoId, empresaAtivaId, empresasGrupoIds });

      const resultado = criando
        ? await createInContext('PerfilAcesso', payload)
        : await updateInContext('PerfilAcesso', perfilId, payload);

      await auditarPerfil({
        acao: criando ? 'Criacao' : 'Edicao',
        descricao: criando ? 'Perfil RBAC criado com escopo multiempresa.' : 'Perfil RBAC atualizado com escopo multiempresa.',
        dadosNovos: {
          perfil_id: resultado?.id || perfilId || null,
          nome_perfil: payload.nome_perfil,
          escopo_acesso: payload.escopo_acesso,
          permissoes_total: countPermissoesTotal(payload.permissoes),
        },
        sucesso: true,
      });

      return resultado;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['perfis-acesso'] });
      const foiCriacao = perfilAberto?.novo;
      toast.success(foiCriacao ? "Perfil criado com sucesso!" : "Perfil atualizado com sucesso!");
      setPerfilAberto(null);
      resetForm();
    },
    onError: (error) => toast.error("Erro ao salvar: " + error.message),
  });

  const excluirPerfilMutation = useMutation({
    mutationFn: async (/** @type {string} */ id) => {
      if (isHttpBackendMode) {
        throw new Error("A API HTTP ainda não disponibiliza exclusão de perfis.");
      }
      if (contextoValido && !podeConferirExclusao) {
        throw new Error("Selecione o grupo para conferir todos os vínculos antes de excluir o perfil.");
      }
      const bloqueio = buildPerfilDeleteBlock({
        contexto,
        contextoValido,
        podeExcluirPerfil,
        perfilId: id,
      });

      if (bloqueio) {
        await auditarPerfil({
          acao: bloqueio.acao,
          descricao: bloqueio.descricao,
          dadosNovos: bloqueio.dadosNovos,
          sucesso: false,
        });
        throw new Error(bloqueio.mensagem);
      }
      const perfil = perfis.find((item) => item.id === id);
      const contextoInicial = contextoExclusao.current;
      if (!usuariosConferidos || !perfil || !contextoInicial) {
        throw new Error("Confira os vínculos de usuários antes de excluir o perfil.");
      }
      const usuariosAtuais = await loadScopedAccessUsers({ contexto, grupoAtivoId, empresaAtivaId, empresasGrupoIds });
      if (contextoExclusao.current !== contextoInicial) {
        throw new Error("O contexto ou a permissão mudou. Revise o perfil antes de tentar novamente.");
      }
      if (usuariosAtuais.some(usuario => usuario.perfil_acesso_id === id)) {
        throw new Error("O perfil ainda está vinculado a usuários.");
      }
      const resultado = await deleteInContext('PerfilAcesso', id);
      await auditarPerfil({
        acao: 'Exclusao',
        descricao: 'Perfil RBAC excluido apos validacao de escopo e permissao.',
        dadosNovos: {
          perfil_id: id,
          nome_perfil: perfil?.nome_perfil || perfil?.nome || null,
        },
        sucesso: true,
      });
      return resultado;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['perfis-acesso'] });
      toast.success("Perfil excluido!");
    },
    onError: (error) => toast.error("Erro: " + error.message),
  });



  const resetForm = () => setFormPerfil(PERFIL_FORM_DEFAULT);

  const setSetoresPerfil = (valor) => {
    setFormPerfil({ ...formPerfil, setores_permitidos: normalizeSetoresPerfil(valor) });
  };

  const togglePermissao = (modulo, secao, acao) => {
    if (!canManageOpenProfile) { toast.error('Sem permissão para alterar permissões deste perfil.'); return; }
    setFormPerfil(prev => ({
      ...prev,
      permissoes: togglePermissaoState({ permissoes: prev.permissoes, modulo, secao, acao }),
    }));
  };

  const selecionarTudoSecao = (modulo, secao) => {
    if (!canManageOpenProfile) { toast.error('Sem permissão para alterar permissões deste perfil.'); return; }
    setFormPerfil(prev => ({
      ...prev,
      permissoes: toggleSecaoPermissoesState({ permissoes: prev.permissoes, modulo, secao, acoes: ACOES }),
    }));
  };

  const selecionarTudoModulo = (modulo) => {
    if (!canManageOpenProfile) { toast.error('Sem permissão para alterar permissões deste perfil.'); return; }
    setFormPerfil(prev => ({
      ...prev,
      permissoes: toggleModuloPermissoesState({
        permissoes: prev.permissoes,
        modulo,
        estruturaSistema: ESTRUTURA_SISTEMA,
        acoes: ACOES,
      }),
    }));
  };

  const selecionarTudoGlobal = () => {
    if (!canManageOpenProfile) { toast.error('Sem permissão para alterar permissões deste perfil.'); return; }
    setFormPerfil(prev => ({
      ...prev,
      permissoes: toggleGlobalPermissoesState({
        permissoes: prev.permissoes,
        estruturaSistema: ESTRUTURA_SISTEMA,
        acoes: ACOES,
      }),
    }));
  };

  const temPermissao = (modulo, secao, acao) => formPerfil.permissoes?.[modulo]?.[secao]?.includes(acao) || false;

  const abrirEdicaoPerfil = (perfil) => {
    setPerfilAberto(perfil);
    setFormPerfil(buildPerfilFormState(perfil));
  };

  const stats = useMemo(() => buildPerfilStats({ perfis, usuarios }), [perfis, usuarios]);

  const perfisFiltrados = useMemo(() => filterPerfisByBusca(perfis, busca), [perfis, busca]);
  const canManageOpenProfile = perfilAberto?.novo ? podeCriarPerfil : podeEditarPerfil;

  if (carregandoContexto || carregandoPermissoes) {
    return <p role="status">Carregando contexto e permissões dos perfis…</p>;
  }

  if (!contextoValido) {
    return <p role="status">Selecione um grupo ou empresa para consultar e gerenciar perfis.</p>;
  }

  return (
    <div className="w-full h-full min-h-0 space-y-4">
      {isHttpBackendMode && (
        <p role="status" className="text-sm text-slate-600">
          A API ainda não disponibiliza criação, edição ou exclusão de perfis.
        </p>
      )}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-blue-600" />
          <div>
            <h3 className="font-bold text-slate-900">Perfis de Acesso RBAC</h3>
            <p className="text-slate-500 text-xs">Defina permissões granulares por módulo, seção e ação</p>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Badge className="bg-blue-100 text-blue-700 px-3 py-1">{stats.totalPerfis} Perfis</Badge>
          <Badge className={`px-3 py-1 ${stats.cobertura >= 80 ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>{stats.cobertura}% Cobertura</Badge>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" aria-hidden />
        <Input
          type="search"
          autoComplete="off"
          spellCheck={false}
          aria-label="Buscar perfis de acesso"
          placeholder="Buscar perfis…"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className="pl-10"
          data-action="RBAC.Perfil.buscar"
          data-permission="Sistema.Controle de Acesso.visualizar"
        />
      </div>

      <div className="space-y-3">
          <div className="flex justify-end">
            <Button onClick={() => { resetForm(); setPerfilAberto({ novo: true }); }} disabled={!contextoValido || !podeCriarPerfil} className="bg-blue-600 hover:bg-blue-700" data-action="RBAC.Perfil.novo" data-permission="Sistema.Controle de Acesso.criar" data-sensitive="true">
              <Plus className="w-4 h-4 mr-2" />Novo Perfil
            </Button>
          </div>
          {contextoValido && perfisPendentes && <p role="status">Carregando perfis…</p>}
          {contextoValido && (erroPerfis || erroUsuarios) && (
            <div className="flex flex-wrap items-center gap-3">
              <p role="alert">{erroPerfis ? "Não foi possível carregar os perfis." : "Não foi possível conferir os usuários vinculados."}</p>
              <Button type="button" variant="outline" onClick={() => {
                if (erroPerfis) void recarregarPerfis();
                if (erroUsuarios) void recarregarUsuarios();
              }}>Tentar novamente</Button>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {!erroPerfis && perfisFiltrados.map(perfil => {
              const cardInfo = buildPerfilCardInfo({ perfil, usuarios });
              return (
                <Card key={perfil.id} className="hover:shadow-md transition-all">
                  <CardHeader className="bg-slate-50 border-b pb-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <Shield className="w-4 h-4 text-blue-600 flex-shrink-0" />
                        <div>
                          <p className="font-semibold text-sm">{perfil.nome_perfil}</p>
                          <div className="flex gap-1 flex-wrap mt-1">
                            <Badge variant="outline" className="text-xs">{perfil.nivel_perfil}</Badge>
                            {cardInfo.permissoesTotal > 0 && <Badge className="bg-blue-100 text-blue-700 text-xs">{cardInfo.permissoesTotal} permissões</Badge>}
                          </div>
                        </div>
                      </div>
                      {cardInfo.ativo ? <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" /> : <XCircle className="w-4 h-4 text-slate-400 flex-shrink-0" />}
                    </div>
                  </CardHeader>
                  <CardContent className="p-3">
                    {perfil.descricao && <p className="text-xs text-slate-600 mb-2">{perfil.descricao}</p>}
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <Badge className="bg-purple-100 text-purple-700 text-xs">{usuariosConferidos ? `${cardInfo.usuariosVinculadosTotal} usuários` : "Vínculos a conferir"}</Badge>
                      <div className="flex gap-1">
                        <Button size="sm" variant="outline" className="min-h-11 sm:min-h-0 sm:h-7 px-2 text-xs" disabled={!contextoValido || !podeEditarPerfil} onClick={() => abrirEdicaoPerfil(perfil)} data-action="RBAC.Perfil.editar" data-permission="Sistema.Controle de Acesso.editar" data-context-required="group-or-company" data-sensitive="true">
                          <Edit className="w-3 h-3 mr-1" />Editar
                        </Button>
                        <Button size="sm" variant="destructive" aria-label="Excluir perfil" className="min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 sm:h-7 px-2" disabled={!usuariosConferidos || excluirPerfilMutation.isPending || !podeConferirExclusao || !podeExcluirPerfil} title={isHttpBackendMode ? "A exclusão de perfis está indisponível pela API." : !podeConferirExclusao ? "Selecione o grupo para conferir todos os vínculos antes de excluir." : undefined} data-action="RBAC.Perfil.excluir" data-permission="Sistema.Controle de Acesso.excluir" data-sensitive="true" onClick={() => {
                          const using = cardInfo.usuariosVinculados;
                          if (using.length > 0) { toast.error(`❌ ${using.length} usuário(s) usando este perfil`); return; }
                          if (confirm(`Regra-Mae: confirma exclusao do perfil "${cardInfo.nome}"? Esta acao sensivel sera auditada e nao pode remover funcionalidades do sistema.`)) excluirPerfilMutation.mutate(perfil.id);
                        }}>
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          {contextoValido && !perfisPendentes && !erroPerfis && perfisFiltrados.length === 0 && <div className="text-center py-8 text-slate-500"><Shield className="w-12 h-12 mx-auto mb-2 opacity-30" /><p className="text-sm" role="status" aria-live="polite">Nenhum perfil encontrado</p></div>}
      </div>

      {/* MODAL: CRIAR/EDITAR PERFIL */}
      {perfilAberto && (
        <div className="fixed inset-2 sm:inset-4 z-[9999999] bg-white shadow-2xl flex flex-col rounded-xl border overflow-hidden">
          <div className="bg-blue-50 border-b p-4 flex items-center justify-between sticky top-0">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-blue-600" />
              <h3 className="font-bold">{perfilAberto.novo ? 'Novo Perfil' : `Editar: ${perfilAberto.nome_perfil}`}</h3>
              {countPermissoesTotal(formPerfil.permissoes) > 0 && <Badge className="bg-blue-600 text-white">{countPermissoesTotal(formPerfil.permissoes)} perm.</Badge>}
            </div>
            <Button variant="ghost" size="sm" onClick={() => setPerfilAberto(null)} aria-label="Fechar editor de perfil" data-action="RBAC.Perfil.fechar">✕</Button>
          </div>
          <div className="flex-1 overflow-auto p-4">
            <form onSubmit={(e) => {
              e.preventDefault();
              if (salvarPerfilMutation.isPending || !contextoValido || !canManageOpenProfile) return;
              if (!formPerfil.nome_perfil) { toast.error("Nome é obrigatório"); return; }
              salvarPerfilMutation.mutate(buildPerfilFormSubmitPayload({
                formPerfil,
                grupoAtivoId,
                empresaAtivaId,
              }));
            }} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div><Label className="text-xs">Nome *</Label><Input value={formPerfil.nome_perfil} onChange={(e) => setFormPerfil({ ...formPerfil, nome_perfil: e.target.value })} placeholder="Ex: Vendedor" className="mt-1" required disabled={!canManageOpenProfile} data-permission={perfilAberto?.novo ? "Sistema.Controle de Acesso.criar" : "Sistema.Controle de Acesso.editar"} /></div>
                <div><Label htmlFor="centralperfisace-nivel" className="text-xs">Nível</Label>
                  <Select value={formPerfil.nivel_perfil} onValueChange={(v) => setFormPerfil({ ...formPerfil, nivel_perfil: v })}>
                    <SelectTrigger className="mt-1" disabled={!canManageOpenProfile} data-permission={perfilAberto?.novo ? "Sistema.Controle de Acesso.criar" : "Sistema.Controle de Acesso.editar"} id="centralperfisace-nivel"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["Administrador","Gerencial","Operacional","Consulta","Personalizado"].map(n => (<SelectItem key={n} value={n}>{n}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
                <div><Label className="text-xs">Status</Label>
                  <div className="flex items-center gap-2 mt-2"><Switch checked={formPerfil.ativo} disabled={!canManageOpenProfile} data-permission={perfilAberto?.novo ? "Sistema.Controle de Acesso.criar" : "Sistema.Controle de Acesso.editar"} data-action="RBAC.Perfil.status" onCheckedChange={(v) => setFormPerfil({ ...formPerfil, ativo: v })} aria-label="Status" /><span className="text-sm">{formPerfil.ativo ? 'Ativo' : 'Inativo'}</span></div>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><Label htmlFor="centralperfisace-escopo-de-liberacao" className="text-xs">Escopo de liberação</Label>
                  <Select value={formPerfil.escopo_acesso} onValueChange={(v) => setFormPerfil({ ...formPerfil, escopo_acesso: v })}>
                    <SelectTrigger className="mt-1" disabled={!canManageOpenProfile} data-action="RBAC.Perfil.escopoAcesso" data-permission={perfilAberto?.novo ? "Sistema.Controle de Acesso.criar" : "Sistema.Controle de Acesso.editar"} data-context-required="group-or-company" data-sensitive="true" id="centralperfisace-escopo-de-liberacao"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="grupo">Somente Grupo</SelectItem>
                      <SelectItem value="empresa">Somente Empresas</SelectItem>
                      <SelectItem value="grupo_empresa">Grupo e Empresas</SelectItem>
                      <SelectItem value="setores">Empresas e Setores</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div><Label className="text-xs">Setores permitidos</Label><Input value={(formPerfil.setores_permitidos || []).join(", ")} onChange={(e) => setSetoresPerfil(e.target.value)} placeholder="Comercial, Financeiro, Produção" className="mt-1" disabled={!canManageOpenProfile} data-action="RBAC.Perfil.setoresPermitidos" data-permission={perfilAberto?.novo ? "Sistema.Controle de Acesso.criar" : "Sistema.Controle de Acesso.editar"} data-context-required="group-or-company" data-sensitive="true" /></div>
              </div>
              <div><Label className="text-xs">Descrição</Label><Textarea value={formPerfil.descricao} onChange={(e) => setFormPerfil({ ...formPerfil, descricao: e.target.value })} placeholder="Responsabilidades do perfil" className="mt-1" rows={2} disabled={!canManageOpenProfile} data-action="RBAC.Perfil.descricao" data-permission={perfilAberto?.novo ? "Sistema.Controle de Acesso.criar" : "Sistema.Controle de Acesso.editar"} aria-label="Descrição" /></div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="font-bold">Permissões Granulares</Label>
                  <Button type="button" variant="outline" size="sm" disabled={!canManageOpenProfile} onClick={selecionarTudoGlobal} data-action="RBAC.Permissoes.tudoNada" data-permission={perfilAberto?.novo ? "Sistema.Controle de Acesso.criar" : "Sistema.Controle de Acesso.editar"} data-sensitive="true"><CheckSquare className="w-3 h-3 mr-1" />Tudo/Nada</Button>
                </div>
                <Alert className="mb-3 border-blue-200 bg-blue-50 py-2"><Info className="w-3 h-3 text-blue-600" /><AlertDescription className="text-xs text-blue-800">{countPermissoesTotal(formPerfil.permissoes)} permissões selecionadas</AlertDescription></Alert>
                <div className="border rounded-lg bg-slate-50 max-h-[50vh] overflow-auto">
                  <Accordion type="multiple" value={modulosExpandidos} onValueChange={setModulosExpandidos}>
                    {Object.entries(ESTRUTURA_SISTEMA).map(([modId, mod]) => {
                      const Icone = mod.icone;
                      const qtd = countPermissoesModulo(formPerfil.permissoes, modId);
                      return (
                        <AccordionItem key={modId} value={modId} className="border-b">
                          <AccordionTrigger className="px-3 py-2 hover:bg-white/50">
                            <div className="flex items-center gap-2 flex-1">
                              <Icone className={`w-4 h-4 ${COR_CLASS[mod.cor] || 'text-gray-600'}`} />
                              <span className="text-sm font-medium">{mod.nome}</span>
                              {qtd > 0 && <Badge className="bg-blue-100 text-blue-700 text-xs">{qtd}</Badge>}
                              <Button type="button" variant="ghost" size="sm" className="ml-auto h-5 px-2 text-xs" disabled={!canManageOpenProfile} data-action={`RBAC.Permissoes.modulo.${modId}`} data-permission={perfilAberto?.novo ? "Sistema.Controle de Acesso.criar" : "Sistema.Controle de Acesso.editar"} data-sensitive="true" onClick={(e) => { e.stopPropagation(); selecionarTudoModulo(modId); }}><CheckSquare className="w-3 h-3 mr-1" />Tudo</Button>
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="px-3 pb-3">
                            <div className="space-y-2">
                              {Object.entries(mod.secoes).map(([secId, sec]) => {
                                const qtdSec = formPerfil.permissoes?.[modId]?.[secId]?.length || 0;
                                return (
                                  <Card key={secId} className="border bg-white">
                                    <CardHeader className="bg-slate-50 border-b py-2 px-3">
                                      <div className="flex items-center justify-between">
                                        <div>
                                          <p className="text-xs font-semibold">{sec.nome}</p>
                                          {sec.abas?.length > 0 && <p className="text-xs text-slate-400">{sec.abas.join(", ")}</p>}
                                        </div>
                                        <div className="flex items-center gap-1">
                                          {qtdSec > 0 && <Badge className="bg-green-100 text-green-700 text-xs">{qtdSec}</Badge>}
                                          <Button type="button" size="sm" variant="ghost" className="h-5 px-2 text-xs" disabled={!canManageOpenProfile} data-action={`RBAC.Permissoes.secao.${modId}.${secId}`} data-permission={perfilAberto?.novo ? "Sistema.Controle de Acesso.criar" : "Sistema.Controle de Acesso.editar"} data-sensitive="true" onClick={() => selecionarTudoSecao(modId, secId)}><CheckSquare className="w-3 h-3" /></Button>
                                        </div>
                                      </div>
                                    </CardHeader>
                                    <CardContent className="p-2">
                                      <div className="flex flex-wrap gap-1">
                                        {ACOES.map(acao => {
                                          const marcado = temPermissao(modId, secId, acao.id);
                                          const IconeAcao = acao.icone;
                                          return (
                                            <label key={acao.id} className={`flex items-center gap-1 cursor-pointer px-2 py-1 rounded border text-xs transition-all ${marcado ? 'bg-blue-100 border-blue-300 text-blue-700 font-semibold' : 'bg-white border-slate-200 hover:bg-slate-50'}`}>
                                              <Checkbox checked={marcado} disabled={!canManageOpenProfile} data-permission={perfilAberto?.novo ? "Sistema.Controle de Acesso.criar" : "Sistema.Controle de Acesso.editar"} data-action={`RBAC.Permissao.${modId}.${secId}.${acao.id}`} data-sensitive="true" onCheckedChange={() => togglePermissao(modId, secId, acao.id)} aria-label={acao.nome} />
                                              <IconeAcao className="w-3 h-3" />
                                              {acao.nome}
                                            </label>
                                          );
                                        })}
                                      </div>
                                    </CardContent>
                                  </Card>
                                );
                              })}
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      );
                    })}
                  </Accordion>
                </div>
              </div>

              <div className="flex justify-between items-center pt-3 border-t">
                <Badge className="bg-slate-100 text-slate-700 text-xs">{countPermissoesTotal(formPerfil.permissoes)} perm. • {Object.keys(formPerfil.permissoes).length} módulos</Badge>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => setPerfilAberto(null)} data-action="RBAC.Perfil.cancelar">Cancelar</Button>
                  <Button type="submit" disabled={salvarPerfilMutation.isPending || !formPerfil.nome_perfil || !contextoValido || !(perfilAberto?.novo ? podeCriarPerfil : podeEditarPerfil)} className="bg-blue-600 hover:bg-blue-700" data-action="RBAC.Perfil.salvar" data-permission={perfilAberto?.novo ? "Sistema.Controle de Acesso.criar" : "Sistema.Controle de Acesso.editar"} data-sensitive="true">
                    {salvarPerfilMutation.isPending ? <><RefreshCw className="w-4 h-4 mr-1 animate-spin" />Salvando...</> : <><CheckCircle className="w-4 h-4 mr-1" />Salvar</>}
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
