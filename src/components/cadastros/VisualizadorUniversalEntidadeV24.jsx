/**
 * VisualizadorUniversalEntidadeV24 — V34 ESTAVEL
 * - Lista NUNCA desaparece durante sort/paginação/exclusão (placeholderData + lastGoodData guard)
 * - Novos registros aparecem no topo imediatamente após salvar (staleTime: 0)
 * - 1ª coluna sempre mostra o melhor campo de nome disponível (getDisplayValue fallback)
 * - Erros mantêm cache visível com banner discreto
 */
import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { buildOrganizacionalPatch } from '@/api/organizacionalHttp';
import { readErpHttpSession, HTTP_CONTEXT_CHANGED } from '@/api/erpHttpSession';
import { createHttpApiClient, fornecedorReadApi } from '@/api/httpApiClient';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  base44,
  erpBackendMode,
  isHttpBackendMode,
  isHttpProdutoEnabled,
  getHttpProdutoApi,
  listHttpClientePage,
  isHttpClienteListMode,
  isLocalOnlyMode,
} from "@/api/base44Client";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import useEntityCounts from "@/components/lib/useEntityCounts";
import {
  assertCadastroFormScopeCurrent,
  buildCadastroScopeSwitchReset,
  buildMultiempresaReadFilter,
  getScopedCadastroPlaceholder,
  isEditRequestCurrent,
  isTenantMasterEntity,
  loadEmpresaForEdit,
} from "@/components/lib/contextoMultiempresaPolicy";
import {
  assertCadastroRecordInTenant,
  buildCadastroEditSavePayload,
  classifyCadastroEditLoad,
  getCadastroEntityPermissionKey,
  hasCadastroEntityPermission,
  isCadastroEditLoadComplete,
  mergeCadastroEditHydration,
} from "@/components/cadastros/cadastroEditLoadPolicy";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ChevronUp, ChevronDown, ChevronsUpDown,
  Search, Edit, Trash2, Plus, RefreshCw, AlertCircle, X, Eye
} from "lucide-react";
import { useWindow } from "@/components/lib/useWindow";
import CadastroClienteCompleto from "@/components/cadastros/CadastroClienteCompleto";
import useClienteCadastroNavigation from './hooks/useClienteCadastroNavigation';
import DetalhesCliente from "@/components/comercial/DetalhesCliente";
import CadastroFornecedorCompleto from "@/components/cadastros/CadastroFornecedorCompleto";
import TransportadoraForm from "@/components/cadastros/TransportadoraForm";
import ColaboradorForm from "@/components/rh/ColaboradorForm";
import RepresentanteFormCompleto from "@/components/cadastros/RepresentanteFormCompleto";
import ContatoB2BForm from "@/components/cadastros/ContatoB2BForm";
import SegmentoClienteForm from "@/components/cadastros/SegmentoClienteForm";
import RegiaoAtendimentoForm from "@/components/cadastros/RegiaoAtendimentoForm";

// ─── constantes visuais ───────────────────────────────────────────────────────
const STATUS_COLORS = {
  Ativo:"bg-green-100 text-green-700 border-green-200",
  Ativa:"bg-green-100 text-green-700 border-green-200",
  Aprovado:"bg-green-100 text-green-700 border-green-200",
  OK:"bg-green-100 text-green-700 border-green-200",
  Pago:"bg-green-100 text-green-700 border-green-200",
  Recebido:"bg-green-100 text-green-700 border-green-200",
  "Em Análise":"bg-blue-100 text-blue-700 border-blue-200",
  Pendente:"bg-yellow-100 text-yellow-700 border-yellow-200",
  Prospect:"bg-yellow-100 text-yellow-700 border-yellow-200",
  Alerta:"bg-yellow-100 text-yellow-700 border-yellow-200",
  Inativo:"bg-slate-100 text-slate-500 border-slate-200",
  Inativa:"bg-slate-100 text-slate-500 border-slate-200",
  Bloqueado:"bg-red-100 text-red-700 border-red-200",
  Cancelado:"bg-red-100 text-red-700 border-red-200",
  Atrasado:"bg-red-100 text-red-700 border-red-200",
  Descontinuado:"bg-orange-100 text-orange-700 border-orange-200",
};
const STATUS_FIELDS = new Set(["status","status_fornecedor","status_cliente","situacao","situacao_credito","status_fiscal_receita"]);
const BOOL_FIELDS   = new Set(["ativo","ativa","habilitado","compartilhado_grupo","ativo_sistema","principal","ativado"]);
const DATE_FIELDS   = new Set(["created_date","updated_date","data_admissao","data_nascimento","data_vencimento","data_validade","ultima_compra","data_emissao","data_pedido","cnh_validade","data_aprovacao","data_inicio","data_fim"]);
const MONEY_FIELDS  = new Set(["salario","preco_venda","custo_aquisicao","custo_medio","valor_frete","orcamento_mensal","limite_credito","valor_total","valor","valor_minimo","valor_maximo","percentual_comissao"]);
const PAGE_SIZES = [10, 20, 50, 100];
const UNSORTABLE_BACKEND = new Set(["contatos","documentos","locais_entrega","lotes","itens"]);
const ENTITY_CONTEXT_FIELD = { Fornecedor: "empresa_dona_id", Transportadora: "empresa_dona_id", Colaborador: "empresa_alocada_id" };
const SHARED_ENTITIES = new Set(["Cliente", "Fornecedor", "Transportadora"]);

const DEFAULT_FORM_COMPONENTS = {
  Cliente: CadastroClienteCompleto,
  Fornecedor: CadastroFornecedorCompleto,
  Transportadora: TransportadoraForm,
  Colaborador: ColaboradorForm,
  Representante: RepresentanteFormCompleto,
  ContatoB2B: ContatoB2BForm,
  SegmentoCliente: SegmentoClienteForm,
  RegiaoAtendimento: RegiaoAtendimentoForm,
};

const SELF_MANAGED_NAMES = new Set([
  "CadastroClienteCompleto","CadastroFornecedorCompleto","RepresentanteFormCompleto",
  "ProdutoFormV22_Completo",
]);

/** Flag estável sob minify (Function.name some no bundle). */
function isSelfManagedCadastroForm(FormComponent) {
  if (!FormComponent) return false;
  if (FormComponent.isSelfManagedCadastro === true) return true;
  const name = FormComponent.displayName || FormComponent.name || "";
  return SELF_MANAGED_NAMES.has(name);
}

const FORM_ALIASES = [
  "item","data","initialData","defaultValues","record","entity","value",
  "cliente","fornecedor","colaborador","transportadora","representante",
  "contato","contatoB2B","segmento","segmentoCliente","regiao","regiaoAtendimento",
  "produto","servico","banco","conta","formaPagamento","centroCusto","planoContas",
  "planoDeContas","veiculo","motorista","departamento","cargo","turno",
  "empresa","grupo","grupoEmpresarial","grupoProduto","marca","kitProduto",
  "catalogoWeb","unidade","unidadeMedida","setor","setorAtividade","tabelaPreco",
  "tipoDespesa","moedaIndice","moeda","operadorCaixa","operador",
  "tabelaFiscal","condicaoComercial","centroResultado","centro",
  "localEstoque","local","tipoFrete","rotaPadrao","rota",
  "gateway","gatewayPagamento","configuracaoDespesaRecorrente","despesaRecorrente",
  "perfilAcesso","perfil","modeloDocumento","apiExterna",
  "webhook","chatbotIntent","chatbotCanal","jobAgendado","eventoNotificacao",
  // aliases extras para forms que usam nomes específicos (não camelCase da entidade)
  "evento",       // EventoNotificacaoForm usa { evento }
  "tabela",       // TabelaFiscalForm usa { tabela }
  "condicao",     // CondicaoComercialForm usa { condicao }
  "cadastroFiscal", // CadastroFiscalForm usa { cadastroFiscal }
  "comissao",       // ComissaoForm usa { comissao }
  "notaFiscal",     // NotaFiscalFormCompleto usa { notaFiscal }
  "apiExternaForm", // cobertura extra
  "webhookForm",    // cobertura extra
];

// ─── getDisplayValue: mostra melhor valor disponível para cada célula ───────
// Para 1ª coluna: tenta todos os campos de nome se o campo configurado estiver vazio.
// Para demais colunas: tenta variantes comuns do nome do campo (snake_case, sem prefixo, etc.)
const LABEL_FALLBACKS = [
  // Campos de nome direto (prioridade máxima)
  'nome','nome_completo','razao_social','nome_fantasia',
  // Legado: campos não-padronizados (forms que não usam 'nome')
  'nome_do_grupo','nome_banco','nome_cargo','nome_turno','nome_grupo',
  'nome_marca','nome_rota','nome_modelo','nome_caixa','nome_segmento',
  'nome_regiao','nome_perfil','nome_kit','nome_setor','nome_departamento',
  'nome_tipo','nome_canal','nome_intent','nome_job','nome_webhook','nome_api',
  'nome_gateway','nome_forma','nome_centro','nome_plano','nome_local',
  // Campos descritivos (Serviço e TipoFrete usam 'descricao' como nome)
  'descricao','titulo','apelido','label','tag',
  // Identificadores (Banco usa codigo_banco, Unidade usa sigla)
  'sigla','codigo','codigo_banco','matricula','placa','cpf','cnpj',
  // Campos de moeda/índice
  'moeda','indice','simbolo','abreviacao',
  // Outros
  'tipo','categoria','modalidade','funcao','url','email','telefone',
];

function buildFieldVariants(field) {
  var variants = [field];
  // tira prefixos comuns: nome_banco → banco, tipo_regiao → regiao
  var parts = field.split('_');
  if (parts.length > 1) {
    variants.push(parts.slice(1).join('_'));
    variants.push(parts[0]);
  }
  // adiciona variante sem sufixo _id
  if (field.endsWith('_id')) variants.push(field.slice(0, -3));
  // Fallbacks só de rótulo — NÃO cair em codigo/sigla (Marca.pais_origem → 000004).
  if (/^(nome|titulo|label|descricao)/i.test(String(field || ''))) {
    variants = variants.concat(['nome', 'descricao', 'titulo']);
  }
  // Only the unified column may use either document; CPF and CNPJ are not interchangeable.
  if (/^(cpf_cnpj|documento)$/i.test(String(field || ''))) {
    variants = variants.concat(['documento', 'cpf_cnpj', 'cnpj', 'cpf']);
  }
  if (/^(telefone|fone|celular|whatsapp)$/i.test(String(field || ''))) {
    variants = variants.concat(['telefone', 'celular']);
  }
  if (/^(email|e_mail)$/i.test(String(field || ''))) {
    variants = variants.concat(['email']);
  }
  return variants;
}

function getDisplayValue(item, col, isFirstCol) {
  var v = item[col.field];
  if (v !== null && v !== undefined && v !== '') return v;
  // Codigo e identidade de negocio, nunca um rotulo substituido pelo nome.
  if (/^codigo(?:_|$)/i.test(String(col.field || ''))) return v;
  // Coluna de rótulo vazia (1ª coluna ou campo "nome"): reutiliza fallbacks
  // (descricao / nome_grupo / nome_do_grupo…) sem recriar cadastros auxiliares.
  var isLabelCol = isFirstCol || /^(nome|titulo|label)$/i.test(String(col.field || ''));
  if (isLabelCol) {
    for (var i = 0; i < LABEL_FALLBACKS.length; i++) {
      var f = LABEL_FALLBACKS[i];
      if (f !== col.field && item[f] != null && item[f] !== '') return item[f];
    }
    return v;
  }
  // Para demais colunas tenta variantes do nome do campo
  var variants = buildFieldVariants(col.field);
  for (var j = 0; j < variants.length; j++) {
    var vf = variants[j];
    if (vf !== col.field && item[vf] != null && item[vf] !== '') return item[vf];
  }
  return v;
}

