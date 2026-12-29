import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Search, 
  Users, 
  ShoppingCart, 
  Package, 
  Truck,
  FileText,
  Building2,
  DollarSign,
  Loader2,
  Sparkles,
  Target,
  UserCircle,
  TrendingUp,
  Calendar,
  Briefcase,
  Factory,
  User
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import { useUser } from '@/components/lib/UserContext';
import { normalizeCadastroSearch } from '@/components/cadastros/cadastrosSearchFilter';

function textoPesquisavel(value) {
  return typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value))
    ? normalizeCadastroSearch(String(value))
    : '';
}

function algumItem(values, predicate) {
  return Array.isArray(values) && values.some(predicate);
}

async function listarParaPesquisa(entidade) {
  try {
    const rows = await base44.entities[entidade].list('-created_date', 100);
    return Array.isArray(rows) ? rows.filter(row => row && typeof row === 'object' && !Array.isArray(row)) : [];
  } catch {
    return [];
  }
}

/**
 * Pesquisa Universal (Ctrl+K)
 * Busca em todas as entidades do sistema
 * V21.7: Integrada com sistema multiempresa + Debounce para evitar rate limit
 */
export default function PesquisaUniversal({ open, onOpenChange }) {
  const { user } = useUser();
  const { contexto, contextoValido, grupoAtual, empresaAtual, filtrarPorContexto, estaNoGrupo } = useContextoVisual();
  const scopeKey = JSON.stringify([
    user?.id ?? null, contexto, contextoValido, grupoAtual?.id ?? empresaAtual?.group_id ?? empresaAtual?.grupo_id ?? null,
    contexto === 'grupo' ? null : empresaAtual?.id ?? null,
  ]);

  if (!open) return null;

  return (
    <PesquisaNoEscopo
      key={scopeKey}
      open={open}
      onOpenChange={onOpenChange}
      podeBuscar={Boolean(user?.id && contextoValido)}
      filtrarPorContexto={filtrarPorContexto}
      estaNoGrupo={estaNoGrupo}
      empresaAtual={empresaAtual}
    />
  );
}

