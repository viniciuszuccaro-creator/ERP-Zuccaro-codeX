import React, { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MapPin, Plus, Edit, Trash2, Check, ExternalLink, Route } from "lucide-react";
import BuscaCEP from "@/components/comercial/BuscaCEP";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { toast } from "sonner";
import usePermissions from "@/components/lib/usePermissions";

const emptyEndereco = () => ({
  apelido: "", tipo_endereco: "", cep: "", logradouro: "", numero: "",
  complemento: "", bairro: "", cidade: "", estado: "", pais: "",
  latitude: null, longitude: null, coordinate_source: null, mapa_url: "",
  horario_inicio: "", horario_fim: "", contato_nome: "", contato_telefone: "",
  observacoes: "", principal: false,
});

/**
 * V21.1.2 - SUB-DIALOG MANTIDO (usado dentro de forms maiores)
 * Dialogs internos são permitidos quando fazem parte de um fluxo maior.
 * Pacote D (#431+): mesmo contrato Contatos — RBAC + assertScope + persistBusy;
 * onChange assíncrono (falha mantém diálogo; sem double-close).
 * Trava síncrona (ref) além de setSalvando: duplo clique antes do re-render
 * não dispara onChange duas vezes (Codex #432 — botão disabled ≠ gravação única).
 * commitMode "draft" = rascunho CadastroCompleto; "backend" = gravação do adaptador.
 */
/**
 * loadStatus: loaded | loading | failed | denied | unknown
 * reviewPendingHint: contagem de revisão conhecida, ou null se desconhecida.
 * Cliente.editar NÃO autoriza locais — só Cadastros.cliente_local.*.
 */
