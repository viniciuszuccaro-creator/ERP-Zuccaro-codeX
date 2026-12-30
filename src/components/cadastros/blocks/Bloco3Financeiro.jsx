import React, { useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useWindow } from "@/components/lib/useWindow";
import usePermissions from "@/components/lib/usePermissions";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { useUser } from "@/components/lib/UserContext";
import { useToast } from "@/components/ui/use-toast";
import VisualizadorUniversalEntidadeV24 from "@/components/cadastros/VisualizadorUniversalEntidadeV24";
import { openCadastroEntityWindow } from "@/components/cadastros/openCadastroWindow";
import { Landmark, CreditCard, Wallet, Calculator, FolderKanban, Banknote, LineChart, Layers, BookText, DollarSign, Settings, Blocks } from "lucide-react";
import CountBadgeSimplificado from "@/components/cadastros/CountBadgeSimplificado";

import BancoForm from "@/components/cadastros/BancoForm";
import FormaPagamentoFormCompleto from "@/components/cadastros/FormaPagamentoFormCompleto";
import ConfiguracaoDespesaRecorrenteForm from "@/components/cadastros/ConfiguracaoDespesaRecorrenteForm";
import TabelaFiscalForm from "@/components/cadastros/TabelaFiscalForm";
import CondicaoComercialForm from "@/components/cadastros/CondicaoComercialForm";
import CentroCustoForm from "@/components/cadastros/CentroCustoForm";
import CentroResultadoForm from "@/components/cadastros/CentroResultadoForm";
import PlanoContasForm from "@/components/cadastros/PlanoContasForm";
import TipoDespesaForm from "@/components/cadastros/TipoDespesaForm";
import MoedaIndiceForm from "@/components/cadastros/MoedaIndiceForm";
import OperadorCaixaForm from "@/components/cadastros/OperadorCaixaForm";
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
  return tiles.filter(({ k, t }) => matchesCadastroEntitySearch(searchTerm, k, t));
}

