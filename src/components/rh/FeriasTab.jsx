import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Calendar, CheckCircle, XCircle, Clock, Plus, Search, Users } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import FeriasForm from "@/components/rh/FeriasForm";

const STATUS_COLORS = {
  Solicitada: "bg-yellow-100 text-yellow-700",
  Aprovada: "bg-green-100 text-green-700",
  Rejeitada: "bg-red-100 text-red-700",
  Cancelada: "bg-gray-100 text-gray-600",
};

function formatDataSP(valor) {
  if (!valor) return "";
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

export default function FeriasTab({
  windowMode: _windowMode = false,
  podeCriar,
  podeEditar,
  podeAprovar,
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { filterInContext, carimbarContexto, grupoAtual, empresaAtual } = useContextoVisual();
  const { canCreate, canEdit, canApprove, isLoading: permLoading, user } = usePermissions();

  const allowCriar =
    typeof podeCriar === "boolean" ? podeCriar : !permLoading && Boolean(canCreate?.("RH"));
  const allowEditar =
    typeof podeEditar === "boolean" ? podeEditar : !permLoading && Boolean(canEdit?.("RH"));
  const allowAprovar =
    typeof podeAprovar === "boolean" ? podeAprovar : !permLoading && Boolean(canApprove?.("RH"));

  const [search, setSearch] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("todos");
  const [formOpen, setFormOpen] = useState(false);
  const [editingFerias, setEditingFerias] = useState(null);

  const contextoKey = `${user?.id || "anon"}-${grupoAtual?.id || "sem-grupo"}-${empresaAtual?.id || "sem-empresa"}`;

  const { data: ferias = [], isLoading } = useQuery({
    queryKey: ["ferias-tab", contextoKey],
    queryFn: () => filterInContext("Ferias", {}, "-created_date", 200),
    enabled: Boolean(grupoAtual?.id),
    staleTime: 30000,
  });

  const { data: colaboradores = [] } = useQuery({
    queryKey: ["colaboradores-ferias", contextoKey],
    queryFn: () => filterInContext("Colaborador", { status: "Ativo" }, "nome_completo", 500),
    enabled: Boolean(grupoAtual?.id),
    staleTime: 60000,
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      if (permLoading || !canCreate("RH")) {
        throw new Error("Sem permissão para solicitar férias.");
      }
      if (!grupoAtual?.id) {
        throw new Error("Sem contexto de grupo ativo — operação bloqueada.");
      }
      const payload = carimbarContexto ? carimbarContexto(data) : { ...data };
      return base44.entities.Ferias.create(payload);
    },
    onSuccess: async (f) => {
      try {
        await base44.entities.AuditLog.create({
          usuario: user?.full_name || "Usuário",
          usuario_id: user?.id,
          acao: "Criação",
          modulo: "RH",
          entidade: "Ferias",
          registro_id: f?.id,
          group_id: f?.group_id || grupoAtual?.id,
          empresa_id: f?.empresa_id || empresaAtual?.id,
          descricao: `Férias solicitadas para ${f?.colaborador_nome || ""}`,
          dados_novos: {
            colaborador: f?.colaborador_nome,
            tipo: f?.tipo,
            data_inicio: f?.data_inicio,
            data_fim: f?.data_fim,
            dias_solicitados: f?.dias_solicitados,
            status: f?.status,
          },
          data_hora: new Date().toISOString(),
        });
      } catch (auditErr) {
        console.warn("[FeriasTab] Falha ao gravar AuditLog (criação):", auditErr?.message || auditErr);
      }
      queryClient.invalidateQueries({ queryKey: ["ferias-tab"] });
      queryClient.invalidateQueries({ queryKey: ["Ferias"] });
      setFormOpen(false);
      setEditingFerias(null);
      toast({ title: "Férias solicitadas!" });
    },
    onError: (error) => {
      toast({ title: "Erro ao salvar férias", description: error?.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data, antes }) => {
      const mudancaStatus = data.status && antes?.status && data.status !== antes.status;
      if (mudancaStatus && (permLoading || !canApprove("RH"))) {
        throw new Error("Sem permissão para aprovar/rejeitar férias.");
      }
      if (!mudancaStatus && (permLoading || !canEdit("RH"))) {
        throw new Error("Sem permissão para editar férias.");
      }
      if (antes && !antes.group_id && !grupoAtual?.id) {
        throw new Error("Registro sem contexto de grupo — operação bloqueada.");
      }
      return base44.entities.Ferias.update(id, data);
    },
    onSuccess: async (_r, { id, data, antes }) => {
      try {
        await base44.entities.AuditLog.create({
          usuario: user?.full_name || "Usuário",
          usuario_id: user?.id,
          acao: data.status === "Aprovada" || data.status === "Rejeitada" ? "Aprovação" : "Edição",
          modulo: "RH",
          entidade: "Ferias",
          registro_id: id,
          group_id: antes?.group_id || grupoAtual?.id,
          empresa_id: antes?.empresa_id || empresaAtual?.id,
          descricao: `Férias ${data.status || "atualizada"} - ${data.colaborador_nome || ""}`,
          dados_anteriores: antes
            ? {
                status: antes.status,
                data_inicio: antes.data_inicio,
                data_fim: antes.data_fim,
                dias_solicitados: antes.dias_solicitados,
              }
            : undefined,
          dados_novos: {
            status: data.status,
            data_inicio: data.data_inicio,
            data_fim: data.data_fim,
            dias_solicitados: data.dias_solicitados,
            aprovado_por: data.aprovado_por,
          },
          data_hora: new Date().toISOString(),
        });
      } catch (auditErr) {
        console.warn("[FeriasTab] Falha ao gravar AuditLog (edição):", auditErr?.message || auditErr);
      }
      queryClient.invalidateQueries({ queryKey: ["ferias-tab"] });
      queryClient.invalidateQueries({ queryKey: ["Ferias"] });
      setFormOpen(false);
      setEditingFerias(null);
      toast({ title: "Férias atualizadas!" });
    },
    onError: (error) => {
      toast({ title: "Erro ao atualizar férias", description: error?.message, variant: "destructive" });
    },
  });

  const handleSubmit = (data) => {
    if (editingFerias) {
      updateMutation.mutate({ id: editingFerias.id, data, antes: editingFerias });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleAprovar = (f) =>
    updateMutation.mutate({
      id: f.id,
      data: { ...f, status: "Aprovada", aprovado_por: user?.full_name },
      antes: f,
    });
  const handleRejeitar = (f) =>
    updateMutation.mutate({ id: f.id, data: { ...f, status: "Rejeitada" }, antes: f });

  const listaFerias = Array.isArray(ferias) ? ferias : [];
  const filtered = listaFerias.filter((f) => {
    const matchSearch =
      !search || (f.colaborador_nome || "").toLowerCase().includes(search.toLowerCase());
    const matchStatus = filtroStatus === "todos" || f.status === filtroStatus;
    return matchSearch && matchStatus;
  });

  const totais = {
    solicitadas: listaFerias.filter((f) => f.status === "Solicitada").length,
    aprovadas: listaFerias.filter((f) => f.status === "Aprovada").length,
    rejeitadas: listaFerias.filter((f) => f.status === "Rejeitada").length,
  };

  return (
    <div className="w-full h-full flex flex-col gap-4 p-4 overflow-auto">
      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { label: "Solicitadas", value: totais.solicitadas, icon: Clock, color: "text-yellow-600", bg: "bg-yellow-50" },
          { label: "Aprovadas", value: totais.aprovadas, icon: CheckCircle, color: "text-green-600", bg: "bg-green-50" },
          { label: "Rejeitadas", value: totais.rejeitadas, icon: XCircle, color: "text-red-600", bg: "bg-red-50" },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <Card key={label} className="border-0 shadow-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`p-2 rounded-lg ${bg}`}>
                <Icon className={`w-5 h-5 ${color}`} />
              </div>
              <div>
                <div className={`text-2xl font-bold ${color}`}>{value}</div>
                <div className="text-xs text-slate-500">{label}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-40">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar colaborador..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 h-9 rounded-md border border-slate-300 text-sm bg-white"
          />
        </div>
        <select
          value={filtroStatus}
          onChange={(e) => setFiltroStatus(e.target.value)}
          className="w-36 h-9 px-2 rounded-md border border-slate-300 text-sm bg-white"
        >
          <option value="todos">Todos</option>
          <option value="Solicitada">Solicitadas</option>
          <option value="Aprovada">Aprovadas</option>
          <option value="Rejeitada">Rejeitadas</option>
          <option value="Cancelada">Canceladas</option>
        </select>
        <button
          type="button"
          data-testid="btn-nova-solicitacao-ferias"
          disabled={!allowCriar}
          onClick={() => {
            setEditingFerias(null);
            setFormOpen(true);
          }}
          className="h-9 px-3 rounded-md bg-orange-600 hover:bg-orange-700 text-white text-sm font-medium flex items-center disabled:opacity-50"
        >
          <Plus className="w-4 h-4 mr-1" /> Nova Solicitação
        </button>
      </div>

      {/* Tabela */}
      <Card className="border-0 shadow-sm flex-1">
        <CardHeader className="pb-2 pt-4 px-4">
          <CardTitle className="text-sm flex items-center gap-2">
            <Calendar className="w-4 h-4 text-orange-600" />
            Solicitações de Férias ({filtered.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-auto">
            <Table>
              <TableHeader>
                <TableRow className="text-xs">
                  <TableHead>Colaborador</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Período</TableHead>
                  <TableHead>Dias</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Aprovado por</TableHead>
                  <TableHead>Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-slate-400">
                      Carregando...
                    </TableCell>
                  </TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-slate-400">
                      <Users className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      Nenhuma solicitação encontrada
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((f) => (
                    <TableRow key={f.id} className="text-sm">
                      <TableCell className="font-medium">{f.colaborador_nome || "—"}</TableCell>
                      <TableCell>{f.tipo || "Férias"}</TableCell>
                      <TableCell className="text-xs">
                        {formatDataSP(f.data_inicio)} → {formatDataSP(f.data_fim)}
                      </TableCell>
                      <TableCell>{f.dias_solicitados || "—"}</TableCell>
                      <TableCell>
                        <Badge className={STATUS_COLORS[f.status] || "bg-gray-100 text-gray-700"}>
                          {f.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-slate-500">{f.aprovado_por || "—"}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {allowAprovar && f.status === "Solicitada" && (
                            <>
                              <button
                                type="button"
                                className="h-7 px-2 rounded text-green-600 hover:bg-green-50 text-xs font-medium flex items-center disabled:opacity-50"
                                onClick={() => handleAprovar(f)}
                                disabled={updateMutation.isPending}
                              >
                                <CheckCircle className="w-3 h-3 mr-1" />
                                Aprovar
                              </button>
                              <button
                                type="button"
                                className="h-7 px-2 rounded text-red-600 hover:bg-red-50 text-xs font-medium flex items-center disabled:opacity-50"
                                onClick={() => handleRejeitar(f)}
                                disabled={updateMutation.isPending}
                              >
                                <XCircle className="w-3 h-3 mr-1" />
                                Rejeitar
                              </button>
                            </>
                          )}
                          {allowEditar && (
                            <button
                              type="button"
                              className="h-7 px-2 rounded text-xs font-medium hover:bg-slate-100"
                              onClick={() => {
                                setEditingFerias(f);
                                setFormOpen(true);
                              }}
                            >
                              Editar
                            </button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Dialog Form */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editingFerias ? "Editar Férias" : "Nova Solicitação de Férias"}</DialogTitle>
          </DialogHeader>
          <FeriasForm
            ferias={editingFerias}
            colaboradores={colaboradores}
            onSubmit={handleSubmit}
            windowMode={false}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
