import assert from 'node:assert/strict';
import {bankManualReconciliationRemainder} from './bankManualReconciliationRemainder.js';

const prefix = 'src/components/financeiro/';
const checkbox = setter => [`onCheckedChange={(checked) => ${setter}(checked === true)}`, `onCheckedChange={${setter}}`];
const invalidation = key => [`queryClient.invalidateQueries({ queryKey: [${key}] });`, `queryClient.invalidateQueries([${key}]);`];
export const financialUiBoundaryHunks = {
  'src/components/comercial/FechamentoFinanceiroTab.jsx': [
    ["import { isHttpBackendMode } from '@/api/base44Client';\n\nconst faturamentoHttpIndisponivel = 'Faturamento indisponível neste ambiente: o pedido não pode gerar títulos pela API atual.';\n", ''],
    ['    if (isHttpBackendMode) {\n      toast.error(faturamentoHttpIndisponivel);\n      return;\n    }\n', ''],
    ['{(isHttpBackendMode || !contextoValido || !empresaId || !canEmitirNFe) && (', '{(!contextoValido || !empresaId || !canEmitirNFe) && ('],
    ["{isHttpBackendMode ? faturamentoHttpIndisponivel : 'Para emitir NF-e, selecione empresa faturadora e confirme permissao fiscal no contexto atual.'}", 'Para emitir NF-e, selecione empresa faturadora e confirme permissao fiscal no contexto atual.'],
    ['disabled={isHttpBackendMode || !contextoValido || !empresaId || !canEmitirNFe}', 'disabled={!contextoValido || !empresaId || !canEmitirNFe}'],
    ['          if (isHttpBackendMode) throw new Error(faturamentoHttpIndisponivel);\n', ''],
  ],
  [prefix + 'CaixaPDVCompleto.jsx']: ['setEmitirRecibo', 'setEmitirNFe', 'setEmitirBoleto'].map(checkbox),
  [prefix + 'DuplicarMesAnterior.jsx']: [checkbox('setIncluirRecorrentes')],
  [prefix + 'ConciliacaoBancaria.jsx']: ["'pagamentos-omnichannel-pendentes'", "'caixa-ordens-liquidadas'"].map(invalidation),
  [prefix + 'ConciliacaoBancariaTab.jsx']: [invalidation('"conciliacao-bancaria"')],
  [prefix + 'SimularPagamentoModal.jsx']: ["'contasReceber'", "'pagamentos-omnichannel'", "'caixa-ordens-liquidacao'", "'historico-cliente'"].map(invalidation),
  [prefix + 'caixa-central/OrdensLiquidacaoPendentes.jsx']: [[
    '    /** @param {{ordemId: string | number, dados: {forma_pagamento: string, observacoes: string, usuario_id?: string | number}}} command */\n    mutationFn: async ({ ordemId, dados }) => {',
    '    mutationFn: async ({ ordemId, dados }) => {',
  ]],
  [prefix + 'CartoesACompensar.jsx']: [[
    '    /** @param {{cartao: {id?: string | number, valor_liquido?: string | number | null, group_id?: string | null, grupo_id?: string | null, empresa_id?: string | null}}} command */\n    mutationFn: async ({ cartao }) => {',
    '    mutationFn: async ({ cartao }) => {',
  ]],
};
const appendedLf = {
  [prefix + 'DuplicarMesAnterior.jsx']: '    </Dialog>\n  );\n}\n',
  [prefix + 'ConciliacaoBancaria.jsx']: '  return content;\n}\n',
  [prefix + 'SimularPagamentoModal.jsx']: '    </div>\n  );\n}\n',
};
// Reviewed duplication permissions and company scope from PR #1320.
const duplicateMonthRbacHunks = [
  ["import { Alert, AlertDescription } from \"@/components/ui/alert\";\nimport { Copy, CheckCircle2 } from \"lucide-react\";\nimport { Checkbox } from \"@/components/ui/checkbox\";\nimport usePermissions from \"@/components/lib/usePermissions\";\nimport { useContextoVisual } from \"@/components/lib/useContextoVisual\";\nimport { useUser } from \"@/components/lib/UserContext\";\n\n", "import { Alert, AlertDescription } from \"@/components/ui/alert\";\nimport { Copy, Calendar, CheckCircle2 } from \"lucide-react\";\nimport { Checkbox } from \"@/components/ui/checkbox\";\n\n"],
  [" * DUPLICAR MÊS ANTERIOR V21.8\n */\n", " * DUPLICAR MÊS ANTERIOR V21.8\n * \n * Permite duplicar despesas do mês anterior para o mês atual\n * Útil para despesas recorrentes que ainda não estão configuradas\n */\n"],
  ["  const queryClient = useQueryClient();\n  const { user } = useUser();\n  const { hasPermission, isAdmin, isLoading: loadingPermissions } = usePermissions();\n  const { empresasDoGrupo, filtrarPorContexto, contextoCanonico, contextoValido, isLoading: carregandoContexto } = useContextoVisual();\n  const { groupId, empresaId: empresaContextoId, scopeType } = contextoCanonico;\n\n  const canCreateContaPagar = !loadingPermissions && contextoValido && (\n    isAdmin() ||\n    hasPermission('Financeiro', 'ContaPagar', 'criar') ||\n    hasPermission('Financeiro', 'ContasPagar', 'criar') ||\n    hasPermission('Financeiro', null, 'criar')\n  );\n\n  const [dialogOpen, setDialogOpen] = useState(false);\n  const [empresaSelecionada, setEmpresaSelecionada] = useState(empresaId || empresaContextoId || 'TODAS');\n  const [incluirRecorrentes, setIncluirRecorrentes] = useState(false);\n", "  const queryClient = useQueryClient();\n  const [dialogOpen, setDialogOpen] = useState(false);\n  const [empresaSelecionada, setEmpresaSelecionada] = useState(empresaId || '');\n  const [incluirRecorrentes, setIncluirRecorrentes] = useState(false);\n"],
  ["\n  const empresas = empresasDoGrupo || [];\n  const contextKey = JSON.stringify([groupId, empresaContextoId, scopeType, user?.id]);\n\n  const { data: configsRecorrentes = [] } = useQuery({\n    queryKey: ['configs-recorrentes', contextKey],\n    queryFn: () => filtrarPorContexto('ConfiguracaoDespesaRecorrente', {}, '-created_date', 100),\n    enabled: dialogOpen && !incluirRecorrentes && canCreateContaPagar && !carregandoContexto\n  });\n", "\n  const { data: empresas = [] } = useQuery({\n    queryKey: ['empresas'],\n    queryFn: () => base44.entities.Empresa.list(),\n  });\n\n  const { data: configsRecorrentes = [] } = useQuery({\n    queryKey: ['configs-recorrentes'],\n    queryFn: () => base44.entities.ConfiguracaoDespesaRecorrente.list(),\n    enabled: dialogOpen && !incluirRecorrentes\n  });\n"],
  ["  const { data: contasMesAnterior = [] } = useQuery({\n    queryKey: ['contas-pagar-mes-anterior', contextKey, empresaSelecionada, mesReferencia, incluirRecorrentes],\n    queryFn: async () => {\n      const [ano, mes] = mesReferencia.split('-');\n      const inicio = new Date(parseInt(ano, 10), parseInt(mes, 10) - 1, 1);\n      const fim = new Date(parseInt(ano, 10), parseInt(mes, 10), 0);\n\n      const filtro = empresaSelecionada && empresaSelecionada !== 'TODAS' ? { empresa_id: empresaSelecionada } : {};\n      const list = await filtrarPorContexto('ContaPagar', filtro, '-data_vencimento', 200);\n\n      let contasFiltradas = (list || []).filter(c => {\n        const dataVenc = new Date(c.data_vencimento);\n", "  const { data: contasMesAnterior = [] } = useQuery({\n    queryKey: ['contas-pagar-mes-anterior', empresaSelecionada, mesReferencia, incluirRecorrentes],\n    queryFn: async () => {\n      const [ano, mes] = mesReferencia.split('-');\n      const inicio = new Date(parseInt(ano), parseInt(mes) - 1, 1);\n      const fim = new Date(parseInt(ano), parseInt(mes), 0);\n\n      const filtro = empresaSelecionada ? { empresa_id: empresaSelecionada } : {};\n      const list = await base44.entities.ContaPagar.filter(filtro);\n\n      let contasFiltradas = list.filter(c => {\n        const dataVenc = new Date(c.data_vencimento);\n"],
  ["    },\n    enabled: dialogOpen && canCreateContaPagar && !carregandoContexto\n  });\n", "    },\n    enabled: dialogOpen\n  });\n"],
  ["    mutationFn: async () => {\n      if (!canCreateContaPagar) {\n        throw new Error('Sem permissão ou contexto inválido para duplicar despesas.');\n      }\n      const contasDuplicar = contasMesAnterior.filter(c => contasSelecionadas.includes(c.id));\n", "    mutationFn: async () => {\n      const contasDuplicar = contasMesAnterior.filter(c => contasSelecionadas.includes(c.id));\n"],
  ["        const diaVencimento = new Date(conta.data_vencimento).getDate();\n        const novaDataVencimento = new Date(parseInt(anoDestino, 10), parseInt(mesDestino_, 10) - 1, diaVencimento);\n\n", "        const diaVencimento = new Date(conta.data_vencimento).getDate();\n        const novaDataVencimento = new Date(parseInt(anoDestino), parseInt(mesDestino_) - 1, diaVencimento);\n\n"],
  ["          updated_date: undefined,\n          group_id: conta.group_id || groupId,\n          empresa_id: conta.empresa_id || (empresaSelecionada !== 'TODAS' ? empresaSelecionada : empresaContextoId),\n          data_emissao: new Date().toISOString().split('T')[0],\n", "          updated_date: undefined,\n          data_emissao: new Date().toISOString().split('T')[0],\n"],
  ["      setContasSelecionadas([]);\n    },\n    onError: (err) => {\n      toast({\n        title: \"Erro ao duplicar despesas\",\n        description: err?.message || \"Não foi possível duplicar as despesas selecionadas.\",\n        variant: \"destructive\"\n      });\n    },\n  });\n", "      setContasSelecionadas([]);\n    }\n  });\n"],
  ["  return (\n    <Dialog open={dialogOpen} onOpenChange={(open) => { if (open && !canCreateContaPagar) return; setDialogOpen(open); }}>\n      <DialogTrigger asChild>\n        <Button\n          variant=\"outline\"\n          disabled={!canCreateContaPagar}\n          data-permission=\"Financeiro.ContaPagar.criar\"\n          className=\"border-purple-300 text-purple-700 hover:bg-purple-50\"\n        >\n          <Copy className=\"w-4 h-4 mr-2\" />\n", "  return (\n    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>\n      <DialogTrigger asChild>\n        <Button variant=\"outline\" className=\"border-purple-300 text-purple-700 hover:bg-purple-50\">\n          <Copy className=\"w-4 h-4 mr-2\" />\n"],
  ["              <SelectContent>\n                <SelectItem value=\"TODAS\">Todas as empresas</SelectItem>\n                {empresas.map(emp => (\n", "              <SelectContent>\n                <SelectItem value={null}>Todas as empresas</SelectItem>\n                {empresas.map(emp => (\n"],
  ["            onClick={() => duplicarMutation.mutate()}\n            disabled={!canCreateContaPagar || contasSelecionadas.length === 0 || duplicarMutation.isPending}\n            data-permission=\"Financeiro.ContaPagar.criar\"\n            className=\"bg-purple-600 hover:bg-purple-700\"\n", "            onClick={() => duplicarMutation.mutate()}\n            disabled={contasSelecionadas.length === 0 || duplicarMutation.isPending}\n            className=\"bg-purple-600 hover:bg-purple-700\"\n"]
];

