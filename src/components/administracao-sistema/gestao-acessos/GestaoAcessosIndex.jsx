import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { normalizeEmpresaIds, usuarioNoEscopo } from "@/components/sistema/central-perfis-acesso/rbacScopeUtils";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import usePermissions from "@/components/lib/usePermissions";
import CentralPerfisAcesso from "@/components/sistema/CentralPerfisAcesso";
import RelatorioPermissoes from "@/components/sistema/RelatorioPermissoes";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { useUser } from "@/components/lib/UserContext";
import { useQuery } from "@tanstack/react-query";
import SoDChecker from "@/components/administracao-sistema/gestao-acessos/SoDChecker";
import UsuariosTab from "@/components/administracao-sistema/gestao-acessos/UsuariosTab";
import { Shield, Users, BarChart3, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

function resolveAccessTab(search) {
  const params = new URLSearchParams(search);
  if (params.get("tab")?.trim().toLowerCase() === "usuarios") return "usuarios";
  const requested = params.get("acesso")?.trim().toLowerCase();
  return ["perfis", "usuarios", "sod", "relatorios"].includes(requested) ? requested : "perfis";
}

export default function GestaoAcessosIndex() {
  const { hasPermission, isLoading: carregandoPermissoes } = usePermissions();
  const podeVer = hasPermission('Sistema', ['Controle de Acesso'], 'visualizar');
  const { filterInContext, createInContext, empresaAtual, contextoCanonico, contextoValido: contextoVisualValido, isLoading: carregandoContexto, empresasDoGrupo = [] } = useContextoVisual();
  const { user } = useUser();
  const { search, state } = useLocation();
  const navigate = useNavigate();
  const requestedTab = resolveAccessTab(search);
  const [tab, setTab] = useState(requestedTab);
  React.useLayoutEffect(() => {
    setTab(requestedTab);
  }, [search, requestedTab]);
  const { groupId, empresaId, scopeType: contexto } = contextoCanonico;
  const scopeKey = JSON.stringify([user?.id, contexto, groupId, empresaId]);
  const contextoValido = contextoVisualValido && !carregandoContexto && Boolean(user?.id);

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
    if (carregandoPermissoes || !contextoValido || podeVer) return;
    void auditarGestaoAcessos({
      acao: 'Bloqueio por permissão',
      descricao: 'Tentativa de acessar Gestao de Acessos sem permissão de visualizacao.',
      dadosNovos: { motivo: 'permissao_negada' },
      sucesso: false,
    });
  }, [carregandoPermissoes, contextoValido, podeVer, groupId, empresaAtual?.id]);

  const handleTabChange = (next) => {
    setTab(next);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", "acessos");
    url.searchParams.set("acesso", next);
    navigate({ search: url.search, hash: url.hash }, { replace: true, state, preventScrollReset: true });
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

  const podeConsultar = !carregandoPermissoes && podeVer && contextoValido;
  const consultarLista = async (entidade, ordem) => {
    if (!podeConsultar) throw new Error('Consulta de acesso indisponível neste contexto.');
    const registros = await filterInContext(entidade, {}, ordem, 500);
    if (!Array.isArray(registros) || registros.some((registro) =>
      !registro || typeof registro !== 'object' || Array.isArray(registro)
    )) {
      throw new Error('A consulta de acesso retornou dados inválidos.');
    }
    return registros;
  };

  // Hooks SEMPRE antes de qualquer return condicional
  const consultaPerfis = useQuery({
    queryKey: ['perfis-acesso', scopeKey],
    queryFn: () => consultarLista('PerfilAcesso', '-updated_date'),
    enabled: podeConsultar,
  });
  const consultaUsuarios = useQuery({
    queryKey: ['usuarios', scopeKey],
    queryFn: async () => {
      const rows = await consultarLista('User', 'full_name');
      const empresasGrupoIds = empresasDoGrupo.map((empresa) => empresa.id);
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
        return usuarioNoEscopo({
          usuario: u,
          contexto,
          grupoAtivoId: groupId,
          empresaAtivaId: empresaAtual?.id,
          empresasGrupoIds,
        });
      });
      if (usuariosSemMarcadorEscopo > 0) {
        void auditarGestaoAcessos({
          acao: 'Alerta usuarios sem escopo',
          descricao: 'Consulta de usuarios encontrou registros sem marcador multiempresa explicito. Registros sem escopo foram excluidos da visualizacao.',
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
    enabled: podeConsultar,
  });
  const consultaEmpresas = useQuery({
    queryKey: ['empresas-ga', scopeKey],
    queryFn: () => consultarLista('Empresa', 'nome_fantasia'),
    enabled: podeConsultar,
  });

  if (carregandoContexto || carregandoPermissoes) return <p role="status">Carregando contexto de acesso…</p>;

  if (!podeVer) {
    return (
      <div className="p-6 flex flex-col items-center gap-3 text-center">
        <AlertTriangle className="w-10 h-10 text-amber-500" />
        <p className="font-semibold text-slate-800">Acesso Restrito</p>
        <p className="text-sm text-slate-500">Você não tem permissão para acessar a Gestão de Acessos.</p>
      </div>
    );
  }

  if (!contextoValido) return <p role="status">Selecione um contexto autorizado para consultar a Gestão de Acessos.</p>;

  const consultas = [consultaPerfis, consultaUsuarios, consultaEmpresas];
  const falhas = consultas.filter((consulta) => consulta.isError);
  if (falhas.length) {
    return (
      <div className="space-y-2">
        <p role="alert">Falha ao carregar os dados da Gestão de Acessos.</p>
        <Button type="button" disabled={falhas.some((consulta) => consulta.isFetching)}
          onClick={() => { void Promise.all(falhas.map((consulta) => consulta.refetch())); }}>
          Tentar novamente
        </Button>
      </div>
    );
  }
  if (consultas.some((consulta) => consulta.isPending)) return <p role="status">Carregando dados da Gestão de Acessos…</p>;

  const { data: perfis = [] } = consultaPerfis;
  const { data: usuarios = [] } = consultaUsuarios;
  const { data: empresas = [] } = consultaEmpresas;

  // Estatísticas rápidas para o banner de status do RBAC
  const usuariosNoEscopo = usuarios;
  const usuariosSemPerfil = usuariosNoEscopo.filter(u => !u.perfil_acesso_id && u.role !== 'admin').length;
  const perfisAtivos = perfis.filter(p => p.ativo !== false).length;

  return (
    <div className="w-full h-full flex flex-col gap-3 min-h-0 overflow-hidden">
      {/* Banner RBAC com estatísticas */}
      <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-3">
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
      </div>

      {/* Aviso se há usuários sem perfil */}
      {usuariosSemPerfil > 0 && (
        <div className="flex items-start gap-2 px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 w-full">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 text-amber-600 mt-0.5" />
          <span>
            <strong>{usuariosSemPerfil} usuário(s)</strong> sem perfil RBAC atribuído.
            Acesse a aba <strong>Usuários</strong> para corrigir.
          </span>
        </div>
      )}

      {/* Info RBAC */}
       <div className="flex items-start gap-2 px-3 py-2 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-800 w-full">
         <Shield className="w-4 h-4 flex-shrink-0 text-blue-600 mt-0.5" />
         <span className="leading-relaxed break-words min-w-0 flex-1">
           <strong>RBAC granular + multiempresa</strong> — Perfis controlam acesso por módulo, seção e ação.
           Permissões propagam automaticamente entre grupo ↔ empresas.
           Admins têm acesso total. Atribua perfis na aba <em>Usuários</em>.
           Verifique conflitos SoD na aba correspondente.
         </span>
       </div>

      <Tabs value={tab} onValueChange={handleTabChange} className="w-full h-full min-h-0 flex flex-col">
        <div className="w-full overflow-x-auto pb-1 -mx-1 px-1">
          <TabsList className="inline-flex h-auto gap-1 flex-nowrap min-w-max bg-slate-100 p-1 rounded-lg" aria-label="Abas de gestão de acessos">
            <TabsTrigger value="perfis" data-action="RBAC.tab.perfis" data-permission="Sistema.Controle de Acesso.visualizar" className="min-h-11 text-xs px-2.5 sm:px-4 py-1.5 whitespace-nowrap rounded-md data-[state=active]:bg-blue-600 data-[state=active]:text-white">
              <Shield className="w-3.5 h-3.5 mr-1" />
              Perfis RBAC
              <Badge className="ml-1.5 text-[9px] bg-blue-100 text-blue-700 px-1">{perfisAtivos}</Badge>
            </TabsTrigger>
            <TabsTrigger value="usuarios" data-action="RBAC.tab.usuarios" data-permission="Sistema.Controle de Acesso.visualizar" className="min-h-11 text-xs px-2.5 sm:px-4 py-1.5 whitespace-nowrap rounded-md data-[state=active]:bg-blue-600 data-[state=active]:text-white">
              <Users className="w-3.5 h-3.5 mr-1" />
              Usuários
              {usuariosSemPerfil > 0 && (
                <Badge className="ml-1.5 text-[9px] bg-amber-100 text-amber-700 px-1">{usuariosSemPerfil} pendentes</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="sod" data-action="RBAC.tab.sod" data-permission="Sistema.Controle de Acesso.visualizar" className="min-h-11 text-xs px-2.5 sm:px-4 py-1.5 whitespace-nowrap rounded-md data-[state=active]:bg-blue-600 data-[state=active]:text-white">
              <AlertTriangle className="w-3.5 h-3.5 mr-1" />
              SoD
            </TabsTrigger>
            <TabsTrigger value="relatorios" data-action="RBAC.tab.relatorios" data-permission="Sistema.Controle de Acesso.visualizar" className="min-h-11 text-xs px-2.5 sm:px-4 py-1.5 whitespace-nowrap rounded-md data-[state=active]:bg-blue-600 data-[state=active]:text-white">
              <BarChart3 className="w-3.5 h-3.5 mr-1" />
              Relatórios
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="perfis" className="mt-3 w-full flex-1 min-h-0 overflow-auto">
          <div className="w-full h-full overflow-x-auto">
            <CentralPerfisAcesso key={scopeKey} perfis={perfis} usuarios={usuariosNoEscopo} />
          </div>
        </TabsContent>

        <TabsContent value="usuarios" className="mt-3 w-full flex-1 min-h-0 overflow-auto">
          <div className="w-full h-full">
            <UsuariosTab key={scopeKey} usuarios={usuariosNoEscopo} perfis={perfis} empresas={empresas} />
          </div>
        </TabsContent>

        <TabsContent value="sod" className="mt-3 w-full flex-1 min-h-0 overflow-auto">
          <div className="w-full h-full overflow-x-auto">
            <SoDChecker />
          </div>
        </TabsContent>

        <TabsContent value="relatorios" className="mt-3 w-full flex-1 min-h-0 overflow-auto">
          <div className="w-full h-full overflow-x-auto">
            <RelatorioPermissoes perfis={perfis} usuarios={usuariosNoEscopo} empresas={empresas} />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

