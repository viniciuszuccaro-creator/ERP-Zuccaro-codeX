import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { sanitizeOnWrite } from "@/components/lib/sanitizeOnWrite";
import { toast } from "sonner";

function getTodaySaoPaulo() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

const DEFAULT_FORM = {
  tipo_despesa_id: "",
  tipo_despesa_nome: "",
  descricao: "",
  categoria: "",
  fornecedor_id: "",
  fornecedor_nome: "",
  conta_contabil_id: "",
  conta_contabil_nome: "",
  centro_resultado_id: "",
  centro_resultado_nome: "",
  valor_base: 0,
  ajuste_inflacao: false,
  indice_ajuste: "Nenhum",
  percentual_ajuste_anual: 0,
  periodicidade: "Mensal",
  dia_vencimento: 5,
  meses_aplicacao: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  data_inicio: getTodaySaoPaulo(),
  data_fim: "",
  forma_pagamento_id: "",
  forma_pagamento_nome: "",
  centro_custo_id: "",
  centro_custo_nome: "",
  gerar_automaticamente: true,
  antecedencia_dias: 5,
  notificar_criacao: true,
  usuarios_notificacao: [],
  rateio_automatico: false,
  empresas_rateio: [],
  ativa: true,
  empresa_id: "",
  origem: "empresa",
};

export const MESES_ANO = [
  { value: 1, label: "Janeiro" },
  { value: 2, label: "Fevereiro" },
  { value: 3, label: "Março" },
  { value: 4, label: "Abril" },
  { value: 5, label: "Maio" },
  { value: 6, label: "Junho" },
  { value: 7, label: "Julho" },
  { value: 8, label: "Agosto" },
  { value: 9, label: "Setembro" },
  { value: 10, label: "Outubro" },
  { value: 11, label: "Novembro" },
  { value: 12, label: "Dezembro" },
];

function normalizeText(value) {
  return String(value || "").trim().toLowerCase();
}

