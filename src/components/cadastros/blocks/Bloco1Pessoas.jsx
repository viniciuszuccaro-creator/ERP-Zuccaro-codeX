import React, { useEffect } from "react";
import { isHttpBackendMode } from "@/api/base44Client";
import { isHttpClienteListEnabled } from "@/api/runtimeBackend";
import { fornecedorReadApi } from "@/api/httpApiClient";
import { useCadastroHttpKpi } from "@/components/lib/useCadastroHttpKpi";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useWindow } from "@/components/lib/useWindow";
import usePermissions from "@/components/lib/usePermissions";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { useUser } from "@/components/lib/UserContext";
import { useToast } from "@/components/ui/use-toast";
import VisualizadorUniversalEntidadeV24 from "@/components/cadastros/VisualizadorUniversalEntidadeV24";
import { openCadastroEntityWindow } from "@/components/cadastros/openCadastroWindow";
import { Users, Building2, Truck, User, Award, MessageCircle, TrendingUp, MapPin } from "lucide-react";
import CountBadgeSimplificado from "@/components/cadastros/CountBadgeSimplificado";

import CadastroClienteCompleto from "@/components/cadastros/CadastroClienteCompleto";
import CadastroFornecedorCompleto from "@/components/cadastros/CadastroFornecedorCompleto";
import TransportadoraForm from "@/components/cadastros/TransportadoraForm";
import ColaboradorForm from "@/components/rh/ColaboradorForm";
import RepresentanteFormCompleto from "@/components/cadastros/RepresentanteFormCompleto";
import ContatoB2BForm from "@/components/cadastros/ContatoB2BForm";
import SegmentoClienteForm from "@/components/cadastros/SegmentoClienteForm";
import RegiaoAtendimentoForm from "@/components/cadastros/RegiaoAtendimentoForm";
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

