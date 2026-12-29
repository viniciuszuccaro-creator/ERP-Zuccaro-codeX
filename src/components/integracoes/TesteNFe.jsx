import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FileText, AlertCircle, Send } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { useUser } from "@/components/lib/UserContext";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { assertEmissaoNFe, isAmbienteProducao, isProducaoAutorizada } from "@/components/lib/notaFiscalEmissaoPolicy";

/**
 * Teste de Emissão de NF-e
 * V21.1.2 - WINDOW MODE READY
 */
export default function TesteNFe({ configuracao, windowMode = false }) {
  const [testando, setTestando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [pedidoTeste, setPedidoTeste] = useState("");

  const { toast } = useToast();
  const { user } = useUser();
  const { contextoCanonico, contextoValido: escopoValido, isLoading, createInContext } = useContextoVisual();
  const { isAdmin, hasPermission } = usePermissions();

  const { groupId, empresaId } = contextoCanonico;
  const contextoValido = Boolean(user?.id && escopoValido && !isLoading && empresaId);
  const podeTestar = isAdmin() || hasPermission("Sistema", "Integracoes", "executar") || hasPermission("Sistema", "Integrações", "executar");
  const scopeKey = JSON.stringify([user?.id, groupId, empresaId, contextoValido, podeTestar]);
  React.useEffect(() => {
    setResultado(null);
    setPedidoTeste("");
  }, [scopeKey]);

  const auditarTeste = async (acao, descricao, dadosNovos = null) => {
    try {
      await createInContext("AuditLog", {
        usuario: user?.full_name || user?.email || "Usuário local",
        usuario_id: user?.id || null,
        empresa_id: empresaId,
        group_id: groupId,
        acao,
        modulo: "Integracoes",
        entidade: "TesteNFe",
        descricao,
        dados_novos: dadosNovos,
        sucesso: !/^(Bloqueio|Erro)/.test(acao),
        data_hora: new Date().toISOString(),
      });
    } catch (error) {
      console.warn("Falha ao auditar teste de NF-e:", error);
    }
  };

  const executarTeste = async () => {
    if (!contextoValido) {
      toast({
        title: "Contexto obrigatorio",
        description: "Selecione grupo e empresa emitente antes de testar NF-e.",
        variant: "destructive"
      });
      await auditarTeste("Bloqueio sem contexto", "Tentativa de testar NF-e sem grupo ou empresa.", { pedido_informado: Boolean(pedidoTeste) });
      return;
    }
    if (!podeTestar) {
      toast({
        title: "Permissao negada",
        description: "Seu perfil não permite executar testes de integrações.",
        variant: "destructive"
      });
      await auditarTeste("Bloqueio por permissão", "Tentativa de testar NF-e sem permissão.", { pedido_informado: Boolean(pedidoTeste) });
      return;
    }

    setTestando(true);
    setResultado(null);

    try {
      const ambiente = configuracao?.parametros_fiscais?.ambiente_nfe || configuracao?.ambiente || 'Homologação';
      assertEmissaoNFe({
        empresaId,
        ambiente,
        producaoAutorizada: isProducaoAutorizada(configuracao?.autoriza_emissao_producao, configuracao?.parametros_fiscais?.autoriza_emissao_producao),
        provedorConfigurado: Boolean(configuracao?.api_key),
        nfe: { empresa_id: empresaId, cfop: '5102', ambiente },
      });
      if (isAmbienteProducao(ambiente)) {
        throw new Error('Teste simulado so e permitido em homologacao.');
      }

      const serie = configuracao?.parametros_fiscais?.serie_nfe || '1';
      setResultado({ status: 'simulado', serie, ambiente, scopeKey });
      toast({ title: "Simulação concluída", description: "Nenhuma NF-e foi emitida." });
      await auditarTeste("Teste NF-e", "Teste simulado de emissao NF-e executado.", {
        simulacao: true,
        serie,
        ambiente,
        pedido_informado: Boolean(pedidoTeste),
      });
    } catch (error) {
      console.warn("[TesteNFe] Falha na simulacao:", error);
      setResultado({ status: 'error', scopeKey, mensagem: 'Não foi possível concluir o teste de NF-e.' });
      await auditarTeste("Erro Teste NF-e", "Falha no teste simulado de NF-e.", { pedido_informado: Boolean(pedidoTeste), tipo_erro: error?.name || 'Error' });
      toast({
        title: "Erro na simulação de NF-e",
        description: "Não foi possível concluir o teste de NF-e.",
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
            <FileText className="w-5 h-5" />
            Testar Emissão de NF-e
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert className="border-amber-300 bg-amber-50">
            <AlertCircle className="h-5 w-5 text-amber-600" />
            <AlertDescription>
              <strong>🧪 Modo de Simulação</strong><br />
              Esta integração está em modo de teste. A NF-e não será transmitida para a SEFAZ.
              Configure o certificado digital e o provedor (eNotas, NFe.io, etc.) para ativar.
            </AlertDescription>
          </Alert>

          <div>
            <Label htmlFor="pedido_teste">Número do Pedido (opcional)</Label>
            <Input
              id="pedido_teste"
              value={pedidoTeste}
              onChange={(e) => setPedidoTeste(e.target.value)}
              placeholder="PED-2025-001"
              maxLength={80}
              disabled={!contextoValido || !podeTestar}
              data-action="Integracoes.TesteNFe.pedidoTeste"
              data-permission="Sistema.Integracoes.executar"
              data-context-required="group-or-company"
            />
          </div>

          <div className="p-3 bg-blue-50 rounded border border-blue-200">
            <p className="text-sm text-blue-900">
              <strong>Ambiente:</strong> {configuracao?.parametros_fiscais?.ambiente_nfe || 'Homologação'}
            </p>
            <p className="text-sm text-blue-900">
              <strong>Série:</strong> {configuracao?.parametros_fiscais?.serie_nfe || '1'}
            </p>
            <p className="text-sm text-blue-900">
              <strong>Próximo Número:</strong> {configuracao?.parametros_fiscais?.proximo_numero_nfe || 1}
            </p>
          </div>

          <Button
            onClick={executarTeste}
            disabled={testando || !contextoValido || !podeTestar}
            className="min-h-11 w-full bg-blue-600 hover:bg-blue-700"
            data-action="Integracoes.TesteNFe.executar"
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
                Simular NF-e
              </>
            )}
          </Button>

          {contextoValido && podeTestar && resultado?.scopeKey === scopeKey && resultado.status === 'simulado' && (
            <div role="status" className="space-y-1 rounded border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
              <p><strong>Simulação concluída.</strong> Nenhuma NF-e foi emitida.</p>
              <p><strong>Série:</strong> {resultado.serie}</p>
              <p><strong>Ambiente:</strong> {resultado.ambiente}</p>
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
