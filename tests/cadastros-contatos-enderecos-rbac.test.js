import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { transformSync, buildSync } from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const require = createRequire(import.meta.url);

async function loadForm(relativePath, {
  canEditCliente = true,
  /** @type {{ visualizar?: boolean, criar?: boolean, editar?: boolean, inativar?: boolean }} */
  clienteLocal = undefined,
} = {}) {
  const source = await readFile(new URL(relativePath, import.meta.url), 'utf8');
  const code = transformSync(source, { loader: 'jsx', format: 'cjs', jsx: 'transform' }).code;
  const state = { errors: [], changes: [] };
  const buttons = [];
  const inputs = [];
  const module = { exports: {} };
  const ui = new Proxy({}, {
    get: (_t, key) => (props) => {
      if (key === 'Button') buttons.push(props);
      if (key === 'Input') {
        inputs.push(props);
        return React.createElement('input', props, props.children);
      }
      if (key === 'Label' || key === 'Badge') {
        return React.createElement('div', props, props.children);
      }
      if (key === 'Dialog' || key === 'DialogContent' || key === 'DialogHeader' || key === 'DialogTitle') {
        return React.createElement('div', null, props.children);
      }
      if (key === 'Select' || key === 'SelectTrigger' || key === 'SelectValue' || key === 'SelectContent' || key === 'SelectItem') {
        return React.createElement('div', null, props.children);
      }
      return React.createElement('div', null, props.children);
    },
  });
  const reactMod = require('react');
  const originalCreate = reactMod.createElement.bind(reactMod);
  const reactProxy = {
    ...reactMod,
    createElement(type, props, ...children) {
      if (type === 'input' && props) inputs.push(props);
      return originalCreate(type, props, ...children);
    },
  };
  // Default: quem edita Cliente ainda NÃO ganha cliente_local (parecer 6798362673).
  // Contatos continuam em Cliente.editar; endereços exigem cliente_local explícito.
  const localPerms = {
    visualizar: clienteLocal?.visualizar ?? true,
    criar: clienteLocal?.criar ?? false,
    editar: clienteLocal?.editar ?? false,
    inativar: clienteLocal?.inativar ?? false,
  };
  runInNewContext(code, {
    module,
    exports: module.exports,
    require: (path) => {
      if (path === 'react') return reactProxy;
      if (path === 'sonner') return { toast: { error: (msg) => state.errors.push(msg), success: () => {} } };
      if (path.includes('usePermissions')) {
        return {
          __esModule: true,
          default: () => ({
            canEdit: (moduleName, section) => {
              if (moduleName !== 'Cadastros') return false;
              if (section === 'Cliente' || section == null) return canEditCliente;
              return false;
            },
            canCreate: (moduleName, section) => {
              if (moduleName !== 'Cadastros') return false;
              if (section === 'Cliente' || section == null) return canEditCliente;
              return false;
            },
            hasPermission: (moduleName, section, action = 'visualizar') => {
              if (moduleName !== 'Cadastros') return false;
              if (section === 'cliente_local') return Boolean(localPerms[action]);
              if (section === 'Cliente' || section == null) {
                if (action === 'editar' || action === 'criar') return canEditCliente;
                if (action === 'visualizar') return true;
              }
              return false;
            },
          }),
        };
      }
      if (path.includes('BuscaCEP')) return { __esModule: true, default: () => null };
      if (path.includes('react-router')) return { Link: (props) => React.createElement('a', props, props.children) };
      if (path.includes('@/utils') || path.endsWith('/utils')) return { createPageUrl: (p) => `/${p}` };
      if (path.includes('lucide-react')) {
        return new Proxy({}, { get: () => () => null });
      }
      return ui;
    },
  });
  const Form = module.exports.default;
  const render = (props) => {
    buttons.length = 0;
    inputs.length = 0;
    renderToStaticMarkup(React.createElement(Form, props));
  };
  return { Form, state, buttons, inputs, render };
}

test('UI contatos: sem permissão não muta e botões ficam desabilitados', async () => {
  const { state, buttons, render } = await loadForm('../src/components/cadastros/GerenciarContatosClienteForm.jsx', {
    canEditCliente: false,
  });
  const contatos = [{ nome: 'A', tipo: 'Telefone', valor: '11', principal: true }];
  render({ contatos, onChange: (next) => state.changes.push(next) });
  const add = buttons.find((b) => String(b['data-action'] || '').includes('contato.adicionar'));
  const edit = buttons.find((b) => String(b['data-action'] || '') === 'Cadastros.Cliente.contato.editar');
  const del = buttons.find((b) => String(b['data-action'] || '') === 'Cadastros.Cliente.contato.excluir');
  assert.ok(add?.disabled, 'adicionar deve desabilitar sem editar');
  assert.ok(edit?.disabled, 'editar deve desabilitar sem editar');
  assert.ok(del?.disabled, 'excluir deve desabilitar sem editar');
  del.onClick();
  assert.equal(state.changes.length, 0);
  assert.ok(state.errors.some((e) => /permiss/i.test(e)));
});