// ─── helpers ──────────────────────────────────────────────────────────────────
function fmtValue(value, col, extraColors) {
  if (value === null || value === undefined || value === "") {
    return <span className="text-slate-300 text-xs">—</span>;
  }
  const allColors = Object.assign({}, STATUS_COLORS, extraColors);
  if (BOOL_FIELDS.has(col.field)) {
    return value
      ? <Badge variant="outline" className="text-xs rounded-sm bg-green-100 text-green-700 border-green-200">Sim</Badge>
      : <Badge variant="outline" className="text-xs rounded-sm bg-slate-100 text-slate-500 border-slate-200">Não</Badge>;
  }
  if (STATUS_FIELDS.has(col.field) && typeof value === "string") {
    const cls = allColors[value] || "bg-slate-100 text-slate-600 border-slate-200";
    return <Badge variant="outline" className={"text-xs rounded-sm " + cls}>{value}</Badge>;
  }
  if (DATE_FIELDS.has(col.field) || col.type === "date") {
    try {
      const d = new Date(value);
      if (!isNaN(d.getTime())) return d.toLocaleDateString("pt-BR");
    } catch (error) {
      console.warn('[VisualizadorUniversalEntidade] Falha ao formatar data', error);
    }
  }
  if (MONEY_FIELDS.has(col.field) || col.type === "currency") {
    const n = Number(value);
    if (!isNaN(n)) return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }
  if (col.type === "number") {
    const n = Number(value);
    return isNaN(n) ? String(value) : n.toLocaleString("pt-BR");
  }
  if (typeof value === "boolean") return value ? "✓" : "—";
  if (typeof value === "object") return Array.isArray(value) ? "[" + value.length + "]" : "–";
  return String(value).substring(0, 130);
}

function buildFormProps(editItem, onClose, onSubmit, options) {
  const opts = options || {};
  const base = {
    onClose, onSave: onClose, onSuccess: onClose,
    onOpenChange: function(v) { if (!v) onClose(); },
    isOpen: true, open: true, windowMode: true, onSubmit,
    isSubmitting: Boolean(opts.isSubmitting),
    isLoadingRecord: Boolean(opts.isLoadingRecord),
    loadIncomplete: Boolean(opts.loadIncomplete),
  };
  if (!editItem) return base;
  const aliases = {};
  FORM_ALIASES.forEach(function(a) { aliases[a] = editItem; });
  return Object.assign({}, base, aliases, { id: editItem.id });
}

function invalidateAll(qc, entity) {
  // refetchType: 'all' garante que queries inativas (ex.: troca de aba) também revalidam
  qc.invalidateQueries({ queryKey: ["viz-v33", entity] });
  qc.invalidateQueries({ queryKey: ["entityCounts_v5"] });
  qc.invalidateQueries({ queryKey: ["cadastros-all-counts-v5"] });
}

