import React, { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Truck,
  MapPin,
  CheckCircle2,
  Clock,
  Package,
  Search,
  Eye,
  Image,
  Download,
  AlertCircle,
  AlertTriangle,
  Navigation,
  Bell,
  BarChart3,
  Route,
  Zap,
  MessageCircle,
  Camera,
  FileText
} from "lucide-react";
import { toast } from "sonner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import DashboardLogisticaInteligente from "../logistica/DashboardLogisticaInteligente";
import NotificadorAutomaticoEntrega from "../logistica/NotificadorAutomaticoEntrega";
import MapaRoteirizacaoIA from "../logistica/MapaRoteirizacaoIA";
import TimelineEntregaVisual from "../logistica/TimelineEntregaVisual";
import IAPrevisaoEntrega from "../logistica/IAPrevisaoEntrega";
import ComprovanteEntregaDigital from "../logistica/ComprovanteEntregaDigital";
import RegistroOcorrenciaLogistica from "../logistica/RegistroOcorrenciaLogistica";
import IntegracaoRomaneio from "../logistica/IntegracaoRomaneio";
import PainelMetricasRealtime from "../logistica/PainelMetricasRealtime";
import { useWindow } from "@/components/lib/useWindow";
import { usePermissoesLogistica } from "../logistica/ControleAcessoLogistica";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { useUser } from "@/components/lib/UserContext";
import { saoPauloCivilToday } from "./centralEntregasResumo";

const PEDIDO_ENTREGA_STATUS_ATIVOS = [
  'Aprovado',
  'Pronto para Faturar',
  'Faturado',
  'Em Expedição',
  'Em Trânsito',
];

export function extractPedidoEntregaDataCivil(pedido, entrega = null) {
  const raw = entrega
    ? entrega.data_entrega_solicitada || entrega.data_solicitada
    : pedido?.data_entrega_solicitada;
  if (!raw) return null;
  const str = String(raw).trim();
  const civilMatch = /^(\d{4}-\d{2}-\d{2})$/.exec(str);
  if (civilMatch) return civilMatch[1];
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return null;
  return saoPauloCivilToday(parsed);
}

export function resolveEntregasCandidatas(pedido, entregas = [], dataSolicitada = "", empresaId = null) {
  if (!pedido?.id) return [];
  const linked = (Array.isArray(entregas) ? entregas : []).filter((e) => {
    if (!e?.id || e.pedido_id !== pedido.id) return false;
    if (pedido.empresa_id && e.empresa_id !== pedido.empresa_id) return false;
    if (empresaId && e.empresa_id !== empresaId) return false;
    return true;
  });
  if (dataSolicitada) {
    return linked.filter((e) => extractPedidoEntregaDataCivil(pedido, e) === dataSolicitada);
  }
  return linked;
}

export function resolveEntregaDoDia(pedido, entregas = [], dataSolicitada = "", empresaId = null) {
  const candidatas = resolveEntregasCandidatas(pedido, entregas, dataSolicitada, empresaId);
  return candidatas.length === 1 ? candidatas[0] : null;
}

export function filterPedidosEntregaPorDia({
  pedidos = [],
  entregas = [],
  empresaId = null,
  dataSolicitada = "",
} = {}) {
  const entregasByPedido = new Map();
  (Array.isArray(entregas) ? entregas : []).forEach((e) => {
    if (!e?.pedido_id) return;
    if (empresaId && e.empresa_id !== empresaId) return;
    const list = entregasByPedido.get(e.pedido_id);
    if (list) list.push(e);
    else entregasByPedido.set(e.pedido_id, [e]);
  });
  return (Array.isArray(pedidos) ? pedidos : []).filter((p) => {
    if (!p) return false;
    if (p.tipo_frete !== 'CIF' && p.tipo_frete !== 'FOB') return false;
    if (!PEDIDO_ENTREGA_STATUS_ATIVOS.includes(p.status)) return false;
    if (empresaId && p.empresa_id && p.empresa_id !== empresaId) return false;
    if (empresaId && !p.empresa_id) return false;
    if (dataSolicitada) {
      const linked = entregasByPedido.get(p.id) || [];
      if (linked.length > 0) {
        return linked.some((e) => extractPedidoEntregaDataCivil(p, e) === dataSolicitada);
      }
      return extractPedidoEntregaDataCivil(p, null) === dataSolicitada;
    }
    return true;
  });
}

/**
 * 🚚 PEDIDOS PARA ENTREGA V21.5
 * Gestão de pedidos aprovados que precisam ser entregues
 * - Agrupamento por região de atendimento
 * - Rastreamento de status de entrega
 * - Upload/visualização de canhoto e fotos
 * - Integração com Expedição
 */
/**
 * @typedef {Record<string, unknown> & {id: string, numero_pedido?: string, empresa_id?: string, group_id?: string, grupo_id?: string, historico_status?: unknown[]}} PedidoStatusSnapshot
 * @typedef {Record<string, unknown> & {id?: string, pedido_id?: string, empresa_id?: string, group_id?: string, grupo_id?: string, historico_status?: unknown[], comprovante_entrega?: {nome_recebedor?: string}}} EntregaStatusSnapshot
 * @typedef {{novoStatus: string, motivo?: string, entrega?: EntregaStatusSnapshot} & ({pedido: PedidoStatusSnapshot, pedidoId?: string} | {pedido?: PedidoStatusSnapshot, pedidoId: string})} AtualizarStatusEntregaCommand
 */
