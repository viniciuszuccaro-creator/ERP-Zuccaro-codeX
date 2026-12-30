import React, { useEffect, useMemo, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usuarioNoEscopo } from "@/components/sistema/central-perfis-acesso/rbacScopeUtils";
import AuditDetailsDialog from "./AuditDetailsDialog";

export default function AuditTrailPanel({ modulo = null, limit = 50, entidade = null }) {
  const { contextoCanonico, contextoValido, isLoading: carregandoContexto, empresasDoGrupo = [], filterInContext } = useContextoVisual();
  const { isAdmin, user, hasPermission, isLoading: carregandoPermissoes } = usePermissions();
  const queryClient = useQueryClient();
  const [escopo, setEscopo] = useState("meus");
  const [selecao, setSelecao] = useState(null);
  const [usuarioId, setUsuarioId] = useState('todos');
  const { groupId: grupoAtivoId, empresaId: empresaAtivaId, scopeType: contexto } = contextoCanonico;
  const podeConsultar = contextoValido && !carregandoContexto && !carregandoPermissoes && Boolean(user?.id)
    && (hasPermission('Sistema', 'Auditoria', 'visualizar') || hasPermission('Sistema', 'Logs', 'visualizar'));
  const podeVerTodos = podeConsultar && isAdmin();
  const todos = podeVerTodos && escopo === 'todos';
  const scopeKey = JSON.stringify([user?.id, contexto, grupoAtivoId, empresaAtivaId]);
  if (selecao && selecao.scopeKey !== scopeKey) setSelecao(null);

  const filtro = useMemo(() => ({
    ...(modulo ? { modulo } : {}),
    ...(entidade ? { entidade } : {}),
    ...(!todos ? { usuario_id: user?.id } : usuarioId !== 'todos' ? { usuario_id: usuarioId } : {}),
  }), [modulo, entidade, todos, usuarioId, user?.id]);

  const { data: logs = [], isPending: carregandoLogs, isError: erroLogs } = useQuery({
    queryKey: ["audit-logs", scopeKey, todos, filtro, limit],
    queryFn: () => filterInContext('AuditLog', filtro, "-data_hora", limit),
    enabled: podeConsultar,
    staleTime: 3000,
  });

  const { data: users = [] } = useQuery({
    queryKey: ['admin-users', scopeKey, 'audit-trail'],
    queryFn: async () => {
      const rows = await filterInContext('User', {}, 'full_name', 500);
      const empresasGrupoIds = empresasDoGrupo.map((empresa) => empresa.id);
      return rows.filter((usuario) => usuarioNoEscopo({ usuario, contexto, grupoAtivoId, empresaAtivaId, empresasGrupoIds }));
    },
    enabled: todos,
    staleTime: 60000,
  });

  useEffect(() => {
    if (!podeConsultar) return;
    return base44.entities.AuditLog.subscribe(() => {
      queryClient.invalidateQueries({ queryKey: ["audit-logs", scopeKey] });
    });
  }, [podeConsultar, queryClient, scopeKey]);

  const selected = podeVerTodos && selecao?.scopeKey === scopeKey
    ? logs.find((log) => log.id === selecao.id)
    : null;

  if (carregandoContexto || carregandoPermissoes) return <p role="status">Carregando contexto da auditoria…</p>;
  if (!podeConsultar) return <p role="status">Selecione um contexto autorizado para consultar a auditoria.</p>;
  if (erroLogs) return <p role="alert">Não foi possível carregar os eventos de auditoria.</p>;
  if (carregandoLogs) return <p role="status">Carregando eventos de auditoria…</p>;

  return (
    <div className="w-full h-full p-3" data-permission="Sistema.Auditoria.visualizar">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 text-slate-600 text-sm">
          <Clock className="w-4 h-4" />
          <span>Eventos recentes</span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={todos ? "todos" : "meus"} onValueChange={setEscopo} disabled={!podeVerTodos}>
            <SelectTrigger className="w-40" data-action="AuditTrail.filtroEscopo" data-permission="Sistema.Auditoria.visualizar" aria-label="Escopo">
              <SelectValue placeholder="Escopo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="meus">Meus eventos</SelectItem>
              <SelectItem value="todos">Todos (admin)</SelectItem>
            </SelectContent>
          </Select>

          {todos && (
            <Select value={usuarioId} onValueChange={setUsuarioId}>
              <SelectTrigger className="w-56" data-action="AuditTrail.filtroUsuario" data-permission="Sistema.Auditoria.visualizar" aria-label="Usuário">
                <SelectValue placeholder="Usuário" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os usuários</SelectItem>
                {users?.map((u) => (
                  <SelectItem key={u.id} value={u.id}>{u.full_name || u.email}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      <div className="w-full overflow-auto">
        <Table aria-label="Tabela Audit Trail">
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead>Quando</TableHead>
              <TableHead>Módulo</TableHead>
              <TableHead>Entidade</TableHead>
              <TableHead>Ação</TableHead>
              <TableHead>Descrição</TableHead>
              <TableHead>Responsável</TableHead>
              <TableHead>Detalhes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-slate-500 py-6">
                  Nenhum evento encontrado.
                </TableCell>
              </TableRow>
            ) : (
              logs.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="whitespace-nowrap">{new Date(l.data_hora || l.created_date).toLocaleString("pt-BR")}</TableCell>
                  <TableCell><Badge variant="outline">{l.modulo}</Badge></TableCell>
                  <TableCell>{l.entidade || l.entity_name}</TableCell>
                  <TableCell>{l.acao || l.action}</TableCell>
                  <TableCell className="max-w-[600px] truncate" title={l.descricao}>{l.descricao}</TableCell>
                  <TableCell className="whitespace-nowrap">{l.usuario}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {podeVerTodos ? (
                      <Button variant="outline" size="sm" className="min-h-11" onClick={() => setSelecao({ id: l.id, scopeKey })} data-action="AuditTrail.verDetalhes" data-permission="Sistema.Auditoria.visualizar">
                        Ver {l?.dados_novos?.__sensitive ? <span className="ml-2 inline-flex items-center text-red-600">• sensível</span> : null}
                      </Button>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {selected && <AuditDetailsDialog open onOpenChange={(open) => !open && setSelecao(null)} selected={selected} isAdmin={podeVerTodos} />}
    </div>
  );
}