// ─── COMPONENTE PRINCIPAL ────────────────────────────────────────────────────
export default function VisualizadorUniversalEntidadeV24({
  nomeEntidade, tituloDisplay, icone: IconeProp,
  camposPrincipais, componenteEdicao: FormComponentProp,
  windowMode, entityName = undefined, columns = undefined,
  pageSize: pageSizeProp = undefined,
  statusColors: extraColors = undefined,
  startWithForm = false,
  initialRecordId = undefined,
  navigationReceipt = undefined,
  reopenRequestId = undefined,
}) {
  const ENTITY   = nomeEntidade || entityName || "";
  const TITULO   = tituloDisplay || ENTITY;
  const fornecedorHttp = ENTITY === "Fornecedor" && isHttpBackendMode && import.meta.env.VITE_ERP_HTTP_FORNECEDOR_READ === 'true';
  const produtoHttp = ENTITY === "Produto" && isHttpProdutoEnabled;
  const priceTableHttp = ENTITY === "TabelaPreco" && isHttpBackendMode && import.meta.env.VITE_ERP_HTTP_TABELA_PRECO_READ === 'true';
  const canonicalRead = fornecedorHttp || produtoHttp || priceTableHttp;
  const FormComponent = canonicalRead ? null : (FormComponentProp || DEFAULT_FORM_COMPONENTS[ENTITY] || null);
  const _camposPrincipais = priceTableHttp ? ["codigo", "codigo_tabela_legado", "nome", "ativo"] : camposPrincipais || [];
  const _extraColors      = extraColors || {};
  const _pageSizeProp     = pageSizeProp || 20;

  const isSelfManaged = useMemo(function() {
    return isSelfManagedCadastroForm(FormComponent);
  }, [FormComponent]);

  const queryClient = useQueryClient();
  const { openWindow } = useWindow();
  const {
    empresaAtual,
    grupoAtual,
    empresasDoGrupo,
    contextoCanonico,
    createInContext,
    updateInContext,
    deleteInContext,
    getInContext,
  } = useContextoVisual();
  const { canCreate, canEdit, canDelete, hasPermission, isLoading: permissionsLoading } = usePermissions();
  const empresaId = (empresaAtual && empresaAtual.id) || null;
  const groupId   = (grupoAtual   && grupoAtual.id)   || null;
  // Fail-closed: catálogo "simples" tambem exige grupo/empresa para listar/salvar
  const contextoValido = !!(empresaId || groupId);
  /** Cliente: em HTTP, sem piloto ≠ fallback local silencioso (sucesso fictício). */
  const clienteHttpSemPiloto =
    ENTITY === "Cliente" && isHttpBackendMode && !isHttpClienteListMode;
  const clienteHttpPage = ENTITY === "Cliente" && isHttpClienteListMode;
  /** Modo local puro: store local explícito (≠ HML). */
  const clienteFonteLocalOnly =
    ENTITY === "Cliente" && isLocalOnlyMode;
  const clienteFonteLocal = clienteHttpSemPiloto || clienteFonteLocalOnly;
  const clientePilotoHttpOff = clienteHttpSemPiloto;
  const permCheckers = {
    hasPermission,
    canCreate: fornecedorHttp ? null : canCreate,
    canEdit: fornecedorHttp ? null : canEdit,
    canDelete: fornecedorHttp ? null : canDelete,
    isLoading: permissionsLoading,
  };
  const canViewCadastro = hasCadastroEntityPermission(ENTITY, "visualizar", permCheckers);
  const canCreateCadastro = !priceTableHttp && !produtoHttp && hasCadastroEntityPermission(ENTITY, "criar", permCheckers);
  const canEditCadastro = !priceTableHttp && !produtoHttp && hasCadastroEntityPermission(ENTITY, "editar", permCheckers);
  const canDeleteCadastro = !priceTableHttp && !produtoHttp && hasCadastroEntityPermission(ENTITY, "excluir", permCheckers);
  const [supplierEpoch, setSupplierEpoch] = useState(0);
  const [supplierDetail, setSupplierDetail] = useState(null);
  const scopedPageRead = canonicalRead || clienteHttpPage;
  const supplierSession = scopedPageRead ? readErpHttpSession() : null;
  const supplierMatches = Boolean(supplierSession?.actorId && supplierSession.groupId === groupId &&
    (supplierSession.empresaId || null) === empresaId);
  const supplierScope = JSON.stringify([supplierSession?.actorId, groupId, empresaId, supplierEpoch]);
  const assertSupplierScope = () => {
    const current = readErpHttpSession();
    if (!supplierMatches || !current?.token || current.token !== supplierSession?.token ||
        current.actorId !== supplierSession?.actorId || current.groupId !== groupId ||
        (current.empresaId || null) !== empresaId) throw new Error('CONTEXT_CHANGED');
  };
  useEffect(() => {
    if (!scopedPageRead) return;
    const reset = () => { setSupplierEpoch(value => value + 1); setSupplierDetail(null); };
    window.addEventListener(HTTP_CONTEXT_CHANGED, reset);
    return () => window.removeEventListener(HTTP_CONTEXT_CHANGED, reset);
  }, [scopedPageRead]);
  const [priceDetail, setPriceDetail] = useState(null);
  const showPriceDetail = priceTableHttp && empresaId && supplierMatches && canViewCadastro
    && priceDetail?.scope === supplierScope;
  const priceDetailQuery = useQuery({
    queryKey: ['tabela-preco-http-detalhe', supplierScope, priceDetail?.id, priceDetail?.page],
    enabled: Boolean(showPriceDetail),
    queryFn: async ({ signal }) => {
      assertSupplierScope();
      const api = createHttpApiClient({ getScope: () => readErpHttpSession() || {} }).tabelasPreco;
      const [header, page] = await Promise.all([
        api.get(priceDetail.id, { signal }),
        api.listItens(priceDetail.id, { ativo: true, limit: 20, offset: priceDetail.page * 20 }, { signal }),
      ]);
      assertSupplierScope();
      if (header?.id !== priceDetail.id || !Array.isArray(page?.data)
          || typeof page.meta?.hasMore !== 'boolean') throw new Error('TABELA_PRECO_DETAIL_INVALID');
      return { header, items: page.data, hasMore: page.meta.hasMore };
    },
  });
  const canSavePriceDetail = showPriceDetail && import.meta.env.VITE_ERP_HTTP_TABELA_PRECO_WRITE === 'true'
    && hasCadastroEntityPermission(ENTITY, "editar", permCheckers);
  const [priceSave, setPriceSave] = useState(null);
  const priceSaveLock = useRef(false);
  const priceEditKey = JSON.stringify([supplierScope, priceDetail?.id, priceDetail?.page]);
  const priceSaving = priceSave?.key === priceEditKey && priceSave.pending;
  const [priceProductSearch, setPriceProductSearch] = useState(null);
  const productSearch = priceProductSearch?.key === priceEditKey ? priceProductSearch.term : '';
  const priceProducts = useQuery({
    queryKey: ['tabela-preco-produtos', priceEditKey, productSearch],
    enabled: Boolean(canSavePriceDetail && productSearch),
    queryFn: async ({ signal }) => {
      assertSupplierScope();
      const api = createHttpApiClient({ getScope: () => readErpHttpSession() || {} });
      const result = await api.preparedEntities.Produto.listCatalogPage({ search: productSearch, limit: 20, offset: 0, signal });
      assertSupplierScope();
      if (!Array.isArray(result?.data)) throw new Error('PRODUTO_PAGE_INVALID');
      return result.data.filter(product => product.ativo && product.unidade_medida_id);
    },
  });
  const savePriceDetail = async event => {
    event.preventDefault();
    const detail = priceDetailQuery.data;
    if (!canSavePriceDetail || !detail || priceDetailQuery.isError || priceDetailQuery.isFetching || priceSaveLock.current) return;
    const fields = new FormData(event.currentTarget);
    const nome = String(fields.get('nome') ?? '').trim();
    const inativar = fields.getAll('inativar');
    const productId = fields.get('novo-produto');
    const newPrice = String(fields.get('novo-preco') ?? '').trim().replace(',', '.');
    const product = priceProducts.data?.find(row => row.id === productId);
    if ((productId || newPrice) && (!product || !newPrice)) {
      setPriceSave({ key: priceEditKey, error: true, message: 'Selecione o produto e informe o preço do novo item.' });
      return;
    }
    const criar = product ? [{ produto_id: product.id, unidade_medida_id: product.unidade_medida_id, preco: newPrice }] : [];
    const atualizar = detail.items.flatMap(item => {
      if (inativar.includes(item.id)) return [];
      const preco = String(fields.get(item.id) ?? '').trim().replace(',', '.');
      return preco === String(item.preco) ? [] : [{ id: item.id, preco }];
    });
    if (nome === detail.header.nome && !atualizar.length && !inativar.length && !criar.length) return;
    const body = {
      ...(nome !== detail.header.nome ? { nome } : {}),
      ...(atualizar.length || inativar.length || criar.length ? { itens: { atualizar, inativar, criar } } : {}),
    };
    priceSaveLock.current = true;
    setPriceSave({ key: priceEditKey, pending: true, savedAt: priceSave?.key === priceEditKey ? priceSave.savedAt : undefined });
    try {
      assertSupplierScope();
      const api = createHttpApiClient({ getScope: () => readErpHttpSession() || {} }).tabelasPreco;
      await api.update(detail.header.id, body);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['tabela-preco-http-detalhe', supplierScope, detail.header.id] }),
        queryClient.invalidateQueries({ queryKey: ['viz-v33', ENTITY] }),
      ]);
      setPriceProductSearch(null);
      setPriceSave({ key: priceEditKey, savedAt: Date.now(), message: 'Alterações salvas.' });
    } catch (error) {
      setPriceSave({ key: priceEditKey, error: true, savedAt: priceSave?.key === priceEditKey ? priceSave.savedAt : undefined, message: error?.status === 403
        ? 'Seu perfil não tem permissão para salvar estas alterações.'
        : 'Não foi possível confirmar a gravação. Confira a tabela antes de tentar novamente.' });
    } finally {
      priceSaveLock.current = false;
    }
  };
  const showSupplierDetail = fornecedorHttp && supplierMatches && canViewCadastro && supplierDetail?.scope === supplierScope;
  const supplierDetailQuery = useQuery({
    queryKey: ['fornecedor-http-detalhe', supplierScope, supplierDetail?.id],
    enabled: Boolean(showSupplierDetail && supplierDetail?.id),
    queryFn: ({ signal }) => {
      assertSupplierScope();
      return fornecedorReadApi.get(supplierDetail.id, { signal });
    },
    retry: false,
    gcTime: 0,
  });
  // Tenant masters: gate efetivo é Cadastros.Organizacional (não Cadastros.Empresa.*).
  // data-permission do Button/Input deve espelhar o mesmo gate — senão busca/+ Novo ficam "Acesso negado".
  const cadastroPerm = function(action) { return getCadastroEntityPermissionKey(ENTITY, action); };

  const COLUMNS = useMemo(function() {
    if (fornecedorHttp) return [
      { field: "codigo", label: "Código", sortable: false },
      { field: "nome", label: "Nome", sortable: false },
      { field: "razao_social", label: "Razão social", sortable: false },
      { field: "nome_fantasia", label: "Nome fantasia", sortable: false },
      { field: "status", label: "Status", sortable: false },
    ];
    if (columns && columns.length > 0) return columns;
    const FIELD_LABELS = {
      id: "ID técnico",
      codigo: "Código",
      codigo_tabela_legado: "Código legado",
      nome: "Nome",
      nome_condicao: "Nome da condição",
      forma_pagamento: "Forma de pagamento",
      ativo: "Ativo",
      documento: "CPF/CNPJ",
      cpf: "CPF",
      cnpj: "CNPJ",
      email: "E-mail",
      telefone: "Telefone",
      celular: "Celular",
      razao_social: "Razão social",
      tipo: "Tipo",
      status: "Status",
      cidade: "Município",
      uf: "UF",
    };
    if (_camposPrincipais.length > 0) {
      return _camposPrincipais.map(function(c) {
        return {
          field: c,
          label: FIELD_LABELS[c] || c.replace(/_/g, " ").replace(/\b\w/g, function(x) { return x.toUpperCase(); }),
          sortable: !priceTableHttp || c === "codigo" || c === "nome",
        };
      });
    }
    return [{ field: "nome", label: "Nome", sortable: true }, { field: "status", label: "Status", sortable: false }];
  }, [JSON.stringify(columns), JSON.stringify(_camposPrincipais), fornecedorHttp, priceTableHttp]);

  // ── estado ──────────────────────────────────────────────────────────────────
  const [sortField, setSortField] = useState("updated_date");
  const [sortDir,   setSortDir]   = useState("desc");
  const [search,    setSearch]    = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page,     setPage]     = useState(1);
  const [pageSize, setPageSize] = useState(_pageSizeProp);

  const [showForm,      setShowForm]      = useState(Boolean(startWithForm && FormComponent));
  const [editItem,      setEditItem]      = useState(null);
  const [formKey,       setFormKey]       = useState(0);
  const [isLoadingEdit, setIsLoadingEdit] = useState(false);
  const [editLoadBlocked, setEditLoadBlocked] = useState(false);
  const [editError,     setEditError]     = useState(null);
  const [isSaving,      setIsSaving]      = useState(false);

  const [selectedIds,   setSelectedIds]   = useState(function() { return new Set(); });
  const [crossPageAll,  setCrossPageAll]  = useState(false);
  const [deselectedIds, setDeselectedIds] = useState(function() { return new Set(); });

  const lastGoodData  = useRef([]);
  const lastGoodScope = useRef(null);
  const everLoadedRef = useRef(false);
  const editRequestRef = useRef(0);
  const scopeKey = ENTITY + ":" + (groupId || "") + ":" + (empresaId || "");
  const formScopeRef = useRef(scopeKey);
  const organizacionalBusy = useRef(false);
  const organizacionalEditor = useRef(null);
  useEffect(() => {
    const invalidate = () => {
      if (!organizacionalEditor.current) return;
      organizacionalEditor.current = null;
      editRequestRef.current += 1;
      setShowForm(false);
      setEditItem(null);
      setIsSaving(false);
    };
    window.addEventListener(HTTP_CONTEXT_CHANGED, invalidate);
    return () => { window.removeEventListener(HTTP_CONTEXT_CHANGED, invalidate); invalidate(); };
  }, []);
  const activeScopeRef = useRef(scopeKey);
  const previousScopeRef = useRef(scopeKey);
  activeScopeRef.current = scopeKey;

  // Troca de empresa/grupo: fecha form, limpa seleção/cache de lista e invalida carga em voo.
  // lastGoodData zerado: erro/vazio do novo escopo não reutiliza linhas do tenant anterior.
  useEffect(function() {
    if (previousScopeRef.current === scopeKey) return;
    previousScopeRef.current = scopeKey;
    formScopeRef.current = null;
    lastGoodData.current = [];
    everLoadedRef.current = false;
    const reset = buildCadastroScopeSwitchReset({ formKey: 0 });
    if (reset.bumpEditRequest) editRequestRef.current += 1;
    setIsLoadingEdit(reset.isLoadingEdit);
    setEditLoadBlocked(reset.editLoadBlocked);
    setEditError(reset.editError);
    setEditItem(reset.editItem);
    setShowForm(reset.showForm);
    setIsSaving(reset.isSaving);
    setSelectedIds(reset.selectedIds);
    setDeselectedIds(reset.deselectedIds);
    setCrossPageAll(reset.crossPageAll);
    setFormKey(function(prevKey) {
      return buildCadastroScopeSwitchReset({ formKey: prevKey }).formKey;
    });
  }, [scopeKey]);

  // Debounce busca
  const debRef = useRef(null);
  useEffect(function() {
    clearTimeout(debRef.current);
    if (search === debouncedSearch) return;
    debRef.current = setTimeout(function() { setDebouncedSearch(search); setPage(1); }, 350);
    return function() { clearTimeout(debRef.current); };
  }, [search, debouncedSearch]);

  // Contagem — erro ≠ zero; loading ≠ 0: total desconhecido até number validado (Codex P1 a9948387).
  const { counts, isLoading: countsLoading, countsUnavailable: legacyCountsUnavailable } = useEntityCounts(ENTITY && !canonicalRead ? [ENTITY] : []);
  const countsUnavailable = canonicalRead || legacyCountsUnavailable;
  const rawEntityCount = counts && Object.prototype.hasOwnProperty.call(counts, ENTITY)
    ? counts[ENTITY]
    : undefined;
  const countKnown = !countsUnavailable
    && typeof rawEntityCount === "number"
    && Number.isSafeInteger(rawEntityCount)
    && rawEntityCount >= 0;
  const totalCount = countKnown ? rawEntityCount : null;

  useEffect(function() {
    if (countsUnavailable && crossPageAll) {
      setCrossPageAll(false);
      setDeselectedIds(new Set());
      setSelectedIds(new Set());
    }
  }, [countsUnavailable, crossPageAll]);

  const buildAuditPayload = useCallback(function(extra) {
    return Object.assign({
      origem: "VisualizadorUniversalEntidadeV24",
      entidade: ENTITY,
      titulo: TITULO,
      contexto_valido: contextoValido,
      groupId: groupId || null,
      empresaId: empresaId || null,
      permissao_visualizar: canViewCadastro,
      permissao_criar: canCreateCadastro,
      permissao_editar: canEditCadastro,
      permissao_excluir: canDeleteCadastro,
      total_conhecido: totalCount
    }, extra || {});
  }, [ENTITY, TITULO, contextoValido, groupId, empresaId, canViewCadastro, canCreateCadastro, canEditCadastro, canDeleteCadastro, totalCount]);

  const auditCadastroEvent = useCallback(async function(acao, descricao, extra) {
    try {
      const payload = buildAuditPayload(extra);
      const operador = await base44.auth.me().catch(function() { return null; });
      await createInContext("AuditLog", {
        usuario: operador?.full_name || operador?.email || "Usuario local",
        usuario_id: operador?.id || null,
        acao,
        modulo: "Cadastros Gerais",
        tipo_auditoria: "cadastro",
        entidade: ENTITY,
        descricao,
        empresa_id: empresaId || null,
        group_id: groupId || null,
        grupo_id: groupId || null,
        dados_anteriores: payload.dados_anteriores || payload.antes || null,
        dados_novos: payload.dados_novos || payload.depois || payload,
        data_hora: new Date().toISOString(),
        sucesso: typeof payload.sucesso === "boolean" ? payload.sucesso : (acao !== "Bloqueio" && acao !== "Falha")
      });
    } catch (error) {
      console.error('[VisualizadorUniversalEntidade] Falha ao auditar acao', error);
    }
  }, [ENTITY, empresaId, groupId, createInContext, buildAuditPayload]);


  const skip = (page - 1) * pageSize;

  // Filtro canonico multiempresa (empresa + grupo = $and; nunca $or aberto com group_id solto)
  // Tenant masters (Empresa/GrupoEmpresarial): consolidam por group_id; nunca filtram por empresa_id do contexto.
  const readFilter = useMemo(function() {
    if (!groupId && !empresaId) {
      return { id: "__escopo_multiempresa_obrigatorio__" };
    }
    const tenantMaster = isTenantMasterEntity(ENTITY);
    const ctxCampo = ENTITY_CONTEXT_FIELD[ENTITY] || "empresa_id";
    // GrupoEmpresarial: o registro mestre tem id === groupId e pode não ter group_id espelhado.
    const grupoSelfOr = (ENTITY === "GrupoEmpresarial" && groupId) ? [{ id: groupId }] : [];
    return buildMultiempresaReadFilter({
      groupId,
      empresaId: tenantMaster ? null : empresaId,
      ctxField: ctxCampo,
      shared: ENTITY === "Cliente" || SHARED_ENTITIES.has(ENTITY),
      empresaIdsDoGrupo: (!tenantMaster && !empresaId && Array.isArray(empresasDoGrupo))
        ? empresasDoGrupo.map(function(e) { return e.id; }).filter(Boolean)
        : [],
      rest: {},
      extraGroupOr: grupoSelfOr,
    });
  }, [ENTITY, empresaId, groupId, empresasDoGrupo]);

  const backendSortField = UNSORTABLE_BACKEND.has(sortField) ? "updated_date" : sortField;
  const backendSortDir   = sortDir;

  const queryKey = useMemo(
    function() {
      const legacyKey = ["viz-v33", ENTITY, sortField, sortDir, page, pageSize, debouncedSearch, empresaId, groupId];
      return scopedPageRead ? [...legacyKey, supplierScope] : legacyKey;
    },
    [ENTITY, sortField, sortDir, page, pageSize, debouncedSearch, empresaId, groupId, scopedPageRead, supplierScope]
  );
  const visibleScope = JSON.stringify([ENTITY, groupId, empresaId, debouncedSearch, scopedPageRead ? supplierScope : null]);
  // Limpa cache no render ao trocar tenant/busca — evita um frame com linhas do contexto anterior.
  if (lastGoodScope.current !== visibleScope) {
    lastGoodScope.current = visibleScope;
    lastGoodData.current = [];
    everLoadedRef.current = false;
  }

  // ── query principal ──────────────────────────────────────────────────────────
  // placeholderData garante que a lista NÃO desaparece durante sort/paginação/exclusão
  const { data: rawItems, isFetching, isError, status, error: listError } = useQuery({
    queryKey: queryKey,
    queryFn: async function({ signal }) {
      if (!ENTITY) return [];
      if (produtoHttp) {
        assertSupplierScope();
        const result = await getHttpProdutoApi().listCatalogPage({
          search: debouncedSearch?.trim(), limit: pageSize, offset: skip, signal,
        });
        assertSupplierScope();
        if (signal?.aborted) throw new DOMException('Consulta cancelada', 'AbortError');
        const { data, meta } = result || {};
        if (!Array.isArray(data) || !Number.isSafeInteger(meta?.total) || meta.total < 0 ||
            typeof meta.hasMore !== 'boolean') throw new Error('PRODUTO_PAGE_INVALID');
        return { items: data, total: meta.total, hasMore: meta.hasMore };
      }
      if (priceTableHttp) {
        assertSupplierScope();
        const orderBy = ['nome', 'codigo'].includes(sortField) ? sortField : 'created_at';
        const api = createHttpApiClient({ getScope: () => readErpHttpSession() || {} }).tabelasPreco;
        const result = await api.list({
          search: debouncedSearch?.trim(), limit: pageSize, offset: skip, order_by: orderBy, order_dir: sortDir,
        }, { signal });
        assertSupplierScope();
        const { data, meta } = result || {};
        if (!Array.isArray(data) || !Number.isSafeInteger(meta?.total) || meta.total < data.length ||
            typeof meta.hasMore !== 'boolean') throw new Error('TABELA_PRECO_PAGE_INVALID');
        return { items: data, total: meta.total, hasMore: meta.hasMore };
      }
      if (fornecedorHttp) {
        assertSupplierScope();
        const result = await fornecedorReadApi.list({ search: debouncedSearch?.trim(), limit: pageSize, offset: skip, signal });
        if (!Array.isArray(result?.items) || typeof result.hasMore !== 'boolean') throw new Error('FORNECEDOR_PAGE_INVALID');
        return result;
      }
      if (clienteHttpPage) assertSupplierScope();
      const request = {
        entityName: ENTITY,
        filter: readFilter,
        group_id: groupId,
        empresa_id: empresaId,
        search: debouncedSearch && debouncedSearch.trim() ? debouncedSearch.trim() : undefined,
        sortField: backendSortField,
        sortDirection: backendSortDir,
        limit: pageSize,
        skip: skip,
      };
      const res = clienteHttpPage
        ? await listHttpClientePage(request, signal)
        : await base44.functions.invoke("entityListSorted", request);
      if (clienteHttpPage) {
        assertSupplierScope();
        if (signal?.aborted) throw new DOMException('Consulta cancelada', 'AbortError');
        if (!Array.isArray(res?.data) || !Number.isSafeInteger(res.meta?.total) ||
            res.meta.total < res.data.length || typeof res.meta.hasMore !== 'boolean') throw new Error('CLIENTE_PAGE_INVALID');
        return { items: res.data, total: res.meta.total, hasMore: res.meta.hasMore };
      }
      return Array.isArray(res && res.data) ? res.data : [];
    },
    staleTime: 0,
    gcTime: 300000,
    retry: 2,
    retryDelay: function(attempt) { return Math.min(500 * (attempt + 1), 2000); },
    refetchOnWindowFocus: false,
    refetchOnMount: 'always',
    placeholderData: function(prev, previousQuery) {
      if (scopedPageRead) return undefined;
      return getScopedCadastroPlaceholder(prev, previousQuery?.queryKey, queryKey);
    },
    // HTTP + Cliente sem piloto: não consultar store local (evita lista vazia como “sucesso”).
    enabled: !!ENTITY && contextoValido && canViewCadastro && !clienteHttpSemPiloto && (!scopedPageRead || supplierMatches) && (!priceTableHttp || !!empresaId),
  });
  const canonicalCatalogTotal = (produtoHttp || priceTableHttp) && supplierMatches && canViewCadastro && !isError ? rawItems?.total : undefined;
  const clientePageTotal = clienteHttpPage && supplierMatches && canViewCadastro && !isError ? rawItems?.total : undefined;

  // items: estabilidade total — nunca desaparece durante sort/paginação/exclusão
  const items = useMemo(function() {
    if (scopedPageRead) return supplierMatches && canViewCadastro && Array.isArray(rawItems?.items) ? rawItems.items : [];
    const arr = Array.isArray(rawItems) ? rawItems : [];
    if (arr.length > 0) {
      lastGoodData.current = arr;
      everLoadedRef.current = true;
      return arr;
    }
    // CORREÇÃO: cobre janela entre queryKey-change e isFetching=true (status='pending')
    // Mostra lastGoodData em QUALQUER estado de transição para evitar lista sumir
    if (lastGoodData.current.length > 0) {
      // Ainda carregando (fetch em progresso ou em fila)
      if (isFetching || status === 'pending') return lastGoodData.current;
      // Erro temporário: mantém cache
      if (isError) return lastGoodData.current;
      // status='success' + arr=[] → genuinamente vazio (ex: filtro sem resultados)
      // Não retorna lastGoodData para mostrar estado vazio real
    }
    if (isError && lastGoodData.current.length === 0) return [];
    // Fetch completo e retornou [] genuíno
    everLoadedRef.current = true;
    lastGoodData.current = [];
    return [];
  }, [rawItems, isFetching, isError, status, scopedPageRead, supplierMatches, canViewCadastro]);

  // Reset do cache quando muda de entidade, empresa, grupo ou busca
  // NÃO reseta ao mudar sort/page para manter estabilidade visual
  useEffect(function() {
    lastGoodData.current = [];
    everLoadedRef.current = false;
    setPage(1);
  }, [ENTITY, empresaId, groupId, debouncedSearch]);

  // Subscribe para invalidar quando houver mudanças na entidade
  useEffect(function() {
    if (!ENTITY) return;
    const api = base44.entities && base44.entities[ENTITY];
    if (!api || !api.subscribe) return;
    const unsub = api.subscribe(function() { invalidateAll(queryClient, ENTITY); });
    return function() { if (typeof unsub === "function") unsub(); };
  }, [ENTITY, queryClient]);

  // ── ordenação ────────────────────────────────────────────────────────────────
  const handleSort = useCallback(function(field) {
    setSortDir(function(prev) { return sortField === field ? (prev === "desc" ? "asc" : "desc") : "asc"; });
    setSortField(field);
    setPage(1);
  }, [sortField]);

  const handleSortDropdown = useCallback(function(value) {
    const idx = value.lastIndexOf("|");
    if (idx < 0) return;
    setSortField(value.slice(0, idx));
    setSortDir(value.slice(idx + 1));
    setPage(1);
  }, []);

  // ── formulário ───────────────────────────────────────────────────────────────
  const handleCloseForm = useCallback(function(wasSaved) {
    organizacionalEditor.current = null;
    editRequestRef.current += 1;
    formScopeRef.current = null;
    setShowForm(false);
    setEditItem(null);
    setEditError(null);
    setEditLoadBlocked(false);
    setIsLoadingEdit(false);
    if (wasSaved) {
      // Novos cadastros no topo: sort por updated_date desc, mantém lastGoodData
      setSortField("updated_date");
      setSortDir("desc");
      setPage(1);
    }
    // Invalida DEPOIS de ajustar o estado para garantir query correta no refetch
    setTimeout(function() { invalidateAll(queryClient, ENTITY); }, 50);
  }, [ENTITY, queryClient]);

  const organizacionalBinding = organizacionalEditor.current;
  const handlePersistSubmit = useCallback(async function(formData) {
    if (!formData || !ENTITY) return;
    try {
      assertCadastroFormScopeCurrent({
        formScope: formScopeRef.current,
        renderedScope: scopeKey,
        activeScope: activeScopeRef.current,
      });
    } catch (error) {
      await auditCadastroEvent("Bloqueio", "Salvamento bloqueado após troca de contexto", {
        registro_id: (editItem && editItem.id) || formData.id || null,
        sucesso: false,
        motivo: "escopo_alterado",
      });
      throw error;
    }
    if (isHttpBackendMode && isTenantMasterEntity(ENTITY)) {
      if (organizacionalBusy.current) return;
      if (!editItem?.id || isLoadingEdit || editLoadBlocked || !canEditCadastro || formData._action) {
        throw new Error('Edicao organizacional indisponivel para este registro/acao.');
      }
      const opened = readErpHttpSession();
      if (!organizacionalBinding || organizacionalEditor.current !== organizacionalBinding
          || organizacionalBinding.id !== editItem.id || !opened
          || ['token', 'actorId', 'groupId', 'empresaId', 'scopeType'].some(k => opened[k] !== organizacionalBinding.session?.[k])) {
        alert('Contexto alterado desde a abertura. Reabra o cadastro.');
        throw new Error('Editor organizacional obsoleto.');
      }
      const generation = editRequestRef.current;
      let changed = false;
      const invalidate = () => { changed = true; };
      const current = () => {
        const active = readErpHttpSession();
        return !changed && organizacionalEditor.current === organizacionalBinding && generation === editRequestRef.current && active && opened
          && ['token', 'actorId', 'groupId', 'empresaId', 'scopeType'].every(k => active[k] === opened[k]);
      };
      if (!opened || opened.groupId !== groupId || (opened.empresaId || null) !== (empresaId || null)) throw new Error('Sessao/contexto alterado. Reabra o cadastro.');
      organizacionalBusy.current = true;
      window.addEventListener(HTTP_CONTEXT_CHANGED, invalidate);
      setIsSaving(true);
      try {
        const payload = buildOrganizacionalPatch(ENTITY, editItem, formData);
        if (!current()) throw new Error('Contexto alterado.');
        await base44.entities[ENTITY].update(editItem.id, payload);
        // Backend owns the transaction and audit. Never stamp a tenant-master company locally.
        if (current()) { setIsSaving(false); handleCloseForm(true); }
      } catch (error) {
        if (current()) alert('Erro ao salvar: ' + error.message);
        throw error;
      } finally {
        window.removeEventListener(HTTP_CONTEXT_CHANGED, invalidate);
        organizacionalBusy.current = false;
        if (current()) setIsSaving(false);
      }
      return;
    }
    if (formData._action === "delete") {
      if (!canDeleteCadastro) {
        await auditCadastroEvent("Bloqueio", "Tentativa de excluir cadastro pelo formulario sem permissao", { registro_id: formData.id || null, permissao: cadastroPerm('excluir'), sucesso: false });
        throw new Error("Sem permissao para excluir.");
      }
      if (formData.id) {
        try {
          await deleteInContext(ENTITY, formData.id);
          await auditCadastroEvent("Exclusao", "Cadastro excluido pelo formulario", { registro_id: formData.id, antes: editItem || formData, acao_sensivel: true });
        } catch (e) {
          await auditCadastroEvent("Falha", "Falha ao excluir cadastro pelo formulario", { registro_id: formData.id, erro: (e && e.message) || String(e), sucesso: false, acao_sensivel: true });
        }
      }
      handleCloseForm(true);
      return;
    }
    if (editItem && editItem.id && !canEditCadastro) {
      await auditCadastroEvent("Bloqueio", "Tentativa de editar cadastro sem permissao", { registro_id: editItem.id, permissao: cadastroPerm('editar'), sucesso: false });
      throw new Error("Sem permissao para editar.");
    }
    if ((!editItem || !editItem.id) && !canCreateCadastro) {
      await auditCadastroEvent("Bloqueio", "Tentativa de criar cadastro sem permissao", { permissao: cadastroPerm('criar'), sucesso: false });
      throw new Error("Sem permissao para criar.");
    }
    if (isLoadingEdit || editLoadBlocked) {
      await auditCadastroEvent("Bloqueio", "Salvamento bloqueado por carregamento incompleto", {
        registro_id: (editItem && editItem.id) || formData.id || null,
        sucesso: false,
      });
      throw new Error("Carregamento incompleto do registro. Salvamento bloqueado.");
    }
    setIsSaving(true);
    try {
      const clean = buildCadastroEditSavePayload(ENTITY, editItem, formData, { groupId, empresaId });
      if (editItem && editItem.id) {
        await updateInContext(ENTITY, editItem.id, clean, ENTITY_CONTEXT_FIELD[ENTITY] || "empresa_id");
        await auditCadastroEvent("Edicao", "Cadastro editado pelo formulario", { registro_id: editItem.id, antes: editItem, depois: clean, acao_sensivel: true });
      } else {
        const created = await createInContext(ENTITY, clean, ENTITY_CONTEXT_FIELD[ENTITY] || "empresa_id");
        await auditCadastroEvent("Criacao", "Cadastro criado pelo formulario", { registro_id: (created && created.id) || clean.id || null, depois: clean, acao_sensivel: true });
      }
      handleCloseForm(true);
    } catch (e) {
      await auditCadastroEvent("Falha", "Falha ao salvar cadastro pelo formulario", { registro_id: (editItem && editItem.id) || formData.id || null, erro: (e && e.message) || String(e), sucesso: false, acao_sensivel: true });
      alert("Erro ao salvar: " + ((e && e.message) || String(e)));
    } finally {
      setIsSaving(false);
    }
  }, [ENTITY, editItem, empresaId, groupId, scopeKey, handleCloseForm, canCreateCadastro, canEditCadastro, canDeleteCadastro, createInContext, updateInContext, deleteInContext, auditCadastroEvent, isLoadingEdit, editLoadBlocked, organizacionalBinding]);

  const handleNewItem = useCallback(function() {
    if (!contextoValido) {
      auditCadastroEvent("Bloqueio", "Tentativa de criar cadastro sem contexto grupo/empresa", { motivo: "sem_contexto" });
      alert("Selecione um grupo ou empresa antes de criar.");
      return;
    }
    if (!canCreateCadastro) {
      auditCadastroEvent("Bloqueio", "Tentativa de criar cadastro sem permissao", { permissao: cadastroPerm('criar') });
      alert("Sem permissao para criar.");
      return;
    }
    auditCadastroEvent("Visualizacao", "Formulario de criacao aberto", { origem: "VisualizadorUniversalEntidadeV24" });
    formScopeRef.current = scopeKey;
    editRequestRef.current += 1;
    setIsLoadingEdit(false);
    setEditLoadBlocked(false);
    setEditItem(null);
    setEditError(null);
    setFormKey(function(k) { return k + 1; });
    setShowForm(true);
  }, [ENTITY, auditCadastroEvent, canCreateCadastro, contextoValido, scopeKey]);

  const handleEditItem = useCallback(async function(item, navigationIsCurrent = () => true) {
    if (!navigationIsCurrent()) return false;
    if (!item || !item.id) return;
    if (!contextoValido) {
      auditCadastroEvent("Bloqueio", "Tentativa de editar cadastro sem contexto grupo/empresa", { registro_id: item.id, motivo: "sem_contexto" });
      alert("Selecione um grupo ou empresa antes de editar.");
      return;
    }
    if (!canEditCadastro) {
      auditCadastroEvent("Bloqueio", "Tentativa de editar cadastro sem permissao", { registro_id: item.id, permissao: cadastroPerm('editar') });
      alert("Sem permissao para editar.");
      return;
    }
    formScopeRef.current = scopeKey;
    const request = ++editRequestRef.current;
    organizacionalEditor.current = isHttpBackendMode && isTenantMasterEntity(ENTITY)
      ? Object.freeze({ id: item.id, session: Object.freeze({ ...readErpHttpSession() }) }) : null;
    const requestedScope = scopeKey;
    const stillCurrent = function() {
      return navigationIsCurrent() && isEditRequestCurrent({
        request: request,
        current: editRequestRef.current,
        requestedScope: requestedScope,
        activeScope: activeScopeRef.current,
      });
    };
    setEditError(null);
    setEditLoadBlocked(false);

    // Empresa: nunca abrir com projeção da grade — lê completo antes do form (#227).
    if (ENTITY === "Empresa") {
      setIsLoadingEdit(true);
      setShowForm(false);
      try {
        const complete = await loadEmpresaForEdit({
          id: item.id,
          groupId: groupId,
          empresaId: (contextoCanonico && contextoCanonico.scopeType === "empresa") ? empresaId : null,
          fetchById: function(id) { return base44.entities.Empresa.get(id); },
        });
        if (!stillCurrent()) return;
        const classified = classifyCadastroEditLoad({
          entityName: ENTITY,
          expectedId: item.id,
          listRow: item,
          fullRecord: complete,
        });
        if (classified.kind !== "ok") {
          setEditLoadBlocked(true);
          setEditError(classified.message);
          await auditCadastroEvent("Falha", "Leitura completa para edicao de Empresa incompleta", {
            registro_id: item.id, sucesso: false, motivo: classified.kind,
          });
          return;
        }
        setEditItem(JSON.parse(JSON.stringify(mergeCadastroEditHydration(item, complete))));
        setEditLoadBlocked(false);
        setEditError(classified.message);
        auditCadastroEvent("Visualizacao", "Formulario de edicao aberto com carga completa", {
          registro_id: item.id, origem: "VisualizadorUniversalEntidadeV24",
        });
        setFormKey(function(k) { return k + 1; });
        setShowForm(true);
      } catch (error) {
        if (!stillCurrent()) return;
        console.error("[VisualizadorUniversalEntidade] Falha ao carregar Empresa completa", error);
        const failed = classifyCadastroEditLoad({
          entityName: ENTITY,
          expectedId: item.id,
          listRow: item,
          loadError: error,
        });
        setEditItem(null);
        setEditLoadBlocked(true);
        setEditError(failed.message);
        await auditCadastroEvent("Falha", "Leitura completa para edicao de Empresa falhou", {
          registro_id: item.id, sucesso: false, motivo: "load_failed",
          erro: (error && error.message) || String(error),
        });
        alert("Nao foi possivel abrir a edicao: " + ((error && error.message) || String(error)));
      } finally {
        if (stillCurrent()) setIsLoadingEdit(false);
      }
      return;
    }

    // Demais cadastros: abre com row e hidrata via getInContext (#226).
    auditCadastroEvent("Visualizacao", "Formulario de edicao aberto", { registro_id: item.id, origem: "VisualizadorUniversalEntidadeV24" });
    setEditItem(JSON.parse(JSON.stringify(item)));
    setIsLoadingEdit(true);
    setFormKey(function(k) { return k + 1; });
    setShowForm(true);
    try {
      const full = await getInContext(ENTITY, item.id, ENTITY_CONTEXT_FIELD[ENTITY] || "empresa_id");
      if (!stillCurrent()) return;
      assertCadastroRecordInTenant(ENTITY, full, {
        groupId: (contextoCanonico && contextoCanonico.groupId) || groupId,
        empresaId: (contextoCanonico && contextoCanonico.empresaId) || empresaId,
        scopeType: (contextoCanonico && contextoCanonico.scopeType) || null,
      }, ENTITY_CONTEXT_FIELD[ENTITY] || "empresa_id");
      const classified = classifyCadastroEditLoad({
        entityName: ENTITY,
        expectedId: item.id,
        listRow: item,
        fullRecord: full,
      });
      if (classified.kind !== "ok") {
        setEditLoadBlocked(true);
        setEditError(classified.message);
        setEditItem(JSON.parse(JSON.stringify(mergeCadastroEditHydration(item, full || {}))));
        return;
      }
      setEditItem(JSON.parse(JSON.stringify(mergeCadastroEditHydration(item, full))));
      setEditLoadBlocked(false);
      setEditError(classified.message);
      setFormKey(function(k) { return k + 1; });
      return true;
    } catch (error) {
      if (!stillCurrent()) return;
      console.error("[VisualizadorUniversalEntidade] Falha ao carregar registro completo", error);
      const failed = classifyCadastroEditLoad({
        entityName: ENTITY,
        expectedId: item.id,
        listRow: item,
        loadError: error,
      });
      setEditLoadBlocked(true);
      setEditError(failed.message);
      return false;
    } finally {
      if (stillCurrent()) setIsLoadingEdit(false);
    }
  }, [ENTITY, auditCadastroEvent, canEditCadastro, contextoValido, groupId, empresaId, getInContext, contextoCanonico, scopeKey]);

  const initialNavigation = useClienteCadastroNavigation({
    entityName: ENTITY, id: initialRecordId, requestId: reopenRequestId, receipt: navigationReceipt,
    groupId, empresaId, canView: canViewCadastro, canEdit: canEditCadastro, permissionsLoading,
    openRecord: handleEditItem, closeRecord: handleCloseForm,
  });

  const formProps = useMemo(
    function() {
      return buildFormProps(editItem, handleCloseForm, isSelfManaged ? handleCloseForm : handlePersistSubmit, {
        isSubmitting: isSaving,
        isLoadingRecord: isLoadingEdit,
        loadIncomplete: editLoadBlocked,
      });
    },
    [editItem, handleCloseForm, isSelfManaged, handlePersistSubmit, isSaving, isLoadingEdit, editLoadBlocked]
  );

  // ── exclusão unitária ────────────────────────────────────────────────────────
  const handleDelete = useCallback(async function(item) {
    const label = item.nome || item.razao_social || item.nome_completo || item.descricao || item.id;
    if (!window.confirm('Regra-Mae: confirma excluir "' + label + '" de ' + TITULO + '? Esta acao sensivel sera auditada.')) return;
    if (!contextoValido) {
      await auditCadastroEvent("Bloqueio", "Tentativa de excluir cadastro sem contexto grupo/empresa", { registro_id: item.id, motivo: "sem_contexto", sucesso: false, acao_sensivel: true });
      alert("Selecione um grupo ou empresa antes de excluir.");
      return;
    }
    if (!canDeleteCadastro) {
      await auditCadastroEvent("Bloqueio", "Tentativa de excluir cadastro sem permissao", { registro_id: item.id, permissao: cadastroPerm('excluir'), sucesso: false, acao_sensivel: true });
      alert("Sem permissao para excluir.");
      return;
    }
    try {
      await deleteInContext(ENTITY, item.id);
      await auditCadastroEvent("Exclusao", "Cadastro excluido pela grade", { registro_id: item.id, antes: item, acao_sensivel: true });
    }
    catch (e) {
      await auditCadastroEvent("Falha", "Falha ao excluir cadastro pela grade", { registro_id: item.id, erro: (e && e.message) || String(e), sucesso: false, acao_sensivel: true });
      alert("Erro: " + ((e && e.message) || String(e)));
      return;
    }
    // Atualiza lastGoodData imediatamente (remove item deletado da lista visivel)
    lastGoodData.current = lastGoodData.current.filter(function(i) { return i.id !== item.id; });
    setSelectedIds(function(prev) { const n = new Set(prev); n.delete(item.id); return n; });
    if (items.length <= 1 && page > 1) setPage(function(p) { return Math.max(1, p - 1); });
    invalidateAll(queryClient, ENTITY);
  }, [ENTITY, TITULO, queryClient, items.length, page, canDeleteCadastro, contextoValido, deleteInContext, auditCadastroEvent]);

  // ── exclusão em massa ────────────────────────────────────────────────────────
  const handleDeleteSelected = useCallback(async function() {
    if (!contextoValido) {
      await auditCadastroEvent("Bloqueio", "Tentativa de exclusao em lote sem contexto grupo/empresa", { motivo: "sem_contexto", sucesso: false, acao_sensivel: true });
      alert("Selecione um grupo ou empresa antes de excluir.");
      return;
    }
    if (!canDeleteCadastro) {
      await auditCadastroEvent("Bloqueio", "Tentativa de exclusao em lote sem permissao", { permissao: cadastroPerm('excluir'), sucesso: false, acao_sensivel: true });
      alert("Sem permissao para excluir.");
      return;
    }
    if (crossPageAll && !countKnown) {
      await auditCadastroEvent("Bloqueio", "Exclusao em lote bloqueada: contagem indisponivel", { sucesso: false, acao_sensivel: true });
      alert("Contagem indisponivel — nao e possivel excluir todas as paginas sem total confirmado.");
      return;
    }
    const effCount = crossPageAll
      ? Math.max(0, totalCount - deselectedIds.size)
      : selectedIds.size;
    if (effCount === 0) return;

    const msg = (crossPageAll && effCount > items.length)
      ? "Regra-Mae: isso ira excluir " + effCount + " registro(s) de " + TITULO + " permanentemente em todas as paginas. Esta acao sera auditada.\nDeseja continuar?"
      : "Regra-Mae: confirmar exclusao de " + effCount + " registro(s) de " + TITULO + "? Esta acao sera auditada.";
    if (!window.confirm(msg)) return;

    try {
      let idsToDelete = [];
      if (crossPageAll) {
        let skipAcc = 0;
        while (true) {
          const res = await base44.functions.invoke("entityListSorted", {
            entityName: ENTITY,
            filter: readFilter,
            group_id: groupId,
            empresa_id: empresaId,
            sortField: "id", sortDirection: "asc",
            limit: 500, skip: skipAcc,
          });
          const arr = Array.isArray(res && res.data) ? res.data : [];
          if (!arr.length) break;
          arr.forEach(function(i) { if (i.id && !deselectedIds.has(i.id)) idsToDelete.push(i.id); });
          if (arr.length < 500) break;
          skipAcc += 500;
        }
      } else {
        idsToDelete = Array.from(selectedIds);
      }

      if (!idsToDelete.length) { alert("Nenhum registro encontrado para excluir."); return; }

      for (let i = 0; i < idsToDelete.length; i += 20) {
        await Promise.all(
          idsToDelete.slice(i, i + 20).map(function(id) {
            return deleteInContext(ENTITY, id).catch(function(error) {
              console.error('[VisualizadorUniversalEntidade] Falha na exclusao em lote', error);
              throw error;
            });
          })
        );
      }
      await auditCadastroEvent("Exclusao em lote", "Cadastros excluidos pela grade", {
        quantidade: idsToDelete.length,
        ids_amostra: idsToDelete.slice(0, 50),
        selecionou_todas_paginas: crossPageAll,
        acao_sensivel: true
      });
    } catch (e) {
      await auditCadastroEvent("Falha", "Falha na exclusao em lote pela grade", { erro: (e && e.message) || String(e), sucesso: false, acao_sensivel: true });
      alert("Erro ao excluir: " + ((e && e.message) || String(e)));
      return;
    }

    setSelectedIds(new Set());
    setDeselectedIds(new Set());
    setCrossPageAll(false);
    setPage(1);
    invalidateAll(queryClient, ENTITY);
  }, [ENTITY, TITULO, crossPageAll, totalCount, countKnown, selectedIds, deselectedIds, readFilter, queryClient, items.length, deleteInContext, canDeleteCadastro, contextoValido, auditCadastroEvent]);

  // ── seleção ──────────────────────────────────────────────────────────────────
  const isItemSelected = useCallback(function(id) {
    return crossPageAll ? !deselectedIds.has(id) : selectedIds.has(id);
  }, [crossPageAll, deselectedIds, selectedIds]);

  const handleItemCheck = useCallback(function(id, checked) {
    if (crossPageAll) {
      setDeselectedIds(function(prev) {
        const n = new Set(prev);
        if (checked) n.delete(id); else n.add(id);
        return n;
      });
    } else {
      setSelectedIds(function(prev) {
        const n = new Set(prev);
        if (checked) n.add(id); else n.delete(id);
        return n;
      });
    }
  }, [crossPageAll]);

  const allPageSelected  = items.length > 0 && items.every(function(i) { return isItemSelected(i.id); });
  const somePageSelected = items.some(function(i) { return isItemSelected(i.id); });

  const handleToggleSelectPage = useCallback(function() {
    if (crossPageAll) {
      setDeselectedIds(function(prev) {
        const n = new Set(prev);
        if (allPageSelected) items.forEach(function(i) { n.add(i.id); });
        else items.forEach(function(i) { n.delete(i.id); });
        return n;
      });
    } else if (allPageSelected) {
      setSelectedIds(function(prev) { const n = new Set(prev); items.forEach(function(i) { n.delete(i.id); }); return n; });
    } else {
      setSelectedIds(function(prev) { const n = new Set(prev); items.forEach(function(i) { n.add(i.id); }); return n; });
    }
  }, [crossPageAll, allPageSelected, items]);

  const handleActivateCrossPage = useCallback(function() {
    if (!countKnown) return;
    setCrossPageAll(true); setDeselectedIds(new Set()); setSelectedIds(new Set());
  }, [countKnown]);
  const handleCancelSelection = useCallback(function() {
    setCrossPageAll(false); setDeselectedIds(new Set()); setSelectedIds(new Set());
  }, []);

  function getSortIcon(field) {
    if (sortField !== field) return <ChevronsUpDown className="w-3 h-3 text-slate-400" />;
    if (sortDir === "desc") return <ChevronDown className="w-3.5 h-3.5 text-blue-500" />;
    return <ChevronUp className="w-3.5 h-3.5 text-blue-500" />;
  }

  const effSelectedCount = (crossPageAll && countKnown) ? Math.max(0, totalCount - deselectedIds.size) : selectedIds.size;
  const showCrossPageBanner = countKnown && !crossPageAll && selectedIds.size > 0 && allPageSelected && totalCount > items.length;

  // ─── RENDER ───────────────────────────────────────────────────────────────────
  if (!canViewCadastro) {
    return (
      <div className="w-full h-full flex items-center justify-center p-6">
        <div className="rounded-sm border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Seu perfil nao tem permissao para visualizar {TITULO}.
        </div>
      </div>
    );
  }

  const renderTableBody = function() {
    // Skeleton apenas na carga inicial absoluta (nunca durante sort/paginação)
  const isInitialLoad = isFetching && !everLoadedRef.current && lastGoodData.current.length === 0;
    if (isInitialLoad) {
      return (
        <div className="space-y-1.5 p-3">
          {[...Array(8)].map(function(_, i) {
            return <Skeleton key={i} className={"h-8 rounded-sm " + (i % 3 === 0 ? "w-3/4" : "w-full")} />;
          })}
        </div>
      );
    }
    if (clienteHttpSemPiloto) {
      return (
        <div
          className="flex flex-col items-center justify-center h-40 text-amber-800 gap-2 px-4"
          data-fonte-estado="http-piloto-cliente-off"
          role="status"
        >
          <AlertCircle className="w-7 h-7 text-amber-600" />
          <span className="text-sm text-center font-medium">Fonte BFF indisponível para Cliente</span>
          <span className="text-xs text-center text-amber-700">
            Modo HTTP ativo, mas o piloto Cliente está desligado. A lista local/sintética não é usada — isto não é lista vazia nem erro de rede.
          </span>
        </div>
      );
    }
    if (!canViewCadastro) {
      return (
        <div className="flex flex-col items-center justify-center h-40 text-slate-500 gap-2" data-fonte-estado="sem-permissao" role="status">
          <AlertCircle className="w-7 h-7" />
          <span className="text-sm text-center">Sem permissão para visualizar este cadastro.</span>
        </div>
      );
    }
    if (isError && items.length === 0 && !isFetching) {
      return (
        <div className="flex flex-col items-center justify-center h-40 text-red-500 gap-2" data-fonte-estado="erro-api">
          <AlertCircle className="w-7 h-7" />
          <span className="text-sm">Erro ao carregar dados.</span>
          <button
            className="text-xs underline text-red-400"
            onClick={function() { lastGoodData.current = []; everLoadedRef.current = false; invalidateAll(queryClient, ENTITY); }}
          >
            Tentar novamente
          </button>
        </div>
      );
    }
    if (priceTableHttp && !empresaId) {
      return <p role="status" className="p-4">Selecione uma Empresa para consultar preços oficiais.</p>;
    }
    if (scopedPageRead && !supplierMatches) {
      return <p role="status" className="p-4" data-fonte-estado="aguardando-contexto">Aguarde a confirmação do contexto.</p>;
    }
    if (clienteHttpPage && status === 'pending') {
      return <p role="status" className="p-4">Aguardando a consulta de Clientes.</p>;
    }
    if (items.length === 0 && !isFetching) {
      let emptyMsg = debouncedSearch
        ? "Nenhum resultado para \"" + debouncedSearch + "\""
        : "Nenhum registro de " + TITULO;
      if (!debouncedSearch && clienteFonteLocalOnly) {
        emptyMsg = "Modo local — store local vazio. Não é a listagem da API HML.";
      }
      return (
        <div
          className="flex flex-col items-center justify-center h-40 text-slate-400 gap-2"
          data-fonte-estado={debouncedSearch ? "busca-vazia" : "lista-vazia"}
        >
          <Search className="w-7 h-7 opacity-30" />
          <span className="text-sm text-center px-4">{emptyMsg}</span>
        </div>
      );
    }
    return (
      <table className="w-full text-sm table-auto">
        <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 z-10">
          <tr>
            <th className="px-3 py-2.5 text-center w-8">
              <input
                type="checkbox"
                ref={function(el) { if (el) el.indeterminate = somePageSelected && !allPageSelected; }}
                checked={allPageSelected}
                onChange={handleToggleSelectPage}
                disabled={!contextoValido || !canDeleteCadastro}
                data-permission={cadastroPerm("excluir")}
                data-sensitive="true"
                className="w-4 h-4 cursor-pointer accent-blue-600"
              />
            </th>
            {COLUMNS.map(function(col) {
              return (
                <th
                  key={col.field}
                  className={"px-3 py-2.5 text-left font-semibold text-slate-600 whitespace-nowrap select-none" + (col.sortable !== false ? " cursor-pointer hover:bg-slate-100 transition-colors" : "")}
                  onClick={function() { if (!produtoHttp && col.sortable !== false) handleSort(col.field); }}
                >
                  <div className="flex items-center gap-1">
                    <span>{col.label}</span>
                    {col.sortable !== false && getSortIcon(col.field)}
                  </div>
                </th>
              );
            })}
            <th className="px-3 py-2.5 text-center w-20 font-semibold text-slate-600">Ações</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {items.map(function(item) {
            const checked = isItemSelected(item.id);
            return (
              <tr
                key={item.id}
                className={"transition-colors hover:bg-blue-50/30 cursor-pointer" + (checked ? " bg-blue-50/40" : "")}
                onDoubleClick={function() {
                  if (!FormComponent || !canEditCadastro || isLoadingEdit) return;
                  handleEditItem(item);
                }}
              >
                <td className="px-3 py-2 text-center">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={function(e) { handleItemCheck(item.id, e.target.checked); }}
                    disabled={!contextoValido || !canDeleteCadastro}
                    data-permission={cadastroPerm("excluir")}
                    data-sensitive="true"
                    className="w-4 h-4 cursor-pointer accent-blue-600"
                  />
                </td>
                {COLUMNS.map(function(col, colIdx) {
                  return (
                    <td key={col.field} className="px-3 py-2 text-slate-600 max-w-[240px] truncate">
                      {fmtValue(getDisplayValue(item, col, colIdx === 0), col, _extraColors)}
                    </td>
                  );
                })}
                <td className="px-3 py-2">
                  <div className="flex items-center justify-center gap-1">
                    {ENTITY === "Cliente" && (
                      <button
                        type="button"
                        onClick={function(e) {
                          e.stopPropagation();
                          if (!contextoValido || !canViewCadastro) return;
                          openWindow(
                            DetalhesCliente,
                            { cliente: item, windowMode: true },
                            {
                              title: `Cliente ${item.nome || item.razao_social || item.id || ""}`.trim(),
                              width: 1100,
                              height: 720,
                              uniqueKey: `Comercial.Cliente.detalhes.${item.id}`,
                            },
                          );
                        }}
                        title="Detalhes / Central 360"
                        disabled={!contextoValido || !canViewCadastro}
                        data-permission={cadastroPerm("visualizar")}
                        data-action="cliente-detalhes-360"
                        className="h-7 w-7 flex items-center justify-center rounded-sm text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors disabled:opacity-40"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {priceTableHttp && (
                      <button type="button" aria-label="Visualizar tabela de preço"
                        onClick={e => { e.stopPropagation(); setPriceSave(null); setPriceDetail({ id: item.id, scope: supplierScope, page: 0 }); }}
                        className="h-7 w-7 flex items-center justify-center rounded-sm text-slate-600 hover:bg-blue-50">
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {fornecedorHttp && (
                      <button type="button" title="Visualizar fornecedor" aria-label="Visualizar fornecedor"
                        onClick={e => { e.stopPropagation(); setSupplierDetail({ id: item.id, scope: supplierScope }); }}
                        className="h-7 w-7 flex items-center justify-center rounded-sm text-slate-600 hover:bg-blue-50">
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {FormComponent && (
                      <button
                        type="button"
                        onClick={function(e) { e.stopPropagation(); handleEditItem(item); }}
                        title="Editar"
                        disabled={isLoadingEdit || !canEditCadastro}
                        data-permission={cadastroPerm("editar")}
                        data-action={`Cadastros.${ENTITY}.editar`}
                        data-sensitive="true"
                        className="h-7 w-7 flex items-center justify-center rounded-sm text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors disabled:opacity-40"
                      >
                        {isLoadingEdit
                          ? <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          : <Edit className="w-3.5 h-3.5" />}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={function() { handleDelete(item); }}
                      title="Excluir"
                      disabled={!contextoValido || !canDeleteCadastro}
                      data-permission={cadastroPerm("excluir")}
                      data-sensitive="true"
                      className="h-7 w-7 flex items-center justify-center rounded-sm text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  };

  const content = (
    <div className="flex flex-col h-full gap-2 min-h-0 w-full">

      {/* Toolbar */}
      <div className="flex items-center gap-2 flex-wrap shrink-0">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-sm font-semibold text-slate-700 truncate max-w-[160px]">{TITULO}:</span>
          <Badge
            variant="outline"
            className={"rounded-sm font-bold tabular-nums min-w-[32px] text-center " + (countsUnavailable ? "bg-amber-50 text-amber-800 border-amber-200" : "bg-blue-50 text-blue-700 border-blue-200")}
            title={countsUnavailable ? "Contagem indisponível (erro de consulta — não é zero)" : undefined}
            data-counts-unavailable={countsUnavailable ? "true" : "false"}
          >
            {canonicalCatalogTotal !== undefined ? canonicalCatalogTotal.toLocaleString("pt-BR") : countsUnavailable
              ? <span aria-label="Contagem indisponível">—</span>
              : !countKnown
                ? <span className="animate-pulse text-[10px]" data-counts-unknown-during-load="true" aria-label="Contagem carregando">···</span>
                : totalCount.toLocaleString("pt-BR")}
          </Badge>
        </div>

        <div className="relative flex-1 min-w-[120px]">
          <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
          <Input
            placeholder="Buscar..."
            value={search}
            onChange={function(e) { setSearch(e.target.value); }}
            className="pl-8 h-9 rounded-sm text-sm bg-white border-slate-200"
            data-permission={cadastroPerm("visualizar")}
            data-action={`Cadastros.${ENTITY}.buscar`}
          />
          {search && (
            <button
              onClick={function() { setSearch(""); }}
              className="absolute right-2 top-2.5 text-slate-400 hover:text-slate-600"
              data-permission={cadastroPerm("visualizar")}
              data-action={`Cadastros.${ENTITY}.limpar-busca`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <select
          value={pageSize}
          onChange={function(e) { setPageSize(Number(e.target.value)); setPage(1); }}
          className="border border-slate-200 rounded-sm h-9 px-2 text-sm text-slate-700 bg-white cursor-pointer shrink-0"
          data-permission={cadastroPerm("visualizar")}
          data-action={`Cadastros.${ENTITY}.alterar-paginacao`}
        >
          {PAGE_SIZES.map(function(ps) { return <option key={ps} value={ps}>{ps}/pág</option>; })}
        </select>

        {!canonicalRead && <select
          value={sortField + "|" + sortDir}
          onChange={function(e) { handleSortDropdown(e.target.value); }}
          className="border border-slate-200 rounded-sm h-9 px-2 text-sm text-slate-700 bg-white cursor-pointer shrink-0"
          data-permission={cadastroPerm("visualizar")}
          data-action={`Cadastros.${ENTITY}.ordenar`}
        >
          <option value="updated_date|desc">↓ Mais Recentes</option>
          <option value="updated_date|asc">↑ Mais Antigos</option>
          <option value="created_date|desc">↓ Criação (novo)</option>
          <option value="created_date|asc">↑ Criação (antigo)</option>
          {COLUMNS.filter(function(c) { return c.sortable !== false && c.field !== "updated_date" && c.field !== "created_date"; })
            .flatMap(function(c) {
              return [
                <option key={c.field + "|asc"}  value={c.field + "|asc"}>{c.label} ↑</option>,
                <option key={c.field + "|desc"} value={c.field + "|desc"}>{c.label} ↓</option>,
              ];
            })}
        </select>}

        <button
          type="button"
          onClick={function() { lastGoodData.current = []; everLoadedRef.current = false; invalidateAll(queryClient, ENTITY); }}
          className="h-9 w-9 flex items-center justify-center border border-slate-200 rounded-sm bg-white hover:bg-slate-50 shrink-0"
          title="Recarregar"
          data-permission={cadastroPerm("visualizar")}
          data-action={`Cadastros.${ENTITY}.recarregar`}
        >
          <RefreshCw className={"w-4 h-4 " + (isFetching ? "animate-spin text-blue-500" : "text-slate-500")} />
        </button>

        {FormComponent && (
          <Button
            size="sm"
            onClick={handleNewItem}
            disabled={!contextoValido || !canCreateCadastro}
            className="h-9 rounded-sm gap-1 shrink-0"
            data-permission={cadastroPerm("criar")}
            data-action={ENTITY === 'Cliente' ? 'cliente-novo' : `Cadastros.${ENTITY}.criar`}
            data-action-cadastro={`Cadastros.${ENTITY}.criar`}
            data-sensitive="true"
          >
            <Plus className="w-4 h-4" /> Novo
          </Button>
        )}

        {effSelectedCount > 0 && (
          <Button
            size="sm"
            variant="destructive"
            onClick={handleDeleteSelected}
            disabled={!contextoValido || !canDeleteCadastro}
            className="h-9 rounded-sm gap-1 shrink-0"
            data-permission={cadastroPerm("excluir")}
            data-action={`Cadastros.${ENTITY}.excluir-selecionados`}
            data-sensitive="true"
          >
            <Trash2 className="w-4 h-4" />
            Excluir {(effSelectedCount >= totalCount && totalCount > 0) ? "TODOS" : effSelectedCount}
          </Button>
        )}
      </div>

      {!contextoValido && (
        <div className="bg-amber-50 border border-amber-200 rounded-sm px-3 py-2 text-xs text-amber-800 shrink-0">
          Selecione um grupo ou empresa para carregar, criar ou editar este cadastro no escopo correto.
        </div>
      )}
      {contextoValido && clienteHttpSemPiloto && (
        <div
          className="bg-amber-50 border border-amber-300 rounded-sm px-3 py-2 text-xs text-amber-950 shrink-0"
          data-fonte-dados="http-piloto-cliente-off"
          data-erp-backend={erpBackendMode}
        >
          Modo HTTP: piloto Cliente desligado — sem fallback local/sintético. Contagem da API ≠ aceite desta tela até ligar o piloto e a sessão autorizada.
        </div>
      )}
      {contextoValido && clienteFonteLocalOnly && (
        <div
          className="bg-sky-50 border border-sky-200 rounded-sm px-3 py-2 text-xs text-sky-900 shrink-0"
          data-fonte-dados="local-only"
          data-erp-backend={erpBackendMode}
        >
          Fonte desta lista: modo local. Contagem/API HML não alimenta este grid.
        </div>
      )}

      {/* Banner cross-page */}
      {showCrossPageBanner && (
        <div className="bg-amber-50 border border-amber-200 rounded-sm px-3 py-1.5 text-xs text-amber-800 flex items-center gap-2 flex-wrap shrink-0">
          <span className="font-medium">{selectedIds.size} selecionados nesta página.</span>
          <button
            onClick={handleActivateCrossPage}
            className="text-blue-600 hover:text-blue-800 underline font-semibold"
            data-permission={cadastroPerm("visualizar")}
            data-action={`Cadastros.${ENTITY}.selecionar-todos`}
          >
            Selecionar todos os {totalCount} registros
          </button>
          <button
            onClick={handleCancelSelection}
            className="ml-auto text-slate-500 underline"
            data-action={`Cadastros.${ENTITY}.cancelar-selecao`}
          >Cancelar</button>
        </div>
      )}
      {crossPageAll && (
        <div className="bg-blue-50 border border-blue-200 rounded-sm px-3 py-1.5 text-xs text-blue-700 flex items-center gap-2 flex-wrap shrink-0">
          <span>
            {deselectedIds.size > 0
              ? "✓ " + effSelectedCount + " de " + totalCount + " selecionados (" + deselectedIds.size + " desmarcado" + (deselectedIds.size > 1 ? "s" : "") + ")"
              : "✓ Todos os " + totalCount + " registros selecionados"}
          </span>
          <button
            onClick={handleCancelSelection}
            className="ml-auto text-blue-500 underline"
            data-action={`Cadastros.${ENTITY}.cancelar-selecao`}
          >Cancelar seleção</button>
        </div>
      )}

      {/* Tabela */}
      <div className="flex-1 overflow-auto rounded-sm border border-slate-200 bg-white min-h-0 relative">
        {isFetching && items.length > 0 && (
          <div className="absolute top-0 right-0 z-20 bg-blue-500/10 text-blue-600 text-[10px] px-2 py-0.5 flex items-center gap-1 rounded-bl">
            <RefreshCw className="w-2.5 h-2.5 animate-spin" /> atualizando…
          </div>
        )}
        {isError && items.length > 0 && (
          <div className="absolute top-0 right-0 z-20 bg-red-500/10 text-red-600 text-[10px] px-2 py-0.5 flex items-center gap-1 rounded-bl">
            <AlertCircle className="w-2.5 h-2.5" /> erro — exibindo cache
          </div>
        )}
        {renderTableBody()}
      </div>

      {initialNavigation.error && (
        <div role="alert" className="flex items-center gap-2 text-sm text-red-700" data-action="cliente-cadastro-navigation-error">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{initialNavigation.error}</span>
          <button type="button" onClick={initialNavigation.retry} title="Tentar abrir cadastro novamente" aria-label="Tentar abrir cadastro novamente" className="h-8 w-8 shrink-0 flex items-center justify-center">
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      )}
      {produtoHttp && isError && (
        <p role="alert" className="text-sm text-amber-800">{listError && 'status' in listError && listError.status === 403 ? "Acesso negado à consulta de Produtos." : "Consulta de Produtos indisponível."}</p>
      )}
      {/* Paginação */}
      <div className="flex items-center justify-between text-xs text-slate-500 shrink-0 flex-wrap gap-1">
        <span>
          Pág. {page} · {items.length} exibidos ·{" "}
          {scopedPageRead && !supplierMatches ? "aguardando contexto" : clienteHttpPage
            ? clientePageTotal !== undefined ? clientePageTotal + " total" : isError ? "total indisponível" : "total …"
            : canonicalCatalogTotal !== undefined ? canonicalCatalogTotal + " total" : countsUnavailable
            ? "total indisponível"
            : !countKnown
              ? "total …"
              : (totalCount + " total")}
        </span>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={function() { setPage(1); }}
            disabled={page === 1 || isFetching}
            className="h-7 px-2 border border-slate-200 rounded-sm bg-white hover:bg-slate-50 disabled:opacity-40"
            data-action={`Cadastros.${ENTITY}.primeira-pagina`}
          >«</button>
          <button
            type="button"
            onClick={function() { setPage(function(p) { return Math.max(1, p - 1); }); }}
            disabled={page === 1 || isFetching}
            className="h-7 px-2 border border-slate-200 rounded-sm bg-white hover:bg-slate-50 disabled:opacity-40"
            data-action={`Cadastros.${ENTITY}.pagina-anterior`}
          >← Ant.</button>
          <span className="flex items-center justify-center h-7 px-2 border border-slate-200 rounded-sm bg-white font-semibold text-slate-700">{page}</span>
          <button
            type="button"
            onClick={function() { setPage(function(p) { return p + 1; }); }}
            disabled={(scopedPageRead ? !rawItems?.hasMore : items.length < pageSize) || isFetching}
            className="h-7 px-2 border border-slate-200 rounded-sm bg-white hover:bg-slate-50 disabled:opacity-40"
            data-action={`Cadastros.${ENTITY}.proxima-pagina`}
          >Próx. →</button>
        </div>
      </div>

      {showPriceDetail && (
        <Dialog open onOpenChange={open => { if (!open) setPriceDetail(null); }}>
          <DialogContent>
            <DialogHeader><DialogTitle>Tabela de Preço</DialogTitle></DialogHeader>
            {priceDetailQuery.isPending && <p role="status">Carregando tabela e itens...</p>}
            {priceDetailQuery.isError && <p role="alert">Não foi possível consultar a tabela e seus itens.</p>}
            {!priceDetailQuery.isError && priceDetailQuery.data && (
              <form className="space-y-3" key={JSON.stringify([priceEditKey, priceSave?.key === priceEditKey && priceSave.savedAt])} onSubmit={savePriceDetail}>
                <p className="font-semibold">{priceDetailQuery.data.header.codigo} · {priceDetailQuery.data.header.nome}</p>
                {canSavePriceDetail && (
                  <label className="block text-sm">Nome
                    <Input name="nome" required maxLength={160} disabled={priceSaving}
                      defaultValue={priceDetailQuery.data.header.nome} />
                  </label>
                )}
                {priceDetailQuery.data.header.codigo_tabela_legado && (
                  <p>Código legado: {priceDetailQuery.data.header.codigo_tabela_legado}</p>
                )}
                <p>{priceDetailQuery.data.header.descricao}</p>
                <p>Vigência: {priceDetailQuery.data.header.vigencia_inicio} a {priceDetailQuery.data.header.vigencia_fim || 'sem término'}</p>
                {priceDetailQuery.data.items.length === 0 ? <p>Nenhum item nesta página.</p> : (
                  <div className="max-h-64 overflow-auto">
                    <table className="w-full text-left text-sm">
                      <thead><tr><th>Produto</th><th>Unidade</th><th>Preço (BRL)</th>{canSavePriceDetail && <th>Inativar</th>}</tr></thead>
                      <tbody>{priceDetailQuery.data.items.map(item => (
                        <tr key={item.id} className="border-t">
                          <td className="break-all">{item.produto_descricao || item.produto_id}</td>
                          <td className="break-all">{item.unidade_sigla || item.unidade_medida_id}</td>
                          <td>{canSavePriceDetail ? (
                            <Input name={item.id} aria-label={`Preço de ${item.produto_descricao || item.produto_id}`}
                              inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,6})?" required disabled={priceSaving}
                              defaultValue={item.preco} />
                          ) : item.preco}</td>
                          {canSavePriceDetail && (
                            <td className="text-center">
                              <input type="checkbox" name="inativar" value={item.id} disabled={priceSaving}
                                aria-label={`Inativar ${item.produto_descricao || item.produto_id}`} />
                            </td>
                          )}
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                )}
                {canSavePriceDetail && (
                  <fieldset className="space-y-2" disabled={priceSaving}>
                    <legend className="text-sm font-medium">Incluir item</legend>
                    <label className="block text-sm">Buscar produto por nome ou código
                      <Input maxLength={120} onChange={() => setPriceProductSearch(null)}
                        onKeyDown={event => {
                          if (event.key !== 'Enter') return;
                          event.preventDefault();
                          setPriceProductSearch({ key: priceEditKey, term: event.currentTarget.value.trim() });
                        }} />
                    </label>
                    <p className="text-xs text-slate-600">Pressione Enter para buscar. O item usa a unidade principal do produto.</p>
                    {productSearch && priceProducts.isFetching && <p role="status">Buscando produtos...</p>}
                    {productSearch && priceProducts.isError && <p role="alert">Não foi possível consultar produtos.</p>}
                    {productSearch && priceProducts.data && (
                      <label className="block text-sm">Produto do novo item
                        <select key={productSearch} name="novo-produto" className="block w-full rounded border p-2">
                          <option value="">Selecione um produto</option>
                          {priceProducts.data.map(product => (
                            <option key={product.id} value={product.id}>{product.codigo} · {product.descricao}</option>
                          ))}
                        </select>
                      </label>
                    )}
                    <label className="block text-sm">Preço do novo item (BRL)
                      <Input name="novo-preco" inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,6})?" />
                    </label>
                  </fieldset>
                )}
                {canSavePriceDetail && <Button type="submit" disabled={priceSaving || priceDetailQuery.isFetching}>Salvar alterações</Button>}
              </form>
            )}
            {priceSave?.key === priceEditKey && priceSave.message && (
              <p role={priceSave.error ? 'alert' : 'status'}>{priceSave.message}</p>
            )}
            <div className="flex items-center justify-between gap-2">
              <Button type="button" variant="outline" disabled={priceSaving || priceDetail.page === 0}
                onClick={() => setPriceDetail(prev => ({ ...prev, page: prev.page - 1 }))}>Anterior</Button>
              <span>Página {priceDetail.page + 1}</span>
              <Button type="button" variant="outline" disabled={priceSaving || priceDetailQuery.isError || !priceDetailQuery.data?.hasMore}
                onClick={() => setPriceDetail(prev => ({ ...prev, page: prev.page + 1 }))}>Próxima</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
      {showSupplierDetail && (
        <Dialog open onOpenChange={open => { if (!open) setSupplierDetail(null); }}>
          <DialogContent>
            <DialogHeader><DialogTitle>Fornecedor</DialogTitle></DialogHeader>
            {supplierDetailQuery.isPending && <span>Carregando...</span>}
            {supplierDetailQuery.isError && <p role="alert">Não foi possível consultar o fornecedor.</p>}
            {supplierDetailQuery.data && (
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                {[["codigo", "Código"], ["nome", "Nome"], ["razao_social", "Razão social"],
                  ["nome_fantasia", "Nome fantasia"], ["status", "Status"]].map(([field, label]) => (
                  <React.Fragment key={field}>
                    <dt className="text-slate-500">{label}</dt>
                    <dd className="min-w-0 break-words">{supplierDetailQuery.data[field] || "—"}</dd>
                  </React.Fragment>
                ))}
              </dl>
            )}
          </DialogContent>
        </Dialog>
      )}
      {/* Modal formulário */}
      {FormComponent && showForm && (
        <React.Fragment>
          <div className="fixed inset-0 z-[1099] bg-black/50" onClick={function() { handleCloseForm(false); }} />
          <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4 pointer-events-none">
            <div
              className="bg-white rounded-xl w-full max-w-4xl max-h-[92vh] overflow-auto shadow-2xl pointer-events-auto flex flex-col"
              onClick={function(e) { e.stopPropagation(); }}
            >
              <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between rounded-t-xl shrink-0 z-10">
                <div>
                  <h2 className="text-lg font-semibold text-slate-800">
                    {(editItem && editItem.id) ? "Editar " + TITULO : "Novo " + TITULO}
                  </h2>
                  {editError && (
                    <p className="text-xs text-amber-600 mt-0.5 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> {editError}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {isSaving && (
                    <span className="text-xs text-blue-600 flex items-center gap-1">
                      <RefreshCw className="w-3 h-3 animate-spin" /> Salvando…
                    </span>
                  )}
                  {isLoadingEdit && (
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <RefreshCw className="w-3 h-3 animate-spin" /> Carregando dados…
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={function() { handleCloseForm(false); }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                    data-action={`Cadastros.${ENTITY}.fechar-formulario`}
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <div className="p-6 flex-1 overflow-auto">
                <FormComponent
                  key={"form-" + ENTITY + "-" + ((editItem && editItem.id) || "new") + "-" + formKey}
                  {...formProps}
                />
              </div>
            </div>
          </div>
        </React.Fragment>
      )}
    </div>
  );

  if (windowMode) {
    return (
      <div className="w-full h-full flex flex-col p-4 bg-white overflow-hidden">
        {IconeProp && (
          <div className="flex items-center gap-2 mb-3 shrink-0">
            <IconeProp className="w-5 h-5 text-slate-500" />
            <h2 className="text-base font-semibold text-slate-800">{TITULO}</h2>
          </div>
        )}
        <div className="flex-1 min-h-0">{content}</div>
      </div>
    );
  }
  return <div className="flex flex-col flex-1 min-h-0 h-full w-full">{content}</div>;
}
