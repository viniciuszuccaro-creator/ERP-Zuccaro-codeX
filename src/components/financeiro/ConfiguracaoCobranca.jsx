import React from "react";
import { base44 } from "@/api/base44Client";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { useUser } from "@/components/lib/UserContext";
import usePermissions from "@/components/lib/usePermissions";
import useIntegrationConfigScope from "@/components/cadastros/hooks/useIntegrationConfigScope";
import { pertenceAEmpresa } from "@/components/lib/financeiroTituloPolicy";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/components/ui/use-toast";
import { CreditCard, DollarSign, Building2, CheckCircle, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const configPadrao = {
  ativo: false,
  provedor_cobranca: "Nenhum",
  api_url: "",
  api_key: "",
  api_token: "",
  client_id: "",
  client_secret: "",
  conta_id: "",
  habilitar_boleto: true,
  habilitar_pix: true,
  habilitar_cartao: false,
  dias_vencimento_padrao: 3,
  multa_pos_vencimento_percent: 2,
  juros_ao_dia_percent: 0.033,
  desconto_antecipacao_percent: 0,
  mensagem_padrao_boleto: "Não receber após o vencimento. Sujeito a multa e juros.",
  mensagem_padrao_pix: "PIX válido por 24h",
  pix_chave: "",
  pix_tipo: "CNPJ",
  enviar_email_automatico: true,
  enviar_whatsapp_automatico: false,
  modo_simulacao: true,
  webhook_url: "",
  webhook_token: ""
};

export default function ConfiguracaoCobranca({ empresas = [], windowMode = false }) {
  const contexto = useContextoVisual();
  const { user } = useUser();
  const { groupId, empresaId } = contexto.contextoCanonico;
  const key = JSON.stringify([user?.id, groupId, empresaId]);
  return <CobrancaEmpresaAtiva key={key} {...{ contexto, empresas, windowMode, actorId: user?.id }} />;
}

function CobrancaEmpresaAtiva({ contexto, empresas, windowMode, actorId }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { filterInContext, empresaAtual } = contexto;
  const { groupId, empresaId, canUseScope } = useIntegrationConfigScope(null);
  const { canCreate, canEdit, hasPermission, isLoading: permissoesCarregando } = usePermissions();

  const [empresaSelecionada, setEmpresaSelecionada] = React.useState(null);
  const [config, setConfig] = React.useState(configPadrao);
  const empresa = empresas.find((item) => item?.id === empresaId) || empresaAtual;
  const empresaNoEscopo = empresa?.id === empresaId
    && pertenceAEmpresa({ ...empresa, empresa_id: empresa?.id }, groupId, empresaId);
  const empresasDisponiveis = empresaNoEscopo ? [empresa] : [];
  const podeCriar = canCreate("Sistema", "ConfiguracaoCobrancaEmpresa");
  const podeEditar = canEdit("Sistema", "ConfiguracaoCobrancaEmpresa");
  const podeLer = hasPermission("Sistema", "ConfiguracaoCobrancaEmpresa", "visualizar") || podeCriar || podeEditar;
  const podeConsultar = !permissoesCarregando && podeLer && empresaNoEscopo && canUseScope();

  const consulta = useQuery({
    queryKey: ['configs-cobranca', 'edicao', actorId, groupId, empresaId],
    queryFn: async () => {
      const rows = await filterInContext('ConfiguracaoCobrancaEmpresa', { empresa_id: empresaId }, '-created_date');
      return rows.find((row) => pertenceAEmpresa(row, groupId, empresaId)) || null;
    },
    enabled: podeConsultar,
  });
  const existente = consulta.data;
  const podeSalvar = podeConsultar && consulta.isSuccess && empresaSelecionada?.id === empresaId
    && (existente ? podeEditar && Boolean(existente.id) : podeCriar);

  const salvarMutation = useMutation({
    mutationFn: async () => {
      if (!podeSalvar || !canUseScope()) throw new Error("Confira a empresa ativa e a permissão de configuração.");
      const dadosConfig = {
        ...config,
        group_id: groupId,
        grupo_id: groupId,
        empresa_id: empresaId,
        empresa_nome: empresa.nome_fantasia || empresa.razao_social,
        status_conexao: config.ativo ? "configurado" : "nao_configurado"
      };
      return existente
        ? base44.entities.ConfiguracaoCobrancaEmpresa.update(existente.id, dadosConfig)
        : base44.entities.ConfiguracaoCobrancaEmpresa.create(dadosConfig);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['configs-cobranca'] });
      if (canUseScope()) toast({ title: "Configuração de cobrança salva." });
    },
    onError: () => {
      if (canUseScope()) toast({ title: "Não foi possível salvar a configuração de cobrança.", variant: 'destructive' });
    },
  });

  const carregarConfig = (selecionada) => {
    if (!podeConsultar || !consulta.isSuccess || selecionada.id !== empresaId || !canUseScope()) return;
    setEmpresaSelecionada(selecionada);
    const valoresExistentes = Object.fromEntries(
      Object.keys(configPadrao)
        .filter((campo) => existente?.[campo] != null)
        .map((campo) => [campo, existente[campo]]),
    );
    setConfig({
      ...configPadrao,
      pix_chave: selecionada.cnpj || "",
      ...valoresExistentes,
    });
  };

  if (!podeConsultar) {
    return <p role="status">Selecione uma empresa autorizada para acessar a configuração de cobrança.</p>;
  }
  if (!consulta.isSuccess) {
    return <p role="status">{consulta.isError ? "Não foi possível carregar a configuração de cobrança." : "Carregando configuração de cobrança…"}</p>;
  }

  return (
    <div className={windowMode ? "w-full h-full flex flex-col overflow-auto" : "space-y-6"}>
      <div className={windowMode ? "p-6 space-y-6 flex-1" : "space-y-6"}>
      {/* Seleção de Empresa */}
      <Card className="border-0 shadow-md">
        <CardHeader className="bg-blue-50 border-b">
          <CardTitle className="text-base">Selecione a Empresa</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid gap-3">
            {empresasDisponiveis.map(empresa => {
              const estaConfigurada = existente?.ativo;

              return (
                <Card
                  key={empresa.id}
                  className={`cursor-pointer transition-all ${
                    empresaSelecionada?.id === empresa.id 
                      ? 'border-2 border-blue-500 bg-blue-50' 
                      : estaConfigurada
                        ? 'border-2 border-green-300 hover:border-green-500'
                        : 'border hover:border-slate-300'
                  }`}
                  role="button"
                  tabIndex={0}
                  aria-pressed={empresaSelecionada?.id === empresa.id}
                  onClick={() => carregarConfig(empresa)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" && event.key !== " ") return;
                    event.preventDefault();
                    carregarConfig(empresa);
                  }}
                >
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-3">
                        <Building2 className="w-5 h-5 text-purple-600" />
                        <div>
                          <p className="font-semibold">{empresa.nome_fantasia || empresa.razao_social}</p>
                          <p className="text-xs text-slate-600">CNPJ: {empresa.cnpj}</p>
                        </div>
                      </div>
                      {estaConfigurada && (
                        <Badge className="bg-green-600">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Configurado
                        </Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Formulário de Configuração */}
      {empresaSelecionada && (
        <form onSubmit={(e) => { e.preventDefault(); salvarMutation.mutate(); }} className="space-y-6">
          {/* Provedor */}
          <Card className="border-0 shadow-md">
            <CardHeader className="bg-purple-50 border-b">
              <CardTitle className="text-base">Provedor de Cobrança</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center gap-3 mb-4">
                <Checkbox
                  checked={config.ativo}
                  onCheckedChange={(v) => setConfig({ ...config, ativo: v })}
                  aria-label="Ativar cobrança para esta empresa" />
                <Label className="text-base font-semibold">Ativar cobrança para esta empresa</Label>
              </div>

              <div>
                <Label htmlFor="configuracaocobr-provedor">Provedor *</Label>
                <Select
                  value={config.provedor_cobranca}
                  onValueChange={(v) => setConfig({ ...config, provedor_cobranca: v })}
                >
                  <SelectTrigger className="mt-2" id="configuracaocobr-provedor">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Nenhum">Nenhum</SelectItem>
                    <SelectItem value="Asaas">Asaas</SelectItem>
                    <SelectItem value="Juno">Juno</SelectItem>
                    <SelectItem value="Pagar.me">Pagar.me</SelectItem>
                    <SelectItem value="Mercado Pago">Mercado Pago</SelectItem>
                    <SelectItem value="Banco do Brasil">Banco do Brasil</SelectItem>
                    <SelectItem value="Sicoob">Sicoob</SelectItem>
                    <SelectItem value="Outro">Outro</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {config.provedor_cobranca !== "Nenhum" && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="configuracaocobran-url-da-api">URL da API</Label>
                      <Input id="configuracaocobran-url-da-api"
                        value={config.api_url}
                        onChange={(e) => setConfig({ ...config, api_url: e.target.value })}
                        placeholder="https://api.asaas.com/v3"
                        className="mt-2"
                      />
                    </div>
                    <div>
                      <Label htmlFor="configuracaocobran-api-key">API Key</Label>
                      <Input id="configuracaocobran-api-key"
                        type="password" autoComplete="off"
                        value={config.api_key}
                        onChange={(e) => setConfig({ ...config, api_key: e.target.value })}
                        placeholder="Sua chave de API"
                        className="mt-2"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="configuracaocobran-id-da-conta-no-provedor">ID da Conta no Provedor</Label>
                    <Input id="configuracaocobran-id-da-conta-no-provedor"
                      value={config.conta_id}
                      onChange={(e) => setConfig({ ...config, conta_id: e.target.value })}
                      placeholder="acc_xxx…"
                      className="mt-2"
                    />
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Tipos Habilitados */}
          <Card className="border-0 shadow-md">
            <CardHeader className="bg-green-50 border-b">
              <CardTitle className="text-base">Formas de Cobrança</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-3">
              <div className="flex items-center gap-3">
                <Checkbox
                  checked={config.habilitar_boleto}
                  onCheckedChange={(v) => setConfig({ ...config, habilitar_boleto: v })}
                  aria-label="Boleto Bancário" />
                <Label className="text-base">Boleto Bancário</Label>
              </div>
              <div className="flex items-center gap-3">
                <Checkbox
                  checked={config.habilitar_pix}
                  onCheckedChange={(v) => setConfig({ ...config, habilitar_pix: v })}
                  aria-label="PIX" />
                <Label className="text-base">PIX</Label>
              </div>
              <div className="flex items-center gap-3">
                <Checkbox
                  checked={config.habilitar_cartao}
                  onCheckedChange={(v) => setConfig({ ...config, habilitar_cartao: v })}
                  aria-label="Cartão de Crédito" />
                <Label className="text-base">Cartão de Crédito</Label>
              </div>
            </CardContent>
          </Card>

          {/* Parâmetros Financeiros */}
          <Card className="border-0 shadow-md">
            <CardHeader className="bg-orange-50 border-b">
              <CardTitle className="text-base">Parâmetros Financeiros</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="configuracaocobran-dias-ate-vencimento">Dias até Vencimento</Label>
                  <Input id="configuracaocobran-dias-ate-vencimento"
                    type="number" inputMode="numeric"
                    value={config.dias_vencimento_padrao}
                    onChange={(e) => setConfig({ ...config, dias_vencimento_padrao: parseInt(e.target.value) })}
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label htmlFor="configuracaocobran-multa-apos-vencimento">Multa após Vencimento (%)</Label>
                  <Input id="configuracaocobran-multa-apos-vencimento"
                    type="number" inputMode="decimal"
                    step="0.01"
                    value={config.multa_pos_vencimento_percent}
                    onChange={(e) => setConfig({ ...config, multa_pos_vencimento_percent: parseFloat(e.target.value) })}
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label htmlFor="configuracaocobran-juros-ao-dia">Juros ao Dia (%)</Label>
                  <Input id="configuracaocobran-juros-ao-dia"
                    type="number" inputMode="decimal"
                    step="0.001"
                    value={config.juros_ao_dia_percent}
                    onChange={(e) => setConfig({ ...config, juros_ao_dia_percent: parseFloat(e.target.value) })}
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label htmlFor="configuracaocobran-desconto-antecipacao">Desconto Antecipação (%)</Label>
                  <Input id="configuracaocobran-desconto-antecipacao"
                    type="number" inputMode="decimal"
                    step="0.01"
                    value={config.desconto_antecipacao_percent}
                    onChange={(e) => setConfig({ ...config, desconto_antecipacao_percent: parseFloat(e.target.value) })}
                    className="mt-2"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* PIX */}
          {config.habilitar_pix && (
            <Card className="border-0 shadow-md">
              <CardHeader className="bg-green-50 border-b">
                <CardTitle className="text-base">Configuração PIX</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="configuracaocobr-tipo-de-chave">Tipo de Chave</Label>
                    <Select
                      value={config.pix_tipo}
                      onValueChange={(v) => setConfig({ ...config, pix_tipo: v })}
                    >
                      <SelectTrigger className="mt-2" id="configuracaocobr-tipo-de-chave">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CPF">CPF</SelectItem>
                        <SelectItem value="CNPJ">CNPJ</SelectItem>
                        <SelectItem value="Email">E-mail</SelectItem>
                        <SelectItem value="Telefone">Telefone</SelectItem>
                        <SelectItem value="Aleatoria">Aleatória</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="configuracaocobran-chave-pix">Chave PIX</Label>
                    <Input id="configuracaocobran-chave-pix"
                      value={config.pix_chave}
                      onChange={(e) => setConfig({ ...config, pix_chave: e.target.value })}
                      placeholder="00.000.000/0001-00"
                      className="mt-2"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Mensagens */}
          <Card className="border-0 shadow-md">
            <CardHeader className="bg-slate-50 border-b">
              <CardTitle className="text-base">Mensagens Padrão</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div>
                <Label htmlFor="configuracaocobran-mensagem-boleto">Mensagem Boleto</Label>
                <Textarea id="configuracaocobran-mensagem-boleto"
                  value={config.mensagem_padrao_boleto}
                  onChange={(e) => setConfig({ ...config, mensagem_padrao_boleto: e.target.value })}
                  rows={2}
                  className="mt-2"
                />
              </div>
              <div>
                <Label htmlFor="configuracaocobran-mensagem-pix">Mensagem PIX</Label>
                <Textarea id="configuracaocobran-mensagem-pix"
                  value={config.mensagem_padrao_pix}
                  onChange={(e) => setConfig({ ...config, mensagem_padrao_pix: e.target.value })}
                  rows={2}
                  className="mt-2"
                />
              </div>
            </CardContent>
          </Card>

          {/* Envio Automático */}
          <Card className="border-0 shadow-md">
            <CardHeader className="bg-blue-50 border-b">
              <CardTitle className="text-base">Envio Automático</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-3">
              <div className="flex items-center gap-3">
                <Checkbox
                  checked={config.enviar_email_automatico}
                  onCheckedChange={(v) => setConfig({ ...config, enviar_email_automatico: v })}
                  aria-label="Enviar e-mail automaticamente ao gerar cobrança" />
                <Label>Enviar e-mail automaticamente ao gerar cobrança</Label>
              </div>
              <div className="flex items-center gap-3">
                <Checkbox
                  checked={config.enviar_whatsapp_automatico}
                  onCheckedChange={(v) => setConfig({ ...config, enviar_whatsapp_automatico: v })}
                  aria-label="Enviar WhatsApp automaticamente ao gerar cobrança" />
                <Label>Enviar WhatsApp automaticamente ao gerar cobrança</Label>
              </div>
            </CardContent>
          </Card>

          {/* Modo Simulação */}
          <Card className="border-2 border-yellow-300 bg-yellow-50">
            <CardContent className="p-5">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-6 h-6 text-yellow-600 flex-shrink-0" />
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <Checkbox
                      checked={config.modo_simulacao}
                      onCheckedChange={(v) => setConfig({ ...config, modo_simulacao: v })}
                      aria-label="Modo Simulação" />
                    <Label className="font-semibold text-yellow-900">Modo Simulação</Label>
                  </div>
                  <p className="text-sm text-yellow-800">
                    Quando ativo, as cobranças serão geradas apenas localmente (mock), 
                    sem chamar a API do provedor. Use para testar o fluxo antes de ativar a integração real.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Botão Salvar */}
          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={!podeSalvar || salvarMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {salvarMutation.isPending ? 'Salvando...' : 'Salvar Configuração'}
            </Button>
          </div>
        </form>
      )}

      {!empresaSelecionada && (
        <Card className="border-0 shadow-md">
          <CardContent className="p-12 text-center text-slate-500">
            <CreditCard className="w-16 h-16 mx-auto mb-4 opacity-30" />
            <p>Selecione uma empresa para configurar</p>
          </CardContent>
        </Card>
      )}
    </div></div>
  );
}