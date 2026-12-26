import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';
import { toast } from 'sonner';

export const FORMATOS_DISPONIVEIS = [
  { id: 'reto', label: 'Reto', medidas: ['A'] },
  { id: 'L', label: 'L (1 dobra)', medidas: ['A', 'B'] },
  { id: 'U', label: 'U (2 dobras)', medidas: ['A', 'B', 'C'] },
  { id: 'Z', label: 'Z (3 dobras)', medidas: ['A', 'B', 'C', 'D'] },
  { id: 'gancho', label: 'Gancho', medidas: ['A', 'B', 'C'] },
  { id: 'estribo', label: 'Estribo', medidas: ['A', 'B'] },
];

export const ETAPAS_OBRA = [
  { id: 'fundacao', nome: 'Fundação' },
  { id: 'estrutura', nome: 'Estrutura' },
  { id: 'cobertura', nome: 'Cobertura' },
  { id: 'acabamento', nome: 'Acabamento' },
];

const EXTENSOES_IA = ['.pdf', '.dwg', '.dxf'];
const MAX_ARQUIVO_IA_BYTES = 25 * 1024 * 1024;

export function calcularPesoPosicao(posicao, bitolas = []) {
  if (!posicao || typeof posicao !== 'object') return 0;
  const listaBitolas = Array.isArray(bitolas) ? bitolas : [];
  const diametro = Number(posicao.bitola);
  const bitola = Number.isFinite(diametro)
    ? listaBitolas.find((b) => Number(b?.bitola_diametro_mm) === diametro)
    : null;
  const pesoMetroRaw = Number(bitola?.peso_teorico_kg_m);
  const pesoMetro = Number.isFinite(pesoMetroRaw) && pesoMetroRaw > 0 ? pesoMetroRaw : 1.0;

  const medidas = posicao.medidas && typeof posicao.medidas === 'object' ? posicao.medidas : {};
  const comprimentoCm = Object.values(medidas).reduce((sum, val) => {
    const n = Number(val);
    return sum + (Number.isFinite(n) && n > 0 ? n : 0);
  }, 0);

  const qtdRaw = Number(posicao.quantidade);
  const qtd = Number.isFinite(qtdRaw) && qtdRaw >= 1 ? qtdRaw : 1;
  const pesoBruto = (comprimentoCm / 100) * pesoMetro * qtd;
  return Math.round(pesoBruto * 100) / 100;
}

export function posicaoTemBloqueioRemocao(pos) {
  const fat = Number(pos?.quantidade_faturada);
  return Boolean(pos?.produzido) || (Number.isFinite(fat) && fat > 0);
}

export function consolidarPosicoesPorEtapa(itens = []) {
  const lista = Array.isArray(itens) ? itens : [];
  const itensComEtapa = lista.filter((p) => p?.etapa_obra_id);
  const etapas = {};
  for (const pos of itensComEtapa) {
    const etapaId = pos.etapa_obra_id;
    if (!etapas[etapaId]) {
      etapas[etapaId] = {
        etapa_obra_id: etapaId,
        etapa_obra_nome: pos.etapa_obra_nome || '',
        posicoes: [],
        peso_total_centi: 0,
      };
    }
    etapas[etapaId].posicoes.push(pos);
    const peso = Number(pos.peso_kg);
    if (Number.isFinite(peso) && peso > 0) {
      etapas[etapaId].peso_total_centi += Math.round(peso * 100);
    }
  }
  return Object.values(etapas).map(({ peso_total_centi, ...rest }) => ({
    ...rest,
    peso_total_kg: peso_total_centi / 100,
  }));
}

