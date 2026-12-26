import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { useUser } from "@/components/lib/UserContext";
import { sanitizeOnWrite } from "@/components/lib/sanitizeOnWrite";
import { toast } from "sonner";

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
  data_inicio: new Date().toISOString().split('T')[0],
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
  origem: "empresa"
};

export const MESES_ANO = [
  { value: 1, label: "Janeiro" }, { value: 2, label: "Fevereiro" },
  { value: 3, label: "Março" }, { value: 4, label: "Abril" },
  { value: 5, label: "Maio" }, { value: 6, label: "Junho" },
  { value: 7, label: "Julho" }, { value: 8, label: "Agosto" },
  { value: 9, label: "Setembro" }, { value: 10, label: "Outubro" },
  { value: 11, label: "Novembro" }, { value: 12, label: "Dezembro" }
];

export default function useDespesaRecorrenteForm(config, onSubmit) {
  const [formData, setFormData] = useState(config || DEFAULT_FORM);
  const { empresaAtual, grupoAtual, filterInContext, contextoKey } = useContextoVisual();
  const { user } = useUser();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const contextoValido = Boolean(empresaAtual?.id || groupId);

  const fornecedoresQ = useQuery({
    queryKey: ['Fornecedor', contextoKey, user?.id, 'despesa-recorrente'],
    queryFn: () => filterInContext('Fornecedor', {}, 'nome_fantasia', 999),
    enabled: contextoValido,
  });
  const centrosCustoQ = useQuery({
    queryKey: ['CentroCusto', contextoKey, user?.id, 'despesa-recorrente'],
    queryFn: () => filterInContext('CentroCusto', {}, 'nome', 999),
    enabled: contextoValido,
  });
  const formasPagamentoQ = useQuery({
    queryKey: ['FormaPagamento', contextoKey, user?.id, 'despesa-recorrente'],
    queryFn: () => filterInContext('FormaPagamento', {}, 'nome', 999),
    enabled: contextoValido,
  });
  const empresasQ = useQuery({
    queryKey: ['Empresa', contextoKey, user?.id, 'despesa-recorrente'],
    queryFn: () => filterInContext('Empresa', {}, 'nome_fantasia', 999),
    enabled: contextoValido,
  });
  const tiposDespesaQ = useQuery({
    queryKey: ['TipoDespesa', contextoKey, user?.id, 'despesa-recorrente'],
    queryFn: () => filterInContext('TipoDespesa', { pode_ser_recorrente: true, ativo: true }, 'nome', 999),
    enabled: contextoValido,
  });
  const planoContasQ = useQuery({
    queryKey: ['PlanoDeContas', contextoKey, user?.id, 'despesa-recorrente'],
    queryFn: () => filterInContext('PlanoDeContas', {}, 'codigo', 999),
    enabled: contextoValido,
  });
  const centrosResultadoQ = useQuery({
    queryKey: ['CentroResultado', contextoKey, user?.id, 'despesa-recorrente'],
    queryFn: () => filterInContext('CentroResultado', {}, 'nome', 999),
    enabled: contextoValido,
  });

  const update = (patch) => setFormData(prev => ({ ...prev, ...patch }));

  const validate = () => {
    if (!formData.tipo_despesa_id) { toast.error("Selecione um Tipo de Despesa."); return false; }
    if (!formData.descricao) { toast.error("Preencha a descrição da despesa."); return false; }
    if (!formData.valor_base || formData.valor_base <= 0) { toast.error("O valor base deve ser maior que zero."); return false; }
    if (!formData.periodicidade) { toast.error("Selecione a periodicidade da despesa."); return false; }
    if (!formData.empresa_id && formData.origem === 'empresa' && !formData.rateio_automatico) { toast.error("Selecione a empresa para a despesa ou configure o rateio."); return false; }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    const payload = sanitizeOnWrite({
      ...formData,
      nome: formData.descricao || formData.tipo_despesa_nome || '',
      ...(groupId && !formData.group_id ? { group_id: groupId } : {}),
    });
    if (base44.entities?.ConfiguracaoDespesaRecorrente?.filter && payload.nome) {
      const scopeFilter = groupId ? { group_id: groupId } : (empresaAtual?.id ? { empresa_id: empresaAtual.id } : {});
      const existing = await base44.entities.ConfiguracaoDespesaRecorrente.filter({ ...scopeFilter, nome: payload.nome }, 'created_date', 10);
      const list = Array.isArray(existing) ? existing : existing?.items || [];
      if (list.some(row => row.id !== config?.id)) {
        toast.error(`Já existe uma despesa recorrente com o nome "${payload.nome}".`);
        return;
      }
    }
    try {
      await onSubmit?.(payload);
    } catch (err) {
      toast.error(err?.message || 'Erro ao salvar configuração de despesa recorrente.');
    }
  };

  return {
    formData, setFormData, update, handleSubmit, MESES_ANO,
    fornecedores: fornecedoresQ.data || [],
    centrosCusto: centrosCustoQ.data || [],
    formasPagamento: formasPagamentoQ.data || [],
    empresas: empresasQ.data || [],
    tiposDespesa: tiposDespesaQ.data || [],
    planoContas: planoContasQ.data || [],
    centrosResultado: centrosResultadoQ.data || [],
  };
}
