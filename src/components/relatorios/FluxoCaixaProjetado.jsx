import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from "recharts";
import { AlertTriangle, TrendingDown, TrendingUp, Download, Calendar } from "lucide-react";
import { format, addMonths, startOfMonth, endOfMonth, isBefore, isAfter, isWithinInterval } from "date-fns";
import ExportMenu from "@/components/ui/ExportMenu"; // Added new import
import useContextoVisual from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useUser } from "@/components/lib/UserContext";

export const FLUXO_QUERY_LIMIT = 9999;
export const FLUXO_ENTITY_LIST_CAP = 500;

export function parseFluxoDueDateLocal(raw) {
  if (!raw) return null;
  const str = String(raw).trim();
  const civilMatch = /^(\d{4})-(\d{2})-(\d{2})(?:T00:00:00(?:\.000)?Z)?$/.exec(str);
  if (civilMatch) {
    return new Date(Number(civilMatch[1]), Number(civilMatch[2]) - 1, Number(civilMatch[3]));
  }
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return null;
  const spStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(parsed);
  const [y, m, d] = spStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function computeFluxoCaixaProjetado({
  contasReceber = [],
  contasPagar = [],
  mesesProjecao = 6,
  referenceDate = new Date(),
} = {}) {
  const receberList = Array.isArray(contasReceber) ? contasReceber : [];
  const pagarList = Array.isArray(contasPagar) ? contasPagar : [];
  const amostraLimitada =
    receberList.length >= FLUXO_ENTITY_LIST_CAP
    || pagarList.length >= FLUXO_ENTITY_LIST_CAP;

  const toCents = (val) => Math.round(Number(val || 0) * 100);

  const recebidoCents = receberList
    .filter((c) => c?.status === 'Recebido')
    .reduce((sum, c) => sum + toCents(c.valor_recebido || c.valor), 0);
  const pagoCents = pagarList
    .filter((c) => c?.status === 'Pago')
    .reduce((sum, c) => sum + toCents(c.valor_pago || c.valor), 0);
  const saldoAtualCents = recebidoCents - pagoCents;
  const saldoAtual = saldoAtualCents / 100;

  const dados = [];
  let saldoAcumuladoCents = saldoAtualCents;
  const hoje = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);

  for (let i = 0; i < mesesProjecao; i++) {
    const mesRef = addMonths(hoje, i);
    const inicio = startOfMonth(mesRef);
    const fim = endOfMonth(mesRef);
    const mesNome = format(mesRef, 'MMM/yy');

    const receitaPrevistaCents = receberList
      .filter((c) => {
        if (c?.status !== 'Pendente' && c?.status !== 'Atrasado') return false;
        const dataVencimento = parseFluxoDueDateLocal(c.data_vencimento);
        return Boolean(dataVencimento && isWithinInterval(dataVencimento, { start: inicio, end: fim }));
      })
      .reduce((sum, c) => sum + toCents(c.valor), 0);

    const despesaPrevistaCents = pagarList
      .filter((c) => {
        if (c?.status !== 'Pendente' && c?.status !== 'Atrasado') return false;
        const dataVencimento = parseFluxoDueDateLocal(c.data_vencimento);
        return Boolean(dataVencimento && isWithinInterval(dataVencimento, { start: inicio, end: fim }));
      })
      .reduce((sum, c) => sum + toCents(c.valor), 0);

    const saldoMesCents = receitaPrevistaCents - despesaPrevistaCents;
    saldoAcumuladoCents += saldoMesCents;
    const saldoAcumulado = saldoAcumuladoCents / 100;

    dados.push({
      mes: mesNome,
      mesCompleto: format(mesRef, 'yyyy-MM'),
      receitaPrevista: receitaPrevistaCents / 100,
      despesaPrevista: despesaPrevistaCents / 100,
      saldoMes: saldoMesCents / 100,
      saldoAcumulado,
      deficitPrevisto: saldoAcumuladoCents < 0,
      alertaNivel: saldoAcumuladoCents < 0 ? 'crítico' : saldoAcumuladoCents < 1000000 ? 'alerta' : 'ok',
    });
  }

  const mesesDeficit = dados.filter((m) => m.deficitPrevisto);
  const piorCenario = mesesDeficit.length > 0
    ? mesesDeficit.reduce((worst, item) => (item.saldoAcumulado < worst.saldoAcumulado ? item : worst), mesesDeficit[0])
    : null;
  const maiorEntrada = dados.length > 0 ? Math.max(...dados.map((m) => m.receitaPrevista)) : 0;
  const maiorSaida = dados.length > 0 ? Math.max(...dados.map((m) => m.despesaPrevista)) : 0;

  return {
    projecao: dados,
    saldoAtual,
    mesesDeficit,
    piorCenario,
    maiorEntrada,
    maiorSaida,
    amostraLimitada,
  };
}

