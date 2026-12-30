import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import ts from 'typescript';

const cases = [
  ['src/components/financeiro/GeradorLinkPagamento.jsx',
    `/** @param {{titulo?: {id?: string, group_id?: string, grupo_id?: string, empresa_id?: string,
 * valor_total?: number | string, valor?: number | string, cliente_nome?: string, cliente?: string,
 * cliente_id?: string, cliente_cpf_cnpj?: string, numero_titulo?: string, numero_documento?: string},
 * pedido?: {id?: string, group_id?: string, grupo_id?: string, empresa_id?: string,
 * valor_total?: number | string, valor?: number | string, cliente_nome?: string, cliente?: string,
 * cliente_id?: string, cliente_cpf_cnpj?: string}, onClose: () => void}} props */
`, '97395a9375441041674b8e9ea713d8a3fdfb169e7bee7dd22caddc00ad4fb0fe'],
  ['src/components/sistema/DashboardPerformance.jsx',
    ' * @param {{empresaId?: string, grupoId?: string}} props\n',
    'ed354a83810671a424727d2a76ac9a00bdb75075b06d67180aa2a62cc7a0e9df'],
];
const read = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const hash = text => crypto.createHash('sha256').update(text).digest('hex');
const options = { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.React, removeComments: true };
// Reconstitui a fonte histórica antes das mudanças de escopo revisadas aqui.
const reviewedLinkScope = [
  [
    "import { useUser } from \"@/components/lib/UserContext\";\nimport useContextoVisual from \"@/components/lib/useContextoVisual\";\nimport usePermissions from \"@/components/lib/usePermissions\";\nimport { pertenceAEmpresa } from \"@/components/lib/financeiroTituloPolicy\";\nimport { persistOperationalAudit } from \"@/components/lib/uiAudit\";\nimport { toast } from \"sonner\";\n\n",
    "import { useUser } from \"@/components/lib/UserContext\";\nimport useContextoVisual from \"@/components/lib/useContextoVisual\";\nimport usePermissions from \"@/components/lib/usePermissions\";\nimport { persistOperationalAudit } from \"@/components/lib/uiAudit\";\nimport { toast } from \"sonner\";\n\n"
  ],
  [
    "export default function GeradorLinkPagamento({ titulo, pedido, onClose }) {\n  const { user } = useUser();\n  const queryClient = useQueryClient();\n  const { contextoCanonico, contextoValido, isLoading: contextoCarregando, createInContext, updateInContext } = useContextoVisual();\n  const { hasPermission, isLoading: permissoesCarregando } = usePermissions();\n  const [linkGerado, setLinkGerado] = useState(null);\n  const [copiado, setCopiado] = useState(false);\n  const [config, setConfig] = useState({\n",
    "export default function GeradorLinkPagamento({ titulo, pedido, onClose }) {\n  const { user } = useUser();\n  const queryClient = useQueryClient();\n  const { empresaAtual, grupoAtual, createInContext, updateInContext } = useContextoVisual();\n  const { hasPermission } = usePermissions();\n  const [linkGerado, setLinkGerado] = useState(null);\n  const [copiado, setCopiado] = useState(false);\n  const [config, setConfig] = useState({\n"
  ],
  [
    "  });\n\n  const origem = titulo || pedido || {};\n  const { groupId, empresaId } = contextoCanonico;\n  const contextoPronto = Boolean(user?.id && contextoValido && groupId && empresaId && !contextoCarregando);\n  const origemNoEscopo = Boolean(origem.id && pertenceAEmpresa(origem, groupId, empresaId)\n    && (!pedido || (pedido.id && pertenceAEmpresa(pedido, groupId, empresaId))));\n  const podeGerarLink = hasPermission(\"Financeiro\", \"Contas a Receber\", \"editar\")\n    || hasPermission(\"Financeiro\", \"ContaReceber\", \"editar\")\n    || hasPermission(\"Financeiro\", \"Cobranca\", \"criar\")\n    || hasPermission(\"Financeiro\", null, \"editar\");\n  const valor = Number(titulo?.valor_total || titulo?.valor || pedido?.valor_total || pedido?.valor || 0);\n  const clienteNome = sanitizeText(titulo?.cliente_nome || titulo?.cliente || pedido?.cliente_nome || pedido?.cliente);\n  const bloqueado = !contextoPronto || !origemNoEscopo || permissoesCarregando || !podeGerarLink;\n\n  const withContext = (payload = {}) => ({\n    ...payload,\n",
    "  });\n\n  const origem = titulo || pedido || {};\n  const groupId = origem?.group_id || origem?.grupo_id || grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;\n  const empresaId = origem?.empresa_id || empresaAtual?.id || null;\n  const contextoValido = Boolean(groupId || empresaId);\n  const podeGerarLink = hasPermission(\"Financeiro\", \"Contas a Receber\", \"editar\")\n    || hasPermission(\"Financeiro\", \"ContaReceber\", \"editar\")\n    || hasPermission(\"Financeiro\", \"Cobranca\", \"criar\")\n    || hasPermission(\"Financeiro\", null, \"editar\");\n  const valor = Number(titulo?.valor_total || titulo?.valor || pedido?.valor_total || pedido?.valor || 0);\n  const clienteNome = sanitizeText(titulo?.cliente_nome || titulo?.cliente || pedido?.cliente_nome || pedido?.cliente);\n  const bloqueado = !contextoValido || !empresaId || !podeGerarLink;\n\n  const withContext = (payload = {}) => ({\n    ...payload,\n"
  ],
  [
    "\n  const gerarLink = useMutation({\n    mutationFn: async () => {\n      if (!contextoPronto || !origemNoEscopo || permissoesCarregando) {\n        throw new Error(\"Confirme a empresa ativa e selecione um título ou pedido dessa empresa.\");\n      }\n      if (!podeGerarLink) {\n        await auditLink(\"bloqueado_sem_permissao\", false, { permissao: \"Financeiro.ContaReceber.editar\" });\n",
    "\n  const gerarLink = useMutation({\n    mutationFn: async () => {\n      if (!contextoValido || !empresaId) {\n        await auditLink(\"bloqueado_sem_contexto\", false, { titulo_id: titulo?.id, pedido_id: pedido?.id });\n        throw new Error(\"Selecione uma empresa do grupo antes de gerar o link.\");\n      }\n      if (!podeGerarLink) {\n        await auditLink(\"bloqueado_sem_permissao\", false, { permissao: \"Financeiro.ContaReceber.editar\" });\n"
  ],
  [
    "  });\n\n  const copiarLink = () => {\n    if (bloqueado || !linkGerado || !isSafeUrl(linkGerado)) return;\n    navigator.clipboard.writeText(linkGerado);\n    setCopiado(true);\n    toast.success(\"Link copiado!\");\n",
    "  });\n\n  const copiarLink = () => {\n    if (!linkGerado || !isSafeUrl(linkGerado)) return;\n    navigator.clipboard.writeText(linkGerado);\n    setCopiado(true);\n    toast.success(\"Link copiado!\");\n"
  ],
  [
    "        </CardTitle>\n      </CardHeader>\n      <CardContent className=\"space-y-6 pt-6\">\n        {bloqueado ? (\n          <Alert className=\"border-amber-300 bg-amber-50\">\n            <AlertTriangle className=\"w-4 h-4 text-amber-600\" />\n            <AlertDescription className=\"text-amber-900\">\n              {contextoCarregando || permissoesCarregando\n                ? \"Verificando empresa e permissões.\"\n                : !contextoPronto\n                  ? \"Selecione uma empresa do grupo antes de gerar o link.\"\n                  : !origemNoEscopo\n                    ? \"Selecione um título ou pedido da empresa ativa.\"\n                    : \"Seu perfil não tem permissão para gerar link de pagamento.\"}\n            </AlertDescription>\n          </Alert>\n        ) : !linkGerado ? (\n          <>\n            <div className=\"p-4 bg-slate-50 rounded-lg\">\n              <div className=\"flex justify-between mb-2\">\n",
    "        </CardTitle>\n      </CardHeader>\n      <CardContent className=\"space-y-6 pt-6\">\n        {!linkGerado ? (\n          <>\n            <div className=\"p-4 bg-slate-50 rounded-lg\">\n              <div className=\"flex justify-between mb-2\">\n"
  ],
  [
    "              </div>\n            </div>\n\n            <div>\n              <Label htmlFor=\"geradorlinkpagam-gateway-de-pagamento\">Gateway de Pagamento</Label>\n              <Select\n",
    "              </div>\n            </div>\n\n            {bloqueado && (\n              <Alert className=\"border-amber-300 bg-amber-50\">\n                <AlertTriangle className=\"w-4 h-4 text-amber-600\" />\n                <AlertDescription className=\"text-amber-900\">\n                  {!contextoValido || !empresaId\n                    ? \"Selecione uma empresa do grupo antes de gerar o link.\"\n                    : \"Seu perfil não tem permissão para gerar link de pagamento.\"}\n                </AlertDescription>\n              </Alert>\n            )}\n\n            <div>\n              <Label htmlFor=\"geradorlinkpagam-gateway-de-pagamento\">Gateway de Pagamento</Label>\n              <Select\n"
  ]
];
const reviewedPresentation = {
  "src/components/financeiro/GeradorLinkPagamento.jsx": [
    ["        throw new Error(\"Sem permissão para gerar link de pagamento.\");", "        throw new Error(\"Sem permissao para gerar link de pagamento.\");"],
    ["        throw new Error(\"Informe um título ou pedido com valor válido.\");", "        throw new Error(\"Informe um titulo ou pedido com valor valido.\");"],
    ["      const confirmado = window.confirm(\"Gerar link de pagamento e ordem de liquidação pendente? Esta ação será auditada.\");", "      const confirmado = window.confirm(\"Gerar link de pagamento e ordem de liquidacao pendente? Esta acao sera auditada.\");"],
    ["      if (!isSafeUrl(link)) throw new Error(\"Link de pagamento inválido.\");", "      if (!isSafeUrl(link)) throw new Error(\"Link de pagamento invalido.\");"],
    ["                    : \"Seu perfil não tem permissão para gerar link de pagamento.\"}", "                    : \"Seu perfil nao tem permissao para gerar link de pagamento.\"}"],
    ["              <Label htmlFor=\"geradorlinkpagam-gateway-de-pagamento\">Gateway de Pagamento</Label>", "              <Label>Gateway de Pagamento</Label>"],
    ["                <SelectTrigger id=\"geradorlinkpagam-gateway-de-pagamento\">", "                <SelectTrigger>"],
    ["              <Label htmlFor=\"geradorlinkpagamen-validade-do-link-dias\">Validade do Link (dias)</Label>\n              <Input id=\"geradorlinkpagamen-validade-do-link-dias\"\n                type=\"number\" inputMode=\"numeric\"", "              <Label>Validade do Link (dias)</Label>\n              <Input\n                type=\"number\""],
    ["              <p>Pagamento sera registrado automaticamente após confirmação</p>\n              <p>Cliente receberá notificação por e-mail/WhatsApp</p>", "              <p>Pagamento sera registrado automaticamente apos confirmacao</p>\n              <p>Cliente recebera notificacao por e-mail/WhatsApp</p>"],
  ],
  "src/components/sistema/DashboardPerformance.jsx": [
    ["         aria-label=\"Período do dashboard de performance\">", "        >"],
    ["         aria-label=\"Filtrar performance por módulo\">", "        >"],
    ["        <TabsList className=\"grid w-full grid-cols-4\" aria-label=\"Abas do dashboard de performance\">", "        <TabsList className=\"grid w-full grid-cols-4\">"],
    ["                    <p role=\"status\" aria-live=\"polite\">Nenhuma query lenta detectada</p>", "                    <p>Nenhuma query lenta detectada</p>"],
    ["                    <p role=\"status\" aria-live=\"polite\">Nenhum erro detectado</p>", "                    <p>Nenhum erro detectado</p>"],
    ["                    <p role=\"status\" aria-live=\"polite\">Nenhum alerta ativo</p>", "                    <p>Nenhum alerta ativo</p>"],
  ],
};
function before(source, annotation) {
  assert.equal(source.split(annotation).length, 2, 'one exact annotation');
  return source.replace(annotation, '');
}
for (const [file, annotation, expected] of cases) {
  const verifiedSource = () => {
    let source = read(file);
    for (const [current, previous] of [...(file.endsWith("GeradorLinkPagamento.jsx") ? reviewedLinkScope : []), ...reviewedPresentation[file]]) {
      assert.equal(source.split(current).length - 1, 1, current);
      source = source.replace(current, previous);
    }
    return source;
  };
  test(`${file}: complete previous source and executable behavior unchanged`, () => {
    const source = verifiedSource(), previous = before(source, annotation);
    assert.equal(hash(previous), expected);
    assert.equal(ts.transpileModule(source, { compilerOptions: options }).outputText,
      ts.transpileModule(previous, { compilerOptions: options }).outputText);
  });
  test(`${file}: invariant rejects missing, duplicate and unrelated edits`, () => {
    const source = verifiedSource();
    assert.throws(() => before(source.replace(annotation, ''), annotation));
    assert.throws(() => before(source.replace(annotation, annotation + annotation), annotation));
    assert.notEqual(hash(before('// unintended\n' + source, annotation)), expected);
  });
}

