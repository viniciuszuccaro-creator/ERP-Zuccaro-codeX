// §37 do dossiê — indicadores do vendedor logado (hoje, mês, ticket, meta e retornos vencidos)
import { isHttpBackendMode } from '@/api/base44Client';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import usePermissions from '@/components/lib/usePermissions';
import { useUser } from '@/components/lib/UserContext';
import { useContextoVisual } from '@/components/lib/useContextoVisual';

import { estadoLeituraPainel } from './estadoLeituraPainel';

const STATUS_IGNORADOS = ['Cancelado', 'Rascunho', 'Rejeitado'];
const LIMITE = 200;

const hojeISO = () => new Date().toISOString().slice(0, 10);
const inicioDoMesISO = () => {
  const agora = new Date();
  return new Date(agora.getFullYear(), agora.getMonth(), 1).toISOString();
};
const diaDe = (registro) => String(registro?.created_date || registro?.data_pedido || '').slice(0, 10);

export const chaveMeta = (userId) => `comercial.meta_vendas_mensal.${userId || 'anon'}`;

export default function usePainelVendedor({ ativo = false }) {
  const { user } = useUser();
  const { hasPermission, isLoading: carregandoPermissao } = usePermissions();
  const { filterInContext, createInContext, updateInContext, grupoAtual, empresaAtual } = useContextoVisual();
  const [salvando, setSalvando] = useState(false);

  const usuarioId = user?.id || null;
  const podeVer = !carregandoPermissao && hasPermission('Comercial', null, 'ver');
  const podeEditar = !isHttpBackendMode && !carregandoPermissao && hasPermission('Comercial', null, 'editar');
  const habilitado = !isHttpBackendMode && ativo && podeVer && Boolean(usuarioId);
  const contextoKey = `${grupoAtual?.id || 'sem-grupo'}-${empresaAtual?.id || 'sem-empresa'}-${usuarioId || 'anon'}`;

  const consultaPedidos = useQuery({
    queryKey: ['Pedido-painel-vendedor', contextoKey],
    queryFn: () => filterInContext('Pedido', { vendedor_id: usuarioId }, '-created_date', LIMITE + 1),
    enabled: habilitado,
    staleTime: 60000,
  });

  const { data: interacoes = [], isLoading: carregandoRetornos, isError: erroRetornos } = useQuery({
    queryKey: ['Interacao-painel-vendedor', contextoKey],
    queryFn: () => filterInContext('Interacao', { responsavel_id: usuarioId }, 'data_proxima_acao', LIMITE),
    enabled: habilitado,
    staleTime: 60000,
  });

  const { data: metaConfig = [], isSuccess: metaDisponivel, isLoading: carregandoMeta } = useQuery({
    queryKey: ['ConfiguracaoSistema-meta-vendedor', contextoKey],
    queryFn: () => filterInContext('ConfiguracaoSistema', { chave: chaveMeta(usuarioId) }, '-updated_date', 1),
    enabled: habilitado,
    staleTime: 60000,
  });

  const estadoPedidos = isHttpBackendMode ? 'indisponivel' : estadoLeituraPainel(consultaPedidos, LIMITE);
  const pedidos = estadoPedidos === 'completa' ? consultaPedidos.data : null;

  const resumo = useMemo(() => {
    const inicio = inicioDoMesISO().slice(0, 10);
    const dia = hojeISO();
    const doMes = (pedidos || []).filter((pedido) => {
      if (STATUS_IGNORADOS.includes(pedido.status)) return false;
      const data = diaDe(pedido);
      return data ? data >= inicio : false;
    });
    const deHoje = doMes.filter((pedido) => diaDe(pedido) === dia);
    const total = doMes.reduce((soma, pedido) => soma + (Number(pedido.valor_total) || 0), 0);
    const totalHoje = deHoje.reduce((soma, pedido) => soma + (Number(pedido.valor_total) || 0), 0);
    const meta = Number(metaConfig?.[0]?.numero) || 0;
    return {
      qtdMes: doMes.length,
      qtdHoje: deHoje.length,
      totalMes: total,
      totalHoje,
      ticket: doMes.length ? total / doMes.length : 0,
      meta,
      atingimento: meta > 0 ? (total / meta) * 100 : null,
      aFaltar: meta > 0 ? Math.max(meta - total, 0) : 0,
    };
  }, [pedidos, metaConfig]);

  const retornosVencidos = useMemo(() => {
    const hoje = hojeISO();
    return (interacoes || [])
      .filter((interacao) => {
        const data = String(interacao.data_proxima_acao || '').slice(0, 10);
        return data && data <= hoje;
      })
      .sort((a, b) => String(a.data_proxima_acao).localeCompare(String(b.data_proxima_acao)));
  }, [interacoes]);

  const salvarMeta = async (valor) => {
    if (!podeEditar || !metaDisponivel) throw new Error('Sem permissão para editar meta.');
    const numero = Number(String(valor).replace(',', '.')) || 0;
    if (numero <= 0) throw new Error('Informe um valor de meta maior que zero.');
    setSalvando(true);
    try {
      const existente = metaConfig?.[0];
      if (existente?.id) {
        await updateInContext('ConfiguracaoSistema', existente.id, { numero, ativa: true });
      } else {
        await createInContext('ConfiguracaoSistema', {
          chave: chaveMeta(usuarioId),
          categoria: 'Comercial',
          numero,
          ativa: true,
          valor: `Meta mensal de vendas do vendedor ${user?.full_name || user?.email || ''}`.trim(),
        });
      }
      return numero;
    } finally {
      setSalvando(false);
    }
  };

  return {
    resumo,
    retornosVencidos,
    salvarMeta,
    salvando,
    podeEditar: podeEditar && metaDisponivel,
    estadoPedidos,
    metaDisponivel,
    erroRetornos,
    permitido: podeVer,
    isLoading: carregandoPermissao || consultaPedidos.isLoading || carregandoRetornos || carregandoMeta,
  };
}
