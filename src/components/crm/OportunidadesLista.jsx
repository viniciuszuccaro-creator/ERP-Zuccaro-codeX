import React, { useMemo, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Plus, Target, ArrowRightLeft } from "lucide-react";
import { toast } from "sonner";
import { useWindow } from "@/components/lib/useWindow";
import useContextoVisual from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import OportunidadeForm from "@/components/crm/OportunidadeForm";
import ConverterOportunidade from "@/components/crm/ConverterOportunidade";
import {
  buildDocumentoFromOportunidade,
  oportunidadeAberta,
  stampOportunidadeConvertida,
} from "@/components/lib/crmOportunidadePolicy";

export default function OportunidadesLista({ oportunidades = [], windowMode = false }) {
  const queryClient = useQueryClient();
  const { openWindow } = useWindow();
  const { hasPermission } = usePermissions();
  const permissionRef = useRef(hasPermission);
  permissionRef.current = hasPermission;
  const canWrite = (action) => permissionRef.current("CRM", null, action)
    || permissionRef.current("CRM", "Oportunidade", action);
  const assertWrite = (action, completed = false) => {
    if (!canWrite(action)) throw new Error(completed
      ? "Permissão alterada durante a gravação. Ela pode ter sido concluída; consulte o registro antes de tentar novamente."
      : "Sem permissão para salvar oportunidade.");
  };
  const { createInContext, updateInContext, empresaAtual } = useContextoVisual();
  const [busca, setBusca] = useState("");
  const [convertendo, setConvertendo] = useState(null);

  const canCreate = canWrite("criar");
  const canEdit = canWrite("editar");
  const canConvert = hasPermission("CRM", "Oportunidade", "converter")
    || hasPermission("CRM", "Oportunidade", "aprovar")
    || canEdit;

  const lista = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return oportunidades;
    return oportunidades.filter((item) => (
      String(item.titulo || "").toLowerCase().includes(termo)
      || String(item.cliente_nome || "").toLowerCase().includes(termo)
      || String(item.codigo_oportunidade || "").toLowerCase().includes(termo)
      || String(item.etapa || "").toLowerCase().includes(termo)
    ));
  }, [oportunidades, busca]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["oportunidades"] });
  };

  const createMutation = useMutation({
    mutationFn: async (/** @type {unknown} */ data) => {
      assertWrite("criar");
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Dados da oportunidade invalidos.');
      const result = await createInContext("Oportunidade", {
        ...data,
        quantidade_interacoes: 0,
        dias_sem_contato: 0,
      });
      assertWrite("criar", true);
      return result;
    },
    onSuccess: () => {
      invalidate();
      toast.success("Oportunidade salva");
    },
    onError: (error) => toast.error(error?.message || "Falha ao salvar oportunidade"),
  });

  const convertMutation = useMutation({
    mutationFn: async (/** @type {{oportunidade: Parameters<typeof buildDocumentoFromOportunidade>[0] & {id: string}, tipo: string}} */ { oportunidade, tipo }) => {
      if (!canConvert) throw new Error("Sem permissao para converter oportunidade.");
      const documento = await createInContext(
        "Pedido",
        buildDocumentoFromOportunidade(oportunidade, tipo, empresaAtual?.id || oportunidade.empresa_id),
      );
      await updateInContext(
        "Oportunidade",
        oportunidade.id,
        stampOportunidadeConvertida(oportunidade, documento, tipo),
      );
      return documento;
    },
    onSuccess: (_doc, vars) => {
      invalidate();
      setConvertendo(null);
      toast.success(vars.tipo === "pedido" ? "Pedido gerado a partir da oportunidade" : "Orçamento gerado a partir da oportunidade");
    },
    onError: (error) => toast.error(error?.message || "Falha na conversão"),
  });

  const abrirForm = (oportunidade = null) => {
    openWindow(
      OportunidadeForm,
      {
        oportunidade,
        windowMode: true,
        onSubmit: async (data) => {
          if (oportunidade?.id) {
            assertWrite("editar");
            await updateInContext("Oportunidade", oportunidade.id, data);
            assertWrite("editar", true);
            invalidate();
            toast.success("Oportunidade atualizada");
            return;
          }
          await createMutation.mutateAsync(data);
        },
      },
      {
        title: oportunidade?.id ? "Editar Oportunidade" : "Nova Oportunidade",
        width: 1000,
        height: 700,
        uniqueKey: `crm-oportunidade-${oportunidade?.id || "nova"}`,
      },
    );
  };

  return (
    <div className={`space-y-4 p-4 ${windowMode ? "h-full overflow-auto" : ""}`}>
      <div className="flex flex-wrap items-center gap-2 justify-between">
        <div className="flex items-center gap-2">
          <Target className="w-5 h-5 text-indigo-600" />
          <h3 className="font-semibold text-lg">Oportunidades</h3>
          <Badge variant="secondary">{lista.length}</Badge>
        </div>
        <div className="flex items-center gap-2">
          <Input
            type="search"
            autoComplete="off"
            spellCheck={false}
            aria-label="Buscar oportunidades por título, cliente ou código"
            className="w-64"
            placeholder="Buscar título, cliente ou código…"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            data-action="crm-oportunidades-busca"
          />
          {canCreate && (
            <Button size="sm" onClick={() => abrirForm()}>
              <Plus className="w-4 h-4 mr-1" /> Nova
            </Button>
          )}
        </div>
      </div>

      <div className="border rounded-lg divide-y bg-white">
        {lista.length === 0 && (
          <p className="p-6 text-sm text-slate-500" role="status" aria-live="polite">Nenhuma oportunidade no contexto atual.</p>
        )}
        {lista.map((item) => (
          <div key={item.id} className="p-3 flex flex-wrap items-center gap-3 justify-between hover:bg-slate-50">
            <div className="min-w-0">
              <p className="font-medium truncate">{item.titulo}</p>
              <p className="text-sm text-slate-600 truncate">
                {item.codigo_oportunidade ? `${item.codigo_oportunidade} · ` : ""}
                {item.cliente_nome || "Sem cliente"} · {item.etapa || item.etapa_funil || "—"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge>{item.status || "Aberto"}</Badge>
              <span className="text-sm font-semibold text-green-700">
                R$ {(Number(item.valor_estimado) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </span>
              {canEdit && (
                <Button size="sm" variant="outline" onClick={() => abrirForm(item)}>
                  Abrir
                </Button>
              )}
          {canConvert && oportunidadeAberta(item) && (
            <Button size="sm" variant="secondary" onClick={() => setConvertendo(item)}>
              <ArrowRightLeft className="w-4 h-4 mr-1" /> Converter
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      <ConverterOportunidade
        open={Boolean(convertendo)}
        oportunidade={convertendo}
        onClose={() => setConvertendo(null)}
        onConverter={(oportunidade, tipo) => convertMutation.mutateAsync({ oportunidade, tipo })}
      />
    </div>
  );
}
