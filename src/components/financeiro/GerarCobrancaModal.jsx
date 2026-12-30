import React, { useCallback, useState } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import useCobrancaOperationVersion from "./useCobrancaOperationVersion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CreditCard, QrCode, Link2, CheckCircle2, Copy, X, AlertTriangle, Settings } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import GeradorLinkPagamento from "./GeradorLinkPagamento";
import useContextoVisual from "@/components/lib/useContextoVisual";
import { useUser } from "@/components/lib/UserContext";
import usePermissions from "@/components/lib/usePermissions";
import { canaisCobrancaDisponiveis, pertenceAEmpresa } from "@/components/lib/financeiroTituloPolicy";
import { persistOperationalAudit } from "@/components/lib/uiAudit";

const sanitizeText = (value) => String(value || "")
  .replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, "")
  .replace(/javascript:\s*/gi, "")
  .trim();

const sanitizeLinhaDigitavel = (value) => sanitizeText(value).replace(/[^0-9 .-]/g, "");

const isSafeUrl = (value) => {
  try {
    const url = new URL(String(value || ""));
    return ["https:", "http:"].includes(url.protocol);
  } catch {
    return false;
  }
};

export default function GerarCobrancaModal({ isOpen, onClose, contaReceber }) {
  const contexto = useContextoVisual();
  const { user } = useUser();
  const { groupId, empresaId } = contexto.contextoCanonico;
  const scopeKey = JSON.stringify([user?.id, groupId, empresaId, contaReceber?.id]);
  if (!isOpen) return null;

  return <CobrancaNoContexto key={scopeKey} {...{ onClose, contaReceber, contexto, actorId: user?.id }} />;
}

