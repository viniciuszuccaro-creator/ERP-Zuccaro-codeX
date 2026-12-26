import { isHttpProdutoEnabled } from "@/api/base44Client";
import { countHttpCatalogProdutos, useCadastroHttpKpi } from "@/components/lib/useCadastroHttpKpi";
import React, { useEffect, useRef } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useWindow } from "@/components/lib/useWindow";
import usePermissions from "@/components/lib/usePermissions";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { useUser } from "@/components/lib/UserContext";
import { useToast } from "@/components/ui/use-toast";
import VisualizadorUniversalEntidadeV24 from "@/components/cadastros/VisualizadorUniversalEntidadeV24";
import VisualizadorProdutos from "@/components/cadastros/VisualizadorProdutos";
import { openCadastroEntityWindow } from "@/components/cadastros/openCadastroWindow";
import { Package, Stars, Factory, Boxes, Award, TrendingUp, Globe, Ruler } from "lucide-react";
import CountBadgeSimplificado from "@/components/cadastros/CountBadgeSimplificado";

import ProdutoFormV22_Completo from "@/components/cadastros/ProdutoFormV22_Completo";
import ServicoForm from "@/components/cadastros/ServicoForm";
import SetorAtividadeForm from "@/components/cadastros/SetorAtividadeForm";
import GrupoProdutoForm from "@/components/cadastros/GrupoProdutoForm";
import MarcaForm from "@/components/cadastros/MarcaForm";
import TabelaPrecoFormCompleto from "@/components/cadastros/TabelaPrecoFormCompleto";
import KitProdutoForm from "@/components/cadastros/KitProdutoForm";
import CatalogoWebForm from "@/components/cadastros/CatalogoWebForm";
import UnidadeMedidaForm from "@/components/cadastros/UnidadeMedidaForm";
import {
  matchesCadastroEntitySearch,
  handleCadastroTileKeyDown,
  resolveCadastroTileState,
  cadastroTileButtonText,
  cadastroTileBodyHint,
  cadastroTileAriaLabel,
} from "@/components/cadastros/cadastrosSearchFilter";

function filterTiles(tiles, searchTerm) {
  if (!String(searchTerm || "").trim()) return tiles;
  return tiles.filter(({ k, title }) => matchesCadastroEntitySearch(searchTerm, k, title));
}

