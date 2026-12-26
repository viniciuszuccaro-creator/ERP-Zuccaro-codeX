import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';
import { toast } from 'sonner';

/**
 * Calcula preço de venda sugerido (margem padrão 30%) em centavos inteiros.
 */
export function calcularPrecoVendaSugerido(valorUnitario) {
  const n = Number(valorUnitario);
  if (!Number.isFinite(n) || n < 0) return 0;
  const centavos = Math.round(n * 100);
  return Math.round(centavos * 1.3) / 100;
}

export function validarDadosImportacaoNFe(dadosNFe, { groupId, empresaId } = {}) {
  if (!groupId && !empresaId) {
    return { valido: false, erro: 'Contexto de Grupo/Empresa obrigatório para importar NF-e.' };
  }
  if (!dadosNFe || typeof dadosNFe !== 'object') {
    return { valido: false, erro: 'Dados da NF-e ausentes.' };
  }
  if (!String(dadosNFe.numeroNFe ?? '').trim()) {
    return { valido: false, erro: 'Número da NF-e obrigatório.' };
  }
  if (!String(dadosNFe.chaveAcesso ?? '').trim()) {
    return { valido: false, erro: 'Chave de acesso da NF-e obrigatória.' };
  }
  if (!dadosNFe.fornecedor || !String(dadosNFe.fornecedor.razao_social ?? '').trim()) {
    return { valido: false, erro: 'Dados do fornecedor obrigatórios.' };
  }
  return { valido: true, erro: null };
}

/**
 * Hook de importação de XML NF-e (fornecedor, produtos, OC, estoque, contas a pagar).
 * Fail-closed por RBAC, escopo Grupo/Empresa e idempotência por chave de acesso.
 */
