import { organizacionalSourceForPath } from './helpers/organizacionalRemainder.js';
const readOrganizacionalSource = (file, ...args) => organizacionalSourceForPath(file, fs.readFileSync(file, ...args));
test('Cliente contatos/locais: remainder rejeita omissao repeticao e efeito colateral nos hunks', () => {
  const source = read('src/components/cadastros/CadastroClienteCompleto.jsx');
  const payload = [
    '    // null = desconhecido (não comando público); [] = limpeza explícita; omit = não tocar.',
    '    ...(data.contatos === undefined || data.contatos === null',
    '      ? {}',
    '      : {',
    '          contatos: sanitizeContatos(data.contatos),',
    '          ...(data.expectedVersion !== undefined',
    '            ? { expectedVersion: data.expectedVersion }',
    '            : (data.contatos_version !== undefined',
    '              ? { expectedVersion: data.contatos_version }',
    '              : {})),',
    '        }),',
  ].join('\n');
  const mapper = [
    '        // Ausência/null ≠ [] : omitir evita wipe; [] hidratado = limpeza explícita prévia.',
    '        ...(record.contatos === undefined || record.contatos === null',
    '          ? {}',
    '          : { contatos: record.contatos }),',
    '        ...(record.contatos_version !== undefined',
    '          ? { contatos_version: record.contatos_version, expectedVersion: record.contatos_version }',
    '          : {}),',
  ].join('\n');
  const locaisPayload = [
    '    ...(data.locais_entrega === undefined',
    '      ? {}',
    '      : {',
    '          locais_entrega: Array.isArray(data.locais_entrega)',
    '            ? data.locais_entrega.slice(0, 50).map(sanitizeEndereco)',
    '            : [],',
    '        }),',
  ].join('\n');
  const locaisMapper = [
    '        ...(record.locais_entrega === undefined',
    '          ? {}',
    '          : { locais_entrega: record.locais_entrega || [] }),',
  ].join('\n');
  const docsPayload = '    ...(data.documentos === undefined ? {} : { documentos: sanitizeDocumentos(data.documentos) }),';
  const docsMapper = '        ...(record.documentos === undefined ? {} : { documentos: record.documentos || [] }),';
  for (const hunk of [payload, mapper, locaisPayload, locaisMapper, docsPayload, docsMapper]) {
    assert.equal(source.split(hunk).length - 1, 1);
    assert.throws(() => clienteContactPresenceRemainder(source.replace(hunk, '')));
    assert.throws(() => clienteContactPresenceRemainder(source.replace(hunk, hunk + '\n' + hunk)));
  }
  for (const [hunk, variable, field] of [
    [payload, 'data', 'contatos'],
    [mapper, 'record', 'contatos'],
    [locaisPayload, 'data', 'locais_entrega'],
    [locaisMapper, 'record', 'locais_entrega'],
    [docsPayload, 'data', 'documentos'],
    [docsMapper, 'record', 'documentos'],
  ]) {
    const forged = hunk.replace(
      `${variable}.${field} ===`,
      `Object.assign(${variable},{nome:'FORGED'}).${field} ===`,
    );
    assert.throws(() => clienteContactPresenceRemainder(source.replace(hunk, forged)));
  }
});

test('Cliente contatos: remainder mantem alteracao externa visivel ao hash integral', () => {
  const source = read('src/components/cadastros/CadastroClienteCompleto.jsx');
  const original = clienteContactPresenceRemainder(source);
  const target = '    nome_fantasia: sanitizeText(data.nome_fantasia, 180),';
  assert.equal(source.split(target).length - 1, 1);
  const forged = source.replace(target, "    nome_fantasia: 'FORGED',");
  assert.notEqual(createHash('sha256').update(clienteContactPresenceRemainder(forged)).digest('hex'),
    createHash('sha256').update(original).digest('hex'));
});

test('Cliente local preflight: peel nao aceita omissao, repeticao ou permissao adulterada', () => {
  const source = read('src/components/cadastros/CadastroClienteCompleto.jsx');
  const start = source.indexOf('        locaisDraft = data.locais_entrega;');
  const end = source.indexOf('        delete payload.locais_entrega;', start);
  const hunk = source.slice(start, end);
  assert.ok(hunk.includes("hasPermission('Cadastros', 'cliente_local', action)"));
  for (const replacement of ['', hunk + hunk, hunk.replace("hasPermission('Cadastros', 'cliente_local', action)", 'true')]) {
    assert.throws(() => clienteContactPresenceRemainder(source.replace(hunk, replacement)));
  }
});

test('Identidade visual: hunks exatos nao aceitam omissao, repeticao ou adulteracao',()=>{
  const file='src/components/cadastros/CadastroClienteCompleto.jsx';
  const source=clienteLocaisReviewRemainder(file, clienteLocaisPurposeRemainder(file, read(file)));
  assert.doesNotThrow(()=>clienteContactPresenceRemainder(source));
  for(const [after]of identityDisplayHunks){
    for(const forged of ['',after+after,after.replace(/\S/,'!')])
      assert.throws(()=>clienteContactPresenceRemainder(source.replace(after,forged)));
  }
});

