export function formatDocumentoFornecedor(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "—";
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 11) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
  }
  if (digits.length === 14) {
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
  }
  return raw;
}

export function formatCepFornecedor(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "—";
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 8) {
    return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  }
  return raw;
}

function textOrDash(value) {
  const raw = String(value ?? "").trim();
  return raw || "—";
}

function cleanText(value) {
  return String(value ?? "").trim();
}

export const FORNECEDOR_PATCH_TOP_FIELDS = Object.freeze([
  "nome",
  "razao_social",
  "nome_fantasia",
  "email",
  "telefone",
  "whatsapp",
  "contato_responsavel",
  "endereco",
  "bairro",
  "cidade",
  "estado",
  "cep",
  "tipo_fornecedor",
  "categoria",
]);

const CONTATO_FIELDS = new Set(["email", "telefone", "whatsapp", "contato_responsavel", "bairro"]);
const BILLING_FIELDS = Object.freeze(["endereco", "bairro", "cidade", "estado", "cep"]);

export function createFornecedorHttpDraft(data) {
  const source = data && typeof data === "object" ? data : {};
  const cobranca = source.endereco_cobranca && typeof source.endereco_cobranca === "object"
    ? source.endereco_cobranca
    : {};
  const draft = {};
  for (const field of FORNECEDOR_PATCH_TOP_FIELDS) {
    draft[field] = cleanText(source[field]);
  }
  draft.endereco_cobranca = {
    endereco: cleanText(cobranca.endereco),
    bairro: cleanText(cobranca.bairro),
    cidade: cleanText(cobranca.cidade),
    estado: cleanText(cobranca.estado).toUpperCase().slice(0, 2),
    cep: cleanText(cobranca.cep),
  };
  return draft;
}

/**
 * Monta payload mínimo para PATCH /api/v1/fornecedores/:id (PR #659),
 * respeitando RBAC por campo e revisão otimista. Retorna null sem alterações.
 */
export function buildFornecedorHttpPatch(before, draft, permissions = {}) {
  if (!before || !Number.isSafeInteger(before.revision) || before.revision <= 0) {
    throw new Error("Revisão do fornecedor indisponível para edição.");
  }
  const canEditContato = permissions.canEditContato !== false;
  const canEditBilling = permissions.canEditBilling !== false;
  const changes = {};

  for (const field of FORNECEDOR_PATCH_TOP_FIELDS) {
    if (!canEditContato && CONTATO_FIELDS.has(field)) continue;
    let nextValue = cleanText(draft?.[field]);
    if (field === "estado") nextValue = nextValue.toUpperCase().slice(0, 2);
    const prevValue = field === "estado" ? cleanText(before[field]).toUpperCase().slice(0, 2) : cleanText(before[field]);
    if (nextValue !== prevValue) {
      changes[field] = nextValue;
    }
  }

  if (canEditBilling && draft?.endereco_cobranca && typeof draft.endereco_cobranca === "object") {
    const prevBilling = before.endereco_cobranca && typeof before.endereco_cobranca === "object"
      ? before.endereco_cobranca
      : null;
    const nextBilling = {
      endereco: cleanText(draft.endereco_cobranca.endereco),
      bairro: cleanText(draft.endereco_cobranca.bairro),
      cidade: cleanText(draft.endereco_cobranca.cidade),
      estado: cleanText(draft.endereco_cobranca.estado).toUpperCase().slice(0, 2),
      cep: cleanText(draft.endereco_cobranca.cep),
    };
    const hasAnyNext = BILLING_FIELDS.some((key) => Boolean(nextBilling[key]));
    if (!hasAnyNext) {
      if (prevBilling) changes.endereco_cobranca = null;
    } else {
      const billingDiff = {};
      for (const key of BILLING_FIELDS) {
        const prevVal = key === "estado"
          ? cleanText(prevBilling?.[key]).toUpperCase().slice(0, 2)
          : cleanText(prevBilling?.[key]);
        if (nextBilling[key] !== prevVal) {
          billingDiff[key] = nextBilling[key];
        }
      }
      if (Object.keys(billingDiff).length > 0) {
        changes.endereco_cobranca = prevBilling ? billingDiff : nextBilling;
      }
    }
  }

  if (Object.keys(changes).length === 0) return null;
  return { expectedRevision: before.revision, changes };
}

export function buildFornecedorHttpDetailSections(data) {
  if (!data || typeof data !== "object") return [];
  const cobranca = data.endereco_cobranca && typeof data.endereco_cobranca === "object"
    ? data.endereco_cobranca
    : null;

  return [
    {
      id: "identificacao",
      title: "Identificação",
      fields: [
        ["codigo", "Código", textOrDash(data.codigo)],
        ["codigo_legado", "Código legado", textOrDash(data.codigo_legado)],
        ["source_system", "Sistema de origem", textOrDash(data.source_system)],
        ["tipo_pessoa", "Tipo de pessoa", textOrDash(data.tipo_pessoa)],
        ["cpf_cnpj", "CPF/CNPJ", formatDocumentoFornecedor(data.cpf_cnpj)],
        ["nome", "Nome", textOrDash(data.nome)],
        ["razao_social", "Razão social", textOrDash(data.razao_social)],
        ["nome_fantasia", "Nome fantasia", textOrDash(data.nome_fantasia)],
      ],
    },
    {
      id: "classificacao",
      title: "Classificação e Status",
      fields: [
        ["tipo_fornecedor", "Tipo de fornecedor", textOrDash(data.tipo_fornecedor)],
        ["categoria", "Categoria", textOrDash(data.categoria)],
        ["status_fornecedor", "Status do fornecedor", textOrDash(data.status_fornecedor)],
        ["status", "Status", textOrDash(data.status)],
      ],
    },
    {
      id: "contato",
      title: "Contato",
      fields: [
        ["email", "E-mail", textOrDash(data.email)],
        ["telefone", "Telefone", textOrDash(data.telefone)],
        ["whatsapp", "WhatsApp", textOrDash(data.whatsapp)],
        ["contato_responsavel", "Contato responsável", textOrDash(data.contato_responsavel)],
      ],
    },
    {
      id: "endereco",
      title: "Endereço Principal",
      fields: [
        ["endereco", "Endereço", textOrDash(data.endereco)],
        ["bairro", "Bairro", textOrDash(data.bairro)],
        ["cidade", "Cidade", textOrDash(data.cidade)],
        ["estado", "UF", textOrDash(data.estado)],
        ["cep", "CEP", formatCepFornecedor(data.cep)],
      ],
    },
    {
      id: "endereco_cobranca",
      title: "Endereço de Cobrança",
      fields: cobranca
        ? [
            ["cobranca_endereco", "Endereço", textOrDash(cobranca.endereco)],
            ["cobranca_bairro", "Bairro", textOrDash(cobranca.bairro)],
            ["cobranca_cidade", "Cidade", textOrDash(cobranca.cidade)],
            ["cobranca_estado", "UF", textOrDash(cobranca.estado)],
            ["cobranca_cep", "CEP", formatCepFornecedor(cobranca.cep)],
          ]
        : [["cobranca_ausente", "Situação", "Não informado"]],
    },
  ];
}
