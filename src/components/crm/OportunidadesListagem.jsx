import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Search, TrendingUp, Edit, Trash2 } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { useUser } from "@/components/lib/UserContext";
import { toast } from "sonner";
import OportunidadeForm from "./OportunidadeForm";
import { useWindow } from "@/components/lib/useWindow";

const ESTAGIOS = [
  "Prospecção",
  "Qualificação",
  "Proposta",
  "Negociação",
  "Fechado Ganho",
  "Fechado Perdido",
];

const ESTAGIO_COLOR = {
  Prospecção: "bg-blue-100 text-blue-700",
  Qualificação: "bg-indigo-100 text-indigo-700",
  Proposta: "bg-yellow-100 text-yellow-700",
  Negociação: "bg-orange-100 text-orange-700",
  "Fechado Ganho": "bg-green-100 text-green-700",
  "Fechado Perdido": "bg-red-100 text-red-700",
};

function formatBRL(value) {
  return Number(value || 0).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function OportunidadesListagem({ oportunidades: propOps = [] }) {
  const [search, setSearch] = useState("");
  const [filtroEstagio, setFiltroEstagio] = useState("todos");
  const [itemParaExcluir, setItemParaExcluir] = useState(null);
  const { empresaAtual, grupoAtual, filterInContext } = useContextoVisual();
  const { canCreate, canEdit, canDelete, isLoading: permissionsLoading } = usePermissions();
  const { user } = useUser();
  const { openWindow } = useWindow();
  const qc = useQueryClient();

  const podeCriar = !permissionsLoading && canCreate("CRM");
  const podeEditar = !permissionsLoading && canEdit("CRM");
  const podeExcluir = !permissionsLoading && canDelete("CRM");
  const groupId = grupoAtual?.id ?? null;
  const empresaId = empresaAtual?.id ?? null;

  const { data: oportunidades = propOps } = useQuery({
    queryKey: ["oportunidades-list", groupId, empresaId],
    queryFn: () => filterInContext("Oportunidade", {}, "-created_date", 200),
    staleTime: 30000,
    enabled: propOps.length === 0 && Boolean(groupId || empresaId),
  });

  const deleteMutation = useMutation({
    mutationFn: async (op) => {
      if (!podeExcluir) throw new Error("Sem permissão para excluir oportunidades.");
      if (!op?.group_id) throw new Error("Registro sem contexto de grupo — exclusão bloqueada.");
      await base44.entities.Oportunidade.delete(op.id);
      try {
        await base44.entities.AuditLog.create({
          acao: "Exclusão",
          modulo: "CRM",
          entidade: "Oportunidade",
          registro_id: op.id,
          group_id: op.group_id,
          empresa_id: op.empresa_id,
          usuario: user?.full_name || user?.email || "Sistema",
          usuario_id: user?.id,
          descricao: `Oportunidade "${op.titulo}" excluída (cliente: ${op.cliente_nome})`,
          dados_anteriores: op,
          data_hora: new Date().toISOString(),
          sucesso: true,
        });
      } catch (err) {
        console.error("[crm] falha ao auditar exclusão:", err);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["oportunidades-list"] });
      toast.success("Oportunidade excluída");
    },
    onError: (e) => toast.error(e?.message || "Erro ao excluir oportunidade"),
  });

  const filtered = oportunidades.filter((o) => {
    const match = [o.titulo, o.cliente_nome, o.responsavel]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase());
    const estagioMatch = filtroEstagio === "todos" || o.estagio === filtroEstagio;
    return match && estagioMatch;
  });

  return (
    <div className="h-full w-full flex flex-col gap-4 p-4 overflow-auto">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-blue-600" /> Oportunidades
        </h2>
        <Button
          type="button"
          size="sm"
          disabled={!podeCriar}
          onClick={() =>
            openWindow(
              OportunidadeForm,
              {
                windowMode: true,
                onSuccess: () => qc.invalidateQueries({ queryKey: ["oportunidades-list"] }),
              },
              { title: "Nova Oportunidade", width: 900, height: 650 }
            )
          }
        >
          <Plus className="w-4 h-4 mr-1" /> Nova
        </Button>
      </div>

      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-40">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            aria-label="Buscar oportunidade"
            className="pl-9"
            placeholder="Buscar..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          aria-label="Filtrar estágio"
          value={filtroEstagio}
          onChange={(e) => setFiltroEstagio(e.target.value)}
          className="w-44 h-10 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
        >
          <option value="todos">Todos estágios</option>
          {ESTAGIOS.map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
        </select>
      </div>

      <Card className="flex-1 overflow-auto">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Título</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Estágio</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Responsável</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((op) => (
                <TableRow key={op.id}>
                  <TableCell className="font-medium">{op.titulo}</TableCell>
                  <TableCell>{op.cliente_nome}</TableCell>
                  <TableCell>
                    <Badge className={ESTAGIO_COLOR[op.estagio] || "bg-slate-100 text-slate-700"}>
                      {op.estagio}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-green-700 font-semibold">
                    R$ {formatBRL(op.valor)}
                  </TableCell>
                  <TableCell>{op.responsavel}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={!podeEditar}
                        onClick={() =>
                          openWindow(
                            OportunidadeForm,
                            {
                              oportunidade: op,
                              windowMode: true,
                              onSuccess: () =>
                                qc.invalidateQueries({ queryKey: ["oportunidades-list"] }),
                            },
                            { title: `Editar: ${op.titulo}`, width: 900, height: 650 }
                          )
                        }
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-red-600"
                        disabled={!podeExcluir}
                        onClick={() => setItemParaExcluir(op)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {filtered.length === 0 && (
            <div className="text-center py-12 text-slate-400">
              <TrendingUp className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p>Nenhuma oportunidade encontrada</p>
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(itemParaExcluir)}
        onOpenChange={(open) => !open && setItemParaExcluir(null)}
        onConfirm={() => {
          if (itemParaExcluir) deleteMutation.mutate(itemParaExcluir);
          setItemParaExcluir(null);
        }}
        title="Confirmar Exclusão"
        description="Excluir esta oportunidade? Esta ação não pode ser desfeita."
        confirmText="Excluir"
      />
    </div>
  );
}