test('actual optional context/origin props accept existing callers and reject wrong identity, amount and callback types', () => {
  const filename = path.resolve('tests/synthetic-optional-context.jsx');
  const lines = [
    "import React from 'react';",
    "import Link from '../src/components/financeiro/GeradorLinkPagamento';",
    "import Performance from '../src/components/sistema/DashboardPerformance';",
    '<Performance/>;',
    "<Performance empresaId='synthetic-a' grupoId='synthetic-group'/>;",
    "<Link titulo={{id:'synthetic-title',valor_total:'12.34'}} onClose={()=>{}}/>;",
    "<Link pedido={{id:'synthetic-order',valor:12.34}} onClose={()=>{}}/>;",
  ];
  const negatives = [];
  for (const line of [
    '<Performance empresaId={123}/>;', '<Performance grupoId={{id:123}}/>;',
    '<Link titulo={{id:123}} onClose={()=>{}}/>;',
    '<Link pedido={{valor:true}} onClose={()=>{}}/>;', '<Link onClose="invalid"/>;',
  ]) { negatives.push(lines.length); lines.push(line); }
  const config = { allowJs: true, checkJs: true, noEmit: true, jsx: ts.JsxEmit.ReactJSX,
    target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, skipLibCheck: true,
    baseUrl: process.cwd(), paths: { '@/*': ['./src/*'] } };
  const host = ts.createCompilerHost(config), original = host.readFile;
  host.readFile = file => path.resolve(file) === filename ? lines.join('\n') : original(file);
  const diagnostics = ts.createProgram([filename], config, host).getSemanticDiagnostics()
    .filter(error => error.file && path.resolve(error.file.fileName) === filename);
  assert.deepEqual(diagnostics.map(error => error.file.getLineAndCharacterOfPosition(error.start).line), negatives,
    JSON.stringify(diagnostics.map(error => ts.flattenDiagnosticMessageText(error.messageText, '\n'))));
});
