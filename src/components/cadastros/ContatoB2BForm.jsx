import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, MessageCircle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import usePermissions from "@/components/lib/usePermissions";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import CadastroCodigoRegistroField from "@/components/cadastros/CadastroCodigoRegistroField";
import useCadastroReopenOnIdentity from "@/components/cadastros/useCadastroReopenOnIdentity";

const sanitizeText = (value, max = 500) => String(value ?? "").replace(/[<>]/g, "").slice(0, max).trim();
const sanitizeEmail = (value) => sanitizeText(value, 180).toLowerCase();
const sanitizePhone = (value) => String(value ?? "").replace(/[^0-9+()\-\s]/g, "").slice(0, 30).trim();

const EMPTY_PREFS = {
  receber_transacionais: true,
  receber_marketing: false,
  canal_preferencial: "Email",
};

const EMPTY_CONTATO = {
  cliente_id: "",
  nome_contato: "",
  cargo: "",
  departamento: "Compras",
  email: "",
  telefone: "",
  whatsapp: "",
  preferencias_comunicacao: { ...EMPTY_PREFS },
  principal: false,
  ativo: true,
  empresa_id: "",
  group_id: "",
};

const mapContatoB2BToForm = (record, defaults = {}) => {
  if (!record) {
    return {
      ...EMPTY_CONTATO,
      empresa_id: defaults.empresa_id || "",
      group_id: defaults.group_id || "",
      preferencias_comunicacao: { ...EMPTY_PREFS },
    };
  }
  const prefs = record.preferencias_comunicacao && typeof record.preferencias_comunicacao === "object"
    ? record.preferencias_comunicacao
    : null;
  return {
    ...EMPTY_CONTATO,
    ...record,
    preferencias_comunicacao: {
      ...EMPTY_PREFS,
      ...(prefs || {}),
      receber_transacionais: prefs
        ? Boolean(prefs.receber_transacionais)
        : EMPTY_PREFS.receber_transacionais,
      receber_marketing: prefs
        ? Boolean(prefs.receber_marketing)
        : EMPTY_PREFS.receber_marketing,
      canal_preferencial: sanitizeText(prefs?.canal_preferencial || EMPTY_PREFS.canal_preferencial, 40)
        || EMPTY_PREFS.canal_preferencial,
    },
    principal: Boolean(record.principal),
    ativo: record.ativo !== false,
  };
};

/**
 * Reopen canônico (#353): useCadastroReopenOnIdentity — updated_at|updated_date,
 * preservação de preferencias_comunicacao, código/ID no boundId.
 */
