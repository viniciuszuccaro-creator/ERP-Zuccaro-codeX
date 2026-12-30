import React, { useState } from "react";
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
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
import { encodeCsvCell } from "@/components/lib/encodeCsvCell";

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
  const { contextoCanonico, contextoValido: contextoVisualValido, isLoading: carregandoContexto, filterInContext } = useContextoVisual();
  const { user, isLoading: carregandoPermissoes, hasPermission } = usePermissions();
  const { groupId, empresaId, scopeType } = contextoCanonico;
  const escopo = [user?.id, groupId, empresaId, scopeType];
  const contextoValido = contextoVisualValido && !carregandoContexto && !carregandoPermissoes && Boolean(user?.id);
  const canViewAudit = hasPermission('Sistema', 'Auditoria', 'visualizar') || hasPermission('Sistema', 'Logs', 'visualizar');
  const canExportAudit = canViewAudit && (hasPermission('Sistema', 'Auditoria', 'exportar') || hasPermission('Sistema', 'Logs', 'exportar'));
  const [filtroModulo, setFiltroModulo] = useState("todos");
  const [filtroAcao, setFiltroAcao] = useState("todos");
  const [filtroCritico, setFiltroCritico] = useState(false);
  const [filtroUsuario, setFiltroUsuario] = useState("");
  const [periodoInicio, setPeriodoInicio] = useState("");
  const [periodoFim, setPeriodoFim] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(50);

  const { data: logs = [], isPending: logsCarregando, isError: erroLogs } = useQuery({
    queryKey: ['audit-logs-full', ...escopo],
    queryFn: () => filterInContext('AuditLog', {}, '-created_date', 500),
    enabled: contextoValido && canViewAudit,
  });

  const { data: empresas = [] } = useQuery({
    queryKey: ['empresas-audit', ...escopo],
    queryFn: () => filterInContext('Empresa', {}, 'nome_fantasia', 500),
    enabled: contextoValido && canViewAudit,
  });

  const logsFiltrados = logs.filter(log => {
    if (filtroModulo !== "todos" && log.modulo !== filtroModulo) return false;
    if (filtroAcao !== "todos" && log.acao !== filtroAcao) return false;
    if (filtroCritico && !isCriticalAuditLog(log)) return false;
    if (filtroUsuario && !log.usuario?.toLowerCase().includes(filtroUsuario.toLowerCase())) return false;
    const dia = String(log.data_hora || log.created_date || '').slice(0, 10);
    if (periodoInicio && (!dia || dia < periodoInicio)) return false;
    if (periodoFim && (!dia || dia > periodoFim)) return false;
    return true;
  });

  const modulos = [...new Set(logs.map(l => l.modulo))].filter(Boolean);
  const acoes = [...new Set(logs.map(l => l.acao))].filter(Boolean);
  const paginatedLogs = logsFiltrados.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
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
    if (!canExportAudit) {
      toast.error('Sem permissão para exportar logs de auditoria.');
      return;
    }

    const colunas = ['data_hora', 'usuario', 'empresa', 'modulo', 'acao', 'entidade', 'descricao', 'status', 'ip'];
    const linhas = logsFiltrados.map((log) => [
      log.data_hora || log.created_date || '',
      log.usuario || '',
      obterNomeEmpresa(log.empresa_id),
      log.modulo || '',
      log.acao || '',
      log.entidade || '',
      log.descricao || '',
      log.sucesso !== false ? 'sucesso' : 'erro',
      log.ip_address || ''
    ]);
    const csv = [colunas, ...linhas]
      .map((row) => row.map(encodeCsvCell).join(';'))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `logs-auditoria-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    try {
      await base44.entities.AuditLog.create({
        usuario: user?.full_name || user?.email || 'Usuario',
        usuario_id: user?.id || null,
        empresa_id: empresaId,
        group_id: groupId,
        acao: 'Exportacao',
        modulo: 'Auditoria',
        entidade: 'AuditLog',
        descricao: `Exportacao CSV de logs de auditoria (${logsFiltrados.length} registros)`,
        dados_novos: {
          quantidade: logsFiltrados.length,
          filtro_modulo: filtroModulo,
          filtro_acao: filtroAcao,
          filtro_critico: filtroCritico,
          filtro_usuario: filtroUsuario,
          periodo_inicio: periodoInicio,
          periodo_fim: periodoFim
        },
        sucesso: true,
        data_hora: new Date().toISOString()
      });
    } catch (error) {
      console.warn('Falha ao auditar exportacao de logs:', error);
    }
  };

  if (carregandoContexto || carregandoPermissoes) return <p role="status">Carregando contexto da auditoria…</p>;
  if (!contextoValido || !canViewAudit) return <p role="status">Selecione um contexto autorizado para consultar a auditoria.</p>;
  if (erroLogs) return <p role="alert">Não foi possível carregar os logs de auditoria.</p>;
  if (logsCarregando) return <p role="status">Carregando logs de auditoria…</p>;

  return (
    <div className="space-y-6 w-full h-full" data-permission="Sistema.Auditoria.visualizar" data-context-required="group-or-company">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Shield className="w-7 h-7 text-blue-600" />
          Logs de Auditoria
        </h2>
        <p className="text-slate-600">Histórico completo de ações no sistema</p>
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
                disabled={!contextoValido || !canExportAudit || logsFiltrados.length === 0}
                data-action="LogsAuditoria.exportarCSV"
                data-permission="Sistema.Auditoria.exportar"
                data-context-required="group-or-company"
                data-sensitive="true"
              >
                <Download className="w-4 h-4 mr-2" />
                CSV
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
                currentPage={currentPage}
                totalItems={logsFiltrados.length}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
                onItemsPerPageChange={(n) => { setItemsPerPage(n); setCurrentPage(1); }}
              />
            </div>
          {logsFiltrados.length === 0 && (
            <div className="text-center py-12 text-slate-500">
              <Shield className="w-16 h-16 mx-auto mb-4 opacity-30" />
              <p role="status" aria-live="polite">Nenhum log encontrado</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
