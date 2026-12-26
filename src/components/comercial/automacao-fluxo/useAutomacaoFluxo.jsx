import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { toast } from 'sonner';
import { executarFechamentoCompleto } from '@/components/lib/useFluxoPedido';
import { useUser } from '@/components/lib/UserContext';
import usePermissions from '@/components/lib/usePermissions';
import { useContextoVisual } from '@/components/lib/useContextoVisual';

/**
 * Hook: Automação do Fluxo de Pedido (fail-closed RBAC + contexto Grupo/Empresa + idempotência)
 */
export default function useAutomacaoFluxo(
  pedido,
  empresaId,
  onComplete,
  autoExecute = false,
  options = {}
) {
  const { user, isLoading: loadingUser } = useUser();
  const { hasPermission, canApprove, isLoading: loadingPerm } = usePermissions();
  const { empresaAtual, grupoAtual } = useContextoVisual();

  const empresaProcessamento = empresaId || pedido?.empresa_id || empresaAtual?.id || null;
  const groupId = pedido?.group_id || grupoAtual?.id || null;
  const contextoValido = Boolean(pedido?.id && empresaProcessamento && groupId);

  const [executando, setExecutando] = useState(false);
  const [etapaConcluida, setEtapaConcluida] = useState({
    estoque: false,
    financeiro: false,
    logistica: false,
    status: false,
  });
  const [progresso, setProgresso] = useState(0);
  const [logs, setLogs] = useState([]);
  const emExecucaoRef = useRef(false);

  const permitido = useMemo(() => {
    if (typeof options.permitidoOverride === 'boolean') return options.permitidoOverride;
    if (loadingUser || loadingPerm || !user) return false;
    const roleOk = user.role === 'admin' || user.role === 'gerente';
    const permOk =
      hasPermission('Comercial', 'pedido', 'fechar') || canApprove('Comercial');
    return Boolean(roleOk && permOk);
  }, [options.permitidoOverride, loadingUser, loadingPerm, user, hasPermission, canApprove]);

  const adicionarLog = useCallback((mensagem, tipo = 'info') => {
    setLogs((prev) => [...prev, { mensagem, tipo, timestamp: new Date() }]);
  }, []);

  const executarFluxoCompleto = useCallback(async () => {
    if (emExecucaoRef.current || executando) return;
    if (!permitido) {
      toast.error('❌ Sem permissão para executar fechamento automático');
      adicionarLog('🔒 Execução bloqueada: permissão insuficiente', 'warning');
      return;
    }
    if (!contextoValido) {
      toast.error('❌ Contexto Grupo/Empresa obrigatório para fechamento');
      adicionarLog('⚠️ Contexto Grupo/Empresa ou pedido inválido', 'error');
      return;
    }

    emExecucaoRef.current = true;
    setExecutando(true);
    setProgresso(0);
    setLogs([]);

    try {
      await executarFechamentoCompleto(pedido, empresaProcessamento, {
        onProgresso: (valor) => setProgresso(valor),
        onLog: (mensagem, tipo) => adicionarLog(mensagem, tipo),
        onEtapaConcluida: (etapa, sucesso) => {
          setEtapaConcluida((prev) => ({ ...prev, [etapa]: Boolean(sucesso) }));
        },
        onComplete: (resultados) => {
          toast.success('✅ Fluxo de pedido concluído com sucesso!');
          adicionarLog('🎉 AUTOMAÇÃO CONCLUÍDA! Fechando em 2s...', 'success');
          setTimeout(() => {
            if (onComplete) onComplete(resultados);
          }, 2000);
        },
        onError: (error) => {
          toast.error(`❌ Erro na automação: ${error.message}`);
          adicionarLog(`❌ Erro na etapa: ${error.message}`, 'error');
        },
      });
    } catch (error) {
      toast.error(`❌ Erro crítico: ${error.message}`);
      adicionarLog(`❌ FALHA CRÍTICA: ${error.message}`, 'error');
    } finally {
      emExecucaoRef.current = false;
      setExecutando(false);
    }
  }, [
    executando,
    permitido,
    contextoValido,
    pedido,
    empresaProcessamento,
    adicionarLog,
    onComplete,
  ]);

  useEffect(() => {
    if (autoExecute && permitido && contextoValido && !executando && progresso === 0) {
      executarFluxoCompleto();
    }
  }, [autoExecute, permitido, contextoValido, executando, progresso, executarFluxoCompleto]);

  return {
    executando,
    etapaConcluida,
    progresso,
    logs,
    permitido,
    contextoValido,
    executarFluxoCompleto,
  };
}