export default function Bloco1Pessoas({ allCounts, isLoading, searchTerm = "", missingCounts = [], contextoCarregando = false }) {
  const { openWindow } = useWindow();
  const { hasPermission } = usePermissions();
  const { empresaAtual, grupoAtual, createInContext, contextoValido: contextoInformado, contexto } = useContextoVisual();
  const { user } = useUser();
  const { toast } = useToast();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  const contextoValido = typeof contextoInformado === "boolean" ? contextoInformado : Boolean(groupId || empresaId);

  // ContatoB2B/Segmento/Região → Cadastros.pessoas (aliases no hook); Cliente/etc. idem.
  const canViewEntity = (entidade) => (
    hasPermission('Cadastros', entidade, 'visualizar')
    || hasPermission('Cadastros', 'pessoas', 'visualizar')
    || hasPermission('Cadastros', null, 'visualizar')
  );

  const clienteHttp = isHttpClienteListEnabled(import.meta.env);
  const fornecedorHttp = isHttpBackendMode && import.meta.env.VITE_ERP_HTTP_FORNECEDOR_READ === 'true';
  const fornecedorKpi = useCadastroHttpKpi('Fornecedor', {
    enabled: fornecedorHttp && contextoValido && canViewEntity('Fornecedor'),
    groupId,
    empresaId: contexto === 'grupo' ? null : empresaId,
  }, async signal => {
    const result = await fornecedorReadApi.summary(signal);
    if (!Number.isSafeInteger(result?.total) || result.total < 0) {
      throw new Error('FORNECEDOR_SUMMARY_INVALID');
    }
    return result;
  });
  const totalFornecedorHttp = fornecedorKpi.data?.total ?? null;

  const missingSet = new Set(Array.isArray(missingCounts) ? missingCounts : []);
  const getTotalEntidade = (entidade) => {
    if (fornecedorHttp && entidade === 'Fornecedor') return totalFornecedorHttp;
    if (missingSet.has(entidade) || !Object.prototype.hasOwnProperty.call(allCounts || {}, entidade)) return null;
    const n = allCounts[entidade];
    return typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 ? n : null;
  };

  const getDadosContexto = () => ({
    bloco: "Pessoas & Parceiros",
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
        descricao: `${acao} em cadastro de pessoas e parceiros: ${entidade}`,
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
      console.error('[Bloco1Pessoas] Falha ao registrar auditoria', error);
    }
  };

  const openList = (entidade, titulo, Icon, campos, FormComp) => () => {
    if (!contextoValido) {
      toast({
        title: "Selecione grupo ou empresa",
        description: "Cadastros de pessoas e parceiros precisam de contexto ativo para abrir.",
        variant: "destructive",
      });
      registrarAuditoria(entidade, "Bloqueio sem contexto", false, {
        motivo: "contexto_obrigatorio",
        titulo,
      });
      return;
    }
    if (!canViewEntity(entidade)) {
      toast({
        title: "Acesso negado",
        description: "Seu perfil não possui permissão para visualizar este cadastro.",
        variant: "destructive",
      });
      registrarAuditoria(entidade, "Bloqueio por permissão", false, {
        motivo: "permissao_negada",
        titulo,
      });
      return;
    }
    registrarAuditoria(entidade, "Visualizacao", true, {
      titulo,
      campos_principais: campos,
      window_mode: true,
    });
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
    // HTTP MASTER: documento/email/telefone/celular (cnpj/cpf espelhados na hidratação de leitura).
    { k: 'Cliente',           t: 'Clientes',                    i: Users,         c: ['codigo','nome','razao_social','documento','cidade','uf','email','telefone','celular','status','tipo'], f: CadastroClienteCompleto },
    { k: 'Fornecedor',        t: 'Fornecedores',                i: Building2,     c: ['codigo','nome','razao_social','cpf_cnpj','cnpj','categoria','status_fornecedor'], f: CadastroFornecedorCompleto },
    { k: 'Transportadora',    t: 'Transportadoras',             i: Truck,         c: ['codigo','razao_social','nome_fantasia','cnpj','cidade','status'],              f: TransportadoraForm },
    { k: 'Colaborador',       t: 'Colaboradores',               i: User,          c: ['nome_completo','cargo','departamento','tipo_contrato','status'],      f: ColaboradorForm },
    { k: 'Representante',     t: 'Representantes & Indicadores',i: Award,         c: ['nome','email','telefone','percentual_comissao'],                      f: RepresentanteFormCompleto },
    { k: 'ContatoB2B',        t: 'Contatos B2B',                i: MessageCircle, c: ['nome','cargo','email','telefone'],                                    f: ContatoB2BForm },
    { k: 'SegmentoCliente',   t: 'Segmentos de Cliente',        i: TrendingUp,    c: ['codigo','nome','descricao','tipo'],                                            f: SegmentoClienteForm },
    { k: 'RegiaoAtendimento', t: 'Regiões de Atendimento',      i: MapPin,        c: ['codigo','nome','descricao','tipo'],                                            f: RegiaoAtendimentoForm },
  ];
  const filteredTiles = filterTiles(tiles, searchTerm);

  useEffect(() => {
    const termo = String(searchTerm || "").trim().replace(/\s+/g, " ").slice(0, 120);
    if (termo.length < 3) return;
    void registrarAuditoria("Bloco1Pessoas", "Filtro aplicado", contextoValido, {
      termo,
      total_itens_bloco: tiles.length,
      total_itens_filtrados: filteredTiles.length,
      entidades_filtradas: filteredTiles.map(({ k }) => k),
      motivo: contextoValido ? null : "contexto_obrigatorio",
    });
  }, [searchTerm, contextoValido, filteredTiles.length]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6" data-cadastros-grid="bloco1">
      <Card className="rounded-sm shadow-sm border bg-white/80 backdrop-blur">
        <CardHeader className="bg-gradient-to-r from-sky-50 to-cyan-50 border-b rounded-t-sm">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="w-5 h-5 text-sky-700" /> Pessoas & Parceiros
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-4 text-sm text-slate-600">
          {contextoValido ? "Total consolidado do grupo/empresa." : "Selecione grupo ou empresa para abrir cadastros de pessoas e parceiros."}
        </CardContent>
      </Card>

      {filteredTiles.length === 0 && (
        <div className="lg:col-span-2 rounded-sm border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-500 flex items-center" role="status" aria-live="polite">
          Nenhum cadastro de Pessoas &amp; Parceiros corresponde à busca.
        </div>
      )}

      {filteredTiles.map(({ k, t, i: Icon, c, f: FormComp }) => {
        const permitido = canViewEntity(k);
        const tileState = resolveCadastroTileState({ contextoCarregando, contextoValido, permitido });
        const bloqueado = tileState !== "liberado";
        const handleOpen = openList(k, t, Icon, c, FormComp);
        return (
        <Card key={k}
          role="button"
          tabIndex={bloqueado ? -1 : 0}
          aria-disabled={bloqueado}
          aria-busy={tileState === "carregando" ? "true" : undefined}
          aria-label={cadastroTileAriaLabel(t, tileState)}
          data-cadastros-tile="true"
          data-tile-entity={k}
          data-tile-state={tileState}
          className={`rounded-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-150 cursor-pointer group border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${bloqueado ? "opacity-75" : ""}`}
          onClick={(e) => {
            if (bloqueado) return;
            if (e.target instanceof Element && e.target.closest('button')) return;
            handleOpen();
          }}
          onKeyDown={(e) => {
            if (bloqueado) return;
            if (e.target === e.currentTarget) handleCadastroTileKeyDown(e, handleOpen);
          }}
          data-permission={`Cadastros.${k}.visualizar`}
          data-action={`Cadastros.${k}.abrir`}
          data-context-required="group-or-company">
          <CardHeader className="bg-gradient-to-r from-slate-50 to-white border-b pb-3">
            <div className="flex items-center justify-between gap-2 min-w-0">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-slate-700 min-w-0">
                <div className="p-1.5 rounded-sm bg-sky-50 group-hover:bg-sky-100 transition-colors shrink-0">
                  <Icon className="w-4 h-4 text-sky-600" aria-hidden="true" />
                </div>
                <span className="truncate">{t}</span>
                {fornecedorHttp && k === 'Fornecedor'
                  ? <CountBadgeSimplificado entities={[k]} allCounts={allCounts || {}} precomputedTotal={totalFornecedorHttp} isLoading={fornecedorKpi.status === '…'} />
                  : <CountBadgeSimplificado entities={[k]} allCounts={allCounts} missing={missingCounts} isLoading={isLoading} />}
              </CardTitle>
              {/*
                Não usar data-permission no Button: hasPermissionKey("Cadastros.Cliente.visualizar")
                falha quando o perfil só tem Cadastros.visualizar / Cadastros.pessoas, enquanto
                canViewEntity (acima) libera — o Button virava "Acesso negado" e o cartão parecia morto.
                O gate real permanece em canViewEntity + disabled={bloqueado}.
                A consulta HTTP de clientes e fornecedores aplica RBAC e escopo na API. O entityGuard
                do Base44 continua atendendo aos botões de consulta do fluxo legado.
              */}
              <Button
                type="button"
                size="sm"
                className="bg-sky-600 hover:bg-sky-700 rounded-sm text-xs h-7 shrink-0"
                onClick={(e) => { e.stopPropagation(); if (!bloqueado) handleOpen(); }}
                disabled={bloqueado}
                aria-busy={tileState === "carregando" ? "true" : undefined}
                aria-label={tileState === "carregando" ? `Carregando ${t}` : `Abrir ${t}`}
                data-group-id={groupId}
                data-empresa-id={contexto === "grupo" ? null : empresaId}
                data-scope-type={contexto === "grupo" ? "group" : "company"}
                data-action={`Cadastros.${k}.abrir`}
                data-sensitive={!((fornecedorHttp && k === "Fornecedor") || (clienteHttp && k === "Cliente"))}
                data-context-required="group-or-company"
                data-tile-state={tileState}
              >
                {cadastroTileButtonText(tileState)}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-3 text-xs text-slate-500">
            {cadastroTileBodyHint(tileState)}
          </CardContent>
        </Card>
        );
      })}
    </div>
  );
}
