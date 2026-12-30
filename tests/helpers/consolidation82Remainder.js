import assert from 'node:assert/strict';
import {consolidation83Remainder} from './consolidation83Remainder.js';
import crypto from 'node:crypto';
export const consolidation82Hunks={
  "src/components/lib/portalClientePolicy.js": {
    "hash": "7a2ed48203594df1de0e475e819c866977e1afdfa71c0da35d13dd4fa4b8f2ce",
    "hunks": [
      [
        " * @typedef {{ tipo?: unknown, tituloId?: unknown, nonce?: unknown }} PortalFinanceKeyOptions\n * @typedef {{ titulo?: PortalRecord, cliente?: PortalRecord }} PortalSegundaViaOptions\n * @typedef {{ aberto: number, atrasado: number, quantidade: number }} PortalSaldo\n */\n\n/** @param {...unknown} values */\nconst firstText = (...values) => values.map((value) => String(value || '').trim()).find(Boolean) || '';\n\n/** @param {unknown} value */\nconst portalIdentityText = value => typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value)) ? firstText(value) : '';\n\nexport const PORTAL_TIMEOUT_MS = 12000;\n\nexport const PORTAL_SCOPED_ENTITIES = new Set([\n  'Pedido',\n  'NotaFiscal',\n  'NFe',\n  'ContaReceber',\n  'Entrega',",
        " * @typedef {{ tipo?: unknown, tituloId?: unknown, nonce?: unknown }} PortalFinanceKeyOptions\n * @typedef {{ titulo?: PortalRecord, cliente?: PortalRecord }} PortalSegundaViaOptions\n * @typedef {{ aberto: number, atrasado: number, quantidade: number }} PortalSaldo\n */\n\n/** @param {...unknown} values */\nconst firstText = (...values) => values.map((value) => String(value || '').trim()).find(Boolean) || '';\n\nexport const PORTAL_TIMEOUT_MS = 12000;\n\nexport const PORTAL_SCOPED_ENTITIES = new Set([\n  'Pedido',\n  'NotaFiscal',\n  'NFe',\n  'ContaReceber',\n  'Entrega',"
      ],
      [
        "  if (!header.every((value, index) => bytes[index] === value)) throw new Error('Arquivo de assinatura PNG invalido.');\n  if (!globalThis.crypto?.subtle) throw new Error('Checksum de assinatura indisponivel.');\n  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);\n  return Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join('');\n}\n\n/** @param {PortalScopeOptions} options */\nexport const assertPortalClienteScope = ({ user, cliente, requestedClienteId, adminMode = false } = {}) => {\n  if (!portalIdentityText(user?.id) || !portalIdentityText(cliente?.id)) {\n    throw new Error('Identidade do usuario e do cliente obrigatoria.');\n  }\n  const requested = firstText(requestedClienteId);\n  if (requested && !adminMode) {\n    if (!cliente || firstText(cliente.id) !== requested) {\n      throw new Error('Acesso a outro cliente bloqueado.');\n    }\n  }\n  if (!adminMode && (!portalIdentityText(cliente.portal_usuario_id) || portalIdentityText(cliente.portal_usuario_id) !== portalIdentityText(user.id))) {\n    throw new Error('Cliente nao vinculado a este usuario.');\n  }\n  return true;\n};\n\n/**\n * @param {PortalRecord[]} clientes\n * @param {PortalRecord} user\n */\nexport const resolvePortalClienteId = (clientes = [], user = {}) => resolvePortalClienteVinculado(clientes, user)?.id || null;\n\n/** @param {PortalRecord[]} clientes @param {PortalRecord} user @param {PortalClienteIdOptions} options */\nexport const resolvePortalClienteVinculado = (clientes = [], user = {}, {requestedClienteId, adminMode = false} = {}) => {\n  const userId = portalIdentityText(user.id);\n  if (!userId) return null;\n  if (!Array.isArray(clientes)) throw new Error('Resposta de vinculo do portal invalida.');\n  const requested = sanitizePortalClienteId({requestedClienteId, adminMode});\n  const matches = clientes.filter(item => requested\n    ? portalIdentityText(item?.id) === requested\n    : portalIdentityText(item?.portal_usuario_id) === userId);\n  if (matches.length > 1) throw new Error('Vinculo de cliente ambiguo. Revisao cadastral necessaria.');\n  const cliente = matches[0] || null;\n  if (cliente) assertPortalClienteScope({user, cliente, requestedClienteId: requested, adminMode});\n  return cliente;\n};\n\n/** @param {PortalRecord} nfe */\nexport const clienteIdFromNfe = (nfe = {}) => firstText(\n  nfe.cliente_id,\n  nfe.cliente_fornecedor_id,\n  nfe.destinatario_id,\n);",
        "  if (!header.every((value, index) => bytes[index] === value)) throw new Error('Arquivo de assinatura PNG invalido.');\n  if (!globalThis.crypto?.subtle) throw new Error('Checksum de assinatura indisponivel.');\n  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);\n  return Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join('');\n}\n\n/** @param {PortalScopeOptions} options */\nexport const assertPortalClienteScope = ({ user, cliente, requestedClienteId, adminMode = false } = {}) => {\n  const requested = firstText(requestedClienteId);\n  if (requested && !adminMode) {\n    if (!cliente || firstText(cliente.id) !== requested) {\n      throw new Error('Acesso a outro cliente bloqueado.');\n    }\n  }\n  if (cliente && user && firstText(cliente.portal_usuario_id) && firstText(cliente.portal_usuario_id) !== firstText(user.id) && !adminMode) {\n    throw new Error('Cliente nao vinculado a este usuario.');\n  }\n  return true;\n};\n\n/**\n * @param {PortalRecord[]} clientes\n * @param {PortalRecord} user\n */\nexport const resolvePortalClienteId = (clientes = [], user = {}) => {\n  const userId = firstText(user.id);\n  if (!userId) return null;\n  const mine = (Array.isArray(clientes) ? clientes : []).find((item) => firstText(item.portal_usuario_id) === userId);\n  return mine?.id || null;\n};\n\n/** @param {PortalRecord} nfe */\nexport const clienteIdFromNfe = (nfe = {}) => firstText(\n  nfe.cliente_id,\n  nfe.cliente_fornecedor_id,\n  nfe.destinatario_id,\n);"
      ],
      [
        "  elapsedMs = 0,\n} = {}) => {\n  if (authLoading) return { state: 'autenticando', cliente: null, title: 'Autenticando', message: 'Validando sua sessao.' };\n  if (authError || !user) return { state: 'erro', cliente: null, title: 'Erro', message: 'Nao foi possivel autenticar no portal.' };\n  if (elapsedMs >= PORTAL_TIMEOUT_MS && (vinculoLoading || authLoading)) {\n    return { state: 'timeout', cliente: null, title: 'Timeout', message: 'O portal demorou demais para vincular o cliente.' };\n  }\n  if (vinculoLoading && !vinculoFetched) return { state: 'vinculando', cliente: null, title: 'Vinculando cliente', message: 'Localizando o cadastro vinculado ao seu usuario.' };\n  if (vinculoError) return { state: 'erro', cliente: null, title: 'Erro', message: 'Falha ao carregar o cliente. Revise o vinculo do portal.' };\n  if (!vinculoCliente) {\n    return {\n      state: adminMode ? 'sem_vinculo' : 'sem_vinculo',\n      cliente: null,\n      title: adminMode ? 'Sem vinculo para pre-visualizar' : 'Sem vinculo',\n      message: adminMode\n        ? 'Selecione um cliente em Cadastros para pre-visualizar, ou vincule um usuario ao cliente.'\n        : 'Seu usuario nao esta vinculado a um cliente do portal.',",
        "  elapsedMs = 0,\n} = {}) => {\n  if (authLoading) return { state: 'autenticando', cliente: null, title: 'Autenticando', message: 'Validando sua sessao.' };\n  if (authError || !user) return { state: 'erro', cliente: null, title: 'Erro', message: 'Nao foi possivel autenticar no portal.' };\n  if (elapsedMs >= PORTAL_TIMEOUT_MS && (vinculoLoading || authLoading)) {\n    return { state: 'timeout', cliente: null, title: 'Timeout', message: 'O portal demorou demais para vincular o cliente.' };\n  }\n  if (vinculoLoading && !vinculoFetched) return { state: 'vinculando', cliente: null, title: 'Vinculando cliente', message: 'Localizando o cadastro vinculado ao seu usuario.' };\n  if (vinculoError) return { state: 'erro', cliente: null, title: 'Erro', message: vinculoError.message || 'Falha ao carregar o cliente.' };\n  if (!vinculoCliente) {\n    return {\n      state: adminMode ? 'sem_vinculo' : 'sem_vinculo',\n      cliente: null,\n      title: adminMode ? 'Sem vinculo para pre-visualizar' : 'Sem vinculo',\n      message: adminMode\n        ? 'Selecione um cliente em Cadastros para pre-visualizar, ou vincule um usuario ao cliente.'\n        : 'Seu usuario nao esta vinculado a um cliente do portal.',"
      ]
    ]
  },
  "src/pages/PortalCliente.jsx": {
    "hash": "56a6d03e815206603a7328d6ad17058e226313b9fb0f3c0dc827b9fa09543273",
    "hunks": [
      [
        "import { useQuery } from '@tanstack/react-query';\nimport { base44 } from '@/api/base44Client';\nimport { Tabs, TabsContent } from '@/components/ui/tabs';\nimport { Card, CardContent } from '@/components/ui/card';\nimport { Loader2, AlertCircle } from 'lucide-react';\nimport { useUser } from '@/components/lib/UserContext';\nimport {\n  resolvePortalSessionState,\n  resolvePortalClienteVinculado,\n  sanitizePortalClienteId,\n} from '@/components/lib/portalClientePolicy';\nimport PortalHeader from '@/components/portal/PortalHeader';\nimport PortalTabsNav from '@/components/portal/PortalTabsNav';\nimport DashboardCliente from '@/components/portal/DashboardCliente';\n\nconst PedidosCliente = React.lazy(() => import('@/components/portal/PedidosCliente'));\nconst RastreamentoRealtime = React.lazy(() => import('@/components/portal/RastreamentoRealtime'));",
        "import { useQuery } from '@tanstack/react-query';\nimport { base44 } from '@/api/base44Client';\nimport { Tabs, TabsContent } from '@/components/ui/tabs';\nimport { Card, CardContent } from '@/components/ui/card';\nimport { Loader2, AlertCircle } from 'lucide-react';\nimport { useUser } from '@/components/lib/UserContext';\nimport {\n  resolvePortalSessionState,\n  sanitizePortalClienteId,\n} from '@/components/lib/portalClientePolicy';\nimport PortalHeader from '@/components/portal/PortalHeader';\nimport PortalTabsNav from '@/components/portal/PortalTabsNav';\nimport DashboardCliente from '@/components/portal/DashboardCliente';\n\nconst PedidosCliente = React.lazy(() => import('@/components/portal/PedidosCliente'));\nconst RastreamentoRealtime = React.lazy(() => import('@/components/portal/RastreamentoRealtime'));"
      ],
      [
        "  const activeTab = useMemo(() => {\n    const mapped = TAB_ALIASES[rawTab] || rawTab;\n    return VALID_TABS.has(mapped) ? mapped : 'dashboard';\n  }, [rawTab]);\n\n  const vinculoQuery = useQuery({\n    queryKey: ['portal-shell-cliente', user?.id, requestedClienteId, adminMode],\n    queryFn: async () => {\n      if (!user?.id || authLoading || authError) throw new Error('Sessao do portal indisponivel.');\n      if (requestedClienteId) {\n        const res = await base44.entities.Cliente.filter({ id: requestedClienteId });\n        return resolvePortalClienteVinculado(res, user, {requestedClienteId, adminMode});\n      }\n      const res = await base44.entities.Cliente.filter({ portal_usuario_id: user.id });\n      return resolvePortalClienteVinculado(res, user);\n    },\n    enabled: !!user?.id && !authLoading && !authError,\n  });\n\n  const session = resolvePortalSessionState({\n    authLoading,\n    authError,\n    user,\n    vinculoLoading: vinculoQuery.isLoading,\n    vinculoFetched: vinculoQuery.isFetched,",
        "  const activeTab = useMemo(() => {\n    const mapped = TAB_ALIASES[rawTab] || rawTab;\n    return VALID_TABS.has(mapped) ? mapped : 'dashboard';\n  }, [rawTab]);\n\n  const vinculoQuery = useQuery({\n    queryKey: ['portal-shell-cliente', user?.id, requestedClienteId, adminMode],\n    queryFn: async () => {\n      if (requestedClienteId) {\n        const res = await base44.entities.Cliente.filter({ id: requestedClienteId });\n        return res[0] || null;\n      }\n      const res = await base44.entities.Cliente.filter({ portal_usuario_id: user.id });\n      return res[0] || null;\n    },\n    enabled: !!user && !authLoading,\n  });\n\n  const session = resolvePortalSessionState({\n    authLoading,\n    authError,\n    user,\n    vinculoLoading: vinculoQuery.isLoading,\n    vinculoFetched: vinculoQuery.isFetched,"
      ]
    ]
  },
  "src/components/portal/DashboardCliente.jsx": {
    "hash": "426286625c675586622ab2367847aca85f8820719a4864f292cd743ee6e29b25",
    "hunks": [
      [
        "import {\n  ShoppingCart, DollarSign, FileText, Truck, ShoppingBag,\n  MapPin, Loader2, Upload, MessageSquare, Download, AlertCircle\n} from \"lucide-react\";\nimport { useUser } from \"@/components/lib/UserContext\";\nimport { Link } from \"react-router-dom\";\nimport {\n  resolvePortalSessionState,\n  resolvePortalClienteVinculado,\n  sanitizePortalClienteId,\n  calcularSaldoPortal,\n} from \"@/components/lib/portalClientePolicy\";\nimport BoletosList from \"@/components/portal/BoletosList\";\n\nfunction PortalSessionScreen({ session }) {\n  const isWait = ['autenticando', 'vinculando', 'carregando', 'timeout'].includes(session.state);\n  return (",
        "import {\n  ShoppingCart, DollarSign, FileText, Truck, ShoppingBag,\n  MapPin, Loader2, Upload, MessageSquare, Download, AlertCircle\n} from \"lucide-react\";\nimport { useUser } from \"@/components/lib/UserContext\";\nimport { Link } from \"react-router-dom\";\nimport {\n  resolvePortalSessionState,\n  sanitizePortalClienteId,\n  calcularSaldoPortal,\n} from \"@/components/lib/portalClientePolicy\";\nimport BoletosList from \"@/components/portal/BoletosList\";\n\nfunction PortalSessionScreen({ session }) {\n  const isWait = ['autenticando', 'vinculando', 'carregando', 'timeout'].includes(session.state);\n  return ("
      ],
      [
        "  const { user, isLoading: authLoading, error: authError } = useUser();\n  const startedAtRef = React.useRef(Date.now());\n  const [nowTs, setNowTs] = React.useState(Date.now());\n  const requestedClienteId = sanitizePortalClienteId({ requestedClienteId: propClienteId, adminMode });\n\n  const vinculoQuery = useQuery({\n    queryKey: ['meu-cliente', user?.id, requestedClienteId, adminMode],\n    queryFn: async () => {\n      if (!user?.id || authLoading || authError) throw new Error('Sessao do portal indisponivel.');\n      if (requestedClienteId) {\n        const res = await base44.entities.Cliente.filter({ id: requestedClienteId });\n        return resolvePortalClienteVinculado(res, user, {requestedClienteId, adminMode});\n      }\n      const res = await base44.entities.Cliente.filter({ portal_usuario_id: user.id });\n      return resolvePortalClienteVinculado(res, user);\n    },\n    enabled: !!user?.id && !authLoading && !authError,\n  });\n\n  const session = resolvePortalSessionState({\n    authLoading,\n    authError,\n    user,\n    vinculoLoading: vinculoQuery.isLoading,\n    vinculoFetched: vinculoQuery.isFetched,",
        "  const { user, isLoading: authLoading, error: authError } = useUser();\n  const startedAtRef = React.useRef(Date.now());\n  const [nowTs, setNowTs] = React.useState(Date.now());\n  const requestedClienteId = sanitizePortalClienteId({ requestedClienteId: propClienteId, adminMode });\n\n  const vinculoQuery = useQuery({\n    queryKey: ['meu-cliente', user?.id, requestedClienteId, adminMode],\n    queryFn: async () => {\n      if (requestedClienteId) {\n        const res = await base44.entities.Cliente.filter({ id: requestedClienteId });\n        return res[0] || null;\n      }\n      const res = await base44.entities.Cliente.filter({ portal_usuario_id: user.id });\n      return res[0] || null;\n    },\n    enabled: !!user && !authLoading,\n  });\n\n  const session = resolvePortalSessionState({\n    authLoading,\n    authError,\n    user,\n    vinculoLoading: vinculoQuery.isLoading,\n    vinculoFetched: vinculoQuery.isFetched,"
      ],
      [
        "              </Button>\n            </Link>\n          </div>\n        </CardContent>\n      </Card>\n    </div>\n  );\n}\n",
        "              </Button>\n            </Link>\n          </div>\n        </CardContent>\n      </Card>\n    </div>\n  );\n}"
      ]
    ]
  },
  "src/components/portal/DashboardClienteInterativo.jsx": {
    "hash": "aed8f2661220d877d059b9d23a492b5983dd3264cc1046bb35e33884af402f7c",
    "hunks": [
      [
        "import { \n  ShoppingBag, Truck, DollarSign, FileText, Clock, \n  CheckCircle2, Package, TrendingUp, AlertCircle, Loader2,\n  Target, RefreshCw, Zap\n} from \"lucide-react\";\nimport { Button } from \"@/components/ui/button\";\nimport { useUser } from \"@/components/lib/UserContext\";\nimport { format } from \"date-fns\";\nimport { resolvePortalSessionState, resolvePortalClienteVinculado } from \"@/components/lib/portalClientePolicy\";\n\n/**\n * V21.5 - Dashboard Interativo COMPLETO com Tempo Real\n * ✅ Status de pedidos em tempo real (15s refresh)\n * ✅ Rastreamento de entregas atualizado (10s refresh)\n * ✅ Timeline de atividades\n * ✅ Métricas dinâmicas e KPIs visuais\n * ✅ Oportunidades em tempo real",
        "import { \n  ShoppingBag, Truck, DollarSign, FileText, Clock, \n  CheckCircle2, Package, TrendingUp, AlertCircle, Loader2,\n  Target, RefreshCw, Zap\n} from \"lucide-react\";\nimport { Button } from \"@/components/ui/button\";\nimport { useUser } from \"@/components/lib/UserContext\";\nimport { format } from \"date-fns\";\nimport { resolvePortalSessionState } from \"@/components/lib/portalClientePolicy\";\n\n/**\n * V21.5 - Dashboard Interativo COMPLETO com Tempo Real\n * ✅ Status de pedidos em tempo real (15s refresh)\n * ✅ Rastreamento de entregas atualizado (10s refresh)\n * ✅ Timeline de atividades\n * ✅ Métricas dinâmicas e KPIs visuais\n * ✅ Oportunidades em tempo real"
      ],
      [
        "export default function DashboardClienteInterativo() {\n  const { user, isLoading: authLoading, error: authError } = useUser();\n  const startedAtRef = React.useRef(Date.now());\n  const [autoRefresh, setAutoRefresh] = React.useState(true);\n\n  const vinculoQuery = useQuery({\n    queryKey: ['cliente-portal', user?.id],\n    queryFn: async () => {\n      if (!user?.id || authLoading || authError) throw new Error('Sessao do portal indisponivel.');\n      const clientes = await base44.entities.Cliente.filter({ portal_usuario_id: user.id });\n      return resolvePortalClienteVinculado(clientes, user);\n    },\n    enabled: !!user?.id && !authLoading && !authError,\n    refetchInterval: 30000\n  });\n  const session = resolvePortalSessionState({\n    authLoading,\n    authError,\n    user,\n    vinculoLoading: vinculoQuery.isLoading,\n    vinculoFetched: vinculoQuery.isFetched,",
        "export default function DashboardClienteInterativo() {\n  const { user, isLoading: authLoading, error: authError } = useUser();\n  const startedAtRef = React.useRef(Date.now());\n  const [autoRefresh, setAutoRefresh] = React.useState(true);\n\n  const vinculoQuery = useQuery({\n    queryKey: ['cliente-portal', user?.id],\n    queryFn: async () => {\n      const clientes = await base44.entities.Cliente.filter({ portal_usuario_id: user.id });\n      return clientes[0] || null;\n    },\n    enabled: !!user?.id && !authLoading,\n    refetchInterval: 30000\n  });\n  const session = resolvePortalSessionState({\n    authLoading,\n    authError,\n    user,\n    vinculoLoading: vinculoQuery.isLoading,\n    vinculoFetched: vinculoQuery.isFetched,"
      ],
      [
        "              ))}\n            </div>\n          </CardContent>\n        </Card>\n      )}\n    </div>\n  );\n}\n",
        "              ))}\n            </div>\n          </CardContent>\n        </Card>\n      )}\n    </div>\n  );\n}"
      ]
    ]
  },
  "src/components/portal/DocumentosCliente.jsx": {
    "hash": "642b8f82d7747c351f15bc840e561939c93d6826bf4f4132ed4716778665a0e6",
    "hunks": [
      [
        "import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';\nimport { Badge } from '@/components/ui/badge';\nimport { Button } from '@/components/ui/button';\nimport { Input } from '@/components/ui/input';\nimport { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';\nimport { FileText, Download, Search, CreditCard, Eye, Calendar } from 'lucide-react';\nimport { toast } from 'sonner';\nimport { displayScalar, isSafeHttpUrl } from '@/lib/utils';\nimport { useUser } from '@/components/lib/UserContext';\nimport {\n  applyPortalReadScope,\n  buildPortalDocumentoLinks,\n  buildSegundaViaPortal,\n  filtrarTitulosPortal,\n  resolvePortalClienteVinculado,\n} from '@/components/lib/portalClientePolicy';\n\n/**\n * V21.5 - Documentos & Boletos COMPLETO\n * ✅ NFes com XML/DANFE download\n * ✅ Boletos com PIX copia-cola\n * ✅ Links de pagamento\n * ✅ Alertas de vencimento\n * ✅ w-full h-full\n */\nexport default function DocumentosCliente() {\n  const { user: sessionUser, isLoading: authLoading, error: authError } = useUser();\n  const [searchTerm, setSearchTerm] = useState('');\n  const qc = useQueryClient();\n\n  const { data: contexto, isLoading: loadingCtx } = useQuery({\n    queryKey: ['portal-docs-contexto', sessionUser?.id],\n    enabled: !!sessionUser?.id && !authLoading && !authError,\n    queryFn: async () => {\n      if (!sessionUser?.id || authLoading || authError) throw new Error('Sessao do portal indisponivel.');\n      const user = await base44.auth.me();\n      if (user?.id !== sessionUser.id) throw new Error('Sessao do portal alterada.');\n      const clientes = await base44.entities.Cliente.filter({ portal_usuario_id: user.id });\n      const cliente = resolvePortalClienteVinculado(clientes, user);\n      return { user, cliente, clienteId: cliente?.id || null };\n    },\n  });\n\n  const cliente = !authLoading && !authError && contexto?.user?.id === sessionUser?.id ? contexto?.cliente : null;\n  const clienteId = cliente?.id;\n\n  const { data: notasFiscais = [], isLoading: loadingNFe } = useQuery({\n    queryKey: ['minhas-nfes', clienteId, sessionUser?.id],\n    enabled: !!clienteId,\n    queryFn: async () => {\n      if (!clienteId) return [];\n      const list = await base44.entities.NotaFiscal.filter({\n        cliente_fornecedor_id: clienteId,\n      }, '-data_emissao', 100);\n      return applyPortalReadScope({\n        entityName: 'NotaFiscal',\n        portalClienteId: clienteId,\n        records: list.map((item) => ({ ...item, cliente_id: item.cliente_id || item.cliente_fornecedor_id })),\n      });\n    },\n  });\n\n  const { data: contasReceber = [], isLoading: loadingBoletos } = useQuery({\n    queryKey: ['meus-boletos', clienteId, sessionUser?.id],\n    enabled: !!clienteId,\n    queryFn: async () => {\n      if (!clienteId) return [];\n      const list = await base44.entities.ContaReceber.filter({ cliente_id: clienteId }, '-data_vencimento', 100);\n      return filtrarTitulosPortal(list, clienteId);\n    },\n  });\n\n  const emitirSegundaVia = useMutation({\n    mutationFn: async (/** @type {import('../lib/portalClientePolicy').PortalRecord} */ titulo) => {\n      if (typeof titulo?.id !== 'string' || !titulo.id.trim()) throw new Error('Identificador do titulo invalido para escrita.');",
        "import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';\nimport { Badge } from '@/components/ui/badge';\nimport { Button } from '@/components/ui/button';\nimport { Input } from '@/components/ui/input';\nimport { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';\nimport { FileText, Download, Search, CreditCard, Eye, Calendar } from 'lucide-react';\nimport { toast } from 'sonner';\nimport { displayScalar, isSafeHttpUrl } from '@/lib/utils';\nimport {\n  applyPortalReadScope,\n  buildPortalDocumentoLinks,\n  buildSegundaViaPortal,\n  filtrarTitulosPortal,\n  resolvePortalClienteId,\n} from '@/components/lib/portalClientePolicy';\n\n/**\n * V21.5 - Documentos & Boletos COMPLETO\n * ✅ NFes com XML/DANFE download\n * ✅ Boletos com PIX copia-cola\n * ✅ Links de pagamento\n * ✅ Alertas de vencimento\n * ✅ w-full h-full\n */\nexport default function DocumentosCliente() {\n  const [searchTerm, setSearchTerm] = useState('');\n  const qc = useQueryClient();\n\n  const { data: contexto, isLoading: loadingCtx } = useQuery({\n    queryKey: ['portal-docs-contexto'],\n    queryFn: async () => {\n      const user = await base44.auth.me();\n      const clientes = await base44.entities.Cliente.filter({ portal_usuario_id: user.id });\n      const cliente = clientes[0] || null;\n      return { user, cliente, clienteId: resolvePortalClienteId(clientes, user) };\n    },\n  });\n\n  const cliente = contexto?.cliente;\n  const clienteId = contexto?.clienteId;\n\n  const { data: notasFiscais = [], isLoading: loadingNFe } = useQuery({\n    queryKey: ['minhas-nfes', clienteId],\n    enabled: !!clienteId,\n    queryFn: async () => {\n      const list = await base44.entities.NotaFiscal.filter({\n        cliente_fornecedor_id: clienteId,\n      }, '-data_emissao', 100);\n      return applyPortalReadScope({\n        entityName: 'NotaFiscal',\n        portalClienteId: clienteId,\n        records: list.map((item) => ({ ...item, cliente_id: item.cliente_id || item.cliente_fornecedor_id })),\n      });\n    },\n  });\n\n  const { data: contasReceber = [], isLoading: loadingBoletos } = useQuery({\n    queryKey: ['meus-boletos', clienteId],\n    enabled: !!clienteId,\n    queryFn: async () => {\n      const list = await base44.entities.ContaReceber.filter({ cliente_id: clienteId }, '-data_vencimento', 100);\n      return filtrarTitulosPortal(list, clienteId);\n    },\n  });\n\n  const emitirSegundaVia = useMutation({\n    mutationFn: async (/** @type {import('../lib/portalClientePolicy').PortalRecord} */ titulo) => {\n      if (typeof titulo?.id !== 'string' || !titulo.id.trim()) throw new Error('Identificador do titulo invalido para escrita.');"
      ]
    ]
  }
};
const chatNotificationEdits = {
  "src/components/portal/ChatVendedor.jsx": [
    [
      "      // 1. Criar interação de chat\n      await base44.entities.ChatbotInteracao.create({\n        cliente_id: clienteId,",
      "      // 1. Criar interação de chat\n      const interacao = await base44.entities.ChatbotInteracao.create({\n        cliente_id: clienteId,"
    ],
    [
      "\n      const podeNotificar = cliente?.id === clienteId\n        && [cliente.vendedor_responsavel_id, cliente.group_id, cliente.empresa_id]\n          .every(value => typeof value === 'string' && value.trim());\n      let vendedorNotificado = false;\n      if (podeNotificar) {\n        try {\n          const receipt = await base44.entities.Notificacao.create({\n            usuario_id: cliente.vendedor_responsavel_id,\n            group_id: cliente.group_id,\n            empresa_id: cliente.empresa_id,\n            tipo: 'chat_cliente',\n            titulo: `💬 Nova mensagem de ${cliente.nome}`,\n            mensagem: mensagemTexto.substring(0, 100),\n            link_acao: '/HubAtendimento',\n            prioridade: 'alta',\n          });\n          vendedorNotificado = Boolean(receipt?.id);\n        } catch {\n          vendedorNotificado = false;\n        }\n      }\n\n      return { vendedorNotificado };\n    },\n    onSuccess: (resultado) => {\n      queryClient.invalidateQueries({ queryKey: ['chat-cliente', clienteId] });\n      setMensagem('');\n      toast.success(resultado?.vendedorNotificado ? 'Mensagem enviada e notificação registrada.' : 'Mensagem enviada.');\n    }\n",
      "\n      // 2. Notificar vendedor responsável\n      if (cliente?.vendedor_responsavel_id) {\n        await base44.entities.Notificacao.create({\n          usuario_id: cliente.vendedor_responsavel_id,\n          tipo: 'chat_cliente',\n          titulo: `💬 Nova mensagem de ${cliente.nome}`,\n          mensagem: mensagemTexto.substring(0, 100),\n          link: `/chatbot?cliente_id=${clienteId}`,\n          prioridade: 'alta'\n        });\n      }\n\n      return interacao;\n    },\n    onSuccess: () => {\n      queryClient.invalidateQueries({ queryKey: ['chat-cliente', clienteId] });\n      setMensagem('');\n      toast.success('Mensagem enviada! Vendedor será notificado.');\n    }\n"
    ]
  ],
  "src/pages/PortalCliente.jsx": [
    [
      "          <TabsContent value=\"chat\" className=\"mt-0 w-full\">\n            <ChatVendedor clienteId={cliente.id} />\n          </TabsContent>\n",
      "          <TabsContent value=\"chat\" className=\"mt-0 w-full\">\n            <ChatVendedor />\n          </TabsContent>\n"
    ]
  ]
};

