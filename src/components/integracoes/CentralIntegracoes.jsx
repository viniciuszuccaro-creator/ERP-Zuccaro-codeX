import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { useUser } from "@/components/lib/UserContext";
import { useToast } from "@/components/ui/use-toast";
import { readIntegrationFlags } from "./integrationStatusRead";
import useIntegrationConfigSave from "./useIntegrationConfigSave";
import { useWindow } from "@/components/lib/useWindow";
import usePermissions from "@/components/lib/usePermissions";
import ConfiguracaoNFeForm from "@/components/cadastros/ConfiguracaoNFeForm";
import ConfiguracaoBoletosForm from "@/components/cadastros/ConfiguracaoBoletosForm";
import ConfiguracaoWhatsAppForm from "@/components/cadastros/ConfiguracaoWhatsAppForm";
import SincronizacaoMarketplaces from "@/components/integracoes/SincronizacaoMarketplaces";
import BancosOpenBankingWIP from "@/components/integracoes/BancosOpenBankingWIP";
import {
  CheckCircle,
  XCircle,
  Loader2,
  Link2,
  CreditCard,
  FileText,
  MessageCircle,
  ShoppingCart,
  TrendingUp,
} from "lucide-react";

export default function CentralIntegracoes() {
  const { toast } = useToast();
  const { contextoCanonico, contextoValido, isLoading: contextLoading, filterInContext, createInContext } = useContextoVisual();
  const { user } = useUser();
  const { openWindow } = useWindow();
  const bindSave = useIntegrationConfigSave();
  const { hasPermission, isLoading: permissionsLoading } = usePermissions();
  const [salvandoKey, setSalvandoKey] = React.useState(null);
  const salvandoRef = React.useRef(false);

  const { groupId: grupoAtivoId, empresaId } = contextoCanonico;
  const scopeId = empresaId || grupoAtivoId;
  const scope = { group_id: grupoAtivoId, ...(empresaId ? { empresa_id: empresaId } : {}) };
  const scopeLabel = empresaId ? "empresa atual" : "grupo atual";
  const chaveIntegracoes = contextoValido ? `integracoes_${scopeId}` : null;
  const podeVisualizarIntegracoes = hasPermission("Sistema", "Integrações", "visualizar") || hasPermission("Sistema", "Integracoes", "visualizar");
  const podeEditarIntegracoes = hasPermission("Sistema", "Integrações", "editar") || hasPermission("Sistema", "Integracoes", "editar");
  const podeCriarIntegracoes = hasPermission("Sistema", "Integrações", "criar") || hasPermission("Sistema", "Integracoes", "criar");

  const auditarIntegracao = async ({ acao, descricao, integracao, sucesso = true, dadosNovos = null }) => {
    try {
      await createInContext("AuditLog", {
        usuario: user?.full_name || user?.email || "Sistema",
        usuario_id: user?.id || null,
        empresa_id: scope?.empresa_id || null,
        group_id: grupoAtivoId || null,
        acao,
        modulo: "Integracoes",
        entidade: "ConfiguracaoSistema",
        registro_id: chaveIntegracoes || null,
        tipo_auditoria: sucesso ? "acao" : "seguranca",
        descricao,
        dados_novos: { integracao, scope, ...(dadosNovos || {}) },
        sucesso,
        data_hora: new Date().toISOString(),
      });
    } catch (error) {
      console.warn("Falha ao auditar central de integracoes:", error);
    }
  };

  const podeConsultar = contextoValido && !!user?.id && !contextLoading && !permissionsLoading && podeVisualizarIntegracoes;
  const identity = [user?.id, grupoAtivoId, empresaId];
  const marketplaces = useQuery({
    queryKey: ["configuracao-integracao-marketplace", ...identity],
    enabled: podeConsultar,
    queryFn: async () => {
      if (!podeConsultar) return 0;
      const rows = await filterInContext("ConfiguracaoIntegracaoMarketplace", scope, undefined, 500);
      if (!Array.isArray(rows)) throw new Error("Resposta inválida dos marketplaces.");
      return rows.length;
    },
  });

  const integracoes = useQuery({
    queryKey: ["cfg-integracoes", ...identity],
    enabled: podeConsultar,
    queryFn: async () => {
      if (!podeConsultar) return null;
      const rows = await filterInContext("ConfiguracaoSistema", { chave: chaveIntegracoes, ...scope }, undefined, 1);
      return readIntegrationFlags(rows);
    },
  });
  const { data: cfgIntegracoes } = integracoes;

  const setAtivo = async (key, ativo) => {
    if (!podeConsultar || !integracoes.isSuccess || integracoes.isFetching || salvandoRef.current) return;
    salvandoRef.current = true;
    setSalvandoKey(key);
    try {
      const { submit } = bindSave({
        key, expectedGroupId: grupoAtivoId, expectedEmpresaId: empresaId,
        activeOnly: true,
        onAudit: ({ acao, sucesso, operacao }) => {
          const movimento = acao === "Configuração salva" ? (ativo ? "Ativacao" : "Desativacao") : acao;
          return auditarIntegracao({
            acao: movimento, sucesso, integracao: key, descricao: movimento, dadosNovos: { ativo, operacao },
          });
        },
      });
      await submit({ ativo });
    } finally {
      salvandoRef.current = false;
      setSalvandoKey(null);
    }
  };

  const isAtivo = (key) => cfgIntegracoes?.[key] === true;

  const abrirConfiguracao = async (integracao) => {
    if (!chaveIntegracoes) {
      toast({ title: "Selecione um grupo ou empresa", variant: "destructive" });
      await auditarIntegracao({
        acao: "Bloqueio sem contexto",
        descricao: "Tentativa de abrir configuracao de integracao sem grupo ou empresa.",
        integracao: integracao.key || integracao.nome,
        sucesso: false,
      });
      return;
    }
    if (!podeVisualizarIntegracoes) {
      toast({ title: "Acesso negado", description: "Seu perfil não permite visualizar integrações.", variant: "destructive" });
      await auditarIntegracao({
        acao: "Bloqueio por permissão",
        descricao: "Tentativa de abrir configuracao de integracao sem permissão.",
        integracao: integracao.key || integracao.nome,
        sucesso: false,
      });
      return;
    }
    if (integracao.cmp) {
      await auditarIntegracao({
        acao: "Abrir Configuracao",
        descricao: `Abertura de configuracao de integracao: ${integracao.nome}`,
        integracao: integracao.key || integracao.nome,
      });
      const configKey = integracao.key;
      const needsSaveHandler = configKey === "integracao_boletos" || configKey === "integracao_whatsapp";
      const configProps = needsSaveHandler ? await bindSave({
        key: configKey, expectedGroupId: grupoAtivoId, expectedEmpresaId: empresaId,
        onAudit: ({ acao, sucesso, operacao }) => auditarIntegracao({
          acao, sucesso, integracao: configKey, descricao: acao, dadosNovos: { operacao },
        }),
      }).load() : {};
      if (!configProps) return;
      openWindow(
        integracao.cmp,
        {
          windowMode: true,
          ...configProps,
          empresaId: empresaId,
          groupId: grupoAtivoId || null,
          scope,
        },
        integracao.win || { title: "Configuração", width: 1000, height: 700 }
      );
    } else {
      toast({
        title: "Configuração indisponível",
        description: "Esta integração ainda não possui tela de configuração.",
      });
    }
  };

  const integracoesDisponiveis = [
    {
      nome: "NF-e / SEFAZ",
      tipo: "Fiscal",
      status: "Inativo",
      icon: FileText,
      cor: "text-blue-600",
      descricao: "Emissao e validacao de NF-e",
      key: "integracao_nfe",
      cmp: ConfiguracaoNFeForm,
      win: { title: "Configuração NF-e", width: 1100, height: 700 },
    },
    {
      nome: "Boletos & Pagamentos",
      tipo: "Financeiro",
      status: "Inativo",
      icon: CreditCard,
      cor: "text-green-600",
      descricao: "Geracao de boletos e links de pagamento",
      key: "integracao_boletos",
      cmp: ConfiguracaoBoletosForm,
      win: { title: "Configuração de Boletos", width: 1000, height: 700 },
    },
    {
      nome: "WhatsApp Business",
      tipo: "Comunicacao",
      status: "Inativo",
      icon: MessageCircle,
      cor: "text-green-600",
      descricao: "Chatbot e notificacoes automaticas",
      key: "integracao_whatsapp",
      cmp: ConfiguracaoWhatsAppForm,
      win: { title: "Configuração WhatsApp Business", width: 900, height: 680 },
    },
    {
      nome: "Marketplaces",
      tipo: "E-commerce",
      status: marketplaces.isError ? "Indisponível" : !marketplaces.isSuccess ? "Consultando…" : marketplaces.data > 0 ? "Configurado" : "Inativo",
      icon: ShoppingCart,
      cor: "text-purple-600",
      descricao: "Mercado Livre, Shopee, Amazon",
      key: "integracao_marketplaces",
      cmp: SincronizacaoMarketplaces,
      win: { title: "Sincronização de Marketplaces", width: 1200, height: 720 },
    },
    {
      nome: "Bancos (Open Banking)",
      tipo: "Financeiro",
      status: "Em Desenvolvimento",
      icon: TrendingUp,
      cor: "text-indigo-600",
      descricao: "Conciliacao automatica de extratos",
      key: "integracao_bancos",
      cmp: BancosOpenBankingWIP,
      win: { title: "Bancos (Open Banking)", width: 900, height: 600 },
    },
  ];

  const getBadgeLabel = (integracao) => {
    const value = integracao.key ? cfgIntegracoes?.[integracao.key] : null;
    return typeof value === "boolean" ? (value ? "Ativo" : "Inativo") : integracao.status;
  };
  const getStatusIcon = (status) => {
    if (status === "Ativo" || status === "Configurado") return <CheckCircle className="w-5 h-5 text-green-600" aria-hidden />;
    if (status === "Inativo") return <XCircle className="w-5 h-5 text-red-600" aria-hidden />;
    return status === "Consultando…" ? <Loader2 className="w-5 h-5 text-yellow-600 animate-spin" aria-hidden /> : null;
  };
  const getBadgeClass = (status) => {
    if (status === "Ativo" || status === "Configurado") return "bg-green-100 text-green-800";
    if (status === "Inativo") return "bg-red-100 text-red-800";
    return "bg-yellow-100 text-yellow-800";
  };

  if (contextLoading || permissionsLoading) return <p role="status">Carregando contexto das integrações…</p>;
  if (!podeConsultar) return <p role="status">Selecione um grupo ou empresa com acesso às integrações.</p>;
  if (integracoes.isError) {
    return (
      <div className="space-y-2">
        <p role="alert">Não foi possível consultar o estado das integrações.</p>
        <Button type="button" disabled={integracoes.isFetching} onClick={() => { void integracoes.refetch(); }}>
          Tentar novamente
        </Button>
      </div>
    );
  }
  if (!integracoes.isSuccess) return <p role="status">Consultando o estado das integrações…</p>;

  return (
    <div className="w-full h-full space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Central de Integracoes</h2>
        <p className="text-sm text-slate-600 mt-1">Gerencie todas as integracoes do sistema no {scopeLabel}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {integracoesDisponiveis.map((integracao) => {
          const Icon = integracao.icon;
          const ativo = integracao.key ? isAtivo(integracao.key) : false;
          const salvando = salvandoKey === integracao.key;
          const status = getBadgeLabel(integracao);

          return (
            <Card key={integracao.key || integracao.nome} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg bg-slate-100 ${integracao.cor}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{integracao.nome}</CardTitle>
                      <p className="text-xs text-slate-500 mt-1">{integracao.tipo}</p>
                    </div>
                  </div>

                  {getStatusIcon(status)}
                </div>
              </CardHeader>

              <CardContent>
                <p className="text-sm text-slate-600 mb-3">{integracao.descricao}</p>

                <div className="flex items-center gap-2">
                  <Badge className={getBadgeClass(status)}>
                    {status}
                  </Badge>

                  {integracao.key && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setAtivo(integracao.key, !ativo)}
                      disabled={integracoes.isFetching || Boolean(salvandoKey) || (cfgIntegracoes ? !podeEditarIntegracoes : !podeCriarIntegracoes)}
                      data-action={`Integracoes.${integracao.key}.toggle`}
                      data-permission={cfgIntegracoes ? "Sistema.Integracoes.editar" : "Sistema.Integracoes.criar"}
                      data-context-required="group-or-company"
                      data-sensitive="true"
                    >
                      {salvando ? "Salvando..." : ativo ? "Desativar" : "Ativar"}
                    </Button>
                  )}

                  <Button
                    size="sm"
                    variant="outline"
                    className="ml-auto"
                    disabled={!contextoValido || !podeVisualizarIntegracoes}
                    data-action={`Integracoes.${integracao.key || integracao.nome}.configurar`}
                    data-permission="Sistema.Integracoes.visualizar"
                    data-context-required="group-or-company"
                    data-sensitive="true"
                    onClick={() => abrirConfiguracao(integracao)}
                  >
                    <Link2 className="w-3 h-3 mr-1" />
                    Configurar
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <TrendingUp className="w-5 h-5 text-blue-600 mt-0.5" />
            <div>
              <p className="font-semibold text-blue-900">Hub de Integracoes Futuro</p>
              <p className="text-sm text-blue-700 mt-1">
                Em breve: Open Banking, ERPs externos, CRMs, automacoes avancadas e muito mais!
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