export default function useDespesaRecorrenteForm(config, onSubmit) {
  const [formData, setFormData] = useState(() => ({
    ...DEFAULT_FORM,
    ...(config || {}),
  }));

  useEffect(() => {
    if (config?.id) {
      setFormData({ ...DEFAULT_FORM, ...config });
    }
  }, [config?.id]);

  const { empresaAtual, grupoAtual, filterInContext, carimbarContexto } = useContextoVisual();
  const { canCreate, canEdit, isLoading: permLoading, user } = usePermissions();

  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  const userId = user?.id || null;

  const podeEditar = !permLoading && (
    config?.id
      ? canEdit("Financeiro", "DespesaRecorrente")
      : canCreate("Financeiro", "DespesaRecorrente")
  );

  const fornecedoresQ = useQuery({
    queryKey: ["despesa-recorrente", "fornecedores", userId, groupId, empresaId],
    queryFn: () => filterInContext("Fornecedor", {}, "nome_fantasia", 500),
    enabled: !!userId || !!groupId || !!empresaId,
  });

  const centrosCustoQ = useQuery({
    queryKey: ["despesa-recorrente", "centros-custo", userId, groupId, empresaId],
    queryFn: () => filterInContext("CentroCusto", {}, "nome", 500),
    enabled: !!userId || !!groupId || !!empresaId,
  });

  const formasPagamentoQ = useQuery({
    queryKey: ["despesa-recorrente", "formas-pagamento", userId, groupId, empresaId],
    queryFn: () => filterInContext("FormaPagamento", {}, "nome", 500),
    enabled: !!userId || !!groupId || !!empresaId,
  });

  const empresasQ = useQuery({
    queryKey: ["despesa-recorrente", "empresas", userId, groupId, empresaId],
    queryFn: () => filterInContext("Empresa", {}, "nome_fantasia", 500),
    enabled: !!userId || !!groupId || !!empresaId,
  });

  const tiposDespesaQ = useQuery({
    queryKey: ["despesa-recorrente", "tipos-despesa", userId, groupId, empresaId],
    queryFn: () =>
      filterInContext("TipoDespesa", { pode_ser_recorrente: true, ativo: true }, "nome", 500),
    enabled: !!userId || !!groupId || !!empresaId,
  });

  const planoContasQ = useQuery({
    queryKey: ["despesa-recorrente", "plano-contas", userId, groupId, empresaId],
    queryFn: () => filterInContext("PlanoDeContas", {}, "codigo", 500),
    enabled: !!userId || !!groupId || !!empresaId,
  });

  const centrosResultadoQ = useQuery({
    queryKey: ["despesa-recorrente", "centros-resultado", userId, groupId, empresaId],
    queryFn: () => filterInContext("CentroResultado", {}, "nome", 500),
    enabled: !!userId || !!groupId || !!empresaId,
  });

  const update = (patch) => setFormData((prev) => ({ ...prev, ...patch }));

  const validate = () => {
    if (!podeEditar) {
      toast.error("Sem permissão para salvar configuração de despesa recorrente.");
      return false;
    }
    if (!formData.tipo_despesa_id) {
      toast.error("Selecione um Tipo de Despesa.");
      return false;
    }
    if (!String(formData.descricao || "").trim()) {
      toast.error("Preencha a descrição da despesa.");
      return false;
    }
    if (!formData.valor_base || Number(formData.valor_base) <= 0) {
      toast.error("O valor base deve ser maior que zero.");
      return false;
    }
    if (!formData.periodicidade) {
      toast.error("Selecione a periodicidade da despesa.");
      return false;
    }
    if (!formData.empresa_id && formData.origem === "empresa" && !formData.rateio_automatico) {
      toast.error("Selecione a empresa para a despesa ou configure o rateio.");
      return false;
    }
    if (formData.rateio_automatico && (!Array.isArray(formData.empresas_rateio) || formData.empresas_rateio.length === 0)) {
      toast.error("Selecione ao menos uma empresa para o rateio.");
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (!validate()) return;

    const descricaoNorm = normalizeText(formData.descricao);
    try {
      const existentes = await filterInContext("ConfiguracaoDespesaRecorrente", {}, "descricao", 500);
      const duplicado = (existentes || []).find(
        (item) =>
          item?.id !== config?.id &&
          normalizeText(item?.descricao || item?.nome) === descricaoNorm &&
          (!formData.empresa_id || !item?.empresa_id || item.empresa_id === formData.empresa_id)
      );
      if (duplicado) {
        toast.error("Já existe uma despesa recorrente com esta descrição.");
        return;
      }

      const rawPayload = {
        ...formData,
        descricao: String(formData.descricao || "").trim(),
        nome: String(formData.descricao || formData.tipo_despesa_nome || "").trim(),
        valor_base: Math.max(0, Number(formData.valor_base) || 0),
        dia_vencimento: Math.min(31, Math.max(1, parseInt(formData.dia_vencimento, 10) || 1)),
        antecedencia_dias: Math.max(0, parseInt(formData.antecedencia_dias, 10) || 0),
        percentual_ajuste_anual: Math.max(0, Number(formData.percentual_ajuste_anual) || 0),
      };

      const stamped = carimbarContexto ? carimbarContexto(rawPayload) : rawPayload;
      const payload = sanitizeOnWrite(stamped);
      await onSubmit?.(payload);
    } catch (err) {
      toast.error(err?.message || "Erro ao salvar configuração de despesa recorrente.");
    }
  };

  return {
    formData,
    setFormData,
    update,
    handleSubmit,
    MESES_ANO,
    podeEditar,
    permLoading,
    fornecedores: fornecedoresQ.data || [],
    centrosCusto: centrosCustoQ.data || [],
    formasPagamento: formasPagamentoQ.data || [],
    empresas: empresasQ.data || [],
    tiposDespesa: tiposDespesaQ.data || [],
    planoContas: planoContasQ.data || [],
    centrosResultado: centrosResultadoQ.data || [],
  };
}