export default function Bloco2Produtos({ allCounts, isLoading, searchTerm = "", missingCounts = [], contextoCarregando = false }) {
  const { openWindow } = useWindow();
  const { hasPermission } = usePermissions();
  const { empresaAtual, grupoAtual, createInContext, contextoValido: contextoInformado, contexto } = useContextoVisual();
  const { user } = useUser();
  const { toast } = useToast();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  const contextoValido = typeof contextoInformado === "boolean" ? contextoInformado : Boolean(groupId || empresaId);

  const canViewEntity = (entidade, modulo = "Cadastros") =>
    hasPermission("Cadastros", entidade, "visualizar") ||
    hasPermission("Cadastros", null, "visualizar") ||
    hasPermission(modulo, entidade, "visualizar") ||
    hasPermission(modulo, null, "visualizar");

  const podeVerProduto = canViewEntity("Produto", "Estoque");
  const produtoTileState = resolveCadastroTileState({
    contextoCarregando,
    contextoValido,
    permitido: podeVerProduto,
  });
  const produtoBloqueado = produtoTileState !== "liberado";
  const produtoAbrirRef = useRef(null);

  // O botão aplica entityGuard antes de chamar openProdutos.
  const acionarAberturaProduto = () => produtoAbrirRef.current?.click();
  const handleProdutoCardClick = (event) => {
    if (!produtoAbrirRef.current?.contains(event.target)) acionarAberturaProduto();
  };
  const handleProdutoCardKeyDown = (event) => {
    if (event.target === event.currentTarget) handleCadastroTileKeyDown(event, acionarAberturaProduto);
  };
  const produtoKpi = useCadastroHttpKpi("Produto", {
    enabled: isHttpProdutoEnabled && !produtoBloqueado && matchesCadastroEntitySearch(searchTerm, "Produto", "Produtos"),
    groupId,
    empresaId: contexto === "grupo" ? null : empresaId,
  }, countHttpCatalogProdutos);

  const missingSet = new Set(Array.isArray(missingCounts) ? missingCounts : []);
  const getTotalEntidade = (entidade) => {
    if (isHttpProdutoEnabled && entidade === "Produto") return produtoKpi.data ?? null;
    if (missingSet.has(entidade) || !Object.prototype.hasOwnProperty.call(allCounts || {}, entidade)) return null;
    const n = allCounts[entidade];
    return typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 ? n : null;
  };

  const getDadosContexto = () => ({
    bloco: "Produtos & Servicos",
    contexto: grupoAtual?.id ? "grupo" : empresaAtual?.id ? "empresa" : "sem-contexto",
    contexto_valido: contextoValido,
    group_id: groupId,
    empresa_id: empresaId,
    empresa_nome: empresaAtual?.nome_fantasia || empresaAtual?.razao_social || null,
    grupo_nome: grupoAtual?.nome || grupoAtual?.nome_grupo || null,
  });

  const registrarAuditoria = async (entidade, acao, sucesso = true, extras = {}) => {
    try {
      await createInContext("AuditLog", {
        usuario_id: user?.id,
        usuario: user?.full_name || user?.email || "Usuario",
        acao,
        modulo: "Cadastros",
        entidade,
        tipo_auditoria: sucesso ? "acesso" : "seguranca",
        descricao: `${acao} em cadastro de produtos e servicos: ${entidade}`,
        empresa_id: empresaId,
        group_id: groupId,
        grupo_id: groupId,
        dados_novos: {
          ...getDadosContexto(),
          entidade,
          permissao: `Cadastros.${entidade}.visualizar`,
          total_entidade: getTotalEntidade(entidade),
          ...(extras || {}),
        },
        data_hora: new Date().toISOString(),
        sucesso,
      });
    } catch (error) {
      console.error('[Bloco2Produtos] Falha ao auditar navegacao', error);
    }
  };

  const openProdutos = () => {
    if (!contextoValido) {
      toast({
        title: "Selecione grupo ou empresa",
        description: "Cadastros de produtos e servicos precisam de contexto ativo para abrir.",
        variant: "destructive",
      });
      registrarAuditoria("Produto", "Bloqueio sem contexto", false, { motivo: "contexto_obrigatorio", titulo: "Todos os Produtos", modulo_permissao: "Estoque" });
      return;
    }
    if (!canViewEntity("Produto", "Estoque")) {
      toast({
        title: "Acesso negado",
        description: "Seu perfil não possui permissão para visualizar produtos.",
        variant: "destructive",
      });
      registrarAuditoria("Produto", "Bloqueio por permissão", false, { motivo: "permissao_negada", titulo: "Todos os Produtos", modulo_permissao: "Estoque" });
      return;
    }
    registrarAuditoria("Produto", "Visualizacao", true, { titulo: "Todos os Produtos", modulo_permissao: "Estoque", visualizador: "VisualizadorProdutos", window_mode: true });
    openCadastroEntityWindow(openWindow, {
      component: VisualizadorProdutos,
      entityName: "Produto",
      title: "Todos os Produtos",
      props: { windowMode: true },
    });
  };

  const openList = (entidade, titulo, Icon, campos, FormComp) => () => {
    if (!contextoValido) {
      toast({
        title: "Selecione grupo ou empresa",
        description: "Cadastros de produtos e servicos precisam de contexto ativo para abrir.",
        variant: "destructive",
      });
      registrarAuditoria(entidade, "Bloqueio sem contexto", false, { motivo: "contexto_obrigatorio", titulo });
      return;
    }
    if (!canViewEntity(entidade)) {
      toast({
        title: "Acesso negado",
        description: "Seu perfil não possui permissão para visualizar este cadastro.",
        variant: "destructive",
      });
      registrarAuditoria(entidade, "Bloqueio por permissão", false, { motivo: "permissao_negada", titulo });
      return;
    }
    registrarAuditoria(entidade, "Visualizacao", true, { titulo, campos_principais: campos, visualizador: "VisualizadorUniversalEntidadeV24", window_mode: true });
    openCadastroEntityWindow(openWindow, {
      component: VisualizadorUniversalEntidadeV24,
      entityName: entidade,
      title: titulo,
      props: {
        nomeEntidade: entidade,
        tituloDisplay: titulo,
        icone: Icon,
        camposPrincipais: campos,
        componenteEdicao: FormComp,
        windowMode: true,
      },
    });
  };

  // ATENÇÃO: sempre usar o campo real que a entidade salva (não alias como nome_grupo, nome_marca etc.)
  // getDisplayValue no visualizador faz fallback automático se o campo estiver vazio
  const tiles = [
    { k: 'Servico',        title: 'Serviços',                Icon: Stars,      campos: ['codigo','nome','descricao','tipo_servico','ativo'],      form: ServicoForm },
    { k: 'SetorAtividade', title: 'Setores de Atividade',    Icon: Factory,    campos: ['codigo','nome','descricao'],                    form: SetorAtividadeForm },
    // nome_grupo é o rótulo canônico nos auxiliares; nome pode estar vazio
    { k: 'GrupoProduto',   title: 'Grupos/Linhas de Produto', Icon: Boxes,     campos: ['codigo','nome_grupo','natureza','nome'],        form: GrupoProdutoForm },
    { k: 'Marca',          title: 'Marcas',                   Icon: Award,     campos: ['codigo','nome_marca','nome','pais_origem','categoria'],  form: MarcaForm },
    { k: 'TabelaPreco',    title: 'Tabelas de Preço',         Icon: TrendingUp,campos: ['codigo','nome','tipo','ativo'],                          form: TabelaPrecoFormCompleto },
    { k: 'KitProduto',     title: 'Kits de Produto',          Icon: Package,   campos: ['codigo','nome','descricao','ativo'],                     form: KitProdutoForm },
    { k: 'CatalogoWeb',    title: 'Catálogo Web',             Icon: Globe,     campos: ['codigo','nome','nome_catalogo','descricao','ativo'],      form: CatalogoWebForm },
    { k: 'UnidadeMedida',  title: 'Unidades de Medida',       Icon: Ruler,     campos: ['codigo','sigla','nome','descricao'],                     form: UnidadeMedidaForm },
  ];
  const filteredTiles = filterTiles(tiles, searchTerm);
  const showProdutoTile = matchesCadastroEntitySearch(searchTerm, "Produto", "Produtos");

  useEffect(() => {
    const termo = String(searchTerm || "").trim().replace(/\s+/g, " ").slice(0, 120);
    if (termo.length < 3) return;
    void registrarAuditoria("Bloco2Produtos", "Filtro aplicado", contextoValido, {
      termo,
      total_itens_bloco: tiles.length + 1,
      total_itens_filtrados: filteredTiles.length + (showProdutoTile ? 1 : 0),
      entidades_filtradas: [...(showProdutoTile ? ["Produto"] : []), ...filteredTiles.map(({ k }) => k)],
      motivo: contextoValido ? null : "contexto_obrigatorio",
    });
  }, [searchTerm, contextoValido, filteredTiles.length, showProdutoTile]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6" data-cadastros-grid="bloco2">
      <Card className="rounded-sm shadow-sm border bg-white/80 backdrop-blur">
        <CardHeader className="bg-gradient-to-r from-sky-50 to-cyan-50 border-b rounded-t-sm">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Package className="w-5 h-5 text-sky-700"/> Produtos & Serviços
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-4 text-sm text-slate-600">
          {contextoValido ? "Total consolidado do grupo/empresa." : "Selecione grupo ou empresa para abrir cadastros de produtos e servicos."}
        </CardContent>
      </Card>

      {!showProdutoTile && filteredTiles.length === 0 && (
        <div className="lg:col-span-2 rounded-sm border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-500 flex items-center" role="status" aria-live="polite">
          Nenhum cadastro de Produtos &amp; Serviços corresponde à busca.
        </div>
      )}

      {/* Card Produtos (abre VisualizadorProdutos especializado) */}
      {showProdutoTile && (
      <Card
        role="button"
        tabIndex={produtoBloqueado ? -1 : 0}
        aria-disabled={produtoBloqueado}
        aria-label={cadastroTileAriaLabel("Produtos", produtoTileState)}
        aria-busy={produtoTileState === "carregando" ? "true" : undefined}
        data-cadastros-tile="true"
        data-tile-entity="Produto"
        data-tile-state={produtoTileState}
        className={`rounded-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-150 cursor-pointer group border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${produtoBloqueado ? "opacity-75" : ""}`}
        onClick={produtoBloqueado ? undefined : handleProdutoCardClick}
        onKeyDown={produtoBloqueado ? undefined : handleProdutoCardKeyDown}
        data-permission="Cadastros.Produto.visualizar"
        data-action="Cadastros.Produto.abrir"
        data-context-required="group-or-company">
        <CardHeader className="bg-gradient-to-r from-slate-50 to-white border-b pb-3">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <CardTitle className="text-sm font-semibold flex items-center gap-2 text-slate-700 min-w-0">
              <div className="p-1.5 rounded-sm bg-sky-50 group-hover:bg-sky-100 transition-colors shrink-0">
                <Package className="w-4 h-4 text-sky-600" aria-hidden="true" />
              </div>
              <span className="truncate">Produtos</span>
              {isHttpProdutoEnabled && produtoKpi.data === undefined
                ? <Badge variant="outline" className="ml-1">
                    {podeVerProduto ? produtoKpi.status : "Acesso restrito"}
                  </Badge>
                : <CountBadgeSimplificado entities={["Produto"]} allCounts={allCounts}
                    missing={missingCounts} isLoading={!isHttpProdutoEnabled && isLoading}
                    precomputedTotal={isHttpProdutoEnabled ? produtoKpi.data : undefined} />}
            </CardTitle>
            {/* Gate: canViewEntity + disabled — sem data-permission no Button (evita “Acesso negado” falso). */}
            <Button
              key={JSON.stringify([user?.id, groupId, empresaId, contexto, produtoBloqueado])}
              ref={produtoAbrirRef}
              type="button"
              size="sm"
              className="bg-sky-600 hover:bg-sky-700 rounded-sm text-xs h-7 shrink-0"
              onClick={(e) => {
                e.stopPropagation();
                if (!produtoBloqueado && produtoAbrirRef.current?.contains(e.target)) openProdutos();
              }}
              disabled={produtoBloqueado}
              aria-busy={produtoTileState === "carregando" ? "true" : undefined}
              aria-label={produtoTileState === "carregando" ? "Carregando Produtos" : "Abrir Produtos"}
              data-action="Cadastros.Produto.abrir"
              data-sensitive="true"
              data-context-required="group-or-company"
              data-tile-state={produtoTileState}
            >
              {cadastroTileButtonText(produtoTileState)}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-3 text-xs text-slate-500">
          {cadastroTileBodyHint(produtoTileState, {
            liberadoHint: "Listagem e edição completa com filtros avançados.",
          })}
        </CardContent>
      </Card>
      )}

      {filteredTiles.map(({ k, title, Icon, campos, form: FormComp }) => {
        const permitido = canViewEntity(k);
        const tileState = resolveCadastroTileState({ contextoCarregando, contextoValido, permitido });
        const bloqueado = tileState !== "liberado";
        const handleOpen = openList(k, title, Icon, campos, FormComp);
        return (
        <Card key={k}
          role="button"
          tabIndex={bloqueado ? -1 : 0}
          aria-disabled={bloqueado}
          aria-busy={tileState === "carregando" ? "true" : undefined}
          aria-label={cadastroTileAriaLabel(title, tileState)}
          data-cadastros-tile="true"
          data-tile-entity={k}
          data-tile-state={tileState}
          className={`rounded-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-150 cursor-pointer group border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${bloqueado ? "opacity-75" : ""}`}
          onClick={bloqueado ? undefined : handleOpen}
          onKeyDown={bloqueado ? undefined : (e) => handleCadastroTileKeyDown(e, handleOpen)}
          data-permission={`Cadastros.${k}.visualizar`}
          data-action={`Cadastros.${k}.abrir`}
          data-context-required="group-or-company">
          <CardHeader className="bg-gradient-to-r from-slate-50 to-white border-b pb-3">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-slate-700 min-w-0">
                <div className="p-1.5 rounded-sm bg-sky-50 group-hover:bg-sky-100 transition-colors shrink-0">
                  <Icon className="w-4 h-4 text-sky-600" aria-hidden="true" />
                </div>
                <span className="truncate">{title}</span>
                <CountBadgeSimplificado entities={[k]} allCounts={allCounts} missing={missingCounts} isLoading={isLoading} />
              </CardTitle>
              {/* Gate: canViewEntity + disabled — sem data-permission no Button (evita “Acesso negado” falso). */}
              <Button
                type="button"
                size="sm"
                className="bg-sky-600 hover:bg-sky-700 rounded-sm text-xs h-7 shrink-0"
                onClick={(e) => { e.stopPropagation(); if (!bloqueado) handleOpen(); }}
                disabled={bloqueado}
                aria-busy={tileState === "carregando" ? "true" : undefined}
                aria-label={tileState === "carregando" ? `Carregando ${title}` : `Abrir ${title}`}
                data-action={`Cadastros.${k}.abrir`}
                data-sensitive="true"
                data-context-required="group-or-company"
                data-tile-state={tileState}
              >
                {cadastroTileButtonText(tileState)}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-3 text-xs text-slate-500">
            {cadastroTileBodyHint(tileState, {
              liberadoHint: "Clique ou pressione Enter para listar, criar e editar.",
            })}
          </CardContent>
        </Card>
        );
      })}
    </div>
  );
}
