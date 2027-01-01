import React, { useState, useEffect, useRef, Suspense } from "react";
import { base44, isHttpBackendMode } from "@/api/base44Client";
import { createHttpApiClient } from "@/api/httpApiClient";
import { HTTP_CONTEXT_CHANGED, readErpHttpSession } from "@/api/erpHttpSession";
import {
  mapClienteLocalToUiEndereco,
  syncClienteLocaisViaHttp,
  syncClienteLocaisAtomicViaHttp,
  buildClienteLocaisSyncOperations,
  reconcileClienteLocaisDraftAfterPartial,
  canPublishClienteLocaisPartialReconcile,
  canApplyClienteLocalReviewDraftToForm,
  prepareClienteLocaisHttpDraft,
  isClienteLocalCanonicalId,
  CLIENTE_LOCAIS_SYNC_PARTIAL,
  isContatoCanalCanonico,
  partitionContatosByCanal,
  hydrateClienteHttpRowForUi,
} from "@/api/clienteHttpPayload";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  User,
  Building2,
  Phone,
  MapPin,
  DollarSign,
  FileText,
  Clock,
  Paperclip,
  Save,
  AlertCircle,
  ExternalLink,
  Trash2,
  Power,
  PowerOff
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import useContextoVisual from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import useCadastroFormScopeGuard from "./hooks/useCadastroFormScopeGuard";
import CadastroCodigoRegistroField from "@/components/cadastros/CadastroCodigoRegistroField";
import useCadastroReopenOnIdentity from "@/components/cadastros/useCadastroReopenOnIdentity";
import GerenciarContatosClienteForm from "./GerenciarContatosClienteForm";
import GerenciarEnderecosClienteForm from "./GerenciarEnderecosClienteForm";
import ClienteLocaisRevisao from "./ClienteLocaisRevisao";
import ClienteDadosImportadosSection, {
  prepareClienteImportedMasterFields,
  formatClienteSaveError,
} from "./ClienteDadosImportadosSection";
import { resolveEnderecoPrincipalForDisplay } from "./clienteEnderecoPrincipalMirror";
import {
  buildClienteSugestaoVinculoBanner,
  buildClienteSugestaoVinculoRaceKey,
  documentoProntoParaSugestao,
  shouldApplyClienteSugestaoVinculoBanner,
} from "./clienteSugestaoVinculoUi";

import { BotaoBuscaAutomatica } from "@/components/lib/BuscaDadosPublicos";
const HistoricoOrigemCliente = React.lazy(() => import("@/components/comercial/HistoricoOrigemCliente"));
const ClienteHistoricoPedidosSection = React.lazy(() => import("@/components/comercial/ClienteHistoricoPedidosSection"));

const TimelineCliente = React.lazy(() => import("@/components/cliente/TimelineCliente").then(m => ({ default: m.default })));
const ResumoHistorico = React.lazy(() => import("@/components/cliente/TimelineCliente").then(m => ({ default: m.ResumoHistorico })));

const sanitizeText = (value, max = 500) => String(value ?? "").replace(/[<>]/g, "").slice(0, max).trim();
const sanitizeCode = (value, max = 80) => String(value ?? "").replace(/[^0-9A-Za-z_.\-/\s@()+]/g, "").slice(0, max).trim();
const sanitizeBoolean = (value) => Boolean(value);
const toNumber = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const sanitizeEndereco = (endereco = {}) => ({
  ...endereco,
  cep: sanitizeCode(endereco.cep, 12),
  logradouro: sanitizeText(endereco.logradouro, 180),
  numero: sanitizeCode(endereco.numero, 30),
  complemento: sanitizeText(endereco.complemento, 120),
  bairro: sanitizeText(endereco.bairro, 120),
  cidade: sanitizeText(endereco.cidade, 120),
  estado: sanitizeCode(endereco.estado, 2),
  latitude: endereco.latitude === null || endereco.latitude === undefined ? null : toNumber(endereco.latitude, null),
  longitude: endereco.longitude === null || endereco.longitude === undefined ? null : toNumber(endereco.longitude, null),
  mapa_url: sanitizeText(endereco.mapa_url, 300)
});
/** Preserva procedência/flags/null; rejeita acima do limite (200/2000) — sem truncar. */
/** @param {string} message @param {string} code @param {number} [status] */
const contatosValidationError = (message, code, status = 422) => {
  const err = /** @type {Error & { code: string, status: number }} */ (new Error(message));
  err.code = code;
  err.status = status;
  return err;
};
const assertContatoLen = (value, max, field) => {
  if (value == null) return value;
  const text = String(value);
  if (text.length > max) {
    throw contatosValidationError(
      `Contato.${field} excede ${max} — rejeitado sem truncamento.`,
      'CLIENTE_CONTATOS_VALIDATION',
    );
  }
  return text;
};
/** Sanitiza sem truncar: rejeita acima do limite antes de qualquer slice. */
const sanitizeContatoField = (value, max, field) => {
  if (value === undefined || value === null) return value;
  assertContatoLen(value, max, field);
  return sanitizeText(value, max);
};
const sanitizeContatos = (contatos) => {
  if (!Array.isArray(contatos)) {
    throw contatosValidationError(
      'contatos deve ser array — rejeitado sem converter em [].',
      'CLIENTE_CONTATOS_VALIDATION',
    );
  }
  if (contatos.length > 200) {
    throw contatosValidationError(
      'Contatos[] excede 200 itens — rejeitado sem truncamento.',
      'CLIENTE_CONTATOS_VALIDATION',
    );
  }
  const ids = new Set();
  let principals = 0;
  return contatos.map((contato) => {
    const obsRaw = contato?.observacao !== undefined ? contato.observacao : contato?.obs;
    const observacao = obsRaw === undefined ? undefined : (obsRaw === null ? null : sanitizeContatoField(obsRaw, 2000, 'observacao'));
    const out = {
      ...contato,
      nome: contato?.nome === undefined ? undefined : (contato.nome === null ? null : sanitizeContatoField(contato.nome, 180, 'nome')),
      cargo: contato?.cargo === undefined ? undefined : (contato.cargo === null ? null : sanitizeContatoField(contato.cargo, 120, 'cargo')),
      departamento: contato?.departamento === undefined ? undefined : (contato.departamento === null ? null : sanitizeContatoField(contato.departamento, 120, 'departamento')),
      tipo: sanitizeContatoField(contato?.tipo, 60, 'tipo'),
      valor: contato?.valor === undefined ? undefined : (contato.valor === null ? null : sanitizeContatoField(contato.valor, 180, 'valor')),
      ramal: contato?.ramal === undefined ? undefined : (contato.ramal === null ? null : sanitizeContatoField(contato.ramal, 40, 'ramal')),
      ...(observacao !== undefined ? { observacao } : {}),
    };
    if (contato?.principal !== undefined) out.principal = contato.principal === true;
    if (contato?.ativo !== undefined) out.ativo = contato.ativo === true;
    if (contato?.id != null && String(contato.id).trim() !== '') {
      const id = String(contato.id);
      if (ids.has(id)) {
        throw contatosValidationError('Contatos[] com id duplicado — rejeitado.', 'CLIENTE_CONTATOS_VALIDATION');
      }
      ids.add(id);
      out.id = id;
    }
    if (out.principal === true) principals += 1;
    if (principals > 1) {
      throw contatosValidationError('Contatos[] com múltiplos principais — rejeitado.', 'CLIENTE_CONTATOS_VALIDATION');
    }
    if (contato?.contato_b2b_id != null && String(contato.contato_b2b_id).trim() !== '') {
      throw contatosValidationError(
        'contato_b2b_id sem resolução canônica — rejeitado.',
        'CLIENTE_CONTATO_B2B_REVIEW_REQUIRED',
        409,
      );
    }
    return out;
  });
};
const sanitizeDocumentos = (documentos) => Array.isArray(documentos) ? documentos.slice(0, 100).map((doc) => ({
  ...doc,
  nome_arquivo: sanitizeText(doc?.nome_arquivo, 180),
  tipo: sanitizeText(doc?.tipo, 80),
  url_arquivo: sanitizeText(doc?.url_arquivo, 500),
  upload_por: sanitizeText(doc?.upload_por, 180)
})) : [];

