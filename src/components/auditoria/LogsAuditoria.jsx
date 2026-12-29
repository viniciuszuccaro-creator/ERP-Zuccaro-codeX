import React, { useLayoutEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Shield, Search, Filter, Eye, Building2, Download } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import PaginationControls from "@/components/ui/PaginationControls";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { base44, isHttpBackendMode } from "@/api/base44Client";
import { readScopedAuditLogs } from "@/components/auditoria/auditReadScope";
import { toast } from "sonner";
import { serializeReportCsv } from "../../../base44/functions/_lib/security/entityReadPolicy/csv.js";

const isCriticalAuditLog = (log = {}) => {
  const text = [log.acao, log.entidade, log.modulo, log.tipo_auditoria, log.descricao]
    .map((value) => String(value || "").toLowerCase())
    .join(" ");
  return text.includes("exclus") ||
    text.includes("perfilacesso") ||
    text.includes("configuracaoseguranca") ||
    text.includes("seguranca") ||
    text.includes("rbac") ||
    text.includes("bloqueio") ||
    text.includes("liquida") ||
    text.includes("nota fiscal");
};

/**
 * Logs de auditoria completos do sistema
 * Registra todas as ações dos usuários
 */
export default function LogsAuditoria() {
  const { contexto, empresaAtual, grupoAtual, filterInContext } = useContextoVisual();
  const { isAdmin, hasPermission, user } = usePermissions();
  const grupoId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id;
  const empresaId = contexto === 'grupo' ? null : empresaAtual?.id;
  const scopeKey = [user?.id ?? null, grupoId, empresaId, contexto];
  const contextoValido = Boolean(grupoId && (contexto === 'grupo' || empresaId));
  const canViewAudit = isAdmin() || hasPermission('Sistema', 'Auditoria', 'visualizar') || hasPermission('Sistema', 'Logs', 'visualizar');
  const canExportAudit = isAdmin() || hasPermission('Sistema', 'Auditoria', 'exportar') || hasPermission('Sistema', 'Logs', 'exportar');
  const podeConsultar = contextoValido && canViewAudit && !isHttpBackendMode;
  const [filtroModulo, setFiltroModulo] = useState("todos");
  const [filtroAcao, setFiltroAcao] = useState("todos");
  const [filtroCritico, setFiltroCritico] = useState(false);
  const [filtroUsuario, setFiltroUsuario] = useState("");
  const [periodoInicio, setPeriodoInicio] = useState("");
  const [periodoFim, setPeriodoFim] = useState("");
  const escopoExportacao = useRef(null);
  const exportacaoEmCurso = useRef(false);
  const [exportando, setExportando] = useState(false);
  useLayoutEffect(() => {
    escopoExportacao.current = Symbol();
    return () => { escopoExportacao.current = null; };
  }, [user?.id, grupoId, empresaId, contexto, podeConsultar, canExportAudit]);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(50);

  useLayoutEffect(() => {
    setCurrentPage(1);
  }, [user?.id, grupoId, empresaId, contexto, filtroModulo, filtroAcao, filtroCritico,
    filtroUsuario, periodoInicio, periodoFim, itemsPerPage]);

  const { data: logs = [], isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ['audit-logs', '-created_date', 500, ...scopeKey],
    queryFn: () => readScopedAuditLogs(
      (...args) => base44.entities.AuditLog.filter(...args),
      empresaId ? { group_id: grupoId, empresa_id: empresaId } : { group_id: grupoId },
      '-created_date',
      500,
    ),
    enabled: podeConsultar,
  });

  const { data: empresas = [] } = useQuery({
    queryKey: ['empresas-audit', scopeKey],
    queryFn: () => filterInContext('Empresa', {}, 'nome_fantasia', 500),
    enabled: podeConsultar,
  });

  const logsFiltrados = logs.filter(log => {
    if (filtroModulo !== "todos" && log.modulo !== filtroModulo) return false;
    if (filtroAcao !== "todos" && log.acao !== filtroAcao) return false;
    if (filtroCritico && !isCriticalAuditLog(log)) return false;
    if (filtroUsuario && !log.usuario?.toLowerCase().includes(filtroUsuario.toLowerCase())) return false;
    const instante = new Date(log.data_hora || log.created_date || "");
    if ((periodoInicio || periodoFim) && Number.isNaN(instante.getTime())) return false;
    if (periodoInicio && instante < new Date(`${periodoInicio}T00:00:00`)) return false;
    if (periodoFim) {
      const fimExclusivo = new Date(`${periodoFim}T00:00:00`);
      fimExclusivo.setDate(fimExclusivo.getDate() + 1);
      if (instante >= fimExclusivo) return false;
    }
    return true;
  });

  const modulos = [...new Set(logs.map(l => l.modulo))].filter(Boolean);
  const acoes = [...new Set(logs.map(l => l.acao))].filter(Boolean);
  const paginaVisivel = Math.min(currentPage, Math.max(1, Math.ceil(logsFiltrados.length / itemsPerPage)));
  const paginatedLogs = logsFiltrados.slice((paginaVisivel - 1) * itemsPerPage, paginaVisivel * itemsPerPage);
  const [showDescricao, setShowDescricao] = useState(true);
  const [showIP, setShowIP] = useState(true);

  const obterNomeEmpresa = (empresaId) => {
    const emp = empresas.find(e => e.id === empresaId);
    return emp?.nome_fantasia || emp?.razao_social || '-';
  };

  const exportarLogsCSV = async () => {
    if (!contextoValido) {
      toast.error('Selecione um grupo ou empresa antes de exportar logs.');
      return;
    }
    if (!podeConsultar || !canExportAudit || isError || isFetching) {
      toast.error('Sem permissão para exportar logs de auditoria.');
      return;
    }

    if (exportacaoEmCurso.current || !escopoExportacao.current || !user?.id || !logsFiltrados.length) return;
    const escopoInicial = escopoExportacao.current;

    const colunas = ['data_hora', 'usuario', 'empresa', 'modulo', 'acao', 'entidade', 'descricao', 'status', 'ip'];
    const linhas = logsFiltrados.map((log) => ({
      data_hora: log.data_hora || log.created_date || '',
      usuario: log.usuario || '',
      empresa: obterNomeEmpresa(log.empresa_id),
      modulo: log.modulo || '',
      acao: log.acao || '',
      entidade: log.entidade || '',
      descricao: log.descricao || '',
      status: log.sucesso !== false ? 'sucesso' : 'erro',
      ip: log.ip_address || '',
    }));
    const csv = serializeReportCsv(linhas, colunas);
    exportacaoEmCurso.current = true;
    setExportando(true);

    try {
      const me = await base44.auth.me();
      if (me?.id !== user.id || escopoExportacao.current !== escopoInicial) return;
      const recibo = await base44.entities.AuditLog.create({
        usuario: me?.full_name || me?.email || 'Usuario',
        usuario_id: me?.id || null,
        empresa_id: empresaId || null,
        group_id: grupoId,
        acao: 'Exportacao',
        modulo: 'Auditoria',
        entidade: 'AuditLog',
        descricao: `Solicitação de exportação CSV de logs de auditoria (${logsFiltrados.length} registros)`,
        dados_novos: {
          quantidade: logsFiltrados.length,
          filtro_modulo: filtroModulo,
          filtro_acao: filtroAcao,
          filtro_critico: filtroCritico,
          filtro_usuario_informado: Boolean(filtroUsuario),
          periodo_inicio: periodoInicio,
          periodo_fim: periodoFim
        },
        sucesso: true,
        data_hora: new Date().toISOString()
      });
      if (!recibo?.id) throw new Error("Registro de auditoria indisponível.");
      if (escopoExportacao.current !== escopoInicial) return;
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `logs-auditoria-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      if (escopoExportacao.current === escopoInicial) {
        toast.error("Não foi possível registrar ou concluir a exportação dos logs.");
      }
    } finally {
      exportacaoEmCurso.current = false;
      if (escopoExportacao.current) setExportando(false);
    }
  };

  if (!canViewAudit) return <p role="status">Acesso restrito à auditoria.</p>;
  if (!contextoValido) return <p role="status">Selecione um grupo ou uma empresa vinculada ao grupo.</p>;
  if (isHttpBackendMode) return <p role="status">A API ainda não disponibiliza este painel de logs.</p>;
  if (isError) return (
    <div className="space-y-2">
      <p role="alert">Não foi possível consultar os logs.</p>
      <Button type="button" variant="outline" disabled={isFetching} onClick={() => void refetch()}>
        Tentar novamente
      </Button>
    </div>
  );

  return (
    <div className="space-y-6 w-full h-full" data-permission="Sistema.Auditoria.visualizar" data-context-required="group-or-company">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Shield className="w-7 h-7 text-blue-600" />
          Logs de Auditoria
        </h2>
        <p className="text-slate-600">Até 500 eventos recentes do contexto ativo</p>
      </div>

      {/* Estatísticas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="bg-blue-50">
          <CardContent className="p-4 text-center">
            <p className="text-sm text-blue-700">Total de Logs</p>
            <p className="text-3xl font-bold text-blue-900">{logs.length}</p>
          </CardContent>
        </Card>

        <Card className="bg-green-50">
          <CardContent className="p-4 text-center">
            <p className="text-sm text-green-700">Sucessos</p>
            <p className="text-3xl font-bold text-green-900">
              {logs.filter(l => l.sucesso !== false).length}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-red-50">
          <CardContent className="p-4 text-center">
            <p className="text-sm text-red-700">Erros</p>
            <p className="text-3xl font-bold text-red-900">
              {logs.filter(l => l.sucesso === false).length}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-purple-50">
          <CardContent className="p-4 text-center">
            <p className="text-sm text-purple-700">Usuários Ativos</p>
            <p className="text-3xl font-bold text-purple-900">
              {new Set(logs.map(l => l.usuario_id)).size}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
            <div>
              <Label htmlFor="logsauditoria-modulo">Módulo</Label>
              <Select value={filtroModulo} onValueChange={setFiltroModulo}>
                <SelectTrigger className="mt-2" data-action="LogsAuditoria.filtroModulo" data-permission="Sistema.Auditoria.visualizar" id="logsauditoria-modulo">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  {modulos.map(mod => (
                    <SelectItem key={mod} value={mod}>{mod}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="logsauditoria-acao">Ação</Label>
              <Select value={filtroAcao} onValueChange={setFiltroAcao}>
                <SelectTrigger className="mt-2" data-action="LogsAuditoria.filtroAcao" data-permission="Sistema.Auditoria.visualizar" id="logsauditoria-acao">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todas</SelectItem>
                  {acoes.map(acao => (
                    <SelectItem key={acao} value={acao}>{acao}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="logs-auditoria-usuario">Usuário</Label>
              <div className="relative mt-2">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" aria-hidden />
                <Input
                  id="logs-auditoria-usuario"
                  type="search"
                  autoComplete="off"
                  spellCheck={false}
                  aria-label="Buscar logs de auditoria por usuário"
                  placeholder="Buscar…"
                  value={filtroUsuario}
                  onChange={(e) => setFiltroUsuario(e.target.value)}
                  className="pl-9"
                  data-action="LogsAuditoria.filtroUsuario"
                  data-permission="Sistema.Auditoria.visualizar"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="logsauditoria-periodo-inicio">Período Início</Label>
              <Input id="logsauditoria-periodo-inicio"
                type="date"
                value={periodoInicio}
                onChange={(e) => setPeriodoInicio(e.target.value)}
                className="mt-2"
                data-action="LogsAuditoria.periodoInicio"
                data-permission="Sistema.Auditoria.visualizar"
              />
            </div>

            <div>
              <Label htmlFor="logsauditoria-periodo-fim">Período Fim</Label>
              <Input id="logsauditoria-periodo-fim"
                type="date"
                value={periodoFim}
                onChange={(e) => setPeriodoFim(e.target.value)}
                className="mt-2"
                data-action="LogsAuditoria.periodoFim"
                data-permission="Sistema.Auditoria.visualizar"
              />
            </div>

            <div>
              <Label>Eventos sensiveis</Label>
              <div className="flex items-center gap-2 mt-4">
                <Checkbox
                  checked={filtroCritico}
                  onCheckedChange={(checked) => setFiltroCritico(checked === true)}
                  data-action="LogsAuditoria.filtroCritico"
                  data-permission="Sistema.Auditoria.visualizar"
                  aria-label="Somente criticos" />
                <span className="text-sm text-slate-700">Somente criticos</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabela de Logs */}
      <Card>
        <CardHeader className="bg-slate-50 border-b">
          <div className="flex items-center justify-between gap-3">
            <CardTitle>Registro de Atividades ({logsFiltrados.length})</CardTitle>
            <div className="flex items-center gap-4 text-sm flex-wrap justify-end">
              <div className="flex items-center gap-2">
                <Checkbox checked={showDescricao} onCheckedChange={(checked) => setShowDescricao(checked === true)} data-action="LogsAuditoria.colunaDescricao" data-permission="Sistema.Auditoria.visualizar" aria-label="Descrição" /> Descrição
              </div>
              <div className="flex items-center gap-2">
                <Checkbox checked={showIP} onCheckedChange={(checked) => setShowIP(checked === true)} data-action="LogsAuditoria.colunaIP" data-permission="Sistema.Auditoria.visualizar" aria-label="IP" /> IP
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={exportarLogsCSV}
                disabled={!podeConsultar || !canExportAudit || isFetching || exportando || logsFiltrados.length === 0}
                data-action="LogsAuditoria.exportarCSV"
                data-permission="Sistema.Auditoria.exportar"
                data-context-required="group-or-company"
                data-sensitive="true"
              >
                <Download className="w-4 h-4 mr-2" />
                {exportando ? "Registrando…" : "CSV"}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
            <Table className="min-w-[1100px]" aria-label="Tabela Logs Auditoria">
              <TableHeader className="sticky top-0 bg-slate-50">
                <TableRow>
                  <TableHead>Data/Hora</TableHead>
                  <TableHead>Usuário</TableHead>
                  <TableHead>Empresa</TableHead>
                  <TableHead>Módulo</TableHead>
                  <TableHead>Ação</TableHead>
                  <TableHead>Entidade</TableHead>
                  {showDescricao && <TableHead>Descrição</TableHead>}
                  <TableHead>Status</TableHead>
                  {showIP && <TableHead>IP</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedLogs.map(log => (
                  <TableRow key={log.id} className={!log.sucesso ? 'bg-red-50' : isCriticalAuditLog(log) ? 'bg-orange-50/60' : ''}>
                    <TableCell className="text-sm">
                      {new Date(log.data_hora || log.created_date).toLocaleString('pt-BR')}
                    </TableCell>
                    <TableCell className="font-medium">{log.usuario}</TableCell>
                    <TableCell className="text-sm">
                      <div className="flex items-center gap-1">
                        <Building2 className="w-3 h-3" />
                        {obterNomeEmpresa(log.empresa_id)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{log.modulo}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={
                        log.acao === 'Exclusão' ? 'bg-red-600' :
                        log.acao === 'Criação' ? 'bg-green-600' :
                        log.acao === 'Edição' ? 'bg-blue-600' :
                        'bg-slate-600'
                      }>
                        {log.acao}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">{log.entidade || '-'}</TableCell>
                    {showDescricao && (
                    <TableCell className="text-sm max-w-xs truncate">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span title={log.descricao} className="inline-block max-w-xs truncate">{log.descricao}</span>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-sm">{log.descricao}</TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </TableCell>
                  )}
                    <TableCell>
                      {log.sucesso !== false ? (
                        <Badge className="bg-green-100 text-green-700">✓</Badge>
                      ) : (
                        <Badge className="bg-red-100 text-red-700">✗</Badge>
                      )}
                    </TableCell>
                    {showIP && (
                    <TableCell className="text-xs text-slate-500">{log.ip_address || '-'}</TableCell>
                  )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
            <div className="p-4">
              <PaginationControls
                currentPage={paginaVisivel}
                totalItems={logsFiltrados.length}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
                onItemsPerPageChange={setItemsPerPage}
              />
            </div>
          {logsFiltrados.length === 0 && (
            <div className="text-center py-12 text-slate-500">
              <Shield className="w-16 h-16 mx-auto mb-4 opacity-30" />
              <p role="status" aria-live="polite">{isLoading ? "Carregando logs…" : "Nenhum log corresponde aos filtros."}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
