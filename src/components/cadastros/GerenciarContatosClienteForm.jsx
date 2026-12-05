import React, { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Phone, Mail, Plus, Edit, Trash2, Check, MessageCircle } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import usePermissions from "@/components/lib/usePermissions";

/**
 * V21.1.2 - SUB-DIALOG MANTIDO (usado dentro de forms maiores)
 * Dialogs internos são permitidos quando fazem parte de um fluxo maior
 * Lacuna vs erp-integra-novo: botões de mutação sem RBAC fail-closed.
 * Trava síncrona (ref) além de setSalvando: duplo clique antes do re-render
 * não dispara onChange duas vezes (mesmo contrato Endereços / Codex #432).
 * commitMode "draft" = rascunho CadastroCompleto; "backend" = gravação do adaptador.
 */
export default function GerenciarContatosClienteForm({
  contatos = [],
  onChange,
  assertScopeCurrent,
  persistBusy = false,
  commitMode = "backend",
}) {
  const { canEdit } = usePermissions();
  const podeEditar = canEdit("Cadastros", "Cliente") || canEdit("Cadastros", null);
  const isDraftCommit = commitMode === "draft";
  const busyLabel = isDraftCommit
    ? "Aguarde a atualização do rascunho de contatos."
    : "Aguarde a gravação de contatos em andamento.";
  const failSaveLabel = isDraftCommit
    ? "Falha ao atualizar rascunho de contatos."
    : "Falha ao salvar contatos.";
  const failDeleteLabel = isDraftCommit
    ? "Falha ao atualizar rascunho ao excluir contato."
    : "Falha ao excluir contato.";
  const assertScope = () => {
    if (typeof assertScopeCurrent !== "function") return;
    assertScopeCurrent();
  };
  const [dialogAberto, setDialogAberto] = useState(false);
  const [contatoEditando, setContatoEditando] = useState(null);
  const [salvando, setSalvando] = useState(false);
  /** Sync lock — setState só re-renderiza depois; ref bloqueia o 2º clique no mesmo tick. */
  const persistInFlightRef = useRef(false);
  const bloqueado = Boolean(persistBusy || salvando || persistInFlightRef.current);

  const beginPersist = () => {
    if (persistInFlightRef.current) return false;
    persistInFlightRef.current = true;
    setSalvando(true);
    return true;
  };
  const endPersist = () => {
    persistInFlightRef.current = false;
    setSalvando(false);
  };

  const [novoContato, setNovoContato] = useState({
    nome: "",
    cargo: "",
    departamento: "",
    tipo: "Telefone",
    valor: "",
    ramal: "",
    principal: false,
    observacao: ""
  });

  const resetForm = () => {
    setNovoContato({
      nome: "",
      cargo: "",
      departamento: "",
      tipo: "Telefone",
      valor: "",
      ramal: "",
      principal: false,
      observacao: ""
    });
    setContatoEditando(null);
  };

  const abrirNovo = () => {
    if (!podeEditar) {
      toast.error("Sem permissão para editar contatos do cliente.");
      return;
    }
    if (bloqueado || persistInFlightRef.current) {
      toast.error(busyLabel);
      return;
    }
    try { assertScope(); } catch (error) {
      toast.error(error?.message || "Contexto alterado. Reabra o cadastro.");
      return;
    }
    resetForm();
    setDialogAberto(true);
  };

  const handleSalvarContato = async () => {
    if (!podeEditar) {
      toast.error("Sem permissão para editar contatos do cliente.");
      return;
    }
    if (bloqueado || persistInFlightRef.current) {
      toast.error(busyLabel);
      return;
    }
    try { assertScope(); } catch (error) {
      toast.error(error?.message || "Contexto alterado. Reabra o cadastro.");
      return;
    }
    if (!novoContato.valor) {
      toast.error("Preencha o valor do contato");
      return;
    }

    const original = contatoEditando !== null ? contatos[contatoEditando] : null;
    const sanitizedContato = { ...novoContato };
    const optionalTextFields = ["nome", "cargo", "departamento", "ramal", "observacao"];
    for (const field of optionalTextFields) {
      const val = sanitizedContato[field];
      const isEmpty = val === undefined || val === null || String(val).trim() === "";
      if (isEmpty && (!original || !Object.prototype.hasOwnProperty.call(original, field) || original[field] === undefined || original[field] === null || String(original[field]).trim() === "")) {
        delete sanitizedContato[field];
      }
    }
    if (
      sanitizedContato.principal === false
      && (!original || !Object.prototype.hasOwnProperty.call(original, "principal"))
    ) {
      delete sanitizedContato.principal;
    }

    const contatosAtualizados = [...contatos];

    if (contatoEditando !== null) {
      contatosAtualizados[contatoEditando] = sanitizedContato;
    } else {
      contatosAtualizados.push(sanitizedContato);
    }

    if (novoContato.principal) {
      contatosAtualizados.forEach((cont, idx) => {
        if (idx !== contatoEditando && (cont.principal || Object.prototype.hasOwnProperty.call(cont, "principal"))) {
          cont.principal = false;
        }
      });
    }

    if (!beginPersist()) {
      toast.error(busyLabel);
      return;
    }
    try {
      // draft: só rascunho do pai; backend: onChange é a gravação canônica do adaptador.
      const result = await Promise.resolve(onChange(contatosAtualizados));
      // Pai pode resolver {skipped:true} legado — não fechar/limpar (Codex #4415656862 / #424).
      if (result && typeof result === 'object' && result.skipped) {
        throw result.error || new Error(result.message || 'Contatos não gravados.');
      }
      setDialogAberto(false);
      resetForm();
    } catch (error) {
      // Mantém diálogo/rascunho; comunica falha (não engolir — AGENTS § persistência).
      toast.error(error?.message || failSaveLabel);
    } finally {
      endPersist();
    }
  };

  const handleEditarContato = (index) => {
    if (!podeEditar) {
      toast.error("Sem permissão para editar contatos do cliente.");
      return;
    }
    if (bloqueado || persistInFlightRef.current) {
      toast.error(busyLabel);
      return;
    }
    try { assertScope(); } catch (error) {
      toast.error(error?.message || "Contexto alterado. Reabra o cadastro.");
      return;
    }
    setContatoEditando(index);
    setNovoContato({
      ...contatos[index],
    });
    setDialogAberto(true);
  };

  const handleExcluirContato = async (index) => {
    if (!podeEditar) {
      toast.error("Sem permissão para editar contatos do cliente.");
      return;
    }
    if (bloqueado || persistInFlightRef.current) {
      toast.error(busyLabel);
      return;
    }
    try { assertScope(); } catch (error) {
      toast.error(error?.message || "Contexto alterado. Reabra o cadastro.");
      return;
    }
    const contatosAtualizados = contatos.filter((_, i) => i !== index);
    if (!beginPersist()) {
      toast.error(busyLabel);
      return;
    }
    try {
      await Promise.resolve(onChange(contatosAtualizados));
    } catch (error) {
      toast.error(error?.message || failDeleteLabel);
    } finally {
      endPersist();
    }
  };

  const getIcone = (tipo) => {
    switch(tipo) {
      case 'WhatsApp': return <MessageCircle className="w-4 h-4 text-green-600" />;
      case 'E-mail': return <Mail className="w-4 h-4 text-sky-600" />;
      case 'Telefone': return <Phone className="w-4 h-4 text-slate-600" />;
      case 'Celular': return <Phone className="w-4 h-4 text-sky-600" />;
      default: return <Phone className="w-4 h-4 text-slate-600" />;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Contatos ({contatos.length})</h3>
        <Button
          onClick={abrirNovo}
          size="sm"
          disabled={bloqueado || !podeEditar}
          data-permission="Cadastros.Cliente.editar"
          data-action="Cadastros.Cliente.contato.adicionar"
        >
          <Plus className="w-4 h-4 mr-2" />
          Adicionar Contato
        </Button>
      </div>

      {contatos.length > 0 ? (
        <div className="space-y-2">
          {contatos.map((contato, idx) => (
            <div 
              key={idx} 
              className="p-3 border rounded-lg hover:border-sky-500 transition-all bg-white"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3 flex-1">
                  {getIcone(contato.tipo)}
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold">{contato.nome || 'Sem nome'}</p>
                      {contato.principal && <Badge className="bg-green-600 text-xs">Principal</Badge>}
                    </div>
                    {(contato.cargo || contato.departamento) && (
                      <p className="text-xs text-slate-600">
                        {[contato.cargo, contato.departamento].filter(Boolean).join(" • ")}
                      </p>
                    )}
                    <p className="text-sm text-slate-700 mt-1">
                      {contato.valor}
                      {contato.ramal ? <span className="text-xs text-slate-500 ml-1.5">(Ramal {contato.ramal})</span> : null}
                    </p>
                    <Badge variant="outline" className="text-xs mt-1">{contato.tipo}</Badge>
                    {contato.observacao && (
                      <p className="text-xs text-slate-600 mt-1 italic">{contato.observacao}</p>
                    )}
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() = aria-label="Editar"> handleEditarContato(idx)}
                    disabled={!podeEditar}
                    data-permission="Cadastros.Cliente.editar"
                    data-action="Cadastros.Cliente.contato.editar"
                   aria-label="Editar">
                    <Edit className="w-4 h-4 text-sky-600"  aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() = aria-label="Excluir"> handleExcluirContato(idx)}
                    disabled={!podeEditar}
                    data-permission="Cadastros.Cliente.editar"
                    data-action="Cadastros.Cliente.contato.excluir"
                   aria-label="Excluir">
                    <Trash2 className="w-4 h-4 text-red-600"  aria-hidden />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 border-2 border-dashed border-slate-200 rounded-lg bg-slate-50">
          <Phone className="w-12 h-12 text-slate-300 mx-auto mb-2" aria-hidden />
          <p className="text-slate-500 text-sm" role="status">Nenhum contato cadastrado</p>
          <Button 
            onClick={abrirNovo}
            variant="outline"
            size="sm"
            className="mt-3"
            disabled={!podeEditar}
            data-permission="Cadastros.Cliente.editar"
            data-action="Cadastros.Cliente.contato.adicionar"
          >
            <Plus className="w-4 h-4 mr-2" />
            Adicionar Primeiro Contato
          </Button>
        </div>
      )}

      <Dialog
        open={dialogAberto}
        onOpenChange={(open) => {
          if (!open && bloqueado) return;
          setDialogAberto(open);
          if (!open) resetForm();
        }}
      >
        <DialogContent className="max-w-md z-[9999]">
          <DialogHeader>
            <DialogTitle>
              {contatoEditando !== null ? 'Editar' : 'Novo'} Contato
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4" data-block="contato-dialog-fields">
            <div>
              <Label htmlFor="cliente-contato-nome">Nome do Contato</Label>
              <Input
                id="cliente-contato-nome"
                name="contato_nome"
                autoComplete="name"
                value={novoContato.nome || ""}
                onChange={(e) => setNovoContato({ ...novoContato, nome: e.target.value })}
                placeholder="Ex.: João Silva…"
                disabled={bloqueado || !podeEditar}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="cliente-contato-cargo">Cargo</Label>
                <Input
                  id="cliente-contato-cargo"
                  name="contato_cargo"
                  autoComplete="organization-title"
                  value={novoContato.cargo || ""}
                  onChange={(e) => setNovoContato({ ...novoContato, cargo: e.target.value })}
                  placeholder="Ex.: Gerente de Compras…"
                  disabled={bloqueado || !podeEditar}
                  data-campo="contato-cargo"
                />
              </div>
              <div>
                <Label htmlFor="cliente-contato-departamento">Departamento</Label>
                <Input
                  id="cliente-contato-departamento"
                  name="contato_departamento"
                  autoComplete="organization"
                  value={novoContato.departamento || ""}
                  onChange={(e) => setNovoContato({ ...novoContato, departamento: e.target.value })}
                  placeholder="Ex.: Financeiro…"
                  disabled={bloqueado || !podeEditar}
                  data-campo="contato-departamento"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="cliente-contato-tipo">Tipo de Contato *</Label>
              <Select
                value={novoContato.tipo || "Telefone"}
                onValueChange={(v) => setNovoContato({ ...novoContato, tipo: v })}
                disabled={bloqueado || !podeEditar}
              >
                <SelectTrigger id="cliente-contato-tipo"><SelectValue /></SelectTrigger>
                <SelectContent className="z-[10000]">
                  <SelectItem value="Telefone">Telefone</SelectItem>
                  <SelectItem value="Celular">Celular</SelectItem>
                  <SelectItem value="WhatsApp">WhatsApp</SelectItem>
                  <SelectItem value="E-mail">E-mail</SelectItem>
                </SelectContent>
              </Select>
              <p className="mt-1 text-[11px] text-slate-500" data-regra="celular-nao-whatsapp" role="note">
                Celular ≠ WhatsApp — escolha o tipo explicitamente; não há conversão automática.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <Label htmlFor="cliente-contato-valor">Valor (Telefone/E-mail) *</Label>
                <Input
                  id="cliente-contato-valor"
                  name={novoContato.tipo === 'E-mail' ? 'email' : 'tel'}
                  type={novoContato.tipo === 'E-mail' ? 'email' : 'tel'}
                  inputMode={novoContato.tipo === 'E-mail' ? 'email' : 'tel'}
                  autoComplete={novoContato.tipo === 'E-mail' ? 'email' : 'tel'}
                  spellCheck={false}
                  value={novoContato.valor || ""}
                  onChange={(e) => setNovoContato({ ...novoContato, valor: e.target.value })}
                  placeholder={novoContato.tipo === 'E-mail' ? 'email@exemplo.com…' : '(11) 99999-9999…'}
                  disabled={bloqueado || !podeEditar}
                  data-campo="contato-valor"
                />
              </div>
              <div>
                <Label htmlFor="cliente-contato-ramal">Ramal</Label>
                <Input
                  id="cliente-contato-ramal"
                  name="contato_ramal"
                  autoComplete="off"
                  spellCheck={false}
                  value={novoContato.ramal || ""}
                  onChange={(e) => setNovoContato({ ...novoContato, ramal: e.target.value })}
                  placeholder="Opcional…"
                  disabled={bloqueado || !podeEditar}
                  data-campo="contato-ramal"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="cliente-contato-observacao">Observação</Label>
              <Input
                id="cliente-contato-observacao"
                name="contato_observacao"
                autoComplete="off"
                value={novoContato.observacao || ""}
                onChange={(e) => setNovoContato({ ...novoContato, observacao: e.target.value })}
                placeholder="Ex.: Ligar somente após 14h…"
                disabled={bloqueado || !podeEditar}
              />
            </div>

            <div className="flex items-center gap-2 p-3 bg-green-50 rounded border">
              <input
                id="cliente-contato-principal"
                type="checkbox"
                checked={Boolean(novoContato.principal)}
                onChange={(e) => setNovoContato({ ...novoContato, principal: e.target.checked })}
                className="w-4 h-4"
                disabled={bloqueado || !podeEditar}
              />
              <Label htmlFor="cliente-contato-principal" className="cursor-pointer font-normal">Marcar como contato principal</Label>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button variant="outline" onClick={() => { setDialogAberto(false); resetForm(); }} disabled={bloqueado}>
                Cancelar
              </Button>
              <Button
                onClick={handleSalvarContato}
                disabled={bloqueado || !podeEditar}
                data-permission="Cadastros.Cliente.editar"
                data-action="Cadastros.Cliente.contato.salvar"
              >
                <Check className="w-4 h-4 mr-2" />
                Salvar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
