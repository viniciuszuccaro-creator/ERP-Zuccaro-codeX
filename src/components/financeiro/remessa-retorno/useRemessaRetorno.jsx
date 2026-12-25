import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useUser } from '@/components/lib/UserContext';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';
import { toast } from 'sonner';

const EXTENSOES_RETORNO = ['.ret', '.txt', '.rem', '.cnab'];
const MAX_RETORNO_BYTES = 10 * 1024 * 1024;

export function calcularValorTotalTitulos(titulos = []) {
  const lista = Array.isArray(titulos) ? titulos : [];
  let cents = 0;
  for (const t of lista) {
    const val = Number(t?.valor);
    if (Number.isFinite(val) && val > 0) {
      cents += Math.round(val * 100);
    }
  }
  return cents / 100;
}

export function parseLinhaRetornoCNAB(linha) {
  const partes = String(linha ?? '').split('|');
  const nossoNumero = String(partes[0] ?? '').replace('REG:', '').trim();
  const codigoOcorrencia = String(partes[1] ?? '').replace('OCR:', '').trim() || '06';
  const valorRaw = String(partes[2] ?? '').replace('VALOR:', '').trim().replace(',', '.');
  const valorNum = Number(valorRaw);
  const valorPago = Number.isFinite(valorNum) && valorNum > 0 ? Math.round(valorNum * 100) / 100 : 0;
  const dataPagamento = String(partes[3] ?? '').replace('DATA:', '').trim();
  return { nossoNumero, codigoOcorrencia, valorPago, dataPagamento };
}

export function validarArquivoRetornoCNAB(file) {
  if (!file || typeof file.name !== 'string') {
    return { valido: false, erro: 'Arquivo de retorno inválido.' };
  }
  const lower = file.name.toLowerCase();
  if (!EXTENSOES_RETORNO.some((ext) => lower.endsWith(ext))) {
    return { valido: false, erro: 'Formato inválido. Envie .RET, .TXT, .REM ou .CNAB.' };
  }
  if (typeof file.size === 'number' && file.size > MAX_RETORNO_BYTES) {
    return { valido: false, erro: 'Arquivo excede o limite de 10 MB.' };
  }
  return { valido: true, erro: null };
}

/**
 * Gerenciamento de Remessa/Retorno CNAB com RBAC fail-closed,
 * multiempresa explícito e cálculo em centavos inteiros.
 */
