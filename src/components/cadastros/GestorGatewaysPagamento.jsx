import React, { useState } from "react";
import { readErpHttpSession, subscribeErpHttpContext } from "@/api/erpHttpSession";
import { isHttpBackendMode } from "@/api/base44Client";
import { normalizeIdentifier, recordMatchesGroupScope } from "@/components/lib/contextoMultiempresaPolicy";
import { useUser } from "@/components/lib/UserContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/components/ui/use-toast";
import { useWindow } from "@/components/lib/useWindow";
import useContextoVisual from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { CreditCard, Plus, Edit2, Trash2, Play, Pause } from "lucide-react";
import GatewayPagamentoForm from "./GatewayPagamentoForm";

/**
 * GESTOR DE GATEWAYS DE PAGAMENTO V21.8
 * 
 * Gerencia integrações com processadores de pagamento
 * (Pagar.me, Stripe, Asaas, etc)
 */
export default function GestorGatewaysPagamento({ windowMode = false }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { openWindow } = useWindow();
  const { contextoCanonico, contextoValido: contextoConfirmado, isLoading: contextLoading,
    filterInContext, createInContext, updateInContext, deleteInContext } = useContextoVisual();
  const { user } = useUser();
  const { canCreate, canEdit, canDelete, hasPermission, isLoading: permissionsLoading } = usePermissions();
  const [searchTerm, setSearchTerm] = useState("");
  const { groupId, empresaId } = contextoCanonico;
  const identity = JSON.stringify([user?.id, groupId, empresaId]);
  const contextoValido = contextoConfirmado && !contextLoading && !permissionsLoading && Boolean(user?.id);
  const podeVisualizar = hasPermission("Cadastros", "GatewayPagamento", "visualizar")
    || hasPermission("Cadastros", null, "visualizar");
  const podeCriar = canCreate("Cadastros", "GatewayPagamento") || canCreate("Cadastros", null);
  const podeEditar = canEdit("Cadastros", "GatewayPagamento") || canEdit("Cadastros", null);
  const podeExcluir = canDelete("Cadastros", "GatewayPagamento") || canDelete("Cadastros", null);
  const podeConsultar = contextoValido && podeVisualizar;
  const live = React.useRef(null);
  const version = React.useRef(0);
  live.current = { identity, podeConsultar, podeCriar, podeEditar, podeExcluir };
  React.useLayoutEffect(() => {
    const invalidate = () => { version.current += 1; };
    const unsubscribe = subscribeErpHttpContext(invalidate);
    return () => { invalidate(); unsubscribe(); };
  }, [identity, podeConsultar]);

  const captureAccess = (permission) => {
    const requestVersion = version.current;
    return () => {
      if (version.current !== requestVersion || live.current.identity !== identity
        || !live.current.podeConsultar || (permission && !live.current[permission])) return false;
      if (!isHttpBackendMode) return true;
      const session = readErpHttpSession();
      return session?.actorId === user?.id && session?.groupId === groupId
        && (session?.empresaId || null) === empresaId;
    };
  };
  const recordIsInScope = record => record?.id && recordMatchesGroupScope(record, groupId)
    && (!empresaId || normalizeIdentifier(record.empresa_id) === empresaId);

  const gatewaysQuery = useQuery({
    queryKey: ['gateways-pagamento', user?.id, groupId, empresaId],
    queryFn: async () => {
      const isCurrent = captureAccess();
      if (!isCurrent()) return [];
      const rows = await filterInContext('GatewayPagamento', {}, '-created_date', 200);
      if (!isCurrent()) return [];
      if (!Array.isArray(rows)) throw new Error("Resposta inválida ao consultar gateways.");
      return rows.filter(recordIsInScope);
    },
    enabled: podeConsultar,
  });
  const { data: gateways = [] } = gatewaysQuery;

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['gateways-pagamento'] });
  const onWriteError = () => toast({ title: "Não foi possível alterar o gateway.", variant: "destructive" });
  const assertWrite = (isCurrent, record) => {
    if (!isCurrent() || (record && !recordIsInScope(record))) {
      throw new Error("Reabra o cadastro no contexto autorizado.");
    }
  };

  const toggleAtivoMutation = useMutation({
    mutationFn: async ({ gateway, isCurrent }) => {
      assertWrite(isCurrent, gateway);
      await updateInContext('GatewayPagamento', gateway.id, { ativo: !gateway.ativo });
    },
    onSuccess: (_, { isCurrent }) => {
      refresh();
      if (isCurrent()) toast({ title: "Status alterado!" });
    },
    onError: onWriteError,
  });

  const deleteMutation = useMutation({
    mutationFn: ({ gateway, isCurrent }) => {
      assertWrite(isCurrent, gateway);
      return deleteInContext('GatewayPagamento', gateway.id);
    },
    onSuccess: (_, { isCurrent }) => {
      refresh();
      if (isCurrent()) toast({ title: "Gateway excluído!" });
    },
    onError: onWriteError,
  });

  const abrirGateway = (gateway) => {
    const isCurrent = captureAccess(gateway ? "podeEditar" : "podeCriar");
    if (!isCurrent() || (gateway && !recordIsInScope(gateway))) return;
    openWindow(GatewayPagamentoForm, {
      gateway, windowMode: true,
      onSubmit: async (data) => {
        try {
          assertWrite(isCurrent, gateway);
          if (gateway) await updateInContext('GatewayPagamento', gateway.id, data);
          else await createInContext('GatewayPagamento', data);
          refresh();
          if (isCurrent()) toast({ title: gateway ? "Gateway atualizado!" : "Gateway cadastrado!" });
        } catch {
          onWriteError();
        }
      },
    }, { title: gateway ? `Editar: ${gateway.nome}` : "Novo Gateway de Pagamento", width: 900, height: 600 });
  };

  const gatewaysFiltrados = gateways.filter(g =>
    g.nome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    g.provedor?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalAtivos = gateways.filter(g => g.ativo).length;
  const totalProcessado = gateways.reduce((sum, g) => sum + (g.estatisticas?.total_valor_processado || 0), 0);

  if (contextLoading || permissionsLoading) return <p role="status">Carregando contexto dos gateways…</p>;
  if (!podeConsultar) return <p role="status">Selecione um contexto autorizado para consultar gateways.</p>;
  if (gatewaysQuery.isError) {
    return (
      <div className="space-y-2">
        <p role="alert">Não foi possível carregar os gateways de pagamento.</p>
        <Button type="button" disabled={gatewaysQuery.isFetching} onClick={() => { void gatewaysQuery.refetch(); }}>
          Tentar novamente
        </Button>
      </div>
    );
  }
  if (!gatewaysQuery.isSuccess) return <p role="status">Carregando gateways…</p>;

  return (
    <div className={windowMode ? "w-full h-full flex flex-col overflow-auto" : "space-y-4"}><div className={windowMode ? "p-6 space-y-4 flex-1" : "space-y-4"}>
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Total de Gateways</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{gateways.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Gateways Ativos</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-600">{totalAtivos}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Total Processado</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-blue-600">
              R$ {totalProcessado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-blue-600" aria-hidden />
              Gateways de Pagamento
            </CardTitle>
            <div className="flex gap-2">
              <Input
                type="search"
                autoComplete="off"
                spellCheck={false}
                aria-label="Buscar gateway de pagamento"
                placeholder="Buscar gateway…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="max-w-xs"
                data-action="cadastros-gateways-busca"
              />
              <Button
                onClick={() => abrirGateway(null)}
                disabled={!contextoValido || !podeCriar}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Novo Gateway
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table aria-label="Tabela Gestor Gateways Pagamento">
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead>Nome</TableHead>
                <TableHead>Provedor</TableHead>
                <TableHead>Ambiente</TableHead>
                <TableHead>Tipos Suportados</TableHead>
                <TableHead>Transações</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-center">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {gatewaysFiltrados.map((gateway) => (
                <TableRow key={gateway.id}>
                  <TableCell className="font-medium">{gateway.nome}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{gateway.provedor}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={
                      gateway.ambiente === 'Produção' ? 'bg-green-100 text-green-700' :
                      gateway.ambiente === 'Homologação' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-slate-100 text-slate-700'
                    }>
                      {gateway.ambiente}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {gateway.tipos_pagamento_suportados?.slice(0, 3).map((tipo, idx) => (
                        <Badge key={idx} variant="outline" className="text-xs">
                          {tipo}
                        </Badge>
                      ))}
                      {gateway.tipos_pagamento_suportados?.length > 3 && (
                        <Badge variant="outline" className="text-xs">
                          +{gateway.tipos_pagamento_suportados.length - 3}
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">
                    {gateway.estatisticas?.total_transacoes || 0}
                  </TableCell>
                  <TableCell>
                    {gateway.ativo ? (
                      <Badge className="bg-green-100 text-green-700">Ativo</Badge>
                    ) : (
                      <Badge variant="outline">Inativo</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1 justify-center">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => toggleAtivoMutation.mutate({ gateway, isCurrent: captureAccess("podeEditar") })}
                        disabled={!contextoValido || !podeEditar || toggleAtivoMutation.isPending}
                        title={gateway.ativo ? "Desativar" : "Ativar"}
                       aria-label={gateway.ativo ? "Desativar" : "Ativar"}>
                        {gateway.ativo ? (
                          <Pause className="w-4 h-4 text-orange-600"  aria-hidden />
                        ) : (
                          <Play className="w-4 h-4 text-green-600" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => abrirGateway(gateway)}
                        disabled={!contextoValido || !podeEditar}
                        title="Editar"
                       aria-label="Editar">
                        <Edit2 className="w-4 h-4 text-blue-600"  aria-hidden />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          const isCurrent = captureAccess("podeExcluir");
                          if (isCurrent() && confirm('Deseja realmente excluir este gateway?')) {
                            deleteMutation.mutate({ gateway, isCurrent });
                          }
                        }}
                        disabled={!podeExcluir || deleteMutation.isPending}
                        title="Excluir"
                       aria-label="Excluir">
                        <Trash2 className="w-4 h-4 text-red-600"  aria-hidden />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {gatewaysFiltrados.length === 0 && (
            <div className="text-center py-12 text-slate-500">
              <CreditCard className="w-16 h-16 mx-auto mb-4 opacity-30" />
              <p role="status" aria-live="polite">Nenhum gateway de pagamento configurado</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div></div>
  );
}
