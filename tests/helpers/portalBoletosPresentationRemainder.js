import assert from 'node:assert/strict';

const boletoScopeEdits = [
  [
    "import { Receipt, Clipboard, RefreshCw } from 'lucide-react';\nimport { useUser } from '@/components/lib/UserContext';\nimport { portalOrdersScope, selectPortalScopeRows } from './portalOrdersScope';\nimport { toast } from 'sonner';",
    "import { Receipt, Clipboard, RefreshCw } from 'lucide-react';\nimport { toast } from 'sonner';"
  ],
  [
    "  const qc = useQueryClient();\n  const { user, isLoading: authLoading, error: authError } = useUser();\n  const scope = !authLoading && !authError ? portalOrdersScope(cliente, user?.id) : null;\n  const { data: boletos = [], isPending, isError } = useQuery({\n    queryKey: ['portal-boletos', cliente?.id, user?.id, scope],\n    enabled: !!scope,\n    queryFn: async () => {\n      if (!scope) return [];\n      const records = await base44.entities.ContaReceber.filter(scope, '-data_vencimento', 100);\n      return filtrarTitulosPortal(selectPortalScopeRows(records, scope), scope.cliente_id);\n    },",
    "  const qc = useQueryClient();\n  const { data: boletosRaw = [] } = useQuery({\n    queryKey: ['portal-boletos', cliente?.id],\n    enabled: !!cliente?.id,\n    queryFn: async () => {\n      if (!cliente?.id) return [];\n      if (!(typeof cliente.id === 'string' && cliente.id.trim()) && !(typeof cliente.id === 'number' && Number.isFinite(cliente.id))) throw new Error('Cliente do portal invalido.');\n      return base44.entities.ContaReceber.filter({ cliente_id: cliente.id }, '-data_vencimento', 100);\n    },"
  ],
  [
    "\n  const saldo = calcularSaldoPortal(boletos, scope?.cliente_id);\n",
    "\n  const boletos = filtrarTitulosPortal(boletosRaw, cliente?.id);\n  const saldo = calcularSaldoPortal(boletosRaw, cliente?.id);\n"
  ],
  [
    "\n  if (authLoading || (scope && isPending)) {\n    return <p role=\"status\" className=\"text-sm text-muted-foreground\">Carregando boletos…</p>;\n  }\n  if (!scope || isError) {\n    return <p role=\"status\" className=\"text-sm text-muted-foreground\">Boletos indisponíveis.</p>;\n  }\n\n  return (\n",
    "\n  return (\n"
  ]
];

export function portalBoletosPresentationRemainder(source) {
  if (source.includes('const scope = !authLoading')) {
    const eol = source.includes('\r\n') ? '\r\n' : '\n';
    for (const [after, before] of boletoScopeEdits) {
      const reviewed = after.replace(/\n/g, eol);
      assert.equal(source.split(reviewed).length, 2, 'Exact boleto scope change');
      source = source.replace(reviewed, () => before.replace(/\n/g, eol));
    }
  }

  const reviewedMessages = [
    ['PIX não disponível.', 'PIX nao disponivel.'],
    ['Não foi possível copiar o PIX', 'Nao foi possivel copiar o PIX'],
  ];
  for (const [current, previous] of reviewedMessages) {
    assert.equal(source.split(current).length, 2, current);
    source = source.replace(current, previous);
  }
  return source;
}