export default function FluxoCaixaProjetado({ windowMode = false }) {
  const [mesesProjecao] = useState(6);
  const { filterInContext, empresaAtual, grupoAtual, estaNoGrupo, createInContext } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const { user } = useUser();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  const scopeType = estaNoGrupo ? 'grupo' : 'empresa';
  const contextoValido = Boolean(groupId && (scopeType === 'grupo' || empresaId));
  const contextKey = `${user?.id || "anon"}:${groupId || "sem-grupo"}:${scopeType}:${empresaId || "grupo"}`;
  const canViewRelatorio = hasPermission("Financeiro", "Relatorios", "visualizar") ||
    hasPermission("Financeiro", "Fluxo Caixa", "visualizar") ||
    hasPermission("Financeiro", null, "visualizar");
  const canExportRelatorio = hasPermission("Financeiro", "Relatorios", "exportar") ||
    hasPermission("Financeiro", "Fluxo Caixa", "exportar") ||
    hasPermission("Financeiro", null, "exportar");

  const {
    data: contasReceber = [],
    isLoading: receberLoading,
    isError: receberError,
    error: receberErrorObj,
  } = useQuery({
    queryKey: ['contasReceber', 'fluxo-caixa-projetado', contextKey],
    queryFn: () => filterInContext('ContaReceber', {}, '-data_vencimento', FLUXO_QUERY_LIMIT),
    enabled: contextoValido && canViewRelatorio,
  });

  const {
    data: contasPagar = [],
    isLoading: pagarLoading,
    isError: pagarError,
    error: pagarErrorObj,
  } = useQuery({
    queryKey: ['contasPagar', 'fluxo-caixa-projetado', contextKey],
    queryFn: () => filterInContext('ContaPagar', {}, '-data_vencimento', FLUXO_QUERY_LIMIT),
    enabled: contextoValido && canViewRelatorio,
  });

  const {
    projecao,
    saldoAtual,
    mesesDeficit,
    piorCenario,
    maiorEntrada,
    maiorSaida,
    amostraLimitada,
  } = computeFluxoCaixaProjetado({ contasReceber, contasPagar, mesesProjecao });

  const fluxoCarregando = Boolean(contextoValido && canViewRelatorio && (receberLoading || pagarLoading));
  const receberErrStatus = Number(/** @type {any} */ (receberErrorObj)?.status);
  const pagarErrStatus = Number(/** @type {any} */ (pagarErrorObj)?.status);
  const fluxoNegado = !canViewRelatorio
    || (receberError && [401, 403].includes(receberErrStatus))
    || (pagarError && [401, 403].includes(pagarErrStatus));
  const fluxoIndisponivel = !contextoValido || receberError || pagarError || amostraLimitada;
  const exportDisabled = !contextoValido || !canExportRelatorio || fluxoNegado || fluxoIndisponivel || fluxoCarregando;

  const formatKpiMoney = (v) => {
    if (fluxoNegado) return "Sem acesso";
    if (fluxoIndisponivel) return "Indisponível";
    if (fluxoCarregando) return "Carregando...";
    return `R$ ${Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
  };

  const auditarRelatorio = async ({ acao, descricao, dadosNovos, sucesso = true }) => {
    if (!contextoValido) return;
    try {
      await createInContext('AuditLog', {
        acao,
        modulo: "Financeiro",
        entidade: "FluxoCaixaProjetado",
        descricao,
        usuario_id: user?.id || null,
        usuario: user?.full_name || user?.email || "Usuario local",
        empresa_id: scopeType === 'grupo' ? null : empresaId,
        group_id: groupId,
        grupo_id: groupId,
        tipo_auditoria: sucesso ? "operacional" : "seguranca",
        dados_novos: dadosNovos,
        sucesso,
        data_hora: new Date().toISOString()
      });
    } catch (error) {
      console.warn("Falha ao auditar fluxo de caixa projetado:", error);
    }
  };

  const confirmarExportacao = async ({ formato, quantidade }) => {
    if (exportDisabled) {
      await auditarRelatorio({
        acao: "Bloqueio",
        descricao: "Exportacao do fluxo de caixa projetado bloqueada por falta de contexto, permissao ou amostra confiavel.",
        dadosNovos: { formato, quantidade, mesesProjecao },
        sucesso: false
      });
      return false;
    }
    const confirmado = window.confirm(`Exportar fluxo de caixa projetado em ${formato} com ${quantidade} mes(es)?`);
    if (!confirmado) {
      await auditarRelatorio({
        acao: "Cancelamento",
        descricao: "Exportacao do fluxo de caixa projetado cancelada pelo usuario.",
        dadosNovos: { formato, quantidade, mesesProjecao },
        sucesso: false
      });
      return false;
    }
    return true;
  };

  const registrarExportacao = async ({ formato, quantidade }) => {
    await auditarRelatorio({
      acao: "Exportacao",
      descricao: "Exportacao do fluxo de caixa projetado.",
      dadosNovos: { formato, quantidade, mesesProjecao, saldoAtual }
    });
  };

  const containerClass = windowMode ? "w-full h-full flex flex-col overflow-auto" : "space-y-6";

  return (
    <div className={containerClass}>
      <div className={windowMode ? "p-6 space-y-6 flex-1 overflow-auto" : "space-y-6"}>
      {(!contextoValido || !canViewRelatorio) && (
        <Alert className="border-amber-300 bg-amber-50" data-permission="Financeiro.Relatorios.visualizar" data-context-required="true">
          <AlertTriangle className="h-5 w-5 text-amber-600" />
          <AlertDescription>
            {!contextoValido
              ? 'Selecione grupo e empresa para visualizar a previsao de caixa.'
              : 'Sem permissao para visualizar o fluxo de caixa projetado.'}
          </AlertDescription>
        </Alert>
      )}
      {(receberError || pagarError) && (
        <Alert className="border-red-300 bg-red-50" data-testid="fluxo-caixa-erro">
          <AlertTriangle className="h-5 w-5 text-red-600" />
          <AlertDescription>
            {fluxoNegado
              ? "Acesso negado ao consultar fluxo de caixa."
              : "Não foi possível carregar os títulos do fluxo de caixa neste momento."}
          </AlertDescription>
        </Alert>
      )}
      {!receberError && !pagarError && amostraLimitada && (
        <Alert className="border-amber-300 bg-amber-50" data-testid="fluxo-caixa-amostra-limitada">
          <AlertTriangle className="h-5 w-5 text-amber-600" />
          <AlertDescription>
            Amostra limitada ao teto de 500 registros da consulta; projeções, gráficos e exportação estão indisponíveis até consulta paginada.
          </AlertDescription>
        </Alert>
      )}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Fluxo de Caixa Projetado ({mesesProjecao} meses)</h2>
          <p className="text-sm text-slate-600">Previsão de entradas e saídas com IA</p>
        </div>
        <ExportMenu 
          data={projecao}
          fileName="fluxo_caixa_projetado" 
          title="Fluxo de Caixa Projetado"
          module="Financeiro"
          section="Relatorios"
          disabled={exportDisabled}
          onBeforeExport={confirmarExportacao}
          onExport={registrarExportacao}
          data-permission="Financeiro.Relatorios.exportar"
          data-context-required="true"
          columns={[
            { header: 'Mês', accessor: 'mes' },
            { header: 'Receita Prevista', accessor: 'receitaPrevista' },
            { header: 'Despesa Prevista', accessor: 'despesaPrevista' },
            { header: 'Saldo do Mês', accessor: 'saldoMes' },
            { header: 'Saldo Acumulado', accessor: 'saldoAcumulado' },
            { header: 'Status', accessor: 'alertaNivel' },
            { header: 'Grupo', accessor: 'group_id' },
            { header: 'Empresa', accessor: 'empresa_id' },
          ]}
        />
      </div>

      {/* Alertas Críticos */}
      {!fluxoNegado && !fluxoIndisponivel && !fluxoCarregando && mesesDeficit.length > 0 && (
        <Card className="border-0 shadow-md bg-red-50 border-red-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-8 h-8 text-red-600" />
              <div>
                <p className="font-semibold text-red-900">⚠️ Alerta de Déficit Previsto</p>
                <p className="text-sm text-red-700">
                  {mesesDeficit.length} mês(es) com saldo negativo previsto: {mesesDeficit.map(m => m.mes).join(', ')}
                </p>
                <p className="text-xs text-red-600 mt-1">
                  Pior cenário: {piorCenario?.mes} com saldo de R$ {piorCenario?.saldoAcumulado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-0 shadow-md">
          <CardContent className="p-4">
            <div>
              <p className="text-sm text-slate-600">Saldo Atual (Caixa)</p>
              <p className={`text-2xl font-bold ${saldoAtual >= 0 ? 'text-emerald-600' : 'text-red-600'}`} data-testid="kpi-fluxo-saldo-atual">
                {formatKpiMoney(saldoAtual)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Calculado em tempo real
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-4">
            <div>
              <p className="text-sm text-slate-600">Saldo Projetado (6 meses)</p>
              <p className={`text-2xl font-bold ${(projecao[projecao.length - 1]?.saldoAcumulado || 0) >= 0 ? 'text-blue-600' : 'text-orange-600'}`} data-testid="kpi-fluxo-saldo-projetado">
                {formatKpiMoney(projecao[projecao.length - 1]?.saldoAcumulado || 0)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Projeção para {projecao[projecao.length - 1]?.mes}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-4">
            <div>
              <p className="text-sm text-slate-600">Maior Entrada Prevista</p>
              <p className="text-2xl font-bold text-green-600" data-testid="kpi-fluxo-maior-entrada">
                {formatKpiMoney(maiorEntrada)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Melhor mês de recebimento
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-md">
          <CardContent className="p-4">
            <div>
              <p className="text-sm text-slate-600">Maior Saída Prevista</p>
              <p className="text-2xl font-bold text-red-600" data-testid="kpi-fluxo-maior-saida">
                {formatKpiMoney(maiorSaida)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Pico de despesas
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Gráfico de Projeção */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle>Projeção de Saldo Acumulado</CardTitle>
        </CardHeader>
        <CardContent>
          {(fluxoNegado || fluxoIndisponivel) ? (
            <p className="text-sm text-slate-500 py-8 text-center" data-testid="fluxo-caixa-grafico-indisponivel">
              {fluxoNegado ? "Sem acesso ao fluxo de caixa." : "Gráfico indisponível para a amostra atual."}
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={350}>
              <AreaChart data={projecao}>
                <defs>
                  <linearGradient id="colorSaldo" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="mes" />
                <YAxis />
                <Tooltip
                  formatter={(value) => `R$ ${Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                />
                <Legend />
                <ReferenceLine y={0} stroke="#ef4444" strokeDasharray="3 3" label="Linha de Déficit" />
                <Area 
                  type="monotone" 
                  dataKey="saldoAcumulado" 
                  stroke="#3b82f6" 
                  fillOpacity={1} 
                  fill="url(#colorSaldo)"
                  name="Saldo Acumulado"
                  strokeWidth={3}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Tabela Detalhada */}
      <Card className="border-0 shadow-md">
        <CardHeader>
          <CardTitle>Projeção Mês a Mês</CardTitle>
        </CardHeader>
        <CardContent>
          {(fluxoNegado || fluxoIndisponivel) ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              {fluxoNegado ? "Sem acesso ao fluxo de caixa." : "Tabela indisponível para a amostra atual."}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead>Mês</TableHead>
                    <TableHead className="text-right">Receita Prevista</TableHead>
                    <TableHead className="text-right">Despesa Prevista</TableHead>
                    <TableHead className="text-right">Saldo do Mês</TableHead>
                    <TableHead className="text-right">Saldo Acumulado</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {projecao.map((mes, idx) => (
                    <TableRow key={idx} className={`hover:bg-slate-50 ${mes.deficitPrevisto ? 'bg-red-50' : ''}`}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-slate-400" />
                          {mes.mes}
                        </div>
                      </TableCell>
                      <TableCell className="text-right text-green-600 font-semibold">
                        <div className="flex items-center justify-end gap-1">
                          <TrendingUp className="w-3 h-3" />
                          R$ {mes.receitaPrevista.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </div>
                      </TableCell>
                      <TableCell className="text-right text-red-600 font-semibold">
                        <div className="flex items-center justify-end gap-1">
                          <TrendingDown className="w-3 h-3" />
                          R$ {mes.despesaPrevista.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </div>
                      </TableCell>
                      <TableCell className={`text-right font-bold ${mes.saldoMes >= 0 ? 'text-blue-600' : 'text-orange-600'}`}>
                        R$ {mes.saldoMes.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className={`text-right font-bold text-lg ${mes.saldoAcumulado >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                        R$ {mes.saldoAcumulado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell>
                        {mes.alertaNivel === 'crítico' && (
                          <Badge className="bg-red-100 text-red-700">
                            <AlertTriangle className="w-3 h-3 mr-1" />
                            Déficit
                          </Badge>
                        )}
                        {mes.alertaNivel === 'alerta' && (
                          <Badge className="bg-yellow-100 text-yellow-700">
                            <AlertTriangle className="w-3 h-3 mr-1" />
                            Atenção
                          </Badge>
                        )}
                        {mes.alertaNivel === 'ok' && (
                          <Badge className="bg-green-100 text-green-700">Saudável</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
