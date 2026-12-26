import React, { useState, useEffect, useMemo, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import useCadastrosAllCounts from "@/components/cadastros/hooks/useCadastrosAllCounts";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger
} from "@/components/ui/accordion";
import {
  Users, Building2, Truck, DollarSign, Package, Cpu, RefreshCw, Keyboard, Layers, ChevronsUpDown, SearchX
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import SearchInput from "@/components/ui/SearchInput";
import usePermissions from "../components/lib/usePermissions";
import GerenciadorJanelas from "../components/sistema/GerenciadorJanelas";
import Bloco1Pessoas from "@/components/cadastros/blocks/Bloco1Pessoas";
import Bloco2Produtos from "@/components/cadastros/blocks/Bloco2Produtos";
import Bloco3Financeiro from "@/components/cadastros/blocks/Bloco3Financeiro";
import Bloco4Logistica from "@/components/cadastros/blocks/Bloco4Logistica";
import Bloco5Organizacional from "@/components/cadastros/blocks/Bloco5Organizacional";
import Bloco6Tecnologia from "@/components/cadastros/blocks/Bloco6Tecnologia";
import GroupCountBadge from "@/components/cadastros/GroupCountBadge";
import { matchCadastrosCatalog, handleCadastroTileKeyDown } from "@/components/cadastros/cadastrosSearchFilter";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { useUser } from "@/components/lib/UserContext";
import { useWindowManager } from "@/components/lib/WindowManager";
import { useToast } from "@/components/ui/use-toast";
import ExternalAppsHub from "@/components/administracao-sistema/ExternalAppsHub";

const BLOCO_IDS = ["bloco1", "bloco2", "bloco3", "bloco4", "bloco5", "bloco6"];
const ALL_BLOCOS = ["bloco1", "bloco2", "bloco3", "bloco4", "bloco5", "bloco6"];

export default function Cadastros() {
  const [searchTerm, setSearchTerm] = useState("");
  const [acordeonAberto, setAcordeonAberto] = useState([]);
  const [abaGerenciamento, setAbaGerenciamento] = useState("cadastros");
  // Origem Base44 Cadastros (5a8c26fab): restaura acordeões ao limpar a busca universal.
  const openBeforeSearchRef = useRef(null);
  const searchInputRef = useRef(null);
  const acordeonAntesDaBuscaRef = useRef(null);
  const queryClient = useQueryClient();
  const { windows, activeWindowId } = useWindowManager();
  const janelaAtiva = windows.find(window => window.id === activeWindowId && !window.isMinimized);
  const entidadeSelecionada = /^Cadastros\.(.+)\.visualizador$/.exec(janelaAtiva?.uniqueKey || "")?.[1];
  const cadastroSelecionado = Boolean(entidadeSelecionada);
  const { isAdmin, hasPermission } = usePermissions();
  const podeVerCadastros = isAdmin?.() || hasPermission("Cadastros", null, "visualizar") || hasPermission("Cadastros", null, "ver") || hasPermission("Cadastros", "Cadastros Gerais", "visualizar") || hasPermission("Cadastros", "Cadastros Gerais", "ver");
  const {
    counts: allCounts,
    totals,
    isLoading: countsLoading,
    countsUnavailable,
    countsPartial,
    missing: countsMissing,
    refetch: refreshCounts,
  } = useCadastrosAllCounts(podeVerCadastros && cadastroSelecionado && abaGerenciamento === "cadastros" ? acordeonAberto : [], entidadeSelecionada);
  const { empresaAtual, grupoAtual, contexto, createInContext, contextoValido: contextoAtivo } = useContextoVisual();
  const { user } = useUser();
  const { toast } = useToast();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || null;
  const empresaId = empresaAtual?.id || null;
  const podeVerAppsExternos = isAdmin?.() || hasPermission("Sistema", "Integracoes", "visualizar") || hasPermission("Sistema", "Integracoes", "ver");
  const escopoLabel = contexto === "grupo"
    ? `Grupo: ${grupoAtual?.nome_do_grupo || grupoAtual?.nome || grupoAtual?.nome_grupo || "Consolidado"}`
    : empresaAtual
      ? `Empresa: ${empresaAtual?.nome_fantasia || empresaAtual?.razao_social || empresaAtual?.id}`
      : "Sem contexto selecionado";
  const searchCatalog = useMemo(() => matchCadastrosCatalog(searchTerm), [searchTerm]);

  const handleRetryCounts = () => {
    queryClient.invalidateQueries({ queryKey: ["cadastros-all-counts-v5"] });
  };

  const handleSearchChange = (nextVal) => {
    const prevActive = Boolean(String(searchTerm || "").trim());
    const nextMatch = matchCadastrosCatalog(nextVal);
    setSearchTerm(nextVal);
    if (nextMatch.active) {
      if (!prevActive) {
        acordeonAntesDaBuscaRef.current = acordeonAberto;
      }
      setAcordeonAberto(nextMatch.matchingBlocks);
    } else if (prevActive) {
      const restored = Array.isArray(acordeonAntesDaBuscaRef.current) ? acordeonAntesDaBuscaRef.current : [];
      acordeonAntesDaBuscaRef.current = null;
      setAcordeonAberto(restored);
    }
  };

  useEffect(() => {
    const onGlobalKeyDown = (event) => {
      if (abaGerenciamento !== "cadastros") return;
      const tag = String(event.target?.tagName || "").toLowerCase();
      const isEditable = tag === "input" || tag === "textarea" || tag === "select" || event.target?.isContentEditable;
      if (event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey && !isEditable) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onGlobalKeyDown);
    return () => window.removeEventListener("keydown", onGlobalKeyDown);
  }, [abaGerenciamento]);
  const blocosMeta = {
    bloco1: { nome: "Pessoas e Parceiros", permissao: "Cadastros.Pessoas.visualizar" },
    bloco2: { nome: "Produtos e Servicos", permissao: "Cadastros.Produtos.visualizar" },
    bloco3: { nome: "Financeiro e Fiscal", permissao: "Cadastros.Financeiro.visualizar" },
    bloco4: { nome: "Logistica", permissao: "Cadastros.Logistica.visualizar" },
    bloco5: { nome: "Organizacional", permissao: "Cadastros.Organizacional.visualizar" },
    bloco6: { nome: "Tecnologia", permissao: "Cadastros.Tecnologia.visualizar" },
  };

  const getTotalBloco = (blocoId) => {
    // null = indisponível (erro/parcial do bloco) ≠ zero confirmado
    const n = totals?.[blocoId];
    if (n == null) return null;
    return Number(n);
  };

  const getDadosContextoCadastros = () => ({
    contexto: grupoAtual?.id ? "grupo" : empresaAtual?.id ? "empresa" : "sem-contexto",
    contexto_valido: contextoAtivo,
    group_id: groupId,
    empresa_id: empresaId,
    empresa_nome: empresaAtual?.nome_fantasia || empresaAtual?.razao_social || null,
    grupo_nome: grupoAtual?.nome || grupoAtual?.nome_grupo || null,
    permissao: "Cadastros.visualizar",
    pode_visualizar_cadastros: podeVerCadastros,
    pode_visualizar_apps_externos: podeVerAppsExternos,
  });

  const registrarAuditoriaCadastros = async (descricao, extras = {}) => {
    try {
      await createInContext("AuditLog", {
        usuario_id: user?.id,
        usuario: user?.full_name || user?.email || "Usuario",
        acao: extras.acao || "Visualizacao",
        modulo: "Cadastros",
        tipo_auditoria: extras.tipo_auditoria || "acesso",
        entidade: extras.entidade || "Cadastros Gerais",
        descricao,
        empresa_id: empresaId,
        group_id: groupId,
        grupo_id: groupId,
        dados_novos: {
          ...getDadosContextoCadastros(),
          ...(extras.dados_novos || {}),
        },
        data_hora: new Date().toISOString(),
        sucesso: extras.sucesso ?? true,
      });
    } catch (error) {
      console.error('[Cadastros] Falha ao auditar acao', error);
    }
  };

  useEffect(() => {
    if (podeVerCadastros) return;
    void registrarAuditoriaCadastros("Bloqueio de acesso a Cadastros Gerais", {
      acao: "Bloqueio",
      tipo_auditoria: "seguranca",
      sucesso: false,
      dados_novos: { motivo: "permissao_negada" },
    });
  }, [podeVerCadastros, groupId, empresaId]);

  useEffect(() => {
    if (!podeVerCadastros || contextoAtivo) return;
    void registrarAuditoriaCadastros("Cadastros Gerais aberto sem contexto multiempresa selecionado", {
      acao: "Alerta contexto incompleto",
      tipo_auditoria: "seguranca",
      sucesso: false,
      dados_novos: { motivo: "contexto_obrigatorio" },
    });
  }, [podeVerCadastros, contextoAtivo, groupId, empresaId]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    let t = params.get('tab');
    if (!t) { try { t = localStorage.getItem('Cadastros_tab'); } catch (error) { console.warn('[Cadastros] Falha ao restaurar aba', error); } }
    if (t) setAbaGerenciamento(t);
  }, []);

  const handleAbaChange = (value) => {
    if (value === "apps-externos" && !podeVerAppsExternos) {
      toast({
        title: "Acesso negado",
        description: "Seu perfil nao possui permissao para acessar Apps, Portais & Ambientes Externos.",
        variant: "destructive",
      });
      registrarAuditoriaCadastros("Bloqueio de acesso a Apps, Portais & Ambientes Externos", {
        acao: "Bloqueio",
        tipo_auditoria: "seguranca",
        sucesso: false,
        dados_novos: { aba: value, motivo: "permissao_negada" },
      });
      return;
    }

    setAbaGerenciamento(value);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', value);
    window.history.replaceState({}, '', url.toString());
    try { localStorage.setItem('Cadastros_tab', value); } catch (error) { console.warn('[Cadastros] Falha ao persistir aba', error); }
    registrarAuditoriaCadastros(`Troca de aba em Cadastros: ${value}`, {
      dados_novos: { aba: value, contexto_obrigatorio_atendido: contextoAtivo },
      sucesso: contextoAtivo,
    });
  };

  const handleCardClick = (blocoId) => {
    // Com busca ativa os 6 blocos já estão abertos: chip = "Ir para" (scroll), não fechar.
    const buscaAtiva = Boolean(searchTerm.trim()) || openBeforeSearchRef.current !== null;
    if (buscaAtiva) {
      if (!acordeonAberto.includes(blocoId)) {
        setAcordeonAberto((prev) => (prev.includes(blocoId) ? prev : [...prev, blocoId]));
      }
      setTimeout(() => {
        document.querySelector(`[data-bloco="${blocoId}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 150);
      registrarAuditoriaCadastros(`Ir para bloco de Cadastros: ${blocoId}`, {
        entidade: "Bloco Cadastros",
        dados_novos: {
          bloco: blocoId,
          bloco_nome: blocosMeta[blocoId]?.nome || blocoId,
          permissao_bloco: blocosMeta[blocoId]?.permissao || null,
          acao_visual: "ir_para",
          busca_ativa: true,
          blocos_abertos: acordeonAberto.includes(blocoId)
            ? acordeonAberto
            : [...acordeonAberto, blocoId],
          total_exibido_bloco: getTotalBloco(blocoId),
          contexto_obrigatorio_atendido: contextoAtivo,
        },
        sucesso: contextoAtivo,
      });
      return;
    }

    const estavaAberto = acordeonAberto.includes(blocoId);
    const proximosAbertos = estavaAberto
      ? acordeonAberto.filter((id) => id !== blocoId)
      : [...acordeonAberto, blocoId];

    setAcordeonAberto(proximosAbertos);
    // Origem Base44: atalho da barra de totais rola até o bloco recém-aberto.
    if (!estavaAberto) {
      setTimeout(() => {
        document.querySelector(`[data-bloco="${blocoId}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 150);
    }
    registrarAuditoriaCadastros(`Alternar bloco de Cadastros: ${blocoId}`, {
      entidade: "Bloco Cadastros",
      dados_novos: {
        bloco: blocoId,
        bloco_nome: blocosMeta[blocoId]?.nome || blocoId,
        permissao_bloco: blocosMeta[blocoId]?.permissao || null,
        acao_visual: estavaAberto ? "fechar" : "abrir",
        blocos_abertos: proximosAbertos,
        total_exibido_bloco: getTotalBloco(blocoId),
        contexto_obrigatorio_atendido: contextoAtivo,
      },
      sucesso: contextoAtivo,
    });
  };

  // Origem Base44 Cadastros: busca universal abre os 6 blocos; limpar restaura o estado anterior.
  useEffect(() => {
    if (searchTerm.trim()) {
      if (openBeforeSearchRef.current === null) {
        openBeforeSearchRef.current = acordeonAberto;
        setAcordeonAberto(BLOCO_IDS);
      }
    } else if (openBeforeSearchRef.current !== null) {
      setAcordeonAberto(openBeforeSearchRef.current);
      openBeforeSearchRef.current = null;
    }
  }, [searchTerm]);

  useEffect(() => {
    const termo = searchTerm.trim().replace(/\s+/g, " ").slice(0, 120);
    if (termo.length < 3) return;
    const timeout = setTimeout(() => {
      registrarAuditoriaCadastros("Busca universal em Cadastros Gerais", {
        entidade: "Busca Cadastros",
        dados_novos: {
          termo,
          tamanho_termo: termo.length,
          blocos_abertos: acordeonAberto,
          totais_blocos: {
            bloco1: getTotalBloco("bloco1"),
            bloco2: getTotalBloco("bloco2"),
            bloco3: getTotalBloco("bloco3"),
            bloco4: getTotalBloco("bloco4"),
            bloco5: getTotalBloco("bloco5"),
            bloco6: getTotalBloco("bloco6"),
          },
          total_geral: Number(totals?.geral || Object.values(totals || {}).reduce((acc, value) => acc + Number(value || 0), 0)),
          contexto_obrigatorio_atendido: contextoAtivo,
        },
        sucesso: contextoAtivo,
      });
    }, 900);
    return () => clearTimeout(timeout);
  }, [searchTerm, contextoAtivo, acordeonAberto, totals]);

  if (!podeVerCadastros) {
    return (
      <div className="h-full w-full p-6 lg:p-8 flex items-center justify-center">
        <Card className="w-full max-w-xl rounded-sm border border-amber-200 bg-amber-50">
          <CardContent className="p-6 text-sm text-amber-900">
            Seu perfil ainda nao tem permissao para visualizar Cadastros Gerais.
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-full w-full min-h-0 overflow-auto p-6 lg:p-8 space-y-6" data-context-required="true" data-permission="Cadastros.visualizar">
      <GerenciadorJanelas />

      <Tabs value={abaGerenciamento} onValueChange={handleAbaChange} className="w-full h-full">
        <div className="overflow-x-auto pb-1">
          <TabsList className="inline-flex flex-nowrap min-w-max gap-2 mb-2">
            <TabsTrigger value="cadastros" data-permission="Cadastros.visualizar" data-action="abrir-aba-cadastros-gerais">📋 Cadastros Gerais</TabsTrigger>
            <TabsTrigger value="apps-externos" disabled={!podeVerAppsExternos} data-permission="Sistema.Integracoes.visualizar" data-action="abrir-aba-apps-externos">📱 Apps, Portais & Ambientes Externos</TabsTrigger>
          </TabsList>
        </div>

        {/* ABA: APPS EXTERNOS — Fonte única para Portal do Cliente, App Motorista, Chatbot, etc. */}
        <TabsContent value="apps-externos" className="mt-4">
          <ExternalAppsHub />
        </TabsContent>

        {/* ABA: CADASTROS */}
        <TabsContent value="cadastros" className="space-y-5 mt-4">
          {/* BARRA COMPACTA DE CONTEXTO E CARREGAMENTO SOB DEMANDA */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-sm border border-slate-200 bg-slate-50/90 text-xs text-slate-700" data-cadastros-status-bar="true">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className={contextoAtivo ? "bg-white border-sky-200 text-sky-900" : "bg-amber-50 border-amber-300 text-amber-900"}>
                <Layers className="w-3 h-3 mr-1" aria-hidden />
                {escopoLabel}
              </Badge>
              <span className="text-slate-600" data-cadastros-selection-state={cadastroSelecionado ? "selecionado" : "vazio"}>
                {cadastroSelecionado
                  ? "Cadastro aberto em janela flutuante"
                  : "Abertura limpa: selecione um bloco e clique no cadastro para carregar os dados"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden md:inline-flex items-center gap-1 text-[11px] text-slate-500">
                <Keyboard className="w-3.5 h-3.5" aria-hidden />
                <span><kbd className="px-1 py-0.5 bg-white border rounded text-[10px]">/</kbd> buscar · <kbd className="px-1 py-0.5 bg-white border rounded text-[10px]">Setas</kbd> navegar · <kbd className="px-1 py-0.5 bg-white border rounded text-[10px]">Enter</kbd> abrir</span>
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 px-2 text-xs bg-white"
                onClick={() => setAcordeonAberto(acordeonAberto.length === ALL_BLOCOS.length ? [] : [...ALL_BLOCOS])}
                data-action="alternar-todos-blocos-cadastros"
              >
                <ChevronsUpDown className="w-3.5 h-3.5 mr-1" aria-hidden />
                {acordeonAberto.length === ALL_BLOCOS.length ? "Recolher blocos" : "Expandir blocos"}
              </Button>
            </div>
          </div>

          {!contextoAtivo && (
            <Card className="rounded-sm border border-amber-200 bg-amber-50" data-context-required="true">
              <CardContent className="p-3 text-sm text-amber-900">
                Selecione um grupo ou empresa para aplicar o filtro multiempresa nos cadastros.
              </CardContent>
            </Card>
          )}

          {countsUnavailable && contextoAtivo && (
            <Card className="rounded-sm border border-amber-300 bg-amber-50" data-counts-unavailable="true" role="status">
              <CardContent className="p-3 text-sm text-amber-950 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Contagens indisponíveis por erro de consulta — isso <strong>não</strong> significa
                  que os cadastros estejam vazios. Tente novamente ou confira permissão/contexto.
                  Badges exibem &quot;—&quot; até a contagem responder.
                </span>
                <Button type="button" variant="outline" size="sm" className="h-7 text-xs bg-white border-amber-300 text-amber-950 hover:bg-amber-100" onClick={handleRetryCounts} data-action="cadastros-contagens-retry" data-permission="Cadastros.visualizar">
                  <RefreshCw className="w-3.5 h-3.5 mr-1" aria-hidden />
                  Tentar novamente
                </Button>
              </CardContent>
            </Card>
          )}

          {countsPartial && !countsUnavailable && contextoAtivo && (
            <Card className="rounded-sm border border-amber-200 bg-amber-50/80" data-counts-partial="true" role="status">
              <CardContent className="p-3 text-sm text-amber-950 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Contagem auxiliar parcial — algumas entidades não responderam
                  {Array.isArray(countsMissing) && countsMissing.length > 0
                    ? ` (${countsMissing.slice(0, 4).join(", ")}${countsMissing.length > 4 ? "…" : ""})`
                    : ""}
                  . Blocos afetados exibem &quot;—&quot;; demais totais permanecem válidos. Não é zero confirmado.
                </span>
                <Button type="button" variant="outline" size="sm" className="h-7 text-xs bg-white border-amber-300 text-amber-950 hover:bg-amber-100" onClick={handleRetryCounts} data-action="cadastros-contagens-retry" data-permission="Cadastros.visualizar">
                  <RefreshCw className="w-3.5 h-3.5 mr-1" aria-hidden />
                  Recarregar
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Identificação clara de escopo (empresa/grupo) antes dos atalhos. */}
          {contextoAtivo && (
            <p
              className="text-xs text-slate-600"
              data-block="cadastros-escopo-ativo"
              role="status"
            >
              Escopo ativo:{' '}
              <span className="font-medium text-slate-800">
                {grupoAtual?.nome || grupoAtual?.razao_social
                  ? `Grupo ${grupoAtual?.nome || grupoAtual?.razao_social}`
                  : null}
                {grupoAtual?.id && empresaAtual?.id ? ' · ' : null}
                {empresaAtual?.nome_fantasia || empresaAtual?.razao_social
                  ? `Empresa ${empresaAtual?.nome_fantasia || empresaAtual?.razao_social}`
                  : (!grupoAtual?.id ? '—' : null)}
              </span>
              {' '}— filtros e contagens respeitam este contexto.
            </p>
          )}

          {/* SUMÁRIO RÁPIDO — atalhos compactos (origem Base44 Cadastros P4; reusa handleCardClick + GroupCountBadge fail-closed) */}
          <div className="flex flex-wrap gap-2 items-center" data-block="cadastros-atalhos-totais" role="navigation" aria-label="Atalhos dos blocos de Cadastros">
            {[
              { id: "bloco1", label: "Pessoas", color: "bg-blue-100 text-blue-800 border-blue-200", icon: Users, permission: "Cadastros.Pessoas.visualizar", action: "alternar-bloco-pessoas" },
              { id: "bloco2", label: "Produtos", color: "bg-purple-100 text-purple-800 border-purple-200", icon: Package, permission: "Cadastros.Produtos.visualizar", action: "alternar-bloco-produtos" },
              { id: "bloco3", label: "Financeiro", color: "bg-green-100 text-green-800 border-green-200", icon: DollarSign, permission: "Cadastros.Financeiro.visualizar", action: "alternar-bloco-financeiro-fiscal" },
              { id: "bloco4", label: "Logística", color: "bg-orange-100 text-orange-800 border-orange-200", icon: Truck, permission: "Cadastros.Logistica.visualizar", action: "alternar-bloco-logistica" },
              { id: "bloco5", label: "Organizacional", color: "bg-indigo-100 text-indigo-800 border-indigo-200", icon: Building2, permission: "Cadastros.Organizacional.visualizar", action: "alternar-bloco-organizacional" },
              { id: "bloco6", label: "Tecnologia", color: "bg-cyan-100 text-cyan-800 border-cyan-200", icon: Cpu, permission: "Cadastros.Tecnologia.visualizar", action: "alternar-bloco-tecnologia" },
            ].map(({ id, label, color, icon: Icon, permission, action }) => {
              const total = getTotalBloco(id);
              const aberto = acordeonAberto.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleCardClick(id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium transition-all hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-1 ${color} ${aberto ? "ring-2 ring-slate-400 ring-offset-1" : ""}`}
                  title={`Ir para ${label}`}
                  data-permission={permission}
                  data-action={action}
                  data-context-required="group-or-company"
                  data-atalho-bloco={id}
                  aria-pressed={aberto}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden />
                  <span>{label}</span>
                  <span className="font-bold tabular-nums" data-total-bloco={id}>
                    {countsLoading
                      ? "…"
                      : Number.isFinite(total)
                        ? total.toLocaleString("pt-BR")
                        : "—"}
                  </span>
                </button>
              );
            })}
          </div>

          {/* BUSCA UNIVERSAL — placeholder curto (origem Base44; evita corte em tela estreita) */}
          <SearchInput
            placeholder="Busca universal nos 6 blocos…"
            value={searchTerm}
            onChange={(val) => setSearchTerm(val)}
            className="h-12 text-base shadow-md border-slate-300"
            aria-label="Busca universal em todos os blocos de Cadastros"
            data-permission="Cadastros.Busca.visualizar"
            data-action="buscar-cadastros-gerais"
            data-context-required="group-or-company"
          />
          {/* DASHBOARD DE TOTAIS */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3" data-cadastros-grid="blocos-resumo">
            <Card
              role="button"
              tabIndex={0}
              aria-expanded={acordeonAberto.includes('bloco1')}
              data-cadastros-tile="true"
              className={`border-0 shadow-md hover:shadow-xl transition-all cursor-pointer bg-gradient-to-br from-blue-50 to-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${acordeonAberto.includes('bloco1') ? 'ring-2 ring-blue-500' : ''}`}
              onClick={() => handleCardClick('bloco1')}
              onKeyDown={(e) => handleCadastroTileKeyDown(e, () => handleCardClick('bloco1'))}
              data-permission="Cadastros.Pessoas.visualizar"
              data-action="alternar-bloco-pessoas"
              data-context-required="group-or-company"
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <Users className="w-5 h-5 text-blue-600" />
                  <GroupCountBadge precomputedTotal={totals.bloco1} badgeClassName="bg-blue-600 text-white text-xs px-1.5 border-blue-600" countsUnavailable={countsUnavailable || totals.bloco1 == null} />
                </div>
                <div className="text-lg font-bold text-blue-900">Pessoas</div>
                <div className="flex items-center justify-between">
                  <p className="text-xs text-blue-700">& Parceiros</p>
                  {searchCatalog.active && <span className="text-[10px] font-semibold text-blue-800">{searchCatalog.matchesByBlock.bloco1 || 0} match</span>}
                </div>
              </CardContent>
            </Card>
            <Card
              role="button"
              tabIndex={0}
              aria-expanded={acordeonAberto.includes('bloco2')}
              data-cadastros-tile="true"
              className={`border-0 shadow-md hover:shadow-xl transition-all cursor-pointer bg-gradient-to-br from-purple-50 to-purple-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${acordeonAberto.includes('bloco2') ? 'ring-2 ring-purple-500' : ''}`}
              onClick={() => handleCardClick('bloco2')}
              onKeyDown={(e) => handleCadastroTileKeyDown(e, () => handleCardClick('bloco2'))}
              data-permission="Cadastros.Produtos.visualizar"
              data-action="alternar-bloco-produtos"
              data-context-required="group-or-company"
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <Package className="w-5 h-5 text-purple-600" />
                  <GroupCountBadge precomputedTotal={totals.bloco2} badgeClassName="bg-purple-600 text-white text-xs px-1.5 border-purple-600" countsUnavailable={countsUnavailable || totals.bloco2 == null} />
                </div>
                <div className="text-lg font-bold text-purple-900">Produtos</div>
                <div className="flex items-center justify-between">
                  <p className="text-xs text-purple-700">& Serviços</p>
                  {searchCatalog.active && <span className="text-[10px] font-semibold text-purple-800">{searchCatalog.matchesByBlock.bloco2 || 0} match</span>}
                </div>
              </CardContent>
            </Card>
            <Card
              role="button"
              tabIndex={0}
              aria-expanded={acordeonAberto.includes('bloco3')}
              data-cadastros-tile="true"
              className={`border-0 shadow-md hover:shadow-xl transition-all cursor-pointer bg-gradient-to-br from-green-50 to-green-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500 ${acordeonAberto.includes('bloco3') ? 'ring-2 ring-green-500' : ''}`}
              onClick={() => handleCardClick('bloco3')}
              onKeyDown={(e) => handleCadastroTileKeyDown(e, () => handleCardClick('bloco3'))}
              data-permission="Cadastros.Financeiro.visualizar"
              data-action="alternar-bloco-financeiro-fiscal"
              data-context-required="group-or-company"
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <DollarSign className="w-5 h-5 text-green-600" />
                  <GroupCountBadge precomputedTotal={totals.bloco3} badgeClassName="bg-green-600 text-white text-xs px-1.5 border-green-600" countsUnavailable={countsUnavailable || totals.bloco3 == null} />
                </div>
                <div className="text-lg font-bold text-green-900">Financeiro</div>
                <div className="flex items-center justify-between">
                  <p className="text-xs text-green-700">& Fiscal</p>
                  {searchCatalog.active && <span className="text-[10px] font-semibold text-green-800">{searchCatalog.matchesByBlock.bloco3 || 0} match</span>}
                </div>
              </CardContent>
            </Card>
            <Card
              role="button"
              tabIndex={0}
              aria-expanded={acordeonAberto.includes('bloco4')}
              data-cadastros-tile="true"
              className={`border-0 shadow-md hover:shadow-xl transition-all cursor-pointer bg-gradient-to-br from-orange-50 to-orange-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${acordeonAberto.includes('bloco4') ? 'ring-2 ring-orange-500' : ''}`}
              onClick={() => handleCardClick('bloco4')}
              onKeyDown={(e) => handleCadastroTileKeyDown(e, () => handleCardClick('bloco4'))}
              data-permission="Cadastros.Logistica.visualizar"
              data-action="alternar-bloco-logistica"
              data-context-required="group-or-company"
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <Truck className="w-5 h-5 text-orange-600" />
                  <GroupCountBadge precomputedTotal={totals.bloco4} badgeClassName="bg-orange-600 text-white text-xs px-1.5 border-orange-600" countsUnavailable={countsUnavailable || totals.bloco4 == null} />
                </div>
                <div className="text-lg font-bold text-orange-900">Logística</div>
                <div className="flex items-center justify-between">
                  <p className="text-xs text-orange-700">Frota & Almox.</p>
                  {searchCatalog.active && <span className="text-[10px] font-semibold text-orange-800">{searchCatalog.matchesByBlock.bloco4 || 0} match</span>}
                </div>
              </CardContent>
            </Card>
            <Card
              role="button"
              tabIndex={0}
              aria-expanded={acordeonAberto.includes('bloco5')}
              data-cadastros-tile="true"
              className={`border-0 shadow-md hover:shadow-xl transition-all cursor-pointer bg-gradient-to-br from-indigo-50 to-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${acordeonAberto.includes('bloco5') ? 'ring-2 ring-indigo-500' : ''}`}
              onClick={() => handleCardClick('bloco5')}
              onKeyDown={(e) => handleCadastroTileKeyDown(e, () => handleCardClick('bloco5'))}
              data-permission="Cadastros.Organizacional.visualizar"
              data-action="alternar-bloco-organizacional"
              data-context-required="group-or-company"
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <Building2 className="w-5 h-5 text-indigo-600" />
                  <GroupCountBadge precomputedTotal={totals.bloco5} badgeClassName="bg-indigo-600 text-white text-xs px-1.5 border-indigo-600" countsUnavailable={countsUnavailable || totals.bloco5 == null} />
                </div>
                <div className="text-lg font-bold text-indigo-900">Organizacional</div>
                <div className="flex items-center justify-between">
                  <p className="text-xs text-indigo-700">Estrutura</p>
                  {searchCatalog.active && <span className="text-[10px] font-semibold text-indigo-800">{searchCatalog.matchesByBlock.bloco5 || 0} match</span>}
                </div>
              </CardContent>
            </Card>
            <Card
              role="button"
              tabIndex={0}
              aria-expanded={acordeonAberto.includes('bloco6')}
              data-cadastros-tile="true"
              className={`border-0 shadow-md hover:shadow-xl transition-all cursor-pointer bg-gradient-to-br from-cyan-50 to-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${acordeonAberto.includes('bloco6') ? 'ring-2 ring-cyan-500' : ''}`}
              onClick={() => handleCardClick('bloco6')}
              onKeyDown={(e) => handleCadastroTileKeyDown(e, () => handleCardClick('bloco6'))}
              data-permission="Cadastros.Tecnologia.visualizar"
              data-action="alternar-bloco-tecnologia"
              data-context-required="group-or-company"
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <Cpu className="w-5 h-5 text-cyan-600" />
                  <GroupCountBadge precomputedTotal={totals.bloco6} badgeClassName="bg-cyan-600 text-white text-xs px-1.5 border-cyan-600" countsUnavailable={countsUnavailable || totals.bloco6 == null} />
                </div>
                <div className="text-lg font-bold text-cyan-900">Tecnologia</div>
                <div className="flex items-center justify-between">
                  <p className="text-xs text-cyan-700">IA & Parâmetros</p>
                  {searchCatalog.active && <span className="text-[10px] font-semibold text-cyan-800">{searchCatalog.matchesByBlock.bloco6 || 0} match</span>}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* BUSCA UNIVERSAL */}
          <div className="space-y-2">
            <SearchInput
              ref={searchInputRef}
              placeholder="Busca Universal — digite sem precisar de acentos para filtrar nos 6 blocos..."
              value={searchTerm}
              onChange={handleSearchChange}
              shortcutHint="/"
              className="h-12 text-base shadow-md border-slate-300"
              data-permission="Cadastros.Busca.visualizar"
              data-action="buscar-cadastros-gerais"
              data-context-required="group-or-company"
            />
            {searchCatalog.active && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 px-1" role="status" data-cadastros-search-summary="true">
                <span>
                  {searchCatalog.matchCount > 0
                    ? `${searchCatalog.matchCount} cadastro(s) encontrado(s) em ${searchCatalog.matchingBlocks.length} bloco(s) para "${searchTerm.trim()}"`
                    : `Nenhum cadastro encontrado para "${searchTerm.trim()}"`}
                </span>
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  className="text-sky-700 hover:underline font-medium"
                >
                  Limpar busca (Esc)
                </button>
              </div>
            )}
          </div>

          {searchCatalog.active && searchCatalog.matchCount === 0 && (
            <Card className="rounded-sm border border-slate-200 bg-slate-50" data-cadastros-empty-search="true">
              <CardContent className="p-6 flex flex-col items-center justify-center text-center gap-2">
                <SearchX className="w-7 h-7 text-slate-400" aria-hidden />
                <p className="text-sm font-medium text-slate-800">
                  Nenhum cadastro corresponde a &quot;{searchTerm.trim()}&quot;
                </p>
                <p className="text-xs text-slate-500">
                  Tente buscar por Clientes, Produtos, Bancos, Motoristas, Empresas ou NF-e.
                </p>
                <Button type="button" variant="outline" size="sm" className="mt-1 h-8 text-xs" onClick={() => handleSearchChange("")}>
                  Limpar busca
                </Button>
              </CardContent>
            </Card>
          )}

          {/* ACCORDIONS - 6 BLOCOS */}
          <Accordion type="multiple" value={acordeonAberto} onValueChange={setAcordeonAberto} className="space-y-4">
            <AccordionItem value="bloco1" data-bloco="bloco1" className="border-2 border-blue-200 rounded-sm overflow-hidden shadow-md">
              <AccordionTrigger className="bg-gradient-to-r from-blue-50 to-blue-100 px-6 py-4 hover:from-blue-100 hover:to-blue-200">
                <div className="flex items-center gap-3 flex-1">
                  <Users className="w-6 h-6 text-blue-600" />
                  <div className="text-left">
                    <p className="font-bold text-lg text-blue-900">1️⃣ Pessoas & Parceiros</p>
                    <p className="text-xs text-blue-700">Clientes • Fornecedores • Transportadoras • Colaboradores • Representantes • Contatos B2B</p>
                  </div>
                  <GroupCountBadge precomputedTotal={totals.bloco1} badgeClassName="ml-auto bg-blue-600 text-white border-blue-600 text-xs" countsUnavailable={countsUnavailable || totals.bloco1 == null} />
                </div>
              </AccordionTrigger>
              <AccordionContent className="p-6 bg-white">
                <Bloco1Pessoas allCounts={allCounts} missingCounts={countsMissing} isLoading={countsLoading} searchTerm={searchTerm} />
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="bloco2" data-bloco="bloco2" className="border-2 border-purple-200 rounded-sm overflow-hidden shadow-md">
              <AccordionTrigger className="bg-gradient-to-r from-purple-50 to-purple-100 px-6 py-4 hover:from-purple-100 hover:to-purple-200">
                <div className="flex items-center gap-3 flex-1">
                  <Package className="w-6 h-6 text-purple-600" />
                  <div className="text-left">
                    <p className="font-bold text-lg text-purple-900">2️⃣ Produtos & Serviços</p>
                    <p className="text-xs text-purple-700">Produtos • Serviços • Setores • Grupos • Marcas • Tabelas de Preço</p>
                  </div>
                  <GroupCountBadge precomputedTotal={totals.bloco2} badgeClassName="ml-auto bg-purple-600 text-white border-purple-600 text-xs" countsUnavailable={countsUnavailable || totals.bloco2 == null} />
                </div>
              </AccordionTrigger>
              <AccordionContent className="p-6 bg-white">
                <Bloco2Produtos allCounts={allCounts} missingCounts={countsMissing} isLoading={countsLoading} searchTerm={searchTerm} />
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="bloco3" data-bloco="bloco3" className="border-2 border-green-200 rounded-sm overflow-hidden shadow-md">
              <AccordionTrigger className="bg-gradient-to-r from-green-50 to-green-100 px-6 py-4 hover:from-green-100 hover:to-green-200">
                <div className="flex items-center gap-3 flex-1">
                  <DollarSign className="w-6 h-6 text-green-600" />
                  <div className="text-left">
                    <p className="font-bold text-lg text-green-900">3️⃣ Financeiro & Fiscal</p>
                    <p className="text-xs text-green-700">Bancos • Contas • Formas Pagamento • Plano Contas • Centros Custo</p>
                  </div>
                  <GroupCountBadge precomputedTotal={totals.bloco3} badgeClassName="ml-auto bg-green-600 text-white border-green-600 text-xs" countsUnavailable={countsUnavailable || totals.bloco3 == null} />
                </div>
              </AccordionTrigger>
              <AccordionContent className="p-6 bg-white">
                <Bloco3Financeiro allCounts={allCounts} missingCounts={countsMissing} isLoading={countsLoading} searchTerm={searchTerm} />
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="bloco4" data-bloco="bloco4" className="border-2 border-orange-200 rounded-sm overflow-hidden shadow-md">
              <AccordionTrigger className="bg-gradient-to-r from-orange-50 to-orange-100 px-6 py-4 hover:from-orange-100 hover:to-orange-200">
                <div className="flex items-center gap-3 flex-1">
                  <Truck className="w-6 h-6 text-orange-600" />
                  <div className="text-left">
                    <p className="font-bold text-lg text-orange-900">4️⃣ Logística, Frota & Almoxarifado</p>
                    <p className="text-xs text-orange-700">Veículos • Motoristas • Tipos Frete • Locais Estoque • Rotas</p>
                  </div>
                  <GroupCountBadge precomputedTotal={totals.bloco4} badgeClassName="ml-auto bg-orange-600 text-white border-orange-600 text-xs" countsUnavailable={countsUnavailable || totals.bloco4 == null} />
                </div>
              </AccordionTrigger>
              <AccordionContent className="p-6 bg-white">
                <Bloco4Logistica allCounts={allCounts} missingCounts={countsMissing} isLoading={countsLoading} searchTerm={searchTerm} />
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="bloco5" data-bloco="bloco5" className="border-2 border-indigo-200 rounded-sm overflow-hidden shadow-md">
              <AccordionTrigger className="bg-gradient-to-r from-indigo-50 to-indigo-100 px-6 py-4 hover:from-indigo-100 hover:to-indigo-200">
                <div className="flex items-center gap-3 flex-1">
                  <Building2 className="w-6 h-6 text-indigo-600" />
                  <div className="text-left">
                    <p className="font-bold text-lg text-indigo-900">5️⃣ Estrutura Organizacional</p>
                    <p className="text-xs text-indigo-700">Grupos • Empresas • Departamentos • Cargos • Turnos</p>
                  </div>
                  <GroupCountBadge precomputedTotal={totals.bloco5} badgeClassName="ml-auto bg-indigo-600 text-white border-indigo-600 text-xs" countsUnavailable={countsUnavailable || totals.bloco5 == null} />
                </div>
              </AccordionTrigger>
              <AccordionContent className="p-6 bg-white">
                <Bloco5Organizacional allCounts={allCounts} missingCounts={countsMissing} isLoading={countsLoading} searchTerm={searchTerm} />
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="bloco6" data-bloco="bloco6" className="border-2 border-cyan-200 rounded-sm overflow-hidden shadow-md">
              <AccordionTrigger className="bg-gradient-to-r from-cyan-50 to-cyan-100 px-6 py-4 hover:from-cyan-100 hover:to-cyan-200">
                <div className="flex items-center gap-3 flex-1">
                  <Cpu className="w-6 h-6 text-cyan-600" />
                  <div className="text-left">
                    <p className="font-bold text-lg text-cyan-900">6️⃣ Tecnologia, IA & Parâmetros</p>
                    <p className="text-xs text-cyan-700">APIs • Webhooks • Chatbot • Jobs • Gateways • Parâmetros Operacionais</p>
                  </div>
                  <GroupCountBadge precomputedTotal={totals.bloco6} badgeClassName="ml-auto bg-cyan-600 text-white border-cyan-600 text-xs" countsUnavailable={countsUnavailable || totals.bloco6 == null} />
                </div>
              </AccordionTrigger>
              <AccordionContent className="p-6 bg-white">
                <Bloco6Tecnologia allCounts={allCounts} missingCounts={countsMissing} isLoading={countsLoading} searchTerm={searchTerm} />
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </TabsContent>
      </Tabs>
    </div>
  );
}