export function portalNotificationRemainder(file, text) {
 const notificationEdits = chatNotificationEdits[file];
 if (notificationEdits && (text.includes('const podeNotificar') || text.includes('<ChatVendedor clienteId={cliente.id} />'))) {
   const eol = text.includes('\r\n') ? '\r\n' : '\n';
   for (const [after, before] of notificationEdits) {
     const reviewed = after.replace(/\n/g, eol);
     assert.equal(text.split(reviewed).length, 2, 'Exact portal notification change');
     text = text.replace(reviewed, () => before.replace(/\n/g, eol));
   }
 }
 return text;
}

const portalOrderEdits = {
  "src/components/portal/AnalyticsPortalCliente.jsx": [
    [
      "import React from 'react';\n",
      "import React from 'react';\nimport { useQuery } from '@tanstack/react-query';\nimport { base44 } from '@/api/base44Client';\n"
    ],
    [
      "import { usePortalOrders } from './usePortalOrders';\n",
      "import { isPortalClienteIdentificado } from '@/components/lib/portalClientePolicy';\n"
    ],
    [
      "export default function AnalyticsPortalCliente({ cliente }) {\n  const { pedidos, scope, pending, failed } = usePortalOrders(cliente);\n",
      "/** @param {{clienteId?: string}} props */\nexport default function AnalyticsPortalCliente({ clienteId }) {\n  const { data: pedidos = [] } = useQuery({\n    queryKey: ['analytics-pedidos', clienteId],\n    queryFn: () => isPortalClienteIdentificado(clienteId) ? base44.entities.Pedido.filter({ cliente_id: clienteId }, '-data_pedido', 100) : Promise.resolve([]),\n    enabled: isPortalClienteIdentificado(clienteId),\n  });\n"
    ],
    [
      "  if (!scope) return <p role=\"status\">O cliente vinculado precisa ter grupo e empresa identificados. Operações indisponíveis.</p>;\n  if (pending) return <p role=\"status\">Carregando compras…</p>;\n  if (failed) return <p role=\"alert\">Não foi possível carregar as compras deste cliente.</p>;\n",
      "  if (!isPortalClienteIdentificado(clienteId)) return <p role=\"status\">Cliente do portal não identificado. Operações indisponíveis.</p>;\n"
    ]
  ],
  "src/components/portal/HistoricoComprasCliente.jsx": [
    [
      "import React from 'react';\n",
      "import React from 'react';\nimport { useQuery } from '@tanstack/react-query';\nimport { base44 } from '@/api/base44Client';\n"
    ],
    [
      "import { usePortalOrders } from './usePortalOrders';\n",
      "import { isPortalClienteIdentificado } from '@/components/lib/portalClientePolicy';\n"
    ],
    [
      "export default function HistoricoComprasCliente({ cliente }) {\n  const { pedidos, scope, pending, failed } = usePortalOrders(cliente);\n",
      "/** @param {{clienteId?: string}} props */\nexport default function HistoricoComprasCliente({ clienteId }) {\n  const { data: cliente } = useQuery({\n    queryKey: ['cliente-historico', clienteId],\n    queryFn: () => isPortalClienteIdentificado(clienteId) ? base44.entities.Cliente.filter({ id: clienteId }).then(r => r[0]) : Promise.resolve(null),\n    enabled: isPortalClienteIdentificado(clienteId),\n  });\n\n  const { data: pedidos = [] } = useQuery({\n    queryKey: ['historico-pedidos', clienteId, cliente?.empresa_id, cliente?.group_id],\n    queryFn: () => isPortalClienteIdentificado(clienteId) ? base44.entities.Pedido.filter({ cliente_id: clienteId, empresa_id: cliente?.empresa_id || undefined, group_id: cliente?.group_id || undefined }, '-data_pedido', 100) : Promise.resolve([]),\n    enabled: isPortalClienteIdentificado(clienteId),\n  });\n"
    ],
    [
      "    produto: String(p.descricao || 'Produto').substring(0, 20),\n",
      "    produto: p.descricao.substring(0, 20),\n"
    ],
    [
      "  if (!scope) return <p role=\"status\">O cliente vinculado precisa ter grupo e empresa identificados. Operações indisponíveis.</p>;\n  if (pending) return <p role=\"status\">Carregando compras…</p>;\n  if (failed) return <p role=\"alert\">Não foi possível carregar as compras deste cliente.</p>;\n",
      "  if (!isPortalClienteIdentificado(clienteId)) return <p role=\"status\">Cliente do portal não identificado. Operações indisponíveis.</p>;\n"
    ]
  ],
  "src/pages/PortalCliente.jsx": [
    ["            <PedidosCliente cliente={cliente} />\n", "            <PedidosCliente />\n"],
    ["            <RastreamentoRealtime cliente={cliente} />\n", "            <RastreamentoRealtime />\n"],
    [
      "            <AnalyticsPortalCliente cliente={cliente} />\n",
      "            <AnalyticsPortalCliente />\n"
    ],
    [
      "            <HistoricoComprasCliente cliente={cliente} />\n",
      "            <HistoricoComprasCliente />\n"
    ]
  ]
};