export default function Bloco3Financeiro({ allCounts, isLoading, searchTerm = "", missingCounts = [], contextoCarregando = false }) {
  const { openWindow } = useWindow();
  const { hasPermission } = usePermissions();
  const { empresaAtual, grupoAtual, createInContext, contextoValido: contextoInformado } = useContextoVisual();
  const { user } = useUser();
  const { toast } = useToast();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  const contextoValido = typeof contextoInformado === "boolean" ? contextoInformado : Boolean(groupId || empresaId);

  const missingSet = new Set(Array.isArray(missingCounts) ? missingCounts : []);
  const getTotalEntidade = (entidade) => {
    if (missingSet.has(entidade) || !Object.prototype.hasOwnProperty.call(allCounts || {}, entidade)) return null;
    const n = allCounts[entidade];
    return typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 ? n : null;
  };

  const getDadosContexto = () => ({
    bloco: "Financeiro & Fiscal",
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
        descricao: `${acao} em cadastro financeiro/fiscal: ${entidade}`,
        empresa_id: empresaId,
        group_id: groupId,
        grupo_id: groupId,
        dados_novos: {
          ...getDadosContexto(),
          entidade,
          permissao: `Cadastros.${entidade}.visualizar`,
          permissao_alternativa: `Financeiro.${entidade}.visualizar`,
          total_entidade: getTotalEntidade(entidade),
          ...(extras || {}),
        },
        data_hora: new Date().toISOString(),
        sucesso,
      });
    } catch (error) {
      console.error('[Bloco3Financeiro] Falha ao auditar navegacao', error);
    }
  };

  const openList = (entidade, titulo, Icon, campos, FormComp) => () => {
    if (!contextoValido) {
      toast({
        title: "Selecione grupo ou empresa",
        description: "Cadastros financeiros e fiscais precisam de contexto ativo para abrir.",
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

  const tiles = [
    { k: 'Banco',                         t: 'Bancos',                  i: Landmark,     c: ['codigo','nome','nome_banco','codigo_banco','agencia'],             f: BancoForm },
    { k: 'FormaPagamento',                t: 'Formas de Pagamento',     i: CreditCard,   c: ['codigo','nome','tipo','descricao','ativo'],                        f: FormaPagamentoFormCompleto },
    { k: 'PlanoDeContas',                 t: 'Plano de Contas',         i: BookText,     c: ['codigo','nome','nome_conta','codigo_conta','tipo_conta'], f: PlanoContasForm },
    // codigo/descricao/tipo: auxiliares usam descricao como rótulo (nome pode vir vazio)
    { k: 'CentroCusto',                   t: 'Centros de Custo',        i: Layers,       c: ['codigo','descricao','tipo','nome'],                       f: CentroCustoForm },
    { k: 'CentroResultado',               t: 'Centros de Resultado',    i: LineChart,    c: ['codigo','nome','descricao'],                              f: CentroResultadoForm },
    { k: 'TipoDespesa',                   t: 'Tipos de Despesa',        i: FolderKanban, c: ['codigo','nome','categoria'],                              f: TipoDespesaForm },
    { k: 'MoedaIndice',                   t: 'Moedas & Índices',        i: DollarSign,   c: ['nome','tipo','sigla','codigo'],                           f: MoedaIndiceForm },
    { k: 'OperadorCaixa',                 t: 'Operadores de Caixa',     i: Wallet,       c: ['nome','nome_caixa','codigo_operador','ativo'],            f: OperadorCaixaForm },
    { k: 'ConfiguracaoDespesaRecorrente', t: 'Despesas Recorrentes',    i: Calculator,   c: ['nome','descricao','periodicidade','ativo'],               f: ConfiguracaoDespesaRecorrenteForm },
    { k: 'TabelaFiscal',                  t: 'Tabelas Fiscais',         i: Blocks,       c: ['nome','nome_regra','cfop','regime_tributario'],           f: TabelaFiscalForm },
    { k: 'CondicaoComercial',             t: 'Condições Comerciais',    i: Banknote,     c: ['nome','nome_condicao','forma_pagamento','ativo'],         f: CondicaoComercialForm },
  ];
  const filteredTiles = filterTiles(tiles, searchTerm);

  useEffect(() => {
    const termo = String(searchTerm || "").trim().replace(/\s+/g, " ").slice(0, 120);
    if (termo.length < 3) return;
    void registrarAuditoria("Bloco3Financeiro", "Filtro aplicado", contextoValido, {
      termo,
      total_itens_bloco: tiles.length,
      total_itens_filtrados: filteredTiles.length,
      entidades_filtradas: filteredTiles.map(({ k }) => k),
      motivo: contextoValido ? null : "contexto_obrigatorio",
    });
  }, [searchTerm, contextoValido, filteredTiles.length]);

  const canViewEntity = (entidade) =>
    hasPermission("Cadastros", entidade, "visualizar") ||
    hasPermission("Cadastros", null, "visualizar") ||
    hasPermission("Financeiro", entidade, "visualizar") ||
    hasPermission("Financeiro", null, "visualizar");

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6" data-cadastros-grid="bloco3">
      <Card className="rounded-sm shadow-sm border bg-white/80 backdrop-blur">
        <CardHeader className="bg-gradient-to-r from-sky-50 to-cyan-50 border-b rounded-t-sm">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Landmark className="w-5 h-5 text-sky-700" /> Financeiro & Fiscal
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-4 text-sm text-slate-600">
          {contextoValido ? "Total consolidado do grupo/empresa." : "Selecione grupo ou empresa para abrir cadastros financeiros e fiscais."}
        </CardContent>
      </Card>

      {filteredTiles.length === 0 && (
        <div className="lg:col-span-2 rounded-sm border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-500 flex items-center" role="status" aria-live="polite">
          Nenhum cadastro de Financeiro &amp; Fiscal corresponde à busca.
        </div>
      )}

      {filteredTiles.map(({ k, t, i: Icon, c, f: FormComp }) => {
        const permitido = canViewEntity(k);
        const tileState = resolveCadastroTileState({ contextoCarregando, contextoValido, permitido });
        const bloqueado = tileState !== "liberado";
        const handleOpen = openList(k, t, Icon, c, FormComp);
        return (
        <Card
          key={k}
          role="button"
          tabIndex={bloqueado ? -1 : 0}
          aria-disabled={bloqueado}
          aria-busy={tileState === "carregando" ? "true" : undefined}
          aria-label={cadastroTileAriaLabel(t, tileState)}
          data-cadastros-tile="true"
          data-tile-entity={k}
          data-tile-state={tileState}
          className={`rounded-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-150 cursor-pointer group border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${bloqueado ? "opacity-75" : ""}`}
          onClick={bloqueado ? undefined : handleOpen}
          onKeyDown={bloqueado ? undefined : (e) => handleCadastroTileKeyDown(e, handleOpen)}
          data-permission={`Cadastros.${k}.visualizar`}
          data-action={`Cadastros.${k}.abrir`}
          data-context-required="group-or-company"
        >
          <CardHeader className="bg-gradient-to-r from-slate-50 to-white border-b pb-3">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-slate-700 min-w-0">
                <div className="p-1.5 rounded-sm bg-sky-50 group-hover:bg-sky-100 transition-colors shrink-0">
                  <Icon className="w-4 h-4 text-sky-600" aria-hidden="true" />
                </div>
                <span className="truncate">{t}</span>
                <CountBadgeSimplificado entities={[k]} allCounts={allCounts} missing={missingCounts} isLoading={isLoading} />
              </CardTitle>
              {/* Gate: canViewEntity + disabled — sem data-permission no Button (evita “Acesso negado” falso). */}
              <Button
                type="button"
                size="sm"
                className="bg-sky-600 hover:bg-sky-700 rounded-sm text-xs min-h-11 shrink-0"
                onClick={(e) => { e.stopPropagation(); if (!bloqueado) handleOpen(); }}
                disabled={bloqueado}
                aria-busy={tileState === "carregando" ? "true" : undefined}
                aria-label={tileState === "carregando" ? `Carregando ${t}` : `Abrir ${t}`}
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