export default function CadastroClienteCompleto({ cliente: clienteProp, item, data, initialData, defaultValues, isOpen, onClose, onSuccess, windowMode = false, onSubmit, onSave, isLoadingRecord = false, loadIncomplete = false }) {
  // Normaliza: aceita tanto "cliente" (legado) quanto "item"/"data" (novo Visualizador)
  const cliente = clienteProp || item || data || initialData || defaultValues || null;
  const onCloseNorm = onClose || onSave || onSubmit;
  const [activeTab, setActiveTab] = useState("dados-gerais");
  const [isSaving, setIsSaving] = useState(false);
  const editLoadBlockedRef = useRef(false);
  editLoadBlockedRef.current = Boolean(isLoadingRecord || loadIncomplete);

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const {
    empresaAtual,
    grupoAtual,
    filterInContext,
    createInContext,
    updateInContext,
    deleteInContext
  } = useContextoVisual();
  const { canCreate, canEdit, canDelete, hasPermission } = usePermissions();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || cliente?.group_id || null;
  const { isCurrent: isScopeCurrent, assertCurrent: assertScopeCurrent } = useCadastroFormScopeGuard(groupId, empresaAtual?.id);
  const isFormScopeCurrent = () => !editLoadBlockedRef.current && isScopeCurrent();
  const assertFormScopeCurrent = () => {
    assertScopeCurrent();
    if (editLoadBlockedRef.current) throw new Error('Recarregue o cadastro completo antes de salvar. O rascunho foi preservado.');
  };
  const contextKey = empresaAtual?.id || groupId || "sem-contexto";
  const contextoValido = Boolean(empresaAtual?.id || groupId || cliente?.empresa_id || cliente?.group_id);
  const podeCriar = canCreate("Cadastros", "Cliente") || canCreate("Cadastros", null);
  const podeEditar = canEdit("Cadastros", "Cliente") || canEdit("Cadastros", null);
  const podeExcluir = canDelete("Cadastros", "Cliente") || canDelete("Cadastros", null);
  const podeVerCliente = hasPermission("Cadastros", "Cliente", "visualizar")
    || hasPermission("Cadastros", null, "visualizar");
  const [sugestaoBanner, setSugestaoBanner] = useState(() => buildClienteSugestaoVinculoBanner({}));
  const sugestaoAbortRef = useRef(null);
  const sugestaoRaceKeyRef = useRef('');

  const consultarSugestaoVinculo = React.useCallback(async (documentoRaw) => {
    const doc = documentoProntoParaSugestao(documentoRaw);
    if (!doc) {
      sugestaoRaceKeyRef.current = '';
      setSugestaoBanner(buildClienteSugestaoVinculoBanner({
        ok: true,
        data: { sugestao: false, motivo: 'documento_ausente', mescla: 'proibida' },
      }));
      return;
    }
    if (!isHttpBackendMode || !contextoValido || !podeVerCliente || cliente?.id) {
      sugestaoRaceKeyRef.current = '';
      setSugestaoBanner(buildClienteSugestaoVinculoBanner({}));
      return;
    }
    const session = readErpHttpSession();
    if (!session?.token || !session?.groupId || !session?.actorId) {
      sugestaoRaceKeyRef.current = '';
      setSugestaoBanner(buildClienteSugestaoVinculoBanner({ ok: false, status: 401 }));
      return;
    }
    const empresaId = empresaAtual?.id || session.empresaId || null;
    const raceKey = buildClienteSugestaoVinculoRaceKey({
      documento: doc,
      groupId: session.groupId,
      empresaId,
    });
    sugestaoRaceKeyRef.current = raceKey;
    if (sugestaoAbortRef.current) sugestaoAbortRef.current.abort();
    const controller = new AbortController();
    sugestaoAbortRef.current = controller;
    try {
      const api = createHttpApiClient({
        getScope: () => ({
          token: session.token,
          groupId: session.groupId,
          empresaId,
          actorId: session.actorId,
          actorEmail: session.email || null,
        }),
      }).clientes;
      const body = await api.sugestaoVinculo({ documento: doc, signal: controller.signal });
      if (controller.signal.aborted) return;
      if (!shouldApplyClienteSugestaoVinculoBanner(sugestaoRaceKeyRef.current, raceKey)) return;
      setSugestaoBanner(buildClienteSugestaoVinculoBanner({ ok: true, data: body?.data || body }));
    } catch (error) {
      if (controller.signal.aborted || error?.name === 'AbortError') return;
      if (!shouldApplyClienteSugestaoVinculoBanner(sugestaoRaceKeyRef.current, raceKey)) return;
      setSugestaoBanner(buildClienteSugestaoVinculoBanner({
        ok: false,
        status: error?.status || 0,
        errorCode: error?.code || null,
      }));
    }
  }, [cliente?.id, contextoValido, empresaAtual?.id, podeVerCliente]);

  useEffect(() => {
    sugestaoRaceKeyRef.current = '';
    setSugestaoBanner(buildClienteSugestaoVinculoBanner({}));
    if (sugestaoAbortRef.current) sugestaoAbortRef.current.abort();
    return () => {
      if (sugestaoAbortRef.current) sugestaoAbortRef.current.abort();
    };
  }, [contextKey, groupId, empresaAtual?.id]);

  const [formData, setFormData] = useState(() => (cliente ? /** @type {typeof cliente} */ (hydrateClienteHttpRowForUi(cliente)) : {
    tipo: "Pessoa Física",
    status: "Prospect",
    nome: "",
    razao_social: "",
    nome_fantasia: "",
    cpf: "",
    cnpj: "",
    rg: "",
    inscricao_estadual: "",
    inscricao_municipal: "",
    regiao_atendimento: "Sudeste",
    endereco_principal: {
      cep: "",
      logradouro: "",
      numero: "",
      complemento: "",
      bairro: "",
      cidade: "",
      estado: "",
      latitude: null,
      longitude: null,
      mapa_url: ""
    },
    contatos: [],
    locais_entrega: [],
    condicao_comercial: {
      tabela_preco_id: "",
      forma_pagamento_padrao_id: "",
      percentual_desconto: 0,
      condicao_pagamento: "À Vista",
      limite_credito: 0,
      limite_credito_utilizado: 0,
      situacao_credito: "OK"
    },
    configuracao_fiscal: {
      regime_tributario: "Simples Nacional",
      cfop_padrao_venda: "5102",
      contribuinte_icms: true,
      tipo_contribuinte: "1 - Contribuinte",
      isento_ipi: false,
      isento_icms: false
    },
    documentos: [],
    vendedor_responsavel: "",
    vendedor_responsavel_id: "",
    observacoes: "",
    empresa_id: empresaAtual?.id,
    group_id: groupId
  }));

  const buildPayload = (data = formData) => ({
    ...data,
    tipo: sanitizeText(data.tipo || "Pessoa Fisica", 40),
    status: sanitizeText(data.status || "Prospect", 40),
    nome: sanitizeText(data.nome, 180),
    razao_social: sanitizeText(data.razao_social, 180),
    nome_fantasia: sanitizeText(data.nome_fantasia, 180),
    cpf: sanitizeCode(data.cpf, 18),
    cnpj: sanitizeCode(data.cnpj, 24),
    rg: sanitizeCode(data.rg, 30),
    inscricao_estadual: sanitizeCode(data.inscricao_estadual, 40),
    inscricao_municipal: sanitizeCode(data.inscricao_municipal, 40),
    regiao_atendimento: sanitizeText(data.regiao_atendimento, 120),
    regiao_atendimento_id: sanitizeCode(data.regiao_atendimento_id, 120),
    vendedor_responsavel: sanitizeText(data.vendedor_responsavel, 180),
    vendedor_responsavel_id: sanitizeCode(data.vendedor_responsavel_id, 120),
    indicador_id: sanitizeCode(data.indicador_id, 120),
    motivo_inatividade: sanitizeText(data.motivo_inatividade, 500),
    observacoes: sanitizeText(data.observacoes, 2000),
    endereco_principal: sanitizeEndereco(data.endereco_principal),
    // null = desconhecido (não comando público); [] = limpeza explícita; omit = não tocar.
    ...(data.contatos === undefined || data.contatos === null
      ? {}
      : {
          contatos: sanitizeContatos(data.contatos),
          ...(data.expectedVersion !== undefined
            ? { expectedVersion: data.expectedVersion }
            : (data.contatos_version !== undefined
              ? { expectedVersion: data.contatos_version }
              : {})),
        }),
    ...(data.locais_entrega === undefined
      ? {}
      : {
          locais_entrega: Array.isArray(data.locais_entrega)
            ? data.locais_entrega.slice(0, 50).map(sanitizeEndereco)
            : [],
        }),
    condicao_comercial: {
      ...(data.condicao_comercial || {}),
      tabela_preco_id: sanitizeCode(data.condicao_comercial?.tabela_preco_id, 120),
      forma_pagamento_padrao_id: sanitizeCode(data.condicao_comercial?.forma_pagamento_padrao_id, 120),
      percentual_desconto: toNumber(data.condicao_comercial?.percentual_desconto, 0),
      condicao_pagamento: sanitizeText(data.condicao_comercial?.condicao_pagamento || "A Vista", 80),
      limite_credito: toNumber(data.condicao_comercial?.limite_credito, 0),
      limite_credito_utilizado: toNumber(data.condicao_comercial?.limite_credito_utilizado, 0),
      situacao_credito: sanitizeText(data.condicao_comercial?.situacao_credito || calcularSituacaoCredito(), 40)
    },
    configuracao_fiscal: {
      ...(data.configuracao_fiscal || {}),
      regime_tributario: sanitizeText(data.configuracao_fiscal?.regime_tributario || "Simples Nacional", 80),
      cfop_padrao_venda: sanitizeCode(data.configuracao_fiscal?.cfop_padrao_venda || "5102", 12),
      contribuinte_icms: sanitizeBoolean(data.configuracao_fiscal?.contribuinte_icms),
      tipo_contribuinte: sanitizeText(data.configuracao_fiscal?.tipo_contribuinte || "1 - Contribuinte", 80),
      isento_ipi: sanitizeBoolean(data.configuracao_fiscal?.isento_ipi),
      isento_icms: sanitizeBoolean(data.configuracao_fiscal?.isento_icms),
      observacoes_fiscais: sanitizeText(data.configuracao_fiscal?.observacoes_fiscais, 1000)
    },
    ...(data.documentos === undefined ? {} : { documentos: sanitizeDocumentos(data.documentos) }),
    empresa_id: data.empresa_id || empresaAtual?.id,
    group_id: data.group_id || groupId
  });

  const { data: tabelasPreco = [] } = useQuery({
    queryKey: ['tabelas-preco', contextKey],
    queryFn: () => filterInContext('TabelaPreco', {}, 'nome', 200),
    enabled: contextoValido,
  });

  const { data: formasPagamento = [] } = useQuery({
    queryKey: ['formas-pagamento', contextKey],
    queryFn: () => filterInContext('FormaPagamento', {}, 'nome', 200),
    enabled: contextoValido,
  });

  const { data: colaboradores = [] } = useQuery({
    queryKey: ['colaboradores', contextKey],
    queryFn: () => filterInContext('Colaborador', { status: 'Ativo' }, 'nome_completo', 200),
    enabled: contextoValido,
  });

  const { data: regioes = [] } = useQuery({
    queryKey: ['regioes', contextKey],
    queryFn: () => filterInContext('RegiaoAtendimento', {}, 'nome', 200),
    enabled: contextoValido,
  });

  const { data: representantes = [] } = useQuery({
    queryKey: ['representantes', contextKey],
    queryFn: () => filterInContext('Representante', { status: 'Ativo' }, 'nome', 200),
    enabled: contextoValido,
  });

  const [usuarioLogado, setUsuarioLogado] = useState(null);

  useEffect(() => {
    const carregarUsuario = async () => {
      try {
        const user = await base44.auth.me();
        setUsuarioLogado(user);
        
        // Se for novo cliente e não tem vendedor definido, preencher automaticamente
        if (!cliente?.id && !formData.vendedor_responsavel_id && user) {
          const colaboradorUsuario = colaboradores.find(c => c.email === user.email);
          if (colaboradorUsuario) {
            setFormData(prev => ({
              ...prev,
              vendedor_responsavel_id: colaboradorUsuario.id,
              vendedor_responsavel: colaboradorUsuario.nome_completo
            }));
          }
        }
      } catch (error) {
        console.log('Usuário não autenticado ou erro:', error);
      }
    };
    
    carregarUsuario();
  }, [colaboradores, cliente?.id]);

  const { data: ultimaNF } = useQuery({
    queryKey: ['ultima-nf-cliente', cliente?.id, contextKey],
    queryFn: () => filterInContext('NotaFiscal', { cliente_fornecedor_id: cliente.id }, '-data_emissao', 1, 'empresa_faturamento_id'),
    enabled: !!cliente?.id && contextoValido,
  });


  const { boundId: clienteBoundId } = useCadastroReopenOnIdentity(cliente, {
    formData,
    setFormData,
    emptyForm: {
      tipo: "Pessoa Física",
      status: "Prospect",
      nome: "",
      razao_social: "",
      nome_fantasia: "",
      cpf: "",
      cnpj: "",
      rg: "",
      inscricao_estadual: "",
      inscricao_municipal: "",
      regiao_atendimento: "Sudeste",
      endereco_principal: {
        cep: "",
        logradouro: "",
        numero: "",
        complemento: "",
        bairro: "",
        cidade: "",
        estado: "",
        latitude: null,
        longitude: null,
        mapa_url: "",
      },
      contatos: [],
      locais_entrega: [],
      condicao_comercial: {
        tabela_preco_id: "",
        forma_pagamento_padrao_id: "",
        percentual_desconto: 0,
        condicao_pagamento: "À Vista",
        limite_credito: 0,
        limite_credito_utilizado: 0,
        situacao_credito: "OK",
      },
      configuracao_fiscal: {
        regime_tributario: "Simples Nacional",
        cfop_padrao_venda: "5102",
        contribuinte_icms: true,
        tipo_contribuinte: "1 - Contribuinte",
        isento_ipi: false,
        isento_icms: false,
      },
      documentos: [],
      vendedor_responsavel: "",
      vendedor_responsavel_id: "",
      observacoes: "",
      empresa_id: empresaAtual?.id,
      group_id: groupId,
    },
    mapToForm: (record) => {
      // HTTP MASTER: documento unificado → cpf/cnpj da UI (zeros preservados; não inventa).
      const blank = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');
      const docRaw = record?.documento ?? record?.cpf_cnpj ?? '';
      const doc = String(docRaw ?? '').trim();
      const digits = doc.replace(/\D/g, '');
      let cpf = record?.cpf;
      let cnpj = record?.cnpj;
      if (digits && !/^0+$/.test(digits)) {
        if (blank(cpf) && digits.length === 11) cpf = doc;
        if (blank(cnpj) && digits.length === 14) cnpj = doc;
      }
      return {
        ...record,
        ...(cpf !== undefined ? { cpf } : {}),
        ...(cnpj !== undefined ? { cnpj } : {}),
        // Ausência/null ≠ [] : omitir evita wipe; [] hidratado = limpeza explícita prévia.
        ...(record.contatos === undefined || record.contatos === null
          ? {}
          : { contatos: record.contatos }),
        ...(record.contatos_version !== undefined
          ? { contatos_version: record.contatos_version, expectedVersion: record.contatos_version }
          : {}),
        ...(record.locais_entrega === undefined
          ? {}
          : { locais_entrega: record.locais_entrega || [] }),
        condicao_comercial: record.condicao_comercial || {
          tabela_preco_id: "",
          forma_pagamento_padrao_id: "",
          percentual_desconto: 0,
          condicao_pagamento: "À Vista",
          limite_credito: 0,
          limite_credito_utilizado: 0,
          situacao_credito: "OK",
        },
        configuracao_fiscal: record.configuracao_fiscal || {
          regime_tributario: "Simples Nacional",
          cfop_padrao_venda: "5102",
          contribuinte_icms: true,
          tipo_contribuinte: "1 - Contribuinte",
          isento_ipi: false,
          isento_icms: false,
        },
        ...(record.documentos === undefined ? {} : { documentos: record.documentos || [] }),
      };
    },
  });

  const [saveError, setSaveError] = useState(null);
  const isReadOnlyMode = Boolean(
    contextoValido
    && !isLoadingRecord
    && !loadIncomplete
    && (clienteBoundId ? !podeEditar : !podeCriar)
  );
  const formFieldsLocked = Boolean(isReadOnlyMode || isLoadingRecord || loadIncomplete);
  useEffect(() => {
    setSaveError(null);
  }, [clienteBoundId, cliente?.id]);

  const saveMutation = useMutation({
    /** @param {Record<string, unknown>} data */
    mutationFn: async (data) => {
      assertFormScopeCurrent();
      if (!contextoValido) {
        throw new Error("Selecione um grupo ou empresa antes de salvar o cliente.");
      }
      // Antes de qualquer await MASTER: superfície do formulário no início do save.
      const saveSurfaceKey = formSurfaceKeyRef.current;

      const payload = buildPayload(data);
      if (isHttpBackendMode) {
        if (clienteBoundId && data.status === 'Inativo' && cliente?.status !== 'Inativo') {
          payload.ativo = false;
        }
        const documentField = data.tipo === 'Pessoa Física' ? 'cpf' : data.tipo === 'Pessoa Jurídica' ? 'cnpj' : null;
        // The visible edited field owns the document; the hydrated alias may be stale.
        if (documentField && typeof data[documentField] === 'string') {
          if (data[documentField].trim()) payload.documento = data[documentField];
          else if (data.documento) throw new Error('CPF/CNPJ vazio: documento anterior preservado. Corrija antes de salvar.');
        }
        if (data.rg !== undefined) payload.rg = data.rg;
        else delete payload.rg;
        prepareClienteImportedMasterFields(payload, data, cliente);
      }
      // Write canônico: locais via /clientes/:id/locais — não empurrar no MASTER.
      let locaisDraft = Object.prototype.hasOwnProperty.call(payload, 'locais_entrega')
        ? payload.locais_entrega
        : undefined;
      locaisPreferLegacyRef.current = false;
      if (isHttpBackendMode && locaisDraft !== undefined) {
        locaisDraft = data.locais_entrega;
        // [] inicial do form ≠ remoção explícita — omissão preserva operacionais HTTP.
        const omitPristineEmpty = Array.isArray(locaisDraft)
          && locaisDraft.length === 0
          && !locaisDraftOwnedRef.current;
        if (omitPristineEmpty) {
          locaisDraft = undefined;
        } else {
          const localPlan = prepareClienteLocaisHttpDraft(locaisDraft);
          const required = new Set(/** @type {string[]} */ (localPlan.map(step => step.kind === 'create' ? 'criar' : 'editar')));
          for (const step of localPlan) {
            const original = locaisDraft.find(row => String(row?.id || '') === step.localId);
            const previous = original?._finalidades_detalhadas;
            const next = Array.isArray(step.fins) ? step.fins : [];
            if (step.kind === 'create' ? next.some(row => row.principal === true)
              : !Array.isArray(previous) || next.some(row => !previous.some(before => before.finalidade === row.finalidade && before.principal === row.principal))
                || previous.some(before => before.principal && !next.some(row => row.finalidade === before.finalidade))) required.add('principal');
          }
          const keptIds = new Set(localPlan.map(step => step.localId).filter(Boolean));
          const baseline = locaisHttpBaselineRef.current;
          if (Array.isArray(baseline) && baseline.some(row => {
            const id = row && typeof row === 'object' ? String(/** @type {{id?: unknown}} */ (row).id || '') : '';
            return isClienteLocalCanonicalId(id) && !keptIds.has(id);
          })) required.add('inativar');
          for (const action of required) if (!hasPermission('Cadastros', 'cliente_local', action)) {
            throw Object.assign(new Error(`Permissao de locais ausente: ${action}. MASTER nao enviado; rascunho preservado.`), { code: 'PERMISSION_DENIED', status: 403 });
          }
          // Overflow (>50 ops): escolhe path legado. MASTER ainda grava antes do sync
          // (não é atomicidade MASTER+locais) — evita sync atômico que falharia após MASTER.
          const baselineIdsPlan = Array.isArray(baseline)
            ? baseline
              .map((row) => (row && typeof row === 'object'
                ? String(/** @type {{ id?: unknown }} */ (row).id || '').trim()
                : ''))
              .filter(Boolean)
            : null;
          const atomicPlan = buildClienteLocaisSyncOperations(locaisDraft, baselineIdsPlan);
          if (atomicPlan.overflow) locaisPreferLegacyRef.current = true;
        }
        // Nunca empurrar locais no MASTER — sync canônico ou omissão explícita.
        delete payload.locais_entrega;
      }
      // Anexos documentos[] ≠ CPF/CNPJ MASTER ≠ ModeloDocumento — sem DocumentosCliente paralelo.
      // Não vazio: fail-closed antes do MASTER (erro HTTP ≠ sucesso local). Vazio/omit: não envia.
      if (isHttpBackendMode) {
        const docsDraft = Object.prototype.hasOwnProperty.call(payload, 'documentos')
          ? payload.documentos
          : undefined;
        if (Array.isArray(docsDraft) && docsDraft.length > 0) {
          const err = /** @type {Error & { code: string, status: number, fields: string[] }} */ (
            new Error(
              'Anexos documentos[] ainda sem contrato BFF. Rascunho preservado — '
                + 'CPF/CNPJ e demais campos MASTER não foram enviados neste save.',
            )
          );
          err.code = 'CLIENTE_HTTP_UNSUPPORTED_FIELDS';
          err.status = 422;
          err.fields = ['documentos'];
          throw err;
        }
        delete payload.documentos;
      }

      // Identidade do rascunho (boundId), não props — evita salvar A em B após reject switch.
      const targetId = clienteBoundId || formData?.id || null;
      let saved;
      if (targetId) {
        if (!podeEditar) throw new Error("Seu perfil não permite editar clientes.");
        saved = await updateInContext('Cliente', targetId, payload);
      } else {
        if (!podeCriar) throw new Error("Seu perfil não permite criar clientes.");
        saved = await createInContext('Cliente', payload);
      }

      if (isHttpBackendMode && locaisDraft !== undefined) {
        assertFormScopeCurrent();
        const clienteId = String(
          (saved && typeof saved === 'object' && /** @type {{ id?: unknown }} */ (saved).id)
            || targetId
            || '',
        ).trim();
        if (!clienteId) {
          throw new Error(
            'Cliente MASTER gravado, mas id ausente para sincronizar endereços canônicos. '
              + 'Rascunho de locais preservado — reabra e salve novamente.',
          );
        }
        const sessionBefore = readErpHttpSession();
        if (!sessionBefore?.token || !sessionBefore?.groupId) {
          throw new Error(
            'Sessão HTTP indisponível após salvar MASTER — endereços não sincronizados. '
              + 'Erro remoto ≠ sucesso local; reabra o cadastro.',
          );
        }
        const frozenScope = Object.freeze({
          token: String(sessionBefore.token || ''),
          groupId: String(sessionBefore.groupId || ''),
          empresaId: String(sessionBefore.empresaId || ''),
          actorId: String(sessionBefore.actorId || ''),
          clienteId,
        });
        // Arma gate com surfaceKey do início do save (pré-MASTER) — troca durante await desarma.
        locaisPartialStampGateRef.current = {
          clienteId,
          allow: true,
          surfaceKey: saveSurfaceKey,
        };
        const assertLocaisScope = () => {
          assertFormScopeCurrent();
          const now = /** @type {Record<string, unknown>} */ (readErpHttpSession() || {});
          if (
            String(now.token || '') !== frozenScope.token
            || String(now.groupId || '') !== frozenScope.groupId
            || String(now.empresaId || '') !== frozenScope.empresaId
            || String(now.actorId || '') !== frozenScope.actorId
          ) {
            const err = /** @type {Error & { code: string, status: number }} */ (
              new Error('Contexto/sessão mudou durante sync de endereços. Reabra o cadastro.')
            );
            err.code = 'CONTEXT_CHANGED';
            err.status = 409;
            throw err;
          }
        };
        const api = createHttpApiClient({ getScope: () => readErpHttpSession() || {} });
        // baselineIds null se carga falhou: campo não carregado não apaga persistido.
        const baselineView = locaisHttpBaselineRef.current;
        const baselineIds = Array.isArray(baselineView)
          ? baselineView
            .map((row) => (row && typeof row === 'object'
              ? String(/** @type {{ id?: unknown }} */ (row).id || '').trim()
              : ''))
            .filter(Boolean)
          : null;
        try {
          // Preferir POST /locais/sync (batchAtomic:true). Overflow/legado pré-MASTER ou fallback.
          /** @param {Record<string, unknown>|null|undefined} summary @param {string|null} reason */
          const annotateLocaisSummary = (summary, reason) => {
            if (!summary || typeof summary !== 'object') return summary;
            return {
              ...summary,
              syncPath: summary.batchAtomic === true ? 'atomic' : 'legacy',
              fallbackReason: reason || null,
            };
          };
          let locaisSummary;
          if (locaisPreferLegacyRef.current) {
            locaisSummary = annotateLocaisSummary(await syncClienteLocaisViaHttp({
              clienteId: frozenScope.clienteId,
              draft: locaisDraft,
              baselineIds,
              assertScope: assertLocaisScope,
              api: api.clientes,
            }), 'ATOMIC_OVERFLOW_PREFLIGHT');
          } else {
            try {
              locaisSummary = annotateLocaisSummary(await syncClienteLocaisAtomicViaHttp({
                clienteId: frozenScope.clienteId,
                draft: locaisDraft,
                baselineIds,
                assertScope: assertLocaisScope,
                api: api.clientes,
              }), null);
            } catch (atomicErr) {
              const atomicCode = /** @type {Error & { code?: string, message?: string }} */ (atomicErr)?.code
                || String(/** @type {Error} */ (atomicErr)?.message || '');
              const canFallback = atomicCode === 'CLIENTE_LOCAIS_SNAPSHOT_INVALID'
                || atomicCode === 'CLIENTE_LOCAIS_ATOMIC_UNAVAILABLE'
                || atomicCode === 'CLIENTE_LOCAIS_INPUT_INVALID'
                || atomicCode === 'CLIENTE_LOCAIS_ATOMIC_OVERFLOW'
                || /SNAPSHOT_INVALID|ATOMIC_UNAVAILABLE|ATOMIC_OVERFLOW|CLIENTE_LOCAIS_INPUT_INVALID/.test(atomicCode);
              // Conflito de versão / sync inválido: fail-closed (não escrever path parcial).
              if (!canFallback) throw atomicErr;
              locaisSummary = annotateLocaisSummary(await syncClienteLocaisViaHttp({
                clienteId: frozenScope.clienteId,
                draft: locaisDraft,
                baselineIds,
                assertScope: assertLocaisScope,
                api: api.clientes,
              }), atomicCode || 'ATOMIC_FALLBACK');
            }
          }
          // Summary no ref: mutation continua retornando o MASTER (contrato AST/consumidores).
          lastLocaisSyncSummaryRef.current = locaisSummary;
        } catch (syncErr) {
          const partialErr = /** @type {Error & {
            code?: string,
            summary?: {
              skipped?: boolean,
              batchAtomic?: boolean,
              created?: number,
              updated?: number,
              deleted?: number,
              reconcileRequired?: boolean,
              ops?: Array<{ op: string, localId?: string }>,
            },
          }} */ (syncErr);
          const code = partialErr?.code;
          // Preserva summary parcial para toast/retry — não anula progresso conhecido.
          if (code === CLIENTE_LOCAIS_SYNC_PARTIAL && partialErr.summary) {
            lastLocaisSyncSummaryRef.current = {
              ...partialErr.summary,
              syncPath: 'legacy',
              fallbackReason: 'SYNC_PARTIAL',
            };
          } else {
            lastLocaisSyncSummaryRef.current = null;
          }
          if (code === CLIENTE_LOCAIS_SYNC_PARTIAL) {
            // IDs confirmados no summary.ops devem ser carimbados mesmo se listLocais falhar
            // (senão retry recria o create já OK). Baseline só quando a leitura confirma.
            // P1/Bugbot: CONTEXT_CHANGED e A→B (mesmo tenant / create vazio) NÃO publicam
            // baseline/view/owned/carimbo de A no formulário B.
            const stampClienteId = frozenScope.clienteId;
            const publishStillAllowed = () => {
              const gate = locaisPartialStampGateRef.current;
              return canPublishClienteLocaisPartialReconcile({
                stampClienteId,
                liveFormClienteId: formClienteIdLiveRef.current,
                catalogClientId: locaisCatalogClientIdRef.current,
                stampGateClienteId: gate.clienteId,
                stampGateAllow: gate.allow,
                stampGateSurfaceKey: gate.surfaceKey,
                liveSurfaceKey: formSurfaceKeyRef.current,
                scopeCurrent: isFormScopeCurrent(),
              });
            };
            /** @type {Array<Record<string, unknown>>|null} */
            let mapped = null;
            let scopeRevoked = false;
            try {
              assertLocaisScope();
              if (!publishStillAllowed()) {
                scopeRevoked = true;
                lastLocaisSyncSummaryRef.current = null;
              } else {
                const rows = await api.clientes.listLocais(frozenScope.clienteId, {
                  limit: 50, ativo: true,
                });
                // Guard após await — antes de refs/setState (sessão + identidade A).
                assertLocaisScope();
                if (!publishStillAllowed()) {
                  scopeRevoked = true;
                  lastLocaisSyncSummaryRef.current = null;
                } else {
                  mapped = (Array.isArray(rows) ? rows : []).map((row) => mapClienteLocalToUiEndereco(
                    /** @type {Record<string, unknown>} */ (row),
                  ));
                  setLocaisHttpView(mapped);
                  locaisHttpBaselineRef.current = mapped;
                }
              }
            } catch (readErr) {
              const readCode = /** @type {Error & { code?: string }} */ (readErr)?.code;
              if (readCode === 'CONTEXT_CHANGED' || !isFormScopeCurrent() || !publishStillAllowed()) {
                scopeRevoked = true;
                lastLocaisSyncSummaryRef.current = null;
              } else {
                // Baseline desconhecida — sem deletes no próximo save; carimbo só se A intacto.
                locaisHttpBaselineRef.current = null;
                mapped = null;
              }
            }
            if (!scopeRevoked) {
              try { assertLocaisScope(); }
              catch {
                scopeRevoked = true;
                lastLocaisSyncSummaryRef.current = null;
              }
              if (!publishStillAllowed()) {
                scopeRevoked = true;
                lastLocaisSyncSummaryRef.current = null;
              }
            }
            if (!scopeRevoked) {
              locaisDraftOwnedRef.current = true;
              const stampMapped = mapped;
              const stampSummary = partialErr.summary;
              const stampSaveDraft = locaisDraft;
              // Carimba sobre o rascunho VIVO (prev), não o snapshot do save — Abrir rascunho
              // durante sync legado lento não pode ser descartado pelo catch PARTIAL.
              setFormData((prev) => {
                const gate = locaisPartialStampGateRef.current;
                const prevId = String(prev?.id || '').trim() || null;
                if (!canPublishClienteLocaisPartialReconcile({
                  stampClienteId,
                  liveFormClienteId: prevId,
                  catalogClientId: locaisCatalogClientIdRef.current,
                  stampGateClienteId: gate.clienteId,
                  stampGateAllow: gate.allow,
                  stampGateSurfaceKey: gate.surfaceKey,
                  liveSurfaceKey: formSurfaceKeyRef.current,
                  scopeCurrent: isFormScopeCurrent(),
                })) {
                  return prev;
                }
                try { assertLocaisScope(); }
                catch { return prev; }
                // Sem array vivo: só reutiliza snapshot do save A se o gate ainda é A (já checado).
                const live = Array.isArray(prev.locais_entrega) ? prev.locais_entrega : stampSaveDraft;
                const reconciled = reconcileClienteLocaisDraftAfterPartial(
                  live,
                  stampMapped,
                  stampSummary,
                );
                if (reconciled === live) return prev;
                return { ...prev, locais_entrega: reconciled };
              });
            }
          }
          throw syncErr;
        }
      }

      return saved;
    },
    onSuccess: (_result, savedPayload) => {
      if (!isFormScopeCurrent()) return;
      queryClient.invalidateQueries({ queryKey: ['clientes'] });
      const locaisSummary = lastLocaisSyncSummaryRef.current;
      lastLocaisSyncSummaryRef.current = null;
      const verb = formData?.id ? 'atualizado' : 'criado';
      if (
        locaisSummary
        && locaisSummary.skipped !== true
        && locaisSummary.batchAtomic === true
      ) {
        toast({
          title: `Cliente ${verb}`,
          description: 'Endereços gravados atomicamente via /locais/sync (batchAtomic:true). Cliente MASTER + locais = lote atômico só dos endereços.',
        });
      } else if (
        locaisSummary
        && locaisSummary.skipped !== true
        && locaisSummary.batchAtomic === false
      ) {
        const ops = Number(locaisSummary.created || 0)
          + Number(locaisSummary.updated || 0)
          + Number(locaisSummary.deleted || 0);
        const reason = String(/** @type {{ fallbackReason?: unknown }} */ (locaisSummary).fallbackReason || '');
        const overflow = /OVERFLOW/i.test(reason);
        const recover = locaisSummary.reconcileRequired === true
          ? ' Reabra o cliente e confira o catálogo antes de repetir o save.'
          : ' Rascunho reconciliável — reabra se a lista operacional divergir.';
        // Fallback legado / overflow: NÃO declarar salvamento integral nem esconder em toast genérico.
        toast({
          title: overflow
            ? `Cliente ${verb} — locais via legado (overflow >50 ops)`
            : `Cliente ${verb} — locais via fallback não atômico`,
          description: (ops > 0
            ? `MASTER gravado; ${ops} operação(ões) de endereço em path legado (BATCH_ATOMIC=false)`
              + (reason ? ` (${reason})` : '')
              + '. não é salvamento integral nem atomicidade MASTER+locais.'
            : `MASTER gravado; sync de endereços sem operações no path legado (BATCH_ATOMIC=false)`
              + (reason ? ` (${reason})` : '')
              + '. não é salvamento integral.')
            + recover,
          variant: 'default',
        });
      } else {
        toast({ title: `Cliente ${verb}`, description: 'Cadastro MASTER confirmado. Sync de endereços omitido ou sem operações.' });
      }
      if (onSuccess) onSuccess();
      if (onSubmit) onSubmit(savedPayload || buildPayload(formData));
      if (onCloseNorm) onCloseNorm();
    },
    onError: (error) => {
      const sameScope = isFormScopeCurrent();
      const err = /** @type {Error & {
        code?: string,
        summary?: {
          reconcileRequired?: boolean,
          created?: number,
          updated?: number,
          deleted?: number,
          ops?: Array<{ op?: string, localId?: string }>,
        },
      }} */ (error);
      const partial = err?.code === CLIENTE_LOCAIS_SYNC_PARTIAL;
      // MASTER pode ter gravado; sync parcial ≠ sucesso. Baseline atualizada; rascunho preservado.
      if (partial) {
        queryClient.invalidateQueries({ queryKey: ['clientes'] });
      }
      const summary = err?.summary || lastLocaisSyncSummaryRef.current;
      const done = summary
        ? `Progresso: criados=${Number(summary.created || 0)}, atualizados=${Number(summary.updated || 0)}, removidos=${Number(summary.deleted || 0)}.`
        : '';
      const ids = Array.isArray(summary?.ops)
        ? summary.ops.map((op) => op?.localId).filter(Boolean).slice(0, 8)
        : [];
      const idsLabel = ids.length ? ` IDs gravados (amostra): ${ids.join(', ')}.` : '';
      const formattedSaveError = formatClienteSaveError(error, sameScope);
      setSaveError(partial ? {
        title: "Endereços parcialmente sincronizados — rascunho preservado",
        description: `${err?.message || String(error)} ${done}${idsLabel} Catálogo operacional atualizado; edições pendentes no formulário foram mantidas.`,
        code: CLIENTE_LOCAIS_SYNC_PARTIAL,
      } : formattedSaveError);
      toast({
        title: !sameScope
          ? "Contexto alterado"
          : (partial ? "Endereços parcialmente sincronizados — rascunho preservado" : formattedSaveError.title),
        description: !sameScope
          ? "A operação anterior falhou. Reabra o cadastro no contexto atual."
          : partial
            ? `${err?.message || String(error)} ${done}${idsLabel} `
              + 'Catálogo operacional atualizado; edições pendentes no formulário foram mantidas — revise e salve de novo (não repita às cegas).'
            : formattedSaveError.description,
        variant: "destructive"
      });
      if (partial) lastLocaisSyncSummaryRef.current = null;
    }
  });

  useEffect(() => {
    if (saveMutation.isPending || saveMutation.isSuccess) setSaveError(null);
  }, [saveMutation.isPending, saveMutation.isSuccess]);

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      assertFormScopeCurrent();
      if (!contextoValido) throw new Error("Selecione um grupo ou empresa antes de excluir clientes.");
      if (!podeExcluir) throw new Error("Seu perfil não permite excluir clientes.");
      return deleteInContext('Cliente', id);
    },
    onSuccess: () => {
      if (!isFormScopeCurrent()) return;
      queryClient.invalidateQueries({ queryKey: ['clientes'] });
      toast({ title: "✅ Cliente excluído com sucesso!" });
      if (onSuccess) onSuccess();
      if (onCloseNorm) onCloseNorm();
    },
    onError: (error) => {
      const sameScope = isFormScopeCurrent();
      toast({
        title: sameScope ? "❌ Erro ao excluir cliente" : "Contexto alterado",
        description: sameScope ? (error?.message || String(error)) : "A operação anterior falhou. Reabra o cadastro no contexto atual.",
        variant: "destructive"
      });
    }
  });

  const handleExcluir = () => {
    try { assertFormScopeCurrent(); }
    catch (error) { toast({ title: 'Salvamento bloqueado', description: error.message, variant: 'destructive' }); return; }
    if (!window.confirm(`Tem certeza que deseja excluir o cliente "${formData.nome}"? Esta ação não pode ser desfeita.`)) {
      return;
    }
    if (!formData?.id) return;
    deleteMutation.mutate(formData.id);
  };

  const handleAlternarStatus = () => {
    if (!podeEditar) {
      toast({ title: "Seu perfil não permite alterar status de clientes.", variant: "destructive" });
      return;
    }
    if (!contextoValido) {
      toast({ title: "Selecione grupo ou empresa antes de alterar status.", variant: "destructive" });
      return;
    }
    const novoStatus = formData.status === 'Ativo' ? 'Inativo' : 'Ativo';
    setFormData({ ...formData, status: novoStatus });
  };

  /** Rascunho de contatos/endereços — NÃO grava no backend; só `handleSave`/`saveMutation` persistem. */
  /**
   * Exibição Contatos: canais canônicos apenas (quarentena ≠ contato válido).
   * Sem contatos[] no transporte: resumo escalar (≠ lista completa); omit-if-unknown no save.
   * Celular ≠ WhatsApp automático (mesmo contrato do Painel).
   */
  const contatosQuarentena = Array.isArray(formData.contatos)
    ? partitionContatosByCanal(formData.contatos).quarentena
    : [];
  const contatosViewForUi = (() => {
    if (Array.isArray(formData.contatos)) {
      return formData.contatos.filter((c) => isContatoCanalCanonico(c?.tipo));
    }
    const items = formData.contatos_escalares?.items;
    if (Array.isArray(items) && items.length > 0) {
      return items
        .map((item) => ({
          nome: "",
          tipo: item.tipo || item.canal || "Telefone",
          valor: item.valor || "",
          principal: false,
        }))
        .filter((c) => isContatoCanalCanonico(c.tipo));
    }
    const seeded = [];
    const push = (tipo, valor) => {
      if (valor == null || String(valor).trim() === "") return;
      seeded.push({ nome: "", tipo, valor: String(valor).trim(), principal: false });
    };
    push("E-mail", formData.email);
    push("Telefone", formData.telefone);
    push("Celular", formData.celular);
    return seeded;
  })();

  /** Locais canônicos BFF — leitura; write via `/locais` no save (não MASTER). */
  const [locaisHttpView, setLocaisHttpView] = useState(/** @type {unknown[]|undefined} */ (undefined));
  /** Contagem de entrega em revisão — null se falhou/desconhecido (≠ zero). */
  const [revisaoEntregaTotal, setRevisaoEntregaTotal] = useState(/** @type {number|null} */ (null));
  const reviewClienteId = clienteBoundId || cliente?.id || null;
  useEffect(() => { setRevisaoEntregaTotal(null); }, [reviewClienteId]);
  /** Baseline lido para soft-delete só quando a carga HTTP concluiu (ref evita stale no mutate). */
  const locaisHttpBaselineRef = useRef(/** @type {unknown[]|null|undefined} */ (undefined));
  /** true só após edição explícita do rascunho (apply/openDraft) — [] inicial ≠ owned. */
  const locaisDraftOwnedRef = useRef(false);
  /** Cliente efetivo do catálogo — ownership só zera quando este id muda (não em reopen rejeitado). */
  const locaisCatalogClientIdRef = useRef(/** @type {string|null|undefined} */ (undefined));
  /** Último summary de sync `/locais` — BATCH_ATOMIC=false nunca vira toast de salvamento integral. */
  const lastLocaisSyncSummaryRef = useRef(/** @type {{
    skipped?: boolean,
    batchAtomic?: boolean,
    created?: number,
    updated?: number,
    deleted?: number,
    reconcileRequired?: boolean,
    syncPath?: string,
    fallbackReason?: string|null,
    ops?: Array<{ op?: string, localId?: string }>,
  }|null} */ (null));
  /** true se o lote atomico overflow (>50 ops) — legado antes do MASTER, sem órfãos. */
  const locaisPreferLegacyRef = useRef(false);
  /** Id do formulário vivo (ref) — mutation PARTIAL não usa formData fechado do render do save. */
  const formClienteIdLiveRef = useRef(/** @type {string|null} */ (null));
  formClienteIdLiveRef.current = String(formData?.id || '').trim() || null;
  /**
   * Gate do carimbo PARTIAL: surfaceKey capturada antes do MASTER; desarmado ao trocar identidade.
   * Evita publicar baseline/view/owned/ids de A em B (mesmo tenant / create vazio).
   */
  const formSurfaceKeyRef = useRef(0);
  const locaisPartialStampGateRef = useRef(/** @type {{
    clienteId: string|null,
    allow: boolean,
    surfaceKey: number,
  }} */ ({
    clienteId: null,
    allow: false,
    surfaceKey: 0,
  }));
  useEffect(() => {
    const id = clienteBoundId || cliente?.id || null;
    const clientChanged = locaisCatalogClientIdRef.current !== id;
    if (clientChanged) {
      locaisCatalogClientIdRef.current = id;
      locaisDraftOwnedRef.current = false;
      formSurfaceKeyRef.current += 1;
      // Qualquer troca de identidade (inclui A→novo create) desarma publish do save anterior.
      if (locaisPartialStampGateRef.current.allow) {
        locaisPartialStampGateRef.current.allow = false;
      }
    }
    // Create HTTP: sem id = catálogo vazio confirmado (permite rascunho no 1º save).
    if (!id) {
      if (isHttpBackendMode) {
        setLocaisHttpView([]);
        locaisHttpBaselineRef.current = [];
      } else {
        setLocaisHttpView(undefined);
        locaisHttpBaselineRef.current = undefined;
      }
      return undefined;
    }
    if (!isHttpBackendMode) {
      setLocaisHttpView(undefined);
      locaisHttpBaselineRef.current = undefined;
      return undefined;
    }
    // Mesmo cliente efetivo com baseline já materializado — não limpa owned nem refetch.
    if (!clientChanged && Array.isArray(locaisHttpBaselineRef.current)) {
      return undefined;
    }
    let cancelled = false;
    const session = readErpHttpSession();
    if (!session?.token || !session?.groupId) {
      setLocaisHttpView(undefined);
      locaisHttpBaselineRef.current = undefined;
      return undefined;
    }
    // Limpa visão anterior antes do fetch — loading ≠ catálogo vazio confirmado.
    setLocaisHttpView(undefined);
    locaisHttpBaselineRef.current = undefined;
    (async () => {
      try {
        const api = createHttpApiClient({ getScope: () => readErpHttpSession() || {} });
        const rows = await api.clientes.listLocais(id, { limit: 50, ativo: true });
        if (cancelled) return;
        const mapped = (Array.isArray(rows) ? rows : []).map((row) => mapClienteLocalToUiEndereco(
          /** @type {Record<string, unknown>} */ (row),
        ));
        setLocaisHttpView(mapped);
        locaisHttpBaselineRef.current = mapped;
      } catch {
        if (!cancelled) {
          setLocaisHttpView(undefined);
          // Carga falhou: não autoriza remoção por omissão.
          locaisHttpBaselineRef.current = null;
        }
      }
    })();
    return () => { cancelled = true; };
  }, [clienteBoundId, cliente?.id]);

  /** Troca CPA↔3Z / grupo: descarta catálogo e rascunho de locais (espelho Cadastral incluso). */
  useEffect(() => {
    const discardLocaisOnContextChange = () => {
      setLocaisHttpView(undefined);
      locaisHttpBaselineRef.current = undefined;
      locaisCatalogClientIdRef.current = undefined;
      locaisDraftOwnedRef.current = false;
      formSurfaceKeyRef.current += 1;
      if (locaisPartialStampGateRef.current.allow) {
        locaisPartialStampGateRef.current.allow = false;
      }
      setFormData((prev) => {
        if (!Object.prototype.hasOwnProperty.call(prev, 'locais_entrega')) return prev;
        const next = { ...prev };
        delete next.locais_entrega;
        return next;
      });
    };
    window.addEventListener(HTTP_CONTEXT_CHANGED, discardLocaisOnContextChange);
    return () => window.removeEventListener(HTTP_CONTEXT_CHANGED, discardLocaisOnContextChange);
  }, []);

  /**
   * [] inicial do form ≠ catálogo HTTP confirmado.
   * Draft só manda com itens ou ownership explícita (apply/openDraft) — baseline sozinho não assume [].
   */
  const locaisDraftAssumed = Array.isArray(formData.locais_entrega)
    && (formData.locais_entrega.length > 0 || locaisDraftOwnedRef.current);
  const locaisViewForUi = locaisDraftAssumed
    ? formData.locais_entrega
    : (Array.isArray(locaisHttpView) ? locaisHttpView : (Array.isArray(formData.locais_entrega) ? formData.locais_entrega : []));

  /** Operacional: create sem id = loaded ([]); rascunho não confirma catálogo HTTP. */
  const locaisOperacionalLoadStatus = (() => {
    if (!isHttpBackendMode) {
      return Array.isArray(formData.locais_entrega) ? 'loaded' : 'unknown';
    }
    // Create: baseline [] confirmado — permite adicionar antes do 1º save.
    if (!(clienteBoundId || cliente?.id)) {
      return Array.isArray(locaisHttpBaselineRef.current) ? 'loaded' : 'unknown';
    }
    if (locaisHttpBaselineRef.current === null) return 'failed';
    if (Array.isArray(locaisHttpView) || Array.isArray(locaisHttpBaselineRef.current)) {
      return 'loaded';
    }
    return 'loading';
  })();

  /** HTTP: espelho CADASTRAL/FISCAL de cliente_locais nos campos visuais (sem gravar MASTER). */
  const enderecoPrincipalDisplay = resolveEnderecoPrincipalForDisplay({
    isHttp: isHttpBackendMode,
    formPrincipal: formData.endereco_principal,
    locais: locaisViewForUi,
  });

  const applyContatosDraft = (novosContatos) => {
    if (formFieldsLocked) return;
    setFormData((prev) => {
      const quarantine = Array.isArray(prev.contatos)
        ? partitionContatosByCanal(prev.contatos).quarentena
        : [];
      const validos = Array.isArray(novosContatos) ? novosContatos : [];
      return { ...prev, contatos: [...validos, ...quarantine] };
    });
  };
  const applyEnderecosDraft = (novosEnderecos) => {
    if (formFieldsLocked) return;
    // Mesma guarda do openDraft: owned parcial antes do catálogo soft-deleta o restante no save.
    // Throw: Gerenciar trata onChange rejeitado como falha e mantém o diálogo aberto.
    if (isHttpBackendMode) {
      if (locaisHttpBaselineRef.current === null) {
        const err = new Error('Catálogo operacional indisponível — edição não aplicada. Reabra o cliente.');
        toast({ title: 'Catálogo operacional indisponível', description: err.message, variant: 'destructive' });
        throw err;
      }
      if (!Array.isArray(locaisHttpView) && !Array.isArray(locaisHttpBaselineRef.current)) {
        const err = new Error('Locais HTTP ainda carregando — edição não aplicada para não apagar outros endereços no save.');
        toast({ title: 'Aguarde o catálogo operacional', description: err.message, variant: 'destructive' });
        throw err;
      }
    }
    locaisDraftOwnedRef.current = true;
    setFormData((prev) => ({ ...prev, locais_entrega: novosEnderecos }));
  };

  /**
   * ENTREGA: revisão → rascunho operacional (não ativa/grava).
   * FISCAL: não copia para MASTER.endereco_principal — revisão in-place via allowReviewEdit.
   */
  const reviewDraftSurfaceAtRender = formSurfaceKeyRef.current;
  const openLocalDraftFromReview = (payload) => {
    if (formFieldsLocked) return;
    const {
      finalidade,
      ui,
      local,
      clienteId: reviewClienteId,
      groupId: reviewGroupId,
      empresaId: reviewEmpresaId,
      session: reviewSession,
    } = payload && typeof payload === 'object' ? payload : {};
    if (!ui || typeof ui !== 'object') return;
    if (finalidade === 'FISCAL') {
      toast({
        title: 'Fiscal não abre rascunho MASTER',
        description: 'Use «Revisar fiscal» no painel de revisão (activate:false). Nada foi copiado para endereco_principal.',
        variant: 'destructive',
      });
      return;
    }
    if (finalidade !== 'ENTREGA') return;
    // Sem fallback ao render antigo quando a superfície virou create vazio / outro cliente.
    if (reviewDraftSurfaceAtRender !== formSurfaceKeyRef.current || !isFormScopeCurrent()) return;
    const liveCliente = formClienteIdLiveRef.current || null;
    const liveSession = readErpHttpSession();
    if (!canApplyClienteLocalReviewDraftToForm({
      reviewClienteId,
      liveFormClienteId: liveCliente,
      reviewGroupId,
      liveGroupId: groupId,
      reviewEmpresaId,
      liveEmpresaId: empresaAtual?.id ?? null,
      reviewSession,
      liveSession,
      localClienteId: local?.cliente_id ?? ui?.cliente_id ?? null,
    })) {
      toast({
        title: 'Revisão de outro contexto',
        description: 'Rascunho não aplicado — cliente/grupo/empresa/sessão da revisão não coincidem com o formulário atual. Rascunho e permissões preservados.',
        variant: 'destructive',
      });
      return;
    }
    // Fail-closed: sem catálogo HTTP confirmado, owned+review-only soft-deleta o restante no save.
    if (isHttpBackendMode) {
      if (locaisHttpBaselineRef.current === null) {
        toast({
          title: 'Catálogo operacional indisponível',
          description: 'Falha na leitura de locais — rascunho não aberto. Reabra o cliente e tente de novo.',
          variant: 'destructive',
        });
        return;
      }
      if (!Array.isArray(locaisHttpView) && !Array.isArray(locaisHttpBaselineRef.current)) {
        toast({
          title: 'Aguarde o catálogo operacional',
          description: 'Locais HTTP ainda carregando — rascunho não aberto para não apagar outros endereços no save.',
          variant: 'destructive',
        });
        return;
      }
    }
    setActiveTab('enderecos');
    locaisDraftOwnedRef.current = true;
    setFormData((prev) => {
      // Revalida id vivo + superfície (create vazio / ABA) — sem prevId não aplica.
      const prevId = String(prev?.id || '').trim();
      if (!prevId || String(reviewClienteId) !== prevId
        || reviewDraftSurfaceAtRender !== formSurfaceKeyRef.current || !isFormScopeCurrent()) return prev;
      // Base = draft com itens, senão catálogo HTTP confirmado (view ou baseline).
      const httpList = Array.isArray(locaisHttpView)
        ? locaisHttpView
        : (Array.isArray(locaisHttpBaselineRef.current) ? locaisHttpBaselineRef.current : null);
      const draftList = Array.isArray(prev.locais_entrega) ? prev.locais_entrega : null;
      const list = (draftList && draftList.length > 0)
        ? [...draftList]
        : (httpList ? [...httpList] : []);
      const id = String(ui.id || '').trim();
      const without = id ? list.filter((row) => String(row?.id || '') !== id) : list;
      return {
        ...prev,
        locais_entrega: [...without, { ...ui, _rascunho_revisao: true, _fonte: 'cliente_locais_revisao' }],
      };
    });
    toast({
      title: 'Rascunho de entrega no formulário',
      description: 'Local de revisão copiado para o rascunho operacional. Não foi ativado nem gravado — complete e Salve para validar.',
    });
  };

  /** Gravação efetiva no backend (proprietário canônico de persistência deste cadastro). */
  const handleSave = () => {
    try { assertFormScopeCurrent(); }
    catch (error) { toast({ title: 'Contexto alterado', description: error.message, variant: 'destructive' }); return; }
    setIsSaving(true);
    saveMutation.mutate(isHttpBackendMode ? formData : buildPayload(formData), {
      onSettled: () => setIsSaving(false)
    });
  };

  const calcularSituacaoCredito = () => {
    const limite = formData.condicao_comercial?.limite_credito || 0;
    const utilizado = formData.condicao_comercial?.limite_credito_utilizado || 0;
    const percentualUtilizado = limite > 0 ? (utilizado / limite) * 100 : 0;

    if (formData.status === 'Bloqueado') return 'Bloqueado';
    if (percentualUtilizado >= 90) return 'Bloqueado';
    if (percentualUtilizado >= 70) return 'Alerta';
    return 'OK';
  };

  const handleDadosCNPJ = (dados) => {
    setFormData(prev => {
      const newFormData = {
        ...prev,
        nome: dados.razao_social || prev.nome,
        razao_social: dados.razao_social || "",
        nome_fantasia: dados.nome_fantasia || "",
        inscricao_estadual: dados.inscricao_estadual || prev.inscricao_estadual,
        inscricao_municipal: dados.inscricao_municipal || prev.inscricao_municipal,
        cnae_principal: dados.cnae_principal || prev.cnae_principal,
        ramo_atividade: dados.cnae_principal || prev.ramo_atividade,
        status_fiscal_receita: dados.situacao_cadastral || "Não Verificado",
        porte_empresa: dados.porte || prev.porte_empresa,
        endereco_principal: {
          ...prev.endereco_principal,
          cep: dados.endereco_completo?.cep || prev.endereco_principal.cep,
          logradouro: dados.endereco_completo?.logradouro || prev.endereco_principal.logradouro,
          numero: dados.endereco_completo?.numero || prev.endereco_principal.numero,
          bairro: dados.endereco_completo?.bairro || prev.endereco_principal.bairro,
          cidade: dados.endereco_completo?.cidade || prev.endereco_principal.cidade,
          estado: dados.endereco_completo?.uf || prev.endereco_principal.estado,
          complemento: dados.endereco_completo?.complemento || prev.endereco_principal.complemento
        },
        configuracao_fiscal: {
          ...prev.configuracao_fiscal,
          regime_tributario: dados.porte === 'MEI' ? 'MEI' :
                            ['ME', 'EPP'].includes(dados.porte) ? 'Simples Nacional' :
                            prev.configuracao_fiscal.regime_tributario
        }
      };

      if (dados.email && !(newFormData.contatos || []).some(c => c.valor === dados.email)) {
        newFormData.contatos = [
          ...(newFormData.contatos || []),
          { tipo: 'E-mail', valor: dados.email, principal: true }
        ];
      }

      if (dados.telefone && !(newFormData.contatos || []).some(c => c.valor === dados.telefone)) {
        newFormData.contatos = [
          ...(newFormData.contatos || []),
          { tipo: 'Telefone', valor: dados.telefone, principal: !dados.email }
        ];
      }
      return newFormData;
    });

    toast({
      title: "✅ Dados REAIS da Receita Federal preenchidos!",
      description: `${dados.razao_social} - ${dados.situacao_cadastral}${dados.inscricao_estadual ? ' - IE: ' + dados.inscricao_estadual : ''}`,
      duration: 5000
    });
  };

  const handleDadosCEP = (dados) => {
    setFormData(prev => ({
      ...prev,
      endereco_principal: {
        ...prev.endereco_principal,
        logradouro: dados.logradouro || "",
        bairro: dados.bairro || "",
        cidade: dados.cidade || "",
        estado: dados.uf || "",
        latitude: dados.latitude || null,
        longitude: dados.longitude || null,
        mapa_url: dados.latitude && dados.longitude
          ? `https://www.google.com/maps?q=${dados.latitude},${dados.longitude}`
          : ""
      }
    }));

    toast({ title: "✅ Endereço preenchido automaticamente!" });
  };

  const gerarMapaUrl = (endereco) => {
    if (endereco.latitude && endereco.longitude) {
      return `https://www.google.com/maps?q=${endereco.latitude},${endereco.longitude}`;
    }
    if (endereco.cep) {
      return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${endereco.logradouro}, ${endereco.numero}, ${endereco.bairro}, ${endereco.cidade}, ${endereco.estado}, ${endereco.cep}`
      )}`;
    }
    return "";
  };

  const content = (
    <>
      <div className="border-b pb-4 px-6 pt-6 flex-shrink-0 bg-white sticky top-0 z-10">
        <div className="flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <User className="w-6 h-6 text-sky-600" />
                {cliente?.id ? 'Editar Cliente' : 'Novo Cliente'}
              </h2>
              {cliente?.id && (
                <div className="flex items-center gap-2 mt-2">
                  <Badge className={
                    formData.status === 'Ativo' ? 'bg-green-100 text-green-700' :
                    formData.status === 'Prospect' ? 'bg-sky-100 text-sky-700' :
                    formData.status === 'Bloqueado' ? 'bg-red-100 text-red-700' :
                    'bg-gray-100 text-gray-700'
                  }>
                    {formData.status}
                  </Badge>
                  <span className="text-sm text-slate-600">
                    {formData.tipo === 'Pessoa Física' ? formData.cpf : formData.cnpj}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {cliente?.id && (
                <>
                  <Button
                                    type="button"
                                    variant="outline"
                                    data-permission="Cadastros.Cliente.editar"
                                    data-action="Cadastros.Cliente.alterarStatus"
                                    data-sensitive
                                    onClick={handleAlternarStatus}
                                    disabled={!podeEditar || !contextoValido}
                                    className={formData.status === 'Ativo' ? 'border-orange-300 text-orange-700' : 'border-green-300 text-green-700'}
                  >
                    {formData.status === 'Ativo' ? (
                      <>
                        <PowerOff className="w-4 h-4 mr-2" />
                        Inativar
                      </>
                    ) : (
                      <>
                        <Power className="w-4 h-4 mr-2" />
                        Ativar
                      </>
                    )}
                  </Button>
                  <Button
                                    type="button"
                                    variant="destructive"
                                    data-permission="Cadastros.Cliente.excluir"
                                    data-sensitive
                                    onClick={handleExcluir}
                                    disabled={deleteMutation.isPending || !podeExcluir || !contextoValido}
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    {deleteMutation.isPending ? 'Excluindo...' : 'Excluir'}
                  </Button>
                </>
              )}
              <Button
                onClick={handleSave}
                data-permission={cliente?.id ? "Cadastros.Cliente.editar" : "Cadastros.Cliente.criar"}
                data-action="Cadastros.Cliente.salvar"
                data-sensitive
                disabled={isSaving || saveMutation.isPending || isLoadingRecord || loadIncomplete || !contextoValido || (clienteBoundId ? !podeEditar : !podeCriar)}
                className="bg-sky-600 hover:bg-sky-700"
              >
                <Save className="w-4 h-4 mr-2" />
                {saveMutation.isPending ? 'Salvando..' : 'Salvar Cliente'}
              </Button>
            </div>
          </div>
      </div>

      {Boolean(cliente?.id) && (formData.contatos === undefined || formData.locais_entrega === undefined || formData.documentos === undefined) && (
        <div
          className="mx-6 mt-3 rounded-sm border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 shrink-0"
          data-pendencia="cliente-parcial"
          role="status"
        >
          {[
            formData.contatos === undefined ? "contatos" : null,
            formData.locais_entrega === undefined ? "endereços de entrega/cobrança" : null,
            formData.documentos === undefined ? "documentos" : null,
          ].filter(Boolean).join(", ")
            + " ainda não recuperados nesta carga — o salvamento omite esses campos (sem apagar a fonte)."}
          {" "}Endereço cadastral/fiscal permanece em Dados Gerais; não presumir entrega = cadastral. Celular ≠ WhatsApp.
        </div>
      )}

      {isReadOnlyMode && (
        <Alert
          className="mx-6 mt-3 border-slate-300 bg-slate-50 shrink-0"
          data-cliente-readonly="true"
          role="status"
        >
          <AlertCircle className="h-4 w-4 text-slate-600" />
          <AlertDescription className="text-xs text-slate-700">
            Modo somente leitura — seu perfil permite consultar este cadastro, mas não editar nem salvar alterações.
          </AlertDescription>
        </Alert>
      )}

      {saveError && (
        <Alert
          variant="destructive"
          className="mx-6 mt-3 shrink-0"
          data-cliente-save-error="true"
          data-error-code={saveError.code || ""}
          role="alert"
        >
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="text-xs">
            <p className="font-semibold">{saveError.title}</p>
            <p className="mt-0.5">{saveError.description}</p>
          </AlertDescription>
        </Alert>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 min-h-0 flex flex-col overflow-hidden">
        <TabsList className="grid w-full grid-cols-7 flex-shrink-0 px-6 bg-slate-50" aria-label="Abas do cadastro de cliente">
            <TabsTrigger value="dados-gerais" className="text-xs">
              <User className="w-3 h-3 mr-1" />
              Dados Gerais
            </TabsTrigger>
            <TabsTrigger value="contatos" className="text-xs">
              <Phone className="w-3 h-3 mr-1" />
              Contatos
            </TabsTrigger>
            <TabsTrigger value="enderecos" className="text-xs">
              <MapPin className="w-3 h-3 mr-1" />
              Endereços
            </TabsTrigger>
            <TabsTrigger value="financeiro" className="text-xs">
              <DollarSign className="w-3 h-3 mr-1" />
              Financeiro
            </TabsTrigger>
            <TabsTrigger value="fiscal" className="text-xs">
              <FileText className="w-3 h-3 mr-1" />
              Fiscal
            </TabsTrigger>
            <TabsTrigger value="historico" className="text-xs" disabled={!cliente?.id}>
              <Clock className="w-3 h-3 mr-1" />
              Histórico
            </TabsTrigger>
            <TabsTrigger value="anexos" className="text-xs">
              <Paperclip className="w-3 h-3 mr-1" />
              Anexos
            </TabsTrigger>
          </TabsList>

        <ScrollArea className="flex-1 min-h-0">
          <div className="px-6 pb-6">
            <TabsContent value="dados-gerais" className="space-y-6 m-0 mt-4">
              {sugestaoBanner.visible && !cliente?.id && (
                <Alert
                  className={
                    sugestaoBanner.tone === 'match'
                      ? 'border-amber-300 bg-amber-50'
                      : 'border-slate-300 bg-slate-50'
                  }
                  data-action="cliente-sugestao-vinculo"
                  data-sugestao-tone={sugestaoBanner.tone}
                >
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <p className="font-semibold text-sm">{sugestaoBanner.title}</p>
                    <p className="text-sm mt-1">{sugestaoBanner.detail}</p>
                    <p className="text-xs mt-2 text-slate-600">
                      Esta tela não mescla cadastros. Use o cliente existente ou revise com autorização.
                    </p>
                  </AlertDescription>
                </Alert>
              )}
              <CadastroCodigoRegistroField
                hasId={Boolean(cliente?.id)}
                entityId={cliente?.id}
                value={formData.codigo ?? cliente?.codigo}
                action="codigo-registro-cliente-completo"
              />
              <div className="grid grid-cols-2 gap-4">
                <fieldset
                  disabled={isReadOnlyMode || isLoadingRecord || loadIncomplete}
                  className="col-span-2 grid grid-cols-2 gap-4 min-w-0 border-0 p-0 m-0"
                >
                <div>
                  <Label htmlFor="tipo">Tipo de Pessoa *</Label>
                  <Select
                    value={formData.tipo || "Pessoa Física"}
                    onValueChange={(value) => setFormData({ ...formData, tipo: value })}
                  >
                    <SelectTrigger id="tipo">
                      <SelectValue placeholder="Selecione o tipo…" />
                    </SelectTrigger>
                    <SelectContent className="z-[99999]">
                      <SelectItem value="Pessoa Física">Pessoa Física</SelectItem>
                      <SelectItem value="Pessoa Jurídica">Pessoa Jurídica</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="status">Situação *</Label>
                  <Select
                    value={formData.status || "Prospect"}
                    onValueChange={(value) => setFormData({ ...formData, status: value })}
                  >
                    <SelectTrigger id="status">
                      <SelectValue placeholder="Selecione a situação…" />
                    </SelectTrigger>
                    <SelectContent className="z-[99999]">
                      <SelectItem value="Prospect">Prospect</SelectItem>
                      <SelectItem value="Ativo">Ativo</SelectItem>
                      <SelectItem value="Inativo">Inativo</SelectItem>
                      <SelectItem value="Bloqueado">Bloqueado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {(formData.tipo !== "Pessoa Jurídica" || (formData.nome && formData.nome.trim() !== (formData.razao_social || "").trim())) && <div className="col-span-2">
                  <Label htmlFor="nome">{formData.tipo === "Pessoa Jurídica" ? "Nome de exibição" : "Nome completo *"}</Label>
                  <Input
                    id="nome"
                    type="text"
                    autoComplete="name"
                    spellCheck={false}
                    value={formData.nome}
                    onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                    required={formData.tipo !== "Pessoa Jurídica"}
                    placeholder={formData.tipo === "Pessoa Jurídica" ? "Nome de exibição…" : "Nome completo…"}
                  />
                </div>
                }

                {formData.tipo === "Pessoa Jurídica" && (
                  <>
                    <div>
                      <Label htmlFor="razao_social">Razão Social</Label>
                      <Input
                        id="razao_social"
                        type="text"
                        autoComplete="organization"
                        spellCheck={false}
                        value={formData.razao_social}
                        onChange={(e) => setFormData({ ...formData, razao_social: e.target.value })}
                        required
                        placeholder="Razão social…"
                      />
                    </div>

                    <div>
                      <Label htmlFor="nome_fantasia">Nome Fantasia</Label>
                      <Input
                        id="nome_fantasia"
                        type="text"
                        autoComplete="organization"
                        spellCheck={false}
                        value={formData.nome_fantasia}
                        onChange={(e) => setFormData({ ...formData, nome_fantasia: e.target.value })}
                        placeholder="Nome fantasia…"
                      />
                    </div>

                    <div>
                      <Label htmlFor="cnpj">CNPJ</Label>
                      <Input
                        id="cnpj"
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        spellCheck={false}
                        value={formData.cnpj}
                        onChange={(e) => {
                          setFormData({ ...formData, cnpj: e.target.value });
                          if (!documentoProntoParaSugestao(e.target.value)) {
                            setSugestaoBanner(buildClienteSugestaoVinculoBanner({}));
                          }
                        }}
                        onBlur={(e) => { void consultarSugestaoVinculo(e.target.value); }}
                        placeholder="00.000.000/0000-00…"
                        data-action="cliente-cnpj"
                      />
                    </div>

                    <div>
                      <Label>&nbsp;</Label>
                      <BotaoBuscaAutomatica
                        tipo="cnpj"
                        valor={formData.cnpj}
                        onDadosEncontrados={handleDadosCNPJ}
                        disabled={!formData.cnpj || formData.cnpj.replace(/\D/g, '').length < 14}
                      />
                    </div>

                    <div>
                      <Label htmlFor="inscricao_estadual">Inscrição Estadual</Label>
                      <Input
                        id="inscricao_estadual"
                        value={formData.inscricao_estadual}
                        onChange={(e) => setFormData({ ...formData, inscricao_estadual: e.target.value })}
                      />
                    </div>

                    <div>
                      <Label htmlFor="inscricao_municipal">Inscrição Municipal</Label>
                      <Input
                        id="inscricao_municipal"
                        value={formData.inscricao_municipal}
                        onChange={(e) => setFormData({ ...formData, inscricao_municipal: e.target.value })}
                      />
                    </div>
                  </>
                )}

                {formData.tipo === "Pessoa Física" && (
                  <>
                    <div>
                      <Label htmlFor="cpf">CPF</Label>
                      <Input
                        id="cpf"
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        spellCheck={false}
                        value={formData.cpf}
                        onChange={(e) => {
                          setFormData({ ...formData, cpf: e.target.value });
                          if (!documentoProntoParaSugestao(e.target.value)) {
                            setSugestaoBanner(buildClienteSugestaoVinculoBanner({}));
                          }
                        }}
                        onBlur={(e) => { void consultarSugestaoVinculo(e.target.value); }}
                        placeholder="000.000.000-00…"
                        data-action="cliente-cpf"
                      />
                    </div>

                    <div>
                      <Label>&nbsp;</Label>
                      <BotaoBuscaAutomatica
                        tipo="cpf"
                        valor={formData.cpf}
                        onDadosEncontrados={(dados) => {
                          if (dados.valido) {
                            setFormData({ ...formData, cpf: dados.formatado });
                            toast({ title: "✅ CPF validado com sucesso!" });
                          }
                        }}
                        disabled={!formData.cpf || formData.cpf.replace(/\D/g, '').length < 11}
                      />
                    </div>

                    <div>
                      <Label htmlFor="rg">RG</Label>
                      <Input
                        id="rg"
                        value={formData.rg ?? ""}
                        onChange={(e) => setFormData({ ...formData, rg: e.target.value === "" ? null : e.target.value })}
                      />
                    </div>
                  </>
                )}

                <ClienteDadosImportadosSection
                  formData={formData}
                  setFormData={setFormData}
                  originalRecord={cliente}
                  readOnly={isReadOnlyMode || isLoadingRecord || loadIncomplete}
                  isHttpMode={isHttpBackendMode}
                />
                </fieldset>
                {isHttpBackendMode && (
                  <section className="col-span-2 space-y-2 border-t pt-4" aria-labelledby="cliente-endereco-cadastral">
                    <h3 id="cliente-endereco-cadastral" className="font-semibold">Endereço cadastral</h3>
                    {locaisViewForUi.filter(local => local._finalidades?.includes('CADASTRAL')
                      || (locaisDraftOwnedRef.current && local.tipo_endereco === 'Cadastral')).map((local, index) => (
                      <address key={local.id ?? index} className="text-sm not-italic">
                        {[local.logradouro, local.numero, local.complemento, local.bairro, local.cidade, local.estado, local.cep]
                          .filter(Boolean).join(', ') || local.apelido || 'Endereço incompleto'}
                      </address>
                    ))}
                    <Button type="button" variant="outline" onClick={() => setActiveTab('enderecos')}>
                      Abrir endereços do cliente
                    </Button>
                  </section>
                )}

                <div className="col-span-2 pt-4 border-t">
                  {isHttpBackendMode ? (
                    <p className="text-xs text-slate-600 mb-2" data-block="fiscal-cliente-local-canonico" role="note">
                      Endereço canônico = cliente_locais (CADASTRAL/FISCAL). Os campos abaixo espelham o local
                      cadastral/fiscal para leitura — HTTP rejeita gravação em MASTER.endereco_principal.
                      Edite Cadastral/Fiscal na aba Endereços ou em «Revisar fiscal» (activate:false).
                      ENTREGA ≠ CADASTRAL — finalidades permanecem separadas no sync.
                    </p>
                  ) : null}
                  <h3 className="font-semibold mb-3">Endereço Principal (Fiscal)</h3>
                  {isHttpBackendMode && <ClienteLocaisRevisao clienteId={clienteBoundId || cliente?.id} groupId={groupId} empresaId={empresaAtual?.id} finalidade="FISCAL" allowReviewEdit />}
                  <fieldset
                    disabled={isHttpBackendMode || formFieldsLocked}
                    className="grid grid-cols-4 gap-4 min-w-0 border-0 p-0 m-0"
                    data-endereco-principal-fonte={String(enderecoPrincipalDisplay?._fonte || 'master')}
                    data-endereco-principal-local-id={String(enderecoPrincipalDisplay?._local_id || '')}
                  >
                    <div>
                      <Label htmlFor="cep">CEP</Label>
                      <Input
                        id="cep"
                        type="text"
                        inputMode="numeric"
                        autoComplete="postal-code"
                        spellCheck={false}
                        value={enderecoPrincipalDisplay?.cep || ""}
                        readOnly={isHttpBackendMode}
                        disabled={isHttpBackendMode}
                        onChange={(e) => setFormData({
                          ...formData,
                          endereco_principal: {
                            ...formData.endereco_principal,
                            cep: e.target.value
                          }
                        })}
                        placeholder="00000-000…"
                      />
                    </div>

                    <div>
                      <Label>&nbsp;</Label>
                      <BotaoBuscaAutomatica
                        tipo="cep"
                        valor={formData.endereco_principal?.cep}
                        onDadosEncontrados={handleDadosCEP}
                        disabled={isHttpBackendMode || !formData.endereco_principal?.cep || formData.endereco_principal.cep.replace(/\D/g, '').length < 8}
                      />
                    </div>

                    <div className="col-span-2">
                      <Label htmlFor="logradouro">Logradouro</Label>
                      <Input
                        id="logradouro"
                        type="text"
                        autoComplete="address-line1"
                        spellCheck={false}
                        value={enderecoPrincipalDisplay?.logradouro || ""}
                        readOnly={isHttpBackendMode}
                        disabled={isHttpBackendMode}
                        onChange={(e) => setFormData({
                          ...formData,
                          endereco_principal: {
                            ...formData.endereco_principal,
                            logradouro: e.target.value
                          }
                        })}
                        placeholder="Logradouro…"
                      />
                    </div>

                    <div>
                      <Label htmlFor="numero">Número</Label>
                      <Input
                        id="numero"
                        type="text"
                        inputMode="text"
                        autoComplete="address-line2"
                        spellCheck={false}
                        value={enderecoPrincipalDisplay?.numero || ""}
                        readOnly={isHttpBackendMode}
                        disabled={isHttpBackendMode}
                        onChange={(e) => setFormData({
                          ...formData,
                          endereco_principal: {
                            ...formData.endereco_principal,
                            numero: e.target.value
                          }
                        })}
                        placeholder="Nº…"
                      />
                    </div>

                    <div>
                      <Label htmlFor="bairro">Bairro</Label>
                      <Input
                        id="bairro"
                        type="text"
                        autoComplete="address-level3"
                        spellCheck={false}
                        value={enderecoPrincipalDisplay?.bairro || ""}
                        readOnly={isHttpBackendMode}
                        disabled={isHttpBackendMode}
                        onChange={(e) => setFormData({
                          ...formData,
                          endereco_principal: {
                            ...formData.endereco_principal,
                            bairro: e.target.value
                          }
                        })}
                        placeholder="Bairro…"
                      />
                    </div>

                    <div>
                      <Label htmlFor="cidade">Cidade</Label>
                      <Input
                        id="cidade"
                        type="text"
                        autoComplete="address-level2"
                        spellCheck={false}
                        value={enderecoPrincipalDisplay?.cidade || ""}
                        readOnly={isHttpBackendMode}
                        disabled={isHttpBackendMode}
                        onChange={(e) => setFormData({
                          ...formData,
                          endereco_principal: {
                            ...formData.endereco_principal,
                            cidade: e.target.value
                          }
                        })}
                        placeholder="Cidade…"
                      />
                    </div>

                    <div>
                      <Label htmlFor="estado">UF</Label>
                      <Input
                        id="estado"
                        type="text"
                        autoComplete="address-level1"
                        spellCheck={false}
                        value={enderecoPrincipalDisplay?.estado || ""}
                        readOnly={isHttpBackendMode}
                        disabled={isHttpBackendMode}
                        onChange={(e) => setFormData({
                          ...formData,
                          endereco_principal: {
                            ...formData.endereco_principal,
                            estado: e.target.value
                          }
                        })}
                        maxLength={2}
                        placeholder="UF…"
                      />
                    </div>
                  </fieldset>
                </div>

                <fieldset
                  disabled={formFieldsLocked}
                  className="col-span-2 grid grid-cols-2 gap-4 min-w-0 border-0 p-0 m-0"
                >
                <div>
                  <Label htmlFor="regiao_atendimento_id">Região de Atendimento</Label>
                  <Select 
                    value={formData.regiao_atendimento_id || ""} 
                    onValueChange={(value) => {
                      const regiao = regioes.find(r => r.id === value);
                      setFormData({ 
                        ...formData, 
                        regiao_atendimento_id: value,
                        regiao_atendimento_nome: regiao?.nome_regiao || ''
                      });
                    }}
                  >
                    <SelectTrigger id="regiao_atendimento_id">
                      <SelectValue placeholder="Selecione a região…" />
                    </SelectTrigger>
                    <SelectContent className="z-[99999]">
                      {regioes.filter(r => r.ativo).map((regiao) => (
                        <SelectItem key={regiao.id} value={regiao.id}>
                          {regiao.nome_regiao} {regiao.tipo_regiao && `(${regiao.tipo_regiao})`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="vendedor_responsavel_id">
                    Vendedor Responsável {!cliente?.id && <span className="text-xs text-green-600">(Preenchido Automaticamente)</span>}
                  </Label>
                  <Select
                    value={formData.vendedor_responsavel_id || ""}
                    onValueChange={(value) => {
                      const vendedor = colaboradores.find(c => c.id === value);
                      setFormData({
                        ...formData,
                        vendedor_responsavel_id: value,
                        vendedor_responsavel: vendedor?.nome_completo || ""
                      });
                    }}
                  >
                    <SelectTrigger id="vendedor_responsavel_id" className={!cliente?.id && formData.vendedor_responsavel_id ? 'border-green-300 bg-green-50' : ''}>
                      <SelectValue placeholder="Selecione…" />
                    </SelectTrigger>
                    <SelectContent className="z-[99999]">
                      {colaboradores.filter(c => c.departamento === 'Comercial').map(c => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.nome_completo} - {c.cargo}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="indicador_id">
                    💰 Indicador (Comissão/Cashback)
                    <span className="text-xs text-slate-500 ml-2">Representante • Construtor • Arquiteto • Engenheiro</span>
                  </Label>
                  <Select
                    value={formData.indicador_id || ""}
                    onValueChange={(value) => {
                      const indicador = representantes.find(r => r.id === value);
                      setFormData({
                        ...formData,
                        indicador_id: value,
                        indicador_nome: indicador?.nome || "",
                        tipo_indicador: indicador?.tipo_representante || "",
                        percentual_comissao_indicador: indicador?.percentual_comissao || 0
                      });
                    }}
                  >
                    <SelectTrigger id="indicador_id" className="w-full">
                      <SelectValue placeholder="Quem indicou este cliente?…" />
                    </SelectTrigger>
                    <SelectContent className="z-[99999]">
                     <SelectItem value={null}>
                       <span className="text-slate-400">❌ Nenhum indicador</span>
                     </SelectItem>
                     {representantes.map(rep => (
                       <SelectItem key={rep.id} value={rep.id}>
                         <span className="font-medium">{rep.nome}</span>
                         <span className="text-xs text-slate-500 ml-2">
                           ({rep.tipo_representante || 'Representante'})
                         </span>
                         {rep.percentual_comissao > 0 && (
                           <span className="text-xs text-green-600 ml-1">
                             - {rep.percentual_comissao}%
                           </span>
                         )}
                       </SelectItem>
                     ))}
                    </SelectContent>
                    </Select>
                    </div>

                <div className="col-span-2">
                  {formData.indicador_id && representantes.find(r => r.id === formData.indicador_id) && (
                    <Card className="bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
                      <CardContent className="p-3">
                        {(() => {
                          const indicador = representantes.find(r => r.id === formData.indicador_id);
                          return (
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-green-600 rounded-full flex items-center justify-center">
                                  <span className="text-white text-lg">💰</span>
                                </div>
                                <div>
                                  <p className="font-semibold text-green-900">{indicador.nome}</p>
                                  <p className="text-xs text-green-700">
                                    {indicador.tipo_representante || 'Representante'} • {indicador.tipo_comissao || 'Percentual'}
                                  </p>
                                </div>
                              </div>
                              <div className="text-right">
                                {indicador.percentual_comissao > 0 && (
                                  <p className="text-lg font-bold text-green-600">
                                    {indicador.percentual_comissao}%
                                  </p>
                                )}
                                {indicador.valor_fixo_comissao > 0 && (
                                  <p className="text-sm text-green-700">
                                    + R$ {indicador.valor_fixo_comissao.toLocaleString('pt-BR')} fixo
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })()}
                      </CardContent>
                    </Card>
                  )}
                </div>

                {(formData.status === 'Inativo' || formData.status === 'Bloqueado') && (
                  <div className="col-span-2">
                    <Label htmlFor="motivo_inatividade">Motivo de Inativação/Bloqueio *</Label>
                    <Textarea
                      id="motivo_inatividade"
                      value={formData.motivo_inatividade}
                      onChange={(e) => setFormData({ ...formData, motivo_inatividade: e.target.value })}
                      rows={2}
                      required
                    />
                  </div>
                )}

                <div className="col-span-2">
                  <Label htmlFor="observacoes">Observações Internas</Label>
                  <Textarea
                    id="observacoes"
                    value={formData.observacoes}
                    onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
                    rows={3}
                  />
                </div>
                </fieldset>
              </div>
            </TabsContent>

            <TabsContent value="contatos" className="m-0 mt-4" data-cadastro-commit="draft">
              {isHttpBackendMode && (
                <p
                  className="mb-2 text-xs text-sky-900 bg-sky-50 border border-sky-200 rounded px-2 py-1.5"
                  data-fonte="contatos-jsonb-http"
                  data-contrato="contatos-array-master"
                  role="status"
                >
                  Contrato MASTER `contatos[]` (decisão a): leitura/gravação no cadastro canônico.
                  Escalares espelhados best-effort; Celular ≠ WhatsApp. Sem ContatoClienteV2; ContatoB2B FK
                  não destrava este fluxo. Omitir no save ≠ limpar; `[]` limpa. Salvar não duplica canais.
                </p>
              )}
              {formData.contatos === undefined && contatosViewForUi.length > 0 && (
                <p className="mb-2 text-xs text-slate-600" data-fonte="contatos-escalares-http" role="status">
                  Contatos escalares do MASTER (e-mail/telefone/celular). Editar assume a lista no rascunho;
                  Celular não vira WhatsApp automaticamente.
                </p>
              )}
              {contatosQuarentena.length > 0 && (
                <p
                  className="mb-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded px-2 py-1.5"
                  data-fonte="contatos-quarentena"
                  role="status"
                >
                  {contatosQuarentena.length} canal(is) em quarentena (tipo inválido) — preservados no save,
                  não exibidos como contato válido.
                </p>
              )}
              <fieldset
                disabled={formFieldsLocked}
                className="min-w-0 border-0 p-0 m-0"
              >
                <GerenciarContatosClienteForm
                  contatos={contatosViewForUi}
                  onChange={applyContatosDraft}
                  commitMode="draft"
                  assertScopeCurrent={assertFormScopeCurrent}
                  persistBusy={isSaving || saveMutation.isPending}
                />
              </fieldset>
            </TabsContent>

            <TabsContent value="enderecos" className="m-0 mt-4" data-cadastro-commit="draft">
              {formData.locais_entrega === undefined && Array.isArray(locaisHttpView) && locaisHttpView.length > 0 && (
                <p className="mb-2 text-xs text-slate-600" data-fonte="cliente-locais-http" role="status">
                  Edite o local pela finalidade cadastrada. As alterações são gravadas ao salvar o cliente.
                </p>
              )}
              <fieldset
                disabled={formFieldsLocked}
                className="min-w-0 border-0 p-0 m-0"
              >
                <GerenciarEnderecosClienteForm
                  enderecos={locaisViewForUi}
                  title={isHttpBackendMode ? "Endereços do cliente" : undefined}
                  onChange={applyEnderecosDraft}
                  commitMode="draft"
                  assertScopeCurrent={assertFormScopeCurrent}
                  persistBusy={isSaving || saveMutation.isPending}
                  loadStatus={locaisOperacionalLoadStatus}
                  reviewPendingHint={revisaoEntregaTotal}
                />
              </fieldset>
              {isHttpBackendMode && <ClienteLocaisRevisao clienteId={clienteBoundId || cliente?.id} groupId={groupId} empresaId={empresaAtual?.id} finalidade="ENTREGA" allowReviewEdit onOpenDraft={openLocalDraftFromReview} onReviewMeta={({ total, error }) => setRevisaoEntregaTotal(error ? null : total)} />}
            </TabsContent>

            <TabsContent value="financeiro" className="space-y-6 m-0 mt-4">
              <Card className={`border-2 ${
                calcularSituacaoCredito() === 'OK' ? 'border-green-300 bg-green-50' :
                calcularSituacaoCredito() === 'Alerta' ? 'border-orange-300 bg-orange-50' :
                'border-red-300 bg-red-50'
              }`}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <AlertCircle className={`w-6 h-6 ${
                      calcularSituacaoCredito() === 'OK' ? 'text-green-600' :
                      calcularSituacaoCredito() === 'Alerta' ? 'text-orange-600' :
                      'text-red-600'
                    }`} />
                    <div>
                      <p className="font-semibold">Situação de Crédito: {calcularSituacaoCredito()}</p>
                      <p className="text-sm text-slate-600">
                        Utilizado: R$ {(formData.condicao_comercial?.limite_credito_utilizado || 0).toLocaleString('pt-BR')}
                        {' '}de R$ {(formData.condicao_comercial?.limite_credito || 0).toLocaleString('pt-BR')}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <fieldset
                disabled={formFieldsLocked}
                className="grid grid-cols-2 gap-4 min-w-0 border-0 p-0 m-0"
              >
                <div>
                  <Label htmlFor="limite_credito">Limite de Crédito (R$)</Label>
                  <Input
                    id="limite_credito"
                    type="number" inputMode="decimal"
                    step="0.01"
                    value={formData.condicao_comercial?.limite_credito || 0}
                    onChange={(e) => setFormData({
                      ...formData,
                      condicao_comercial: {
                        ...formData.condicao_comercial,
                        limite_credito: parseFloat(e.target.value) || 0
                      }
                    })}
                  />
                </div>

                <div>
                  <Label htmlFor="limite_utilizado">Limite Utilizado (R$)</Label>
                  <Input
                    id="limite_utilizado"
                    type="number" inputMode="decimal"
                    step="0.01"
                    value={formData.condicao_comercial?.limite_credito_utilizado || 0}
                    onChange={(e) => setFormData({
                      ...formData,
                      condicao_comercial: {
                        ...formData.condicao_comercial,
                        limite_credito_utilizado: parseFloat(e.target.value) || 0
                      }
                    })}
                    disabled
                  />
                  <p className="text-xs text-slate-500 mt-1">Calculado automaticamente</p>
                </div>

                <div>
                  <Label htmlFor="tabela_preco_id">Tabela de Preço</Label>
                  <Select
                    value={formData.condicao_comercial?.tabela_preco_id || ""}
                    onValueChange={(value) => {
                      const tabela = tabelasPreco.find(t => t.id === value);
                      setFormData({
                        ...formData,
                        condicao_comercial: {
                          ...formData.condicao_comercial,
                          tabela_preco_id: value,
                          tabela_preco_nome: tabela?.nome || ""
                        }
                      });
                    }}
                  >
                    <SelectTrigger id="tabela_preco_id">
                      <SelectValue placeholder="Selecione…" />
                    </SelectTrigger>
                    <SelectContent className="z-[99999]">
                      {tabelasPreco.filter(t => t.ativo).map(t => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.nome} ({t.tipo})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="forma_pagamento_padrao_id">Forma de Pagamento Padrão</Label>
                  <Select
                    value={formData.condicao_comercial?.forma_pagamento_padrao_id || ""}
                    onValueChange={(value) => {
                      const forma = formasPagamento.find(f => f.id === value);
                      setFormData({
                        ...formData,
                        condicao_comercial: {
                          ...formData.condicao_comercial,
                          forma_pagamento_padrao_id: value,
                          forma_pagamento_padrao_nome: forma?.descricao || ""
                        }
                      });
                    }}
                  >
                    <SelectTrigger id="forma_pagamento_padrao_id">
                      <SelectValue placeholder="Selecione…" />
                    </SelectTrigger>
                    <SelectContent className="z-[99999]">
                      {formasPagamento.filter(f => f.ativa).map(f => (
                        <SelectItem key={f.id} value={f.id}>
                          {f.descricao}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="condicao_pagamento">Condição de Pagamento</Label>
                  <Select
                    value={formData.condicao_comercial?.condicao_pagamento || "À Vista"}
                    onValueChange={(value) => setFormData({
                      ...formData,
                      condicao_comercial: {
                        ...formData.condicao_comercial,
                        condicao_pagamento: value
                      }
                    })}
                  >
                    <SelectTrigger id="condicao_pagamento">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="z-[99999]">
                      <SelectItem value="À Vista">À Vista</SelectItem>
                      <SelectItem value="7 dias">7 dias</SelectItem>
                      <SelectItem value="15 dias">15 dias</SelectItem>
                      <SelectItem value="30 dias">30 dias</SelectItem>
                      <SelectItem value="45 dias">45 dias</SelectItem>
                      <SelectItem value="60 dias">60 dias</SelectItem>
                      <SelectItem value="Parcelado">Parcelado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="percentual_desconto">Desconto Padrão (%)</Label>
                  <Input
                    id="percentual_desconto"
                    type="number" inputMode="decimal"
                    step="0.01"
                    min="0"
                    max="100"
                    value={formData.condicao_comercial?.percentual_desconto || 0}
                    onChange={(e) => setFormData({
                      ...formData,
                      condicao_comercial: {
                        ...formData.condicao_comercial,
                        percentual_desconto: parseFloat(e.target.value) || 0
                      }
                    })}
                  />
                </div>

                {cliente?.id && (
                  <>
                    <div className="col-span-2 pt-4 border-t">
                      <div className="grid grid-cols-3 gap-4">
                        <div>
                          <p className="text-sm text-slate-600">Última Compra</p>
                          <p className="font-semibold">
                            {formData.data_ultima_compra
                              ? new Date(formData.data_ultima_compra).toLocaleDateString('pt-BR')
                              : '-'
                            }
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-slate-600">Score de Pagamento</p>
                          <p className="text-2xl font-bold text-sky-600">
                            {formData.score_pagamento || 100}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-slate-600">Dias Atraso Médio</p>
                          <p className="text-2xl font-bold text-orange-600">
                            {formData.dias_atraso_medio || 0}
                          </p>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </fieldset>
            </TabsContent>

            <TabsContent value="fiscal" className="space-y-6 m-0 mt-4">
              {ultimaNF && ultimaNF.length > 0 && (
                <Card className="bg-sky-50 border-sky-200">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-sky-900">Última Nota Fiscal Emitida</p>
                        <p className="text-xs text-sky-700">
                          NF-e {ultimaNF[0].numero}/{ultimaNF[0].serie} - {new Date(ultimaNF[0].data_emissao).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                      <Badge variant="outline" className="text-sky-700">
                        R$ {(ultimaNF[0].valor_total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              )}

              <fieldset
                disabled={formFieldsLocked}
                className="grid grid-cols-2 gap-4 min-w-0 border-0 p-0 m-0"
              >
                <div>
                  <Label htmlFor="regime_tributario">Regime Tributário</Label>
                  <Select
                    value={formData.configuracao_fiscal?.regime_tributario || "Simples Nacional"}
                    onValueChange={(value) => setFormData({
                      ...formData,
                      configuracao_fiscal: {
                        ...formData.configuracao_fiscal,
                        regime_tributario: value
                      }
                    })}
                  >
                    <SelectTrigger id="regime_tributario">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="z-[99999]">
                      <SelectItem value="Simples Nacional">Simples Nacional</SelectItem>
                      <SelectItem value="Lucro Presumido">Lucro Presumido</SelectItem>
                      <SelectItem value="Lucro Real">Lucro Real</SelectItem>
                      <SelectItem value="MEI">MEI</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="cfop_padrao_venda">CFOP Padrão Vendas</Label>
                  <Input
                    id="cfop_padrao_venda"
                    value={formData.configuracao_fiscal?.cfop_padrao_venda || "5102"}
                    onChange={(e) => setFormData({
                      ...formData,
                      configuracao_fiscal: {
                        ...formData.configuracao_fiscal,
                        cfop_padrao_venda: e.target.value
                      }
                    })}
                  />
                </div>

                <div>
                  <Label htmlFor="tipo_contribuinte">Tipo de Contribuinte</Label>
                  <Select
                    value={formData.configuracao_fiscal?.tipo_contribuinte || "1 - Contribuinte"}
                    onValueChange={(value) => setFormData({
                      ...formData,
                      configuracao_fiscal: {
                        ...formData.configuracao_fiscal,
                        tipo_contribuinte: value
                      }
                    })}
                  >
                    <SelectTrigger id="tipo_contribuinte">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="z-[99999]">
                      <SelectItem value="1 - Contribuinte">1 - Contribuinte ICMS</SelectItem>
                      <SelectItem value="2 - Isento">2 - Isento</SelectItem>
                      <SelectItem value="9 - Não Contribuinte">9 - Não Contribuinte</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center gap-4 pt-6">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="isento_icms"
                      checked={formData.configuracao_fiscal?.isento_icms || false}
                      onChange={(e) => setFormData({
                        ...formData,
                        configuracao_fiscal: {
                          ...formData.configuracao_fiscal,
                          isento_icms: e.target.checked
                        }
                      })}
                      className="rounded"
                    />
                    <Label htmlFor="isento_icms" className="font-normal cursor-pointer">
                      Isento ICMS
                    </Label>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="isento_ipi"
                      checked={formData.configuracao_fiscal?.isento_ipi || false}
                      onChange={(e) => setFormData({
                        ...formData,
                        configuracao_fiscal: {
                          ...formData.configuracao_fiscal,
                          isento_ipi: e.target.checked
                        }
                      })}
                      className="rounded"
                    />
                    <Label htmlFor="isento_ipi" className="font-normal cursor-pointer">
                      Isento IPI
                    </Label>
                  </div>
                </div>

                <div className="col-span-2">
                  <Label htmlFor="observacoes_fiscais">Observações Fiscais</Label>
                  <Textarea
                    id="observacoes_fiscais"
                    value={formData.configuracao_fiscal?.observacoes_fiscais || ""}
                    onChange={(e) => setFormData({
                      ...formData,
                      configuracao_fiscal: {
                        ...formData.configuracao_fiscal,
                        observacoes_fiscais: e.target.value
                      }
                    })}
                    rows={3}
                  />
                </div>
              </fieldset>
            </TabsContent>

            <TabsContent value="historico" className="m-0 mt-4">
              {cliente?.id ? (
                <div className="space-y-6">
                  <Suspense fallback={<div className="h-24 rounded-xl bg-white/40 backdrop-blur animate-pulse" />}>
                    <ClienteHistoricoPedidosSection
                      clienteId={clienteBoundId || cliente?.id}
                      clienteNome={formData.nome || formData.razao_social || ""}
                      isOpen={activeTab === "historico"}
                    />
                  </Suspense>
                  <Suspense fallback={<div className="h-24 rounded-xl bg-white/40 backdrop-blur animate-pulse" />}>
                    <ResumoHistorico clienteId={clienteBoundId || cliente?.id} />
                  </Suspense>
                  <Suspense fallback={<div className="h-16 animate-pulse bg-slate-100 rounded" />}>
                    <HistoricoOrigemCliente clienteId={clienteBoundId || cliente?.id} compact={false} />
                  </Suspense>
                  <Suspense fallback={<div className="h-24 rounded-xl bg-white/40 backdrop-blur animate-pulse" />}>
                    <TimelineCliente clienteId={clienteBoundId || cliente?.id} showFilters={true} />
                  </Suspense>
                </div>
              ) : (
                <div className="text-center py-12 text-slate-500">
                  <Clock className="w-16 h-16 mx-auto mb-4 opacity-30" />
                  <p>Salve o cliente primeiro para ver o histórico</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="anexos" className="space-y-6 m-0 mt-4">
              {isHttpBackendMode && (
                <p
                  className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1.5"
                  data-fonte="documentos-limitacao-http"
                  data-pendencia="documentos-anexos-bff"
                  role="status"
                >
                  Documento de identificação (CPF/CNPJ) fica em Dados Gerais / MASTER.
                  Anexos adicionais (`documentos[]`) ≠ ModeloDocumento cadastro; HTTP MASTER
                  fail-closed até storage canônico BFF — sem DocumentosCliente paralelo.
                </p>
              )}
              <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center">
                <Paperclip className="w-12 h-12 mx-auto mb-4 text-slate-400" />
                <p className="text-slate-600 mb-2">Upload de Documentos</p>
                <p className="text-sm text-slate-500 mb-4">
                  Arraste arquivos ou clique para fazer upload
                </p>
                <Button variant="outline" disabled={isHttpBackendMode || formFieldsLocked} title={isHttpBackendMode ? 'Anexos HTTP aguardam BFF' : formFieldsLocked ? 'Modo somente leitura' : undefined}>
                  Selecionar Arquivos
                </Button>
              </div>

              {formData.documentos && formData.documentos.length > 0 && (
                <div className="space-y-2">
                  {formData.documentos.map((doc, index) => (
                    <Card key={index} className="border-0 shadow-sm">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <FileText className="w-5 h-5 text-sky-600" />
                            <div>
                              <p className="font-medium">{doc.nome_arquivo}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <Badge variant="outline" className="text-xs">{doc.tipo}</Badge>
                                {doc.data_upload && (
                                  <span className="text-xs text-slate-500">
                                    {new Date(doc.data_upload).toLocaleDateString('pt-BR')}
                                  </span>
                                )}
                                {doc.upload_por && (
                                  <span className="text-xs text-slate-500">
                                    por {doc.upload_por}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            {doc.url_arquivo && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => window.open(doc.url_arquivo, '_blank')}
                              >
                                <ExternalLink className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </div>
        </ScrollArea>
      </Tabs>
    </>
  );

  if (windowMode) {
    return <div className="w-full h-full min-h-0 flex flex-col bg-white overflow-hidden">{content}</div>;
  }

  return (
    <Dialog open={isOpen} onOpenChange={onCloseNorm}>
      <DialogContent className="w-full max-w-5xl h-[90vh] max-h-[92vh] flex flex-col p-0 overflow-hidden">
        <DialogTitle className="sr-only">Cadastro completo de cliente</DialogTitle>
        {content}
      </DialogContent>
    </Dialog>
  );
}

CadastroClienteCompleto.displayName = 'CadastroClienteCompleto';
CadastroClienteCompleto.isSelfManagedCadastro = true;
