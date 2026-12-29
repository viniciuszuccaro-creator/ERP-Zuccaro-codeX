import React from "react";
import { useQuery } from "@tanstack/react-query";
import { isHttpBackendMode } from "@/api/base44Client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { selectScopedConfigRecord } from "@/components/lib/configPersistPolicy";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { loadScopedConfiguracaoSistema } from "@/components/lib/useToggleConfig";

const INDICADORES = [
  { label: "NF-e", chave: "integracao_nfe", secao: "Integrações" },
  { label: "Boleto/PIX", chave: "integracao_boletos", secao: "Integrações" },
  { label: "WhatsApp", chave: "integracao_whatsapp", secao: "Integrações" },
  { label: "Notificação de pedidos", chave: "notif_pedido_aprovado", secao: "Configurações" },
  { label: "IA Vendas", chave: "ia_preditiva_vendas", secao: "IA e Otimização" },
  { label: "IA Finanças", chave: "ia_anomalia_financeira", secao: "IA e Otimização" },
];

export default function AdminStatusBar() {
  const { empresaAtual, grupoAtual, estaNoGrupo } = useContextoVisual();
  const { hasPermission, isAdmin, user } = usePermissions();
  const empresaId = estaNoGrupo ? null : empresaAtual?.id;
  const grupoId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id;
  const contextoValido = Boolean(grupoId && (estaNoGrupo || empresaId));
  const indicadores = INDICADORES.filter(({ secao }) => isAdmin() || hasPermission("Sistema", secao, "visualizar"));

  const consulta = useQuery({
    queryKey: ["admin-status-bar", user?.id ?? null, grupoId, empresaId],
    queryFn: () => loadScopedConfiguracaoSistema({ empresaId, grupoId, limit: 200, includeGlobal: true, exigirConsultaCompleta: true }),
    enabled: contextoValido && indicadores.length > 0 && !isHttpBackendMode,
    refetchInterval: 60000,
  });

  if (!indicadores.length) return null;
  if (!contextoValido) return <p role="status">Selecione um grupo ou uma empresa para consultar as configurações.</p>;
  if (isHttpBackendMode) return <p className="text-sm text-slate-600" role="status">Indicadores de configuração ainda indisponíveis pela API.</p>;
  if (consulta.isError) return (
    <div className="flex flex-wrap items-center gap-3">
      <p role="alert">Não foi possível consultar os indicadores de configuração.</p>
      <Button type="button" variant="outline" disabled={consulta.isFetching} onClick={() => void consulta.refetch()}>
        Tentar novamente
      </Button>
    </div>
  );
  if (!consulta.data) return <p role="status">Carregando indicadores de configuração…</p>;

  return (
    <section className="flex flex-wrap items-center gap-2 rounded-lg border p-3" aria-label="Indicadores de configuração">
      {indicadores.map(({ label, chave }) => {
        const registro = selectScopedConfigRecord(consulta.data, chave, { empresaId, grupoId });
        const ativa = registro?.[chave]?.ativa ?? registro?.ativa;
        return (
          <Badge key={chave} variant={ativa === true ? "default" : "outline"}>
            {label} · {ativa === true ? "Habilitada na configuração" : ativa === false ? "Desabilitada na configuração" : "Sem confirmação"}
          </Badge>
        );
      })}
    </section>
  );
}