export default function ContatoB2BForm({ contato, contatoB2B, item, data, initialData, defaultValues, onSubmit, onSave, onClose, isSubmitting, windowMode = false }) {
  const dadosIniciais = item || data || initialData || defaultValues || contatoB2B || contato;
  const { canCreate, canEdit } = usePermissions();
  const { filterInContext, empresaAtual, grupoAtual, contexto } = useContextoVisual();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || dadosIniciais?.group_id || null;
  const contextoValido = Boolean(empresaAtual?.id || groupId || dadosIniciais?.empresa_id || dadosIniciais?.group_id);
  const emptyForm = mapContatoB2BToForm(null, {
    empresa_id: empresaAtual?.id || "",
    group_id: groupId || "",
  });
  const [formData, setFormData] = useState(() => mapContatoB2BToForm(dadosIniciais, emptyForm));

  const { boundId: contatoBoundId } = useCadastroReopenOnIdentity(dadosIniciais, {
    formData,
    setFormData,
    emptyForm,
    mapToForm: (record) => mapContatoB2BToForm(record, emptyForm),
  });

  const podeCriar = canCreate("Cadastros", "ContatoB2B") || canCreate("Comercial", "ContatoB2B") || canCreate("Cadastros", null);
  const podeEditar = canEdit("Cadastros", "ContatoB2B") || canEdit("Comercial", "ContatoB2B") || canEdit("Cadastros", null);
  const podeSalvar = contatoBoundId ? podeEditar : podeCriar;

  const { data: clientes = [] } = useQuery({
    queryKey: ["clientes-contato-b2b", empresaAtual?.id || groupId || "sem-contexto"],
    queryFn: () => filterInContext("Cliente", {}, "nome", 500),
    enabled: contextoValido,
  });

  const buildPayload = () => ({
    ...formData,
    ...(contatoBoundId ? { id: contatoBoundId } : {}),
    cliente_id: sanitizeText(formData.cliente_id, 120),
    nome_contato: sanitizeText(formData.nome_contato, 180),
    nome: sanitizeText(formData.nome_contato, 180),
    cargo: sanitizeText(formData.cargo, 120),
    departamento: sanitizeText(formData.departamento, 80),
    email: sanitizeEmail(formData.email),
    telefone: sanitizePhone(formData.telefone),
    whatsapp: sanitizePhone(formData.whatsapp),
    preferencias_comunicacao: {
      receber_transacionais: Boolean(formData.preferencias_comunicacao?.receber_transacionais),
      receber_marketing: Boolean(formData.preferencias_comunicacao?.receber_marketing),
      canal_preferencial: sanitizeText(formData.preferencias_comunicacao?.canal_preferencial || "Email", 40)
    },
    group_id: groupId || formData.group_id,
    empresa_id: contexto === "empresa" ? empresaAtual?.id : formData.empresa_id
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!podeSalvar) {
      toast.error(contatoBoundId ? "Sem permissão para editar contato B2B." : "Sem permissão para criar contato B2B.");
      return;
    }
    if (!contextoValido) {
      toast.error("Selecione um grupo ou empresa antes de salvar o contato.");
      return;
    }

    const payload = buildPayload();
    if (!payload.nome_contato || !payload.email) {
      toast.error("Preencha os campos obrigatórios.");
      return;
    }
    // Correspondência Cliente×tenant: só aceita cliente_id presente no filtro do contexto.
    const clienteOk = Boolean(payload.cliente_id)
      && clientes.some((c) => String(c?.id || '') === String(payload.cliente_id));
    if (!clienteOk) {
      toast.error("Selecione um cliente do grupo/empresa ativos. Contato B2B não aceita cliente fora do tenant.");
      return;
    }
    // Fail-closed multiempresa: group_id sempre; empresa_id obrigatória no escopo empresa.
    if (!payload.group_id) {
      toast.error("Grupo do contexto obrigatório para Contato B2B.");
      return;
    }
    if (contexto === "empresa" && !payload.empresa_id) {
      toast.error("Empresa do contexto obrigatória para Contato B2B.");
      return;
    }
    // WhatsApp é campo próprio — não copiar telefone/celular automaticamente.
    if (!payload.whatsapp) {
      payload.whatsapp = "";
    }

    if (onSubmit) {
      onSubmit(payload);
    } else {
      if (onSave) onSave(payload);
      if (onClose) onClose();
    }
  };

  const formContent = (
    <form onSubmit={handleSubmit} className="space-y-4">
      <CadastroCodigoRegistroField
        idOnly
        hasId={Boolean(contatoBoundId)}
        entityId={contatoBoundId}
        action="id-tecnico-contato-b2b"
      />
      <Alert
        className="border-amber-200 bg-amber-50 text-amber-950"
        data-pendencia="contatob2b-fk-ausente"
        data-regra="contatob2b-completo-bloqueado"
      >
        <AlertDescription className="text-xs leading-relaxed" data-evidence="contato-b2b-mcp-20261110e">
          Base ContatoB2B ainda sem FK canônica <code>cliente_id</code>/<code>empresa_id</code>
          (MCP probe <strong>20261110e</strong>) — wire CadastroClienteCompleto <strong>(b) bloqueada</strong>.
          Sem ContatoClienteV2 / storage paralelo. WhatsApp permanece campo próprio (não copia telefone/celular).
        </AlertDescription>
      </Alert>
      <div>
        <Label htmlFor="contato-b2b-cliente">Cliente *</Label>
        <Select value={formData.cliente_id} onValueChange={(v) => setFormData({ ...formData, cliente_id: v })} disabled={!contextoValido || !podeSalvar}>
          <SelectTrigger id="contato-b2b-cliente" data-permission="Cadastros.ContatoB2B.editar" data-action="Cadastros.ContatoB2B.cliente" data-sensitive>
            <SelectValue placeholder="Selecione o cliente…" />
          </SelectTrigger>
          <SelectContent>
            {clientes.map((cliente) => (
              <SelectItem key={cliente.id} value={cliente.id}>{cliente.nome}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="contato-b2b-nome">Nome do Contato *</Label>
        <Input
          id="contato-b2b-nome"
          type="text"
          autoComplete="name"
          spellCheck={false}
          value={formData.nome_contato}
          onChange={(e) => setFormData({ ...formData, nome_contato: e.target.value })}
          placeholder="Nome completo…"
          disabled={!podeSalvar}
          data-permission="Cadastros.ContatoB2B.editar"
          data-action="Cadastros.ContatoB2B.nome_contato"
          data-sensitive
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="contato-b2b-cargo">Cargo</Label>
          <Input
            id="contato-b2b-cargo"
            type="text"
            autoComplete="organization-title"
            spellCheck={false}
            value={formData.cargo}
            onChange={(e) => setFormData({ ...formData, cargo: e.target.value })}
            placeholder="Ex.: Gerente de Compras…"
            disabled={!podeSalvar}
            data-permission="Cadastros.ContatoB2B.editar"
            data-action="Cadastros.ContatoB2B.cargo"
            data-sensitive
          />
        </div>
        <div>
          <Label htmlFor="contato-b2b-departamento">Departamento</Label>
          <Select value={formData.departamento} onValueChange={(v) => setFormData({ ...formData, departamento: v })} disabled={!podeSalvar}>
            <SelectTrigger id="contato-b2b-departamento" data-permission="Cadastros.ContatoB2B.editar" data-action="Cadastros.ContatoB2B.departamento" data-sensitive>
              <SelectValue placeholder="Selecione o departamento…" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Compras">Compras</SelectItem>
              <SelectItem value="Financeiro">Financeiro</SelectItem>
              <SelectItem value="Obras">Obras</SelectItem>
              <SelectItem value="Engenharia">Engenharia</SelectItem>
              <SelectItem value="Diretoria">Diretoria</SelectItem>
              <SelectItem value="Outro">Outro</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="contato-b2b-email">E-mail *</Label>
        <Input
          id="contato-b2b-email"
          type="email"
          autoComplete="email"
          spellCheck={false}
          value={formData.email}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          placeholder="contato@empresa.com…"
          disabled={!podeSalvar}
          data-permission="Cadastros.ContatoB2B.editar"
          data-action="Cadastros.ContatoB2B.email"
          data-sensitive
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="contato-b2b-telefone">Telefone</Label>
          <Input
            id="contato-b2b-telefone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            spellCheck={false}
            value={formData.telefone}
            onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
            placeholder="(00) 0000-0000…"
            disabled={!podeSalvar}
            data-permission="Cadastros.ContatoB2B.editar"
            data-action="Cadastros.ContatoB2B.telefone"
            data-sensitive
          />
        </div>
        <div>
          <Label htmlFor="contato-b2b-whatsapp">WhatsApp</Label>
          <Input
            id="contato-b2b-whatsapp"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            spellCheck={false}
            value={formData.whatsapp}
            onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
            placeholder="(00) 00000-0000…"
            disabled={!podeSalvar}
            data-permission="Cadastros.ContatoB2B.editar"
            data-action="Cadastros.ContatoB2B.whatsapp"
            data-sensitive
          />
        </div>
      </div>
      <p className="text-[11px] text-slate-500 -mt-2" data-regra="whatsapp-campo-proprio" role="note">
        WhatsApp é campo próprio — não copia telefone/celular automaticamente.
      </p>

      <div className="flex items-center justify-between p-3 bg-slate-50 rounded">
        <Label>Contato Principal</Label>
        <Switch checked={formData.principal} onCheckedChange={(v) => setFormData({ ...formData, principal: v })} disabled={!podeSalvar} data-permission="Cadastros.ContatoB2B.alterarStatus" data-action="Cadastros.ContatoB2B.principal" data-sensitive aria-label="Contato Principal" />
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button type="submit" className="bg-sky-600 hover:bg-sky-700" disabled={isSubmitting || !contextoValido || !podeSalvar} data-permission="Cadastros.ContatoB2B.salvar" data-action="Cadastros.ContatoB2B.salvar" data-sensitive>
          {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          {contatoBoundId ? "Atualizar" : "Criar Contato"}
        </Button>
      </div>
    </form>
  );

  if (windowMode) {
    return (
      <div className="w-full h-full overflow-auto bg-white p-6">
        <div className="mb-4 pb-4 border-b bg-gradient-to-r from-sky-50 to-sky-100 -mx-6 px-6 py-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-sky-600" />
            {contatoBoundId ? "Editar Contato B2B" : "Novo Contato B2B"}
          </h2>
        </div>
        {formContent}
      </div>
    );
  }

  return formContent;
}