function CobrancaNoContexto({ onClose, contaReceber, contexto, actorId }) {
  const queryClient = useQueryClient();
  const [tipoSelecionado, setTipoCobranca] = useState("pix");
  const [gerando, setGerando] = useState(false);
  const [cobrancaGerada, setCobrancaGerada] = useState(null);
  const [gatewayHintDismissed, setGatewayHintDismissed] = useState(false);
  const { contextoCanonico, contextoValido, isLoading: contextoCarregando, filterInContext, createInContext, updateInContext } = contexto;
  const { groupId, empresaId } = contextoCanonico;
  const { canCreate, canEdit, hasPermission, isLoading: permissoesCarregando } = usePermissions();
  const tituloNoEscopo = Boolean(contaReceber?.id && pertenceAEmpresa(contaReceber, groupId, empresaId));
  const contextoPronto = Boolean(actorId && contextoValido && groupId && empresaId && !contextoCarregando);
  const valorTitulo = Number(contaReceber?.valor || contaReceber?.valor_total || 0);
  const clienteNome = sanitizeText(contaReceber?.cliente || contaReceber?.cliente_nome);
  const podeGerarCobranca = canCreate("Financeiro", "Cobranca")
    || canCreate("Financeiro", "Cobranca Bancaria")
    || canEdit("Financeiro", "Contas a Receber")
    || canEdit("Financeiro", "ContaReceber")
    || hasPermission("Financeiro", null, "editar");
  const bloqueado = !contextoPronto || !tituloNoEscopo || permissoesCarregando || !podeGerarCobranca;
  const motivoBloqueio = contextoCarregando || permissoesCarregando
    ? "Verificando empresa e permissões."
    : !contextoPronto
      ? "Selecione uma empresa do grupo antes de gerar cobrança."
      : !tituloNoEscopo
        ? "O título está fora da empresa selecionada."
        : "Seu perfil não tem permissão para gerar cobranças.";

  const limparResultado = useCallback(() => {
    setGerando(false);
    setCobrancaGerada(null);
  }, []);
  const verificarOperacao = (/** @type {number} */ versao) => {
    if (versao !== operacaoAtual.current) throw new Error("A sessão ou empresa mudou durante a geração.");
  };

  const copiarCobranca = async (/** @type {string} */ texto, /** @type {string} */ sucesso) => {
    if (bloqueado || !texto) return;
    const versao = operacaoAtual.current;
    try {
      await navigator.clipboard.writeText(texto);
    } catch (error) {
      if (versao === operacaoAtual.current) toast.error("Não foi possível copiar os dados da cobrança.");
      return;
    }
    if (versao === operacaoAtual.current) toast.success(sucesso);
  };

  const withContext = (payload = {}) => ({
    ...payload,
    ...(groupId ? { group_id: groupId, grupo_id: groupId } : {}),
    ...(empresaId ? { empresa_id: empresaId } : {})
  });

  const auditCobranca = async (acao, sucesso, detalhes = {}) => {
    await persistOperationalAudit({
      acao,
      sucesso,
      detalhes,
      modulo: "Financeiro",
      entidade: "ContaReceber",
      registro_id: contaReceber?.id || null,
      descricao: `Geração de cobrança: ${acao}`,
      empresa_id: empresaId,
      group_id: groupId,
    });
  };

  const validarAcaoSensivel = async (tipo) => {
    if (!contaReceber?.id) throw new Error("Título financeiro não informado.");
    if (!contextoPronto || !tituloNoEscopo || permissoesCarregando) throw new Error(motivoBloqueio);
    if (!podeGerarCobranca) {
      await auditCobranca(`bloqueado_${tipo}_sem_permissao`, false, { tipo, permissao: "Financeiro.ContaReceber.editar" });
      throw new Error("Seu perfil não permite gerar cobranças.");
    }
    if (!canais[tipo]) throw new Error("Este meio de cobrança está indisponível para a empresa ativa.");
    if (!Number.isFinite(valorTitulo) || valorTitulo <= 0) {
      await auditCobranca(`bloqueado_${tipo}_valor_invalido`, false, { tipo, valor: valorTitulo });
      throw new Error("Título sem valor válido para cobrança.");
    }
    const confirmado = window.confirm(`Gerar ${tipo === "pix" ? "PIX" : "boleto"} para este titulo? Esta acao sera auditada.`);
    if (!confirmado) {
      await auditCobranca(`cancelado_${tipo}_pelo_usuario`, false, { tipo, valor: valorTitulo });
      throw new Error("Geração cancelada pelo usuário.");
    }
  };

  const configuracao = useQuery({
    queryKey: ["configs-cobranca", actorId, groupId, empresaId],
    queryFn: async () => {
      const rows = await filterInContext("ConfiguracaoCobrancaEmpresa", { empresa_id: empresaId }, "-created_date", 50);
      const row = rows.find((item) => pertenceAEmpresa(item, groupId, empresaId));
      if (!row) return null;
      return {
        habilitar_pix: row.habilitar_pix,
        habilitar_boleto: row.habilitar_boleto,
        multa_pos_vencimento_percent: row.multa_pos_vencimento_percent,
        juros_ao_dia_percent: row.juros_ao_dia_percent,
        provedor_cobranca: row.provedor_cobranca,
        temProvedor: Boolean(row.provedor_cobranca || row.integracao_boletos?.api_key),
      };
    },
    enabled: !bloqueado,
  });

  const gateways = useQuery({
    queryKey: ["gateways-pagamento-cobranca", actorId, groupId, empresaId],
    queryFn: async () => {
      const rows = await filterInContext("GatewayPagamento", { ativo: true, empresa_id: empresaId }, "-created_date", 10);
      return rows.some((row) => row.ativo === true && pertenceAEmpresa(row, groupId, empresaId));
    },
    enabled: !bloqueado,
  });

  const config = configuracao.data;
  const canais = canaisCobrancaDisponiveis(config, configuracao.isSuccess);
  const tipoCobranca = configuracao.isPending || canais[tipoSelecionado]
    ? tipoSelecionado
    : canais.pix ? "pix" : canais.boleto ? "boleto" : "link";
  const operacaoAtual = useCobrancaOperationVersion(
    JSON.stringify([actorId, groupId, empresaId, contaReceber?.id, bloqueado, canais.pix, canais.boleto]),
    limparResultado,
  );
  const consultaConcluida = configuracao.isSuccess && gateways.isSuccess;
  const temGatewayCadastro = gateways.data === true;
  const temProvedorConfig = config?.temProvedor === true;
  const gatewayCadastrado = temGatewayCadastro || temProvedorConfig;
  // Geração neste modal ainda é sempre simulada (retornoMock) — cadastro ≠ produção (Codex P2 #4404832162).
  const geracaoOperacionalValidada = false;
  const tipoGatewayLabel = tipoCobranca === "boleto" ? "Boleto" : (tipoCobranca === "pix" ? "PIX" : "cobrança");

  const gerarBoletoMutation = useMutation({
    mutationFn: async (/** @type {number} */ versao) => {
      verificarOperacao(versao);
      await validarAcaoSensivel("boleto");
      verificarOperacao(versao);
      setGerando(true);

      const payload = withContext({
        customer: clienteNome,
        value: valorTitulo,
        dueDate: contaReceber.data_vencimento,
        description: sanitizeText(contaReceber.descricao),
        billingType: "BOLETO",
        fine: { value: Number(config?.multa_pos_vencimento_percent || 2) },
        interest: { value: Number(config?.juros_ao_dia_percent || 0.033) }
      });

      const retornoMock = {
        id: `bol_${Date.now()}`,
        status: "PENDING",
        invoiceUrl: `https://boleto.simulado.com/${encodeURIComponent(contaReceber.id)}`,
        bankSlipUrl: `https://boleto.simulado.com/pdf/${encodeURIComponent(contaReceber.id)}`,
        identificationField: sanitizeLinhaDigitavel("34191.09008 12345.678901 12345.678901 1 99990000012345"),
        nossoNumero: String(Date.now()).substring(0, 10)
      };

      if (!isSafeUrl(retornoMock.bankSlipUrl) || !isSafeUrl(retornoMock.invoiceUrl)) {
        await auditCobranca("bloqueado_boleto_url_insegura", false, { retorno: retornoMock });
        throw new Error("URL do boleto invalida.");
      }

      await createInContext("LogCobranca", withContext({
        conta_receber_id: contaReceber.id,
        tipo_operacao: "gerar_boleto",
        provedor: sanitizeText(config?.provedor_cobranca || "Asaas"),
        data_hora: new Date().toISOString(),
        payload_enviado: payload,
        retorno_recebido: retornoMock,
        status_operacao: "simulado",
        mensagem: "Boleto gerado em modo simulacao"
      }));

      verificarOperacao(versao);
      await updateInContext("ContaReceber", contaReceber.id, withContext({
        forma_cobranca: "Boleto",
        id_cobranca_externa: retornoMock.id,
        boleto_id_integracao: retornoMock.id,
        linha_digitavel: retornoMock.identificationField,
        url_boleto_pdf: retornoMock.bankSlipUrl,
        url_fatura: retornoMock.invoiceUrl,
        status_cobranca: "gerada_simulada",
        provedor_pagamento: sanitizeText(config?.provedor_cobranca || "Asaas")
      }));

      verificarOperacao(versao);
      await auditCobranca("boleto_gerado", true, { tipo: "boleto", valor: valorTitulo, cobranca_id: retornoMock.id });
      return retornoMock;
    },
    onSuccess: (data, versao) => {
      queryClient.invalidateQueries({ queryKey: ["contasReceber"] });
      queryClient.invalidateQueries({ queryKey: ["contas-receber"] });
      if (versao !== operacaoAtual.current) return;
      setGerando(false);
      setCobrancaGerada({ tipo: "boleto", dados: data });
      toast.success("Boleto gerado!");
    },
    onError: (error, versao) => {
      if (versao !== operacaoAtual.current) return;
      setGerando(false);
      toast.error(error.message || "Erro ao gerar boleto");
    }
  });

  const gerarPixMutation = useMutation({
    mutationFn: async (/** @type {number} */ versao) => {
      verificarOperacao(versao);
      await validarAcaoSensivel("pix");
      verificarOperacao(versao);
      setGerando(true);

      const pixCopiaCola = sanitizeText(`00020126580014br.gov.bcb.pix0136${contaReceber.id}52040000530398654${valorTitulo.toFixed(2)}5802BR6009SAO PAULO`);
      const qrCodeBase64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

      const retornoMock = {
        id: `pix_${Date.now()}`,
        status: "PENDING",
        encodedImage: qrCodeBase64,
        payload: pixCopiaCola,
        expirationDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      };

      await createInContext("LogCobranca", withContext({
        conta_receber_id: contaReceber.id,
        tipo_operacao: "gerar_pix",
        provedor: sanitizeText(config?.provedor_cobranca || "Asaas"),
        data_hora: new Date().toISOString(),
        retorno_recebido: retornoMock,
        status_operacao: "simulado",
        mensagem: "PIX gerado em modo simulacao"
      }));

      verificarOperacao(versao);
      await updateInContext("ContaReceber", contaReceber.id, withContext({
        forma_cobranca: "PIX",
        id_cobranca_externa: retornoMock.id,
        pix_id_integracao: retornoMock.id,
        pix_qrcode: qrCodeBase64,
        pix_copia_cola: pixCopiaCola,
        status_cobranca: "gerada_simulada",
        provedor_pagamento: sanitizeText(config?.provedor_cobranca || "Asaas")
      }));

      verificarOperacao(versao);
      await auditCobranca("pix_gerado", true, { tipo: "pix", valor: valorTitulo, cobranca_id: retornoMock.id });
      return retornoMock;
    },
    onSuccess: (data, versao) => {
      queryClient.invalidateQueries({ queryKey: ["contasReceber"] });
      queryClient.invalidateQueries({ queryKey: ["contas-receber"] });
      if (versao !== operacaoAtual.current) return;
      setGerando(false);
      setCobrancaGerada({ tipo: "pix", dados: data });
      toast.success("PIX gerado!");
    },
    onError: (error, versao) => {
      if (versao !== operacaoAtual.current) return;
      setGerando(false);
      toast.error(error.message || "Erro ao gerar PIX");
    }
  });

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <CardHeader className="bg-gradient-to-r from-sky-50 to-sky-100 border-b sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-sky-600" />
              Gerar Cobrança
            </CardTitle>
            <Button variant="ghost" size="icon" onClick={onClose} title="Fechar" aria-label="Fechar geração de cobrança">
              <X className="w-4 h-4" aria-hidden />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6 pt-6">
          {!bloqueado && <Card className="bg-slate-50">
            <CardContent className="p-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label className="text-xs text-slate-600">Cliente</Label>
                  <p className="font-semibold">{clienteNome || "-"}</p>
                </div>
                <div>
                  <Label className="text-xs text-slate-600">Vencimento</Label>
                  <p className="font-semibold">
                    {contaReceber?.data_vencimento ? new Date(contaReceber.data_vencimento).toLocaleDateString("pt-BR") : "-"}
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-slate-600">Valor</Label>
                  <p className="text-xl font-bold text-green-600">
                    R$ {valorTitulo.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>}

          {bloqueado && (
            <Alert className="border-amber-300 bg-amber-50">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <AlertDescription className="text-amber-900">
                {motivoBloqueio}
              </AlertDescription>
            </Alert>
          )}

          {!bloqueado && (configuracao.isError || gateways.isError) && (
            <Alert>
              <AlertDescription>Não foi possível verificar o gateway da empresa.</AlertDescription>
            </Alert>
          )}

          {!bloqueado && consultaConcluida && gatewayCadastrado && !geracaoOperacionalValidada && (
            <Alert className="border-amber-300 bg-amber-50" data-action="cobranca-gateway-simulacao">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <AlertDescription className="text-amber-900 text-sm">
                Gateway/provedor cadastrado no escopo, mas a geracao de {tipoGatewayLabel} neste modal
                permanece em <strong>simulacao</strong> até a integração validada. Não trate boleto/PIX
                gerado aqui como cobrança real.
              </AlertDescription>
            </Alert>
          )}

          {!bloqueado && geracaoOperacionalValidada && (
            <div
              className="flex items-center gap-2 text-emerald-700 text-sm bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2"
              data-action="cobranca-gateway-ok"
            >
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>Gateway de pagamento operacional validado para {tipoGatewayLabel}.</span>
            </div>
          )}

          {!bloqueado && consultaConcluida && !gatewayCadastrado && !gatewayHintDismissed && (
            <Alert className="border-amber-300 bg-amber-50" data-action="cobranca-gateway-orientacao">
              <CreditCard className="h-4 w-4 text-amber-600" />
              <AlertDescription>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 space-y-2">
                    <p className="font-semibold text-amber-800">Gateway de pagamento não configurado</p>
                    <p className="text-xs text-amber-700">
                      Para preparar {tipoGatewayLabel} em producao, cadastre um gateway ativo (Cadastros → Gateways de Pagamento)
                      ou complete a Configuração de Cobrança da empresa. Mesmo apos o cadastro, este modal gera apenas simulacao
                      ate a integracao validada.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { nome: "Asaas", desc: "Boleto, PIX, Cartao", popular: true },
                        { nome: "Juno", desc: "Boleto, PIX, Link" },
                        { nome: "PagSeguro", desc: "Cartao, Link" },
                        { nome: "Stripe", desc: "Cartao internacional" },
                      ].map((gw) => (
                        <div
                          key={gw.nome}
                          className={`rounded-lg border px-3 py-2 text-xs ${gw.popular ? "border-amber-400 bg-white" : "border-amber-200 bg-amber-50/50"}`}
                        >
                          <div className="flex items-center gap-1">
                            <span className="font-semibold">{gw.nome}</span>
                            {gw.popular ? <Badge className="text-[9px] bg-amber-500 text-white">Popular</Badge> : null}
                          </div>
                          <p className="text-amber-600">{gw.desc}</p>
                        </div>
                      ))}
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      className="bg-sky-600 hover:bg-sky-700 text-white"
                      data-action="cobranca-abrir-cadastro-gateway"
                      onClick={() => { window.location.href = "/Cadastros"; }}
                    >
                      <Settings className="w-3.5 h-3.5 mr-1.5" /> Abrir Cadastros (Gateways)
                    </Button>
                  </div>
                  <button
                    type="button"
                    className="text-amber-400 hover:text-amber-600 mt-0.5"
                    aria-label="Dispensar orientação de gateway"
                    onClick={() => setGatewayHintDismissed(true)}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {!bloqueado && (!cobrancaGerada ? (
            <Tabs value={tipoCobranca} onValueChange={setTipoCobranca}>
              <TabsList className="grid grid-cols-3 w-full" aria-label="Abas de geração de cobrança">
                <TabsTrigger value="pix" disabled={!canais.pix || gerando}>
                  <QrCode className="w-4 h-4 mr-2" />
                  PIX
                </TabsTrigger>
                <TabsTrigger value="boleto" disabled={!canais.boleto || gerando}>
                  <CreditCard className="w-4 h-4 mr-2" />
                  Boleto
                </TabsTrigger>
                <TabsTrigger value="link" disabled={gerando}>
                  <Link2 className="w-4 h-4 mr-2" />
                  Link
                </TabsTrigger>
              </TabsList>

              <TabsContent value="pix" className="space-y-4">
                <Alert className="border-green-300 bg-green-50">
                  <AlertDescription>
                    <strong>PIX instantaneo</strong> - Pagamento em tempo real com QR Code
                  </AlertDescription>
                </Alert>
                <Button
                  onClick={() => gerarPixMutation.mutate(operacaoAtual.current)}
                  disabled={gerando || bloqueado || !canais.pix}
                  className="w-full bg-green-600 hover:bg-green-700"
                  data-action="gerar-pix-cobranca"
                  data-permission="Financeiro.ContaReceber.editar"
                  data-context-required="group_id,empresa_id"
                  data-sensitive="true"
                >
                  <QrCode className="w-4 h-4 mr-2" />
                  {gerando ? "Gerando..." : "Gerar PIX"}
                </Button>
              </TabsContent>

              <TabsContent value="boleto" className="space-y-4">
                <Alert className="border-orange-300 bg-orange-50">
                  <AlertDescription>
                    <strong>Boleto bancário</strong> - Prazo conforme vencimento
                  </AlertDescription>
                </Alert>
                <Button
                  onClick={() => gerarBoletoMutation.mutate(operacaoAtual.current)}
                  disabled={gerando || bloqueado || !canais.boleto}
                  className="w-full bg-orange-600 hover:bg-orange-700"
                  data-action="gerar-boleto-cobranca"
                  data-permission="Financeiro.ContaReceber.editar"
                  data-context-required="group_id,empresa_id"
                  data-sensitive="true"
                >
                  <CreditCard className="w-4 h-4 mr-2" />
                  {gerando ? "Gerando..." : "Gerar Boleto"}
                </Button>
              </TabsContent>

              <TabsContent value="link" className="space-y-4">
                {!bloqueado && <GeradorLinkPagamento titulo={contaReceber} onClose={onClose} />}
              </TabsContent>
            </Tabs>
          ) : (
            <div className="space-y-4">
              <Alert className="border-green-400 bg-green-50">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
                <AlertDescription>
                  <strong>{cobrancaGerada.tipo === "pix" ? "PIX" : "Boleto"} gerado com sucesso!</strong>
                </AlertDescription>
              </Alert>

              {cobrancaGerada.tipo === "pix" && (
                <Card>
                  <CardContent className="p-4 space-y-3">
                    <div className="bg-white border rounded p-3">
                      <Label className="text-xs text-slate-600 mb-2 block">PIX Copia e Cola</Label>
                      <div className="flex items-center gap-2">
                        <code className="flex-1 text-xs bg-slate-50 p-2 rounded overflow-x-auto">
                          {cobrancaGerada.dados.payload}
                        </code>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => copiarCobranca(cobrancaGerada.dados.payload, "PIX copiado!")}
                          title="Copiar PIX"
                        >
                          <Copy className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    <p className="text-xs text-slate-500 text-center">
                      Válido até: {new Date(cobrancaGerada.dados.expirationDate).toLocaleString("pt-BR")}
                    </p>
                  </CardContent>
                </Card>
              )}

              {cobrancaGerada.tipo === "boleto" && (
                <Card>
                  <CardContent className="p-4 space-y-3">
                    <div>
                      <Label className="text-xs text-slate-600 mb-2 block">Linha Digitavel</Label>
                      <div className="flex items-center gap-2">
                        <code className="flex-1 text-xs bg-slate-50 p-2 rounded">
                          {sanitizeLinhaDigitavel(cobrancaGerada.dados.identificationField)}
                        </code>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => copiarCobranca(sanitizeLinhaDigitavel(cobrancaGerada.dados.identificationField), "Linha digitável copiada!")}
                          title="Copiar linha digitavel"
                        >
                          <Copy className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    {isSafeUrl(cobrancaGerada.dados.bankSlipUrl) && (
                      <Button
                        onClick={() => window.open(cobrancaGerada.dados.bankSlipUrl, "_blank", "noopener,noreferrer")}
                        variant="outline"
                        className="w-full"
                        data-action="abrir-pdf-boleto-cobranca"
                        data-sensitive="true"
                      >
                        Ver Boleto PDF
                      </Button>
                    )}
                  </CardContent>
                </Card>
              )}

              <Button onClick={onClose} className="w-full">Fechar</Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