const trackingNavigationEdits = [
  [
    "  const deliveryId = searchParams.get('entrega');\n  const abrirRastreamento = (id) => {\n    const params = new URLSearchParams(searchParams);\n    params.set('tab', 'rastreamento');\n    if (id) params.set('entrega', id);\n    else params.delete('entrega');\n    setSearchParams(params);\n  };\n",
    ""
  ],
  [
    "          params.delete('entrega');\n",
    ""
  ],
  [
    "            <PedidosCliente cliente={cliente} onTrackDelivery={abrirRastreamento} />\n",
    "            <PedidosCliente cliente={cliente} />\n"
  ],
  [
    "            <RastreamentoRealtime cliente={cliente} deliveryId={deliveryId} onClearDelivery={() => abrirRastreamento(null)} />\n",
    "            <RastreamentoRealtime cliente={cliente} />\n"
  ]
];

export function restorePortalOrdersSource(file, text) {
 if (file === 'src/pages/PortalCliente.jsx' && text.includes('const abrirRastreamento')) {
   const eol = text.includes('\r\n') ? '\r\n' : '\n';
   for (const [after, before] of trackingNavigationEdits) {
     const reviewed = after.replace(/\n/g, eol);
     assert.equal(text.split(reviewed).length, 2, 'Exact Portal tracking navigation change');
     text = text.replace(reviewed, () => before.replace(/\n/g, eol));
   }
 }
 const orderEdits = portalOrderEdits[file];
 if (orderEdits && (text.includes('const { pedidos, scope, pending, failed }') || text.includes('<AnalyticsPortalCliente cliente={cliente} />'))) {
   const eol = text.includes('\r\n') ? '\r\n' : '\n';
   for (const [after, before] of orderEdits) {
     const reviewed = after.replace(/\n/g, eol);
     if (reviewed.includes('<PedidosCliente cliente={cliente} />') && text.includes('<PedidosCliente />')) continue;
     if (reviewed.includes('<RastreamentoRealtime cliente={cliente} />') && text.includes('<RastreamentoRealtime />')) continue;
     assert.equal(text.split(reviewed).length, 2, 'Exact scoped portal orders change');
     text = text.replace(reviewed, () => before.replace(/\n/g, eol));
   }
 }
 return text;
}