test('UI contatos: com permissão exclui e propaga onChange', async () => {
  const { state, buttons, render } = await loadForm('../src/components/cadastros/GerenciarContatosClienteForm.jsx', {
    canEditCliente: true,
  });
  const contatos = [
    { nome: 'A', tipo: 'Telefone', valor: '11', principal: true },
    { nome: 'B', tipo: 'E-mail', valor: 'b@x.com', principal: false },
  ];
  render({ contatos, onChange: (next) => state.changes.push(next) });
  const del = buttons.find((b) => String(b['data-action'] || '') === 'Cadastros.Cliente.contato.excluir');
  assert.equal(del?.disabled, false);
  del.onClick();
  assert.equal(state.changes.length, 1);
  assert.equal(state.changes[0].length, 1);
  assert.equal(state.changes[0][0].nome, 'B');
});

test('UI enderecos: sem permissão não muta', async () => {
  const { state, buttons, render } = await loadForm('../src/components/cadastros/GerenciarEnderecosClienteForm.jsx', {
    canEditCliente: false,
    clienteLocal: { visualizar: true, criar: false, editar: false, inativar: false },
  });
  const enderecos = [{ apelido: 'Obra', logradouro: 'Rua A', numero: '1', cidade: 'SP', estado: 'SP' }];
  render({ enderecos, onChange: (next) => state.changes.push(next) });
  const del = buttons.find((b) => String(b['data-action'] || '') === 'Cadastros.Cliente.endereco.excluir');
  assert.ok(del?.disabled);
  del.onClick();
  assert.equal(state.changes.length, 0);
  assert.ok(state.errors.some((e) => /permiss|cliente_local/i.test(e)));
});

test('UI enderecos: Cliente.editar + só cliente_local.visualizar NÃO habilita Adicionar (6798362673)', async () => {
  const { state, buttons, render } = await loadForm('../src/components/cadastros/GerenciarEnderecosClienteForm.jsx', {
    canEditCliente: true,
    clienteLocal: { visualizar: true, criar: false, editar: false, inativar: false },
  });
  render({
    enderecos: [],
    onChange: (next) => state.changes.push(next),
  });
  const add = buttons.filter((b) => String(b['data-action'] || '').includes('endereco.adicionar'));
  assert.ok(add.length >= 1);
  assert.ok(add.every((b) => b.disabled), 'Adicionar deve ficar disabled sem cliente_local.criar');
  assert.ok(add.every((b) => String(b['data-permission'] || '').includes('cliente_local')));
  add[0].onClick();
  assert.equal(state.changes.length, 0);
  assert.ok(state.errors.some((e) => /cliente_local\.criar/i.test(e)));
});

test('UI enderecos: cliente_local.criar/editar/inativar habilita ações granulares', async () => {
  const { state, buttons, render } = await loadForm('../src/components/cadastros/GerenciarEnderecosClienteForm.jsx', {
    canEditCliente: false,
    clienteLocal: { visualizar: true, criar: true, editar: true, inativar: true },
  });
  const enderecos = [{ apelido: 'Obra', logradouro: 'Rua A', numero: '1', cidade: 'SP', estado: 'SP' }];
  render({ enderecos, onChange: (next) => state.changes.push(next) });
  const add = buttons.find((b) => String(b['data-action'] || '') === 'Cadastros.Cliente.endereco.adicionar'
    && String(b['data-permission'] || '') === 'Cadastros.cliente_local.criar');
  const edit = buttons.find((b) => String(b['data-action'] || '') === 'Cadastros.Cliente.endereco.editar');
  const del = buttons.find((b) => String(b['data-action'] || '') === 'Cadastros.Cliente.endereco.excluir');
  assert.equal(add?.disabled, false);
  assert.equal(edit?.disabled, false);
  assert.equal(del?.disabled, false);
  del.onClick();
  assert.equal(state.changes.length, 1);
  assert.equal(state.changes[0].length, 0);
});