test('RG HTTP: exact peel rejects omission, repetition and changes while retaining the historical whole form', () => {
  // Continuity: Completo já sem MASTER extras UI; guards RG só nos hunks Continuity.
  const source = clienteDocumentoRemainder(read('src/components/cadastros/CadastroClienteCompleto.jsx'));
  assert.doesNotThrow(() => clienteContactPresenceRemainder(source));
  for (const [after] of rgHttpHunks) {
    for (const replacement of ['', after + after, after.replace('rg', 'rg /* FORGED */')])
      assert.throws(() => clienteContactPresenceRemainder(source.replace(after, replacement)));
  }
  const digest = text => createHash('sha256').update(clienteContactPresenceRemainder(text)).digest('hex');
  assert.notEqual(digest(source + '\n// OUTSIDE_RG\n'), digest(source));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import ts from 'typescript';
import { clienteLocaisReviewRemainder, clienteLocaisReviewHunks, clienteLocaisReviewBaseline } from './helpers/clienteLocaisReviewRemainder.js';
import { clienteLocaisPurposeRemainder, clienteLocaisPurposeHunks, clienteLocaisPurposeBaseline } from './helpers/clienteLocaisPurposeRemainder.js';
import { clienteLocalOperationalRemainder, clienteDocumentoRemainder, clienteInativacaoRemainder } from './helpers/clienteLocalOperationalRemainder.js';
import { execFileSync } from 'node:child_process';
import { clienteConferenciaRemainder } from './helpers/consolidation81Remainder.js';

test('Purpose review exact layer preserves c93, ancestors and outside-edit semantics', () => {
  const digest = source => createHash('sha256').update(source).digest('hex');
  const at = (revision, file) => execFileSync('git', ['show', `${revision}:${file}`], { encoding: 'utf8' }).replace(/\r\n/g, '\n');
  const oldHelper = 'tests/helpers/clienteLocaisReviewRemainder.js';
  assert.equal(read(oldHelper), at(clienteLocaisPurposeBaseline, oldHelper));
  for (const [file, entry] of Object.entries(clienteLocaisPurposeHunks)) {
    const source = clienteLocalOperationalRemainder(file, read(file)), previous = at(clienteLocaisPurposeBaseline, file);
    assert.equal(digest(previous), entry.hash);
    assert.equal(clienteLocaisPurposeRemainder(file, source), previous);
    assert.equal(clienteLocaisPurposeRemainder(file, previous), previous);
    assert.equal(clienteLocaisPurposeRemainder(file, source.replace(/\n/g, '\r\n')), previous.replace(/\n/g, '\r\n'));
    const historical = value => file.endsWith('.jsx') ? clienteContactPresenceRemainder(value) : clienteConferenciaRemainder(file, value);
    assert.equal(historical(source), historical(previous));
    const ancestor = at(clienteLocaisReviewBaseline, file);
    assert.equal(clienteLocaisPurposeRemainder(file, ancestor), ancestor);
    assert.equal(historical(source), historical(ancestor));
    for (const [after, before] of entry.hunks) {
      assert.equal(source.split(after).length, 2);
      for (const replacement of [before, after + after, after.replace(/\S/, '!')]) {
        const forged = source.replace(after, replacement);
        if (forged === previous) assert.equal(historical(forged), historical(previous));
        else assert.throws(() => historical(forged));
      }
      // Relocar hunk extras (import/apply) ainda pode peelar 1×; finalidade/API locais devem falhar.
      const relocated = source.replace(after, before) + '\n' + after;
      if (after.includes('finalidade=') || after.includes('listLocaisReviewPage')) {
        assert.throws(() => historical(relocated));
      } else {
        assert.throws(() => clienteLocaisPurposeRemainder(file, relocated));
      }
    }
    assert.throws(() => clienteLocaisPurposeRemainder(file, source + '\n// OUTSIDE_PURPOSE\n'));
    for (const input of [source, previous, ancestor]) {
      const forged = input + '\n// OUTSIDE_ANCESTRAL_PIN\n';
      if (file.endsWith('.jsx')) assert.notEqual(digest(historical(forged)), digest(historical(input)));
      else assert.throws(() => historical(forged));
    }
  }
});

test('Frozen review additions retain HEAD and ancestor guards without widening the remainder', () => {
  const digest = text => createHash('sha256').update(text).digest('hex');
  for (const [file, entry] of Object.entries(clienteLocaisReviewHunks)) {
    const source = clienteLocaisPurposeRemainder(file, read(file));
    const ancestor = execFileSync('git', ['show', `${clienteLocaisReviewBaseline}:${file}`], { encoding: 'utf8' }).replace(/\r\n/g, '\n');
    assert.equal(digest(ancestor), entry.hash);
    assert.equal(clienteLocaisReviewRemainder(file, source), ancestor);
    assert.equal(clienteLocaisReviewRemainder(file, ancestor), ancestor);
    assert.equal(clienteLocaisReviewRemainder(file, source.replace(/\n/g, '\r\n')), ancestor.replace(/\n/g, '\r\n'));
    const historical = value => file.endsWith('.jsx')
      ? clienteContactPresenceRemainder(value)
      : clienteConferenciaRemainder(file, value);
    assert.equal(historical(source), historical(ancestor));
    for (const [addition, previous] of entry.hunks) {
      for (const replacement of [previous, addition + addition, addition.replace(/\S/, '!')]) {
        const forged = source.replace(addition, replacement);
        // Removing the sole method is the exact ancestor, not a malformed new revision.
        if (forged === ancestor) assert.equal(historical(forged), historical(ancestor));
        else assert.throws(() => clienteLocaisReviewRemainder(file, forged));
      }
      const moved = source.replace(addition, previous) + '\n' + addition;
      assert.throws(() => clienteLocaisReviewRemainder(file, moved));
    }
    const outside = source + '\n// OUTSIDE_FROZEN_REVIEW\n';
    assert.throws(() => clienteLocaisReviewRemainder(file, outside));
    if (file.endsWith('.jsx')) {
      assert.notEqual(digest(historical(outside)), digest(historical(source)));
      assert.notEqual(digest(historical(ancestor + '\n// OUTSIDE_ANCESTOR\n')), digest(historical(ancestor)));
    } else {
      assert.throws(() => historical(outside));
      assert.throws(() => historical(ancestor + '\n// OUTSIDE_ANCESTOR\n'));
      // A valid older input already stripped of the conference layer stays valid.
      const older = execFileSync('git', ['show', `e36231b3a7e546aa9fd2529abb8d5edb61d8189c:${file}`], { encoding: 'utf8' }).replace(/\r\n/g, '\n');
      assert.equal(clienteLocaisReviewRemainder(file, older), older);
    }
  }
});

const read = path => {
  const source = readOrganizacionalSource(path, 'utf8').replace(/\r\n/g, '\n');
  return path === 'src/components/cadastros/CadastroClienteCompleto.jsx'
    ? clienteInativacaoRemainder(source)
    : source;
};
const parse = (path, source = read(path)) => ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
function nodes(tree, predicate) {
  const found = [];
  const visit = node => { if (predicate(node)) found.push(node); ts.forEachChild(node, visit); };
  visit(tree); return found;
}
function once(source, current, previous) {
  assert.equal(source.split(current).length - 1, 1, 'exact integration hunk');
  return source.replace(current, previous);
}
const identityDisplayHunks = [["  upload_por: sanitizeText(doc?.upload_por, 180)\n})) : [];\n\nexport default function CadastroClienteCompleto({ cliente: clienteProp, item, data, initialData, defaultValues, isOpen, onClose, onSuccess, windowMode = false, onSubmit, onSave, isLoadingRecord = false, loadIncomplete = false }) {\n  // Normaliza: aceita tanto \"cliente\" (legado) quanto \"item\"/\"data\" (novo Visualizador)\n  const cliente = clienteProp || item || data || initialData || defaultValues || null;\n  const onCloseNorm = onClose || onSave || onSubmit;\n  const [activeTab, setActiveTab] = useState(\"dados-gerais\");\n  const [isSaving, setIsSaving] = useState(false);\n  const editLoadBlockedRef = useRef(false);\n  editLoadBlockedRef.current = Boolean(isLoadingRecord || loadIncomplete);\n\n  const { toast } = useToast();\n  const queryClient = useQueryClient();","  upload_por: sanitizeText(doc?.upload_por, 180)\n})) : [];\n\nexport default function CadastroClienteCompleto({ cliente: clienteProp, item, data, initialData, defaultValues, isOpen, onClose, onSuccess, windowMode = false, onSubmit, onSave }) {\n  // Normaliza: aceita tanto \"cliente\" (legado) quanto \"item\"/\"data\" (novo Visualizador)\n  const cliente = clienteProp || item || data || initialData || defaultValues || null;\n  const onCloseNorm = onClose || onSave || onSubmit;\n  const [activeTab, setActiveTab] = useState(\"dados-gerais\");\n  const [isSaving, setIsSaving] = useState(false);\n\n  const { toast } = useToast();\n  const queryClient = useQueryClient();"],["  } = useContextoVisual();\n  const { canCreate, canEdit, canDelete, hasPermission } = usePermissions();\n  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || cliente?.group_id || null;\n  const { isCurrent: isScopeCurrent, assertCurrent: assertScopeCurrent } = useCadastroFormScopeGuard(groupId, empresaAtual?.id);\n  const isFormScopeCurrent = () => !editLoadBlockedRef.current && isScopeCurrent();\n  const assertFormScopeCurrent = () => {\n    assertScopeCurrent();\n    if (editLoadBlockedRef.current) throw new Error('Recarregue o cadastro completo antes de salvar. O rascunho foi preservado.');\n  };\n  const contextKey = empresaAtual?.id || groupId || \"sem-contexto\";\n  const contextoValido = Boolean(empresaAtual?.id || groupId || cliente?.empresa_id || cliente?.group_id);\n  const podeCriar = canCreate(\"Cadastros\", \"Cliente\") || canCreate(\"Cadastros\", null);","  } = useContextoVisual();\n  const { canCreate, canEdit, canDelete, hasPermission } = usePermissions();\n  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || cliente?.group_id || null;\n  const { isCurrent: isFormScopeCurrent, assertCurrent: assertFormScopeCurrent } = useCadastroFormScopeGuard(groupId, empresaAtual?.id);\n  const contextKey = empresaAtual?.id || groupId || \"sem-contexto\";\n  const contextoValido = Boolean(empresaAtual?.id || groupId || cliente?.empresa_id || cliente?.group_id);\n  const podeCriar = canCreate(\"Cadastros\", \"Cliente\") || canCreate(\"Cadastros\", null);"],["\n  const handleExcluir = () => {\n    try { assertFormScopeCurrent(); }\n    catch (error) { toast({ title: 'Salvamento bloqueado', description: error.message, variant: 'destructive' }); return; }\n    if (!window.confirm(`Tem certeza que deseja excluir o cliente \"${formData.nome}\"? Esta ação não pode ser desfeita.`)) {\n      return;\n    }","\n  const handleExcluir = () => {\n    try { assertFormScopeCurrent(); }\n    catch (error) { toast({ title: 'Contexto alterado', description: error.message, variant: 'destructive' }); return; }\n    if (!window.confirm(`Tem certeza que deseja excluir o cliente \"${formData.nome}\"? Esta ação não pode ser desfeita.`)) {\n      return;\n    }"],["                data-permission={cliente?.id ? \"Cadastros.Cliente.editar\" : \"Cadastros.Cliente.criar\"}\n                data-action=\"Cadastros.Cliente.salvar\"\n                data-sensitive\n                disabled={isSaving || saveMutation.isPending || isLoadingRecord || loadIncomplete || !contextoValido || (clienteBoundId ? !podeEditar : !podeCriar)}\n                className=\"bg-sky-600 hover:bg-sky-700\"\n              >\n                <Save className=\"w-4 h-4 mr-2\" />","                data-permission={cliente?.id ? \"Cadastros.Cliente.editar\" : \"Cadastros.Cliente.criar\"}\n                data-action=\"Cadastros.Cliente.salvar\"\n                data-sensitive\n                disabled={isSaving || saveMutation.isPending || !contextoValido || (clienteBoundId ? !podeEditar : !podeCriar)}\n                className=\"bg-sky-600 hover:bg-sky-700\"\n              >\n                <Save className=\"w-4 h-4 mr-2\" />"],["                  </Select>\n                </div>\n\n                {(formData.tipo !== \"Pessoa Jurídica\" || (formData.nome && formData.nome.trim() !== (formData.razao_social || \"\").trim())) && <div className=\"col-span-2\">\n                  <Label htmlFor=\"nome\">{formData.tipo === \"Pessoa Jurídica\" ? \"Nome de exibição\" : \"Nome completo *\"}</Label>\n                  <Input\n                    id=\"nome\"\n                    value={formData.nome}\n                    onChange={(e) => setFormData({ ...formData, nome: e.target.value })}\n                    required={formData.tipo !== \"Pessoa Jurídica\"}\n                  />\n                </div>\n                }\n\n                {formData.tipo === \"Pessoa Jurídica\" && (\n                  <>","                  </Select>\n                </div>\n\n                <div className=\"col-span-2\">\n                  <Label htmlFor=\"nome\">Nome / Razão Social *</Label>\n                  <Input\n                    id=\"nome\"\n                    value={formData.nome}\n                    onChange={(e) => setFormData({ ...formData, nome: e.target.value })}\n                    required\n                  />\n                </div>\n\n                {formData.tipo === \"Pessoa Jurídica\" && (\n                  <>"],["                        id=\"razao_social\"\n                        value={formData.razao_social}\n                        onChange={(e) => setFormData({ ...formData, razao_social: e.target.value })}\n                        required\n                      />\n                    </div>\n","                        id=\"razao_social\"\n                        value={formData.razao_social}\n                        onChange={(e) => setFormData({ ...formData, razao_social: e.target.value })}\n                      />\n                    </div>\n"],["                )}\n\n                <div className=\"col-span-2 pt-4 border-t\">\n                  <h3 className=\"font-semibold mb-3\">Endereço Principal (Fiscal)</h3>\n                  <div className=\"grid grid-cols-4 gap-4\">\n                    <div>\n                      <Label htmlFor=\"cep\">CEP</Label>","                )}\n\n                <div className=\"col-span-2 pt-4 border-t\">\n                  <h3 className=\"font-semibold mb-3\">Endereço Principal</h3>\n                  <div className=\"grid grid-cols-4 gap-4\">\n                    <div>\n                      <Label htmlFor=\"cep\">CEP</Label>"]];
const masterExtrasUiHunks = [
  [
    "import {\n  applyClienteMasterExtrasToHttpPayload,\n  isClienteMasterStorageRequired,\n} from \"@/api/clienteMasterExtrasUi\";\n",
    '',
  ],
  [
    '    rg: "",\n'
    + '    // Create: \'\' = opcional vazio (omit no wire); undefined só em carga edit ausente.\n'
    + '    numero_caixa_postal: "",\n'
    + '    cep_caixa_postal: "",\n'
    + '    caixa_postal_cobranca: "",\n'
    + '    inscricao_produtor_rural: "",\n',
    '    rg: "",\n',
  ],
  [
    '      rg: "",\n'
    + '      numero_caixa_postal: "",\n'
    + '      cep_caixa_postal: "",\n'
    + '      caixa_postal_cobranca: "",\n'
    + '      inscricao_produtor_rural: "",\n'
    + '      inscricao_estadual: "",\n',
    '      rg: "",\n'
    + '      inscricao_estadual: "",\n',
  ],
  [
    '      if (isHttpBackendMode) {\n'
    + '        // Extensões MASTER (rg/caixa/produtor): omit ≠ limpar; \'\' ≠ clear (Codex).\n'
    + '        applyClienteMasterExtrasToHttpPayload(payload, data);\n'
    + '      }\n',
    '      if (isHttpBackendMode) {\n'
    + '        if (data.rg !== undefined) payload.rg = data.rg;\n'
    + '        else delete payload.rg;\n'
    + '      }\n',
  ],
  [
    '      const storageRequired = isClienteMasterStorageRequired(err);\n'
    + '      // MASTER pode ter gravado; sync parcial ≠ sucesso — invalida; UI já reconciliou se possível.\n'
    + '      if (partial) {\n'
    + '        queryClient.invalidateQueries({ queryKey: [\'clientes\'] });\n'
    + '      }\n'
    + '      toast({\n'
    + '        title: !sameScope\n'
    + '          ? "Contexto alterado"\n'
    + '          : (storageRequired\n'
    + '            ? "❌ Extensões MASTER sem storage revisado"\n'
    + '            : (partial ? "❌ Endereços parcialmente sincronizados" : "❌ Erro ao salvar cliente")),\n'
    + '        description: sameScope\n'
    + '          ? (storageRequired\n'
    + '            ? "Schema antigo ou colunas RG/caixa postal/produtor ainda não aplicadas. Rascunho preservado — omissão ≠ limpar; sem inventar sucesso."\n'
    + '            : (err?.message || String(error)))\n'
    + '          : "A operação anterior falhou. Reabra o cadastro no contexto atual.",\n',
    '      // MASTER pode ter gravado; sync parcial ≠ sucesso — invalida; UI já reconciliou se possível.\n'
    + '      if (partial) {\n'
    + '        queryClient.invalidateQueries({ queryKey: [\'clientes\'] });\n'
    + '      }\n'
    + '      toast({\n'
    + '        title: !sameScope\n'
    + '          ? "Contexto alterado"\n'
    + '          : (partial ? "❌ Endereços parcialmente sincronizados" : "❌ Erro ao salvar cliente"),\n'
    + '        description: sameScope\n'
    + '          ? (err?.message || String(error))\n'
    + '          : "A operação anterior falhou. Reabra o cadastro no contexto atual.",\n',
  ],
  // Restaura adjacência RG → Endereço Fiscal (peel identityDisplayHunks).
  [
    '                        data-campo="rg"\n'
    + '                        data-persistencia={formData.rg === undefined ? \'nao-carregado\' : \'rascunho\'}\n'
    + '                        placeholder={formData.rg === undefined ? \'Não recuperado nesta carga\' : undefined}\n'
    + '                      />\n'
    + '                      <p className="text-xs text-amber-800 mt-1" data-campo-estado="rg-master-extra">\n'
    + '                        RG no MASTER — omitir ≠ limpar; schema antigo → 503 STORAGE_REQUIRED.\n'
    + '                      </p>\n'
    + '                    </div>\n'
    + '                  </>\n'
    + '                )}\n\n'
    + '                <div className="col-span-2 pt-4 border-t space-y-3" data-block="cliente-master-extras">\n'
    + '                  <h3 className="font-semibold">Extensões MASTER (caixa postal / produtor)</h3>\n'
    + '                  <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded px-2 py-1.5" role="status" data-fonte="cliente-master-extras-contrato">\n'
    + '                    Contrato Codex no mesmo Cliente: numero_caixa_postal, cep_caixa_postal, caixa_postal_cobranca,\n'
    + '                    inscricao_produtor_rural. Opcionais; omissão ≠ limpar. SQL candidato pode não estar aplicado —\n'
    + '                    escrita com storage ausente → 503 CLIENTE_MASTER_STORAGE_REQUIRED.\n'
    + '                  </p>\n'
    + '                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">\n'
    + '                    <div>\n'
    + '                      <Label htmlFor="numero_caixa_postal">Nº caixa postal</Label>\n'
    + '                      <Input\n'
    + '                        id="numero_caixa_postal"\n'
    + '                        value={formData.numero_caixa_postal ?? \'\'}\n'
    + '                        onChange={(e) => setFormData({\n'
    + '                          ...formData,\n'
    + '                          numero_caixa_postal: e.target.value === \'\' ? null : e.target.value,\n'
    + '                        })}\n'
    + '                        data-campo="numero_caixa_postal"\n'
    + '                        data-persistencia={formData.numero_caixa_postal === undefined ? \'nao-carregado\' : \'rascunho\'}\n'
    + '                        placeholder={formData.numero_caixa_postal === undefined ? \'Não recuperado nesta carga\' : undefined}\n'
    + '                      />\n'
    + '                    </div>\n'
    + '                    <div>\n'
    + '                      <Label htmlFor="cep_caixa_postal">CEP caixa postal</Label>\n'
    + '                      <Input\n'
    + '                        id="cep_caixa_postal"\n'
    + '                        value={formData.cep_caixa_postal ?? \'\'}\n'
    + '                        onChange={(e) => setFormData({\n'
    + '                          ...formData,\n'
    + '                          cep_caixa_postal: e.target.value === \'\' ? null : e.target.value,\n'
    + '                        })}\n'
    + '                        data-campo="cep_caixa_postal"\n'
    + '                        data-persistencia={formData.cep_caixa_postal === undefined ? \'nao-carregado\' : \'rascunho\'}\n'
    + '                        placeholder={formData.cep_caixa_postal === undefined ? \'Não recuperado nesta carga\' : \'00000000\'}\n'
    + '                      />\n'
    + '                    </div>\n'
    + '                    <div>\n'
    + '                      <Label htmlFor="caixa_postal_cobranca">Caixa postal cobrança</Label>\n'
    + '                      <Input\n'
    + '                        id="caixa_postal_cobranca"\n'
    + '                        value={formData.caixa_postal_cobranca ?? \'\'}\n'
    + '                        onChange={(e) => setFormData({\n'
    + '                          ...formData,\n'
    + '                          caixa_postal_cobranca: e.target.value === \'\' ? null : e.target.value,\n'
    + '                        })}\n'
    + '                        data-campo="caixa_postal_cobranca"\n'
    + '                        data-persistencia={formData.caixa_postal_cobranca === undefined ? \'nao-carregado\' : \'rascunho\'}\n'
    + '                        placeholder={formData.caixa_postal_cobranca === undefined ? \'Não recuperado nesta carga\' : undefined}\n'
    + '                      />\n'
    + '                    </div>\n'
    + '                    <div>\n'
    + '                      <Label htmlFor="inscricao_produtor_rural">Inscrição produtor rural</Label>\n'
    + '                      <Input\n'
    + '                        id="inscricao_produtor_rural"\n'
    + '                        value={formData.inscricao_produtor_rural ?? \'\'}\n'
    + '                        onChange={(e) => setFormData({\n'
    + '                          ...formData,\n'
    + '                          inscricao_produtor_rural: e.target.value === \'\' ? null : e.target.value,\n'
    + '                        })}\n'
    + '                        data-campo="inscricao_produtor_rural"\n'
    + '                        data-persistencia={formData.inscricao_produtor_rural === undefined ? \'nao-carregado\' : \'rascunho\'}\n'
    + '                        placeholder={formData.inscricao_produtor_rural === undefined ? \'Não recuperado nesta carga\' : undefined}\n'
    + '                      />\n'
    + '                    </div>\n'
    + '                  </div>\n'
    + '                </div>\n\n'
    + '                <div className="col-span-2 pt-4 border-t">\n'
    + '                  <h3 className="font-semibold mb-3">Endereço Principal (Fiscal)</h3>',
    '                      />\n'
    + '                    </div>\n'
    + '                  </>\n'
    + '                )}\n\n'
    + '                <div className="col-span-2 pt-4 border-t">\n'
    + '                  <h3 className="font-semibold mb-3">Endereço Principal (Fiscal)</h3>',
  ],
];
const rgHttpHunks = [
  // Purpose peels applyClienteMasterExtras → Continuity RG; contactPresence peels Continuity RG → ''.
  ['      if (isHttpBackendMode) {\n        if (data.rg !== undefined) payload.rg = data.rg;\n        else delete payload.rg;\n      }\n', ''],
  ['value={formData.rg ?? ""}', 'value={formData.rg}'],
  ['onChange={(e) => setFormData({ ...formData, rg: e.target.value === "" ? null : e.target.value })}',
    'onChange={(e) => setFormData({ ...formData, rg: e.target.value })}'],
];
// Browser-proven absence is not an explicit empty list. Preserve the old golden;
// accept only these two exact hunks, never arbitrary spread expressions.
// #401 prep: peels Completo draft/commitMode/persistBusy from #431/#432 keep-both (sem pin cego).
function clienteContactPresenceRemainder(source) {
  // Purpose peels extras MASTER + locais (verify=false); não repetir masterExtrasUiHunks aqui.
  source = clienteLocaisPurposeRemainder('src/components/cadastros/CadastroClienteCompleto.jsx', source, false);
  source = clienteLocaisReviewRemainder('src/components/cadastros/CadastroClienteCompleto.jsx', source, false);
  for (const [after, before] of identityDisplayHunks) source = once(source, after, before);
  for (const [after, before] of rgHttpHunks) source = once(source, after, before);
  source = once(source, '    saveMutation.mutate(isHttpBackendMode ? formData : buildPayload(formData), {', '    saveMutation.mutate(buildPayload(formData), {');
  source = once(source, '  prepareClienteLocaisHttpDraft,\n  isClienteLocalCanonicalId,\n', '');
  source = once(source, "      let locaisDraft = Object.prototype.hasOwnProperty.call(payload, 'locais_entrega')", "      const locaisDraft = Object.prototype.hasOwnProperty.call(payload, 'locais_entrega')");
  const preflightStart = '        locaisDraft = data.locais_entrega;';
  assert.equal(source.split(preflightStart).length - 1, 1, 'one reviewed local preflight');
  const start = source.indexOf(preflightStart);
  const end = source.indexOf('        delete payload.locais_entrega;', start);
  assert.ok(end > start, 'local preflight boundary');
  const preflight = source.slice(start, end);
  assert.equal(createHash('sha256').update(preflight).digest('hex'),
    'f8d72f848f19e1a5d5a49f405412319e0a4be32d6ed51f7c6e90506ada78afc9',
    'exact reviewed RBAC/payload preflight; historical golden unchanged');
  source = source.slice(0, start) + source.slice(end);
  source = once(source,
    'import {\n'
    + '  mapClienteLocalToUiEndereco,\n'
    + '  syncClienteLocaisViaHttp,\n'
    + '  CLIENTE_LOCAIS_SYNC_PARTIAL,\n'
    + '  isContatoCanalCanonico,\n'
    + '  partitionContatosByCanal,\n'
    + '} from "@/api/clienteHttpPayload";\n',
    '');
  // #591 CAS: sanitize rejeita truncamento → forma mínima anterior.
  source = once(source,
    "/** Preserva procedência/flags/null; rejeita acima do limite (200/2000) — sem truncar. */\n/** @param {string} message @param {string} code @param {number} [status] */\nconst contatosValidationError = (message, code, status = 422) => {\n  const err = /** @type {Error & { code: string, status: number }} */ (new Error(message));\n  err.code = code;\n  err.status = status;\n  return err;\n};\nconst assertContatoLen = (value, max, field) => {\n  if (value == null) return value;\n  const text = String(value);\n  if (text.length > max) {\n    throw contatosValidationError(\n      `Contato.${field} excede ${max} — rejeitado sem truncamento.`,\n      'CLIENTE_CONTATOS_VALIDATION',\n    );\n  }\n  return text;\n};\n/** Sanitiza sem truncar: rejeita acima do limite antes de qualquer slice. */\nconst sanitizeContatoField = (value, max, field) => {\n  if (value === undefined || value === null) return value;\n  assertContatoLen(value, max, field);\n  return sanitizeText(value, max);\n};\nconst sanitizeContatos = (contatos) => {\n  if (!Array.isArray(contatos)) {\n    throw contatosValidationError(\n      'contatos deve ser array — rejeitado sem converter em [].',\n      'CLIENTE_CONTATOS_VALIDATION',\n    );\n  }\n  if (contatos.length > 200) {\n    throw contatosValidationError(\n      'Contatos[] excede 200 itens — rejeitado sem truncamento.',\n      'CLIENTE_CONTATOS_VALIDATION',\n    );\n  }\n  const ids = new Set();\n  let principals = 0;\n  return contatos.map((contato) => {\n    const obsRaw = contato?.observacao !== undefined ? contato.observacao : contato?.obs;\n    const observacao = obsRaw === undefined ? undefined : (obsRaw === null ? null : sanitizeContatoField(obsRaw, 2000, 'observacao'));\n    const out = {\n      ...contato,\n      nome: contato?.nome === undefined ? undefined : (contato.nome === null ? null : sanitizeContatoField(contato.nome, 180, 'nome')),\n      cargo: contato?.cargo === undefined ? undefined : (contato.cargo === null ? null : sanitizeContatoField(contato.cargo, 120, 'cargo')),\n      departamento: contato?.departamento === undefined ? undefined : (contato.departamento === null ? null : sanitizeContatoField(contato.departamento, 120, 'departamento')),\n      tipo: sanitizeContatoField(contato?.tipo, 60, 'tipo'),\n      valor: contato?.valor === undefined ? undefined : (contato.valor === null ? null : sanitizeContatoField(contato.valor, 180, 'valor')),\n      ramal: contato?.ramal === undefined ? undefined : (contato.ramal === null ? null : sanitizeContatoField(contato.ramal, 40, 'ramal')),\n      ...(observacao !== undefined ? { observacao } : {}),\n    };\n    if (contato?.principal !== undefined) out.principal = contato.principal === true;\n    if (contato?.ativo !== undefined) out.ativo = contato.ativo === true;\n    if (contato?.id != null && String(contato.id).trim() !== '') {\n      const id = String(contato.id);\n      if (ids.has(id)) {\n        throw contatosValidationError('Contatos[] com id duplicado — rejeitado.', 'CLIENTE_CONTATOS_VALIDATION');\n      }\n      ids.add(id);\n      out.id = id;\n    }\n    if (out.principal === true) principals += 1;\n    if (principals > 1) {\n      throw contatosValidationError('Contatos[] com múltiplos principais — rejeitado.', 'CLIENTE_CONTATOS_VALIDATION');\n    }\n    if (contato?.contato_b2b_id != null && String(contato.contato_b2b_id).trim() !== '') {\n      throw contatosValidationError(\n        'contato_b2b_id sem resolução canônica — rejeitado.',\n        'CLIENTE_CONTATO_B2B_REVIEW_REQUIRED',\n        409,\n      );\n    }\n    return out;\n  });\n};\n",
    "const sanitizeContatos = (contatos) => Array.isArray(contatos) ? contatos.slice(0, 50).map((contato) => ({\n  ...contato,\n  tipo: sanitizeText(contato?.tipo, 60),\n  valor: sanitizeText(contato?.valor, 180),\n  principal: sanitizeBoolean(contato?.principal)\n})) : [];\n");
  // #591: mapToForm com espelho documento→cpf/cnpj → forma omit anterior.
  source = once(source,
    '    mapToForm: (record) => {\n'
    + '      // HTTP MASTER: documento unificado → cpf/cnpj da UI (zeros preservados; não inventa).\n'
    + '      const blank = (v) => v === undefined || v === null || (typeof v === \'string\' && v.trim() === \'\');\n'
    + '      const docRaw = record?.documento ?? record?.cpf_cnpj ?? \'\';\n'
    + '      const doc = String(docRaw ?? \'\').trim();\n'
    + '      const digits = doc.replace(/\\D/g, \'\');\n'
    + '      let cpf = record?.cpf;\n'
    + '      let cnpj = record?.cnpj;\n'
    + '      if (digits && !/^0+$/.test(digits)) {\n'
    + '        if (blank(cpf) && digits.length === 11) cpf = doc;\n'
    + '        if (blank(cnpj) && digits.length === 14) cnpj = doc;\n'
    + '      }\n'
    + '      return {\n'
    + '        ...record,\n'
    + '        ...(cpf !== undefined ? { cpf } : {}),\n'
    + '        ...(cnpj !== undefined ? { cnpj } : {}),\n'
    + '        // Ausência/null ≠ [] : omitir evita wipe; [] hidratado = limpeza explícita prévia.\n'
    + '        ...(record.contatos === undefined || record.contatos === null\n'
    + '          ? {}\n'
    + '          : { contatos: record.contatos }),\n'
    + '        ...(record.contatos_version !== undefined\n'
    + '          ? { contatos_version: record.contatos_version, expectedVersion: record.contatos_version }\n'
    + '          : {}),\n'
    + '        ...(record.locais_entrega === undefined\n'
    + '          ? {}\n'
    + '          : { locais_entrega: record.locais_entrega || [] }),\n'
    + '        condicao_comercial: record.condicao_comercial || {\n'
    + '          tabela_preco_id: "",\n'
    + '          forma_pagamento_padrao_id: "",\n'
    + '          percentual_desconto: 0,\n'
    + '          condicao_pagamento: "À Vista",\n'
    + '          limite_credito: 0,\n'
    + '          limite_credito_utilizado: 0,\n'
    + '          situacao_credito: "OK",\n'
    + '        },\n'
    + '        configuracao_fiscal: record.configuracao_fiscal || {\n'
    + '          regime_tributario: "Simples Nacional",\n'
    + '          cfop_padrao_venda: "5102",\n'
    + '          contribuinte_icms: true,\n'
    + '          tipo_contribuinte: "1 - Contribuinte",\n'
    + '          isento_ipi: false,\n'
    + '          isento_icms: false,\n'
    + '        },\n'
    + '        ...(record.documentos === undefined ? {} : { documentos: record.documentos || [] }),\n'
    + '      };\n'
    + '    },\n',
    '    mapToForm: (record) => ({\n'
    + '      ...record,\n'
    + '      ...(record.contatos === undefined ? {} : { contatos: record.contatos || [] }),\n'
    + '      ...(record.locais_entrega === undefined\n'
    + '        ? {}\n'
    + '        : { locais_entrega: record.locais_entrega || [] }),\n'
    + '      condicao_comercial: record.condicao_comercial || {\n'
    + '        tabela_preco_id: "",\n'
    + '        forma_pagamento_padrao_id: "",\n'
    + '        percentual_desconto: 0,\n'
    + '        condicao_pagamento: "À Vista",\n'
    + '        limite_credito: 0,\n'
    + '        limite_credito_utilizado: 0,\n'
    + '        situacao_credito: "OK",\n'
    + '      },\n'
    + '      configuracao_fiscal: record.configuracao_fiscal || {\n'
    + '        regime_tributario: "Simples Nacional",\n'
    + '        cfop_padrao_venda: "5102",\n'
    + '        contribuinte_icms: true,\n'
    + '        tipo_contribuinte: "1 - Contribuinte",\n'
    + '        isento_ipi: false,\n'
    + '        isento_icms: false,\n'
    + '      },\n'
    + '      ...(record.documentos === undefined ? {} : { documentos: record.documentos || [] }),\n'
    + '    }),\n');
  source = once(source,
    '      {Boolean(cliente?.id) && (formData.contatos === undefined || formData.locais_entrega === undefined || formData.documentos === undefined) && (\n'
    + '        <div\n'
    + '          className="mx-6 mt-3 rounded-sm border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 shrink-0"\n'
    + '          data-pendencia="cliente-parcial"\n'
    + '          role="status"\n'
    + '        >\n'
    + '          {[\n'
    + '            formData.contatos === undefined ? "contatos" : null,\n'
    + '            formData.locais_entrega === undefined ? "endereços de entrega/cobrança" : null,\n'
    + '            formData.documentos === undefined ? "documentos" : null,\n'
    + '          ].filter(Boolean).join(", ")\n'
    + '            + " ainda não recuperados nesta carga — o salvamento omite esses campos (sem apagar a fonte)."}\n'
    + '          {" "}Endereço cadastral/fiscal permanece em Dados Gerais; não presumir entrega = cadastral. Celular ≠ WhatsApp.\n'
    + '        </div>\n'
    + '      )}\n'
    + '\n'
    + '      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">\n',
    '      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">\n');
  source = once(source,
    '  /** Rascunho de contatos/endereços — NÃO grava no backend; só `handleSave`/`saveMutation` persistem. */\n'
    + '  /**\n'
    + '   * Exibição Contatos: canais canônicos apenas (quarentena ≠ contato válido).\n'
    + '   * Sem contatos[] no transporte: resumo escalar (≠ lista completa); omit-if-unknown no save.\n'
    + '   * Celular ≠ WhatsApp automático (mesmo contrato do Painel).\n'
    + '   */\n'
    + '  const contatosQuarentena = Array.isArray(formData.contatos)\n'
    + '    ? partitionContatosByCanal(formData.contatos).quarentena\n'
    + '    : [];\n'
    + '  const contatosViewForUi = (() => {\n'
    + '    if (Array.isArray(formData.contatos)) {\n'
    + '      return formData.contatos.filter((c) => isContatoCanalCanonico(c?.tipo));\n'
    + '    }\n'
    + '    const items = formData.contatos_escalares?.items;\n'
    + '    if (Array.isArray(items) && items.length > 0) {\n'
    + '      return items\n'
    + '        .map((item) => ({\n'
    + '          nome: "",\n'
    + '          tipo: item.tipo || item.canal || "Telefone",\n'
    + '          valor: item.valor || "",\n'
    + '          principal: false,\n'
    + '        }))\n'
    + '        .filter((c) => isContatoCanalCanonico(c.tipo));\n'
    + '    }\n'
    + '    const seeded = [];\n'
    + '    const push = (tipo, valor) => {\n'
    + '      if (valor == null || String(valor).trim() === "") return;\n'
    + '      seeded.push({ nome: "", tipo, valor: String(valor).trim(), principal: false });\n'
    + '    };\n'
    + '    push("E-mail", formData.email);\n'
    + '    push("Telefone", formData.telefone);\n'
    + '    push("Celular", formData.celular);\n'
    + '    return seeded;\n'
    + '  })();\n'
    + '\n'
    + '  /** Locais canônicos BFF — leitura; write via `/locais` no save (não MASTER). */\n'
    + '  const [locaisHttpView, setLocaisHttpView] = useState(/** @type {unknown[]|undefined} */ (undefined));\n'
    + '  /** Baseline lido para soft-delete só quando a carga HTTP concluiu (ref evita stale no mutate). */\n'
    + '  const locaisHttpBaselineRef = useRef(/** @type {unknown[]|null|undefined} */ (undefined));\n'
    + '  /** Último summary de sync `/locais` — BATCH_ATOMIC=false nunca vira toast de salvamento integral. */\n'
    + '  const lastLocaisSyncSummaryRef = useRef(/** @type {{\n'
    + '    skipped?: boolean,\n'
    + '    batchAtomic?: boolean,\n'
    + '    created?: number,\n'
    + '    updated?: number,\n'
    + '    deleted?: number,\n'
    + '  }|null} */ (null));\n'
    + '  useEffect(() => {\n'
    + '    const id = clienteBoundId || cliente?.id || null;\n'
    + '    if (!id || !isHttpBackendMode) {\n'
    + '      setLocaisHttpView(undefined);\n'
    + '      locaisHttpBaselineRef.current = undefined;\n'
    + '      return undefined;\n'
    + '    }\n'
    + '    let cancelled = false;\n'
    + '    const session = readErpHttpSession();\n'
    + '    if (!session?.token || !session?.groupId) {\n'
    + '      setLocaisHttpView(undefined);\n'
    + '      locaisHttpBaselineRef.current = undefined;\n'
    + '      return undefined;\n'
    + '    }\n'
    + '    (async () => {\n'
    + '      try {\n'
    + '        const api = createHttpApiClient({ getScope: () => readErpHttpSession() || {} });\n'
    + '        const rows = await api.clientes.listLocais(id, { limit: 50, ativo: true });\n'
    + '        if (cancelled) return;\n'
    + '        const mapped = (Array.isArray(rows) ? rows : []).map((row) => mapClienteLocalToUiEndereco(\n'
    + '          /** @type {Record<string, unknown>} */ (row),\n'
    + '        ));\n'
    + '        setLocaisHttpView(mapped);\n'
    + '        locaisHttpBaselineRef.current = mapped;\n'
    + '      } catch {\n'
    + '        if (!cancelled) {\n'
    + '          setLocaisHttpView(undefined);\n'
    + '          // Carga falhou: não autoriza remoção por omissão.\n'
    + '          locaisHttpBaselineRef.current = null;\n'
    + '        }\n'
    + '      }\n'
    + '    })();\n'
    + '    return () => { cancelled = true; };\n'
    + '  }, [clienteBoundId, cliente?.id]);\n'
    + '\n'
    + '  const locaisViewForUi = Array.isArray(formData.locais_entrega)\n'
    + '    ? formData.locais_entrega\n'
    + '    : (Array.isArray(locaisHttpView) ? locaisHttpView : []);\n'
    + '\n'
    + '  const applyContatosDraft = (novosContatos) => {\n'
    + '    setFormData((prev) => {\n'
    + '      const quarantine = Array.isArray(prev.contatos)\n'
    + '        ? partitionContatosByCanal(prev.contatos).quarentena\n'
    + '        : [];\n'
    + '      const validos = Array.isArray(novosContatos) ? novosContatos : [];\n'
    + '      return { ...prev, contatos: [...validos, ...quarantine] };\n'
    + '    });\n'
    + '  };\n'
    + '  const applyEnderecosDraft = (novosEnderecos) => {\n'
    + '    setFormData((prev) => ({ ...prev, locais_entrega: novosEnderecos }));\n'
    + '  };\n'
    + '\n'
    + '  /** Gravação efetiva no backend (proprietário canônico de persistência deste cadastro). */\n'
    + '  const handleSave = () => {\n',
    '  const handleSave = () => {\n');
  source = once(source,
    "      const payload = buildPayload(data);\n      // Write canônico: locais via /clientes/:id/locais — não empurrar no MASTER.\n      const locaisDraft = Object.prototype.hasOwnProperty.call(payload, 'locais_entrega')\n        ? payload.locais_entrega\n        : undefined;\n      if (isHttpBackendMode && locaisDraft !== undefined) {\n        delete payload.locais_entrega;\n      }\n      // Anexos documentos[] ≠ CPF/CNPJ MASTER ≠ ModeloDocumento — sem DocumentosCliente paralelo.\n      // Não vazio: fail-closed antes do MASTER (erro HTTP ≠ sucesso local). Vazio/omit: não envia.\n      if (isHttpBackendMode) {\n        const docsDraft = Object.prototype.hasOwnProperty.call(payload, 'documentos')\n          ? payload.documentos\n          : undefined;\n        if (Array.isArray(docsDraft) && docsDraft.length > 0) {\n          const err = /** @type {Error & { code: string, status: number, fields: string[] }} */ (\n            new Error(\n              'Anexos documentos[] ainda sem contrato BFF. Rascunho preservado — '\n                + 'CPF/CNPJ e demais campos MASTER não foram enviados neste save.',\n            )\n          );\n          err.code = 'CLIENTE_HTTP_UNSUPPORTED_FIELDS';\n          err.status = 422;\n          err.fields = ['documentos'];\n          throw err;\n        }\n        delete payload.documentos;\n      }\n\n      // Identidade do rascunho (boundId), não props — evita salvar A em B após reject switch.\n      const targetId = clienteBoundId || formData?.id || null;\n      let saved;\n      if (targetId) {\n        if (!podeEditar) throw new Error(\"Seu perfil nao permite editar clientes.\");\n        saved = await updateInContext('Cliente', targetId, payload);\n      } else {\n        if (!podeCriar) throw new Error(\"Seu perfil nao permite criar clientes.\");\n        saved = await createInContext('Cliente', payload);\n      }\n\n      if (isHttpBackendMode && locaisDraft !== undefined) {\n        assertFormScopeCurrent();\n        const clienteId = String(\n          (saved && typeof saved === 'object' && /** @type {{ id?: unknown }} */ (saved).id)\n            || targetId\n            || '',\n        ).trim();\n        if (!clienteId) {\n          throw new Error(\n            'Cliente MASTER gravado, mas id ausente para sincronizar endereços canônicos. '\n              + 'Rascunho de locais preservado — reabra e salve novamente.',\n          );\n        }\n        const sessionBefore = readErpHttpSession();\n        if (!sessionBefore?.token || !sessionBefore?.groupId) {\n          throw new Error(\n            'Sessão HTTP indisponível após salvar MASTER — endereços não sincronizados. '\n              + 'Erro remoto ≠ sucesso local; reabra o cadastro.',\n          );\n        }\n        const frozenScope = Object.freeze({\n          token: String(sessionBefore.token || ''),\n          groupId: String(sessionBefore.groupId || ''),\n          empresaId: String(sessionBefore.empresaId || ''),\n          actorId: String(sessionBefore.actorId || ''),\n          clienteId,\n        });\n        const assertLocaisScope = () => {\n          assertFormScopeCurrent();\n          const now = /** @type {Record<string, unknown>} */ (readErpHttpSession() || {});\n          if (\n            String(now.token || '') !== frozenScope.token\n            || String(now.groupId || '') !== frozenScope.groupId\n            || String(now.empresaId || '') !== frozenScope.empresaId\n            || String(now.actorId || '') !== frozenScope.actorId\n          ) {\n            const err = /** @type {Error & { code: string, status: number }} */ (\n              new Error('Contexto/sessão mudou durante sync de endereços. Reabra o cadastro.')\n            );\n            err.code = 'CONTEXT_CHANGED';\n            err.status = 409;\n            throw err;\n          }\n        };\n        const api = createHttpApiClient({ getScope: () => readErpHttpSession() || {} });\n        // baselineIds null se carga falhou: campo não carregado não apaga persistido.\n        const baselineView = locaisHttpBaselineRef.current;\n        const baselineIds = Array.isArray(baselineView)\n          ? baselineView\n            .map((row) => (row && typeof row === 'object'\n              ? String(/** @type {{ id?: unknown }} */ (row).id || '').trim()\n              : ''))\n            .filter(Boolean)\n          : null;\n        try {\n          const locaisSummary = await syncClienteLocaisViaHttp({\n            clienteId: frozenScope.clienteId,\n            draft: locaisDraft,\n            baselineIds,\n            assertScope: assertLocaisScope,\n            api: api.clientes,\n          });\n          // Summary no ref: mutation continua retornando o MASTER (contrato AST/consumidores).\n          lastLocaisSyncSummaryRef.current = locaisSummary;\n        } catch (syncErr) {\n          lastLocaisSyncSummaryRef.current = null;\n          const code = /** @type {Error & { code?: string }} */ (syncErr)?.code;\n          if (code === CLIENTE_LOCAIS_SYNC_PARTIAL) {\n            // Estado real: reconcilia baseline/rascunho com listLocais (reexecução segura).\n            try {\n              assertLocaisScope();\n              const rows = await api.clientes.listLocais(frozenScope.clienteId, {\n                limit: 50, ativo: true,\n              });\n              const mapped = (Array.isArray(rows) ? rows : []).map((row) => mapClienteLocalToUiEndereco(\n                /** @type {Record<string, unknown>} */ (row),\n              ));\n              setLocaisHttpView(mapped);\n              locaisHttpBaselineRef.current = mapped;\n              setFormData((prev) => ({ ...prev, locais_entrega: mapped }));\n            } catch {\n              locaisHttpBaselineRef.current = null;\n            }\n          }\n          throw syncErr;\n        }\n      }\n\n      return saved;\n",
    "      const payload = buildPayload(data);\n\n      // Identidade do rascunho (boundId), não props — evita salvar A em B após reject switch.\n      const targetId = clienteBoundId || formData?.id || null;\n      if (targetId) {\n        if (!podeEditar) throw new Error(\"Seu perfil nao permite editar clientes.\");\n        return updateInContext('Cliente', targetId, payload);\n      }\n\n      if (!podeCriar) throw new Error(\"Seu perfil nao permite criar clientes.\");\n      return createInContext('Cliente', payload);\n");

  source = once(source,
    '    onError: (error) => {\n'
    + '      const sameScope = isFormScopeCurrent();\n'
    + '      const err = /** @type {Error & { code?: string, summary?: { reconcileRequired?: boolean } }} */ (error);\n'
    + '      const partial = err?.code === CLIENTE_LOCAIS_SYNC_PARTIAL;\n'
    + '      // MASTER pode ter gravado; sync parcial ≠ sucesso — invalida; UI já reconciliou se possível.\n'
    + '      if (partial) {\n'
    + '        queryClient.invalidateQueries({ queryKey: [\'clientes\'] });\n'
    + '      }\n'
    + '      toast({\n'
    + '        title: !sameScope\n'
    + '          ? "Contexto alterado"\n'
    + '          : (partial ? "❌ Endereços parcialmente sincronizados" : "❌ Erro ao salvar cliente"),\n'
    + '        description: sameScope\n'
    + '          ? (err?.message || String(error))\n'
    + '          : "A operação anterior falhou. Reabra o cadastro no contexto atual.",\n'
    + '        variant: "destructive"\n'
    + '      });\n'
    + '    }\n',
    '    onError: (error) => {\n'
    + '      const sameScope = isFormScopeCurrent();\n'
    + '      toast({\n'
    + '        title: sameScope ? "❌ Erro ao salvar cliente" : "Contexto alterado",\n'
    + '        description: sameScope ? (error?.message || String(error)) : "A operação anterior falhou. Reabra o cadastro no contexto atual.",\n'
    + '        variant: "destructive"\n'
    + '      });\n'
    + '    }\n');
  source = once(source,
    '            <TabsContent value="contatos" className="m-0 mt-4" data-cadastro-commit="draft">\n'
    + '              {isHttpBackendMode && (\n'
    + '                <p\n'
    + '                  className="mb-2 text-xs text-sky-900 bg-sky-50 border border-sky-200 rounded px-2 py-1.5"\n'
    + '                  data-fonte="contatos-jsonb-http"\n'
    + '                  data-contrato="contatos-array-master"\n'
    + '                  role="status"\n'
    + '                >\n'
    + '                  Contrato MASTER `contatos[]` (decisão a): leitura/gravação no cadastro canônico.\n'
    + '                  Escalares espelhados best-effort; Celular ≠ WhatsApp. Sem ContatoClienteV2; ContatoB2B FK\n'
    + '                  não destrava este fluxo. Omitir no save ≠ limpar; `[]` limpa. Salvar não duplica canais.\n'
    + '                </p>\n'
    + '              )}\n'
    + '              {formData.contatos === undefined && contatosViewForUi.length > 0 && (\n'
    + '                <p className="mb-2 text-xs text-slate-600" data-fonte="contatos-escalares-http" role="status">\n'
    + '                  Contatos escalares do MASTER (e-mail/telefone/celular). Editar assume a lista no rascunho;\n'
    + '                  Celular não vira WhatsApp automaticamente.\n'
    + '                </p>\n'
    + '              )}\n'
    + '              {contatosQuarentena.length > 0 && (\n'
    + '                <p\n'
    + '                  className="mb-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded px-2 py-1.5"\n'
    + '                  data-fonte="contatos-quarentena"\n'
    + '                  role="status"\n'
    + '                >\n'
    + '                  {contatosQuarentena.length} canal(is) em quarentena (tipo inválido) — preservados no save,\n'
    + '                  não exibidos como contato válido.\n'
    + '                </p>\n'
    + '              )}\n'
    + '              <GerenciarContatosClienteForm\n'
    + '                contatos={contatosViewForUi}\n'
    + '                onChange={applyContatosDraft}\n'
    + '                commitMode="draft"\n'
    + '                assertScopeCurrent={assertFormScopeCurrent}\n'
    + '                persistBusy={isSaving || saveMutation.isPending}\n'
    + '              />\n'
    + '            </TabsContent>\n',
    '            <TabsContent value="contatos" className="m-0 mt-4">\n'
    + '              <GerenciarContatosClienteForm\n'
    + '                contatos={formData.contatos || []}\n'
    + '                onChange={(novosContatos) => setFormData({ ...formData, contatos: novosContatos })}\n'
    + '                assertScopeCurrent={assertFormScopeCurrent}\n'
    + '              />\n'
    + '            </TabsContent>\n');
  source = once(source,
    '            <TabsContent value="enderecos" className="m-0 mt-4" data-cadastro-commit="draft">\n'
    + '              {formData.locais_entrega === undefined && Array.isArray(locaisHttpView) && locaisHttpView.length > 0 && (\n'
    + '                <p className="mb-2 text-xs text-slate-600" data-fonte="cliente-locais-http" role="status">\n'
    + '                  Endereços lidos de cliente_locais (canônico). Editar assume o rascunho;\n'
    + '                  ao Salvar, grava via `/locais` (não no MASTER). Entrega ≠ cadastral.\n'
    + '                </p>\n'
    + '              )}\n'
    + '              <GerenciarEnderecosClienteForm\n'
    + '                enderecos={locaisViewForUi}\n'
    + '                onChange={applyEnderecosDraft}\n'
    + '                commitMode="draft"\n'
    + '                assertScopeCurrent={assertFormScopeCurrent}\n'
    + '                persistBusy={isSaving || saveMutation.isPending}\n'
    + '              />\n'
    + '            </TabsContent>\n',
    '            <TabsContent value="enderecos" className="m-0 mt-4">\n'
    + '              <GerenciarEnderecosClienteForm\n'
    + '                enderecos={formData.locais_entrega || []}\n'
    + '                onChange={(novosEnderecos) => setFormData({ ...formData, locais_entrega: novosEnderecos })}\n'
    + '                assertScopeCurrent={assertFormScopeCurrent}\n'
    + '              />\n'
    + '            </TabsContent>\n');
  source = once(source,
    '    // null = desconhecido (não comando público); [] = limpeza explícita; omit = não tocar.\n'
    + '    ...(data.contatos === undefined || data.contatos === null\n'
    + '      ? {}\n'
    + '      : {\n'
    + '          contatos: sanitizeContatos(data.contatos),\n'
    + '          ...(data.expectedVersion !== undefined\n'
    + '            ? { expectedVersion: data.expectedVersion }\n'
    + '            : (data.contatos_version !== undefined\n'
    + '              ? { expectedVersion: data.contatos_version }\n'
    + '              : {})),\n'
    + '        }),',
    '    contatos: sanitizeContatos(data.contatos),');
  // mapToForm já foi peeleado à forma mínima; peel residual do omit→atributo.
  source = once(source, '      ...(record.contatos === undefined ? {} : { contatos: record.contatos || [] }),',
    '      contatos: record.contatos || [],');
  source = once(source,
    '    ...(data.locais_entrega === undefined\n'
    + '      ? {}\n'
    + '      : {\n'
    + '          locais_entrega: Array.isArray(data.locais_entrega)\n'
    + '            ? data.locais_entrega.slice(0, 50).map(sanitizeEndereco)\n'
    + '            : [],\n'
    + '        }),',
    '    locais_entrega: Array.isArray(data.locais_entrega) ? data.locais_entrega.slice(0, 50).map(sanitizeEndereco) : [],');
  source = once(source,
    '      ...(record.locais_entrega === undefined\n'
    + '        ? {}\n'
    + '        : { locais_entrega: record.locais_entrega || [] }),',
    '      locais_entrega: record.locais_entrega || [],');
  source = once(source, '    ...(data.documentos === undefined ? {} : { documentos: sanitizeDocumentos(data.documentos) }),',
    '    documentos: sanitizeDocumentos(data.documentos),');
  return once(source, '      ...(record.documentos === undefined ? {} : { documentos: record.documentos || [] }),',
    '      documentos: record.documentos || [],');
}

function fornecedorLegacyAndReadOnlyRemainder(source) {
  source = once(source, '  PowerOff,\n  Lock,\n  AlertCircle\n} from "lucide-react";', '  PowerOff\n} from "lucide-react";');
  source = once(source, '  const [saveError, setSaveError] = useState(null);\n\n  const [formData', '\n  const [formData');
  source = once(
    source,
    '    nome_fantasia: "",\n    codigo_legado: "",\n    source_system: "",\n    legacy_id: "",\n    migration_batch: "",\n    tipo_pessoa:',
    '    nome_fantasia: "",\n    tipo_pessoa:',
  );
  source = once(
    source,
    '      nome_fantasia: "",\n      codigo_legado: "",\n      source_system: "",\n      legacy_id: "",\n      migration_batch: "",\n      tipo_pessoa:',
    '      nome_fantasia: "",\n      tipo_pessoa:',
  );
  source = once(
    source,
    '      ...record,\n      codigo_legado: record.codigo_legado != null ? String(record.codigo_legado) : "",\n      avaliacoes: record.avaliacoes || [],',
    '      ...record,\n      avaliacoes: record.avaliacoes || [],',
  );
  source = once(
    source,
    `  useEffect(() => {
    setSaveError(null);
  }, [fornecedorBoundId]);

  const isReadOnlyMode = fornecedorBoundId ? !podeEditar : !podeCriar;
  const isLegacyImported = Boolean(
    (fornecedor?.source_system || formData.source_system)
    && (fornecedor?.codigo_legado || formData.codigo_legado || fornecedor?.legacy_id || formData.legacy_id)
  );

  const buildPayload`,
    '  const buildPayload',
  );
  source = once(
    source,
    `    const dadosBancarios = sanitizeDadosBancarios(data.dados_bancarios);
    const codigoLegadoPreservado = isLegacyImported && fornecedor?.codigo_legado != null
      ? String(fornecedor.codigo_legado)
      : (data.codigo_legado != null && String(data.codigo_legado).trim() !== ""
        ? String(data.codigo_legado).replace(/[<>]/g, "").slice(0, 60).trim()
        : undefined);
    const payload = {`,
    '    const dadosBancarios = sanitizeDadosBancarios(data.dados_bancarios);\n    const payload = {',
  );
  source = once(
    source,
    `    nome_fantasia: sanitizeText(data.nome_fantasia, 180),
    ...(codigoLegadoPreservado !== undefined ? { codigo_legado: codigoLegadoPreservado } : {}),
    ...(isLegacyImported && fornecedor?.source_system ? { source_system: fornecedor.source_system } : {}),
    ...(isLegacyImported && fornecedor?.legacy_id ? { legacy_id: fornecedor.legacy_id } : {}),
    ...(isLegacyImported && fornecedor?.migration_batch ? { migration_batch: fornecedor.migration_batch } : {}),
    tipo_pessoa:`,
    '    nome_fantasia: sanitizeText(data.nome_fantasia, 180),\n    tipo_pessoa:',
  );
  source = once(
    source,
    `    // Omit empty legacy/provenance strings that arrive from the initial form spread (...data).
    // Only persist these keys when they carry real evidence (imported or explicitly filled).
    if (codigoLegadoPreservado === undefined) delete payload.codigo_legado;
    if (!(isLegacyImported && fornecedor?.source_system)) delete payload.source_system;
    if (!(isLegacyImported && fornecedor?.legacy_id)) delete payload.legacy_id;
    if (!(isLegacyImported && fornecedor?.migration_batch)) delete payload.migration_batch;
    if (!podeEditarDocumento)`,
    '    if (!podeEditarDocumento)',
  );
  source = once(
    source,
    `  const handleSave = () => {
    setSaveError(null);
    try { assertFormScopeCurrent(); }
    catch (error) {
      setSaveError(error.message);
      toast({ title: 'Contexto alterado', description: error.message, variant: 'destructive' });
      return;
    }
    try {
      const payload = buildPayload(formData);
      saveMutation.mutate(payload);
    } catch (error) {
      const message = error?.message || "Dados inválidos no cadastro do fornecedor.";
      setSaveError(message);
      toast({ title: "❌ Erro ao validar fornecedor", description: message, variant: "destructive" });
    }
  };`,
    `  const handleSave = () => {
    try { assertFormScopeCurrent(); }
    catch (error) { toast({ title: 'Contexto alterado', description: error.message, variant: 'destructive' }); return; }
    saveMutation.mutate(buildPayload(formData));
  };`,
  );
  source = once(source, '  const displayedSaveError = saveError || (saveMutation.isError ? (saveMutation.error?.message || "Falha ao salvar fornecedor.") : null);\n\n  const content = (', '  const content = (');
  source = once(source, '              {fornecedorBoundId && (\n                <div className="flex flex-wrap items-center gap-2 mt-2">', '              {fornecedorBoundId && (\n                <div className="flex items-center gap-2 mt-2">');
  source = once(
    source,
    `                  {formData.codigo_legado ? (
                    <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-300 font-mono text-xs" data-fornecedor-codigo-legado={String(formData.codigo_legado)}>
                      Legado: {String(formData.codigo_legado)}
                    </Badge>
                  ) : null}
                  <span className="text-sm text-slate-600">{formData.cnpj || formData.cpf_cnpj}</span>`,
    '                  <span className="text-sm text-slate-600">{formData.cnpj}</span>',
  );
  source = once(
    source,
    `        {isReadOnlyMode && (
          <div
            className="mt-3 flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700"
            role="status"
            data-fornecedor-readonly="true"
          >
            <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden />
            <span>Modo somente leitura: seu perfil pode visualizar este fornecedor, mas não possui permissão para alterar dados.</span>
          </div>
        )}
        {displayedSaveError && (
          <div
            className="mt-3 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
            role="alert"
            data-fornecedor-save-error="true"
          >
            <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" aria-hidden />
            <span>Não foi possível salvar o fornecedor: {displayedSaveError}</span>
          </div>
        )}
      </div>`,
    '      </div>',
  );
  source = once(
    source,
    '          <div className="px-6 pb-6">\n            <fieldset disabled={isReadOnlyMode || saveMutation.isPending} className="min-w-0 border-0 p-0 m-0">\n            <TabsContent value="dados-gerais"',
    '          <div className="px-6 pb-6">\n            <TabsContent value="dados-gerais"',
  );
  source = once(
    source,
    '                canEditDocument={podeEditarDocumento && !isReadOnlyMode}\n                isLegacyImported={isLegacyImported}',
    '                canEditDocument={podeEditarDocumento}',
  );
  source = once(
    source,
    '                canEditRg={podeEditarRg && !isReadOnlyMode}\n                canEditSimplesNacional={podeEditarSimplesNacional && !isReadOnlyMode}\n                canEditBankData={podeEditarDadosBancarios && !isReadOnlyMode}',
    '                canEditRg={podeEditarRg}\n                canEditSimplesNacional={podeEditarSimplesNacional}\n                canEditBankData={podeEditarDadosBancarios}',
  );
  source = once(
    source,
    '                canEditContact={podeEditarContato && !isReadOnlyMode}\n                canEditBilling={podeEditarEnderecoCobranca && !isReadOnlyMode}\n              />\n            </TabsContent>\n            </fieldset>',
    '                canEditContact={podeEditarContato}\n                canEditBilling={podeEditarEnderecoCobranca}\n              />\n            </TabsContent>',
  );
  return source;
}

// previousHash: stage48 + P1 reopen + boundId coorte (#353 Banco/Cargo/+; switch-reject).
const forms = [
  ['CadastroClienteCompleto', 'cliente', 'Cliente', 'ca11c17b05ad058b0b490214694da82c2c9aa73ba978732ab4fa7905a43412a3'], // #591 contatos[] MASTER (a) + cadastral≠entrega
  ['CadastroFornecedorCompleto', 'fornecedor', 'Fornecedor', '2a8db7e8ddc65c9c9806c68685e43e65566e213eb80403b1dd2298eb7e150f19'],
  ['RepresentanteFormCompleto', 'representante', 'Representante', '961a1d5e46395bad4e738f9671c6a86051a27ed8076346a87457ead41a9dc910'],
];
const reviewedFormPresentation = {
  CadastroFornecedorCompleto: [
    [
      "import { useMutation, useQueryClient } from \"@tanstack/react-query\";\nimport { Dialog, DialogContent, DialogTitle } from \"@/components/ui/dialog\";\nimport { ScrollArea } from \"@/components/ui/scroll-area\";",
      "import { useMutation, useQueryClient } from \"@tanstack/react-query\";\nimport { Dialog, DialogContent } from \"@/components/ui/dialog\";\nimport { ScrollArea } from \"@/components/ui/scroll-area\";",
    ],
    [
      "      if (targetId) {\n        if (!podeEditar) throw new Error(\"Seu perfil não permite editar fornecedores.\");\n        return updateInContext('Fornecedor', targetId, payload, 'empresa_dona_id');",
      "      if (targetId) {\n        if (!podeEditar) throw new Error(\"Seu perfil nao permite editar fornecedores.\");\n        return updateInContext('Fornecedor', targetId, payload, 'empresa_dona_id');",
    ],
    [
      "\n      if (!podeCriar) throw new Error(\"Seu perfil não permite criar fornecedores.\");\n      return createInContext('Fornecedor', payload, 'empresa_dona_id');",
      "\n      if (!podeCriar) throw new Error(\"Seu perfil nao permite criar fornecedores.\");\n      return createInContext('Fornecedor', payload, 'empresa_dona_id');",
    ],
    [
      "      assertFormScopeCurrent();\n      if (!podeExcluir) throw new Error(\"Seu perfil não permite excluir fornecedores.\");\n      return deleteInContext('Fornecedor', id);",
      "      assertFormScopeCurrent();\n      if (!podeExcluir) throw new Error(\"Seu perfil nao permite excluir fornecedores.\");\n      return deleteInContext('Fornecedor', id);",
    ],
    [
      "    if (!podeEditar) {\n      toast({ title: \"Seu perfil não permite alterar status de fornecedores.\", variant: \"destructive\" });\n      return;",
      "    if (!podeEditar) {\n      toast({ title: \"Seu perfil nao permite alterar status de fornecedores.\", variant: \"destructive\" });\n      return;",
    ],
    [
      "      <Tabs value={activeTab} onValueChange={setActiveTab} className=\"flex-1 flex flex-col overflow-hidden\">\n        <TabsList className=\"grid w-full grid-cols-3 flex-shrink-0 px-6 bg-slate-50\" aria-label=\"Abas do cadastro de fornecedor\">\n            <TabsTrigger value=\"dados-gerais\" className=\"text-xs\">",
      "      <Tabs value={activeTab} onValueChange={setActiveTab} className=\"flex-1 flex flex-col overflow-hidden\">\n        <TabsList className=\"grid w-full grid-cols-3 flex-shrink-0 px-6 bg-slate-50\">\n            <TabsTrigger value=\"dados-gerais\" className=\"text-xs\">",
    ],
    [
      "                      <Star className=\"w-16 h-16 mx-auto mb-4 opacity-30\" />\n                      <p role=\"status\" aria-live=\"polite\">Nenhuma avaliação registrada</p>\n                      <p className=\"text-sm text-slate-400 mt-2\">",
      "                      <Star className=\"w-16 h-16 mx-auto mb-4 opacity-30\" />\n                      <p>Nenhuma avaliação registrada</p>\n                      <p className=\"text-sm text-slate-400 mt-2\">",
    ],
    [
      "      <DialogContent className=\"max-w-[95vw] max-h-[95vh] w-full h-full overflow-hidden flex flex-col p-0\">\n        <DialogTitle className=\"sr-only\">Cadastro completo de fornecedor</DialogTitle>\n        {content}",
      "      <DialogContent className=\"max-w-[95vw] max-h-[95vh] w-full h-full overflow-hidden flex flex-col p-0\">\n        {content}",
    ],
  ],
  RepresentanteFormCompleto: [
    [
      "      if (representanteBoundId) {\n        if (!podeEditar) throw new Error(\"Seu perfil não permite editar representantes.\");\n        return updateInContext('Representante', representanteBoundId, payload);\n      }\n      if (!podeCriar) throw new Error(\"Seu perfil não permite criar representantes.\");\n      return createInContext('Representante', payload);",
      "      if (representanteBoundId) {\n        if (!podeEditar) throw new Error(\"Seu perfil nao permite editar representantes.\");\n        return updateInContext('Representante', representanteBoundId, payload);\n      }\n      if (!podeCriar) throw new Error(\"Seu perfil nao permite criar representantes.\");\n      return createInContext('Representante', payload);",
    ],
    [
      "      if (!contextoValido) throw new Error(\"Selecione um grupo ou empresa antes de excluir representantes.\");\n      if (!podeExcluir) throw new Error(\"Seu perfil não permite excluir representantes.\");\n      return deleteInContext('Representante', id);",
      "      if (!contextoValido) throw new Error(\"Selecione um grupo ou empresa antes de excluir representantes.\");\n      if (!podeExcluir) throw new Error(\"Seu perfil nao permite excluir representantes.\");\n      return deleteInContext('Representante', id);",
    ],
    [
      "    if (!podeEditar) {\n      toast({ title: \"Seu perfil não permite alterar status de representantes.\", variant: \"destructive\" });\n      return;",
      "    if (!podeEditar) {\n      toast({ title: \"Seu perfil nao permite alterar status de representantes.\", variant: \"destructive\" });\n      return;",
    ],
    [
      "      <Tabs value={activeTab} onValueChange={setActiveTab} className=\"flex-1 flex flex-col overflow-hidden\">\n        <TabsList className=\"grid w-full grid-cols-5 flex-shrink-0 px-6 bg-slate-50\" aria-label=\"Abas do cadastro de representante\">\n          <TabsTrigger value=\"dados-gerais\"><Users className=\"w-3 h-3 mr-1\" />Dados Gerais</TabsTrigger>",
      "      <Tabs value={activeTab} onValueChange={setActiveTab} className=\"flex-1 flex flex-col overflow-hidden\">\n        <TabsList className=\"grid w-full grid-cols-5 flex-shrink-0 px-6 bg-slate-50\">\n          <TabsTrigger value=\"dados-gerais\"><Users className=\"w-3 h-3 mr-1\" />Dados Gerais</TabsTrigger>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"representantefor-tipo-de-pessoa\">Tipo de Pessoa *</Label>\n                  <Select value={formData.tipo_pessoa} onValueChange={(v) => setFormData({ ...formData, tipo_pessoa: v })}>\n                    <SelectTrigger id=\"representantefor-tipo-de-pessoa\"><SelectValue /></SelectTrigger>\n                    <SelectContent className=\"z-[99999]\">",
      "                <div>\n                  <Label>Tipo de Pessoa *</Label>\n                  <Select value={formData.tipo_pessoa} onValueChange={(v) => setFormData({ ...formData, tipo_pessoa: v })}>\n                    <SelectTrigger><SelectValue /></SelectTrigger>\n                    <SelectContent className=\"z-[99999]\">",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"representantefor-tipo-de-representante\">Tipo de Representante *</Label>\n                  <Select value={formData.tipo_representante} onValueChange={(v) => setFormData({ ...formData, tipo_representante: v })}>\n                    <SelectTrigger id=\"representantefor-tipo-de-representante\"><SelectValue /></SelectTrigger>\n                    <SelectContent className=\"z-[99999]\">",
      "                <div>\n                  <Label>Tipo de Representante *</Label>\n                  <Select value={formData.tipo_representante} onValueChange={(v) => setFormData({ ...formData, tipo_representante: v })}>\n                    <SelectTrigger><SelectValue /></SelectTrigger>\n                    <SelectContent className=\"z-[99999]\">",
    ],
    [
      "                <div className=\"col-span-2\">\n                  <Label htmlFor=\"representante-nome-razao-social\">Nome / Razão Social *</Label>\n                  <Input id=\"representante-nome-razao-social\" value={formData.nome} onChange={(e) => setFormData({ ...formData, nome: e.target.value })} required />\n                </div>",
      "                <div className=\"col-span-2\">\n                  <Label>Nome / Razão Social *</Label>\n                  <Input value={formData.nome} onChange={(e) => setFormData({ ...formData, nome: e.target.value })} required />\n                </div>",
    ],
    [
      "                    <div>\n                      <Label htmlFor=\"representante-razao-social\">Razão Social</Label>\n                      <Input id=\"representante-razao-social\" value={formData.razao_social} onChange={(e) => setFormData({ ...formData, razao_social: e.target.value })} />\n                    </div>\n                    <div>\n                      <Label htmlFor=\"representante-cnpj\">CNPJ</Label>\n                      <Input id=\"representante-cnpj\" value={formData.cnpj} onChange={(e) => setFormData({ ...formData, cnpj: e.target.value })} placeholder=\"00.000.000/0000-00…\" />\n                    </div>",
      "                    <div>\n                      <Label>Razão Social</Label>\n                      <Input value={formData.razao_social} onChange={(e) => setFormData({ ...formData, razao_social: e.target.value })} />\n                    </div>\n                    <div>\n                      <Label>CNPJ</Label>\n                      <Input value={formData.cnpj} onChange={(e) => setFormData({ ...formData, cnpj: e.target.value })} placeholder=\"00.000.000/0000-00\" />\n                    </div>",
    ],
    [
      "                    <div>\n                      <Label htmlFor=\"representante-cpf\">CPF</Label>\n                      <Input id=\"representante-cpf\" value={formData.cpf} onChange={(e) => setFormData({ ...formData, cpf: e.target.value })} placeholder=\"000.000.000-00…\" />\n                    </div>",
      "                    <div>\n                      <Label>CPF</Label>\n                      <Input value={formData.cpf} onChange={(e) => setFormData({ ...formData, cpf: e.target.value })} placeholder=\"000.000.000-00\" />\n                    </div>",
    ],
    [
      "                    <div>\n                      <Label htmlFor=\"representante-crea-cau\">CREA / CAU</Label>\n                      <Input id=\"representante-crea-cau\" value={formData.crea_cau} onChange={(e) => setFormData({ ...formData, crea_cau: e.target.value })} placeholder=\"Número do registro profissional…\" />\n                    </div>\n                    <div>\n                      <Label htmlFor=\"representante-registro-profissional\">Registro Profissional</Label>\n                      <Input id=\"representante-registro-profissional\" value={formData.registro_profissional} onChange={(e) => setFormData({ ...formData, registro_profissional: e.target.value })} />\n                    </div>",
      "                    <div>\n                      <Label>CREA / CAU</Label>\n                      <Input value={formData.crea_cau} onChange={(e) => setFormData({ ...formData, crea_cau: e.target.value })} placeholder=\"Número do registro profissional\" />\n                    </div>\n                    <div>\n                      <Label>Registro Profissional</Label>\n                      <Input value={formData.registro_profissional} onChange={(e) => setFormData({ ...formData, registro_profissional: e.target.value })} />\n                    </div>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"representante-e-mail\">E-mail</Label>\n                  <Input id=\"representante-e-mail\" type=\"email\" autoComplete=\"email\" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />\n                </div>",
      "                <div>\n                  <Label>E-mail</Label>\n                  <Input type=\"email\" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />\n                </div>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"representante-telefone\">Telefone</Label>\n                  <Input id=\"representante-telefone\" value={formData.telefone} onChange={(e) => setFormData({ ...formData, telefone: e.target.value })} />\n                </div>",
      "                <div>\n                  <Label>Telefone</Label>\n                  <Input value={formData.telefone} onChange={(e) => setFormData({ ...formData, telefone: e.target.value })} />\n                </div>",
    ],
    [
      "                <div className=\"col-span-2\">\n                  <Label htmlFor=\"representante-whatsapp\">WhatsApp</Label>\n                  <Input id=\"representante-whatsapp\" value={formData.whatsapp} onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })} placeholder=\"(00) 00000-0000…\" />\n                </div>",
      "                <div className=\"col-span-2\">\n                  <Label>WhatsApp</Label>\n                  <Input value={formData.whatsapp} onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })} placeholder=\"(00) 00000-0000\" />\n                </div>",
    ],
    [
      "                    <div>\n                      <Label htmlFor=\"representante-cep\">CEP</Label>\n                      <Input id=\"representante-cep\" value={formData.endereco?.cep || \"\"} onChange={(e) => setFormData({ ...formData, endereco: { ...formData.endereco, cep: e.target.value } })} />\n                    </div>",
      "                    <div>\n                      <Label>CEP</Label>\n                      <Input value={formData.endereco?.cep || \"\"} onChange={(e) => setFormData({ ...formData, endereco: { ...formData.endereco, cep: e.target.value } })} />\n                    </div>",
    ],
    [
      "                    <div className=\"col-span-2\">\n                      <Label htmlFor=\"representante-logradouro\">Logradouro</Label>\n                      <Input id=\"representante-logradouro\" value={formData.endereco?.logradouro || \"\"} onChange={(e) => setFormData({ ...formData, endereco: { ...formData.endereco, logradouro: e.target.value } })} />\n                    </div>\n                    <div>\n                      <Label htmlFor=\"representante-numero\">Número</Label>\n                      <Input id=\"representante-numero\" value={formData.endereco?.numero || \"\"} onChange={(e) => setFormData({ ...formData, endereco: { ...formData.endereco, numero: e.target.value } })} />\n                    </div>\n                    <div>\n                      <Label htmlFor=\"representante-bairro\">Bairro</Label>\n                      <Input id=\"representante-bairro\" value={formData.endereco?.bairro || \"\"} onChange={(e) => setFormData({ ...formData, endereco: { ...formData.endereco, bairro: e.target.value } })} />\n                    </div>\n                    <div>\n                      <Label htmlFor=\"representante-cidade\">Cidade</Label>\n                      <Input id=\"representante-cidade\" value={formData.endereco?.cidade || \"\"} onChange={(e) => setFormData({ ...formData, endereco: { ...formData.endereco, cidade: e.target.value } })} />\n                    </div>\n                    <div>\n                      <Label htmlFor=\"representante-uf\">UF</Label>\n                      <Input id=\"representante-uf\" value={formData.endereco?.estado || \"\"} onChange={(e) => setFormData({ ...formData, endereco: { ...formData.endereco, estado: e.target.value } })} maxLength={2} />\n                    </div>",
      "                    <div className=\"col-span-2\">\n                      <Label>Logradouro</Label>\n                      <Input value={formData.endereco?.logradouro || \"\"} onChange={(e) => setFormData({ ...formData, endereco: { ...formData.endereco, logradouro: e.target.value } })} />\n                    </div>\n                    <div>\n                      <Label>Número</Label>\n                      <Input value={formData.endereco?.numero || \"\"} onChange={(e) => setFormData({ ...formData, endereco: { ...formData.endereco, numero: e.target.value } })} />\n                    </div>\n                    <div>\n                      <Label>Bairro</Label>\n                      <Input value={formData.endereco?.bairro || \"\"} onChange={(e) => setFormData({ ...formData, endereco: { ...formData.endereco, bairro: e.target.value } })} />\n                    </div>\n                    <div>\n                      <Label>Cidade</Label>\n                      <Input value={formData.endereco?.cidade || \"\"} onChange={(e) => setFormData({ ...formData, endereco: { ...formData.endereco, cidade: e.target.value } })} />\n                    </div>\n                    <div>\n                      <Label>UF</Label>\n                      <Input value={formData.endereco?.estado || \"\"} onChange={(e) => setFormData({ ...formData, endereco: { ...formData.endereco, estado: e.target.value } })} maxLength={2} />\n                    </div>",
    ],
    [
      "                <div className=\"col-span-2\">\n                  <Label htmlFor=\"representante-observacoes\">Observações</Label>\n                  <Textarea id=\"representante-observacoes\" value={formData.observacoes} onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })} rows={3} />\n                </div>",
      "                <div className=\"col-span-2\">\n                  <Label>Observações</Label>\n                  <Textarea value={formData.observacoes} onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })} rows={3} />\n                </div>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"representantefor-tipo-de-comissao\">Tipo de Comissão *</Label>\n                  <Select value={formData.tipo_comissao} onValueChange={(v) => setFormData({ ...formData, tipo_comissao: v })}>\n                    <SelectTrigger id=\"representantefor-tipo-de-comissao\"><SelectValue /></SelectTrigger>\n                    <SelectContent className=\"z-[99999]\">",
      "                <div>\n                  <Label>Tipo de Comissão *</Label>\n                  <Select value={formData.tipo_comissao} onValueChange={(v) => setFormData({ ...formData, tipo_comissao: v })}>\n                    <SelectTrigger><SelectValue /></SelectTrigger>\n                    <SelectContent className=\"z-[99999]\">",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"representantefor-status-do-contrato\">Status do Contrato</Label>\n                  <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v })}>\n                    <SelectTrigger id=\"representantefor-status-do-contrato\"><SelectValue /></SelectTrigger>\n                    <SelectContent className=\"z-[99999]\">",
      "                <div>\n                  <Label>Status do Contrato</Label>\n                  <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v })}>\n                    <SelectTrigger><SelectValue /></SelectTrigger>\n                    <SelectContent className=\"z-[99999]\">",
    ],
    [
      "                  <div>\n                    <Label htmlFor=\"representante-percentual-de-comissao\">Percentual de Comissão (%)</Label>\n                    <Input id=\"representante-percentual-de-comissao\" type=\"number\" inputMode=\"decimal\" step=\"0.01\" min=\"0\" max=\"100\" value={formData.percentual_comissao} onChange={(e) => setFormData({ ...formData, percentual_comissao: parseFloat(e.target.value) || 0 })} />\n                  </div>",
      "                  <div>\n                    <Label>Percentual de Comissão (%)</Label>\n                    <Input type=\"number\" step=\"0.01\" min=\"0\" max=\"100\" value={formData.percentual_comissao} onChange={(e) => setFormData({ ...formData, percentual_comissao: parseFloat(e.target.value) || 0 })} />\n                  </div>",
    ],
    [
      "                  <div>\n                    <Label htmlFor=\"representante-valor-fixo-por-venda-r\">Valor Fixo por Venda (R$)</Label>\n                    <Input id=\"representante-valor-fixo-por-venda-r\" type=\"number\" inputMode=\"decimal\" step=\"0.01\" min=\"0\" value={formData.valor_fixo_comissao} onChange={(e) => setFormData({ ...formData, valor_fixo_comissao: parseFloat(e.target.value) || 0 })} />\n                  </div>",
      "                  <div>\n                    <Label>Valor Fixo por Venda (R$)</Label>\n                    <Input type=\"number\" step=\"0.01\" min=\"0\" value={formData.valor_fixo_comissao} onChange={(e) => setFormData({ ...formData, valor_fixo_comissao: parseFloat(e.target.value) || 0 })} />\n                  </div>",
    ],
    [
      "                  <div>\n                    <Label htmlFor=\"representante-cashback-adicional\">Cashback Adicional (%)</Label>\n                    <Input id=\"representante-cashback-adicional\" type=\"number\" inputMode=\"decimal\" step=\"0.01\" min=\"0\" max=\"100\" value={formData.percentual_cashback} onChange={(e) => setFormData({ ...formData, percentual_cashback: parseFloat(e.target.value) || 0 })} />\n                    <p className=\"text-xs text-slate-500 mt-1\">Cashback cumulativo com comissão</p>",
      "                  <div>\n                    <Label>Cashback Adicional (%)</Label>\n                    <Input type=\"number\" step=\"0.01\" min=\"0\" max=\"100\" value={formData.percentual_cashback} onChange={(e) => setFormData({ ...formData, percentual_cashback: parseFloat(e.target.value) || 0 })} />\n                    <p className=\"text-xs text-slate-500 mt-1\">Cashback cumulativo com comissão</p>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"representante-limite-mensal-de-comissao-r\">Limite Mensal de Comissão (R$)</Label>\n                  <Input id=\"representante-limite-mensal-de-comissao-r\" type=\"number\" inputMode=\"decimal\" step=\"0.01\" min=\"0\" value={formData.limite_mensal_comissao} onChange={(e) => setFormData({ ...formData, limite_mensal_comissao: parseFloat(e.target.value) || 0 })} placeholder=\"0 = sem limite\" />\n                  <p className=\"text-xs text-slate-500 mt-1\">0 = sem limite</p>",
      "                <div>\n                  <Label>Limite Mensal de Comissão (R$)</Label>\n                  <Input type=\"number\" step=\"0.01\" min=\"0\" value={formData.limite_mensal_comissao} onChange={(e) => setFormData({ ...formData, limite_mensal_comissao: parseFloat(e.target.value) || 0 })} placeholder=\"0 = sem limite\" />\n                  <p className=\"text-xs text-slate-500 mt-1\">0 = sem limite</p>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"representante-vigencia-do-contrato-inicio\">Vigência do Contrato - Início</Label>\n                  <Input id=\"representante-vigencia-do-contrato-inicio\" type=\"date\" value={formData.data_inicio_contrato} onChange={(e) => setFormData({ ...formData, data_inicio_contrato: e.target.value })} />\n                </div>",
      "                <div>\n                  <Label>Vigência do Contrato - Início</Label>\n                  <Input type=\"date\" value={formData.data_inicio_contrato} onChange={(e) => setFormData({ ...formData, data_inicio_contrato: e.target.value })} />\n                </div>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"representante-vigencia-do-contrato-fim\">Vigência do Contrato - Fim</Label>\n                  <Input id=\"representante-vigencia-do-contrato-fim\" type=\"date\" value={formData.data_fim_contrato} onChange={(e) => setFormData({ ...formData, data_fim_contrato: e.target.value })} />\n                </div>",
      "                <div>\n                  <Label>Vigência do Contrato - Fim</Label>\n                  <Input type=\"date\" value={formData.data_fim_contrato} onChange={(e) => setFormData({ ...formData, data_fim_contrato: e.target.value })} />\n                </div>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"representantefor-forma-de-pagamento-preferencial\">Forma de Pagamento Preferencial</Label>\n                  <Select value={formData.forma_pagamento_comissao} onValueChange={(v) => setFormData({ ...formData, forma_pagamento_comissao: v })}>\n                    <SelectTrigger id=\"representantefor-forma-de-pagamento-preferencial\"><SelectValue /></SelectTrigger>\n                    <SelectContent className=\"z-[99999]\">",
      "                <div>\n                  <Label>Forma de Pagamento Preferencial</Label>\n                  <Select value={formData.forma_pagamento_comissao} onValueChange={(v) => setFormData({ ...formData, forma_pagamento_comissao: v })}>\n                    <SelectTrigger><SelectValue /></SelectTrigger>\n                    <SelectContent className=\"z-[99999]\">",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"representantefor-tipo-de-chave-pix\">Tipo de Chave PIX</Label>\n                  <Select value={formData.dados_bancarios?.tipo_pix || \"CPF\"} onValueChange={(v) => setFormData({ ...formData, dados_bancarios: { ...formData.dados_bancarios, tipo_pix: v } })}>\n                    <SelectTrigger id=\"representantefor-tipo-de-chave-pix\"><SelectValue /></SelectTrigger>\n                    <SelectContent className=\"z-[99999]\">",
      "                <div>\n                  <Label>Tipo de Chave PIX</Label>\n                  <Select value={formData.dados_bancarios?.tipo_pix || \"CPF\"} onValueChange={(v) => setFormData({ ...formData, dados_bancarios: { ...formData.dados_bancarios, tipo_pix: v } })}>\n                    <SelectTrigger><SelectValue /></SelectTrigger>\n                    <SelectContent className=\"z-[99999]\">",
    ],
    [
      "                <div className=\"col-span-2\">\n                  <Label htmlFor=\"representante-chave-pix\">Chave PIX</Label>\n                  <Input id=\"representante-chave-pix\" value={formData.dados_bancarios?.pix_chave || \"\"} onChange={(e) => setFormData({ ...formData, dados_bancarios: { ...formData.dados_bancarios, pix_chave: e.target.value } })} placeholder=\"Digite a chave PIX\" />\n                </div>",
      "                <div className=\"col-span-2\">\n                  <Label>Chave PIX</Label>\n                  <Input value={formData.dados_bancarios?.pix_chave || \"\"} onChange={(e) => setFormData({ ...formData, dados_bancarios: { ...formData.dados_bancarios, pix_chave: e.target.value } })} placeholder=\"Digite a chave PIX\" />\n                </div>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"representante-banco\">Banco</Label>\n                  <Input id=\"representante-banco\" value={formData.dados_bancarios?.banco || \"\"} onChange={(e) => setFormData({ ...formData, dados_bancarios: { ...formData.dados_bancarios, banco: e.target.value } })} placeholder=\"Ex: 001 - Banco do Brasil\" />\n                </div>",
      "                <div>\n                  <Label>Banco</Label>\n                  <Input value={formData.dados_bancarios?.banco || \"\"} onChange={(e) => setFormData({ ...formData, dados_bancarios: { ...formData.dados_bancarios, banco: e.target.value } })} placeholder=\"Ex: 001 - Banco do Brasil\" />\n                </div>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"representante-agencia\">Agência</Label>\n                  <Input id=\"representante-agencia\" value={formData.dados_bancarios?.agencia || \"\"} onChange={(e) => setFormData({ ...formData, dados_bancarios: { ...formData.dados_bancarios, agencia: e.target.value } })} />\n                </div>",
      "                <div>\n                  <Label>Agência</Label>\n                  <Input value={formData.dados_bancarios?.agencia || \"\"} onChange={(e) => setFormData({ ...formData, dados_bancarios: { ...formData.dados_bancarios, agencia: e.target.value } })} />\n                </div>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"representante-conta\">Conta</Label>\n                  <Input id=\"representante-conta\" value={formData.dados_bancarios?.conta || \"\"} onChange={(e) => setFormData({ ...formData, dados_bancarios: { ...formData.dados_bancarios, conta: e.target.value } })} />\n                </div>",
      "                <div>\n                  <Label>Conta</Label>\n                  <Input value={formData.dados_bancarios?.conta || \"\"} onChange={(e) => setFormData({ ...formData, dados_bancarios: { ...formData.dados_bancarios, conta: e.target.value } })} />\n                </div>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"representantefor-tipo-de-conta\">Tipo de Conta</Label>\n                  <Select value={formData.dados_bancarios?.tipo_conta || \"Corrente\"} onValueChange={(v) => setFormData({ ...formData, dados_bancarios: { ...formData.dados_bancarios, tipo_conta: v } })}>\n                    <SelectTrigger id=\"representantefor-tipo-de-conta\"><SelectValue /></SelectTrigger>\n                    <SelectContent className=\"z-[99999]\">",
      "                <div>\n                  <Label>Tipo de Conta</Label>\n                  <Select value={formData.dados_bancarios?.tipo_conta || \"Corrente\"} onValueChange={(v) => setFormData({ ...formData, dados_bancarios: { ...formData.dados_bancarios, tipo_conta: v } })}>\n                    <SelectTrigger><SelectValue /></SelectTrigger>\n                    <SelectContent className=\"z-[99999]\">",
    ],
    [
      "                  <Target className=\"w-16 h-16 mx-auto mb-4 opacity-30\" />\n                  <p role=\"status\" aria-live=\"polite\">Nenhum cliente indicado ainda</p>\n                </div>",
      "                  <Target className=\"w-16 h-16 mx-auto mb-4 opacity-30\" />\n                  <p>Nenhum cliente indicado ainda</p>\n                </div>",
    ],
    [
      "      <DialogContent className=\"max-w-[95vw] max-h-[95vh] flex flex-col p-0 overflow-hidden\">\n        <DialogTitle className=\"sr-only\">Cadastro completo de representante</DialogTitle>\n        {content}",
      "      <DialogContent className=\"max-w-[95vw] max-h-[95vh] flex flex-col p-0 overflow-hidden\">\n        {content}",
    ],
  ],
};

for (const [name, recordKey, entity, previousHash] of forms) {
  const path = `src/components/cadastros/${name}.jsx`;
  test(`${name}: stage48 complete source retained except payload annotation and proven default export`, () => {
    let source = once(read(path), '    /** @param {Record<string, unknown>} data */\n    mutationFn: async (data) => {', '    mutationFn: async (data) => {');
    if (name === 'CadastroClienteCompleto') source = once(source, 'default: m.default }', 'default: m.default || m.TimelineCliente }');
    if (name === 'CadastroClienteCompleto') source = clienteContactPresenceRemainder(source);
    for (const [current, previous] of reviewedFormPresentation[name] || []) {
      source = once(source, current, previous);
    }
    if (name === 'CadastroFornecedorCompleto') source = fornecedorLegacyAndReadOnlyRemainder(source);
    assert.match(source, /useCadastroReopenOnIdentity/);
    assert.equal(createHash('sha256').update(source).digest('hex'), previousHash);
  });
  const tree = parse(path);
  const declaration = nodes(tree, node => ts.isVariableDeclaration(node) && node.name.getText(tree) === 'saveMutation')[0];
  const options = declaration.initializer.arguments[0];
  const callback = key => options.properties.find(node => node.name?.getText(tree) === key).initializer.getText(tree);
  const make = (text, bindings) => new Function(...Object.keys(bindings), `return (${text});`)(...Object.values(bindings));
  test(`${name}: actual insert/update passes its canonical payload, existing company ownership and permission gates`, async () => {
    const input = { nome: 'Synthetic record', group_id: 'group-a', empresa_id: 'company-a' };
    for (const editing of [false, true]) {
      const calls = [];
      const canonical = { ...input, normalized: true };
      const boundId = editing ? 'synthetic-a' : null;
      const fn = make(callback('mutationFn'), {
        assertFormScopeCurrent() {}, contextoValido: true,
        podeEditar: true, podeCriar: true, [recordKey]: editing ? { id: 'synthetic-a' } : null,
        // P1 switch-reject: mutação usa identidade do rascunho (formData.id / *BoundId), não só props.
        formData: editing ? { id: 'synthetic-a' } : {},
        representanteBoundId: recordKey === 'representante' ? boundId : undefined,
        clienteBoundId: recordKey === 'cliente' ? boundId : undefined,
        fornecedorBoundId: recordKey === 'fornecedor' ? boundId : undefined,
        // Completo HTTP sync `/locais` só com modo HTTP; AST MASTER permanece no create/update.
        isHttpBackendMode: false,
        locaisHttpBaselineRef: { current: undefined },
        lastLocaisSyncSummaryRef: { current: null },
        locaisPreferLegacyRef: { current: false },
        locaisDraftOwnedRef: { current: false },
        // surfaceKey pré-MASTER (PARTIAL A→novo): mutationFn lê formSurfaceKeyRef antes do await.
        formSurfaceKeyRef: { current: 0 },
        locaisPartialStampGateRef: { current: { allow: false, clienteId: null, groupId: null, surfaceKey: null } },
        readErpHttpSession: () => null,
        createHttpApiClient: () => ({ clientes: {} }),
        syncClienteLocaisViaHttp: async () => { throw new Error('sync não deve rodar neste AST'); },
        syncClienteLocaisAtomicViaHttp: async () => { throw new Error('atomic sync não deve rodar neste AST'); },
        buildClienteLocaisSyncOperations: () => { throw new Error('build ops não deve rodar neste AST'); },
        buildPayload(value) { assert.equal(value, input); return canonical; },
        updateInContext: (...args) => { calls.push(['update', ...args]); return Promise.resolve({ id: 'synthetic-a' }); },
        createInContext: (...args) => { calls.push(['create', ...args]); return Promise.resolve({ id: 'synthetic-a' }); },
      });
      assert.deepEqual(await fn(input), { id: 'synthetic-a' });
      const expected = editing ? ['update', entity, 'synthetic-a', canonical] : ['create', entity, canonical];
      if (entity === 'Fornecedor') expected.push('empresa_dona_id');
      assert.deepEqual(calls, [expected]);
    }
    for (const blocked of ['context', 'scope', 'create', 'update']) {
      let writes = 0;
      const boundId = blocked === 'update' ? 'synthetic-a' : null;
      const fn = make(callback('mutationFn'), {
        assertFormScopeCurrent() { if (blocked === 'scope') throw Error('Synthetic scope changed'); },
        contextoValido: blocked !== 'context', podeEditar: false, podeCriar: false,
        [recordKey]: blocked === 'update' ? { id: 'synthetic-a' } : null,
        formData: blocked === 'update' ? { id: 'synthetic-a' } : {},
        representanteBoundId: recordKey === 'representante' ? boundId : undefined,
        clienteBoundId: recordKey === 'cliente' ? boundId : undefined,
        fornecedorBoundId: recordKey === 'fornecedor' ? boundId : undefined,
        isHttpBackendMode: false,
        locaisHttpBaselineRef: { current: undefined },
        lastLocaisSyncSummaryRef: { current: null },
        locaisPreferLegacyRef: { current: false },
        locaisDraftOwnedRef: { current: false },
        formSurfaceKeyRef: { current: 0 },
        locaisPartialStampGateRef: { current: { allow: false, clienteId: null, groupId: null, surfaceKey: null } },
        readErpHttpSession: () => null,
        createHttpApiClient: () => ({ clientes: {} }),
        syncClienteLocaisViaHttp: async () => {},
        syncClienteLocaisAtomicViaHttp: async () => {},
        buildClienteLocaisSyncOperations: () => ({ skipped: true, operations: [], overflow: false }),
        buildPayload: value => value,
        createInContext() { writes++; }, updateInContext() { writes++; },
      });
      await assert.rejects(fn(input)); assert.equal(writes, 0);
    }
  });
  test(`${name}: actual success callback retains submitted variables and ignores stale scope`, () => {
    for (const current of [true, false]) {
      const events = [], payload = { nome: 'Synthetic submitted' }, fallback = { nome: 'Synthetic fallback' };
      const fn = make(callback('onSuccess'), {
        isFormScopeCurrent: () => current,
        queryClient: { invalidateQueries: value => events.push(['invalidate', value]) },
        toast: value => events.push(['toast', value]), [recordKey]: null,
        representanteBoundId: null, clienteBoundId: null, fornecedorBoundId: null,
        lastLocaisSyncSummaryRef: { current: null },
        onSuccess: () => events.push(['success']), onSubmit: value => events.push(['submit', value]),
        onCloseNorm: () => events.push(['close']), buildPayload: () => fallback, formData: {},
      });
      fn({ id: 'synthetic-result' }, payload);
      if (!current) assert.deepEqual(events, []);
      else {
        assert.deepEqual(events.find(event => event[0] === 'submit'), ['submit', entity === 'Fornecedor' ? fallback : payload]);
        assert.equal(events.at(-1)[0], 'close');
      }
    }
  });
}

test('Timeline lazy loader uses the actual default export, retaining separate ResumoHistorico loader', async () => {
  const path = 'src/components/cadastros/CadastroClienteCompleto.jsx', tree = parse(path);
  const declaration = nodes(tree, node => ts.isVariableDeclaration(node) && node.name.getText(tree) === 'TimelineCliente')[0];
  const loader = declaration.initializer.arguments[0].getText(tree).replace('import("@/components/cliente/TimelineCliente")', 'Promise.resolve(module)');
  const component = () => null;
  assert.equal((await new Function('module', `return (${loader})();`)({ default: component })).default, component);
  const module = parse('src/components/cliente/TimelineCliente.jsx');
  assert.ok(module.statements.some(node => ts.isFunctionDeclaration(node) && node.name?.text === 'TimelineCliente'
    && node.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.DefaultKeyword)));
  assert.ok(read(path).includes('default: m.ResumoHistorico'));
});

const dashboard = 'src/components/administracao-sistema/seguranca-governanca/SegurancaDashboard.jsx';
test('Dashboard stage48 source retained except five exact query-read hunks', () => {
  let source = once(read(dashboard), 'const { data, isPending, isError } = useQuery({', 'const { data = {}, isPending, isError } = useQuery({');
  for (const field of ['estatisticas', 'perfis', 'usuarios', 'auditoriaAcessos']) source = once(source, `data?.${field} ||`, `data.${field} ||`);
  assert.equal(createHash('sha256').update(source).digest('hex'), 'bd179b0668309e1cebdadbbbb28029cea586f82a0ed1d2c6e6e4e5649abdd050');
});
test('Dashboard query absent/present data renders unchanged fallbacks without authorizing a query', () => {
  const tree = parse(dashboard);
  const fields = ['estatisticas', 'perfis', 'usuarios', 'auditoriaAcessos'];
  const attrs = nodes(tree, node => ts.isJsxAttribute(node) && fields.includes(node.name.getText(tree)));
  assert.equal(attrs.length, 4);
  const evaluate = data => attrs.map(attr => new Function('data', `return (${attr.initializer.expression.getText(tree)});`)(data));
  assert.deepEqual(evaluate(undefined), [{ cobertura: 0, totalUsuarios: 0, conflitosTotal: 0 }, [], [], []]);
  const data = { estatisticas: { cobertura: 50 }, perfis: [{ id: 'profile-a' }], usuarios: [{ id: 'user-a' }], auditoriaAcessos: [{ id: 'audit-a' }] };
  assert.deepEqual(evaluate(data), Object.values(data));
  const query = nodes(tree, node => ts.isCallExpression(node) && node.expression.getText(tree) === 'useQuery')[0];
  const enabled = query.arguments[0].properties.find(node => node.name?.getText(tree) === 'enabled').initializer.getText(tree);
  for (const canView of [false, true]) for (const contextoValido of [false, true]) {
    assert.equal(new Function('canView', 'contextoValido', `return (${enabled});`)(canView, contextoValido), canView && contextoValido);
  }
});

test('Fornecedor exige permissão por campo mesmo para administrador', () => {
  const file = 'src/components/cadastros/CadastroFornecedorCompleto.jsx';
  const tree = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
  const flags = new Map([
    ['podeEditarDocumento', 'documento'], ['podeEditarContato', 'contato'],
    ['podeEditarEnderecoCobranca', 'endereco_cobranca'], ['podeEditarRg', 'rg'],
    ['podeEditarSimplesNacional', 'simples_nacional'], ['podeEditarDadosBancarios', 'dados_bancarios'],
  ]);
  const checked = new Set();
  function visit(node) {
    if (ts.isVariableDeclaration(node) && flags.has(node.name.getText(tree))) {
      const name = node.name.getText(tree);
      const evaluate = new Function('hasFieldPermission', 'isAdmin', `return (${node.initializer.getText(tree)});`);
      assert.equal(evaluate(() => false, () => true), false, name);
      assert.equal(evaluate((module, section, entity, field, action) => module === 'Cadastros'
        && section === 'Pessoas' && entity === 'Fornecedor' && field === flags.get(name) && action === 'editar'), true, name);
      checked.add(name);
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
  assert.equal(checked.size, flags.size);
});

test('códigos legados de colaborador e tabelas de preço exigem permissão explícita', () => {
  for (const [file, section, entity, field] of [
    ['rh/ColaboradorForm.jsx', 'Pessoas', 'Colaborador', 'codigo_vendedor_legado'],
    ['cadastros/TabelaPrecoForm.jsx', 'Produtos', 'TabelaPreco', 'codigo_tabela_legado'],
    ['cadastros/TabelaPrecoFormCompleto.jsx', 'Produtos', 'TabelaPreco', 'codigo_tabela_legado'],
  ]) {
    const source = fs.readFileSync('src/components/' + file, 'utf8');
    const expression = source.match(/const podeEditarCodigoLegado = ([^;]+);/)?.[1];
    assert.ok(expression, file);
    const evaluate = new Function('hasFieldPermission', 'isAdmin', `return (${expression});`);
    assert.equal(evaluate(() => false, () => true), false, file);
    assert.equal(evaluate((...args) => args.join('.') === ['Cadastros', section, entity, field, 'editar'].join('.')), true, file);
  }
});