export default function PedidosEntregaTab({ windowMode = false, empresaId = null, groupId = null, dataSolicitada = "" }) {
  const [busca, setBusca] = useState("");
  const [regiaoFiltro, setRegiaoFiltro] = useState("todas");
  const [statusFiltro, setStatusFiltro] = useState("todos");
  const [dataFiltro, setDataFiltro] = useState(dataSolicitada || "");
  const [detalhesOpen, setDetalhesOpen] = useState(false);
  const [entregaSelecionada, setEntregaSelecionada] = useState(null);
  const [notificadorOpen, setNotificadorOpen] = useState(false);
  const [comprovanteOpen, setComprovanteOpen] = useState(false);
  const [ocorrenciaOpen, setOcorrenciaOpen] = useState(false);
  const [romaneioOpen, setRomaneioOpen] = useState(false);

  useEffect(() => {
    setDataFiltro(dataSolicitada || "");
  }, [dataSolicitada]);

  const queryClient = useQueryClient();
  const { openWindow } = useWindow();
  const permissoes = usePermissoesLogistica();
  const { user } = useUser();
  const { empresaAtual, grupoAtual, filterInContext, updateInContext, createInContext } = useContextoVisual();
  const { hasPermission } = usePermissions();

  const empresaDaSessao = empresaAtual?.id || null;
  const grupoDaSessao = grupoAtual?.id || empresaAtual?.group_id || null;
  const effectiveEmpresaId = empresaId || empresaDaSessao;
  const effectiveGroupId = groupId || grupoDaSessao;
  const contextoDivergente = Boolean(
    (empresaId && empresaDaSessao && empresaId !== empresaDaSessao) ||
    (groupId && grupoDaSessao && groupId !== grupoDaSessao),
  );
  useEffect(() => {
    setEntregaSelecionada(null);
    setDetalhesOpen(false);
    setNotificadorOpen(false);
    setComprovanteOpen(false);
    setOcorrenciaOpen(false);
  }, [effectiveGroupId, effectiveEmpresaId, grupoDaSessao, empresaDaSessao, dataFiltro, user?.id]);

  const contextoValido = !contextoDivergente && Boolean(effectiveGroupId || effectiveEmpresaId);
  const canView = hasPermission("Comercial", "Pedido", "visualizar") || hasPermission("Expedicao", "Entregas", "visualizar") || hasPermission("Expedicao", "Painel Logistico", "visualizar");
  const canEdit = hasPermission("Comercial", "Pedido", "editar") || hasPermission("Expedicao", "Entregas", "editar") || hasPermission("Expedicao", "Entrega", "editar");
  const canEntregar = hasPermission("Expedicao", "Entrega", "entregar") || hasPermission("Expedicao", "Entregas", "entregar") || hasPermission("Expedicao", "Entrega", "confirmar");
  const canStockMove = hasPermission("Estoque", "Movimentacoes", "criar") || hasPermission("Estoque", "Produto", "editar");
  const canNotify = hasPermission("Expedicao", "Entrega", "notificar") || hasPermission("Expedicao", "Entregas", "editar") || canEdit;
  const canCreateRomaneio = permissoes.podeCriarRomaneio && (hasPermission("Expedicao", "Romaneio", "criar") || hasPermission("Expedicao", "Entregas", "editar") || canEdit);
  const canRoute = hasPermission("Expedicao", "Roteirizacao", "executar") || hasPermission("Expedicao", "Painel Logistico", "editar") || canEdit;
  const canRegisterProof = permissoes.podeConfirmarEntrega && (canEntregar || canEdit);
  const canRegisterOccurrence = permissoes.podeRegistrarOcorrencia && (hasPermission("Expedicao", "Ocorrencias", "criar") || hasPermission("Expedicao", "Entrega", "ocorrencia") || canEdit);
  const sanitizeText = (value) => String(value || "").replace(/[<>]/g, "").replace(/javascript:/gi, "").trim();
  const isSafeExternalUrl = (value) => /^https?:\/\//i.test(String(value || ""));
  const withContextData = (payload = {}) => ({
    ...payload,
    group_id: payload.group_id || effectiveGroupId,
    grupo_id: payload.grupo_id || payload.group_id || effectiveGroupId,
    empresa_id: payload.empresa_id || effectiveEmpresaId,
  });

  /** @param {{acao: string, sucesso?: boolean, motivo?: string | null, detalhes?: Record<string, unknown>,
   * dadosAnteriores?: unknown, dadosNovos?: unknown, registroId?: string | number | null}} options */
  const auditEntrega = async ({ acao, sucesso = true, motivo = null, detalhes = {}, dadosAnteriores = null, dadosNovos = null, registroId = null }) => {
    try {
      await createInContext("AuditLog", {
        usuario: user?.full_name || user?.email || "Usuario",
        usuario_id: user?.id,
        acao,
        modulo: "Comercial",
        entidade: "PedidoEntrega",
        registro_id: registroId,
        tipo_auditoria: sucesso ? "operacional" : "seguranca",
        empresa_id: effectiveEmpresaId,
        group_id: effectiveGroupId,
        grupo_id: effectiveGroupId,
        sucesso,
        resultado: sucesso ? "sucesso" : "bloqueado",
        motivo,
        detalhes: {
          origem: "PedidosEntregaTab",
          pedido_id: detalhes?.pedido_id || registroId,
          entrega_id: detalhes?.entrega_id || null,
          ...detalhes
        },
        dados_anteriores: dadosAnteriores,
        dados_novos: dadosNovos,
        data_hora: new Date().toISOString()
      });
    } catch (error) {
      console.warn("Falha ao auditar pedidos para entrega", error);
    }
  };

  const { data: pedidos = [] } = useQuery({
    queryKey: ["pedidos-entrega", effectiveGroupId, effectiveEmpresaId],
    queryFn: () => filterInContext("Pedido", {}, "-created_date", 1000),
    enabled: contextoValido && canView,
  });

  const { data: entregas = [] } = useQuery({
    queryKey: ["entregas-comercial", effectiveGroupId, effectiveEmpresaId],
    queryFn: () => filterInContext("Entrega", {}, "-created_date", 1000),
    enabled: contextoValido && canView,
  });

  const { data: regioes = [] } = useQuery({
    queryKey: ["regioes-entrega", effectiveGroupId, effectiveEmpresaId],
    queryFn: () => filterInContext("RegiaoAtendimento", {}, "nome", 300),
    enabled: contextoValido && canView,
  });

  // Filtrar pedidos para entrega (tipo_frete = CIF ou FOB, status = Aprovado ou posterior)
  const abrirPainelLogistica = async (Component, config, acao, permitido = canView, sensivel = false) => {
    if (!contextoValido || !permitido) {
      await auditEntrega({ acao: `${acao}.bloqueado`, sucesso: false, motivo: !contextoValido ? "contexto_obrigatorio" : "permissao_negada", detalhes: { tela: config?.title } });
      toast.error("Contexto e permissao sao obrigatorios para esta acao.");
      return;
    }
    if (sensivel && !window.confirm("Confirmar abertura desta acao logistica sensivel?")) {
      await auditEntrega({ acao: `${acao}.cancelado`, sucesso: false, motivo: "confirmacao_cancelada", detalhes: { tela: config?.title } });
      return;
    }
    await auditEntrega({ acao, detalhes: { tela: config?.title } });
    openWindow(Component, { windowMode: true, contextoValido, empresaId: effectiveEmpresaId, groupId: effectiveGroupId }, config);
  };

  const abrirDialogEntrega = async (tipo, pedido, entrega, permitido = true) => {
    if (!contextoValido || !permitido) {
      await auditEntrega({ acao: `PedidoEntrega.${tipo}_bloqueado`, sucesso: false, motivo: !contextoValido ? "contexto_obrigatorio" : "permissao_negada", detalhes: { pedido_id: pedido?.id }, registroId: pedido?.id });
      toast.error("Contexto e permissao sao obrigatorios para esta acao.");
      return;
    }
    setEntregaSelecionada({ pedido, entrega });
    if (tipo === "notificar") setNotificadorOpen(true);
    if (tipo === "comprovante") setComprovanteOpen(true);
    if (tipo === "ocorrencia") setOcorrenciaOpen(true);
    await auditEntrega({ acao: `PedidoEntrega.${tipo}_abrir`, detalhes: { pedido_id: pedido?.id, entrega_id: entrega?.id }, registroId: pedido?.id });
  };

  const abrirRomaneio = async () => {
    if (!contextoValido || !canCreateRomaneio) {
      await auditEntrega({ acao: "PedidoEntrega.romaneio_bloqueado", sucesso: false, motivo: !contextoValido ? "contexto_obrigatorio" : "permissao_negada", detalhes: { pedidos: pedidosFiltrados.length } });
      toast.error("Contexto e permissao sao obrigatorios para criar romaneio.");
      return;
    }
    if (!window.confirm("Confirmar criacao de romaneio com os pedidos filtrados?")) {
      await auditEntrega({ acao: "PedidoEntrega.romaneio_cancelado", sucesso: false, motivo: "confirmacao_cancelada", detalhes: { pedidos: pedidosFiltrados.length } });
      return;
    }
    await auditEntrega({ acao: "PedidoEntrega.romaneio_abrir", detalhes: { pedidos: pedidosFiltrados.length } });
    setRomaneioOpen(true);
  };

  const pedidosParaEntrega = useMemo(() => {
    return filterPedidosEntregaPorDia({
      pedidos,
      entregas,
      empresaId: effectiveEmpresaId,
      dataSolicitada: dataFiltro,
    });
  }, [pedidos, entregas, effectiveEmpresaId, dataFiltro]);

  // Agrupar por região
  const pedidosPorRegiao = useMemo(() => {
    const grupos = {};
    
    pedidosParaEntrega.forEach(pedido => {
      const regiao = pedido.endereco_entrega_principal?.cidade || 'Sem Região';
      if (!grupos[regiao]) {
        grupos[regiao] = [];
      }
      grupos[regiao].push(pedido);
    });
    
    return grupos;
  }, [pedidosParaEntrega]);

  // Aplicar filtros
  const pedidosFiltrados = useMemo(() => {
    let resultado = pedidosParaEntrega;
    
    if (busca) {
      resultado = resultado.filter(p =>
        sanitizeText(p.numero_pedido).toLowerCase().includes(busca.toLowerCase()) ||
        sanitizeText(p.cliente_nome).toLowerCase().includes(busca.toLowerCase())
      );
    }
    
    if (statusFiltro !== "todos") {
      resultado = resultado.filter(p => p.status === statusFiltro);
    }
    
    if (regiaoFiltro !== "todas") {
      resultado = resultado.filter(p => 
        (p.endereco_entrega_principal?.cidade || 'Sem Região') === regiaoFiltro
      );
    }
    
    return resultado;
  }, [pedidosParaEntrega, busca, statusFiltro, regiaoFiltro]);

  const atualizarStatusMutation = useMutation({
    mutationFn: async (/** @type {AtualizarStatusEntregaCommand} */ { pedido, pedidoId, entrega, novoStatus, motivo }) => {
      const pedidoAlvo = pedidos.find(p => p.id === (pedidoId || pedido?.id));
      if (!pedidoAlvo || (effectiveEmpresaId && pedidoAlvo.empresa_id !== effectiveEmpresaId)) {
        throw new Error("Pedido indisponível no contexto atual.");
      }
      const candidatas = resolveEntregasCandidatas(pedidoAlvo, entregas, dataFiltro, effectiveEmpresaId);
      if (!entrega?.id && candidatas.length > 1) {
        await auditEntrega({ acao: "PedidoEntrega.alvo_ambiguo", sucesso: false, motivo: "alvo_ambiguo", detalhes: { pedido_id: pedidoAlvo.id, entregas: candidatas.length, novoStatus }, registroId: pedidoAlvo.id });
        throw new Error("Selecione a entrega antes de atualizar.");
      }
      const entregaAlvo = entrega?.id
        ? candidatas.find(item => item.id === entrega.id)
        : candidatas.length === 1 ? candidatas[0] : null;
      if ((entrega?.id || dataFiltro || entregas.some(item => item.pedido_id === pedidoAlvo.id)) && !entregaAlvo) {
        throw new Error("Selecione uma entrega válida para o pedido, a empresa e o dia atuais.");
      }
      if (!contextoValido || !(canEdit || canEntregar)) {
        await auditEntrega({ acao: "PedidoEntrega.status_bloqueado", sucesso: false, motivo: !contextoValido ? "contexto_obrigatorio" : "permissao_negada", detalhes: { pedido_id: pedidoAlvo.id, novoStatus }, registroId: pedidoAlvo.id });
        throw new Error("Contexto e permissao sao obrigatorios para alterar status.");
      }
      if (String(novoStatus || '').toLowerCase().includes('entregue')) {
        if (!canEntregar && !canRegisterProof) {
          throw new Error("Sem permissao para confirmar entrega.");
        }
        const prova = entregaAlvo?.comprovante_entrega || {};
        if (!String(prova.nome_recebedor || '').trim()) {
          throw new Error("Registre o comprovante (recebedor) antes de marcar como Entregue.");
        }
      }
      if (!window.confirm(`Confirma alterar o status do pedido para ${novoStatus}?`)) {
        await auditEntrega({ acao: "PedidoEntrega.status_cancelado", sucesso: false, motivo: "confirmacao_cancelada", detalhes: { pedido_id: pedidoAlvo.id, novoStatus }, registroId: pedidoAlvo.id });
        throw new Error("Alteracao cancelada pelo usuario.");
      }
      let entregaAtualizada = null;
      if (entregaAlvo?.id) {
        entregaAtualizada = await updateInContext("Entrega", entregaAlvo.id, withContextData({
          status: novoStatus,
          group_id: entregaAlvo.group_id || pedidoAlvo.group_id || effectiveGroupId,
          grupo_id: entregaAlvo.grupo_id || entregaAlvo.group_id || pedidoAlvo.group_id || effectiveGroupId,
          empresa_id: entregaAlvo.empresa_id || pedidoAlvo.empresa_id || effectiveEmpresaId,
          historico_status: [...(entregaAlvo.historico_status || []), { status: novoStatus, data_hora: new Date().toISOString(), usuario: user?.full_name || user?.email || "Sistema", usuario_id: user?.id, observacao: motivo || `Status sincronizado com pedido ${pedidoAlvo.numero_pedido}.` }]
        }));
      } else if (String(novoStatus || '').toLowerCase().includes('entregue')) {
        throw new Error("Crie a entrega e registre o comprovante antes de marcar o pedido como Entregue.");
      }
      const pedidoAtualizado = await updateInContext("Pedido", pedidoAlvo.id, withContextData({
        status: novoStatus,
        group_id: pedidoAlvo.group_id || effectiveGroupId,
        grupo_id: pedidoAlvo.grupo_id || pedidoAlvo.group_id || effectiveGroupId,
        empresa_id: pedidoAlvo.empresa_id || effectiveEmpresaId,
        historico_status: [...(pedidoAlvo.historico_status || []), { status: novoStatus, data_hora: new Date().toISOString(), usuario: user?.full_name || user?.email || "Sistema", usuario_id: user?.id, observacao: motivo || `Status alterado para ${novoStatus}.` }]
      }));
      await auditEntrega({ acao: "PedidoEntrega.alterar_status", detalhes: { pedido_id: pedidoAlvo.id, entrega_id: entregaAlvo?.id, novoStatus }, dadosAnteriores: { pedido: pedidoAlvo, entrega: entregaAlvo }, dadosNovos: { pedido: pedidoAtualizado, entrega: entregaAtualizada }, registroId: pedidoAlvo.id });
      return { pedidoAtualizado, entregaAtualizada };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pedidos-entrega"] });
      queryClient.invalidateQueries({ queryKey: ["entregas-comercial"] });
      queryClient.invalidateQueries({ queryKey: ['pedidos'] });
      queryClient.invalidateQueries({ queryKey: ['entregas'] });
      toast.success("Status atualizado.");
    },
    onError: (error) => {
      if (error?.message !== "Alteracao cancelada pelo usuario.") toast.error(error?.message || "Erro ao atualizar status.");
    }
  });

  const handleVerDetalhes = (pedido) => {
    const candidatas = resolveEntregasCandidatas(pedido, entregas, dataFiltro, effectiveEmpresaId);
    const entrega = candidatas.length === 1 ? candidatas[0] : null;
    setEntregaSelecionada({ pedido, entrega, candidatas });
    setDetalhesOpen(true);
  };

  const containerClass = windowMode ? "w-full h-full flex flex-col overflow-auto" : "w-full h-full space-y-6";

  if (!contextoValido || !canView) {
    return (
      <div className={containerClass} data-permission="Expedicao.Entregas.visualizar" data-context-required="true">
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="p-4 text-sm text-yellow-800">
            Selecione um contexto grupo/empresa e confirme permissao para visualizar pedidos para entrega.
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className={containerClass}>
      <div className={windowMode ? "p-6 space-y-6 flex-1" : "space-y-6"}>
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Truck className="w-7 h-7 text-blue-600" />
            Logística de Entrega
          </h2>
          <p className="text-slate-600 text-sm">Pedidos aprovados aguardando entrega</p>
        </div>
        
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => abrirPainelLogistica(PainelMetricasRealtime, { title: 'Metricas em Tempo Real', width: 1100, height: 650 }, "PedidoEntrega.metricas_abrir", canView)}
            variant="outline"
            className="border-green-300 text-green-700 hover:bg-green-50"
          >
            <Zap className="w-4 h-4 mr-2" />
            Tempo Real
          </Button>

          <Button
            onClick={() => abrirPainelLogistica(DashboardLogisticaInteligente, { title: 'Dashboard Logistica IA', width: 1200, height: 700 }, "PedidoEntrega.analytics_abrir", canView)}
            variant="outline"
            className="border-blue-300 text-blue-700 hover:bg-blue-50"
          >
            <BarChart3 className="w-4 h-4 mr-2" />
            Analytics IA
          </Button>
          
          <Button
            onClick={() => abrirPainelLogistica(MapaRoteirizacaoIA, { title: 'Roteirizacao Inteligente', width: 1000, height: 700 }, "PedidoEntrega.roteirizacao_abrir", canRoute, true)}
            className="bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700"
          >
            <Route className="w-4 h-4 mr-2" />
            🤖 Otimizar Rotas
          </Button>

          {permissoes.podeCriarRomaneio && (
            <Button
              onClick={abrirRomaneio}
              className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
            >
              <FileText className="w-4 h-4 mr-2" />
              Criar Romaneio
            </Button>
          )}
        </div>
      </div>

      {/* Estatísticas por Região */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card className="border-0 shadow-md">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-600">Total para Entrega</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">{pedidosParaEntrega.length}</div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-600">Em Expedição</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-orange-600">
              {pedidosParaEntrega.filter(p => p.status === 'Em Expedição').length}
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-600">Em Trânsito</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-sky-600">
              {pedidosParaEntrega.filter(p => p.status === 'Em Trânsito').length}
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-600">Regiões Atendidas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">
              {Object.keys(pedidosPorRegiao).length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <Card className="border-0 shadow-md">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                value={busca}
                onChange={(e) => setBusca(sanitizeText(e.target.value))}
                placeholder="Buscar por pedido ou cliente..."
                className="pl-10"
              />
            </div>

            <div className="flex items-center gap-2">
              <Input
                type="date"
                value={dataFiltro}
                onChange={(e) => setDataFiltro(e.target.value)}
                aria-label="Filtrar entregas por data solicitada"
                data-testid="pedidos-entrega-data-filtro"
              />
              {dataFiltro && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setDataFiltro("")}
                  data-action="pedidos-entrega-limpar-data"
                >
                  Todas
                </Button>
              )}
            </div>

            <Select value={regiaoFiltro} onValueChange={setRegiaoFiltro}>
              <SelectTrigger>
                <SelectValue placeholder="Todas as regiões" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas as Regiões</SelectItem>
                {Object.keys(pedidosPorRegiao).map(regiao => (
                  <SelectItem key={regiao} value={regiao}>
                    {regiao} ({pedidosPorRegiao[regiao].length})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={statusFiltro} onValueChange={setStatusFiltro}>
              <SelectTrigger>
                <SelectValue placeholder="Todos os status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os Status</SelectItem>
                <SelectItem value="Aprovado">Aprovado</SelectItem>
                <SelectItem value="Pronto para Faturar">Pronto para Faturar</SelectItem>
                <SelectItem value="Faturado">Faturado</SelectItem>
                <SelectItem value="Em Expedição">Em Expedição</SelectItem>
                <SelectItem value="Em Trânsito">Em Trânsito</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Agrupamento por Região */}
      <Tabs defaultValue={Object.keys(pedidosPorRegiao)[0] || "geral"} className="w-full">
        <TabsList className="bg-white border shadow-sm flex-wrap">
          <TabsTrigger value="geral">
            📋 Visão Geral ({pedidosFiltrados.length})
          </TabsTrigger>
          {Object.keys(pedidosPorRegiao).slice(0, 5).map(regiao => (
            <TabsTrigger key={regiao} value={regiao}>
              📍 {regiao} ({pedidosPorRegiao[regiao].length})
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="geral" className="mt-4">
          <Card className="border-0 shadow-md">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead>Pedido</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Região</TableHead>
                    <TableHead>Valor</TableHead>
                    <TableHead>Previsão</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pedidosFiltrados.map(pedido => {
                    const regiao = pedido.endereco_entrega_principal?.cidade || 'Sem Região';
                    const entrega = resolveEntregaDoDia(pedido, entregas, dataFiltro, effectiveEmpresaId);
                    
                    return (
                      <TableRow key={pedido.id} className="hover:bg-slate-50">
                        <TableCell className="font-semibold">{pedido.numero_pedido}</TableCell>
                        <TableCell>{pedido.cliente_nome}</TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            <MapPin className="w-3 h-3 mr-1" />
                            {regiao}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-bold">
                          R$ {(pedido.valor_total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </TableCell>
                        <TableCell className="text-sm">
                          {pedido.data_prevista_entrega ? 
                            new Date(pedido.data_prevista_entrega).toLocaleDateString('pt-BR') : 
                            '-'
                          }
                        </TableCell>
                        <TableCell>
                          <Badge className={
                            pedido.status === 'Entregue' ? 'bg-green-600' :
                            pedido.status === 'Em Trânsito' ? 'bg-purple-600' :
                            pedido.status === 'Em Expedição' ? 'bg-orange-600' :
                            pedido.status === 'Faturado' ? 'bg-blue-600' :
                            pedido.status === 'Pronto para Faturar' ? 'bg-indigo-600' :
                            'bg-slate-600'
                          }>
                            {pedido.status === 'Entregue' ? '✅ Entregue' : pedido.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleVerDetalhes(pedido)}
                            >
                              <Eye className="w-4 h-4 mr-1" />
                              Ver
                            </Button>
                            
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => abrirDialogEntrega("notificar", pedido, entrega, canNotify)}
                              className="border-green-300 text-green-700 hover:bg-green-50"
                            >
                              <Bell className="w-4 h-4 mr-1" />
                              Notificar
                            </Button>

                            {pedido.status === 'Em Trânsito' && canRegisterProof && (
                              <Button
                                size="sm"
                                onClick={() => abrirDialogEntrega("comprovante", pedido, entrega, canRegisterProof)}
                                className="bg-green-600 hover:bg-green-700 text-white"
                              >
                                <CheckCircle2 className="w-4 h-4 mr-1" />
                                Confirmar
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              {pedidosFiltrados.length === 0 && (
                <div className="text-center py-12 text-slate-500">
                  <Truck className="w-16 h-16 mx-auto mb-4 opacity-30" />
                  <p>Nenhum pedido para entrega encontrado</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tabs por Região */}
        {Object.keys(pedidosPorRegiao).slice(0, 5).map(regiao => (
          <TabsContent key={regiao} value={regiao} className="mt-4">
            <Card className="border-0 shadow-md">
              <CardHeader className="bg-blue-50 border-b">
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-blue-600" />
                  Região: {regiao}
                </CardTitle>
                <p className="text-sm text-slate-600">
                  {pedidosPorRegiao[regiao].length} pedido(s) nesta região
                </p>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50">
                      <TableHead>Pedido</TableHead>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Endereço</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pedidosPorRegiao[regiao].map(pedido => (
                      <TableRow key={pedido.id} className="hover:bg-slate-50">
                        <TableCell className="font-semibold">{pedido.numero_pedido}</TableCell>
                        <TableCell>{pedido.cliente_nome}</TableCell>
                        <TableCell className="text-sm">
                          {pedido.endereco_entrega_principal?.logradouro}, {pedido.endereco_entrega_principal?.numero}
                          {pedido.endereco_entrega_principal?.mapa_url && isSafeExternalUrl(pedido.endereco_entrega_principal.mapa_url) && (
                            <a 
                              href={isSafeExternalUrl(pedido.endereco_entrega_principal.mapa_url) ? pedido.endereco_entrega_principal.mapa_url : "#"}
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="ml-2 text-blue-600 hover:underline inline-flex items-center"
                            >
                              <Navigation className="w-3 h-3 mr-1" />
                              Maps
                            </a>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge className={
                            pedido.status === 'Entregue' ? 'bg-green-600' :
                            pedido.status === 'Em Trânsito' ? 'bg-sky-600' :
                            pedido.status === 'Em Expedição' ? 'bg-orange-600' :
                            'bg-blue-600'
                          }>
                            {pedido.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => handleVerDetalhes(pedido)}
                            >
                              <Eye className="w-4 h-4 mr-1" />
                              Detalhes
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>

      {/* Dialog de Notificação */}
      <Dialog open={notificadorOpen} onOpenChange={setNotificadorOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-auto">
          {entregaSelecionada && (
            <NotificadorAutomaticoEntrega
              pedido={entregaSelecionada.pedido}
              entrega={entregaSelecionada.entrega}
              onClose={() => setNotificadorOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog de Comprovante */}
      <Dialog open={comprovanteOpen} onOpenChange={setComprovanteOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-auto">
          {entregaSelecionada && (
            <ComprovanteEntregaDigital
              pedido={entregaSelecionada.pedido}
              entrega={entregaSelecionada.entrega}
              onSuccess={() => {
                setComprovanteOpen(false);
                setDetalhesOpen(false);
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog de Ocorrência */}
      <Dialog open={ocorrenciaOpen} onOpenChange={setOcorrenciaOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-auto">
          {entregaSelecionada && (
            <RegistroOcorrenciaLogistica
              pedido={entregaSelecionada.pedido}
              entrega={entregaSelecionada.entrega}
              onClose={() => setOcorrenciaOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog de Romaneio */}
      <Dialog open={romaneioOpen} onOpenChange={setRomaneioOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
          <IntegracaoRomaneio
            pedidosSelecionados={pedidosFiltrados}
            onClose={() => setRomaneioOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Dialog de Detalhes da Entrega */}
      <Dialog open={detalhesOpen} onOpenChange={setDetalhesOpen}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>
              🚚 Detalhes da Entrega - {entregaSelecionada?.pedido?.numero_pedido}
            </DialogTitle>
          </DialogHeader>
          
          {entregaSelecionada && (
            <div className="space-y-4">
              {/* Timeline Visual */}
              <TimelineEntregaVisual 
                pedido={entregaSelecionada.pedido} 
                entrega={entregaSelecionada.entrega} 
                contextoValido={contextoValido}
                canView={canView}
                onAudit={auditEntrega}
              />

              <Card className="bg-slate-50">
                <CardContent className="p-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-slate-600">Cliente</p>
                      <p className="font-semibold">{entregaSelecionada.pedido.cliente_nome}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-600">Valor Total</p>
                      <p className="font-bold text-green-600">
                        R$ {(entregaSelecionada.pedido.valor_total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-600">Endereço</p>
                      <p className="text-sm">
                        {entregaSelecionada.pedido.endereco_entrega_principal?.logradouro}, 
                        {entregaSelecionada.pedido.endereco_entrega_principal?.numero}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-600">Status Atual</p>
                      <Badge className="mt-1">{entregaSelecionada.pedido.status}</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Ações Automáticas de Status */}
              <Card className="bg-blue-50">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    🤖 Ações Automáticas de Entrega
                  </CardTitle>
                  <p className="text-sm text-slate-600">Clique para atualizar o status automaticamente</p>
                </CardHeader>
                <CardContent className="space-y-3">
                  {(entregaSelecionada.candidatas?.length || 0) > 1 && (
                    <div className="p-3 rounded-lg border border-amber-300 bg-amber-50 space-y-2" data-testid="entrega-candidata-selector">
                      <p className="text-xs font-medium text-amber-900">
                        {entregaSelecionada.entrega
                          ? `Entrega selecionada: ${entregaSelecionada.entrega.numero_entrega || entregaSelecionada.entrega.id}`
                          : `Este pedido possui ${entregaSelecionada.candidatas.length} entregas candidatas. Selecione qual deseja atualizar:`}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {entregaSelecionada.candidatas.map((cand) => {
                          const selecionada = entregaSelecionada.entrega?.id === cand.id;
                          return (
                            <Button
                              key={cand.id}
                              type="button"
                              size="sm"
                              variant={selecionada ? "default" : "outline"}
                              data-testid={`selecionar-entrega-${cand.id}`}
                              onClick={() => setEntregaSelecionada((prev) => ({ ...prev, entrega: cand }))}
                            >
                              {cand.numero_entrega || cand.id} ({extractPedidoEntregaDataCivil(entregaSelecionada.pedido, cand) || "sem data"})
                            </Button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {entregaSelecionada.pedido.status === 'Aprovado' || entregaSelecionada.pedido.status === 'Pronto para Faturar' ? (
                    <Button
                      onClick={() => {
                        atualizarStatusMutation.mutate({
                          pedidoId: entregaSelecionada.pedido.id,
                          entrega: entregaSelecionada.entrega,
                          novoStatus: 'Em Expedição'
                        }, {
                          onSuccess: () => setDetalhesOpen(false),
                        });
                      }}
                      className="bg-orange-600 hover:bg-orange-700 w-full"
                    >
                      <Package className="w-4 h-4 mr-2" />
                      📦 Iniciar Separação/Expedição
                    </Button>
                  ) : null}

                  {entregaSelecionada.pedido.status === 'Em Expedição' || entregaSelecionada.pedido.status === 'Faturado' ? (
                    <Button
                      onClick={() => {
                        atualizarStatusMutation.mutate({
                          pedidoId: entregaSelecionada.pedido.id,
                          entrega: entregaSelecionada.entrega,
                          novoStatus: 'Em Trânsito'
                        }, {
                          onSuccess: () => setDetalhesOpen(false),
                        });
                      }}
                      className="bg-sky-600 hover:bg-sky-700 w-full"
                    >
                      <Truck className="w-4 h-4 mr-2" />
                      🚚 Confirmar Saída do Veículo
                    </Button>
                  ) : null}

                  {entregaSelecionada.pedido.status === 'Em Trânsito' ? (
                    <Button
                      onClick={async () => {
                        const pedido = pedidos.find(item => item.id === entregaSelecionada.pedido.id);
                        const entrega = resolveEntregasCandidatas(pedido, entregas, dataFiltro, effectiveEmpresaId)
                          .find(item => item.id === entregaSelecionada.entrega?.id);
                        if (!pedido || !entrega || (effectiveEmpresaId && pedido.empresa_id !== effectiveEmpresaId)) {
                          toast.error("Selecione uma entrega válida no contexto atual.");
                          return;
                        }
                        if (!contextoValido || !(canEntregar || canRegisterProof) || !canStockMove) {
                          await auditEntrega({ acao: "PedidoEntrega.confirmar_bloqueado", sucesso: false, motivo: !contextoValido ? "contexto_obrigatorio" : "permissao_negada", detalhes: { pedido_id: pedido.id }, registroId: pedido.id });
                          toast.error("Contexto e permissoes de entrega/estoque sao obrigatorios.");
                          return;
                        }
                        if (!entrega?.comprovante_entrega?.nome_recebedor) {
                          toast.error("Registre o comprovante antes de confirmar a entrega.");
                          return;
                        }
                        if (!window.confirm("Confirma a entrega e a baixa automatica de estoque deste pedido?")) {
                          await auditEntrega({ acao: "PedidoEntrega.confirmar_cancelado", sucesso: false, motivo: "confirmacao_cancelada", detalhes: { pedido_id: pedido.id }, registroId: pedido.id });
                          return;
                        }
                        for (const item of pedido.itens_revenda || []) {
                          if (!item.produto_id) continue;
                          const produtos = await filterInContext("Produto", { id: item.produto_id }, undefined, 1);
                          const produto = produtos[0];
                          if (!produto) continue;
                          const quantidade = Number(item.quantidade || 0);
                          const estoqueAnterior = Number(produto.estoque_atual || 0);
                          if (estoqueAnterior < quantidade) {
                            await auditEntrega({ acao: "PedidoEntrega.estoque_insuficiente", sucesso: false, motivo: "estoque_insuficiente", detalhes: { pedido_id: pedido.id, produto_id: item.produto_id, estoqueAnterior, quantidade }, registroId: pedido.id });
                            continue;
                          }
                          const novoEstoque = estoqueAnterior - quantidade;
                          await createInContext("MovimentacaoEstoque", withContextData({
                            group_id: pedido.group_id || effectiveGroupId,
                            grupo_id: pedido.grupo_id || pedido.group_id || effectiveGroupId,
                            empresa_id: pedido.empresa_id || effectiveEmpresaId,
                            tipo_movimento: "saida",
                            origem_movimento: "pedido",
                            origem_documento_id: pedido.id,
                            produto_id: item.produto_id,
                            produto_descricao: sanitizeText(item.descricao || item.produto_descricao),
                            quantidade,
                            unidade_medida: item.unidade,
                            estoque_anterior: estoqueAnterior,
                            estoque_atual: novoEstoque,
                            data_movimentacao: new Date().toISOString(),
                            documento: pedido.numero_pedido,
                            motivo: "Entrega confirmada",
                            aprovado: true
                          }));
                        }
                        atualizarStatusMutation.mutate({ pedido, entrega, novoStatus: 'Entregue', motivo: 'Entrega confirmada com baixa automatica de estoque.' });
                        setDetalhesOpen(false);
                      }}
                      className="bg-green-600 hover:bg-green-700 w-full"
                    >
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      ✅ Confirmar Entrega (Baixa Estoque Automática)
                    </Button>
                  ) : null}

                  {entregaSelecionada.pedido.status === 'Entregue' && (
                    <div className="bg-green-100 border border-green-300 rounded-lg p-4 text-center">
                      <CheckCircle2 className="w-8 h-8 text-green-600 mx-auto mb-2" />
                      <p className="font-semibold text-green-800">Pedido já foi entregue!</p>
                      <p className="text-sm text-green-700">Estoque baixado automaticamente.</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* IA: Previsão de Entrega */}
              <IAPrevisaoEntrega 
                pedido={entregaSelecionada.pedido}
                historico={entregas.filter(e => e.status === 'Entregue').slice(0, 10)}
              />

              {/* Ações Adicionais */}
              <Card className="bg-slate-50">
                <CardContent className="p-4 space-y-2">
                  <Button
                    onClick={() => abrirDialogEntrega("notificar", entregaSelecionada.pedido, entregaSelecionada.entrega, canNotify)}
                    className="w-full bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700"
                  >
                    <MessageCircle className="w-4 h-4 mr-2" />
                    💬 Notificar Cliente
                  </Button>

                  {permissoes.podeConfirmarEntrega && entregaSelecionada.pedido.status === 'Em Trânsito' && (
                    <Button
                      onClick={() => abrirDialogEntrega("comprovante", entregaSelecionada.pedido, entregaSelecionada.entrega, canRegisterProof)}
                      variant="outline"
                      className="w-full border-green-300 text-green-700 hover:bg-green-50"
                    >
                      <Camera className="w-4 h-4 mr-2" />
                      📸 Registrar Comprovante
                    </Button>
                  )}

                  {permissoes.podeRegistrarOcorrencia && (
                    <Button
                      onClick={() => abrirDialogEntrega("ocorrencia", entregaSelecionada.pedido, entregaSelecionada.entrega, canRegisterOccurrence)}
                      variant="outline"
                      className="w-full border-orange-300 text-orange-700 hover:bg-orange-50"
                    >
                      <AlertTriangle className="w-4 h-4 mr-2" />
                      ⚠️ Registrar Ocorrência
                    </Button>
                  )}
                </CardContent>
              </Card>

              {/* Comprovante de Entrega */}
              {entregaSelecionada.entrega?.comprovante_entrega && (
                <Card className="border-green-300 bg-green-50">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                      Comprovante de Entrega
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-slate-600">Recebedor</p>
                        <p className="font-semibold">{entregaSelecionada.entrega.comprovante_entrega.nome_recebedor}</p>
                      </div>
                      <div>
                        <p className="text-slate-600">Data/Hora</p>
                        <p className="font-semibold">
                          {new Date(entregaSelecionada.entrega.comprovante_entrega.data_hora_recebimento).toLocaleString('pt-BR')}
                        </p>
                      </div>
                    </div>
                    {entregaSelecionada.entrega.comprovante_entrega.foto_comprovante && (
                      <div className="mt-3">
                        <Button variant="outline" size="sm" asChild>
                          <a href={entregaSelecionada.entrega.comprovante_entrega.foto_comprovante} target="_blank" rel="noopener noreferrer">
                            <Image className="w-4 h-4 mr-2" />
                            Ver Foto do Comprovante
                          </a>
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}