const dashboardFinanceEdits = [
  [
    "  calcularSaldoPortal,\n  filtrarTitulosPortal,\n} from \"@/components/lib/portalClientePolicy\";\nimport { portalOrdersScope, selectPortalScopeRows } from \"./portalOrdersScope\";\nimport BoletosList from \"@/components/portal/BoletosList\";",
    "  calcularSaldoPortal,\n} from \"@/components/lib/portalClientePolicy\";\nimport BoletosList from \"@/components/portal/BoletosList\";"
  ],
  [
    "\n  const escopoContas = portalOrdersScope(cliente, user?.id);\n  const { data: contasReceber = [], isPending: contasPendentes, isError: erroContas } = useQuery({\n    queryKey: ['minhas-contas', cliente?.id, user?.id, escopoContas],\n    queryFn: async () => {\n      if (!escopoContas) return [];\n      const rows = await base44.entities.ContaReceber.filter(escopoContas, '-data_vencimento', 100);\n      return filtrarTitulosPortal(selectPortalScopeRows(rows, escopoContas), escopoContas.cliente_id);\n    },\n    enabled: !!escopoContas,\n  });\n  const saldoDisponivel = !!escopoContas && !contasPendentes && !erroContas;\n",
    "\n  const { data: contasReceber = [] } = useQuery({\n    queryKey: ['minhas-contas', cliente?.id],\n    queryFn: () => base44.entities.ContaReceber.filter({ \n      cliente_id: cliente?.id \n    }, '-data_vencimento', 50),\n    enabled: !!cliente\n  });\n"
  ],
  [
    "                <p className=\"text-sm text-slate-600\">Contas Abertas</p>\n                {saldoDisponivel ? (\n                  <>\n                    <p className=\"text-3xl font-bold text-orange-600\">{saldoPortal.quantidade}</p>\n                    <p className=\"text-xs text-slate-500 mt-1\">\n                      R$ {saldoPortal.aberto.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\n                      {saldoPortal.atrasado > 0 ? ` • atrasado R$ ${saldoPortal.atrasado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : ''}\n                    </p>\n                  </>\n                ) : (\n                  <p role=\"status\" className=\"text-xs text-slate-500 mt-1\">\n                    {escopoContas && contasPendentes ? 'Carregando saldo…' : 'Saldo indisponível'}\n                  </p>\n                )}\n              </div>",
    "                <p className=\"text-sm text-slate-600\">Contas Abertas</p>\n                <p className=\"text-3xl font-bold text-orange-600\">{saldoPortal.quantidade}</p>\n                <p className=\"text-xs text-slate-500 mt-1\">\n                  R$ {saldoPortal.aberto.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}\n                  {saldoPortal.atrasado > 0 ? ` • atrasado R$ ${saldoPortal.atrasado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : ''}\n                </p>\n              </div>"
  ],
  [
    "\n      {saldoDisponivel && contasAtrasadas.length > 0 && (\n        <Alert className=\"border-red-300 bg-red-50\">\n",
    "\n      {contasAtrasadas.length > 0 && (\n        <Alert className=\"border-red-300 bg-red-50\">\n"
  ]
];

