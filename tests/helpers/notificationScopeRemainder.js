import assert from 'node:assert/strict';

const edits = [
  ["import { useContextoVisual } from \"@/components/lib/useContextoVisual\";\nimport { useUser } from \"@/components/lib/UserContext\";\nimport { isSafeHttpUrl } from \"@/lib/utils\";\nimport { notificationFilter, visibleNotifications } from \"./notificationScope\";\nimport { Button } from \"@/components/ui/button\";", "import { useContextoVisual } from \"@/components/lib/useContextoVisual\";\nimport { Button } from \"@/components/ui/button\";"],
  ["  const queryClient = useQueryClient();\n  const { contextoCanonico, contextoValido } = useContextoVisual();\n  const { user, isLoading } = useUser();\n  const scope = contextoValido ? notificationFilter(contextoCanonico) : null;\n  const canRead = !isLoading && Boolean(scope && user?.id && user?.email);\n\n  const { data: scopedNotifications = [], refetch } = useQuery({\n    queryKey: ['notificacoes', user?.id, user?.email, scope],\n    queryFn: async () => {\n      if (!canRead || !scope) return [];\n      const rows = await base44.entities.Notificacao.filter(scope, '-created_date', 100);\n      return visibleNotifications(rows, scope, user.email);\n    },\n    enabled: canRead,\n    refetchInterval: 30000,\n  });\n  const notificacoes = canRead ? scopedNotifications : [];\n", "  const queryClient = useQueryClient();\n  const { empresaAtual, estaNoGrupo } = useContextoVisual();\n\n  const { data: notificacoes = [], refetch } = useQuery({\n    queryKey: ['notificacoes', empresaAtual?.id],\n    queryFn: async () => {\n      const user = await base44.auth.me();\n      // Preferir filtro no servidor para respeitar multiempresa\n      const filtroSrv = (!estaNoGrupo && empresaAtual) ? { empresa_id: empresaAtual.id } : {};\n      const todas = await base44.entities.Notificacao.filter(filtroSrv, '-created_date', 100);\n      const visiveis = todas.filter(n => !n.arquivada && (!n.destinatario_email || n.destinatario_email === user.email));\n      return visiveis;\n    },\n    refetchInterval: 30000, // Atualiza a cada 30 segundos\n  });\n"],
  ["    }\n    if (typeof notificacao.link_acao !== 'string' || !notificacao.link_acao.trim()) return;\n    let target;\n    try {\n      target = new URL(notificacao.link_acao, window.location.href).href;\n    } catch {\n      return;\n    }\n    if (isSafeHttpUrl(target)) window.location.href = target;\n  };\n", "    }\n    if (notificacao.link_acao) {\n      window.location.href = notificacao.link_acao;\n    }\n  };\n"],
];

const notificationRecipientEdits = [
  ["      const rows = await base44.entities.Notificacao.filter(scope, '-created_date', 100);\n      return visibleNotifications(rows, scope, user);\n    },\n", "      const rows = await base44.entities.Notificacao.filter(scope, '-created_date', 100);\n      return visibleNotifications(rows, scope, user.email);\n    },\n"],
];

export function notificationScopeRemainder(file, source) {
  if (file === 'src/components/NotificationCenter.jsx' && source.includes('visibleNotifications(rows, scope, user);')) {
    const delimiter = source.includes('\r\n') ? '\r\n' : '\n';
    for (const [change, baseline] of notificationRecipientEdits) {
      const reviewed = change.replace(/\n/g, delimiter);
      assert.equal(source.split(reviewed).length, 2, 'Exact notification delivery edit');
      source = source.replace(reviewed, () => baseline.replace(/\n/g, delimiter));
    }
  }
  if (file !== 'src/components/NotificationCenter.jsx' || !source.includes('import { notificationFilter')) return source;
  const eol = source.includes('\r\n') ? '\r\n' : '\n';
  for (const [change, baseline] of edits) {
    const reviewed = change.replace(/\n/g, eol);
    assert.equal(source.split(reviewed).length, 2, 'Exact notification scope edit');
    source = source.replace(reviewed, () => baseline.replace(/\n/g, eol));
  }
  return source;
}
