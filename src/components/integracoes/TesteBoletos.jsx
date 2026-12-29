import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { DollarSign, AlertCircle, Send } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { useUser } from "@/components/lib/UserContext";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";

/**
 * Teste de Geração de Boletos e PIX
 * V21.1.2 - WINDOW MODE READY
 */
export default function TesteBoletos({ configuracao, windowMode = false }) {
  const [testando, setTestando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [valorTeste, setValorTeste] = useState("150.00");
  const [clienteTeste, setClienteTeste] = useState("Cliente Teste Ltda");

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
        usuario: user?.full_name || user?.email || "Usuário local",
        usuario_id: user?.id || null,
        empresa_id: empresaId,
        group_id: groupId,
        acao,
        modulo: "Integracoes",
        entidade: "TesteBoletos",
        descricao,
        dados_novos: dadosNovos,
        sucesso: !/^(Bloqueio|Erro)/.test(acao),
        data_hora: new Date().toISOString(),
      });
    } catch (error) {
      console.warn("Falha ao auditar teste de boletos:", error);
    }
  };

  const executarTeste = async () => {
    if (!contextoValido) {
      toast({
        title: "Contexto obrigatorio",
        description: "Selecione grupo ou empresa antes de testar boleto/PIX.",
        variant: "destructive"
      });
      await auditarTeste("Bloqueio sem contexto", "Tentativa de testar boleto/PIX sem grupo ou empresa.", { valor_informado: Boolean(valorTeste), cliente_informado: Boolean(clienteTeste) });
      return;
    }
    if (!podeTestar) {
      toast({
        title: "Permissao negada",
        description: "Seu perfil não permite executar testes de integrações.",
        variant: "destructive"
      });
      await auditarTeste("Bloqueio por permissão", "Tentativa de testar boleto/PIX sem permissão.", { valor_informado: Boolean(valorTeste), cliente_informado: Boolean(clienteTeste) });
      return;
    }
    const valor = Number(valorTeste);
    if (!Number.isFinite(valor) || valor <= 0) {
      toast({
        title: "❌ Erro",
        description: "Informe um valor válido",
        variant: "destructive"
      });
      return;
    }

    setTestando(true);
    setResultado(null);

    try {
      setResultado({ status: 'simulado', valor, cliente: clienteTeste, scopeKey });
      toast({ title: "Simulação concluída", description: "Nenhuma cobrança foi emitida." });
      await auditarTeste("Teste Boleto PIX", "Teste simulado de boleto e PIX executado.", {
        simulacao: true,
        valor,
        cliente_informado: Boolean(clienteTeste),
      });
    } catch (error) {
      console.warn("[TesteBoletos] Falha na simulacao:", error);
      setResultado({ status: 'error', scopeKey, mensagem: 'Não foi possível concluir o teste de boleto e PIX.' });
      await auditarTeste("Erro Teste Boleto PIX", "Falha no teste simulado de boleto e PIX.", { valor_informado: Boolean(valorTeste), cliente_informado: Boolean(clienteTeste), tipo_erro: error?.name || 'Error' });
      toast({
        title: "Erro na geração de teste",
        description: "Não foi possível concluir o teste de boleto e PIX.",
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
            <DollarSign className="w-5 h-5" />
            Testar Geração de Boleto e PIX
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert className="border-amber-300 bg-amber-50">
            <AlertCircle className="h-5 w-5 text-amber-600" />
            <AlertDescription>
              <strong>🧪 Modo de Simulação</strong><br />
              Esta integração está em modo de teste. Para gerar boletos e PIX reais, 
              configure a integração com Asaas, Juno ou outro gateway de pagamento.
            </AlertDescription>
          </Alert>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="valor_teste">Valor do Teste (R$)</Label>
              <Input
                id="valor_teste"
                type="number" inputMode="decimal"
                step="0.01"
                value={valorTeste}
                onChange={(e) => setValorTeste(e.target.value)}
                placeholder="150.00"
                disabled={!contextoValido || !podeTestar}
                data-action="Integracoes.TesteBoletos.valorTeste"
                data-permission="Sistema.Integracoes.executar"
                data-context-required="group-or-company"
              />
            </div>
            <div>
              <Label htmlFor="cliente_teste">Cliente de Teste</Label>
              <Input
                id="cliente_teste"
                value={clienteTeste}
                onChange={(e) => setClienteTeste(e.target.value)}
                placeholder="Nome do cliente…"
                maxLength={120}
                disabled={!contextoValido || !podeTestar}
                data-action="Integracoes.TesteBoletos.clienteTeste"
                data-permission="Sistema.Integracoes.executar"
                data-context-required="group-or-company"
              />
            </div>
          </div>

          <div className="p-3 bg-blue-50 rounded border border-blue-200">
            <p className="text-sm text-blue-900">
              <strong>Provedor:</strong> {configuracao?.integracao_boletos?.provedor || 'Não configurado'}
            </p>
            <p className="text-sm text-blue-900">
              <strong>Status:</strong> {configuracao?.integracao_boletos?.ativa ? '✅ Ativa' : '⚠️ Inativa'}
            </p>
            <p className="text-sm text-blue-900">
              <strong>Ambiente:</strong> {configuracao?.integracao_boletos?.ambiente || 'Sandbox'}
            </p>
          </div>

          <Button
            onClick={executarTeste}
            disabled={testando || !contextoValido || !podeTestar}
            className="min-h-11 w-full bg-green-600 hover:bg-green-700"
            data-action="Integracoes.TesteBoletos.executar"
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
                Simular Boleto e PIX
              </>
            )}
          </Button>

          {contextoValido && podeTestar && resultado?.scopeKey === scopeKey && resultado.status === 'simulado' && (
            <div role="status" className="space-y-1 rounded border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
              <p><strong>Simulação concluída.</strong> Nenhuma cobrança foi emitida.</p>
              <p><strong>Valor simulado:</strong> {resultado.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</p>
              <p><strong>Cliente de teste:</strong> {resultado.cliente}</p>
            </div>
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
