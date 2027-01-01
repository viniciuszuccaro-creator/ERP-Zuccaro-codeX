import React, { useState, useEffect } from "react";
import { base44, isHttpExpedicaoMode } from "@/api/base44Client";
import { httpApiClient } from "@/api/httpApiClient";
import { formatExpedicaoHttpError } from "@/components/lib/expedicaoHttpErrors";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/components/ui/use-toast";
import { CheckCircle, XCircle, AlertTriangle, Package, Camera, QrCode, List } from "lucide-react";
import { useUser } from "@/components/lib/UserContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { assertSeparacaoOnCreate, conferirQuantidadesPedido, findDuplicateSeparacao, selecionarEntregaConferencia } from "@/components/lib/expedicaoEntregaPolicy";
import {
  assertSeparacaoChecklist,
  assertSeparacaoQuantidades,
  resolveSeparacaoConclusion,
  SEPARACAO_PEDIDO_LEGADO_SIDE_EFFECT,
} from "@/components/lib/expedicaoFluxoOperacionalPolicy";

import ScannerQRCode from './ScannerQRCode'; // Import the new ScannerQRCode component

/**
 * Separação e Conferência de Itens (Picking) para Entregas
 */
export default function SeparacaoConferencia({
  entregaId: entregaIdProp,
  pedido,
  empresaId,
  onClose,
  windowMode = false,
  entregasCandidatas = [],
  pedidosCandidatos = [],
}) {
  const { user } = useUser();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { contextoCanonico, contextoValido: contextoVisualValido, isLoading: carregandoContexto, filterInContext, createInContext, updateInContext } = useContextoVisual();
  const { hasPermission, isLoading: carregandoPermissoes } = usePermissions();
  const { groupId: baseGroupId, empresaId: baseEmpresaId, scopeType } = contextoCanonico;
  const escopo = JSON.stringify([user?.id, baseGroupId, baseEmpresaId, scopeType]);
  const contextoDisponivel = contextoVisualValido && !carregandoContexto && Boolean(user?.id);
  const [escopoInicial, setEscopoInicial] = useState(() => contextoDisponivel ? escopo : null);
  if (escopoInicial === null && contextoDisponivel) setEscopoInicial(escopo);
  const contextoBaseValido = contextoDisponivel && escopoInicial === escopo && !carregandoPermissoes
    && scopeType === "empresa" && Boolean(baseGroupId && baseEmpresaId)
    && (!empresaId || empresaId === baseEmpresaId);
  const canConcluirSeparacao = hasPermission("Expedicao", "Separacao", "conferir") ||
    hasPermission("Expedicao", "Entrega", "conferir") ||
    hasPermission("Expedicao", "Separacao", "criar") ||
    hasPermission("Expedicao", "Separacao", "editar");

  const [activeTab, setActiveTab] = useState("scanner");
  const [entregaIdSelecionada, setEntregaIdSelecionada] = useState(entregaIdProp || "");
  const entregaId = entregaIdProp || entregaIdSelecionada || null;
  
  const containerClass = windowMode ? "w-full h-full flex flex-col overflow-auto" : "space-y-6";

  // Fetch the delivery details (only if entregaId provided and no pedido)
  const { data: entrega, isLoading, isError, error, isFetching: entregaAtualizando, refetch: refazerEntrega } = useQuery({
    queryKey: ['entrega', entregaId, baseGroupId, baseEmpresaId, user?.id],
    queryFn: async () => {
      const entregas = await filterInContext("Entrega", { id: entregaId }, undefined, 1);
      return selecionarEntregaConferencia(entregas, {
        id: entregaId, groupId: baseGroupId, empresaId: baseEmpresaId
      });
    },
    enabled: !!entregaId && contextoBaseValido && canConcluirSeparacao,
  });

  const {
    data: pedidoDaEntrega, isLoading: pedidoLoading, isError: pedidoComErro,
    error: erroPedido, isFetching: pedidoAtualizando, refetch: refazerPedido,
  } = useQuery({
    queryKey: ['pedido-da-entrega', entrega?.pedido_id, baseGroupId, baseEmpresaId, user?.id],
    queryFn: async () => {
      const pedidos = await filterInContext("Pedido", { id: entrega.pedido_id }, undefined, 1);
      return pedidos.find((item) => item.id === entrega.pedido_id
        && item.empresa_id === baseEmpresaId
        && (item.group_id || item.grupo_id) === baseGroupId) || null;
    },
    enabled: !!entrega?.pedido_id && !pedido && contextoBaseValido && canConcluirSeparacao,
  });

  const [itens, setItens] = useState([]);

  const pedidoOperacao = pedido || pedidoDaEntrega;
  // Use pedido if provided, otherwise use entrega
  const dadosParaSeparacao = pedido || pedidoDaEntrega || entrega;
  const effectiveEmpresaId = dadosParaSeparacao?.empresa_id || baseEmpresaId;
  const effectiveGroupId = dadosParaSeparacao?.group_id || dadosParaSeparacao?.grupo_id || baseGroupId;
  const vinculoValido = !entregaId || (entrega?.id === entregaId
    && (!pedidoOperacao || entrega.pedido_id === pedidoOperacao.id)
    && (!entrega.pedido_id || pedidoOperacao?.id === entrega.pedido_id));
  const contextoValido = contextoBaseValido && Boolean(effectiveGroupId && effectiveEmpresaId
    && effectiveGroupId === baseGroupId && effectiveEmpresaId === baseEmpresaId && vinculoValido);

  const auditarSeparacao = async ({ acao, descricao, sucesso = true, dadosNovos = {}, dadosAnteriores = null, registroId = null }) => {
    try {
      await base44.entities.AuditLog.create({
        usuario: user?.full_name || user?.email || "Usuario",
        usuario_id: user?.id,
        acao,
        modulo: "Expedicao",
        tipo_auditoria: sucesso ? "operacional" : "seguranca",
        entidade: "SeparacaoConferencia",
        registro_id: registroId || dadosParaSeparacao?.id || entregaId || pedido?.id,
        descricao,
        empresa_id: effectiveEmpresaId,
        group_id: effectiveGroupId,
        grupo_id: effectiveGroupId,
        sucesso,
        dados_anteriores: dadosAnteriores,
        dados_novos: dadosNovos,
        data_hora: new Date().toISOString(),
      });
    } catch (auditError) {
      console.warn("Falha ao auditar separacao/conferencia:", auditError);
    }
  };

  useEffect(() => {
    const fonteItens = Array.isArray(dadosParaSeparacao?.itens_revenda) && dadosParaSeparacao.itens_revenda.length > 0
      ? dadosParaSeparacao.itens_revenda
      : (Array.isArray(dadosParaSeparacao?.itens) ? dadosParaSeparacao.itens : []);
    if (fonteItens.length > 0) {
      const initialItens = fonteItens.map(i => ({
        ...i,
        quantidade_pedida: Number(i.quantidade_pedida ?? i.quantidade ?? 0),
        quantidade_separada: 0,
        unidade: i.unidade || i.unidade_medida || "",
        unidade_separada: i.unidade || i.unidade_medida || "",
        status_item: "aguardando",
        divergencia: false,
        observacao_item: "",
      }));
      setItens(initialItens);
      return;
    }
    setItens([]);
    if ((entregaId || pedido) && !isLoading && !dadosParaSeparacao) {
      // If no delivery found or items array is empty
      toast({
        title: "Nenhum dado encontrado",
        description: "Não foi possível carregar os itens.",
        variant: "destructive",
      });
    }
  }, [dadosParaSeparacao, entregaId, pedido, isLoading, toast]);

  const checklistInicial = {
    conferiu_quantidade: false,
    conferiu_qualidade: false,
    conferiu_embalagem: false,
    conferiu_etiquetas: false,
    conferiu_documentos: false,
    observacoes_checklist: ""
  };

  const [checklist, setChecklist] = useState(checklistInicial);
  const pedidoOperacaoId = pedidoOperacao?.id || null;

  React.useLayoutEffect(() => {
    setChecklist(checklistInicial);
    setActiveTab("scanner");
  }, [entregaId, pedidoOperacaoId]);

  const criarSeparacaoMutation = useMutation({
    mutationFn: async () => {
      if (dadosParaSeparacao && !contextoValido) return <p role="status">Pedido e entrega devem pertencer ao contexto ativo.</p>;

  if (!dadosParaSeparacao) {
        throw new Error("Dados não disponíveis para criar separação.");
      }
      if (!contextoValido) {
        await auditarSeparacao({
          acao: "SeparacaoConferencia.bloqueado",
          descricao: "Tentativa de concluir separacao sem contexto grupo/empresa.",
          sucesso: false,
          dadosNovos: { motivo: "contexto_obrigatorio" },
        });
        throw new Error("Contexto multiempresa obrigatorio para concluir separacao.");
      }
      if (!canConcluirSeparacao) {
        await auditarSeparacao({
          acao: "SeparacaoConferencia.bloqueado",
          descricao: "Tentativa de concluir separacao sem permissao.",
          sucesso: false,
          dadosNovos: { motivo: "permissao_negada" },
        });
        throw new Error("Sem permissão para concluir separacao/conferencia.");
      }

      const conclusion = resolveSeparacaoConclusion({
        itens,
        checklist,
        groupId: effectiveGroupId,
        empresaId: effectiveEmpresaId,
        entregaId: entrega?.id || entregaId || null,
        pedidoId: pedidoOperacao?.id || entrega?.pedido_id || null,
        confirmed: true,
      });

      const separacaoRecord = {
        ...conclusion.separacaoRecord,
        pedido_id: pedidoOperacao?.id || entrega?.pedido_id || null,
        numero_pedido: dadosParaSeparacao.numero_pedido || dadosParaSeparacao.numero_entrega,
        cliente_id: dadosParaSeparacao.cliente_id,
        cliente_nome: dadosParaSeparacao.cliente_nome,
        data_inicio: new Date().toISOString(),
        data_conclusao: new Date().toISOString(),
        responsavel_nome: (user?.full_name || user?.email || "Conferente"),
        tempo_separacao_min: 0,
      };

      const conferenciaQuantidades = conferirQuantidadesPedido(
        pedidoOperacao?.itens_revenda || pedidoOperacao?.itens || dadosParaSeparacao.itens_revenda || dadosParaSeparacao.itens || [],
        itens,
      );
      if (conclusion.nextEntregaStatus && !conferenciaQuantidades.conforme) {
        throw new Error("Quantidade divergente nao pode liberar a entrega.");
      }
      const anteriores = isHttpExpedicaoMode ? [] : await filterInContext(
        "SeparacaoConferencia", { pedido_id: separacaoRecord.pedido_id }, "-created_date", 100,
      );
      const existente = findDuplicateSeparacao(separacaoRecord, anteriores);
      if (existente && !String(existente.status || "").toLowerCase().includes("diverg")) {
        return { ...existente, _reused: true };
      }
      const decision = assertSeparacaoOnCreate({ record: separacaoRecord, separacoes: anteriores });
      if (decision.reuse) {
        await auditarSeparacao({
          acao: "SeparacaoConferencia.retry",
          descricao: "Separacao reusada por idempotencia (mesmo pedido/empresa/tipo).",
          dadosNovos: { reuse_id: decision.reuse.id },
        });
        return decision.reuse;
      }

      // Persistência canônica HTTP (BFF+PG) quando flag ativa — SPA local não é prova PG.
      if (isHttpExpedicaoMode && (entrega?.id || entregaId)) {
        const targetEntregaId = entrega?.id || entregaId;
        const result = await httpApiClient.expedicao.separacao(targetEntregaId, {
          confirmed: true,
          checklist: {
            conferiu_quantidade: checklist.conferiu_quantidade === true,
            conferiu_qualidade: checklist.conferiu_qualidade === true,
            conferiu_embalagem: checklist.conferiu_embalagem === true,
            conferiu_etiquetas: checklist.conferiu_etiquetas === true,
            conferiu_documentos: checklist.conferiu_documentos === true,
          },
          itens: itens.map((item) => ({
            ...(dadosParaSeparacao === entrega && item.id ? { item_id: item.id } : {}),
            produto_id: item.produto_id || null,
            descricao: item.descricao || item.produto_descricao || "Item",
            unidade_sigla: item.unidade_separada || item.unidade || "UN",
            quantidade_pedida: item.quantidade_pedida ?? item.quantidade ?? 0,
            quantidade_separada: item.quantidade_separada ?? 0,
          })),
          idempotency_key: `sep:${targetEntregaId}:${effectiveEmpresaId}`,
        });
        // Pedido/estoque side-effect permanece reserved no BFF (coordenação Codex).
        void SEPARACAO_PEDIDO_LEGADO_SIDE_EFFECT;
        return result?.separacao || result;
      }

      const separacao = existente
        ? await updateInContext("SeparacaoConferencia", existente.id, separacaoRecord)
        : await createInContext("SeparacaoConferencia", separacaoRecord);

      if (conclusion.nextEntregaStatus && (entrega?.id || entregaId)) {
        const targetEntregaId = entrega?.id || entregaId;
        const historicoBase = Array.isArray(entrega?.historico_status)
          ? entrega.historico_status
          : (Array.isArray(dadosParaSeparacao?.historico_status) ? dadosParaSeparacao.historico_status : []);
        await updateInContext("Entrega", targetEntregaId, {
          status: conclusion.nextEntregaStatus,
          group_id: effectiveGroupId,
          grupo_id: effectiveGroupId,
          empresa_id: effectiveEmpresaId,
          historico_status: [
            ...historicoBase,
            {
              status: conclusion.nextEntregaStatus,
              data_hora: new Date().toISOString(),
              usuario: user?.full_name || user?.email || "Sistema",
              usuario_id: user?.id,
              observacao: "Separacao e conferencia concluida sem divergencia."
            }
          ]
        });
      }

      // LEGADO COORDENADO COM CODEX: updateInContext("Pedido") — não altera contrato canônico.
      // Ver docs/EXPEDICAO_SEPARACAO_PEDIDO_LEGADO.md e SEPARACAO_PEDIDO_LEGADO_SIDE_EFFECT.
      if (conclusion.shouldUpdatePedidoLegado && pedido?.id && conclusion.pedidoLegadoPatch) {
        const { _legado_side_effect: _ignored, ...pedidoPatch } = conclusion.pedidoLegadoPatch;
        void _ignored;
        void SEPARACAO_PEDIDO_LEGADO_SIDE_EFFECT;
        await updateInContext("Pedido", pedido.id, pedidoPatch);
      }

      if (!conclusion.qty.temDivergencia && dadosParaSeparacao) {
        await createInContext("HistoricoCliente", {
          group_id: effectiveGroupId,
          grupo_id: effectiveGroupId,
          empresa_id: effectiveEmpresaId,
          cliente_id: dadosParaSeparacao.cliente_id,
          cliente_nome: dadosParaSeparacao.cliente_nome,
          modulo_origem: "Expedicao",
          referencia_id: separacao.id,
          referencia_tipo: "SeparacaoConferencia",
          tipo_evento: "Finalizacao",
          titulo_evento: "Separação e conferência concluída",
          descricao_detalhada: `Separação conferida e liberada para expedição.`,
          usuario_responsavel: (user?.full_name || user?.email || 'Sistema'),
          data_evento: new Date().toISOString(),
          status_relacionado: conclusion.nextEntregaStatus || "Pronto para Expedir"
        });
      }

      return separacao;
    },
    onSuccess: async (separacao) => {
      if (separacao?._reused) {
        await auditarSeparacao({
          acao: "SeparacaoConferencia.reutilizada",
          descricao: "Conferencia ja registrada; nenhum status foi alterado.",
          dadosNovos: { registro_id: separacao.id },
          registroId: separacao.id
        });
        toast({ title: "Conferência já registrada", description: "Nenhum novo efeito foi aplicado." });
        return;
      }
      // Auditoria mínima
      try {
        await base44.entities.AuditLog.create({
          usuario: user?.full_name || user?.email || 'Usuario',
          usuario_id: user?.id,
          empresa_id: separacao?.empresa_id || effectiveEmpresaId || null,
          group_id: separacao?.group_id || effectiveGroupId || null,
          grupo_id: separacao?.grupo_id || separacao?.group_id || effectiveGroupId || null,
          acao: 'SeparacaoConferencia.concluir',
          modulo: 'Expedicao',
          tipo_auditoria: 'operacional',
          entidade: 'SeparacaoConferencia',
          registro_id: separacao?.id,
          descricao: `Separacao concluida (${separacao?.numero_separacao || ''})`,
          dados_anteriores: dadosParaSeparacao,
          dados_novos: separacao,
          sucesso: true,
          data_hora: new Date().toISOString()
        });
      } catch (auditError) {
        console.error('[SeparacaoConferencia] Falha ao auditar conferencia', auditError);
      }
      queryClient.invalidateQueries({ queryKey: ['entregas'] }); // Invalidate deliveries query
      queryClient.invalidateQueries({ queryKey: ['separacoes'] });
      toast({
        title: "Conferência concluída!",
        description: "Itens conferidos com sucesso"
      });
      // Optionally, navigate away or update parent component
    },
    onError: (error) => {
      console.error("Erro ao concluir conferência:", error);
      toast({
        title: "Erro ao concluir conferência",
        description: formatExpedicaoHttpError(error),
        variant: "destructive",
      });
    }
  });

  const atualizarItem = (index, campo, valor) => {
    const novosItens = [...itens];
    novosItens[index] = { ...novosItens[index], [campo]: valor };

    // Auto-calcular divergência
    if (campo === "quantidade_separada") {
      const item = novosItens[index];
      const divergente = item.quantidade_separada !== item.quantidade_pedida;
      novosItens[index].divergencia = divergente;
      novosItens[index].status_item = divergente ? "divergente" : (item.quantidade_separada > 0 ? "ok" : "aguardando");
    }

    setItens(novosItens);
  };

  const handleItemEscaneado = (scannedItem) => {
    setItens(prevItens => {
      const newItens = [...prevItens];
      const itemIndex = newItens.findIndex(
        i => i.id === scannedItem.id || i.codigo_sku === scannedItem.codigo_sku // Match by ID or SKU
      );

      if (itemIndex !== -1) {
        const item = newItens[itemIndex];
        // Increment quantidade_separada by 1 for each scan
        const newQuantidadeSeparada = (item.quantidade_separada || 0) + 1;

        // Ensure we don't separate more than requested, unless explicit override is allowed.
        // For now, let's allow over-separation but mark as divergent
        
        const isDivergent = newQuantidadeSeparada !== item.quantidade_pedida;
        
        newItens[itemIndex] = {
          ...item,
          quantidade_separada: newQuantidadeSeparada,
          divergencia: isDivergent,
          status_item: isDivergent ? "divergente" : "ok", // 'ok' if >0 and not divergent
        };
        toast({
          title: "Item escaneado!",
          description: `${item.descricao} - Qtd: ${newQuantidadeSeparada}`,
        });
      } else {
        toast({
          title: "Item não esperado",
          description: `O item escaneado "${scannedItem.descricao || scannedItem.codigo_sku || 'SKU Desconhecido'}" não faz parte desta entrega.`,
          variant: "destructive",
        });
      }
      return newItens;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!contextoValido || !canConcluirSeparacao) {
      await auditarSeparacao({
        acao: "SeparacaoConferencia.submit_bloqueado",
        descricao: "Tentativa de concluir separacao bloqueada antes da validacao final.",
        sucesso: false,
        dadosNovos: { motivo: !contextoValido ? "contexto_obrigatorio" : "permissao_negada" },
      });
      toast({
        title: "Acesso negado",
        description: "Selecione contexto válido e confirme permissão para concluir a conferência.",
        variant: "destructive"
      });
      return;
    }

    try {
      assertSeparacaoQuantidades({ itens });
      assertSeparacaoChecklist(checklist);
    } catch (policyError) {
      toast({
        title: "Validação de separação",
        description: String(policyError?.message || policyError),
        variant: "destructive"
      });
      return;
    }

    const confirmado = window.confirm("Confirma concluir a separação/conferência desta entrega?");
    if (!confirmado) {
      await auditarSeparacao({
        acao: "SeparacaoConferencia.submit_cancelado",
        descricao: "Conclusao de separacao cancelada pelo usuario antes de gravar.",
        sucesso: false,
        dadosNovos: { motivo: "confirmacao_cancelada" },
      });
      return;
    }

    criarSeparacaoMutation.mutate();
  };

  const itensDivergentes = itens.filter(i => i.divergencia);

  if (carregandoContexto || carregandoPermissoes) return <p role="status">Carregando contexto da conferência…</p>;
  if (!contextoBaseValido) return <p role="status">Reabra a conferência em uma empresa ativa.</p>;
  if (!canConcluirSeparacao) return <p role="status">Seu perfil não pode conferir entregas.</p>;

  if (isLoading || pedidoLoading) {
    return <p role="status" aria-live="polite" aria-busy="true">Carregando dados da entrega...</p>;
  }

  if (isError || pedidoComErro) {
    const titulo = isError ? "Erro ao carregar entrega" : "Erro ao carregar o pedido da entrega";
    const erroConsulta = isError ? error : erroPedido;
    const atualizando = isError ? entregaAtualizando : pedidoAtualizando;
    const refazerConsulta = isError ? refazerEntrega : refazerPedido;
    return (
      <div className="space-y-2">
        <p className="text-red-700" role="alert">{titulo}: {formatExpedicaoHttpError(erroConsulta)}</p>
        <Button type="button" variant="outline" size="sm" disabled={atualizando}
          onClick={() => { void refazerConsulta(); }}>
          Tentar novamente
        </Button>
      </div>
    );
  }

  if (dadosParaSeparacao && !contextoValido) return <p role="status">Pedido e entrega devem pertencer ao contexto ativo.</p>;

  if (!dadosParaSeparacao) {
    const candidatas = Array.isArray(entregasCandidatas) ? entregasCandidatas.filter((e) => e?.id && e.empresa_id === baseEmpresaId
      && (e.group_id || e.grupo_id) === baseGroupId) : [];
    return (
      <div className={containerClass} data-permission="Expedicao.Separacao.criar" data-context-required="true">
        <div className={windowMode ? "p-6 space-y-4" : "space-y-4"}>
          <p className="text-slate-700 font-medium">Selecione uma entrega para conferência</p>
          <p className="text-sm text-slate-500">
            O atalho do launchpad não envia entrega pré-selecionada; escolha abaixo ou abra pela listagem de entregas.
          </p>
          {!contextoBaseValido && (
            <p className="text-amber-700 text-sm">Selecione Grupo e Empresa antes de conferir.</p>
          )}
          {!canConcluirSeparacao && (
            <p className="text-red-600 text-sm">Sem permissão para Separação/Conferência.</p>
          )}
          {candidatas.length === 0 ? (
            <p className="text-gray-500" role="status" aria-live="polite">Nenhuma entrega candidata no contexto atual.</p>
          ) : (
            <div className="space-y-2 max-h-[60vh] overflow-auto">
              {candidatas.map((e) => {
                const pedidoRel = (Array.isArray(pedidosCandidatos) ? pedidosCandidatos : [])
                  .find((p) => p?.id && (p.id === e.pedido_id || p.id === e.pedidoId)
                    && p.empresa_id === baseEmpresaId && (p.group_id || p.grupo_id) === baseGroupId);
                const label = e.numero_entrega || e.numero_pedido || e.id;
                return (
                  <Button
                    key={e.id}
                    type="button"
                    variant="outline"
                    className="min-h-11 w-full justify-start"
                    disabled={!contextoBaseValido || !canConcluirSeparacao}
                    data-action="separacao-selecionar-entrega"
                    onClick={() => setEntregaIdSelecionada(e.id)}
                  >
                    <Package className="w-4 h-4 mr-2" />
                    {label}
                    {pedidoRel?.cliente_nome ? ` · ${pedidoRel.cliente_nome}` : ""}
                    {e.status ? ` · ${e.status}` : ""}
                  </Button>
                );
              })}
            </div>
          )}
          {onClose && (
            <Button type="button" variant="ghost" onClick={onClose}>Fechar</Button>
          )}
        </div>
      </div>
    );
  }

  const containerClass2 = windowMode ? "w-full h-full flex flex-col overflow-auto" : "space-y-6";

  return (
    <div className={containerClass2} data-permission="Expedicao.Separacao.criar" data-context-required="true">
      <div className={windowMode ? "p-6 space-y-6 flex-1" : "space-y-6"}>
      {/* Info Pedido (now Entrega) */}
      <Card className="border-2 border-blue-200 bg-blue-50">
        <CardContent className="p-5">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-slate-600">Referência</p>
              <p className="font-bold text-lg">{dadosParaSeparacao.numero_pedido || dadosParaSeparacao.numero_entrega}</p>
            </div>
            <div>
              <p className="text-slate-600">Cliente</p>
              <p className="font-bold text-lg">{dadosParaSeparacao.cliente_nome}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2" aria-label="Abas de separação e conferência">
          <TabsTrigger value="scanner">
            <QrCode className="w-4 h-4 mr-2" />
            Scanner QR Code
          </TabsTrigger>
          <TabsTrigger value="manual">
            <List className="w-4 h-4 mr-2" />
            Conferência Manual
          </TabsTrigger>
        </TabsList>

        {/* NOVA: Tab Scanner */}
        <TabsContent value="scanner">
          <ScannerQRCode
            entregaId={entregaId}
            itensEsperados={
              (Array.isArray(dadosParaSeparacao?.itens_revenda) && dadosParaSeparacao.itens_revenda.length > 0)
                ? dadosParaSeparacao.itens_revenda
                : (Array.isArray(dadosParaSeparacao?.itens) ? dadosParaSeparacao.itens : [])
            }
            modo="separacao"
            onItemEscaneado={handleItemEscaneado}
          />
        </TabsContent>

        <TabsContent value="manual">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Alerta Divergência */}
            {itensDivergentes.length > 0 && (
              <Card className="border-2 border-red-300 bg-red-50">
                <CardContent className="p-5">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-red-900 mb-1">Divergências Detectadas</p>
                      <p className="text-sm text-red-700">
                        {itensDivergentes.length} item(ns) com quantidade divergente.
                        Verifique e tome ação antes de liberar.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Tabela de Itens */}
            <Card className="border-0 shadow-md">
              <CardHeader className="bg-slate-50 border-b">
                <CardTitle className="text-base">Itens para Separação</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table aria-label="Tabela Separação Conferência">
                  <TableHeader>
                    <TableRow className="bg-slate-50">
                      <TableHead>Item</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead className="text-center">Qtd Pedida</TableHead>
                      <TableHead className="text-center">Qtd Separada</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Obs</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {itens.map((item, idx) => (
                      <TableRow key={item.id || idx} className={item.divergencia ? 'bg-red-50' : ''}>
                        <TableCell>
                          <p className="font-medium">{item.descricao}</p>
                          <p className="text-xs text-slate-500">
                            {item.codigo_sku && `SKU: ${item.codigo_sku}`}
                            {item.elemento && `Elemento: ${item.elemento}`}
                          </p>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={
                            item.tipo_item === "revenda" ? "border-blue-500 text-blue-700" : "border-purple-500 text-purple-700"
                          }>
                            {item.tipo_item === "revenda" ? "Revenda" : (item.tipo_item === "producao" ? "Produção" : "N/A")}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center font-semibold">
                          {item.quantidade_pedida} {item.unidade}
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number" inputMode="numeric"
                            value={item.quantidade_separada}
                            onChange={(e) => atualizarItem(idx, "quantidade_separada", parseFloat(e.target.value) || 0)}
                            disabled={!contextoValido || !canConcluirSeparacao}
                            data-permission="Expedicao.Separacao.criar"
                            data-context-required="true"
                            className="text-center font-semibold h-10" aria-label="Campo da separação e conferência" />
                        </TableCell>
                        <TableCell>
                          {item.divergencia ? (
                            <Badge className="bg-red-100 text-red-700">Divergente</Badge>
                          ) : item.quantidade_separada > 0 && item.quantidade_separada === item.quantidade_pedida ? (
                            <Badge className="bg-green-100 text-green-700">OK</Badge>
                          ) : (
                            <Badge variant="outline">Aguardando</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <Input
                            type="text"
                            value={item.observacao_item || ""}
                            onChange={(e) => atualizarItem(idx, "observacao_item", e.target.value)}
                            disabled={!contextoValido || !canConcluirSeparacao}
                            data-permission="Expedicao.Separacao.criar"
                            data-context-required="true"
                            placeholder="Obs…"
                            className="text-sm h-8" aria-label="Obs…" />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Checklist */}
            <Card className="border-0 shadow-md">
              <CardHeader className="bg-green-50 border-b">
                <CardTitle className="text-base">Checklist de Conferência</CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-3">
                <div className="flex items-center gap-3">
                  <Checkbox
                    checked={checklist.conferiu_quantidade}
                    onCheckedChange={(v) => setChecklist({ ...checklist, conferiu_quantidade: v === true })}
                    id="conferiu_quantidade"
                  />
                  <Label htmlFor="conferiu_quantidade" className="text-base">Conferiu quantidade de todos os itens</Label>
                </div>
                <div className="flex items-center gap-3">
                  <Checkbox
                    checked={checklist.conferiu_qualidade}
                    onCheckedChange={(v) => setChecklist({ ...checklist, conferiu_qualidade: v === true })}
                    id="conferiu_qualidade"
                  />
                  <Label htmlFor="conferiu_qualidade" className="text-base">Conferiu qualidade visual (sem avarias)</Label>
                </div>
                <div className="flex items-center gap-3">
                  <Checkbox
                    checked={checklist.conferiu_embalagem}
                    onCheckedChange={(v) => setChecklist({ ...checklist, conferiu_embalagem: v === true })}
                    id="conferiu_embalagem"
                  />
                  <Label htmlFor="conferiu_embalagem" className="text-base">Conferiu embalagem adequada</Label>
                </div>
                <div className="flex items-center gap-3">
                  <Checkbox
                    checked={checklist.conferiu_etiquetas}
                    onCheckedChange={(v) => setChecklist({ ...checklist, conferiu_etiquetas: v === true })}
                    id="conferiu_etiquetas"
                  />
                  <Label htmlFor="conferiu_etiquetas" className="text-base">Conferiu etiquetas e identificação</Label>
                </div>
                <div className="flex items-center gap-3">
                  <Checkbox
                    checked={checklist.conferiu_documentos}
                    onCheckedChange={(v) => setChecklist({ ...checklist, conferiu_documentos: v === true })}
                    id="conferiu_documentos"
                  />
                  <Label htmlFor="conferiu_documentos" className="text-base">Conferiu documentos (NF, pedido, etc.)</Label>
                </div>
                <div className="mt-4">
                  <Label htmlFor="observacoes_checklist">Observações do Checklist</Label>
                  <Textarea
                    id="observacoes_checklist"
                    value={checklist.observacoes_checklist}
                    onChange={(e) => setChecklist({ ...checklist, observacoes_checklist: e.target.value })}
                    rows={3}
                    className="mt-2"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Resumo */}
            <Card className="border-0 shadow-md bg-slate-50">
              <CardContent className="p-5">
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <p className="text-xs text-slate-600">Total Itens</p>
                    <p className="text-2xl font-bold">{itens.length}</p>
                  </div>
                  <div>
                    <p className="text-xs text-green-700">Conferidos OK</p>
                    <p className="text-2xl font-bold text-green-900">
                      {itens.filter(i => i.status_item === "ok").length}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-red-700">Divergências</p>
                    <p className="text-2xl font-bold text-red-900">{itensDivergentes.length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Botões */}
            <div className="flex gap-3">
              <Button
                type="submit"
                disabled={criarSeparacaoMutation.isPending || !contextoValido || !canConcluirSeparacao}
                data-permission="Expedicao.Separacao.criar"
                data-action="SeparacaoConferencia.concluir"
                data-context-required="true"
                data-sensitive
                className="flex-1 h-14 text-lg bg-green-600 hover:bg-green-700"
              >
                {criarSeparacaoMutation.isPending ? 'Salvando...' : 'Concluir Conferência'}
              </Button>
            </div>
          </form>
        </TabsContent>
      </Tabs>
      </div>
    </div>
  );
}