export default function useRemessaRetorno() {
  const queryClient = useQueryClient();
  const { user } = useUser();
  const { empresaAtual, grupoAtual, filterInContext, createInContext, updateInContext } = useContextoVisual();
  const { canCreate, canEdit, hasPermission, isLoading: loadingPerms } = usePermissions();

  const empresaId = empresaAtual?.id || null;
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const contextoValido = Boolean(empresaId || groupId);

  const auditRemessa = async (acao, descricao, dadosNovos = {}) => {
    try {
      await base44.entities.AuditLog.create({
        acao,
        modulo: 'Financeiro',
        entidade: 'ArquivoRemessaRetorno',
        descricao,
        data_hora: new Date().toISOString(),
        group_id: groupId,
        grupo_id: groupId,
        empresa_id: empresaId,
        usuario: user?.full_name || user?.email || 'Sistema',
        usuario_id: user?.id || null,
        tipo_auditoria: 'operacional',
        sucesso: true,
        dados_novos: dadosNovos,
      });
    } catch (e) {
      console.error('[RemessaRetorno] Falha ao auditar:', e?.message || e);
    }
  };

  const podeGerarRemessa =
    !loadingPerms &&
    Boolean(
      canCreate('Financeiro', 'Remessa Retorno') ||
        canCreate('Financeiro', 'Remessa') ||
        hasPermission('Financeiro', null, 'gerenciar')
    );

  const podeProcessarRetorno =
    !loadingPerms &&
    Boolean(
      canEdit('Financeiro', 'Remessa Retorno') ||
        canEdit('Financeiro', 'Contas a Receber') ||
        hasPermission('Financeiro', null, 'baixar')
    );

  const [titulosSelecionados, setTitulosSelecionados] = useState([]);
  const [bancoSelecionado, setBancoSelecionado] = useState('');
  const [dialogRemessa, setDialogRemessa] = useState(false);
  const [processandoRetorno, setProcessandoRetorno] = useState(false);

  const { data: bancos = [] } = useQuery({
    queryKey: ['bancos-remessa', groupId, empresaId],
    queryFn: () => filterInContext('Banco', {}, 'nome', 100),
    enabled: contextoValido,
  });

  const { data: contasReceber = [] } = useQuery({
    queryKey: ['contasReceber', groupId, empresaId],
    queryFn: () => filterInContext('ContaReceber', {}, '-data_vencimento', 500),
    enabled: contextoValido,
  });

  const { data: arquivos = [] } = useQuery({
    queryKey: ['arquivos-remessa-retorno', groupId, empresaId],
    queryFn: () => filterInContext('ArquivoRemessaRetorno', {}, '-created_date', 200),
    enabled: contextoValido,
  });

  const titulosAptosRemessa = contasReceber.filter(
    (c) => (c.status === 'Pendente' || c.status === 'Atrasado') && !c.arquivo_remessa_id && c.forma_cobranca === 'Boleto'
  );

  const titulosSelecionadosData = contasReceber.filter((c) => titulosSelecionados.includes(c.id));
  const valorTotalSelecionado = calcularValorTotalTitulos(titulosSelecionadosData);

  const gerarRemessaMutation = useMutation({
    mutationFn: async ({ bancoId, titulosIds }) => {
      if (!contextoValido || !podeGerarRemessa) {
        throw new Error('Sem contexto ou permissão para gerar remessa.');
      }
      if (!groupId) {
        throw new Error('Contexto de grupo/empresa obrigatório.');
      }
      const banco = bancos.find((b) => b.id === bancoId);
      if (!banco) {
        throw new Error('Selecione um banco válido para gerar a remessa.');
      }
      const titulos = contasReceber.filter((c) => Array.isArray(titulosIds) && titulosIds.includes(c.id));
      if (!titulos.length) {
        throw new Error('Selecione ao menos um título.');
      }

      const numeroArquivo = arquivos.filter((a) => a.tipo_arquivo === 'Remessa').length + 1;
      const baseTs = Date.now();
      const nos = titulos.map((t, idx) => ({
        titulo: t,
        nossoNumero: String(baseTs + idx).substring(0, 10),
      }));
      const conteudoCNAB = nos
        .map(({ titulo: t, nossoNumero }) => `REG:${nossoNumero}|CLIENTE:${t.cliente}|VALOR:${t.valor}|VENC:${t.data_vencimento}`)
        .join('\n');

      const arquivo = await createInContext('ArquivoRemessaRetorno', {
        ...(titulos[0].empresa_id ? { empresa_id: titulos[0].empresa_id } : {}),
        group_id: groupId,
        banco_id: bancoId,
        banco_codigo: banco.codigo,
        banco_nome: banco.nome,
        tipo_arquivo: 'Remessa',
        numero_arquivo: numeroArquivo,
        data_geracao: new Date().toISOString(),
        layout_cnab: 'CNAB400',
        quantidade_titulos: titulos.length,
        valor_total: calcularValorTotalTitulos(titulos),
        arquivo_nome: `REM${banco.codigo}_${numeroArquivo}.REM`,
        conteudo_arquivo: conteudoCNAB,
        status: 'Gerado',
        titulos_incluidos: nos.map(({ titulo: t, nossoNumero }) => ({
          titulo_id: t.id,
          nosso_numero: nossoNumero,
          valor: t.valor,
          vencimento: t.data_vencimento,
          cliente_nome: t.cliente,
          cliente_documento: t.cliente_id,
        })),
      });

      for (const { titulo, nossoNumero } of nos) {
        await updateInContext('ContaReceber', titulo.id, {
          arquivo_remessa_id: arquivo.id,
          nosso_numero: nossoNumero,
          data_registro_banco: new Date().toISOString(),
          status_integracao: 'enviado',
        });
      }
      return arquivo;
    },
    onSuccess: (arquivo) => {
      auditRemessa('Emissão', `Remessa CNAB gerada (${arquivo.quantidade_titulos} títulos)`, {
        arquivo_id: arquivo.id,
        arquivo_nome: arquivo.arquivo_nome,
        banco: arquivo.banco_nome,
        valor_total: arquivo.valor_total,
        titulos_ids: arquivo.titulos_incluidos?.map((t) => t.titulo_id),
      });
      queryClient.invalidateQueries({ queryKey: ['contasReceber'] });
      queryClient.invalidateQueries({ queryKey: ['ContaReceber'] });
      queryClient.invalidateQueries({ queryKey: ['arquivos-remessa-retorno'] });
      toast.success(`Remessa gerada! ${arquivo.quantidade_titulos} títulos`);
      setTitulosSelecionados([]);
      setDialogRemessa(false);
      const blob = new Blob([arquivo.conteudo_arquivo], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = arquivo.arquivo_nome;
      a.click();
      URL.revokeObjectURL(url);
    },
    onError: (error) => toast.error(`Erro ao gerar remessa: ${error?.message || 'Tente novamente.'}`),
  });

  const processarRetornoMutation = useMutation({
    mutationFn: async (file) => {
      if (!contextoValido || !podeProcessarRetorno) {
        throw new Error('Sem contexto ou permissão para processar retorno.');
      }
      if (!groupId) {
        throw new Error('Contexto de grupo/empresa obrigatório.');
      }
      const checkFile = validarArquivoRetornoCNAB(file);
      if (!checkFile.valido) {
        throw new Error(checkFile.erro);
      }

      const conteudo = await file.text();
      const linhas = conteudo.split('\n').filter((l) => l.trim());
      const ocorrencias = linhas.map(parseLinhaRetornoCNAB);

      const arquivo = await createInContext('ArquivoRemessaRetorno', {
        ...(empresaId ? { empresa_id: empresaId } : {}),
        group_id: groupId,
        tipo_arquivo: 'Retorno',
        banco_codigo: '000',
        banco_nome: 'Importado',
        data_geracao: new Date().toISOString(),
        data_processamento: new Date().toISOString(),
        layout_cnab: 'CNAB400',
        quantidade_titulos: ocorrencias.length,
        arquivo_nome: file.name,
        conteudo_arquivo: conteudo,
        status: 'Processado',
        ocorrencias_retorno: ocorrencias.map((o) => ({
          nosso_numero: o.nossoNumero,
          codigo_ocorrencia: o.codigoOcorrencia,
          descricao_ocorrencia: o.codigoOcorrencia === '06' ? 'Liquidação' : 'Entrada Confirmada',
          valor_pago: o.valorPago,
          data_pagamento: o.dataPagamento,
          processado: false,
        })),
      });

      let titulosBaixados = 0;
      const titulosAntes = [];
      for (const ocorrencia of ocorrencias) {
        const titulo = contasReceber.find((c) => c.nosso_numero === ocorrencia.nossoNumero);
        if (titulo && titulo.status !== 'Recebido' && ocorrencia.codigoOcorrencia === '06') {
          const valorRecebido = ocorrencia.valorPago > 0 ? ocorrencia.valorPago : titulo.valor;
          titulosAntes.push({
            titulo_id: titulo.id,
            cliente: titulo.cliente,
            status_anterior: titulo.status,
            valor: titulo.valor,
            valor_recebido: valorRecebido,
          });
          await updateInContext('ContaReceber', titulo.id, {
            status: 'Recebido',
            data_recebimento: ocorrencia.dataPagamento || new Date().toISOString(),
            valor_recebido: valorRecebido,
            arquivo_retorno_id: arquivo.id,
            codigo_ocorrencia_retorno: ocorrencia.codigoOcorrencia,
            data_ocorrencia_retorno: new Date().toISOString(),
          });
          titulosBaixados++;
        }
      }
      return { arquivo, titulosBaixados, titulosAntes };
    },
    onSuccess: ({ arquivo, titulosBaixados, titulosAntes }) => {
      auditRemessa('Baixa', `Retorno CNAB processado (${titulosBaixados} título(s) baixado(s))`, {
        arquivo_id: arquivo.id,
        arquivo_nome: arquivo.arquivo_nome,
        titulos_baixados: titulosAntes,
      });
      queryClient.invalidateQueries({ queryKey: ['contasReceber'] });
      queryClient.invalidateQueries({ queryKey: ['ContaReceber'] });
      queryClient.invalidateQueries({ queryKey: ['arquivos-remessa-retorno'] });
      toast.success(`Retorno processado! ${titulosBaixados} título(s) baixado(s)`);
      setProcessandoRetorno(false);
    },
    onError: (error) => {
      toast.error(`Erro ao processar retorno: ${error?.message || 'Tente novamente.'}`);
      setProcessandoRetorno(false);
    },
  });

  const handleFileUpload = (e) => {
    const file = e?.target?.files?.[0];
    if (!file) return;
    if (!podeProcessarRetorno) {
      toast.error('Sem permissão para processar arquivo de retorno.');
      return;
    }
    const check = validarArquivoRetornoCNAB(file);
    if (!check.valido) {
      toast.error(check.erro);
      return;
    }
    setProcessandoRetorno(true);
    processarRetornoMutation.mutate(file);
  };

  return {
    bancos,
    contasReceber,
    arquivos,
    titulosAptosRemessa,
    titulosSelecionados,
    setTitulosSelecionados,
    bancoSelecionado,
    setBancoSelecionado,
    dialogRemessa,
    setDialogRemessa,
    processandoRetorno,
    handleFileUpload,
    valorTotalSelecionado,
    gerarRemessaMutation,
    processarRetornoMutation,
    contextoValido,
    podeGerarRemessa,
    podeProcessarRetorno,
    groupId,
  };
}
