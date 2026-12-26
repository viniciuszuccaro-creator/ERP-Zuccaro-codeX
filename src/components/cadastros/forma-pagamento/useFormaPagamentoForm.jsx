import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import { useUser } from '@/components/lib/UserContext';
import usePermissions from "@/components/lib/usePermissions";
import { sanitizeOnWrite } from '@/components/lib/sanitizeOnWrite';
import { toast } from 'sonner';

const TIPOS_PAGAMENTO = ['Dinheiro', 'PIX', 'Boleto', 'Cartão Crédito', 'Cartão Débito', 'Transferência', 'Cheque', 'Crédito em Conta', 'Fidelidade/Cashback', 'Outro'];
const ICONES = [{ icon: '💵', label: 'Dinheiro' }, { icon: '⚡', label: 'PIX' }, { icon: '📄', label: 'Boleto' }, { icon: '💳', label: 'Cartão' }, { icon: '🏦', label: 'Banco' }, { icon: '📝', label: 'Cheque' }, { icon: '🎁', label: 'Crédito' }, { icon: '🏆', label: 'Fidelidade' }];

export { TIPOS_PAGAMENTO, ICONES };

const gerarConfiguracaoParcelas = (maxParcelas) => {
  const config = [];
  for (let i = 1; i <= maxParcelas; i++) config.push({ numero_parcela: i, dias_vencimento: 30 * i, taxa_percentual: i === 1 ? 0 : 1.99 });
  return config;
};

/**
 * Hook extraído de FormaPagamentoFormCompleto.jsx
 * Encapsula estado, queries, handlers de forma de pagamento.
 */
export default function useFormaPagamentoForm({ formaPagamento, item, data, onSubmit, onSave, onClose }) {
  const formaPagamentoNorm = formaPagamento || item || data;
  const [abaAtiva, setAbaAtiva] = useState('geral');
  const { empresaAtual, grupoAtual, contexto, filterInContext } = useContextoVisual();
  const contextoAtual = contexto;
  const { user } = useUser();
  const { hasPermission, isLoading: permissionsLoading } = usePermissions();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || formaPagamentoNorm?.group_id || null;
  const empresaIdAtiva = empresaAtual?.id || formaPagamentoNorm?.empresa_id || null;
  const contextKey = `${contexto || 'empresa'}:${groupId || 'none'}:${empresaIdAtiva || 'none'}`;
  const contextoValido = Boolean(empresaIdAtiva || groupId);
  const podeCriar = !permissionsLoading && (hasPermission?.("Cadastros.FormaPagamento.criar") || hasPermission?.("Financeiro.FormaPagamento.criar"));
  const podeEditar = !permissionsLoading && (hasPermission?.("Cadastros.FormaPagamento.editar") || hasPermission?.("Financeiro.FormaPagamento.editar"));
  const podeSalvar = formaPagamentoNorm?.id ? podeEditar : podeCriar;

  const { data: bancos = [] } = useQuery({
    queryKey: ['Banco', contextKey, user?.id],
    queryFn: () => filterInContext('Banco', {}, 'nome_banco', 200),
    enabled: contextoValido,
  });

  const { data: gateways = [] } = useQuery({
    queryKey: ['GatewayPagamento', contextKey, user?.id],
    queryFn: () => filterInContext('GatewayPagamento', { ativo: true }, 'nome', 200),
    enabled: contextoValido,
  });

  const buildInitialFormData = () => ({
    group_id: groupId || undefined,
    empresa_id: contexto !== 'grupo' ? (empresaAtual?.id || undefined) : undefined,
    codigo: '', descricao: '', tipo: 'Dinheiro', ativa: true,
    aceita_desconto: true, percentual_desconto_padrao: 0, aplicar_acrescimo: false, percentual_acrescimo_padrao: 0,
    prazo_compensacao_dias: 0, gerar_cobranca_online: false, integracao_obrigatoria: false,
    permite_parcelamento: false, maximo_parcelas: 1, intervalo_parcelas_dias: 30, taxa_por_parcela: 0,
    configuracao_parcelas_cartao: [], icone: '💵', cor: '#10b981', ordem_exibicao: 0,
    disponivel_ecommerce: false, disponivel_pdv: true, observacoes: ''
  });

  const [formData, setFormData] = useState(() => formaPagamentoNorm ? { ...formaPagamentoNorm } : buildInitialFormData());

  const lastIdRef = useRef(formaPagamentoNorm?.id || null);
  useEffect(() => {
    const currentId = formaPagamentoNorm?.id || null;
    if (currentId !== lastIdRef.current) {
      lastIdRef.current = currentId;
      setFormData(formaPagamentoNorm ? { ...formaPagamentoNorm } : buildInitialFormData());
    }
  }, [formaPagamentoNorm?.id]);

  const handleMaxParcelasChange = (novoMax) => {
    setFormData({
      ...formData,
      maximo_parcelas: novoMax,
      configuracao_parcelas_cartao: formData.tipo === 'Cartão Crédito' ? gerarConfiguracaoParcelas(novoMax) : formData.configuracao_parcelas_cartao
    });
  };

  const atualizarParcelaIndividual = (numeroParcela, campo, valor) => {
    const novaConfig = [...(formData.configuracao_parcelas_cartao || [])];
    const index = novaConfig.findIndex(p => p.numero_parcela === numeroParcela);
    if (index >= 0) novaConfig[index] = { ...novaConfig[index], [campo]: parseFloat(valor) || 0 };
    setFormData({ ...formData, configuracao_parcelas_cartao: novaConfig });
  };

  const handleSubmit = async () => {
    if (!formData.codigo || !formData.descricao) { toast.error('Preencha código e descrição'); return; }
    if (!contextoValido) { toast.error('Selecione um grupo ou empresa antes de salvar.'); return; }
    if (!podeSalvar) { toast.error('Sem permissão para salvar forma de pagamento.'); return; }
    const payload = sanitizeOnWrite({
      ...formData,
      group_id: formData.group_id || groupId || undefined,
      empresa_id: formData.empresa_id || (contexto !== 'grupo' ? empresaAtual?.id : undefined)
    });
    if (onSubmit) onSubmit(payload);
    if (onSave) onSave();
    if (onClose) onClose();
  };

  return {
    formaPagamentoNorm, formData, setFormData, abaAtiva, setAbaAtiva,
    contextoValido, podeSalvar, bancos, gateways, groupId, contextoAtual,
    gerarConfiguracaoParcelas, handleMaxParcelasChange, atualizarParcelaIndividual, handleSubmit
  };
}