export function financialUiBoundaryRemainder(file, text) {
  text=bankManualReconciliationRemainder(file,text,false);
  const hunks = financialUiBoundaryHunks[file];
  if (!hunks) return text;
  let source = text.replace(/\r\n/g, '\n');
  if (file === prefix + 'DuplicarMesAnterior.jsx' && source.includes('const canCreateContaPagar =')) {
    for (const [current, previous] of duplicateMonthRbacHunks) {
      assert.equal(source.split(current).length, 2, 'Exact duplicate-month scope edit');
      source = source.replace(current, () => previous);
    }
  }

  if (file === 'src/components/comercial/FechamentoFinanceiroTab.jsx' && source.includes('PedidoTitulosHttp')) {
    for (const exact of ["import PedidoTitulosHttp from './pedido/PedidoTitulosHttp';\n","      {isHttpBackendMode && formData?.id && <PedidoTitulosHttp key={formData.id} pedido={formData} />}\n"]) {
      assert.equal(source.split(exact).length, 2, 'exact financial tab integration');
      source = source.replace(exact, '');
    }
  }
  for (const [current, previous] of hunks) {
    assert.equal(source.split(current).length - 1, 1, `${file}: exact financial UI hunk`);
    source = source.replace(current, previous);
  }
  if (appendedLf[file]) {
    assert.ok(source.endsWith(appendedLf[file]), `${file}: exact anchored final LF`);
    source = source.slice(0, -1);
  }
  return source;
}
