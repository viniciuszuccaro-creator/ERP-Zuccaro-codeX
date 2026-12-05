import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/components/ui/use-toast";
import { Map, Route, Zap, MapPin, Clock, TrendingUp, AlertCircle, Package, FileText, ArrowUp, ArrowDown } from "lucide-react";
import useContextoVisual from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { useUser } from "@/components/lib/UserContext";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  buildRotaRecord,
  otimizarRotaAvancada,
  reordenarPontosRota,
  resolveCoordenadas,
} from "@/components/lib/roteirizacaoPolicy";
import { filterEntregasList, listCidadesFromEntregas } from "@/components/lib/expedicaoEntregaPolicy";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";

export default function RoteirizacaoMapa({ entregas = [], motoristas = [], veiculos = [], windowMode = false }) {
  const [entregasSelecionadas, setEntregasSelecionadas] = useState([]);
  const [rotaOtimizada, setRotaOtimizada] = useState(null);
  const [motoristaSelecionado, setMotoristaSelecionado] = useState("");
  const [veiculoSelecionado, setVeiculoSelecionado] = useState("");
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [cidadeFiltro, setCidadeFiltro] = useState("todas");
  const [soFuturas, setSoFuturas] = useState(true);
  const [dataDe, setDataDe] = useState("");
  const [dataAte, setDataAte] = useState("");
  const [clienteIdFiltro, setClienteIdFiltro] = useState("todos");

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { empresaAtual, grupoAtual, createInContext, updateInContext } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const { user } = useUser();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  const contextoValido = Boolean(groupId && empresaId);
  const canOptimizeRoute = hasPermission("Expedicao", "Rotas", "editar") || hasPermission("Expedicao", "Roteirizacao", "editar") || hasPermission("Expedicao", "Rotas", "criar");
  const canCreateRomaneio = hasPermission("Expedicao", "Romaneios", "criar") || hasPermission("Expedicao", "Romaneio", "criar");

  const auditRota = async ({ acao, sucesso = true, motivo = null, detalhes = {} }) => {
    try {
      await base44.entities.AuditLog.create({
        acao,
        modulo: "Expedicao",
        entidade: "Roteirizacao",
        tipo_auditoria: sucesso ? "operacional" : "seguranca",
        usuario_id: user?.id || user?.email || null,
        usuario_nome: user?.full_name || user?.email || "Sistema",
        group_id: groupId,
        grupo_id: groupId,
        empresa_id: empresaId,
        resultado: sucesso ? "sucesso" : "bloqueado",
        motivo,
        detalhes,
        data_hora: new Date().toISOString()
      });
    } catch (error) {
      console.warn("Falha ao auditar roteirizacao", error);
    }
  };

  const entregasContextuais = (!contextoValido
    ? []
    : entregas.filter(e => {
      if (empresaId && e.empresa_id && e.empresa_id !== empresaId && e.empresa_responsavel_id !== empresaId) return false;
      if (groupId && e.group_id && e.group_id !== groupId) return false;
      return true;
    }));

  const cidadesDisponiveis = listCidadesFromEntregas(entregasContextuais);
  const clientesDisponiveis = React.useMemo(() => {
    const map = new globalThis.Map();
    for (const e of entregasContextuais) {
      if (e?.cliente_id && !map.has(String(e.cliente_id))) {
        map.set(String(e.cliente_id), e.cliente_nome || e.cliente_id);
      }
    }
    return [...map.entries()].map(([id, nome]) => ({ id, nome }));
  }, [entregasContextuais]);
  const entregasFiltradas = filterEntregasList(entregasContextuais, {
    empresaId,
    cidade: cidadeFiltro !== "todas" ? cidadeFiltro : "",
    clienteId: clienteIdFiltro !== "todos" ? clienteIdFiltro : "",
    dataDe,
    dataAte,
    soFuturas,
  });

  const handleSelecionarEntrega = (entrega) => {
    if (entregasSelecionadas.find(e => e.id === entrega.id)) {
      setEntregasSelecionadas(entregasSelecionadas.filter(e => e.id !== entrega.id));
    } else {
      setEntregasSelecionadas([...entregasSelecionadas, entrega]);
    }
  };

  const handleOtimizarRota = async () => {
    if (!contextoValido || !canOptimizeRoute) {
      await auditRota({ acao: "Rota.otimizar.bloqueado", sucesso: false, motivo: !contextoValido ? "contexto_obrigatorio" : "permissao_negada" });
      toast({ title: "Acesso bloqueado", description: "Selecione um contexto e verifique sua permissão para otimizar rotas.", variant: "destructive" });
      return;
    }

    if (entregasSelecionadas.length === 0) {
      toast({
        title: "⚠️ Nenhuma entrega selecionada",
        description: "Selecione pelo menos uma entrega para otimizar",
        variant: "destructive"
      });
      return;
    }

    if (!empresaId) {
      toast({
        title: "Empresa obrigatoria",
        description: "Selecione a empresa operacional para otimizar e gravar a rota.",
        variant: "destructive"
      });
      return;
    }

    setIsOptimizing(true);

    try {
      const origem = resolveCoordenadas(empresaAtual?.endereco || empresaAtual) || {
        latitude: -23.550520,
        longitude: -46.633308,
      };
      const veiculo = veiculos.find((item) => item.id === veiculoSelecionado) || {};
      const resultadoOtimizado = otimizarRotaAvancada({
        origem,
        entregas: entregasSelecionadas,
        veiculo,
        parametros: {
          priorizar_urgencia: true,
          considerar_janela_horario: true,
          tempo_medio_entrega_minutos: 15,
          velocidade_media_kmh: 40,
        },
      });

      setRotaOtimizada(resultadoOtimizado);
      await auditRota({
        acao: "Rota.otimizar",
        detalhes: {
          entregas: resultadoOtimizado.pontos.length,
          distancia_total_km: resultadoOtimizado.distancia_total_km,
          tempo_estimado_minutos: resultadoOtimizado.tempo_estimado_minutos,
          alertas: resultadoOtimizado.alertas,
        },
      });

      toast({
        title: resultadoOtimizado.alertas?.length ? "Rota otimizada com alertas" : "✅ Rota otimizada!",
        description: `${resultadoOtimizado.pontos.length} entregas • ${resultadoOtimizado.distancia_total_km.toFixed(1)} km • ${resultadoOtimizado.tempo_estimado_minutos} min${resultadoOtimizado.alertas?.[0] ? ` • ${resultadoOtimizado.alertas[0]}` : ""}`,
        variant: resultadoOtimizado.alertas?.length ? "destructive" : "default",
      });
    } catch (error) {
      await auditRota({ acao: "Rota.otimizar.bloqueado", sucesso: false, motivo: error?.message || "erro_otimizacao" });
      toast({
        title: "Falha na otimizacao",
        description: error?.message || "Nao foi possivel otimizar a rota.",
        variant: "destructive",
      });
    } finally {
      setIsOptimizing(false);
    }
  };

  const moverPonto = (fromIndex, direction) => {
    if (!rotaOtimizada?.pontos) return;
    const toIndex = fromIndex + direction;
    const pontos = reordenarPontosRota(rotaOtimizada.pontos, fromIndex, toIndex);
    setRotaOtimizada({ ...rotaOtimizada, pontos, ajuste_manual: true });
  };

  const handleGerarRomaneio = async () => {
    if (!contextoValido || !canCreateRomaneio) {
      await auditRota({ acao: "Rota.gerar_romaneio.bloqueado", sucesso: false, motivo: !contextoValido ? "contexto_obrigatorio" : "permissao_negada" });
      toast({ title: "Acesso bloqueado", description: "Selecione um contexto e verifique sua permissão para gerar romaneio.", variant: "destructive" });
      return;
    }

    if (!rotaOtimizada || !motoristaSelecionado || !veiculoSelecionado) {
      toast({
        title: "⚠️ Dados incompletos",
        description: "Selecione motorista, veículo e otimize a rota antes de gerar o romaneio.",
        variant: "destructive"
      });
      return;
    }

    if (!empresaId) {
      toast({
        title: "Empresa obrigatoria",
        description: "A rota operacional exige empresa selecionada.",
        variant: "destructive"
      });
      return;
    }

    if (!window.confirm("Confirmar criacao da rota e do romaneio para as entregas selecionadas?")) {
      await auditRota({ acao: "Rota.gerar_romaneio.cancelado", sucesso: false, motivo: "confirmacao_cancelada", detalhes: { entregas: rotaOtimizada.pontos.length } });
      return;
    }

    try {
      const motoristaRota = motoristas.find((m) => m.id === motoristaSelecionado);
      const veiculoRota = veiculos.find((v) => v.id === veiculoSelecionado);
      const rotaPayload = buildRotaRecord({
        otimizacao: rotaOtimizada,
        motorista: motoristaRota,
        veiculo: veiculoRota,
        empresaId,
        groupId,
        dataRota: new Date().toISOString().split('T')[0],
        usuario: user?.full_name || user?.email || "Sistema",
      });

      const rota = await createInContext("Rota", rotaPayload);

      const romaneio = await createInContext("Romaneio", {
        empresa_id: empresaId,
        group_id: groupId,
        grupo_id: groupId,
        data_romaneio: new Date().toISOString().split('T')[0],
        motorista_id: motoristaSelecionado,
        motorista: motoristaRota?.nome_completo || motoristaRota?.nome || motoristaRota?.full_name || '',
        veiculo_id: veiculoSelecionado,
        veiculo: veiculoRota?.descricao || veiculoRota?.modelo || veiculoRota?.placa || veiculoSelecionado,
        placa: veiculoRota?.placa || '',
        rota_id: rota.id,
        entregas_ids: rotaOtimizada.pontos.map(p => p.id),
        quantidade_entregas: rotaOtimizada.pontos.length,
        distancia_total_km: rotaOtimizada.distancia_total_km,
        tempo_previsto_minutos: rotaOtimizada.tempo_estimado_minutos,
        status: 'Aberto',
        criado_por: user?.full_name || user?.email || "Sistema"
      });

      for (const ponto of rotaOtimizada.pontos) {
        await updateInContext("Entrega", ponto.id, {
          group_id: groupId,
          grupo_id: groupId,
          empresa_id: empresaId || ponto.empresa_id,
          rota_id: rota.id,
          romaneio_id: romaneio.id,
          motorista_id: motoristaSelecionado,
          motorista: motoristaRota?.nome_completo || motoristaRota?.nome || motoristaRota?.full_name || '',
          veiculo: veiculoRota?.descricao || veiculoRota?.modelo || veiculoRota?.placa || veiculoSelecionado,
          placa: veiculoRota?.placa || '',
          sequencia_rota: ponto.sequencia || ponto.ordem_sequencia,
          status: 'Pronto para Expedir'
        });
      }

      queryClient.invalidateQueries({ queryKey: ['entregas'] });
      queryClient.invalidateQueries({ queryKey: ['rotas'] });
      queryClient.invalidateQueries({ queryKey: ['romaneios'] });

      await auditRota({ acao: "Rota.gerar_romaneio", detalhes: { rota_id: rota.id, romaneio_id: romaneio.id, entregas: rotaOtimizada.pontos.length } });

      toast({
        title: "✅ Romaneio gerado!",
        description: `Rota "${rota.codigo_rota || rota.nome_rota}" com ${rotaOtimizada.pontos.length} entregas criada.`
      });

      setEntregasSelecionadas([]);
      setRotaOtimizada(null);
      setMotoristaSelecionado("");
      setVeiculoSelecionado("");

    } catch (error) {
      await auditRota({ acao: "Rota.gerar_romaneio.erro", sucesso: false, motivo: error?.message || "erro_salvar" });
      console.error("Erro ao gerar romaneio:", error);
      toast({
        title: "❌ Erro ao gerar romaneio",
        description: error?.message || "Ocorreu um erro ao salvar a rota e o romaneio. Tente novamente.",
        variant: "destructive"
      });
    }
  };

  const entregasPendentes = entregasFiltradas.filter(e =>
    e.status === 'Aguardando Separação' ||
    e.status === 'Pronto para Expedir' ||
    e.status === 'Aguardando Separacao' ||
    e.status === 'Pronto para Expedir'
  );

  const containerClass = windowMode ? "w-full h-full flex flex-col overflow-auto" : "space-y-6";

  return (
    <div className={containerClass} data-permission="Expedicao.Rotas.visualizar" data-context-required="true">
      <div className={windowMode ? "p-6 space-y-6 flex-1" : "space-y-6"}>
      <Card className="border-2 border-blue-200">
        <CardHeader className="bg-gradient-to-r from-blue-50 to-purple-50 border-b">
          <CardTitle className="flex items-center gap-2">
            <Map className="w-6 h-6 text-blue-600" />
            Planejamento de Rotas
          </CardTitle>
          <p className="text-sm text-slate-600 mt-1">
            Selecione entregas, otimize a sequência e gere um romaneio
          </p>
        </CardHeader>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-700">
                <Package className="w-4 h-4 inline mr-1" />
                <strong>{entregasPendentes.length}</strong> entrega(s) pendente(s)
              </p>
              {entregasPendentes.length > 0 && (
                <p className="text-xs text-slate-500 mt-1">
                  Peso total aproximado: {entregasPendentes.reduce((sum, e) => sum + (e.peso_total_kg || 0), 0).toFixed(2)} kg
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* ENTREGAS DISPONÍVEIS */}
        <Card className="border-0 shadow-md lg:col-span-1">
          <CardHeader className="bg-slate-50 border-b">
            <CardTitle className="text-base">
              Entregas Disponíveis ({entregasPendentes.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-3 max-h-[600px] overflow-y-auto" data-testid="roteirizacao-entregas-filtros" data-action="Expedicao.rota.filtro-entregas">
            <div className="grid grid-cols-1 gap-2" data-testid="roteirizacao-filtros-estruturados">
              <Select value={cidadeFiltro} onValueChange={setCidadeFiltro}>
                <SelectTrigger className="h-8" data-testid="roteirizacao-filtro-cidade">
                  <SelectValue placeholder="Cidade" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todas as cidades</SelectItem>
                  {cidadesDisponiveis.map((cidade) => (
                    <SelectItem key={cidade} value={cidade}>{cidade}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={clienteIdFiltro} onValueChange={setClienteIdFiltro}>
                <SelectTrigger className="h-8" data-testid="roteirizacao-filtro-cliente">
                  <SelectValue placeholder="Cliente" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os clientes</SelectItem>
                  {clientesDisponiveis.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input type="date" value={dataDe} onChange={(e) => setDataDe(e.target.value)} className="h-8" data-testid="roteirizacao-data-de" aria-label="Data entrega de" />
              <Input type="date" value={dataAte} onChange={(e) => setDataAte(e.target.value)} className="h-8" data-testid="roteirizacao-data-ate" aria-label="Data entrega até" />
              <label className="flex items-center gap-2 text-xs text-slate-700" data-testid="roteirizacao-so-futuras">
                <Checkbox
                  checked={soFuturas}
                  onCheckedChange={(checked) => setSoFuturas(checked === true)}
                  aria-label="Só entregas futuras"
                />
                Só entregas futuras
              </label>
            </div>
            {!contextoValido && (
              <Alert className="border-red-300 bg-red-50 text-red-800">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>Selecione grupo e empresa para roteirizar entregas.</AlertDescription>
              </Alert>
            )}
            {entregasPendentes.length === 0 ? (
              <p className="text-sm text-slate-500 text-center" role="status" aria-live="polite">Nenhuma entrega disponível para roteirização.</p>
            ) : (
              entregasPendentes.map(entrega => {
                const selecionada = entregasSelecionadas.find(e => e.id === entrega.id);
                return (
                  <Card
                    key={entrega.id}
                    className={`cursor-pointer transition-all ${
                      selecionada
                        ? 'border-2 border-blue-500 bg-blue-50'
                        : 'border hover:border-blue-300'
                    }`}
                    onClick={() => contextoValido && canOptimizeRoute && handleSelecionarEntrega(entrega)}
                    data-permission="Expedicao.Rotas.editar"
                    data-context-required="true"
                  >
                    <CardContent className="p-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="font-semibold text-sm">{entrega.cliente_nome}</p>
                          <p className="text-xs text-slate-600 mt-1">
                            {entrega.endereco_entrega_completo?.logradouro}, {entrega.endereco_entrega_completo?.numero} - {entrega.endereco_entrega_completo?.cidade || 'Endereço incompleto'}
                          </p>
                          {selecionada && (
                            <Badge className="mt-2 text-xs bg-blue-600">
                              #{rotaOtimizada?.pontos.find(p => p.id === entrega.id)?.sequencia || (entregasSelecionadas.findIndex(e => e.id === entrega.id) + 1)}
                            </Badge>
                          )}
                        </div>
                        {selecionada && (
                          <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center">
                            <span className="text-white text-xs">✓</span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* CONFIGURAÇÃO E OTIMIZAÇÃO */}
        <Card className="border-0 shadow-md lg:col-span-2">
          <CardHeader className="bg-slate-50 border-b">
            <CardTitle className="text-base">Configuração da Rota</CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="motorista-select">Motorista *</Label>
                <Select value={motoristaSelecionado} onValueChange={setMotoristaSelecionado}>
                  <SelectTrigger id="motorista-select"><SelectValue placeholder="Selecione…" /></SelectTrigger>
                  <SelectContent>
                    {motoristas?.map(m => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.nome_completo}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="veiculo-select">Veículo *</Label>
                <Select value={veiculoSelecionado} onValueChange={setVeiculoSelecionado}>
                  <SelectTrigger id="veiculo-select"><SelectValue placeholder="Selecione…" /></SelectTrigger>
                  <SelectContent>
                    {veiculos?.map(v => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.modelo} - {v.placa}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* ENTREGAS SELECIONADAS */}
            <Card className="border-blue-200 bg-blue-50">
              <CardContent className="p-4">
                <p className="font-semibold text-blue-900 mb-2">
                  {entregasSelecionadas.length} entrega(s) selecionada(s)
                </p>
                {entregasSelecionadas.length > 0 && (
                  <div className="flex gap-2 flex-wrap max-h-40 overflow-y-auto">
                    {entregasSelecionadas.map((e) => (
                      <Badge key={e.id} variant="outline" className="text-xs px-2 py-1 flex items-center">
                        #{rotaOtimizada?.pontos.find(p => p.id === e.id)?.sequencia || (entregasSelecionadas.findIndex(sel => sel.id === e.id) + 1)} - {e.cliente_nome}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* BOTÃO OTIMIZAR */}
            <Button
              onClick={handleOtimizarRota}
              disabled={!contextoValido || !canOptimizeRoute || entregasSelecionadas.length === 0 || isOptimizing}
              data-action="Rota.otimizar"
              data-permission="Expedicao.Rotas.editar"
              data-context-required="true"
              data-sensitive="true"
              className="w-full bg-purple-600 hover:bg-purple-700"
              size="lg"
            >
              {isOptimizing ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  Otimizando...
                </>
              ) : (
                <>
                  <MapPin className="w-5 h-5 mr-2" />
                  🚀 Otimizar Rota
                </>
              )}
            </Button>

            {/* RESULTADO DA OTIMIZAÇÃO */}
            {rotaOtimizada && (
              <Card className="border-green-300 bg-green-50">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-3 bg-green-600 rounded-lg">
                      <Zap className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <p className="font-bold text-green-900">Rota Otimizada!</p>
                      <p className="text-sm text-green-700">
                        Algoritmo: {rotaOtimizada.algoritmo}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <p className="text-xs text-green-700">Entregas:</p>
                      <p className="text-xl font-bold text-green-900">
                        {rotaOtimizada.pontos.length}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-green-700">Distância:</p>
                      <p className="text-xl font-bold text-green-900">
                        {rotaOtimizada.distancia_total_km.toFixed(1)} km
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-green-700">Tempo Estimado:</p>
                      <p className="text-xl font-bold text-green-900">
                        {Math.floor(rotaOtimizada.tempo_estimado_minutos / 60)}h {rotaOtimizada.tempo_estimado_minutos % 60}min
                      </p>
                    </div>
                  </div>

                  {Array.isArray(rotaOtimizada.alertas) && rotaOtimizada.alertas.length > 0 && (
                    <Alert className="mt-4 border-amber-300 bg-amber-50">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        {rotaOtimizada.alertas.join(' ')}
                      </AlertDescription>
                    </Alert>
                  )}

                  {/* SEQUÊNCIA OTIMIZADA */}
                  <div className="mt-4 pt-4 border-t border-green-300">
                    <p className="font-semibold text-green-900 mb-3">Sequência Otimizada:</p>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {rotaOtimizada.pontos.map((ponto, index) => (
                        <div key={ponto.id} className="flex items-center gap-3 p-2 bg-white rounded">
                          <Badge className="bg-green-600">#{ponto.sequencia}</Badge>
                          <div className="flex-1">
                            <p className="font-medium text-sm">{ponto.cliente_nome}</p>
                            <p className="text-xs text-slate-600">
                              {ponto.endereco_entrega_completo?.cidade || 'Cidade não informada'}
                              {ponto.prioridade ? ` • ${ponto.prioridade}` : ''}
                              {ponto.peso_kg ? ` • ${ponto.peso_kg} kg` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button type="button" size="icon" variant="ghost" disabled={index === 0} onClick={() = aria-label="Mover para cima"> moverPonto(index, -1)} aria-label="Mover para cima">
                              <ArrowUp className="w-4 h-4"  aria-hidden />
                            </Button>
                            <Button type="button" size="icon" variant="ghost" disabled={index === rotaOtimizada.pontos.length - 1} onClick={() = aria-label="Mover para baixo"> moverPonto(index, 1)} aria-label="Mover para baixo">
                              <ArrowDown className="w-4 h-4"  aria-hidden />
                            </Button>
                          </div>
                          <div className="text-right text-xs text-slate-600">
                            {ponto.distancia_anterior_km > 0 && (
                              <span>+{ponto.distancia_anterior_km.toFixed(1)} km</span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* BOTÃO GERAR ROMANEIO */}
                  <Button
                    onClick={handleGerarRomaneio}
                    disabled={!contextoValido || !canCreateRomaneio || !motoristaSelecionado || !veiculoSelecionado}
                    data-action="Rota.gerar_romaneio"
                    data-permission="Expedicao.Romaneios.criar"
                    data-context-required="true"
                    data-sensitive="true"
                    className="w-full mt-4 bg-blue-600 hover:bg-blue-700"
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    Gerar Romaneio e Criar Rota
                  </Button>
                </CardContent>
              </Card>
            )}
          </CardContent>
        </Card>
      </div>
      </div>
    </div>
  );
}