export function restoreDashboardFinanceSource(file, text) {
 if (file === 'src/components/portal/DashboardCliente.jsx' && text.includes('const escopoContas')) {
   const eol = text.includes('\r\n') ? '\r\n' : '\n';
   for (const [after, before] of dashboardFinanceEdits) {
     const reviewed = after.replace(/\n/g, eol);
     assert.equal(text.split(reviewed).length, 2, 'Exact Dashboard finance scope change');
     text = text.replace(reviewed, () => before.replace(/\n/g, eol));
   }
 }

 return text;
}

export function consolidation82Remainder(file,text,verify=true){
 text = restoreDashboardFinanceSource(file, text);
 if (file === 'src/pages/PortalCliente.jsx' && text.includes('<DocumentosCliente clienteId={cliente.id} />')) {
   const reviewed = '<DocumentosCliente clienteId={cliente.id} />';
   assert.equal(text.split(reviewed).length, 2, 'Exact linked Portal documents entry');
   text = text.replace(reviewed, '<DocumentosCliente />');
 }
 text=consolidation83Remainder(file,portalNotificationRemainder(file,restorePortalOrdersSource(file,text)),false);
 const entry=consolidation82Hunks[file];if(!entry)return text;
 let source=text.replace(/\r\n/g,'\n');
 for(const [after,before] of entry.hunks){assert.equal(source.split(after).length,2,file+': exact identity/checksum hunk');source=source.replace(after,before);}
 if(verify)assert.equal(crypto.createHash('sha256').update(source).digest('hex'),entry.hash,file+': entire previous source');
 return text.includes('\r\n')?source.replace(/\n/g,'\r\n'):source;
}
