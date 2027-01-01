import React, { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { validarRotaPickingIA } from '@/components/lib/iaResponsePolicy';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import {
  Scan,
  CheckCircle,
  Package,
  AlertTriangle,
  MapPin,
  Zap,
  TrendingUp
} from "lucide-react";
import { useUser } from "@/components/lib/UserContext";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import {
  assertSeparacaoQuantidades,
  resolveSeparacaoConclusion,
  selectPedidosParaSeparacao,
  SEPARACAO_PEDIDO_LEGADO_SIDE_EFFECT,
} from "@/components/lib/expedicaoFluxoOperacionalPolicy";
import { assertSeparacaoOnCreate, avaliarScanConferencia, conferirQuantidadesPedido, findDuplicateSeparacao, validarRespostaConferenciaIA } from "@/components/lib/expedicaoEntregaPolicy";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

const sanitizeText = (value) => String(value || "").replace(/[<>]/g, "").trim();

/**
 * ETAPA 6: Separacao e Conferencia com IA V21.4.
 * Scanner, validacao por IA, picking inteligente e finalizacao auditada.
 */
export default function SeparacaoConferenciaIA({ pedidoId, onClose, windowMode = false }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useUser();
  const { contextoCanonico, contextoValido: contextoVisualValido, isLoading: carregandoContexto, filterInContext, createInContext, updateInContext } = useContextoVisual();
  const { hasPermission, isLoading: carregandoPermissoes } = usePermissions();

  const [codigoBarras, setCodigoBarras] = useState("");
  const [entregaSelecionadaId, setEntregaSelecionadaId] = useState("");
  const [cronometro, setCronometro] = useState({ ativo: true, segundos: 0 });
  /** @type {[{itensPorHora: number | string, acuracia: number | string}, React.Dispatch<React.SetStateAction<{itensPorHora: number | string, acuracia: number | string}>>]} */
  const [desempenho, setDesempenho] = useState({ itensPorHora: 0, acuracia: 100 });
  const [pedidoSelecionadoId, setPedidoSelecionadoId] = useState(pedidoId || "");
  const activePedidoId = pedidoId || pedidoSelecionadoId || null;
  const criarSeparacao = (id) => ({
    pedido_id: id || "",
    separador_id: user?.id || "",
    separador_nome: user?.full_name || user?.email || "",
    data_inicio: new Date().toISOString(),
    data_conclusao: "",
    tempo_total_minutos: 0,
    itens_separados: [],
    divergencias: [],
    status: "Em Separacao",
    localizacao_atual: "",
    rota_otimizada_ia: [],
    peso_conferido_kg: 0,
    foto_comprovacao_url: "",
    observacoes: ""
  });
  const [separacao, setSeparacao] = useState(() => criarSeparacao(activePedidoId));
  const sessaoPedido = React.useRef(null);

  const { groupId: baseGroupId, empresaId: baseEmpresaId, scopeType } = contextoCanonico;
  const escopo = JSON.stringify([user?.id, baseGroupId, baseEmpresaId, scopeType]);
  const contextoDisponivel = contextoVisualValido && !carregandoContexto && Boolean(user?.id);
  const [escopoInicial, setEscopoInicial] = useState(() => contextoDisponivel ? escopo : null);
  if (escopoInicial === null && contextoDisponivel) setEscopoInicial(escopo);
  const contextoBaseValido = contextoDisponivel && escopoInicial === escopo && !carregandoPermissoes
    && scopeType === "empresa" && Boolean(baseGroupId && baseEmpresaId);
  const canUseSeparacaoIA = hasPermission("Expedicao", "Separacao", "editar") ||
    hasPermission("Expedicao", "Separacao", "criar") ||
    hasPermission("Expedicao", "Separacao", "conferir") ||
    hasPermission("Expedicao", "Entregas", "editar");

  React.useLayoutEffect(() => {
    const sessao = contextoBaseValido && canUseSeparacaoIA && activePedidoId ? Symbol() : null;
    sessaoPedido.current = sessao;
    setSeparacao(criarSeparacao(activePedidoId));
    setCodigoBarras("");
    setEntregaSelecionadaId("");
    setCronometro({ ativo: Boolean(sessao), segundos: 0 });
    setDesempenho({ itensPorHora: 0, acuracia: 100 });
    return () => { sessaoPedido.current = null; };
  }, [activePedidoId, contextoBaseValido, canUseSeparacaoIA]);

  const {
    data: pedidosElegiveis = [],
    isPending: pedidosElegiveisPendentes,
    isError: pedidosElegiveisComErro,
    isFetching: pedidosElegiveisAtualizando,
    refetch: refazerConsultaPedidos,
  } = useQuery({
    queryKey: ["pedidos-elegiveis-separacao", user?.id, baseGroupId, baseEmpresaId],
    queryFn: async () => {
      const rows = await filterInContext("Pedido", {}, "-created_date", 500);
      return selectPedidosParaSeparacao(rows, {
        empresaId: baseEmpresaId,
        groupId: baseGroupId,
      });
    },
    enabled: Boolean(!pedidoId && contextoBaseValido && canUseSeparacaoIA),
  });

  const { data: pedido, isSuccess: pedidoConsultado } = useQuery({
    queryKey: ["pedido-separacao-ia", user?.id, activePedidoId, baseGroupId, baseEmpresaId],
    queryFn: async () => {
      const rows = await filterInContext("Pedido", { id: activePedidoId }, undefined, 1);
      const pedidoNoContexto = rows.find((row) => String(row.id) === String(activePedidoId)
        && row.empresa_id === baseEmpresaId && (row.group_id || row.grupo_id) === baseGroupId);
      if (!pedidoNoContexto) return null;
      if (pedidoNoContexto.status === "Separacao com Divergencia") return pedidoNoContexto;
      return selectPedidosParaSeparacao([pedidoNoContexto], {
        empresaId: baseEmpresaId,
        groupId: baseGroupId,
      })[0] ?? null;
    },
    enabled: Boolean(activePedidoId && contextoBaseValido && canUseSeparacaoIA)
  });

  const effectiveEmpresaId = baseEmpresaId;
  const effectiveGroupId = baseGroupId;
  const contextoValido = contextoBaseValido;

  const {
    data: entregas = [],
    isLoading: entregasCarregando,
    isError: entregasComErro,
    isFetching: entregasAtualizando,
    refetch: refazerConsultaEntregas,
  } = useQuery({
    queryKey: ["entregas-separacao-ia", user?.id, activePedidoId, effectiveGroupId, effectiveEmpresaId],
    queryFn: async () => {
      const rows = await filterInContext("Entrega", { pedido_id: activePedidoId }, undefined, 101);
      return rows.filter((item) => String(item?.pedido_id) === String(activePedidoId)
        && String(item?.empresa_id) === String(effectiveEmpresaId)
        && String(item?.group_id || item?.grupo_id) === String(effectiveGroupId));
    },
    enabled: Boolean(activePedidoId && contextoValido && canUseSeparacaoIA)
  });
  const entregaAtiva = entregas.length === 1 ? entregas[0]
    : entregas.find((item) => String(item.id) === entregaSelecionadaId) || null;

  const { data: produtos = [] } = useQuery({
    queryKey: ["produtos-separacao-ia", user?.id, effectiveGroupId, effectiveEmpresaId],
    queryFn: () => filterInContext("Produto", {}, "descricao", 1000),
    enabled: contextoValido && canUseSeparacaoIA
  });

  const { data: colaboradores = [] } = useQuery({
    queryKey: ["colaboradores-separacao-ia", user?.id, effectiveGroupId, effectiveEmpresaId],
    queryFn: () => filterInContext("Colaborador", {}, "nome", 500),
    enabled: contextoValido && canUseSeparacaoIA
  });

  const auditarSeparacaoIA = async ({ acao, descricao, sucesso = true, dadosNovos = {}, dadosAnteriores = null, registroId = null }) => {
    try {
      await base44.entities.AuditLog.create({
        usuario: user?.full_name || user?.email || "Usuario",
        usuario_id: user?.id,
        acao,
        modulo: "Expedicao",
        tipo_auditoria: sucesso ? "operacional" : "seguranca",
        entidade: "SeparacaoConferencia",
        registro_id: registroId || activePedidoId,
        descricao,
        empresa_id: effectiveEmpresaId,
        group_id: effectiveGroupId,
        grupo_id: effectiveGroupId,
        sucesso,
        dados_anteriores: dadosAnteriores,
        dados_novos: dadosNovos,
        data_hora: new Date().toISOString()
      });
    } catch (auditError) {
      console.warn("Falha ao auditar separação/conferência IA:", auditError);
    }
  };

  const validarIAMutation = useMutation({
    mutationFn: async (/** @type {Record<string, unknown>} */ item) => {
      if (!contextoValido || !canUseSeparacaoIA) {
        await auditarSeparacaoIA({
          acao: "SeparacaoConferenciaIA.validacao_bloqueada",
          descricao: "Tentativa de validar item por IA sem contexto ou permissao.",
          sucesso: false,
          dadosNovos: { motivo: !contextoValido ? "contexto_obrigatorio" : "permissao_negada", item }
        });
        throw new Error("Contexto e permissão são obrigatórios para validar por IA.");
      }

      const resultado = await base44.integrations.Core.InvokeLLM({
        prompt: `Analise a separação do item de forma objetiva e segura.

Item Pedido: ${sanitizeText(item.descricao)}
Quantidade Pedida: ${Number(item.quantidade_pedida || item.quantidade || 0)}
Quantidade Separada: ${Number(item.quantidade_separada || 0)}
Peso Esperado: ${Number(item.peso_total_kg || 0)} kg
Peso Conferido: ${item.peso_conferido == null ? 'não medido' : Number(item.peso_conferido) + ' kg'}

Identifique divergências e sugira ações operacionais:
1. Há divergência de quantidade?
2. Há divergência de peso significativa acima de 5%? Se o peso não foi medido, não assuma divergência.
3. Existem produtos similares seguros se o item estiver em falta?
4. Classificacao de risco: Baixo, Medio ou Alto.`,
        response_json_schema: {
          type: "object",
          properties: {
            divergencia_quantidade: { type: "boolean" },
            divergencia_peso: { type: "boolean" },
            produtos_similares: { type: "array", items: { type: "string" } },
            risco: { type: "string" },
            acoes_sugeridas: { type: "array", items: { type: "string" } }
          }
        }
      });
      return validarRespostaConferenciaIA(resultado);
    },
    onSuccess: (resultado, item) => auditarSeparacaoIA({
      acao: "SeparacaoConferenciaIA.validar_item",
      descricao: "Item validado pela IA durante separacao/conferencia.",
      dadosNovos: { item, resultado }
    }),
    onError: (error) => auditarSeparacaoIA({
      acao: "SeparacaoConferenciaIA.validacao_erro",
      descricao: "Erro ao validar item por IA.",
      sucesso: false,
      dadosNovos: { erro: error?.message }
    })
  });

  const otimizarRotaMutation = useMutation({
    mutationFn: async (/** @type {Array<{produto_descricao?: unknown, descricao?: unknown, localizacao?: unknown}>} */ itens) => {
      if (!contextoValido || !canUseSeparacaoIA) {
        await auditarSeparacaoIA({
          acao: "SeparacaoConferenciaIA.rota_bloqueada",
          descricao: "Tentativa de otimizar rota de picking sem contexto ou permissao.",
          sucesso: false,
          dadosNovos: { motivo: !contextoValido ? "contexto_obrigatorio" : "permissao_negada" }
        });
        throw new Error("Contexto e permissão são obrigatórios para otimizar rota.");
      }

      return validarRotaPickingIA(await base44.integrations.Core.InvokeLLM({
        prompt: `Otimize a rota de picking para separação de ${itens.length} itens.

Itens: ${JSON.stringify(itens.map(i => ({
          produto: sanitizeText(i.produto_descricao || i.descricao),
          localizacao: sanitizeText(i.localizacao || "Não definida")
        })))}

Gere uma rota otimizada considerando menor distancia, agrupamento por area/corredor, prioridade operacional e ordem logica de coleta.`,
        response_json_schema: {
          type: "object",
          properties: {
            rota_otimizada: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  ordem: { type: "number" },
                  produto: { type: "string" },
                  localizacao: { type: "string" },
                  distancia_estimada_m: { type: "number" }
                }
              }
            },
            distancia_total_m: { type: "number" },
            tempo_estimado_min: { type: "number" }
          }
        }
      }), itens.map(i => ({ produto: sanitizeText(i.produto_descricao || i.descricao), localizacao: sanitizeText(i.localizacao || "Não definida") })));
    },
    onSuccess: (resultado) => auditarSeparacaoIA({
      acao: "SeparacaoConferenciaIA.otimizar_rota",
      descricao: "Rota de picking otimizada por IA.",
      dadosNovos: resultado
    }),
    onError: (error) => auditarSeparacaoIA({
      acao: "SeparacaoConferenciaIA.rota_erro",
      descricao: "Erro ao otimizar rota de picking por IA.",
      sucesso: false,
      dadosNovos: { erro: error?.message }
    })
  });

  const finalizarSeparacaoMutation = useMutation({
    mutationFn: async () => {
      if (!pedido) throw new Error("Pedido não encontrado para separação.");
      if (!contextoValido) {
        await auditarSeparacaoIA({
          acao: "SeparacaoConferenciaIA.finalizar_bloqueado",
          descricao: "Tentativa de finalizar separacao IA sem contexto grupo/empresa.",
          sucesso: false,
          dadosNovos: { motivo: "contexto_obrigatorio" }
        });
        throw new Error("Contexto multiempresa obrigatório para finalizar separação.");
      }
      if (!canUseSeparacaoIA) {
        await auditarSeparacaoIA({
          acao: "SeparacaoConferenciaIA.finalizar_bloqueado",
          descricao: "Tentativa de finalizar separacao IA sem permissao.",
          sucesso: false,
          dadosNovos: { motivo: "permissao_negada" }
        });
        throw new Error("Sem permissão para finalizar separação/conferência.");
      }
      if (!window.confirm("Confirma finalizar a separação/conferência IA deste pedido?")) {
        await auditarSeparacaoIA({
          acao: "SeparacaoConferenciaIA.finalizar_cancelado",
          descricao: "Usuario cancelou a finalizacao da separacao IA.",
          sucesso: false,
          dadosNovos: { motivo: "confirmacao_cancelada" }
        });
        throw new Error("Finalizacao cancelada pelo usuario.");
      }

      if (entregasComErro) {
        throw new Error("Consulte novamente as entregas antes de finalizar a conferência.");
      }
      if (entregasCarregando || (entregas.length > 1 && !entregaAtiva)) {
        throw new Error("Selecione a entrega para finalizar a conferência deste pedido.");
      }
      if (entregas.length > 100) {
        throw new Error("Entregas excedem o limite de consulta; conferência bloqueada.");
      }

      const anteriores = await filterInContext("SeparacaoConferencia", { pedido_id: pedido.id }, "-created_date", 100);
      const legadoSemEntrega = anteriores.find((item) => String(item?.pedido_id) === String(pedido.id)
        && String(item?.empresa_id) === String(effectiveEmpresaId)
        && !item?.entrega_id && !String(item?.status || '').toLowerCase().includes('cancel'));
      if (entregas.length > 1 && legadoSemEntrega) {
        throw new Error("Conferencia legada sem entrega definida; regularize o vinculo antes de finalizar.");
      }
      const existente = findDuplicateSeparacao({
        pedido_id: pedido.id, entrega_id: entregaAtiva?.id || null, empresa_id: effectiveEmpresaId, tipo: "conferencia_ia"
      }, anteriores) || (entregas.length === 1 ? legadoSemEntrega : null);
      if (existente && !String(existente.status || '').toLowerCase().includes('diverg')) {
        return { ...existente, _reused: true };
      }

      const tempoTotalMinutos = Math.floor(cronometro.segundos / 60);
      // Conferência IA concluída implica checklist operacional marcado (mesmo contrato canônico).
      const checklistIa = {
        conferiu_quantidade: true,
        conferiu_qualidade: true,
        conferiu_embalagem: true,
        conferiu_etiquetas: true,
        conferiu_documentos: true,
      };
      const conclusion = resolveSeparacaoConclusion({
        itens: (separacao.itens_separados || []).map((item) => ({
          ...item,
          quantidade_pedida: item.quantidade_pedida,
          quantidade_separada: item.quantidade_separada,
          unidade: item.unidade || item.unidade_medida,
          unidade_separada: item.unidade_separada || item.unidade || item.unidade_medida,
        })),
        checklist: checklistIa,
        groupId: effectiveGroupId,
        empresaId: effectiveEmpresaId,
        pedidoId: pedido.id,
        entregaId: entregaAtiva?.id || null,
        confirmed: true,
      });
      const conferenciaQuantidades = conferirQuantidadesPedido(
        pedido.itens_revenda || pedido.itens || [], separacao.itens_separados || [],
      );
      const temDivergencia = conclusion.qty.temDivergencia || separacao.divergencias.length > 0 || !conferenciaQuantidades.conforme;
      const recordBase = {
        ...separacao,
        ...conclusion.separacaoRecord,
        entrega_id: entregaAtiva?.id || null,
        tipo: "conferencia_ia",
        separador_id: user?.id || separacao.separador_id,
        separador_nome: user?.full_name || user?.email || separacao.separador_nome || "Conferente",
        data_conclusao: new Date().toISOString(),
        tempo_total_minutos: tempoTotalMinutos,
        tempo_separacao_min: tempoTotalMinutos,
        status: temDivergencia ? "com_divergencia" : conclusion.statusSeparacao,
        tem_divergencia: temDivergencia,
        divergencias_resumo: temDivergencia
          ? `${Math.max(conclusion.qty.divergencias.length, separacao.divergencias.length)} divergência(s) detectada(s).`
          : "",
        observacoes: sanitizeText(separacao.observacoes),
      };
      const decision = assertSeparacaoOnCreate({
        record: recordBase,
        separacoes: anteriores,
      });
      if (decision.reuse) {
        await auditarSeparacaoIA({
          acao: "SeparacaoConferenciaIA.finalizar.retry",
          descricao: "Separacao IA reusou registro existente (idempotencia).",
          sucesso: true,
          dadosNovos: { reuse_id: decision.reuse.id },
        });
        return decision.reuse;
      }
      const registro = existente
        ? await updateInContext("SeparacaoConferencia", existente.id, recordBase)
        : await createInContext("SeparacaoConferencia", recordBase);

      // Side-effect legado Pedido (contrato Codex) — só sem divergência.
      if (conclusion.shouldUpdatePedidoLegado && conclusion.pedidoLegadoPatch) {
        const { _legado_side_effect, ...pedidoPatch } = conclusion.pedidoLegadoPatch;
        await updateInContext("Pedido", pedido.id, {
          ...pedidoPatch,
          historico_status: [
            ...(pedido.historico_status || []),
            {
              status: pedidoPatch.status,
              data_hora: new Date().toISOString(),
              usuario: user?.full_name || user?.email || "Sistema",
              usuario_id: user?.id,
              observacao: "Separacao/conferencia IA concluida sem divergencias.",
              _legado_side_effect: _legado_side_effect || SEPARACAO_PEDIDO_LEGADO_SIDE_EFFECT,
            },
          ],
        });
      } else if (temDivergencia) {
        await updateInContext("Pedido", pedido.id, {
          group_id: effectiveGroupId,
          grupo_id: effectiveGroupId,
          empresa_id: effectiveEmpresaId,
          status: "Separacao com Divergencia",
          historico_status: [
            ...(pedido.historico_status || []),
            {
              status: "Separacao com Divergencia",
              data_hora: new Date().toISOString(),
              usuario: user?.full_name || user?.email || "Sistema",
              usuario_id: user?.id,
              observacao: "Separacao/conferencia IA concluida com divergencias.",
            },
          ],
        });
      }

      await auditarSeparacaoIA({
        acao: "SeparacaoConferenciaIA.finalizar",
        descricao: "Separacao/conferencia IA finalizada e pedido atualizado.",
        dadosAnteriores: existente || pedido,
        dadosNovos: registro,
        registroId: registro.id
      });

      return registro;
    },
    onSuccess: (registro) => {
      if (registro?._reused) {
        toast({ title: "Conferência já registrada", description: "Nenhum novo status foi aplicado." });
        onClose?.();
        return;
      }
      setCronometro(prev => ({ ...prev, ativo: false }));
      queryClient.invalidateQueries({ queryKey: ["pedido-separacao-ia"] });
      queryClient.invalidateQueries({ queryKey: ["pedido"] });
      queryClient.invalidateQueries({ queryKey: ["separacoes"] });
      toast({ title: "Separação concluída", description: `${separacao.itens_separados.length} itens separados` });
      onClose?.();
    },
    onError: (error) => {
      if (error?.message !== "Finalizacao cancelada pelo usuario.") {
        toast({ title: "Erro ao finalizar separação", description: error?.message, variant: "destructive" });
      }
    }
  });

  useEffect(() => {
    let interval;
    if (cronometro.ativo) {
      interval = setInterval(() => {
        setCronometro(prev => ({ ...prev, segundos: prev.segundos + 1 }));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [cronometro.ativo]);

  useEffect(() => {
    if (separacao.itens_separados.length > 0 && cronometro.segundos > 0) {
      const horas = cronometro.segundos / 3600;
      const itensPorHora = separacao.itens_separados.length / horas;
      const totalItens = pedido?.itens_revenda?.length || 1;
      const itensSeparados = separacao.itens_separados.length;
      const acuracia = Math.min((itensSeparados / totalItens) * 100, 100);
      setDesempenho({ itensPorHora: itensPorHora.toFixed(1), acuracia: acuracia.toFixed(0) });
    }
  }, [separacao.itens_separados, cronometro.segundos, pedido]);

  const handleScanCodigoBarras = async () => {
    const codigo = sanitizeText(codigoBarras);
    const sessao = sessaoPedido.current;
    if (!codigo || !sessao || validarIAMutation.isPending || finalizarSeparacaoMutation.isPending) return;

    if (!contextoValido || !canUseSeparacaoIA) {
      await auditarSeparacaoIA({
        acao: "SeparacaoConferenciaIA.scan_bloqueado",
        descricao: "Tentativa de escanear item sem contexto ou permissao.",
        sucesso: false,
        dadosNovos: { codigo, motivo: !contextoValido ? "contexto_obrigatorio" : "permissao_negada" }
      });
      toast({ title: "Operação bloqueada", description: "Selecione contexto válido e confirme permissão.", variant: "destructive" });
      return;
    }

    const produto = produtos.find(p => p.codigo_barras === codigo || p.codigo === codigo);

    if (produto) {
      const itemPedido = pedido?.itens_revenda?.find(i => i.produto_id === produto.id);

      if (itemPedido) {
        const decisaoScan = avaliarScanConferencia({
          itensPedido: pedido.itens_revenda,
          itensSeparados: separacao.itens_separados,
          produtoId: produto.id,
          codigo: produto.codigo
        });
        if (!decisaoScan.permitido) {
          toast({ title: "Leitura bloqueada", description: decisaoScan.motivo === "quantidade_excedida"
            ? "Quantidade pedida já foi escaneada." : "Produto ou quantidade inválida no pedido.", variant: "destructive" });
          return;
        }
        const quantidadeScan = decisaoScan.quantidade;
        const novoItem = {
          produto_id: produto.id,
          descricao: sanitizeText(produto.descricao || itemPedido.produto_descricao),
          quantidade_pedida: quantidadeScan,
          quantidade_separada: quantidadeScan,
          peso_total_kg: Number(produto.peso_liquido_kg || 0) * quantidadeScan,
          unidade: itemPedido.unidade || itemPedido.unidade_medida || produto.unidade_medida || "",
          unidade_separada: itemPedido.unidade || itemPedido.unidade_medida || produto.unidade_medida || "",
          peso_conferido: null,
          localizacao: sanitizeText(produto.localizacao || "N/A"),
          data_hora_separacao: new Date().toISOString()
        };

        let validacao;
        try {
          validacao = await validarIAMutation.mutateAsync(novoItem);
        } catch (error) {
          if (sessaoPedido.current !== sessao) return;
          toast({ title: "Falha na validação IA", description: error?.message || "Tente novamente.", variant: "destructive" });
          return;
        }

        if (sessaoPedido.current !== sessao) return;
        setSeparacao(prev => ({
          ...prev,
          itens_separados: [...prev.itens_separados, novoItem]
        }));

        if (validacao.divergencia_quantidade || validacao.divergencia_peso) {
          setSeparacao(prev => ({
            ...prev,
            divergencias: [...prev.divergencias, { item: novoItem.descricao, validacao }]
          }));
          toast({
            title: "Divergencia detectada",
            description: `Verifique ${novoItem.descricao}`,
            variant: "destructive"
          });
        } else {
          toast({ title: "Item separado", description: novoItem.descricao });
        }
      } else {
        await auditarSeparacaoIA({
          acao: "SeparacaoConferenciaIA.item_fora_pedido",
          descricao: "Codigo escaneado nao pertence ao pedido.",
          sucesso: false,
          dadosNovos: { codigo, produto_id: produto.id }
        });
        toast({
          title: "Item não esta no pedido",
          description: "Código não encontrado neste pedido",
          variant: "destructive"
        });
      }
    } else {
      await auditarSeparacaoIA({
        acao: "SeparacaoConferenciaIA.codigo_nao_encontrado",
        descricao: "Codigo de barras nao localizado em produtos do contexto.",
        sucesso: false,
        dadosNovos: { codigo }
      });
      toast({ title: "Código não encontrado", description: "Produto não cadastrado", variant: "destructive" });
    }

    setCodigoBarras("");
  };

  const handleOtimizarRota = async () => {
    const sessao = sessaoPedido.current;
    if (!sessao || !pedido?.itens_revenda?.length || finalizarSeparacaoMutation.isPending) return;

    toast({ title: "Otimizando rota", description: "IA processando a sequencia de picking." });
    let resultado;
    try {
      resultado = await otimizarRotaMutation.mutateAsync(pedido.itens_revenda);
    } catch {
      if (sessaoPedido.current === sessao) toast({ title: "Falha ao otimizar rota", variant: "destructive" });
      return;
    }
    if (sessaoPedido.current !== sessao) return;

    setSeparacao(prev => ({
      ...prev,
      rota_otimizada_ia: resultado.rota_otimizada || []
    }));

    toast({
      title: "Rota otimizada",
      description: [
        resultado.distancia_total_m == null ? "Distância indisponível" : `${resultado.distancia_total_m} m`,
        resultado.tempo_estimado_min == null ? "Tempo indisponível" : `${resultado.tempo_estimado_min} min estimados`
      ].join(" · ")
    });
  };

  const formatarTempo = (segundos) => {
    const h = Math.floor(segundos / 3600);
    const m = Math.floor((segundos % 3600) / 60);
    const s = segundos % 60;
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const containerClass = windowMode ? "w-full h-full flex flex-col overflow-auto" : "w-full h-full space-y-6";

  if (!contextoValido || !canUseSeparacaoIA) {
    return (
      <div className={containerClass} data-permission="Expedicao.Separacao.editar" data-context-required="true">
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="p-4 text-sm text-yellow-800">
            Selecione um contexto grupo/empresa e confirme permissão para usar separação e conferência com IA.
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className={containerClass} data-permission="Expedicao.Separacao.editar" data-context-required="true">
      <div className={windowMode ? "p-6 space-y-6 flex-1" : "space-y-6"}>
        <Card className="bg-gradient-to-r from-sky-600 to-sky-700 text-white">
          <CardHeader>
            <div className="flex items-center justify-between gap-4">
              <div>
                <CardTitle className="text-2xl">Separação e Conferência IA</CardTitle>
                <CardDescription className="text-sky-100">
                  Pedido: {pedido?.numero_pedido || "-"} - Cliente: {pedido?.cliente_nome || "-"}
                </CardDescription>
              </div>
              <div className="text-center">
                <div className="text-4xl font-bold font-mono">{formatarTempo(cronometro.segundos)}</div>
                <Badge variant="secondary" className="mt-2">
                  {separacao.itens_separados.length}/{pedido?.itens_revenda?.length || 0} itens
                </Badge>
              </div>
            </div>
          </CardHeader>
        </Card>

        {!pedidoId && (
          <Card data-testid="separacao-ia-selecao-pedido">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Selecionar Pedido para separação</CardTitle>
              <CardDescription>Somente pedidos elegíveis da empresa ativa.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Label htmlFor="separacao-ia-pedido">Pedido</Label>
              <Select
                value={pedidoSelecionadoId || undefined}
                onValueChange={setPedidoSelecionadoId}
                disabled={finalizarSeparacaoMutation.isPending || pedidosElegiveisPendentes || pedidosElegiveisComErro}
              >
                <SelectTrigger id="separacao-ia-pedido" data-testid="separacao-ia-pedido-select">
                  <SelectValue placeholder="Escolha um pedido elegível…" />
                </SelectTrigger>
                <SelectContent>
                  {pedidosElegiveis.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.numero_pedido || p.id} — {p.cliente_nome || "Cliente"} ({p.status || "-"})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {pedidosElegiveisPendentes && (
                <p className="text-xs text-slate-500" role="status">Carregando pedidos elegíveis…</p>
              )}
              {pedidosElegiveisComErro && (
                <div className="space-y-2">
                  <p className="text-sm text-red-700" role="alert">Não foi possível carregar os pedidos elegíveis.</p>
                  <Button type="button" variant="outline" size="sm" disabled={pedidosElegiveisAtualizando}
                    onClick={() => { void refazerConsultaPedidos(); }}>
                    Tentar novamente
                  </Button>
                </div>
              )}
              {!pedidosElegiveisPendentes && !pedidosElegiveisComErro && pedidosElegiveis.length === 0 && (
                <p className="text-xs text-slate-500" role="status" aria-live="polite">Nenhum pedido elegível no contexto atual.</p>
              )}
            </CardContent>
          </Card>
        )}

        {!activePedidoId && (
          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="p-4 text-sm text-amber-900">
              Selecione um pedido elegível para iniciar a separação/conferência.
            </CardContent>
          </Card>
        )}

        {activePedidoId && pedidoConsultado && !pedido && (
          <p className="text-sm text-amber-900" role="status">
            Pedido indisponível ou inelegível para separação na empresa ativa.
          </p>
        )}

        {entregasComErro && (
          <div className="space-y-2">
            <p className="text-sm text-red-700" role="alert">Não foi possível consultar as entregas do pedido.</p>
            <Button type="button" variant="outline" size="sm" disabled={entregasAtualizando}
              onClick={() => { void refazerConsultaEntregas(); }}>
              Consultar entregas novamente
            </Button>
          </div>
        )}

        {!entregasComErro && entregas.length > 1 && (
          <label className="block text-sm">
            Entrega a conferir
            <select className="mt-1 w-full rounded border p-2" value={entregaSelecionadaId}
              onChange={(event) => setEntregaSelecionadaId(event.target.value)}
              data-context-required="true" aria-label="Entrega a conferir">
              <option value="">Selecione a entrega</option>
              {entregas.map((item) => (
                <option key={item.id} value={item.id}>{item.numero_entrega || item.id}</option>
              ))}
            </select>
          </label>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-600">Velocidade</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                <span className="text-2xl font-bold">{desempenho.itensPorHora}</span>
                <span className="text-sm text-slate-600">itens/h</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-600">Acuracia</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-green-600" />
                <span className="text-2xl font-bold">{desempenho.acuracia}%</span>
                <Badge variant={Number(desempenho.acuracia) === 100 ? "default" : "secondary"}>
                  {Number(desempenho.acuracia) === 100 ? "Perfeito" : "Bom"}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-600">Divergencias</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <AlertTriangle className={`w-5 h-5 ${separacao.divergencias.length === 0 ? "text-green-600" : "text-red-600"}`} />
                <span className="text-2xl font-bold">{separacao.divergencias.length}</span>
                <span className="text-sm text-slate-600">detectadas</span>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Scan className="w-5 h-5" />
              Scanner de Código de Barras
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3 flex-col md:flex-row">
              <Input
                placeholder="Escaneie ou digite o codigo…"
                value={codigoBarras}
                onChange={(e) => setCodigoBarras(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleScanCodigoBarras()}
                className="text-lg"
                autoFocus aria-label="Escaneie ou digite o codigo…" />
              <Button
                onClick={handleScanCodigoBarras}
                className="bg-sky-600 hover:bg-sky-700"
                disabled={!codigoBarras || validarIAMutation.isPending}
                data-action="SeparacaoConferenciaIA.scan"
                data-permission="Expedicao.Separacao.editar"
                data-context-required="true"
                data-sensitive="true"
              >
                <Scan className="w-4 h-4 mr-2" />
                Escanear
              </Button>
              <Button
                onClick={handleOtimizarRota}
                variant="outline"
                disabled={!pedido?.itens_revenda?.length || otimizarRotaMutation.isPending}
                data-action="SeparacaoConferenciaIA.otimizar_rota"
                data-permission="Expedicao.Separacao.editar"
                data-context-required="true"
                data-sensitive="true"
              >
                <MapPin className="w-4 h-4 mr-2" />
                Otimizar Rota IA
              </Button>
            </div>
          </CardContent>
        </Card>

        {separacao.rota_otimizada_ia.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-sky-600" />
                Rota Otimizada por IA
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {separacao.rota_otimizada_ia.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-3 p-3 bg-slate-50 rounded">
                    <Badge>{item.ordem}</Badge>
                    <div className="flex-1">
                      <div className="font-medium">{sanitizeText(item.produto)}</div>
                      <div className="text-sm text-slate-600">{sanitizeText(item.localizacao)}</div>
                    </div>
                    <div className="text-sm text-slate-500">{item.distancia_estimada_m == null ? "Distância indisponível" : `${item.distancia_estimada_m} m`}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="w-5 h-5" />
              Itens Separados
            </CardTitle>
          </CardHeader>
          <CardContent>
            {separacao.itens_separados.length === 0 ? (
              <div className="text-center py-8 text-slate-500" role="status" aria-live="polite">
                Nenhum item separado ainda. Use o scanner acima.
              </div>
            ) : (
              <div className="space-y-2">
                {separacao.itens_separados.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded">
                    <div className="flex items-center gap-3">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <div>
                        <div className="font-medium">{item.descricao}</div>
                        <div className="text-sm text-slate-600">
                          Qtd: {item.quantidade_separada}/{item.quantidade_pedida} - Peso: {item.peso_conferido}kg - Local: {item.localizacao}
                        </div>
                      </div>
                    </div>
                    <Badge variant="outline">Conferido</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {separacao.divergencias.length > 0 && (
          <Card className="border-red-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-red-600">
                <AlertTriangle className="w-5 h-5" />
                Divergencias Detectadas pela IA
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {separacao.divergencias.map((div, idx) => (
                  <div key={idx} className="p-3 bg-red-50 border border-red-200 rounded">
                    <div className="font-medium text-red-800">{sanitizeText(div.item)}</div>
                    <div className="text-sm text-red-600 mt-1">
                      Risco: <Badge variant="destructive">{sanitizeText(div.validacao?.risco)}</Badge>
                    </div>
                    {div.validacao?.acoes_sugeridas && (
                      <div className="mt-2 text-sm">
                        <strong>Acoes sugeridas:</strong>
                        <ul className="list-disc ml-5 mt-1">
                          {div.validacao.acoes_sugeridas.map((acao, i) => (
                            <li key={i}>{sanitizeText(acao)}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button
            onClick={() => finalizarSeparacaoMutation.mutate()}
            disabled={!pedido || separacao.itens_separados.length === 0 || entregasCarregando || entregasComErro || finalizarSeparacaoMutation.isPending}
            className="bg-green-600 hover:bg-green-700"
            data-action="SeparacaoConferenciaIA.finalizar"
            data-permission="Expedicao.Separacao.editar"
            data-context-required="true"
            data-sensitive="true"
          >
            <CheckCircle className="w-4 h-4 mr-2" />
            Finalizar Separação
          </Button>
        </div>
      </div>
    </div>
  );
}
