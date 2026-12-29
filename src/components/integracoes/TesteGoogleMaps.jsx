import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { MapPin, Navigation, CheckCircle, AlertCircle, Send } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { useUser } from "@/components/lib/UserContext";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";

/**
 * Teste de Integração Google Maps API
 * V21.1.2 - WINDOW MODE READY
 */
/** @param {{configuracao?: {integracao_maps?: {api_key?: string, ativa?: boolean}}, windowMode?: boolean}} props */
export default function TesteGoogleMaps({ configuracao, windowMode = false }) {
  const [testando, setTestando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [enderecoTeste, setEnderecoTeste] = useState("Av. Paulista, 1000 - São Paulo, SP");

  const { toast } = useToast();
  const { user } = useUser();
  const { contextoCanonico, contextoValido: escopoValido, isLoading, createInContext } = useContextoVisual();
  const { isAdmin, hasPermission } = usePermissions();

  const { groupId, empresaId } = contextoCanonico;
  const contextoValido = Boolean(user?.id && escopoValido && !isLoading);
  const podeTestar = isAdmin() || hasPermission("Sistema", "Integracoes", "executar") || hasPermission("Sistema", "Integrações", "executar");
  const scopeKey = JSON.stringify([user?.id, groupId, empresaId, contextoValido, podeTestar]);
  React.useEffect(() => { setResultado(null); }, [scopeKey]);

  const auditarTeste = async (acao, descricao, dadosNovos = null) => {
    try {
      await createInContext("AuditLog", {
        usuario: user?.full_name || user?.email || "Usuario local",
        usuario_id: user?.id || null,
        empresa_id: empresaId,
        group_id: groupId,
        acao,
        modulo: "Integracoes",
        entidade: "TesteGoogleMaps",
        descricao,
        dados_novos: dadosNovos,
        sucesso: !/^(Bloqueio|Erro)/.test(acao),
        data_hora: new Date().toISOString(),
      });
    } catch (error) {
      console.warn("Falha ao auditar teste de Google Maps:", error);
    }
  };

  const executarTeste = async () => {
    if (!contextoValido) {
      toast({
        title: "Contexto obrigatorio",
        description: "Selecione grupo ou empresa antes de testar Maps.",
        variant: "destructive"
      });
      await auditarTeste("Bloqueio sem contexto", "Tentativa de testar Google Maps sem grupo ou empresa.", { endereco_informado: Boolean(enderecoTeste) });
      return;
    }
    if (!podeTestar) {
      toast({
        title: "Permissao negada",
        description: "Seu perfil não permite executar testes de integrações.",
        variant: "destructive"
      });
      await auditarTeste("Bloqueio por permissao", "Tentativa de testar Google Maps sem permissao.", { endereco_informado: Boolean(enderecoTeste) });
      return;
    }
    if (!enderecoTeste) {
      toast({
        title: "❌ Erro",
        description: "Informe um endereço para testar",
        variant: "destructive"
      });
      return;
    }

    setTestando(true);
    setResultado(null);

    try {
      // Simular geocodificação

      const lat = -23.5505;
      const lng = -46.6333;

      const geocodingSimulado = {
        endereco: enderecoTeste,
        latitude: lat,
        longitude: lng,
        precisao: 'Exemplo',
        componentes: {
          rua: 'Av. Paulista',
          numero: '1000',
          bairro: 'Bela Vista',
          cidade: 'São Paulo',
          estado: 'SP',
          cep: '01310-100'
        }
      };

      // Simular cálculo de rota
      const rotaSimulada = {
        distancia_km: 15,
        tempo_minutos: 30
      };

      setResultado({
        scopeKey,
        status: "simulado",
        geocoding: geocodingSimulado,
        rota: rotaSimulada
      });
      await auditarTeste("Teste Google Maps", "Teste simulado de geocodificacao e rota executado.", {
        endereco_informado: Boolean(enderecoTeste),
        simulacao: true,
      });

      toast({
        title: "Simulação concluída",
        description: "O Google Maps não foi consultado."
      });
    } catch (error) {
      console.warn("[TesteGoogleMaps] Falha na simulacao:", error);
      setResultado({ status: 'error', scopeKey, mensagem: 'Não foi possível concluir o teste do Google Maps.' });
      await auditarTeste("Erro Teste Google Maps", "Falha no teste simulado de Google Maps.", { endereco_informado: Boolean(enderecoTeste), tipo_erro: error?.name || 'Error' });
      toast({
        title: "Erro no teste",
        description: "Não foi possível concluir o teste do Google Maps.",
        variant: "destructive"
      });
    } finally {
      setTestando(false);
    }
  };

  return (
    <div className={`w-full h-full space-y-4 ${windowMode ? 'overflow-auto p-6 bg-white' : ''}`}>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="w-5 h-5" />
            Testar Google Maps API
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert className="border-amber-300 bg-amber-50">
            <AlertCircle className="h-5 w-5 text-amber-600" />
            <AlertDescription>
              <strong>🧪 Modo de Simulação</strong><br />
              Esta integração está em modo de teste. Para ativar a API real do Google Maps, 
              configure a API Key nas Configurações do Sistema.
            </AlertDescription>
          </Alert>

          <div>
            <Label htmlFor="endereco_teste">Endereço para Teste</Label>
            <Input
              id="endereco_teste"
              value={enderecoTeste}
              onChange={(e) => setEnderecoTeste(e.target.value)}
              placeholder="Digite um endereço completo…"
              maxLength={200}
              disabled={!contextoValido || !podeTestar}
              data-action="Integracoes.TesteGoogleMaps.enderecoTeste"
              data-permission="Sistema.Integracoes.executar"
              data-context-required="group-or-company"
            />
          </div>

          <div className="p-3 bg-blue-50 rounded border border-blue-200">
            <p className="text-sm text-blue-900">
              <strong>API Key:</strong> {configuracao?.integracao_maps?.api_key ? '••••••••••••' : 'Não configurada'}
            </p>
            <p className="text-sm text-blue-900">
              <strong>Status:</strong> {configuracao?.integracao_maps?.ativa ? '✅ Ativa' : '⚠️ Inativa'}
            </p>
          </div>

          <Button
            onClick={executarTeste}
            disabled={testando || !contextoValido || !podeTestar}
            className="min-h-11 w-full bg-red-600 hover:bg-red-700"
            data-action="Integracoes.TesteGoogleMaps.executar"
            data-permission="Sistema.Integracoes.executar"
            data-context-required="group-or-company"
            data-sensitive="true"
          >
            {testando ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                Simulando…
              </>
            ) : (
              <>
                <Send className="w-4 h-4 mr-2" />
                Simular geocodificação e rota
              </>
            )}
          </Button>

          {contextoValido && podeTestar && resultado?.scopeKey === scopeKey && resultado.status === 'simulado' && (
            <Card className="bg-green-50 border-green-200">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center gap-2 text-green-900 font-semibold">
                  <CheckCircle className="w-5 h-5" />
                  Simulação · Google Maps não consultado
                </div>

                <div className="space-y-2 text-sm text-green-800">
                  <div className="bg-white p-3 rounded border">
                    <p className="font-semibold mb-1">📍 Geocodificação:</p>
                    <p><strong>Endereço:</strong> {resultado.geocoding.endereco}</p>
                    <p><strong>Coordenadas:</strong> {resultado.geocoding.latitude.toFixed(6)}, {resultado.geocoding.longitude.toFixed(6)}</p>
                    <p><strong>Precisão:</strong> {resultado.geocoding.precisao}</p>
                  </div>

                  <div className="bg-white p-3 rounded border">
                    <p className="font-semibold mb-1">🚚 Cálculo de Rota:</p>
                    <p><strong>Distância:</strong> {resultado.rota.distancia_km} km</p>
                    <p><strong>Tempo Estimado:</strong> {resultado.rota.tempo_minutos} min</p>
                    <Badge className="bg-green-600 mt-2">Rota de exemplo</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {contextoValido && podeTestar && resultado?.scopeKey === scopeKey && resultado.status === 'error' && (
            <Card className="bg-red-50 border-red-200">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-red-900">
                  <AlertCircle className="w-5 h-5" />
                  <p>{resultado.mensagem}</p>
                </div>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
