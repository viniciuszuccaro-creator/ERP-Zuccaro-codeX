import { validarSegregacaoAntesDeSalvar } from './central-perfis-acesso/segregacaoPerfil.js';
import { confirmarPerfilSalvo } from './central-perfis-acesso/perfilSaveReceipt.js';
import { perfilNoContextoDeEscrita } from './central-perfis-acesso/perfilExclusaoScope.js';
import React, { useState, useMemo } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import PermissoesAccordion from "@/components/administracao-sistema/gestao-acessos/PermissoesAccordion";
import { toast } from "sonner";
import {
  Shield, CheckCircle, XCircle, Plus, Edit, Search,
  Trash2, AlertTriangle, RefreshCw, CheckSquare, Info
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

export default function CentralPerfisAcesso({ perfis: perfisDoPainel = [], usuarios: usuariosDoPainel = [] } = {}) {
  const [perfilAberto, setPerfilAberto] = useState(null);
  const [usuarioAberto, setUsuarioAberto] = useState(null);
  const [busca, setBusca] = useState("");
  const [modulosExpandidos, setModulosExpandidos] = useState([]);
  const [formPerfil, setFormPerfil] = useState(PERFIL_FORM_DEFAULT);

  const queryClient = useQueryClient();
  const { contextoCanonico, contextoValido: contextoVisualValido, isLoading: carregandoContexto,
    empresasDoGrupo = [], createInContext, updateInContext, deleteInContext } = useContextoVisual();
  const { hasPermission, isLoading: carregandoPermissoes, user } = usePermissions();
  const { scopeType: contexto, groupId: grupoAtivoId, empresaId: empresaAtivaId } = contextoCanonico;
  const empresasGrupoIds = normalizeEmpresaIds(empresasDoGrupo);
  const scopeKey = JSON.stringify([user?.id, contexto, grupoAtivoId, empresaAtivaId]);
  const contextoValido = contextoVisualValido && !carregandoContexto && !carregandoPermissoes && Boolean(user?.id);
  const podeVer = contextoValido && hasPermission('Sistema', ['Controle de Acesso'], 'visualizar');
  const podeCriarPerfil = podeVer && hasPermission('Sistema', ['Controle de Acesso'], 'criar');
  const podeEditarPerfil = podeVer && hasPermission('Sistema', ['Controle de Acesso'], 'editar');
  const podeExcluirPerfil = podeVer && hasPermission('Sistema', ['Controle de Acesso'], 'excluir');
  const perfis = podeVer ? perfisDoPainel : [];
  const usuarios = podeVer ? usuariosDoPainel : [];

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

  const salvamentoPendente = React.useRef(false);
  const revisaoPerfil = React.useRef(0);
  React.useLayoutEffect(() => () => { revisaoPerfil.current += 1; }, [scopeKey, perfilAberto, podeCriarPerfil, podeEditarPerfil]);

  const salvarPerfilMutation = useMutation({
    onMutate: () => revisaoPerfil.current,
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

      if (!criando && !perfilGravavelNoContexto(perfis.find((perfil) => perfil.id === perfilId))) {
        throw new Error("O perfil não está disponível para edição neste contexto.");
      }

      const conflitos = validarSegregacaoAntesDeSalvar(data.permissoes);
      const payload = buildPerfilRbacPayload({
        data: { ...data, conflitos_sod_detectados: conflitos },
        contexto, contextoValido, grupoAtivoId, empresaAtivaId, empresasGrupoIds,
      });

      const resultado = criando
        ? await createInContext('PerfilAcesso', payload)
        : await updateInContext('PerfilAcesso', perfilId, payload);

      const registroId = confirmarPerfilSalvo(resultado, criando ? undefined : perfilId);

      await auditarPerfil({
        acao: criando ? 'Criacao' : 'Edicao',
        descricao: criando ? 'Perfil RBAC criado com escopo multiempresa.' : 'Perfil RBAC atualizado com escopo multiempresa.',
        dadosNovos: {
          perfil_id: registroId,
          nome_perfil: payload.nome_perfil,
          escopo_acesso: payload.escopo_acesso,
          permissoes_total: countPermissoesTotal(payload.permissoes),
        },
        sucesso: true,
      });

      return resultado;
    },
    onSuccess: (_resultado, _dados, revisao) => {
      queryClient.invalidateQueries({ queryKey: ['perfis-acesso', scopeKey] });
      if (revisao !== revisaoPerfil.current) return;
      const foiCriacao = perfilAberto?.novo;
      toast.success(foiCriacao ? "Perfil criado com sucesso!" : "Perfil atualizado com sucesso!");
      setPerfilAberto(null);
      resetForm();
    },
    onSettled: () => { salvamentoPendente.current = false; },
    onError: (error, _dados, revisao) => {
      if (revisao === revisaoPerfil.current) toast.error("Erro ao salvar: " + error.message);
    },
  });

  const perfilGravavelNoContexto = (perfil) =>
    perfilNoContextoDeEscrita(perfil, { groupId: grupoAtivoId, empresaId: empresaAtivaId, contexto });

  const exclusaoPendente = React.useRef(false);
  const revisaoExclusao = React.useRef(0);
  React.useLayoutEffect(() => () => { revisaoExclusao.current += 1; }, [scopeKey, podeExcluirPerfil]);

  const excluirPerfilMutation = useMutation({
    onMutate: () => revisaoExclusao.current,
    mutationFn: async (id) => {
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
      if (!perfilGravavelNoContexto(perfil) || usuarios.some((usuario) => usuario.perfil_acesso_id === id)) {
        throw new Error("O perfil não está disponível para exclusão neste contexto.");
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
    onSuccess: (_resultado, _id, revisao) => {
      queryClient.invalidateQueries({ queryKey: ['perfis-acesso', scopeKey] });
      if (revisao === revisaoExclusao.current) toast.success("Perfil excluído!");
    },
    onError: (error, _id, revisao) => {
      if (revisao === revisaoExclusao.current) toast.error("Erro: " + error.message);
    },
    onSettled: () => { exclusaoPendente.current = false; },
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

  const abrirEdicaoPerfil = (perfil) => {
    if (!podeEditarPerfil || !perfilGravavelNoContexto(perfil)) return;
    setPerfilAberto(perfil);
    setFormPerfil(buildPerfilFormState(perfil));
  };

  const stats = useMemo(() => buildPerfilStats({ perfis, usuarios }), [perfis, usuarios]);

  const perfisFiltrados = useMemo(() => filterPerfisByBusca(perfis, busca), [perfis, busca]);
  const canManageOpenProfile = perfilAberto?.novo ? podeCriarPerfil
    : podeEditarPerfil && perfilGravavelNoContexto(perfis.find((perfil) => perfil.id === perfilAberto?.id));

  return (
    <div className="w-full h-full min-h-0 space-y-4">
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

      {!contextoValido && (
        <Alert className="border-amber-200 bg-amber-50">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <AlertDescription className="text-xs text-amber-800">
            {contexto === 'grupo'
              ? 'Selecione um grupo para criar, editar ou excluir perfis de acesso no escopo correto.'
              : 'Selecione uma empresa vinculada a um grupo para criar, editar ou excluir perfis de acesso no escopo correto.'}
          </AlertDescription>
        </Alert>
      )}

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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {perfisFiltrados.map(perfil => {
              const cardInfo = buildPerfilCardInfo({ perfil, usuarios });
              const exclusaoDisponivel = podeExcluirPerfil && perfilGravavelNoContexto(perfil)
                && cardInfo.usuariosVinculadosTotal === 0;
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
                      <Badge className="bg-purple-100 text-purple-700 text-xs">{cardInfo.usuariosVinculadosTotal} usuários</Badge>
                      <div className="flex gap-1">
                        <Button size="sm" variant="outline" className="h-7 px-2 text-xs" disabled={!podeEditarPerfil || !perfilGravavelNoContexto(perfil)} onClick={() => abrirEdicaoPerfil(perfil)} data-action="RBAC.Perfil.editar" data-permission="Sistema.Controle de Acesso.editar" data-context-required="group-or-company" data-sensitive="true">
                          <Edit className="w-3 h-3 mr-1" />Editar
                        </Button>
                        <Button size="sm" variant="destructive" className="h-7 px-2" disabled={excluirPerfilMutation.isPending || !exclusaoDisponivel} aria-label="Excluir perfil" data-action="RBAC.Perfil.excluir" data-permission="Sistema.Controle de Acesso.excluir" data-sensitive="true" onClick={() => {
                          if (exclusaoPendente.current || !exclusaoDisponivel) return;
                          if (confirm(`Regra-Mae: confirma exclusao do perfil "${cardInfo.nome}"? Esta acao sensivel sera auditada e nao pode remover funcionalidades do sistema.`)) {
                            exclusaoPendente.current = true;
                            excluirPerfilMutation.mutate(perfil.id);
                          }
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
          {perfisFiltrados.length === 0 && <div className="text-center py-8 text-slate-500"><Shield className="w-12 h-12 mx-auto mb-2 opacity-30" /><p className="text-sm" role="status" aria-live="polite">Nenhum perfil encontrado</p></div>}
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
            <Button variant="ghost" size="sm" onClick={() => setPerfilAberto(null)} data-action="RBAC.Perfil.fechar">✕</Button>
          </div>
          <div className="flex-1 overflow-auto p-4">
            <form onSubmit={(e) => {
              e.preventDefault();
              if (salvamentoPendente.current) return;
              if (!formPerfil.nome_perfil) { toast.error("Nome é obrigatório"); return; }
              salvamentoPendente.current = true;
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
                  <Button type="button" variant="outline" size="sm" disabled={!canManageOpenProfile} onClick={selecionarTudoGlobal} data-action="RBAC.Permissoes.tudoNada" data-permission={perfilAberto?.novo ? "Sistema.Controle de Acesso.criar" : "Sistema.Controle de Acesso.editar"} data-sensitive="true"><CheckSquare className="w-3 h-3 mr-1" />Alternar permissões exibidas</Button>
                </div>
                <Alert className="mb-3 border-blue-200 bg-blue-50 py-2"><Info className="w-3 h-3 text-blue-600" /><AlertDescription className="text-xs text-blue-800">{countPermissoesTotal(formPerfil.permissoes)} permissões selecionadas</AlertDescription></Alert>
                <PermissoesAccordion
                  formPermissoes={formPerfil.permissoes}
                  estruturaSistema={ESTRUTURA_SISTEMA}
                  acoes={ACOES}
                  cores={COR_CLASS}
                  permissaoEdicao={perfilAberto?.novo ? "Sistema.Controle de Acesso.criar" : "Sistema.Controle de Acesso.editar"}
                  onTogglePermissao={togglePermissao}
                  onToggleSecao={selecionarTudoSecao}
                  onToggleModulo={selecionarTudoModulo}
                  modulosExpandidos={modulosExpandidos}
                  onModulosExpandidosChange={setModulosExpandidos}
                  disabled={!canManageOpenProfile}
                />
              </div>

              <div className="flex justify-between items-center pt-3 border-t">
                <Badge className="bg-slate-100 text-slate-700 text-xs">{countPermissoesTotal(formPerfil.permissoes)} perm. • {Object.keys(formPerfil.permissoes).length} módulos</Badge>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => setPerfilAberto(null)} data-action="RBAC.Perfil.cancelar">Cancelar</Button>
                  <Button type="submit" disabled={salvarPerfilMutation.isPending || !formPerfil.nome_perfil || !canManageOpenProfile} className="bg-blue-600 hover:bg-blue-700" data-action="RBAC.Perfil.salvar" data-permission={perfilAberto?.novo ? "Sistema.Controle de Acesso.criar" : "Sistema.Controle de Acesso.editar"} data-sensitive="true">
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