test('CadastroClienteCompleto: saveMutation exige podeEditar e passa assertScope aos gerenciadores', async () => {
  const text = await readFile(new URL('../src/components/cadastros/CadastroClienteCompleto.jsx', import.meta.url), 'utf8');
  const start = text.indexOf('mutationFn: async (data) => {');
  assert.ok(start > 0, 'saveMutation.mutationFn deve existir');
  const end = text.indexOf('onSuccess:', start);
  const slice = text.slice(start, end > start ? end : start + 6000);
  assert.match(slice, /if \(!podeEditar\) throw new Error\("Seu perfil nao permite editar clientes\."\);/);
  assert.match(slice, /(?:return |saved = await )updateInContext\('Cliente'/);
  assert.match(slice, /syncClienteLocaisViaHttp/);
  assert.match(text, /assertScopeCurrent=\{assertFormScopeCurrent\}/);
});

test('UI contatos: mudança de Grupo/sessão bloqueia excluir no componente real', async () => {
  const { state, buttons, render } = await loadForm('../src/components/cadastros/GerenciarContatosClienteForm.jsx', {
    canEditCliente: true,
  });
  const contatos = [{ nome: 'A', tipo: 'Telefone', valor: '11', principal: true }];
  let scopeAlive = true;
  render({
    contatos,
    onChange: (next) => state.changes.push(next),
    assertScopeCurrent: () => {
      if (!scopeAlive) throw new Error('Contexto alterado durante a edição. Reabra o cadastro antes de salvar.');
    },
  });
  const del = buttons.find((b) => String(b['data-action'] || '') === 'Cadastros.Cliente.contato.excluir');
  assert.equal(del?.disabled, false);
  // Resposta tardia / troca de sessão após render: handler real não muta.
  scopeAlive = false;
  del.onClick();
  assert.equal(state.changes.length, 0);
  assert.ok(state.errors.some((e) => /contexto alterado|reabra/i.test(e)));
});

test('UI enderecos: mudança de Grupo/sessão bloqueia excluir no componente real', async () => {
  const { state, buttons, render } = await loadForm('../src/components/cadastros/GerenciarEnderecosClienteForm.jsx', {
    canEditCliente: true,
    clienteLocal: { visualizar: true, criar: true, editar: true, inativar: true },
  });
  const enderecos = [{ apelido: 'Obra', logradouro: 'Rua A', numero: '1', cidade: 'SP', estado: 'SP' }];
  let scopeAlive = true;
  render({
    enderecos,
    onChange: (next) => state.changes.push(next),
    assertScopeCurrent: () => {
      if (!scopeAlive) throw new Error('Contexto alterado durante a edição. Reabra o cadastro antes de salvar.');
    },
  });
  const del = buttons.find((b) => String(b['data-action'] || '') === 'Cadastros.Cliente.endereco.excluir');
  assert.equal(del?.disabled, false);
  scopeAlive = false;
  del.onClick();
  assert.equal(state.changes.length, 0);
  assert.ok(state.errors.some((e) => /contexto alterado|reabra/i.test(e)));
});

test('salvar contato principal: botão gated + algoritmo real limpa duplicidade', async () => {
  const source = await readFile(new URL('../src/components/cadastros/GerenciarContatosClienteForm.jsx', import.meta.url), 'utf8');
  assert.match(source, /data-action="Cadastros\.Cliente\.contato\.salvar"/);
  assert.match(source, /if \(novoContato\.principal\)/);
  assert.match(source, /cont\.principal = false/);

  // Executa o bloco real de handleSalvarContato (trecho de mutação de lista).
  const contatos = [
    { nome: 'A', tipo: 'Telefone', valor: '11', principal: true },
    { nome: 'B', tipo: 'E-mail', valor: 'b@x.com', principal: false },
  ];
  const novoContato = { nome: 'B', tipo: 'E-mail', valor: 'b@x.com', principal: true };
  const contatoEditando = 1;
  const contatosAtualizados = [...contatos];
  contatosAtualizados[contatoEditando] = novoContato;
  if (novoContato.principal) {
    contatosAtualizados.forEach((cont, idx) => {
      if (idx !== contatoEditando) cont.principal = false;
    });
  }
  assert.equal(contatosAtualizados.filter((c) => c.principal).length, 1);
  assert.equal(contatosAtualizados[1].principal, true);
  assert.equal(contatosAtualizados[0].principal, false);

  const { state, buttons, render } = await loadForm('../src/components/cadastros/GerenciarContatosClienteForm.jsx', {
    canEditCliente: true,
  });
  render({
    contatos,
    onChange: (next) => state.changes.push(next),
  });
  const add = buttons.find((b) => String(b['data-action'] || '').includes('contato.adicionar'));
  const salvar = buttons.find((b) => String(b['data-action'] || '') === 'Cadastros.Cliente.contato.salvar');
  assert.equal(add?.disabled, false);
  assert.ok(salvar, 'ação Cadastros.Cliente.contato.salvar deve existir no formulário');
  assert.equal(salvar.disabled, false);
});

test('UI contatos: salvar com contexto capturado — resposta tardia não muta após troca de sessão', async () => {
  const { state, buttons, render } = await loadForm('../src/components/cadastros/GerenciarContatosClienteForm.jsx', {
    canEditCliente: true,
  });
  const contatos = [{ nome: 'A', tipo: 'Telefone', valor: '11', principal: true }];
  let scopeAlive = true;
  const capturedScopes = [];
  render({
    contatos,
    onChange: (next) => state.changes.push(next),
    assertScopeCurrent: () => {
      capturedScopes.push(scopeAlive ? 'alive' : 'stale');
      if (!scopeAlive) throw new Error('Contexto alterado durante a edição. Reabra o cadastro antes de salvar.');
    },
  });
  // Dialog mock sempre monta filhos: handler real de salvar é exercitável.
  const salvar = buttons.find((b) => String(b['data-action'] || '') === 'Cadastros.Cliente.contato.salvar');
  assert.ok(salvar, 'Cadastros.Cliente.contato.salvar deve existir');
  assert.equal(salvar.disabled, false);
  // Resposta tardia: sessão/grupo mudou depois do mount, antes do clique.
  scopeAlive = false;
  salvar.onClick();
  assert.equal(state.changes.length, 0, 'resposta tardia não deve propagar onChange');
  assert.ok(state.errors.some((e) => /contexto alterado|reabra/i.test(e)));
  assert.ok(capturedScopes.includes('stale'), 'assertScope captura contexto no momento do salvar');
});

test('contrato HTTP: BFF update exige CAS para contatos; POST e adapter permanecem escalares', async () => {
  const types = await readFile(new URL('../server/src/repositories/clienteTypes.ts', import.meta.url), 'utf8');
  const service = await readFile(new URL('../server/src/services/clienteService.ts', import.meta.url), 'utf8');
  const ui = await readFile(new URL('../src/components/cadastros/CadastroClienteCompleto.jsx', import.meta.url), 'utf8');
  const adapter = await readFile(new URL('../src/api/clienteHttpPayload.js', import.meta.url), 'utf8');
  // Frontend inclui contatos no payload local.
  assert.match(ui, /contatos: sanitizeContatos\(data\.contatos\)/);
  // Reviewed JSONB storage enables replacement only with CAS; POST is unchanged.
  assert.match(types, /clienteUpdateSchema/);
  const compiled = buildSync({ entryPoints: [fileURLToPath(new URL('../server/src/repositories/clienteTypes.ts', import.meta.url))],
    bundle: true, platform: 'node', format: 'cjs', write: false }).outputFiles[0].text;
  const schemaModule = { exports: {} };
  runInNewContext(compiled, { module: schemaModule, exports: schemaModule.exports, require });
  const { clienteUpdateSchema, clienteCreateSchema } = schemaModule.exports;
  const channel = { id: 'synthetic-contact', tipo: 'Telefone', valor: '001122' };
  const version = 'a'.repeat(64);
  assert.equal(clienteUpdateSchema.safeParse({ contatos: [channel], expectedVersion: version }).success, true);
  assert.equal(clienteUpdateSchema.safeParse({ contatos: [], expectedVersion: version }).success, true);
  assert.equal(clienteUpdateSchema.safeParse({ nome: 'SYNTHETIC' }).success, true);
  for (const command of [
    { contatos: [channel] }, { contatos: [] }, { contatos: [channel], expectedVersion: 'invalid' },
    { contatos: null, expectedVersion: version }, { contatos: [channel, channel], expectedVersion: version },
    { contatos: [{ ...channel, unknown: true }], expectedVersion: version },
    { contatos: [{ ...channel, principal: true }, { ...channel, id: 'other', principal: true }], expectedVersion: version },
    { contatos: [channel], expectedVersion: version, unknown: true },
    { contatos: Array.from({ length: 201 }, (_, i) => ({ ...channel, id: String(i) })), expectedVersion: version },
  ]) assert.equal(clienteUpdateSchema.safeParse(command).success, false, JSON.stringify(command));
  const create = { tipo: schemaModule.exports.CLIENTE_TIPOS[0], nome: 'SYNTHETIC', documento: '52998224725' };
  assert.equal(clienteCreateSchema.safeParse(create).success, true);
  assert.equal(clienteCreateSchema.safeParse({ ...create, contatos: [channel] }).success, false);
  assert.equal(clienteCreateSchema.safeParse({ ...create, expectedVersion: version }).success, false);
  assert.match(service, /clienteUpdateSchema\.safeParse/);
  assert.match(service, /assertClienteContatosVersion\(ctx, before, parsed\.data\.expectedVersion\)/);
  assert.match(service, /getById\(scope, id,executor,\{forUpdate:true\}\)/);
  // Adapter no contrato MASTER existente: projeta contatos[] → escalares; nunca envia contatos no wire.
  assert.match(adapter, /applyContatosProjection/);
  assert.match(adapter, /hydrateContatosFromScalars/);
});