function PesquisaNoEscopo({ open, onOpenChange, podeBuscar, filtrarPorContexto, estaNoGrupo, empresaAtual }) {
  const [query, setQuery] = useState('');
  const [resultados, setResultados] = useState([]);
  const [buscando, setBuscando] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!podeBuscar || query.trim().length < 2) return;
    let active = true;
    const handler = setTimeout(() => {
      void buscar(() => active);
    }, 400);

    return () => {
      active = false;
      clearTimeout(handler);
    };
  }, [podeBuscar, query]);

  const buscar = async (isActive) => {
    try {
      const q = normalizeCadastroSearch(query);
      if (!q) return;
      const contem = (value) => textoPesquisavel(value).includes(q);

      // Buscar em paralelo em TODAS as entidades do sistema - 100% COMPLETO
      const [
        clientesRaw, pedidosRaw, produtosRaw, entregasRaw, fornecedoresRaw, opsRaw,
        colaboradoresRaw, contasPagarRaw, contasReceberRaw, oportunidadesRaw,
        transportadorasRaw, notasFiscaisRaw, ordensCompraRaw, interacoesRaw,
        comissoesRaw, campanhasRaw, eventosRaw, contratosRaw, solicitacoesCompraRaw,
        movimentacoesRaw, representantesRaw, centroCustoRaw
      ] = await Promise.all([
        listarParaPesquisa('Cliente'),
        listarParaPesquisa('Pedido'),
        listarParaPesquisa('Produto'),
        listarParaPesquisa('Entrega'),
        listarParaPesquisa('Fornecedor'),
        listarParaPesquisa('OrdemProducao'),
        listarParaPesquisa('Colaborador'),
        listarParaPesquisa('ContaPagar'),
        listarParaPesquisa('ContaReceber'),
        listarParaPesquisa('Oportunidade'),
        listarParaPesquisa('Transportadora'),
        listarParaPesquisa('NotaFiscal'),
        listarParaPesquisa('OrdemCompra'),
        listarParaPesquisa('Interacao'),
        listarParaPesquisa('Comissao'),
        listarParaPesquisa('Campanha'),
        listarParaPesquisa('Evento'),
        listarParaPesquisa('Contrato'),
        listarParaPesquisa('SolicitacaoCompra'),
        listarParaPesquisa('MovimentacaoEstoque'),
        listarParaPesquisa('Representante'),
        listarParaPesquisa('CentroCusto')
      ]);

      if (!isActive()) return;

      // Filtrar por contexto empresa/grupo - TODAS AS ENTIDADES
      const clientesFiltrados = filtrarPorContexto(clientesRaw, 'empresa_id');
      const pedidosFiltrados = filtrarPorContexto(pedidosRaw, 'empresa_id');
      const produtosFiltrados = filtrarPorContexto(produtosRaw, 'empresa_id');
      const entregasFiltradas = filtrarPorContexto(entregasRaw, 'empresa_id');
      const fornecedoresFiltrados = filtrarPorContexto(fornecedoresRaw, 'empresa_dona_id');
      const opsFiltradas = filtrarPorContexto(opsRaw, 'empresa_id');
      const colaboradoresFiltrados = filtrarPorContexto(colaboradoresRaw, 'empresa_alocada_id');
      const contasPagarFiltradas = filtrarPorContexto(contasPagarRaw, 'empresa_id');
      const contasReceberFiltradas = filtrarPorContexto(contasReceberRaw, 'empresa_id');
      const oportunidadesFiltradas = filtrarPorContexto(oportunidadesRaw, 'empresa_id');
      const transportadorasFiltradas = filtrarPorContexto(transportadorasRaw, 'empresa_dona_id');
      const notasFiscaisFiltradas = filtrarPorContexto(notasFiscaisRaw, 'empresa_faturamento_id');
      const ordensCompraFiltradas = filtrarPorContexto(ordensCompraRaw, 'empresa_id');
      const interacoesFiltradas = filtrarPorContexto(interacoesRaw, 'empresa_id');
      const comissoesFiltradas = filtrarPorContexto(comissoesRaw, 'empresa_id');
      const campanhasFiltradas = filtrarPorContexto(campanhasRaw, 'empresa_dona_id');
      const eventosFiltrados = filtrarPorContexto(eventosRaw, 'empresa_id');
      const contratosFiltrados = filtrarPorContexto(contratosRaw, 'empresa_id');
      const solicitacoesCompraFiltradas = filtrarPorContexto(solicitacoesCompraRaw, 'empresa_id');
      const movimentacoesFiltradas = filtrarPorContexto(movimentacoesRaw, 'empresa_id');
      const representantesFiltrados = filtrarPorContexto(representantesRaw, 'empresa_dona_id');
      const centroCustoFiltrados = filtrarPorContexto(centroCustoRaw, 'empresa_id');

      // Função helper para buscar em arrays de objetos
      const buscarEmArray = (array, campos) => {
        return algumItem(array, item => campos.some(campo => contem(item?.[campo])));
      };

      // Aplicar busca textual UNIVERSAL em múltiplos campos - 100% COMPLETO
      const clientes = clientesFiltrados.filter(c => 
        contem(c.nome) ||
        contem(c.razao_social) ||
        contem(c.nome_fantasia) ||
        contem(c.cnpj) ||
        contem(c.cpf) ||
        contem(c.rg) ||
        contem(c.inscricao_estadual) ||
        contem(c.inscricao_municipal) ||
        contem(c.cnae_principal) ||
        contem(c.ramo_atividade) ||
        contem(c.porte_empresa) ||
        contem(c.segmento_cliente_id) ||
        contem(c.regiao_atendimento_nome) ||
        contem(c.vendedor_responsavel) ||
        contem(c.indicador_nome) ||
        contem(c.tipo_indicador) ||
        contem(c.representante_id) ||
        contem(c.tipo) ||
        contem(c.status) ||
        contem(c.status_fiscal_receita) ||
        contem(c.status_validacao_kyc) ||
        contem(c.classificacao_abc) ||
        contem(c.origem_cadastro) ||
        contem(c.canal_preferencial) ||
        contem(c.endereco_principal?.logradouro) ||
        contem(c.endereco_principal?.bairro) ||
        contem(c.endereco_principal?.cidade) ||
        contem(c.endereco_principal?.estado) ||
        contem(c.endereco_principal?.cep) ||
        algumItem(c.locais_entrega, l =>
          contem(l?.apelido) ||
          contem(l?.cidade) ||
          contem(l?.bairro) ||
          contem(l?.cep)
        ) ||
        contem(c.observacoes) ||
        buscarEmArray(c.contatos, ['nome', 'cargo', 'valor'])
      ).slice(0, 5);

      const pedidos = pedidosFiltrados.filter(p =>
        contem(p.numero_pedido) ||
        contem(p.codigo_interno) ||
        contem(p.cliente_nome) ||
        contem(p.cliente_cpf_cnpj) ||
        contem(p.vendedor) ||
        contem(p.indicador_nome) ||
        contem(p.obra_destino_nome) ||
        contem(p.tipo) ||
        contem(p.tipo_pedido) ||
        contem(p.origem_pedido) ||
        contem(p.origem_externa_id) ||
        contem(p.canal_preferencial) ||
        contem(p.tipo_frete) ||
        contem(p.forma_pagamento) ||
        contem(p.status) ||
        contem(p.status_aprovacao) ||
        contem(p.prioridade) ||
        contem(p.usuario_solicitante_id) ||
        contem(p.usuario_aprovador_id) ||
        contem(p.endereco_entrega_principal?.cidade) ||
        contem(p.endereco_entrega_principal?.bairro) ||
        contem(p.endereco_entrega_principal?.cep) ||
        algumItem(p.itens_revenda, i =>
          contem(i?.produto_descricao) ||
          contem(i?.descricao)
        ) ||
        algumItem(p.itens_armado_padrao, i => contem(i?.produto_descricao)) ||
        algumItem(p.itens_corte_dobra, i => contem(i?.produto_descricao)) ||
        contem(p.observacoes_publicas) ||
        contem(p.observacoes_internas) ||
        contem(p.observacoes_nfe)
      ).slice(0, 5);

      const produtos = produtosFiltrados.filter(p =>
        contem(p.descricao) ||
        contem(p.descricao_seo) ||
        contem(p.codigo) ||
        contem(p.codigo_barras) ||
        contem(p.ncm) ||
        contem(p.cest) ||
        contem(p.cfop_padrao_compra) ||
        contem(p.cfop_padrao_venda) ||
        contem(p.grupo) ||
        contem(p.grupo_produto_nome) ||
        contem(p.marca_nome) ||
        contem(p.setor_atividade_nome) ||
        contem(p.subgrupo) ||
        contem(p.tipo_item) ||
        contem(p.tipo_aco) ||
        contem(p.origem_mercadoria) ||
        contem(p.fornecedor_principal) ||
        contem(p.localizacao) ||
        contem(p.localizacao_fisica?.corredor) ||
        contem(p.localizacao_fisica?.rua) ||
        contem(p.localizacao_fisica?.prateleira) ||
        contem(p.localizacao_fisica?.posicao) ||
        contem(p.classificacao_abc) ||
        contem(p.unidade_principal) ||
        contem(p.unidade_medida) ||
        contem(p.modo_cadastro) ||
        algumItem(p.tags_busca_ia, t => contem(t)) ||
        algumItem(p.lotes, l =>
          contem(l?.numero_lote) ||
          contem(l?.fornecedor) ||
          contem(l?.nota_fiscal)
        ) ||
        contem(p.status) ||
        contem(p.observacoes)
      ).slice(0, 5);

      const entregas = entregasFiltradas.filter(e =>
        contem(e.cliente_nome) ||
        contem(e.numero_pedido) ||
        contem(e.pedido_id) ||
        contem(e.op_id) ||
        contem(e.nfe_id) ||
        contem(e.qr_code) ||
        contem(e.codigo_rastreamento) ||
        contem(e.link_publico_rastreamento) ||
        contem(e.regiao_entrega_nome) ||
        contem(e.motorista) ||
        contem(e.motorista_telefone) ||
        contem(e.transportadora) ||
        contem(e.placa) ||
        contem(e.veiculo) ||
        contem(e.tipo_frete) ||
        contem(e.prioridade) ||
        contem(e.romaneio_id) ||
        contem(e.rota_id) ||
        contem(e.endereco_entrega_completo?.logradouro) ||
        contem(e.endereco_entrega_completo?.numero) ||
        contem(e.endereco_entrega_completo?.bairro) ||
        contem(e.endereco_entrega_completo?.cidade) ||
        contem(e.endereco_entrega_completo?.estado) ||
        contem(e.endereco_entrega_completo?.cep) ||
        contem(e.endereco_entrega_completo?.referencia) ||
        contem(e.contato_entrega?.nome) ||
        contem(e.contato_entrega?.telefone) ||
        contem(e.contato_entrega?.whatsapp) ||
        contem(e.contato_entrega?.email) ||
        contem(e.status) ||
        contem(e.usuario_responsavel) ||
        contem(e.comprovante_entrega?.nome_recebedor) ||
        contem(e.entrega_frustrada?.motivo) ||
        contem(e.observacoes)
      ).slice(0, 4);

      const fornecedores = fornecedoresFiltrados.filter(f =>
        contem(f.nome) ||
        contem(f.razao_social) ||
        contem(f.nome_fantasia) ||
        contem(f.cnpj) ||
        contem(f.cpf) ||
        contem(f.inscricao_estadual) ||
        contem(f.inscricao_municipal) ||
        contem(f.cnae_principal) ||
        contem(f.ramo_atividade) ||
        contem(f.categoria) ||
        contem(f.tipo_fornecedor) ||
        contem(f.status_fornecedor) ||
        contem(f.status_fiscal_receita) ||
        contem(f.aprovado_por) ||
        contem(f.motivo_bloqueio) ||
        contem(f.contato_responsavel) ||
        contem(f.whatsapp) ||
        contem(f.endereco_principal?.logradouro) ||
        contem(f.endereco_principal?.bairro) ||
        contem(f.endereco_principal?.cidade) ||
        contem(f.endereco_principal?.estado) ||
        contem(f.endereco_principal?.cep) ||
        contem(f.condicoes_compra?.prazo_pagamento_padrao) ||
        contem(f.condicoes_compra?.forma_pagamento_padrao) ||
        contem(f.observacoes) ||
        buscarEmArray(f.emails, ['email']) ||
        buscarEmArray(f.telefones, ['numero']) ||
        buscarEmArray(f.dados_bancarios, ['banco', 'conta', 'pix_chave', 'favorecido'])
      ).slice(0, 4);

      const ops = opsFiltradas.filter(op =>
        contem(op.numero_op) ||
        contem(op.pedido_numero) ||
        contem(op.pedido_id) ||
        contem(op.cliente_nome) ||
        contem(op.tipo_producao) ||
        contem(op.descricao_produto) ||
        contem(op.tipo_peca) ||
        contem(op.setor_producao) ||
        contem(op.linha_producao) ||
        contem(op.operador_responsavel) ||
        contem(op.responsavel_producao) ||
        contem(op.turno) ||
        contem(op.prioridade) ||
        contem(op.status) ||
        contem(op.status_qualidade) ||
        contem(op.motivo_refugo) ||
        algumItem(op.itens, i =>
          contem(i?.descricao) ||
          contem(i?.bitola) ||
          contem(i?.tipo_aco)
        ) ||
        contem(op.observacoes_producao) ||
        contem(op.observacoes)
      ).slice(0, 4);

      const colaboradores = colaboradoresFiltrados.filter(c =>
        contem(c.nome_completo) ||
        contem(c.cpf) ||
        contem(c.rg) ||
        contem(c.email) ||
        contem(c.email_corporativo) ||
        contem(c.telefone) ||
        contem(c.whatsapp) ||
        contem(c.cargo) ||
        contem(c.departamento) ||
        contem(c.centro_custo_nome) ||
        contem(c.turno_id) ||
        contem(c.tipo_contrato) ||
        contem(c.cnh_numero) ||
        contem(c.cnh_categoria) ||
        contem(c.endereco) ||
        contem(c.vincular_a_usuario_id) ||
        algumItem(c.competencias, comp => contem(comp)) ||
        contem(c.dados_bancarios?.banco) ||
        contem(c.dados_bancarios?.conta) ||
        contem(c.dados_bancarios?.pix_chave) ||
        contem(c.status) ||
        contem(c.observacoes)
      ).slice(0, 3);

      const contasPagar = contasPagarFiltradas.filter(c =>
        contem(c.descricao) ||
        contem(c.fornecedor) ||
        contem(c.favorecido_cpf_cnpj) ||
        contem(c.numero_documento) ||
        contem(c.numero_parcela) ||
        contem(c.nota_fiscal_id) ||
        contem(c.ordem_compra_id) ||
        contem(c.categoria) ||
        contem(c.centro_custo) ||
        contem(c.projeto_obra) ||
        contem(c.origem_tipo) ||
        contem(c.canal_origem) ||
        contem(c.marketplace_origem) ||
        contem(c.forma_pagamento) ||
        contem(c.aprovado_por) ||
        contem(c.rejeitado_por) ||
        contem(c.motivo_rejeicao) ||
        contem(c.comprovante_pagamento_url) ||
        contem(c.detalhes_pagamento?.bandeira_cartao) ||
        contem(c.detalhes_pagamento?.numero_autorizacao) ||
        contem(c.status) ||
        contem(c.status_pagamento) ||
        contem(c.observacoes)
      ).slice(0, 3);

      const contasReceber = contasReceberFiltradas.filter(c =>
        contem(c.descricao) ||
        contem(c.cliente) ||
        contem(c.cliente_id) ||
        contem(c.numero_documento) ||
        contem(c.numero_parcela) ||
        contem(c.pedido_id) ||
        contem(c.nota_fiscal_id) ||
        contem(c.centro_custo) ||
        contem(c.projeto_obra) ||
        contem(c.origem_tipo) ||
        contem(c.canal_origem) ||
        contem(c.marketplace_origem) ||
        contem(c.forma_recebimento) ||
        contem(c.forma_cobranca) ||
        contem(c.id_cobranca_externa) ||
        contem(c.gateway_usado_nome) ||
        contem(c.boleto_id_integracao) ||
        contem(c.pix_id_integracao) ||
        contem(c.linha_digitavel) ||
        contem(c.boleto_linha_digitavel) ||
        contem(c.codigo_barras) ||
        contem(c.pix_copia_cola) ||
        contem(c.pix_qrcode) ||
        contem(c.nosso_numero) ||
        contem(c.codigo_ocorrencia_retorno) ||
        contem(c.detalhes_pagamento?.bandeira_cartao) ||
        contem(c.detalhes_pagamento?.numero_autorizacao) ||
        contem(c.status) ||
        contem(c.status_cobranca) ||
        contem(c.status_integracao) ||
        contem(c.observacoes)
      ).slice(0, 3);

      const oportunidades = oportunidadesFiltradas.filter(o =>
        contem(o.titulo) ||
        contem(o.descricao) ||
        contem(o.cliente_id) ||
        contem(o.cliente_nome) ||
        contem(o.cliente_email) ||
        contem(o.cliente_telefone) ||
        contem(o.responsavel) ||
        contem(o.responsavel_id) ||
        contem(o.origem) ||
        contem(o.etapa) ||
        contem(o.temperatura) ||
        contem(o.concorrente) ||
        contem(o.motivo_perda) ||
        algumItem(o.produtos_interesse, p => contem(p)) ||
        contem(o.necessidades) ||
        contem(o.proxima_acao) ||
        contem(o.prazo_decisao) ||
        contem(o.pedido_gerado_id) ||
        contem(o.orcamento_gerado_id) ||
        contem(o.status) ||
        contem(o.observacoes)
      ).slice(0, 3);

      const transportadoras = transportadorasFiltradas.filter(t =>
        contem(t.razao_social) ||
        contem(t.nome_fantasia) ||
        contem(t.cnpj) ||
        contem(t.inscricao_estadual) ||
        contem(t.rntrc) ||
        contem(t.contato_responsavel) ||
        contem(t.whatsapp) ||
        contem(t.endereco) ||
        contem(t.cidade) ||
        contem(t.estado) ||
        contem(t.cep) ||
        algumItem(t.tipos_veiculo, v => contem(v)) ||
        algumItem(t.regioes_atendimento, r => contem(r)) ||
        algumItem(t.tipos_carga_permitidos, tc => contem(tc)) ||
        contem(t.areas_atendimento) ||
        contem(t.integracao_rastreamento?.api_url) ||
        contem(t.integracao_rastreamento?.modelo_integracao) ||
        contem(t.tabela_frete_padrao?.tipo_cobranca) ||
        contem(t.status) ||
        contem(t.status_fiscal_receita) ||
        contem(t.observacoes) ||
        buscarEmArray(t.emails, ['email']) ||
        buscarEmArray(t.telefones, ['numero'])
      ).slice(0, 2);

      const notasFiscais = notasFiscaisFiltradas.filter(n =>
        contem(n.numero) ||
        contem(n.serie) ||
        contem(n.cliente_fornecedor) ||
        contem(n.cliente_fornecedor_id) ||
        contem(n.cliente_cpf_cnpj) ||
        contem(n.pedido_id) ||
        contem(n.numero_pedido) ||
        contem(n.chave_acesso) ||
        contem(n.protocolo_autorizacao) ||
        contem(n.numero_lote) ||
        contem(n.recibo_lote) ||
        contem(n.tipo) ||
        contem(n.modelo) ||
        contem(n.natureza_operacao) ||
        contem(n.cfop) ||
        contem(n.finalidade) ||
        contem(n.ambiente) ||
        contem(n.codigo_status_sefaz) ||
        contem(n.mensagem_sefaz) ||
        contem(n.motivo_rejeicao) ||
        contem(n.transportadora?.nome) ||
        contem(n.transportadora?.cpf_cnpj) ||
        contem(n.transportadora?.placa_veiculo) ||
        contem(n.cliente_endereco?.cidade) ||
        contem(n.cliente_endereco?.cep) ||
        algumItem(n.itens, i =>
          contem(i?.descricao) ||
          contem(i?.codigo_produto) ||
          contem(i?.ncm) ||
          contem(i?.cest) ||
          contem(i?.cfop)
        ) ||
        algumItem(n.duplicatas, d => contem(d?.numero)) ||
        contem(n.status) ||
        contem(n.observacoes) ||
        contem(n.informacoes_complementares)
      ).slice(0, 3);

      const ordensCompra = ordensCompraFiltradas.filter(oc =>
        contem(oc.numero_oc) ||
        contem(oc.fornecedor_id) ||
        contem(oc.fornecedor_nome) ||
        contem(oc.solicitacao_compra_id) ||
        contem(oc.solicitante) ||
        contem(oc.aprovador) ||
        contem(oc.centro_custo) ||
        contem(oc.centro_custo_id) ||
        contem(oc.condicao_pagamento) ||
        contem(oc.forma_pagamento) ||
        contem(oc.nota_fiscal_entrada) ||
        algumItem(oc.itens, i =>
          contem(i?.descricao) ||
          contem(i?.codigo_sku) ||
          contem(i?.produto_id)
        ) ||
        algumItem(oc.historico, h =>
          contem(h?.usuario) ||
          contem(h?.observacao)
        ) ||
        contem(oc.status) ||
        contem(oc.observacoes)
      ).slice(0, 2);

      const interacoes = interacoesFiltradas.filter(i =>
        contem(i.titulo) ||
        contem(i.descricao) ||
        contem(i.cliente_nome) ||
        contem(i.tipo) ||
        contem(i.responsavel) ||
        contem(i.resultado) ||
        contem(i.proxima_acao) ||
        contem(i.observacoes)
      ).slice(0, 2);

      const comissoes = comissoesFiltradas.filter(c =>
        contem(c.vendedor) ||
        contem(c.numero_pedido) ||
        contem(c.cliente) ||
        contem(c.status) ||
        contem(c.aprovador) ||
        contem(c.observacoes)
      ).slice(0, 2);

      const campanhas = campanhasFiltradas.filter(c =>
        contem(c.nome) ||
        contem(c.titulo) ||
        contem(c.descricao) ||
        contem(c.tipo) ||
        contem(c.canal) ||
        contem(c.status) ||
        contem(c.responsavel)
      ).slice(0, 2);

      const eventos = eventosFiltrados.filter(e =>
        contem(e.titulo) ||
        contem(e.descricao) ||
        contem(e.tipo) ||
        contem(e.cliente_nome) ||
        algumItem(e.participantes, p => contem(p)) ||
        contem(e.responsavel) ||
        contem(e.local)
      ).slice(0, 2);

      const contratos = contratosFiltrados.filter(c =>
        contem(c.numero_contrato) ||
        contem(c.titulo) ||
        contem(c.parte_contratante) ||
        contem(c.parte_contratante_id) ||
        contem(c.cliente_nome) ||
        contem(c.fornecedor_nome) ||
        contem(c.objeto) ||
        contem(c.descricao) ||
        contem(c.tipo) ||
        contem(c.indice_reajuste) ||
        contem(c.forma_pagamento) ||
        contem(c.responsavel_empresa) ||
        contem(c.responsavel) ||
        contem(c.assinatura_digital?.nome_completo) ||
        contem(c.assinatura_digital?.ip_address) ||
        contem(c.status) ||
        contem(c.observacoes)
      ).slice(0, 2);

      const solicitacoesCompra = solicitacoesCompraFiltradas.filter(s =>
        contem(s.numero_solicitacao) ||
        contem(s.produto_id) ||
        contem(s.produto_descricao) ||
        contem(s.produto_nome) ||
        contem(s.solicitante) ||
        contem(s.setor) ||
        contem(s.aprovador) ||
        contem(s.ordem_compra_id) ||
        contem(s.unidade_medida) ||
        contem(s.justificativa) ||
        contem(s.prioridade) ||
        contem(s.status) ||
        contem(s.observacoes)
      ).slice(0, 2);

      const movimentacoes = movimentacoesFiltradas.filter(m =>
        contem(m.produto_id) ||
        contem(m.produto_descricao) ||
        contem(m.codigo_produto) ||
        contem(m.tipo_movimento) ||
        contem(m.origem_movimento) ||
        contem(m.origem_documento_id) ||
        contem(m.documento) ||
        contem(m.responsavel) ||
        contem(m.responsavel_id) ||
        contem(m.lote) ||
        contem(m.centro_custo_nome) ||
        contem(m.centro_custo_id) ||
        contem(m.localizacao_origem) ||
        contem(m.localizacao_destino) ||
        contem(m.empresa_origem_id) ||
        contem(m.empresa_destino_id) ||
        contem(m.transferencia_id) ||
        contem(m.aprovador) ||
        contem(m.unidade_medida) ||
        contem(m.motivo) ||
        contem(m.observacoes)
      ).slice(0, 2);

      const representantes = representantesFiltrados.filter(r =>
        contem(r.nome) ||
        contem(r.razao_social) ||
        contem(r.nome_fantasia) ||
        contem(r.cpf) ||
        contem(r.cnpj) ||
        contem(r.rg) ||
        contem(r.inscricao_estadual) ||
        contem(r.telefone) ||
        contem(r.whatsapp) ||
        contem(r.email) ||
        contem(r.tipo) ||
        contem(r.categoria) ||
        contem(r.especialidade) ||
        contem(r.regiao_atuacao) ||
        contem(r.endereco) ||
        contem(r.cidade) ||
        contem(r.estado) ||
        contem(r.cep) ||
        contem(r.banco) ||
        contem(r.agencia) ||
        contem(r.conta) ||
        contem(r.pix_chave) ||
        contem(r.status) ||
        contem(r.observacoes)
      ).slice(0, 2);

      const centrosCusto = centroCustoFiltrados.filter(cc =>
        contem(cc.codigo) ||
        contem(cc.descricao) ||
        contem(cc.tipo) ||
        contem(cc.categoria) ||
        contem(cc.responsavel) ||
        contem(cc.responsavel_id) ||
        contem(cc.centro_custo_pai_id) ||
        contem(cc.filial_vinculada_id) ||
        contem(cc.conta_contabil_padrao_id) ||
        contem(cc.origem_escopo) ||
        contem(cc.status) ||
        contem(cc.observacoes)
      ).slice(0, 2);

      const todosResultados = [
        ...clientes.map(c => ({
          tipo: 'Cliente',
          icone: Users,
          cor: 'blue',
          titulo: c.nome_fantasia || c.razao_social || c.nome,
          subtitulo: c.cnpj || c.cpf || c.vendedor_responsavel,
          url: createPageUrl('Cadastros') + '?tab=clientes&view=' + c.id,
          data: c
        })),
        ...pedidos.map(p => ({
          tipo: 'Pedido',
          icone: ShoppingCart,
          cor: 'purple',
          titulo: p.numero_pedido,
          subtitulo: `${p.cliente_nome} • ${p.status} • R$ ${p.valor_total?.toLocaleString('pt-BR')}`,
          url: createPageUrl('Comercial') + '?tab=pedidos&edit=' + p.id,
          data: p
        })),
        ...produtos.map(p => ({
          tipo: 'Produto',
          icone: Package,
          cor: 'green',
          titulo: p.descricao,
          subtitulo: `SKU: ${p.codigo} | ${p.grupo_produto_nome || p.grupo || ''} | Estoque: ${p.estoque_atual || 0}`,
          url: createPageUrl('Estoque') + '?tab=produtos&view=' + p.id,
          data: p
        })),
        ...entregas.map(e => ({
          tipo: 'Entrega',
          icone: Truck,
          cor: 'orange',
          titulo: `Entrega - ${e.cliente_nome}`,
          subtitulo: `${e.status} • ${e.endereco_entrega_completo?.cidade || ''}`,
          url: createPageUrl('Expedicao') + '?tab=entregas&view=' + e.id,
          data: e
        })),
        ...fornecedores.map(f => ({
          tipo: 'Fornecedor',
          icone: Building2,
          cor: 'slate',
          titulo: f.nome || f.razao_social,
          subtitulo: `${f.cnpj || f.cpf || ''} • ${f.categoria || ''}`,
          url: createPageUrl('Compras') + '?tab=fornecedores&view=' + f.id,
          data: f
        })),
        ...ops.map(op => ({
          tipo: 'OP',
          icone: Factory,
          cor: 'indigo',
          titulo: op.numero_op,
          subtitulo: `${op.cliente_nome} • ${op.status}`,
          url: createPageUrl('Producao') + '?op=' + op.id,
          data: op
        })),
        ...colaboradores.map(c => ({
          tipo: 'Colaborador',
          icone: UserCircle,
          cor: 'blue',
          titulo: c.nome_completo,
          subtitulo: `${c.cargo || ''} • ${c.departamento || ''} • ${c.status || ''}`,
          url: createPageUrl('RH') + '?tab=colaboradores&view=' + c.id,
          data: c
        })),
        ...contasPagar.map(c => ({
          tipo: 'Conta a Pagar',
          icone: DollarSign,
          cor: 'red',
          titulo: c.descricao,
          subtitulo: `${c.fornecedor || ''} • R$ ${c.valor?.toLocaleString('pt-BR')} • ${c.status}`,
          url: createPageUrl('Financeiro') + '?tab=pagar&view=' + c.id,
          data: c
        })),
        ...contasReceber.map(c => ({
          tipo: 'Conta a Receber',
          icone: DollarSign,
          cor: 'green',
          titulo: c.descricao,
          subtitulo: `${c.cliente || ''} • R$ ${c.valor?.toLocaleString('pt-BR')} • ${c.status}`,
          url: createPageUrl('Financeiro') + '?tab=receber&view=' + c.id,
          data: c
        })),
        ...oportunidades.map(o => ({
          tipo: 'Oportunidade',
          icone: TrendingUp,
          cor: 'purple',
          titulo: o.titulo,
          subtitulo: `${o.cliente_nome} • ${o.etapa} • R$ ${o.valor_estimado?.toLocaleString('pt-BR')}`,
          url: createPageUrl('CRM') + '?tab=oportunidades&view=' + o.id,
          data: o
        })),
        ...transportadoras.map(t => ({
          tipo: 'Transportadora',
          icone: Truck,
          cor: 'orange',
          titulo: t.razao_social || t.nome_fantasia,
          subtitulo: `${t.cnpj || ''} • ${t.contato_responsavel || ''}`,
          url: createPageUrl('Cadastros') + '?tab=transportadoras&view=' + t.id,
          data: t
        })),
        ...notasFiscais.map(n => ({
          tipo: 'NF-e',
          icone: FileText,
          cor: 'blue',
          titulo: `NF ${n.numero}/${n.serie}`,
          subtitulo: `${n.cliente_fornecedor} • ${n.status} • R$ ${n.valor_total?.toLocaleString('pt-BR')}`,
          url: createPageUrl('Fiscal') + '?tab=notas&view=' + n.id,
          data: n
        })),
        ...ordensCompra.map(oc => ({
          tipo: 'Ordem de Compra',
          icone: Briefcase,
          cor: 'slate',
          titulo: oc.numero_oc,
          subtitulo: `${oc.fornecedor_nome} • ${oc.status} • R$ ${oc.valor_total?.toLocaleString('pt-BR')}`,
          url: createPageUrl('Compras') + '?tab=ordens&view=' + oc.id,
          data: oc
        })),
        ...interacoes.map(i => ({
          tipo: 'Interação',
          icone: Calendar,
          cor: 'purple',
          titulo: i.titulo,
          subtitulo: `${i.tipo} • ${i.cliente_nome} • ${i.responsavel}`,
          url: createPageUrl('CRM') + '?tab=interacoes&view=' + i.id,
          data: i
        })),
        ...comissoes.map(c => ({
          tipo: 'Comissão',
          icone: DollarSign,
          cor: 'green',
          titulo: `Comissão - ${c.vendedor}`,
          subtitulo: `${c.numero_pedido} • R$ ${c.valor_comissao?.toLocaleString('pt-BR')} • ${c.status}`,
          url: createPageUrl('Comercial') + '?tab=comissoes&view=' + c.id,
          data: c
        })),
        ...campanhas.map(c => ({
          tipo: 'Campanha',
          icone: Target,
          cor: 'purple',
          titulo: c.nome || c.titulo,
          subtitulo: `${c.tipo || ''} • ${c.canal || ''} • ${c.status || ''}`,
          url: createPageUrl('CRM') + '?tab=campanhas&view=' + c.id,
          data: c
        })),
        ...eventos.map(e => ({
          tipo: 'Evento',
          icone: Calendar,
          cor: 'blue',
          titulo: e.titulo,
          subtitulo: `${e.tipo || ''} • ${e.cliente_nome || e.local || ''} • ${new Date(e.data_inicio).toLocaleDateString('pt-BR')}`,
          url: createPageUrl('Agenda') + '?view=' + e.id,
          data: e
        })),
        ...contratos.map(c => ({
          tipo: 'Contrato',
          icone: FileText,
          cor: 'indigo',
          titulo: c.numero_contrato || c.titulo,
          subtitulo: `${c.cliente_nome || c.fornecedor_nome || ''} • ${c.status || ''}`,
          url: createPageUrl('Contratos') + '?view=' + c.id,
          data: c
        })),
        ...solicitacoesCompra.map(s => ({
          tipo: 'Sol. Compra',
          icone: Briefcase,
          cor: 'orange',
          titulo: s.numero_solicitacao,
          subtitulo: `${s.produto_descricao} • ${s.solicitante} • ${s.status}`,
          url: createPageUrl('Estoque') + '?tab=solicitacoes&view=' + s.id,
          data: s
        })),
        ...movimentacoes.map(m => ({
          tipo: 'Movimentação',
          icone: TrendingUp,
          cor: 'blue',
          titulo: `${m.tipo_movimento || ''} - ${m.produto_descricao}`,
          subtitulo: `${m.quantidade || 0} ${m.unidade_medida || ''} • ${m.documento || ''} • ${new Date(m.data_movimentacao).toLocaleDateString('pt-BR')}`,
          url: createPageUrl('Estoque') + '?tab=movimentacoes&view=' + m.id,
          data: m
        })),
        ...representantes.map(r => ({
          tipo: 'Representante',
          icone: User,
          cor: 'purple',
          titulo: r.nome || r.razao_social,
          subtitulo: `${r.tipo || ''} • ${r.categoria || ''} • ${r.telefone || r.email || ''}`,
          url: createPageUrl('Cadastros') + '?tab=representantes&view=' + r.id,
          data: r
        })),
        ...centrosCusto.map(cc => ({
          tipo: 'Centro de Custo',
          icone: Briefcase,
          cor: 'slate',
          titulo: `${cc.codigo} - ${cc.descricao}`,
          subtitulo: `${cc.tipo || ''} • ${cc.categoria || ''} • ${cc.responsavel || ''}`,
          url: createPageUrl('Cadastros') + '?tab=centros-custo&view=' + cc.id,
          data: cc
        }))
      ];

      setResultados(todosResultados);

    } catch (error) {
      if (isActive()) console.error('Erro ao buscar:', error);
    } finally {
      if (isActive()) setBuscando(false);
    }
  };

  const handleSelect = (resultado) => {
    if (!podeBuscar) return;
    navigate(resultado.url);
    onOpenChange(false);
    setQuery('');
  };

  const cores = {
    blue: 'bg-blue-100 text-blue-700',
    purple: 'bg-purple-100 text-purple-700',
    green: 'bg-green-100 text-green-700',
    orange: 'bg-orange-100 text-orange-700',
    slate: 'bg-slate-100 text-slate-700',
    indigo: 'bg-indigo-100 text-indigo-700',
    red: 'bg-red-100 text-red-700'
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0">
        <DialogTitle className="sr-only">Pesquisa universal</DialogTitle>
        <div className="border-b p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" aria-hidden />
            <Input
              type="search"
              autoComplete="off"
              spellCheck={false}
              aria-label="Pesquisa universal em todos os módulos"
              aria-busy={buscando ? 'true' : 'false'}
              value={query}
              disabled={!podeBuscar}
              onChange={(e) => {
                const next = e.target.value;
                setResultados([]);
                setBuscando(next.trim().length >= 2);
                setQuery(next);
              }}
              placeholder="Pesquisar em TODOS os módulos: nome, CPF, CNPJ, email, telefone, descrição…"
              className="pl-10 text-lg border-0 focus-visible:ring-0"
              autoFocus
              data-action="pesquisa-universal"
            />
            {buscando && (
              <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 text-blue-600 w-5 h-5 animate-spin" aria-hidden />
            )}
          </div>
        </div>

        <div className="max-h-96 overflow-y-auto p-2">
          {!podeBuscar ? (
            <p className="p-4 text-sm text-slate-600" role="status">Selecione um contexto válido para pesquisar.</p>
          ) : resultados.length > 0 ? (
            <div className="space-y-1">
              {resultados.map((resultado, idx) => {
                const Icon = resultado.icone;
                return (
                  <button
                    type="button"
                    key={idx}
                    onClick={() => handleSelect(resultado)}
                    className="w-full text-left p-3 rounded-lg hover:bg-slate-100 transition-colors flex items-center gap-3"
                  >
                    <div className={`p-2 rounded-lg ${cores[resultado.cor]}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-sm">{resultado.titulo}</p>
                        <Badge variant="outline" className="text-xs">
                          {resultado.tipo}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-600">{resultado.subtitulo}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : query.length >= 2 && !buscando ? (
            <div className="text-center py-12 text-slate-500" role="status">
              <Search className="w-12 h-12 mx-auto mb-2 opacity-30" aria-hidden />
              <p className="text-sm" role="status" aria-live="polite">Nenhum resultado encontrado para "{query}"</p>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-500" role="status">
              <Search className="w-12 h-12 mx-auto mb-2 opacity-30" aria-hidden />
              <p className="text-sm">Digite para buscar em TODO o sistema (14+ módulos)</p>
              <p className="text-xs mt-2">Clientes • Pedidos • Produtos • Entregas • Fornecedores • OPs • Colaboradores • Pagar • Receber • Oportunidades • NF-e • OCs • Interações • Transportadoras • Comissões • Campanhas • Eventos • Contratos • Sol. Compra • Movimentações • Representantes • Centros Custo</p>
            </div>
          )}
        </div>

        <div className="border-t p-3 bg-slate-50">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <div className="flex items-center gap-4">
              <span>↑↓ Navegar</span>
              <span>↵ Selecionar</span>
              <span>Esc Fechar</span>
            </div>
            <div className="flex items-center gap-2">
              {estaNoGrupo ? (
                <Badge variant="outline" className="text-xs">
                  <Target className="w-3 h-3 mr-1" />
                  Todas Empresas
                </Badge>
              ) : (
                <Badge variant="outline" className="text-xs">
                  <Building2 className="w-3 h-3 mr-1" />
                  {empresaAtual?.nome_fantasia || 'Empresa Atual'}
                </Badge>
              )}
              <span>{resultados.length} resultado(s)</span>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}