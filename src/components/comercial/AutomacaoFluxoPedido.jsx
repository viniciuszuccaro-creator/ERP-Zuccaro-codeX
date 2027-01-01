import React, { useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  CheckCircle2,
  Package,
  DollarSign,
  Truck,
  FileText,
  AlertTriangle,
  Loader2,
  ArrowRight,
  Clock,
  ShoppingCart
} from 'lucide-react';
import { toast } from 'sonner';
import { executarFechamentoCompleto } from '@/components/lib/useFluxoPedido';
import { useUser } from '@/components/lib/UserContext';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';

/**
 * V21.6 - AUTOMAÇÃO COMPLETA DO FLUXO DE PEDIDO
 *
 * Fluxo Automático:
 * 1. Reserva de Estoque
 * 2. Gerar Financeiro (Contas a Receber)
 * 3. Criar Entrega/Retirada
 * 4. Status → Pronto para Faturar
 * 5. Integração com NF-e
 *
 * Regra-Mãe: Sistema inteligente e automático
 */
export default function AutomacaoFluxoPedido({
  pedido,
  onComplete,
  autoExecute = false,
  windowMode = false,
  empresaId = null
}) {
  // V21.6: Multi-empresa
  const empresaProcessamento = empresaId || pedido?.empresa_id;
  const { user } = useUser();
  const { createInContext, empresaAtual, grupoAtual } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const fechamentoEmCurso = useRef(false);
  const [executando, setExecutando] = useState(false);
  const [etapaConcluida, setEtapaConcluida] = useState({
    estoque: false,
    financeiro: false,
    logistica: false,
    status: false
  });
  const [progresso, setProgresso] = useState(0);
  const [logs, setLogs] = useState([]);

  const groupId = pedido?.group_id || grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const contextoValido = Boolean(groupId || empresaProcessamento);
  const podeExecutarFechamento =
    user?.role === 'admin' ||
    user?.role === 'gerente' ||
    hasPermission('Comercial.Pedido.marcarProntoFaturar') ||
    hasPermission('Comercial.Pedido.aprovar') ||
    hasPermission('Comercial.Pedido.editar');
  const permitido = Boolean(contextoValido && podeExecutarFechamento);

  const auditFluxoPedido = async ({ acao, descricao, sucesso = true, detalhes = {} }) => {
    try {
      await createInContext('AuditLog', {
        usuario: user?.full_name || user?.email || 'Sistema',
        usuario_id: user?.id || null,
        acao,
        modulo: 'Comercial',
        entidade: 'Pedido',
        registro_id: pedido?.id || null,
        descricao,
        empresa_id: pedido?.empresa_id || empresaProcessamento || empresaAtual?.id || null,
        group_id: pedido?.group_id || pedido?.grupo_id || groupId,
        grupo_id: pedido?.grupo_id || pedido?.group_id || groupId,
        tipo_auditoria: sucesso ? 'operacional' : 'seguranca',
        sucesso,
        detalhes: {
          origem: 'AutomacaoFluxoPedido',
          numero_pedido: pedido?.numero_pedido,
          status_anterior: pedido?.status,
          autoExecute,
          windowMode,
          ...detalhes
        },
        data_hora: new Date().toISOString()
      });
    } catch (error) {
      console.error('[AutomacaoFluxoPedido] Falha ao auditar acao', error);
    }
  };

  const adicionarLog = (mensagem, tipo = 'info') => {
    setLogs(prev => [...prev, { mensagem, tipo, timestamp: new Date() }]);
  };

  // Validar permissao granular e contexto antes do fechamento
  useEffect(() => {
    if (user && !permitido) {
      adicionarLog('Fechamento automatico exige contexto de grupo/empresa e permissao comercial.', 'warning');
    }
  }, [user, permitido]);

  // V21.6: Auto-executar se solicitado
  useEffect(() => {
    if (autoExecute && !executando && progresso === 0 && permitido) {
      executarFluxoCompleto();
    }
  }, [autoExecute, permitido]);

  // V21.6: EXECUTAR FLUXO COMPLETO COM HOOK CENTRALIZADO
  const executarFluxoCompleto = async () => {
    if (fechamentoEmCurso.current || !permitido) {
      if (!permitido) {
        await auditFluxoPedido({
          acao: 'Fechamento automatico bloqueado',
          descricao: 'Bloqueio ao executar fechamento automatico do pedido',
          sucesso: false,
          detalhes: { motivo: !contextoValido ? 'contexto_obrigatorio' : 'permissao_negada' }
        });
        toast.error('❌ Sem permissão para executar fechamento automático');
      }
      return;
    }

    fechamentoEmCurso.current = true;
    setExecutando(true);
    setEtapaConcluida({ estoque: false, financeiro: false, logistica: false, status: false });
    setProgresso(0);
    setLogs([]);
    try {
      await auditFluxoPedido({
        acao: 'Fechamento automatico iniciado',
        descricao: 'Inicio do fluxo automatico de fechamento do pedido'
      });
      await executarFechamentoCompleto(
        pedido,
        empresaProcessamento,
        {
          onProgresso: (valor) => setProgresso(valor),
          onLog: (mensagem, tipo) => adicionarLog(mensagem, tipo),
          onEtapaConcluida: (etapa, sucesso) => {
            setEtapaConcluida(prev => ({ ...prev, [etapa]: sucesso }));
          },
          onComplete: (resultados) => {
            toast.success('✅ Fluxo de pedido concluído com sucesso!');
            adicionarLog('🎉 AUTOMAÇÃO CONCLUÍDA! Fechando em 2s...', 'success');

            auditFluxoPedido({
              acao: 'Fechamento automatico concluido',
              descricao: 'Fluxo automatico de fechamento do pedido concluido',
              detalhes: { resultados, status_novo: 'Pronto para Faturar' }
            });

            // Aguardar 2s e fechar janela/modal
            setTimeout(() => {
              if (onComplete) {
                onComplete(resultados);
              }
            }, 2000);
          },
          onError: (error) => {
            auditFluxoPedido({
              acao: 'Fechamento automatico falhou',
              descricao: 'Falha durante fluxo automatico de fechamento do pedido',
              sucesso: false,
              detalhes: { erro: error.message }
            });
            toast.error(`❌ Erro na automação: ${error.message}`);
          }
        }
      );
    } catch (error) {
      toast.error(`❌ Erro crítico: ${error.message}`);
      adicionarLog(`❌ FALHA CRÍTICA: ${error.message}`, 'error');
      await auditFluxoPedido({
        acao: 'Fechamento automatico falhou',
        descricao: 'Falha critica no fluxo automatico de fechamento do pedido',
        sucesso: false,
        detalhes: { erro: error.message }
      });
    } finally {
      fechamentoEmCurso.current = false;
      setExecutando(false);
    }
  };

  const etapas = [
    { id: 'estoque', label: 'Reserva de Estoque', icon: Package, concluida: etapaConcluida.estoque },
    { id: 'financeiro', label: 'Gerar Financeiro', icon: DollarSign, concluida: etapaConcluida.financeiro },
    { id: 'logistica', label: 'Criar Logística', icon: Truck, concluida: etapaConcluida.logistica },
    { id: 'status', label: 'Atualizar Status', icon: FileText, concluida: etapaConcluida.status }
  ];

  // V21.6 FINAL: w-full h-full responsivo
  const containerClass = windowMode
    ? 'w-full h-full flex flex-col overflow-hidden'
    : 'w-full h-full space-y-6';

  const contentClass = windowMode
    ? 'flex-1 overflow-y-auto p-6 space-y-6'
    : 'space-y-6';

  const Wrapper = ({ children }) => windowMode ? (
    <div className={containerClass} data-context-required="true" data-permission="Comercial.Pedido.marcarProntoFaturar">
      <div className={contentClass}>{children}</div>
    </div>
  ) : (
    <div className={containerClass} data-context-required="true" data-permission="Comercial.Pedido.marcarProntoFaturar">{children}</div>
  );

  return (
    <Wrapper>
      {/* Header */}
      <Card className="border-2 border-blue-400 bg-gradient-to-r from-blue-50 to-sky-50">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <ShoppingCart className="w-6 h-6 text-blue-600" />
              Automação do Fluxo de Pedido
            </CardTitle>
            <Badge className="bg-blue-600 text-white px-3 py-1">
              Pedido {pedido.numero_pedido}
            </Badge>
          </div>
          <p className="text-sm text-slate-600 mt-2">
            Sistema inteligente de fechamento automático - Regra-Mãe V21.6
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Progresso do Fluxo</span>
              <span className="font-bold text-blue-600">{progresso}%</span>
            </div>
            <Progress value={progresso} className="h-2" aria-label="Progresso da automação do pedido" />
          </div>
        </CardContent>
      </Card>

      {/* Etapas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {etapas.map((etapa, index) => {
          const Icon = etapa.icon;
          return (
            <Card key={etapa.id} className={`${
              etapa.concluida
                ? 'border-green-400 bg-green-50'
                : executando && index === Object.values(etapaConcluida).filter(Boolean).length
                ? 'border-blue-400 bg-blue-50 animate-pulse'
                : 'border-slate-200'
            }`}>
              <CardContent className="p-4 flex items-center gap-3">
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                  etapa.concluida ? 'bg-green-600' : 'bg-slate-200'
                }`}>
                  {etapa.concluida ? (
                    <CheckCircle2 className="w-6 h-6 text-white" />
                  ) : (
                    <Icon className="w-6 h-6 text-slate-500" />
                  )}
                </div>
                <div>
                  <p className="font-semibold text-sm">{etapa.label}</p>
                  <p className="text-xs text-slate-500">
                    {etapa.concluida ? 'Concluído' : 'Pendente'}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Logs */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Logs de Execução</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {logs.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-8" role="status" aria-live="polite">
                Nenhuma ação executada ainda
              </p>
            ) : (
              logs.map((log, index) => (
                <div key={index} className={`flex items-start gap-2 p-2 rounded ${
                  log.tipo === 'error' ? 'bg-red-50' :
                  log.tipo === 'success' ? 'bg-green-50' :
                  log.tipo === 'warning' ? 'bg-orange-50' :
                  'bg-slate-50'
                }`}>
                  <Clock className="w-4 h-4 text-slate-400 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm">{log.mensagem}</p>
                    <p className="text-xs text-slate-500">
                      {log.timestamp.toLocaleTimeString('pt-BR')}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Validação de Acesso */}
      {!permitido && (
        <Alert className="border-red-300 bg-red-50">
          <AlertTriangle className="w-4 h-4 text-red-600" />
          <AlertDescription>
            <p className="font-semibold text-red-900">🔒 Acesso Negado</p>
            <p className="text-sm text-red-700 mt-1">
              Apenas <strong>Administradores</strong> e <strong>Gerentes</strong> podem executar o fechamento automático de pedidos.
            </p>
          </AlertDescription>
        </Alert>
      )}

      {/* Ações */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-slate-900">Pronto para executar?</p>
              <p className="text-sm text-slate-600">
                Este processo vai reservar estoque, gerar o financeiro, preparar a entrega e atualizar o status
              </p>
              {!permitido && (
                <p className="text-xs text-red-600 mt-1">
                  ⚠️ Você não tem permissão para executar esta ação
                </p>
              )}
            </div>

            <Button
              onClick={executarFluxoCompleto}
              disabled={executando || progresso === 100 || !permitido}
              className="bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 px-8 shadow-lg"
              size="lg"
              data-permission="Comercial.Pedido.marcarProntoFaturar"
              data-action="executar-fechamento-automatico-pedido"
              data-context-required="true"
              data-sensitive="true"
            >
              {executando ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Executando...
                </>
              ) : progresso === 100 ? (
                <>
                  <CheckCircle2 className="w-5 h-5 mr-2" />
                  Concluído
                </>
              ) : (
                <>
                  <ArrowRight className="w-5 h-5 mr-2" />
                  🚀 Executar Fluxo Completo
                </>
              )}
            </Button>
          </div>

          {progresso === 100 && (
            <Alert className="mt-4 border-green-300 bg-green-50">
              <CheckCircle2 className="w-4 h-4 text-green-600" />
              <AlertDescription>
                <p className="font-semibold text-green-900">✅ Fluxo concluído com sucesso!</p>
                <p className="text-sm text-green-700 mt-1">
                  Pedido pronto para faturamento. Próximo passo: Gerar NF-e
                </p>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </Wrapper>
  );
}