export function useImportarXMLNFe({ arquivo, dadosNFe, opcoes = {}, empresaId: empresaIdProp }) {
  const queryClient = useQueryClient();
  const { empresaAtual, grupoAtual, carimbarContexto, createInContext, filterInContext, updateInContext } = useContextoVisual();
  const { hasPermission, canCreate, isLoading: loadingPerms, user } = usePermissions();

  const empresaId = empresaIdProp || empresaAtual?.id || null;
  const groupId = grupoAtual?.id || null;
  const podeImportar =
    !loadingPerms && Boolean(hasPermission('Fiscal', 'nfe', 'importar') || canCreate('Fiscal', 'nfe'));

  const importarMutation = useMutation({
    mutationFn: async () => {
      if (!podeImportar) {
        throw new Error('Sem permissão para importar XML de NF-e.');
      }

      const validacao = validarDadosImportacaoNFe(dadosNFe, { groupId, empresaId });
      if (!validacao.valido) {
        throw new Error(validacao.erro);
      }

      // Idempotência: bloquear importação duplicada da mesma chave de acesso no contexto
      const existentes = await filterInContext(
        'ImportacaoXMLNFe',
        { chave_acesso: dadosNFe.chaveAcesso },
        undefined,
        1
      );
      if (Array.isArray(existentes) && existentes.length > 0) {
        throw new Error(`NF-e com chave ${dadosNFe.chaveAcesso} já foi importada neste escopo.`);
      }

      const itensMapeados = (Array.isArray(dadosNFe.itensMapeados) ? dadosNFe.itensMapeados : []).map((i) => ({ ...i }));
      const produtosNaoMapeados = Array.isArray(dadosNFe.produtosNaoMapeados) ? dadosNFe.produtosNaoMapeados : [];
      const duplicatas = Array.isArray(dadosNFe.duplicatas) ? dadosNFe.duplicatas : [];

      const resultados = {
        fornecedor_id: null,
        ordem_compra_id: null,
        movimentacoes_ids: [],
        contas_pagar_ids: [],
        produtos_criados: [],
        itens_mapeados: itensMapeados,
      };

      // 1. Criar/Encontrar Fornecedor
      if (opcoes.criarFornecedor && !dadosNFe.fornecedorExistente) {
        const novoFornecedor = await createInContext('Fornecedor', {
          nome: dadosNFe.fornecedor.razao_social,
          nome_fantasia: dadosNFe.fornecedor.nome_fantasia,
          cnpj: dadosNFe.fornecedor.cnpj,
          inscricao_estadual: dadosNFe.fornecedor.inscricao_estadual,
          endereco: dadosNFe.fornecedor.endereco
            ? `${dadosNFe.fornecedor.endereco.logradouro || ''}, ${dadosNFe.fornecedor.endereco.numero || ''}`
            : '',
          cidade: dadosNFe.fornecedor.endereco?.cidade,
          estado: dadosNFe.fornecedor.endereco?.estado,
          telefone: dadosNFe.fornecedor.endereco?.telefone,
          categoria: 'Matéria Prima',
          status: 'Ativo',
        });
        resultados.fornecedor_id = novoFornecedor.id;
      } else {
        resultados.fornecedor_id = dadosNFe.fornecedorExistente?.id || null;
      }

      // 2. Criar Produtos Não Mapeados
      if (opcoes.criarProdutos && produtosNaoMapeados.length > 0) {
        for (const item of produtosNaoMapeados) {
          const novoProduto = await createInContext('Produto', {
            codigo: item.codigo_produto,
            codigo_barras: item.codigo_ean,
            descricao: item.descricao,
            ncm: item.ncm,
            unidade_medida: item.unidade,
            grupo: 'Matéria Prima',
            tipo_item: 'Matéria-Prima Produção',
            custo_aquisicao: item.valor_unitario,
            custo_medio: item.valor_unitario,
            preco_venda: calcularPrecoVendaSugerido(item.valor_unitario),
            estoque_atual: 0,
            estoque_minimo: 0,
            status: 'Ativo',
            fornecedor_id: resultados.fornecedor_id,
            fornecedor_principal: dadosNFe.fornecedor.razao_social,
            ultima_compra: dadosNFe.dataEmissao,
            ultimo_preco_compra: item.valor_unitario,
          });
          resultados.produtos_criados.push(novoProduto.id);
          const itemIndex = itensMapeados.findIndex((i) => i.codigo_produto === item.codigo_produto);
          if (itemIndex >= 0) {
            itensMapeados[itemIndex].produto_id_mapeado = novoProduto.id;
          }
        }
      }

      // 3. Criar Ordem de Compra
      if (opcoes.criarOrdemCompra) {
        const ordemCompra = await createInContext('OrdemCompra', {
          numero_oc: `OC-NFE-${dadosNFe.numeroNFe}`,
          fornecedor_id: resultados.fornecedor_id,
          fornecedor_nome: dadosNFe.fornecedor.razao_social,
          data_solicitacao: dadosNFe.dataEmissao,
          data_entrega_real: dadosNFe.dataEmissao,
          valor_total: dadosNFe.valores?.total ?? 0,
          status: 'Recebida',
          itens: itensMapeados.map((item) => ({
            produto_id: item.produto_id_mapeado,
            codigo_sku: item.codigo_produto,
            descricao: item.descricao,
            quantidade_solicitada: item.quantidade,
            quantidade_recebida: item.quantidade,
            unidade: item.unidade,
            valor_unitario: item.valor_unitario,
            valor_total: item.valor_total,
          })),
          nota_fiscal_entrada: dadosNFe.numeroNFe,
          observacoes: `Importado de XML NF-e ${dadosNFe.numeroNFe}. Chave: ${dadosNFe.chaveAcesso}`,
        });
        resultados.ordem_compra_id = ordemCompra.id;
      }

      // 4. Dar Entrada no Estoque
      if (opcoes.darEntradaEstoque) {
        for (const item of itensMapeados) {
          if (!item.produto_id_mapeado) continue;
          const produtoAtual = await filterInContext('Produto', { id: item.produto_id_mapeado });
          if (!Array.isArray(produtoAtual) || produtoAtual.length === 0) continue;
          const produto = produtoAtual[0];
          const qtd = Number(item.quantidade) || 0;
          const anterior = Number(produto.estoque_atual) || 0;
          const novoEstoque = anterior + qtd;

          await updateInContext('Produto', produto.id, {
            estoque_atual: novoEstoque,
            ultima_compra: dadosNFe.dataEmissao,
            ultimo_preco_compra: item.valor_unitario,
          });

          const movimentacao = await createInContext('MovimentacaoEstoque', {
            origem_movimento: 'nfe',
            origem_documento_id: resultados.ordem_compra_id,
            tipo_movimento: 'entrada',
            produto_id: produto.id,
            produto_descricao: produto.descricao,
            codigo_produto: produto.codigo,
            quantidade: qtd,
            unidade_medida: item.unidade,
            estoque_anterior: anterior,
            estoque_atual: novoEstoque,
            data_movimentacao: new Date().toISOString(),
            documento: `NF-e ${dadosNFe.numeroNFe}`,
            motivo: `Entrada de compra - NF-e ${dadosNFe.numeroNFe}`,
            responsavel: user?.full_name || user?.email || 'Sistema - Importação XML',
            valor_unitario: item.valor_unitario,
            valor_total: item.valor_total,
            observacoes: `Importado de XML. Chave: ${dadosNFe.chaveAcesso}`,
          });
          resultados.movimentacoes_ids.push(movimentacao.id);
        }
      }

      // 5. Criar Contas a Pagar
      if (opcoes.criarContasPagar && duplicatas.length > 0) {
        let centro_custo_id = null;
        let plano_contas_id = null;
        try {
          const cfgs = await filterInContext(
            'ConfiguracaoSistema',
            { chave: 'mapa_xml_centro_custo' },
            undefined,
            1
          );
          const mapa = cfgs?.[0]?.valor_json || {};
          const mapFornecedor = mapa[dadosNFe.fornecedor.cnpj] || {};
          centro_custo_id = mapFornecedor?.centro_custo_id || null;
          plano_contas_id = mapFornecedor?.plano_contas_id || null;
        } catch (err) {
          console.error('[importar-xml] falha ao carregar mapa centro de custo:', err);
          toast.warning('Não foi possível carregar o mapeamento de centro de custo.');
        }

        for (const duplicata of duplicatas) {
          const conta = await createInContext('ContaPagar', {
            descricao: `NF-e ${dadosNFe.numeroNFe} - Parcela ${duplicata.numero}`,
            fornecedor: dadosNFe.fornecedor.razao_social,
            fornecedor_id: resultados.fornecedor_id,
            favorecido_cpf_cnpj: dadosNFe.fornecedor.cnpj,
            centro_custo_id,
            plano_contas_id,
            categoria: 'Fornecedores',
            valor: duplicata.valor,
            data_emissao: dadosNFe.dataEmissao,
            data_vencimento: duplicata.vencimento,
            status: 'Pendente',
            numero_documento: dadosNFe.numeroNFe,
            numero_parcela: duplicata.numero,
            nota_fiscal_id: null,
            ordem_compra_id: resultados.ordem_compra_id,
            origem_tipo: 'nfe',
            canal_origem: 'Importação',
            observacoes: `Importado de XML NF-e. Chave: ${dadosNFe.chaveAcesso}`,
          });
          resultados.contas_pagar_ids.push(conta.id);
        }
      } else if (opcoes.criarContasPagar) {
        const conta = await createInContext('ContaPagar', {
          descricao: `NF-e ${dadosNFe.numeroNFe}`,
          fornecedor: dadosNFe.fornecedor.razao_social,
          fornecedor_id: resultados.fornecedor_id,
          favorecido_cpf_cnpj: dadosNFe.fornecedor.cnpj,
          categoria: 'Fornecedores',
          valor: dadosNFe.valores?.total ?? 0,
          data_emissao: dadosNFe.dataEmissao,
          data_vencimento: dadosNFe.dataEmissao,
          status: 'Pendente',
          numero_documento: dadosNFe.numeroNFe,
          ordem_compra_id: resultados.ordem_compra_id,
          observacoes: `Importado de XML NF-e. Chave: ${dadosNFe.chaveAcesso}`,
        });
        resultados.contas_pagar_ids.push(conta.id);
      }

      return resultados;
    },
    onSuccess: async (resultados) => {
      let arquivoXmlUrl = '';
      if (arquivo) {
        const arquivoUpload = await base44.integrations.Core.UploadFile({ file: arquivo });
        arquivoXmlUrl = arquivoUpload?.file_url || '';
      }

      await createInContext('ImportacaoXMLNFe', {
        numero_importacao: `IMP-${Date.now()}`,
        data_importacao: new Date().toISOString(),
        tipo_nfe: 'Entrada',
        arquivo_xml_nome: arquivo?.name || dadosNFe?.arquivo_nome || '',
        arquivo_xml_url: arquivoXmlUrl,
        chave_acesso: dadosNFe.chaveAcesso,
        numero_nfe: dadosNFe.numeroNFe,
        serie_nfe: dadosNFe.serieNFe,
        data_emissao: dadosNFe.dataEmissao,
        fornecedor_cnpj: dadosNFe.fornecedor.cnpj,
        fornecedor_nome: dadosNFe.fornecedor.razao_social,
        fornecedor_id: resultados.fornecedor_id,
        fornecedor_criado: !dadosNFe.fornecedorExistente,
        valor_total_nfe: dadosNFe.valores?.total ?? 0,
        valor_produtos: dadosNFe.valores?.produtos ?? 0,
        valor_icms: dadosNFe.valores?.icms ?? 0,
        valor_ipi: dadosNFe.valores?.ipi ?? 0,
        valor_pis: dadosNFe.valores?.pis ?? 0,
        valor_cofins: dadosNFe.valores?.cofins ?? 0,
        quantidade_itens: dadosNFe.quantidadeItens ?? resultados.itens_mapeados.length,
        itens_xml: resultados.itens_mapeados,
        status_processamento: 'Processado',
        validado_usuario: true,
        ordem_compra_criada: Boolean(opcoes.criarOrdemCompra),
        ordem_compra_id: resultados.ordem_compra_id,
        entrada_estoque_realizada: Boolean(opcoes.darEntradaEstoque),
        movimentacoes_estoque_ids: resultados.movimentacoes_ids,
        conta_pagar_criada: Boolean(opcoes.criarContasPagar),
        contas_pagar_ids: resultados.contas_pagar_ids,
        produtos_criados_automaticamente: resultados.produtos_criados.length,
        produtos_nao_mapeados: (dadosNFe.produtosNaoMapeados || []).map((p) => p.codigo_produto),
        usuario_importacao: user?.email || user?.full_name || 'Sistema',
      });

      try {
        await createInContext('AuditLog', {
          acao: 'Importação XML NF-e',
          modulo: 'Fiscal',
          entidade: 'ImportacaoXMLNFe',
          registro_id: dadosNFe.chaveAcesso,
          descricao: `NF-e ${dadosNFe.numeroNFe} importada (${resultados.movimentacoes_ids.length} mov., ${resultados.contas_pagar_ids.length} CP)`,
          data_hora: new Date().toISOString(),
          usuario_email: user?.email || '',
        });
      } catch (auditErr) {
        console.error('[importar-xml] falha ao registrar auditoria:', auditErr);
        toast.warning('NF-e importada, mas houve falha ao registrar log de auditoria.');
      }

      queryClient.invalidateQueries({ queryKey: ['fornecedores'] });
      queryClient.invalidateQueries({ queryKey: ['produtos'] });
      queryClient.invalidateQueries({ queryKey: ['ordens-compra'] });
      queryClient.invalidateQueries({ queryKey: ['movimentacoes-estoque'] });
      queryClient.invalidateQueries({ queryKey: ['contasPagar'] });
      queryClient.invalidateQueries({ queryKey: ['importacoes-xml'] });

      toast.success('NF-e importada com sucesso!', {
        description: `${resultados.movimentacoes_ids.length} entrada(s) no estoque, ${resultados.contas_pagar_ids.length} conta(s) a pagar`,
      });
    },
    onError: (error) => {
      console.error('Erro ao importar NF-e:', error);
      toast.error('Erro ao importar NF-e', { description: error?.message || 'Erro inesperado' });
    },
  });

  return { importarMutation, carimbarContexto, podeImportar };
}

export default useImportarXMLNFe;