export default function GerenciarEnderecosClienteForm({
  enderecos = [],
  onChange,
  assertScopeCurrent,
  persistBusy = false,
  commitMode = "backend",
  // Fail-closed: omitido ≠ loaded (não fingir catálogo vazio confirmado).
  loadStatus = "unknown",
  reviewPendingHint = null,
}) {
  const permissions = usePermissions();
  const permissionsRef = useRef(permissions);
  permissionsRef.current = permissions;
  const localAllowed = (action) => {
    const current = permissionsRef.current;
    return current.hasPermission?.("Cadastros", "cliente_local", action) === true;
  };
  const podeAdicionar = localAllowed("criar");
  const podeEditar = localAllowed("editar");
  const podeInativar = localAllowed("inativar");
  const podePrincipal = localAllowed("principal");
  /** Contagem só quando loaded. Bloqueio de mutação só se sabemos que o catálogo não está pronto. */
  const countKnown = loadStatus === "loaded";
  const catalogBlocksMutations = loadStatus === "loading"
    || loadStatus === "failed"
    || loadStatus === "denied";
  const isDraftCommit = commitMode === "draft";
  const busyLabel = isDraftCommit
    ? "Aguarde a atualização do rascunho de endereços."
    : "Aguarde a gravação de endereços em andamento.";
  const failSaveLabel = isDraftCommit
    ? "Falha ao atualizar rascunho de endereços."
    : "Falha ao salvar endereços.";
  const failDeleteLabel = isDraftCommit
    ? "Falha ao atualizar rascunho ao excluir endereço."
    : "Falha ao excluir endereço.";
  const assertScope = () => {
    if (typeof assertScopeCurrent !== "function") return;
    assertScopeCurrent();
  };
  const [dialogAberto, setDialogAberto] = useState(false);
  const [enderecoEditando, setEnderecoEditando] = useState(null);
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

  const [novoEndereco, setNovoEndereco] = useState(emptyEndereco);
  const podeSalvarEndereco = enderecoEditando !== null ? podeEditar : podeAdicionar;

  const resetForm = () => {
    setNovoEndereco(emptyEndereco());
    setEnderecoEditando(null);
  };

  const abrirNovo = () => {
    if (!localAllowed("criar")) {
      toast.error("Sem permissão para editar endereços do cliente.");
      return;
    }
    if (catalogBlocksMutations) {
      toast.error("Aguarde a confirmação do catálogo operacional antes de adicionar endereços.");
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

  const handleSalvarEndereco = async () => {
    if (!localAllowed(enderecoEditando !== null ? "editar" : "criar")) {
      toast.error("Sem permissão para editar endereços do cliente.");
      return;
    }
    if (catalogBlocksMutations) {
      toast.error("Aguarde a confirmação do catálogo operacional antes de gravar o rascunho.");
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
    if (!novoEndereco.logradouro || !novoEndereco.numero) {
      toast.error("Preencha logradouro e número");
      return;
    }
    const before = enderecoEditando !== null ? enderecos[enderecoEditando] : null;
    const principalChanged = before ? Boolean(before.principal) !== Boolean(novoEndereco.principal)
      || before.tipo_endereco !== novoEndereco.tipo_endereco : novoEndereco.principal === true;
    if (principalChanged && !localAllowed('principal')) {
      toast.error('Sem permissão para alterar finalidade ou endereço principal.');
      return;
    }

    // Tipo Outro é único por cliente (evidência HML #591) — editar o existente ou escolher outro tipo.
    const tipoAtual = String(novoEndereco.tipo_endereco || "");
    if (tipoAtual === "Outro") {
      const outroDuplicado = enderecos.some(
        (end, idx) => String(end?.tipo_endereco || "") === "Outro" && idx !== enderecoEditando
      );
      if (outroDuplicado) {
        toast.error("Já existe um endereço do tipo Outro. Edite o existente ou escolha outro tipo.");
        return;
      }
    }

    const enderecosAtualizados = enderecos.map(end => ({ ...end }));
    const enderecoComMapa = { ...novoEndereco };

    if (enderecoEditando !== null) {
      enderecosAtualizados[enderecoEditando] = enderecoComMapa;
    } else {
      enderecosAtualizados.push(enderecoComMapa);
    }

    if (novoEndereco.principal) {
      const selectedIndex = enderecoEditando !== null ? enderecoEditando : enderecosAtualizados.length - 1;
      enderecosAtualizados.forEach((end, idx) => {
        if (idx !== selectedIndex && end.tipo_endereco === novoEndereco.tipo_endereco) {
          end.principal = false;
        }
      });
    }

    if (!beginPersist()) {
      toast.error(busyLabel);
      return;
    }
    try {
      await Promise.resolve(onChange(enderecosAtualizados));
      setDialogAberto(false);
      resetForm();
    } catch (error) {
      // Mantém diálogo/rascunho; comunica falha (Codex P1 — não engolir).
      toast.error(error?.message || "Falha ao salvar endereço.");
    } finally {
      endPersist();
    }
  };

  const handleEditarEndereco = (index) => {
    if (!localAllowed("editar")) {
      toast.error("Sem permissão para editar endereços do cliente.");
      return;
    }
    if (catalogBlocksMutations) {
      toast.error("Aguarde a confirmação do catálogo operacional antes de editar endereços.");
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
    setEnderecoEditando(index);
    setNovoEndereco({ ...enderecos[index] });
    setDialogAberto(true);
  };

  const handleExcluirEndereco = async (index) => {
    if (!localAllowed("inativar")) {
      toast.error("Sem permissão para editar endereços do cliente.");
      return;
    }
    if (catalogBlocksMutations) {
      toast.error("Aguarde a confirmação do catálogo operacional antes de inativar endereços.");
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
    const enderecosAtualizados = enderecos.filter((_, i) => i !== index);
    if (!beginPersist()) {
      toast.error(busyLabel);
      return;
    }
    try {
      await Promise.resolve(onChange(enderecosAtualizados));
    } catch (error) {
      toast.error(error?.message || failDeleteLabel);
    } finally {
      endPersist();
    }
  };

  const resolveFinalidadesEndereco = (endereco) => {
    const detalhadas = Array.isArray(endereco?._finalidades_detalhadas)
      ? endereco._finalidades_detalhadas.filter((item) => item && typeof item.finalidade === "string" && item.finalidade.trim())
      : [];
    const labelMap = {
      ENTREGA: "Entrega",
      COBRANCA: "Cobrança",
      CADASTRAL: "Cadastral",
      FISCAL: "Fiscal",
      CORRESPONDENCIA: "Correspondência",
      MATRIZ: "Matriz",
      OBRA: "Obra",
      OUTRO: "Outro",
    };
    if (detalhadas.length > 0) {
      return detalhadas.map((item) => {
        const key = String(item.finalidade).trim().toUpperCase();
        return {
          key,
          label: labelMap[key] || item.finalidade,
          principal: Boolean(item.principal),
        };
      });
    }
    const fallback = String(endereco?.tipo_endereco || "Entrega").trim() || "Entrega";
    return [{
      key: fallback.toUpperCase(),
      label: fallback,
      principal: Boolean(endereco?.principal),
    }];
  };

  const titleCount = countKnown ? ` (${enderecos.length})` : "";
  let emptyMessage = "Nenhum endereço operacional disponível.";
  if (loadStatus === "loading") emptyMessage = "Carregando endereços operacionais…";
  else if (loadStatus === "denied") emptyMessage = "Leitura de endereços negada neste perfil (cliente_local.visualizar).";
  else if (loadStatus === "failed") emptyMessage = "Falha ao carregar endereços operacionais. Contagem não confirmada — não trate como zero.";
  else if (loadStatus === "unknown") emptyMessage = "Situação dos endereços operacionais desconhecida. Contagem não confirmada.";
  else if (countKnown && enderecos.length === 0 && Number(reviewPendingHint) > 0) {
    emptyMessage = `${Number(reviewPendingHint)} local(is) recuperado(s) em revisão — ainda não há endereço operacional ativo. Conclua a revisão abaixo antes de selecionar para entrega.`;
  } else if (countKnown && enderecos.length === 0) {
    emptyMessage = "Nenhum endereço operacional disponível.";
  }

  return (
    <div className="space-y-4" data-locais-load={loadStatus}>
      <div className="flex flex-wrap justify-between items-center gap-2">
        <div>
          <h3 className="text-lg font-semibold">
            Endereços de Entrega{titleCount}
            {!countKnown && <span className="text-sm font-normal text-amber-800 ml-2">(contagem não confirmada)</span>}
          </h3>
          <p className="text-xs text-slate-500">
            Suporta múltiplos endereços de entrega, cobrança e obra vinculados ao cliente, com finalidade explícita.
          </p>
        </div>
        <Button
          onClick={abrirNovo}
          size="sm"
          disabled={bloqueado || !podeAdicionar || catalogBlocksMutations}
          title={catalogBlocksMutations ? 'Aguarde a confirmação do catálogo operacional' : undefined}
          data-permission="Cadastros.cliente_local.criar"
          data-action="Cadastros.Cliente.endereco.adicionar"
          data-commit-mode={commitMode}
        >
          <Plus className="w-4 h-4 mr-2" />
          Adicionar Endereço
        </Button>
      </div>

      {enderecos.length > 0 ? (
        <div className="space-y-2">
          {enderecos.map((endereco, idx) => {
            const finalidadesExibicao = resolveFinalidadesEndereco(endereco);
            return (
            <div
              key={endereco.id || idx}
              className="p-3 border rounded-lg hover:border-blue-500 transition-all bg-white"
              data-endereco-card={endereco.id || String(idx)}
              data-endereco-finalidade={finalidadesExibicao.map((f) => f.label).join(", ")}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <MapPin className="w-4 h-4 text-blue-600" />
                    <p className="font-semibold">{endereco.apelido || `Endereço ${idx + 1}`}</p>
                    {endereco.principal && <Badge className="bg-green-600 text-xs">Principal</Badge>}
                    {finalidadesExibicao.map((fin) => (
                      <Badge
                        key={`${fin.key}-${fin.principal ? "p" : "s"}`}
                        variant="outline"
                        className="text-xs"
                        data-finalidade-badge={fin.key}
                      >
                        Finalidade: {fin.label}{fin.principal && finalidadesExibicao.length > 1 ? " (Principal)" : ""}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-sm text-slate-700">
                    {endereco.logradouro}, {endereco.numero}
                    {endereco.complemento && ` - ${endereco.complemento}`}
                  </p>
                  <p className="text-sm text-slate-600">
                    {endereco.bairro} - {endereco.cidade}/{endereco.estado}
                    {endereco.cep && ` - CEP: ${endereco.cep}`}
                  </p>
                  {endereco.contato_nome && (
                    <p className="text-xs text-slate-500 mt-1">
                      Contato: {endereco.contato_nome} {endereco.contato_telefone && `- ${endereco.contato_telefone}`}
                    </p>
                  )}
                  {endereco.horario_inicio && endereco.horario_fim && (
                    <p className="text-xs text-slate-500 mt-1">
                      Horário: {endereco.horario_inicio} às {endereco.horario_fim}
                    </p>
                  )}
                  <div className="flex gap-2 mt-2">
                    {endereco.mapa_url && (
                      <a 
                        href={endereco.mapa_url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-xs text-blue-600 hover:underline flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <ExternalLink className="w-3 h-3" />
                        Ver no Google Maps
                      </a>
                    )}
                    {endereco.latitude && endereco.longitude && (
                      <Link
                        to={createPageUrl('Expedicao') + '?tab=rotas'}
                        className="text-xs text-green-600 hover:underline flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Route className="w-3 h-3" />
                        Roteirizar
                      </Link>
                    )}
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() = aria-label="Editar"> handleEditarEndereco(idx)}
                    disabled={bloqueado || !podeEditar || catalogBlocksMutations}
                    data-permission="Cadastros.cliente_local.editar"
                    data-action="Cadastros.Cliente.endereco.editar"
                   aria-label="Editar">
                    <Edit className="w-4 h-4 text-blue-600"  aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() = aria-label="Excluir"> handleExcluirEndereco(idx)}
                    disabled={bloqueado || !podeInativar || catalogBlocksMutations}
                    data-permission="Cadastros.cliente_local.inativar"
                    data-action="Cadastros.Cliente.endereco.excluir"
                   aria-label="Excluir">
                    <Trash2 className="w-4 h-4 text-red-600"  aria-hidden />
                  </Button>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-8 border-2 border-dashed border-slate-200 rounded-lg bg-slate-50">
          <MapPin className="w-12 h-12 text-slate-300 mx-auto mb-2" />
          <p
            className="text-slate-600 text-sm px-4"
            role={loadStatus === "failed" || loadStatus === "denied" ? "alert" : "status"}
            data-empty-operacional={loadStatus}
          >
            {emptyMessage}
          </p>
          {countKnown && enderecos.length === 0 && podeAdicionar && (
            <Button
              onClick={abrirNovo}
              variant="outline"
              size="sm"
              className="mt-3"
              disabled={bloqueado || !podeAdicionar}
              data-permission="Cadastros.cliente_local.criar"
              data-action="Cadastros.Cliente.endereco.adicionar"
            >
              <Plus className="w-4 h-4 mr-2" />
              Adicionar endereço operacional
            </Button>
          )}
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
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto z-[9999]">
          <DialogHeader>
            <DialogTitle>
              {enderecoEditando !== null ? 'Editar' : 'Novo'} Endereço
            </DialogTitle>
          </DialogHeader>

          <fieldset
            disabled={bloqueado || !podeSalvarEndereco}
            className="space-y-4 border-0 p-0 m-0 min-w-0 disabled:opacity-70"
            data-block="endereco-dialog-fields"
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="cliente-endereco-apelido">Apelido do Endereço *</Label>
                <Input
                  id="cliente-endereco-apelido"
                  name="cliente-endereco-apelido"
                  value={novoEndereco.apelido}
                  onChange={(e) => setNovoEndereco({ ...novoEndereco, apelido: e.target.value })}
                  autoComplete="off"
                  placeholder="Ex.: Matriz, Filial Centro, Obra SP…"
                />
              </div>

              <div>
                <Label htmlFor="cliente-endereco-tipo">Finalidade / Tipo de Endereço</Label>
                <Select
                  value={novoEndereco.tipo_endereco || ""}
                  disabled={enderecoEditando !== null && !podePrincipal}
                  onValueChange={(value) => setNovoEndereco({ ...novoEndereco, tipo_endereco: value })}
                >
                  <SelectTrigger id="cliente-endereco-tipo" data-action="endereco-tipo"><SelectValue /></SelectTrigger>
                  <SelectContent className="z-[10000]">
                    <SelectItem value="Entrega">Entrega</SelectItem>
                    <SelectItem value="Cobrança">Cobrança</SelectItem>
                    <SelectItem value="Cadastral">Cadastral</SelectItem>
                    <SelectItem value="Fiscal">Fiscal</SelectItem>
                    <SelectItem value="Correspondência">Correspondência</SelectItem>
                    <SelectItem value="Matriz">Matriz</SelectItem>
                    <SelectItem value="Obra">Obra</SelectItem>
                    <SelectItem value="Outro" disabled={enderecos.some((end, idx) => String(end?.tipo_endereco || "") === "Outro" && idx !== enderecoEditando)}>
                      Outro
                    </SelectItem>
                  </SelectContent>
                </Select>
                <p className="mt-1 text-[11px] text-slate-500" data-regra="cadastral-fiscal-nao-entrega" role="note">
                  Cadastral/Fiscal ≠ Entrega operacional — escolha o tipo certo; não misture no sync de locais.
                </p>
                <p className="mt-1 text-[11px] text-slate-500" data-regra="outro-unico" role="note">
                  Tipo Outro é único por cliente — no máximo um registro; edite o existente se precisar.
                </p>
              </div>
            </div>

            <BuscaCEP
              enderecoAtual={novoEndereco}
              onEnderecoEncontrado={(endereco) => {
                setNovoEndereco({
                  ...novoEndereco,
                  cep: endereco.cep || novoEndereco.cep,
                  logradouro: endereco.logradouro || novoEndereco.logradouro,
                  bairro: endereco.bairro || novoEndereco.bairro,
                  cidade: endereco.cidade || novoEndereco.cidade,
                  estado: endereco.estado || novoEndereco.estado,
                  complemento: endereco.complemento || novoEndereco.complemento,
                  latitude: endereco.latitude !== undefined ? endereco.latitude : novoEndereco.latitude,
                  longitude: endereco.longitude !== undefined ? endereco.longitude : novoEndereco.longitude,
                  mapa_url: endereco.mapa_url || novoEndereco.mapa_url
                });
              }}
            />

            <div className="grid grid-cols-4 gap-3">
              <div className="col-span-3">
                <Label htmlFor="cliente-endereco-logradouro">Logradouro *</Label>
                <Input
                  id="cliente-endereco-logradouro"
                  name="cliente-endereco-logradouro"
                  value={novoEndereco.logradouro}
                  onChange={(e) => setNovoEndereco({ ...novoEndereco, logradouro: e.target.value })}
                  autoComplete="street-address"
                  placeholder="Ex.: Av. Paulista…"
                />
              </div>
              <div>
                <Label htmlFor="cliente-endereco-numero">Número *</Label>
                <Input
                  id="cliente-endereco-numero"
                  name="cliente-endereco-numero"
                  value={novoEndereco.numero}
                  onChange={(e) => setNovoEndereco({ ...novoEndereco, numero: e.target.value })}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="Ex.: 100…"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label htmlFor="cliente-endereco-bairro">Bairro</Label>
                <Input
                  id="cliente-endereco-bairro"
                  name="cliente-endereco-bairro"
                  value={novoEndereco.bairro}
                  onChange={(e) => setNovoEndereco({ ...novoEndereco, bairro: e.target.value })}
                  autoComplete="address-level3"
                  placeholder="Ex.: Bela Vista…"
                />
              </div>
              <div>
                <Label htmlFor="cliente-endereco-cidade">Cidade</Label>
                <Input
                  id="cliente-endereco-cidade"
                  name="cliente-endereco-cidade"
                  value={novoEndereco.cidade}
                  onChange={(e) => setNovoEndereco({ ...novoEndereco, cidade: e.target.value })}
                  autoComplete="address-level2"
                  placeholder="Ex.: São Paulo…"
                />
              </div>
              <div>
                <Label htmlFor="cliente-endereco-estado">Estado</Label>
                <Input
                  id="cliente-endereco-estado"
                  name="cliente-endereco-estado"
                  value={novoEndereco.estado}
                  onChange={(e) => setNovoEndereco({ ...novoEndereco, estado: e.target.value })}
                  maxLength={2}
                  autoComplete="address-level1"
                  spellCheck={false}
                  placeholder="SP…"
                />
              </div>
              <div>
                <Label htmlFor="cliente-endereco-pais">País</Label>
                <Input
                  id="cliente-endereco-pais"
                  name="cliente-endereco-pais"
                  value={novoEndereco.pais ?? ""}
                  onChange={(e) => setNovoEndereco({ ...novoEndereco, pais: e.target.value })}
                  maxLength={80}
                  autoComplete="country-name"
                  data-action="endereco-pais"
                  placeholder="Brasil…"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="cliente-endereco-complemento">Complemento</Label>
              <Input
                id="cliente-endereco-complemento"
                name="cliente-endereco-complemento"
                value={novoEndereco.complemento}
                onChange={(e) => setNovoEndereco({ ...novoEndereco, complemento: e.target.value })}
                autoComplete="address-line2"
                placeholder="Apto, Sala, Bloco…"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="cliente-endereco-latitude">Latitude (GPS)</Label>
                <Input
                  id="cliente-endereco-latitude"
                  name="cliente-endereco-latitude"
                  type="number"
                  inputMode="decimal"
                  step="0.000001"
                  value={novoEndereco.latitude ?? ""}
                  onChange={(e) => setNovoEndereco({ ...novoEndereco, latitude: e.target.value.trim() === "" ? null : Number(e.target.value), coordinate_source: "MANUAL" })}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="-23.550520…"
                />
              </div>
              <div>
                <Label htmlFor="cliente-endereco-longitude">Longitude (GPS)</Label>
                <Input
                  id="cliente-endereco-longitude"
                  name="cliente-endereco-longitude"
                  type="number"
                  inputMode="decimal"
                  step="0.000001"
                  value={novoEndereco.longitude ?? ""}
                  onChange={(e) => setNovoEndereco({ ...novoEndereco, longitude: e.target.value.trim() === "" ? null : Number(e.target.value), coordinate_source: "MANUAL" })}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="-46.633308…"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="cliente-endereco-mapa">Link do Google Maps</Label>
              <Input
                id="cliente-endereco-mapa"
                name="cliente-endereco-mapa"
                type="url"
                inputMode="url"
                value={novoEndereco.mapa_url}
                onChange={(e) => setNovoEndereco({ ...novoEndereco, mapa_url: e.target.value })}
                autoComplete="url"
                spellCheck={false}
                placeholder="https://www.google.com/maps/…"
              />
              <p className="text-xs text-slate-500 mt-1">
                Cole o link direto do Google Maps ou deixe em branco para gerar automaticamente
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="cliente-endereco-horario-inicio">Horário Início Recebimento</Label>
                <Input
                  id="cliente-endereco-horario-inicio"
                  name="cliente-endereco-horario-inicio"
                  type="time"
                  value={novoEndereco.horario_inicio}
                  onChange={(e) => setNovoEndereco({ ...novoEndereco, horario_inicio: e.target.value })}
                  autoComplete="off"
                />
              </div>
              <div>
                <Label htmlFor="cliente-endereco-horario-fim">Horário Fim Recebimento</Label>
                <Input
                  id="cliente-endereco-horario-fim"
                  name="cliente-endereco-horario-fim"
                  type="time"
                  value={novoEndereco.horario_fim}
                  onChange={(e) => setNovoEndereco({ ...novoEndereco, horario_fim: e.target.value })}
                  autoComplete="off"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="cliente-endereco-contato-nome">Contato no Local</Label>
                <Input
                  id="cliente-endereco-contato-nome"
                  name="cliente-endereco-contato-nome"
                  value={novoEndereco.contato_nome}
                  onChange={(e) => setNovoEndereco({ ...novoEndereco, contato_nome: e.target.value })}
                  autoComplete="name"
                  placeholder="Nome de quem recebe…"
                />
              </div>
              <div>
                <Label htmlFor="cliente-endereco-contato-telefone">Telefone do Contato</Label>
                <Input
                  id="cliente-endereco-contato-telefone"
                  name="cliente-endereco-contato-telefone"
                  type="tel"
                  inputMode="tel"
                  value={novoEndereco.contato_telefone}
                  onChange={(e) => setNovoEndereco({ ...novoEndereco, contato_telefone: e.target.value })}
                  autoComplete="tel"
                  spellCheck={false}
                  placeholder="(11) 99999-9999…"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="cliente-endereco-observacoes">Observações</Label>
              <Input
                id="cliente-endereco-observacoes"
                name="cliente-endereco-observacoes"
                value={novoEndereco.observacoes}
                onChange={(e) => setNovoEndereco({ ...novoEndereco, observacoes: e.target.value })}
                autoComplete="off"
                placeholder="Instruções especiais de entrega…"
              />
            </div>

            <div className="flex items-center gap-2 p-3 bg-green-50 rounded border">
              <input
                id="cliente-endereco-principal"
                type="checkbox"
                checked={novoEndereco.principal}
                disabled={!podePrincipal}
                onChange={(e) => setNovoEndereco({ ...novoEndereco, principal: e.target.checked })}
                className="w-4 h-4"
              />
              <Label htmlFor="cliente-endereco-principal" className="cursor-pointer font-normal">Marcar como endereço principal</Label>
            </div>
          </fieldset>

            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button variant="outline" onClick={() => { setDialogAberto(false); resetForm(); }} disabled={bloqueado}>
                Cancelar
              </Button>
              <Button
                onClick={handleSalvarEndereco}
                disabled={bloqueado || !podeSalvarEndereco}
                data-permission={`Cadastros.cliente_local.${enderecoEditando !== null ? 'editar' : 'criar'}`}
                data-action="Cadastros.Cliente.endereco.salvar"
              >
                <Check className="w-4 h-4 mr-2" />
                Salvar
              </Button>
            </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
