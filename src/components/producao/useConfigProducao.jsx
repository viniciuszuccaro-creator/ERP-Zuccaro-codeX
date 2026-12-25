import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { sanitizeOnWrite } from "@/components/lib/sanitizeOnWrite";
import { useUser } from "@/components/lib/UserContext";
import usePermissions from "@/components/lib/usePermissions";

const DEFAULT_FORM = {
  perda_aco_percentual: 5,
  perda_arame_percentual: 10,
  preco_aco_kg: 8.5,
  preco_arame_kg: 12.0,
  tempo_corte_por_barra: 2,
  tempo_dobra_por_barra: 3,
  tempo_armacao_por_peca: 15,
  bloqueado_edicao: false,
  gerar_op_ao_aprovar: false,
  gerar_op_ao_faturar: false,
  permitir_op_sem_pedido: true,
  modo_integracao_estoque: "reserva",
  permitir_baixa_maior_teorico: false,
  produto_arame_recozido_id: "",
  produto_sucata_id: "",
  exigir_bitola_cadastrada: true,
  bloquear_op_sem_estoque: false,
  gerar_etiqueta_automatica: false,
  prazo_padrao_op_dias: 7,
};

export default function useConfigProducao({ empresaId }) {
  const queryClient = useQueryClient();
  const { filterInContext, grupoAtual, empresaAtual, contexto, carimbarContexto } = useContextoVisual();
  const { user } = useUser();
  const { isAdmin: checkAdmin, hasPermission, isLoading: permissionsLoading } = usePermissions();
  const contextoKey = `${grupoAtual?.id || "sem-grupo"}-${empresaAtual?.id || "sem-empresa"}`;

  const isAdmin = !permissionsLoading && (checkAdmin() || user?.role === "admin");
  const podeEditar = !permissionsLoading && (isAdmin || hasPermission("Producao", null, "configurar") || hasPermission("Producao", null, "editar"));

  const { data: config } = useQuery({
    queryKey: ["configProducao", empresaId, grupoAtual?.id],
    queryFn: async () => {
      const configs = await base44.entities.ConfiguracaoProducao.filter({ empresa_id: empresaId });
      return configs[0] || null;
    },
    enabled: !!empresaId,
  });

  const { data: produtos = [] } = useQuery({
    queryKey: ["produtos-bitola", contextoKey],
    queryFn: async () => {
      const todos = await filterInContext("Produto", {}, "descricao", 999);
      return todos.filter((p) => p.eh_bitola && p.status === "Ativo");
    },
    enabled: !!contexto,
  });

  const [formData, setFormData] = useState({ ...DEFAULT_FORM, empresa_id: empresaId });

  useEffect(() => {
    if (config) {
      setFormData({ ...DEFAULT_FORM, ...config, empresa_id: empresaId });
    } else {
      setFormData((prev) => ({ ...prev, empresa_id: empresaId }));
    }
  }, [config, empresaId]);

  const saveMutation = useMutation({
    mutationFn: async (data) => {
      if (!podeEditar) throw new Error("Sem permissão para alterar configuração de produção.");
      const historico = [...(config?.historico_alteracoes || [])];
      Object.keys(data).forEach((campo) => {
        if (data[campo] !== config?.[campo] && campo !== "bloqueado_edicao" && campo !== "historico_alteracoes") {
          historico.push({
            data: new Date().toISOString(),
            usuario: user?.full_name || user?.email || "Sistema",
            campo,
            valor_anterior: config?.[campo],
            valor_novo: data[campo],
          });
        }
      });
      const stamped = carimbarContexto(
        sanitizeOnWrite({ ...data, chave: `config_producao_${empresaId}`, tipo: "Configuração Geral", historico_alteracoes: historico }),
        "empresa_id"
      );
      if (config?.id) return await base44.entities.ConfiguracaoProducao.update(config.id, stamped);
      return await base44.entities.ConfiguracaoProducao.create(stamped);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["configProducao", empresaId] });
    },
  });

  const toggleBloquear = useMutation({
    mutationFn: async (bloquear) => {
      if (!isAdmin) throw new Error("Apenas administradores podem bloquear/desbloquear.");
      const dados = {
        ...formData,
        bloqueado_edicao: bloquear,
        bloqueado_por: bloquear ? (user?.full_name || user?.email) : null,
        bloqueado_em: bloquear ? new Date().toISOString() : null,
      };
      const stamped = carimbarContexto(
        sanitizeOnWrite({ ...dados, chave: `config_producao_${empresaId}`, tipo: "Configuração Geral" }),
        "empresa_id"
      );
      if (config?.id) return await base44.entities.ConfiguracaoProducao.update(config.id, stamped);
      return await base44.entities.ConfiguracaoProducao.create(stamped);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["configProducao", empresaId] });
    },
  });

  const isDisabled = !podeEditar || (config?.bloqueado_edicao && !isAdmin);

  return { user, isAdmin, config, produtos, formData, setFormData, saveMutation, toggleBloquear, isDisabled };
}