export default function useCorteDobraIA(formData, setFormData, empresaIdProp) {
  const { empresaAtual, grupoAtual, filterInContext } = useContextoVisual();
  const { canEdit, isLoading: loadingPerms } = usePermissions();

  const empresaId = empresaIdProp || formData?.empresa_id || empresaAtual?.id || null;
  const groupId = formData?.group_id || grupoAtual?.id || null;
  const podeEditar = !loadingPerms && Boolean(canEdit('Comercial'));

  const [posicaoSelecionada, setPosicaoSelecionada] = useState(null);
  const [editando, setEditando] = useState(null);
  const [processandoIA, setProcessandoIA] = useState(false);
  const [previewPosicoes, setPreviewPosicoes] = useState(null);

  const { data: bitolas = [] } = useQuery({
    queryKey: ['corte-dobra-bitolas', groupId, empresaId],
    queryFn: () => filterInContext('Produto', { eh_bitola: true, status: 'Ativo' }, '-descricao', 200),
    enabled: Boolean(empresaId || groupId),
  });

  const handleUploadIA = async (event) => {
    if (!podeEditar) {
      toast.error('Sem permissão para importar projetos no Comercial');
      return;
    }
    const file = event?.target?.files?.[0];
    if (!file) return;

    const nomeLower = String(file.name || '').toLowerCase();
    if (!EXTENSOES_IA.some((ext) => nomeLower.endsWith(ext))) {
      toast.error('Formato inválido. Envie PDF, DWG ou DXF.');
      return;
    }
    if (typeof file.size === 'number' && file.size > MAX_ARQUIVO_IA_BYTES) {
      toast.error('Arquivo excede o limite de 25 MB.');
      return;
    }

    setProcessandoIA(true);
    toast.success('Processando arquivo com IA...');
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      const resultado = await base44.integrations.Core.InvokeLLM({
        prompt: 'Analise este projeto de estrutura metálica e extraia TODAS as posições de corte e dobra. Para cada posição, retorne: codigo, bitola (mm), formato (reto, L, U, Z, gancho, estribo), quantidade, etapa (fundacao, estrutura, cobertura), medidas (A,B,C,D em cm).',
        file_urls: [file_url],
        response_json_schema: {
          type: 'object',
          properties: {
            posicoes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  codigo: { type: 'string' },
                  bitola: { type: 'string' },
                  formato: { type: 'string' },
                  quantidade: { type: 'number' },
                  etapa: { type: 'string' },
                  medidas: {
                    type: 'object',
                    properties: {
                      A: { type: 'number' },
                      B: { type: 'number' },
                      C: { type: 'number' },
                      D: { type: 'number' },
                    },
                  },
                },
              },
            },
            confianca: { type: 'number' },
            observacoes: { type: 'string' },
          },
        },
      });

      if (Array.isArray(resultado?.posicoes) && resultado.posicoes.length > 0) {
        const confianca = Number.isFinite(Number(resultado.confianca)) ? Number(resultado.confianca) : 85;
        const posicoesComPeso = resultado.posicoes.map((pos) => ({
          ...pos,
          peso_kg: calcularPesoPosicao(pos, bitolas),
          origem_ia: true,
          confianca_ia: confianca,
          etapa_obra_id: pos.etapa || '',
          etapa_obra_nome: ETAPAS_OBRA.find((e) => e.id === pos.etapa)?.nome || '',
        }));
        setPreviewPosicoes({
          posicoes: posicoesComPeso,
          arquivo_nome: file.name,
          arquivo_url: file_url,
          confianca,
          observacoes: resultado.observacoes || '',
        });
        toast.info(`IA detectou ${posicoesComPeso.length} posição(ões) — confirme para gravar`);
      } else {
        toast.error('Nenhuma posição foi detectada pela IA');
      }
    } catch (error) {
      toast.error(error?.message ? `Erro ao processar arquivo: ${error.message}` : 'Erro ao processar arquivo');
    } finally {
      setProcessandoIA(false);
    }
  };

  const adicionarManual = () => {
    if (!podeEditar) {
      toast.error('Sem permissão para adicionar posições');
      return;
    }
    setEditando({
      codigo: `N${(formData?.itens_corte_dobra || []).length + 1}`,
      bitola: '',
      formato: 'reto',
      quantidade: 1,
      medidas: { A: 0 },
      etapa_obra_id: '',
      etapa_obra_nome: '',
      origem_ia: false,
      ponto: '',
      pavimento: '',
      posicao: '',
      revisao: 1,
      data_prevista: '',
      produzido: false,
      quantidade_faturada: 0,
    });
  };

  const salvarPosicao = () => {
    if (!podeEditar) {
      toast.error('Sem permissão para salvar posições');
      return;
    }
    const qtd = Number(editando?.quantidade);
    if (!editando?.bitola || !Number.isSafeInteger(qtd) || qtd < 1) {
      toast.error('Preencha bitola e quantidade válida');
      return;
    }
    const pesoCalculado = calcularPesoPosicao(editando, bitolas);
    const qrCode = `CD-${editando.codigo || Date.now().toString(36)}-${Date.now().toString(36).toUpperCase()}`;
    const memoriaCalculo = `Peso = ${pesoCalculado.toFixed(2)} kg (comprimento × peso teórico/m × quantidade)`;
    const posicaoFinal = {
      ...editando,
      peso_kg: pesoCalculado,
      qr_code: editando.qr_code || qrCode,
      memoria_calculo: memoriaCalculo,
    };
    if (editando.index !== undefined) {
      const novasPos = [...(formData?.itens_corte_dobra || [])];
      novasPos[editando.index] = posicaoFinal;
      setFormData?.((prev) => ({ ...prev, itens_corte_dobra: novasPos }));
    } else {
      setFormData?.((prev) => ({
        ...prev,
        itens_corte_dobra: [...(prev?.itens_corte_dobra || []), posicaoFinal],
      }));
    }
    setEditando(null);
    toast.success('Posição salva');
  };

  const removerPosicao = (index) => {
    if (!podeEditar) {
      toast.error('Sem permissão para remover posições');
      return;
    }
    const pos = formData?.itens_corte_dobra?.[index];
    if (posicaoTemBloqueioRemocao(pos)) {
      toast.error('Posição já produzida/faturada — não pode ser removida. Use estorno autorizado.');
      return;
    }
    setFormData?.((prev) => ({
      ...prev,
      itens_corte_dobra: (prev?.itens_corte_dobra || []).filter((_, i) => i !== index),
    }));
    toast.success('Posição removida');
  };

  const consolidarPorEtapa = () => {
    const resumo = consolidarPosicoesPorEtapa(formData?.itens_corte_dobra || []);
    if (resumo.length === 0) {
      toast.error('Nenhuma posição possui etapa de obra definida');
      return [];
    }
    toast.success(`Consolidado em ${resumo.length} etapa(s) de obra`);
    return resumo;
  };

  const confirmarImportacaoIA = () => {
    if (!podeEditar) {
      toast.error('Sem permissão para confirmar importação');
      return;
    }
    if (!previewPosicoes) return;
    setFormData?.((prev) => ({
      ...prev,
      itens_corte_dobra: [...(prev?.itens_corte_dobra || []), ...previewPosicoes.posicoes],
      projetos_ia: [
        ...(prev?.projetos_ia || []),
        {
          arquivo_url: previewPosicoes.arquivo_url,
          arquivo_nome: previewPosicoes.arquivo_nome,
          tipo_arquivo: String(previewPosicoes.arquivo_nome || '').toLowerCase().endsWith('.pdf') ? 'PDF' : 'DWG',
          processado_ia: true,
          data_processamento: new Date().toISOString(),
          pecas_detectadas: previewPosicoes.posicoes.length,
          confianca_media: previewPosicoes.confianca,
        },
      ],
    }));
    toast.success(`${previewPosicoes.posicoes.length} posição(ões) confirmada(s) e gravada(s)!`);
    setPreviewPosicoes(null);
  };

  const cancelarImportacaoIA = () => {
    setPreviewPosicoes(null);
    toast.info('Importação IA cancelada');
  };

  const formatoSelecionado = FORMATOS_DISPONIVEIS.find((f) => f.id === editando?.formato);

  return {
    bitolas,
    podeEditar,
    posicaoSelecionada,
    setPosicaoSelecionada,
    editando,
    setEditando,
    processandoIA,
    previewPosicoes,
    handleUploadIA,
    adicionarManual,
    salvarPosicao,
    removerPosicao,
    consolidarPorEtapa,
    confirmarImportacaoIA,
    cancelarImportacaoIA,
    formatoSelecionado,
  };
}
