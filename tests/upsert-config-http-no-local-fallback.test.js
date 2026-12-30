/**
 * Parecer 6691042172 — upsertConfig: falha HTTP/remota ≠ gravação local silenciosa.
 * Modo local explícito permanece com fallback entity suportado.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { canFallbackConfigToLocalEntity } from '../src/components/lib/configPersistPolicy.js';

test('HTTP mode: não permite fallback entity após falha de upsertConfig', () => {
  assert.equal(canFallbackConfigToLocalEntity({ localOnly: false, httpMode: true }), false);
  assert.equal(canFallbackConfigToLocalEntity({ localOnly: true, httpMode: true }), false);
});

test('remote mode: não permite fallback entity (não fingir persistência remota)', () => {
  assert.equal(canFallbackConfigToLocalEntity({ localOnly: false, httpMode: false }), false);
});

test('local explícito: fallback entity permanece permitido', () => {
  assert.equal(canFallbackConfigToLocalEntity({ localOnly: true, httpMode: false }), true);
});

test('useToggleConfig propaga falha fora do modo local (sem catch silencioso genérico)', () => {
  const src = readFileSync('src/components/lib/useToggleConfig.jsx', 'utf8');
  assert.match(src, /canFallbackConfigToLocalEntity/);
  assert.match(src, /UPSERT_CONFIG_RESPONSE_INVALID/);
  assert.match(src, /não transformar falha HTTP/);
  assert.doesNotMatch(
    src,
    /Fallback direto abaixo mantém o toggle funcional quando a função estiver indisponível/,
  );
});

test('leitura de configuração rejeita falhas parciais e descarta registros de outro escopo', async () => {
  const source = readFileSync('src/components/lib/useToggleConfig.jsx', 'utf8');
  const load = source.slice(source.indexOf('export async function loadScopedConfiguracaoSistema'), source.indexOf('/**\n * Persiste alterações'));
  const own = { id: 'own', empresa_id: 'empresa-a', group_id: 'grupo-a' };
  const inherited = { id: 'group', group_id: 'grupo-a' };
  const other = { id: 'other', empresa_id: 'empresa-b', group_id: 'grupo-a' };
  const mismatched = { id: 'mismatched', empresa_id: 'empresa-a', group_id: 'grupo-b' };
  const global = { id: 'global' };
  const createLoader = filter => new Function('base44', `${load.replace('export ', '')}\nreturn loadScopedConfiguracaoSistema;`)({
    entities: { ConfiguracaoSistema: { filter } },
  });
  const options = { empresaId: 'empresa-a', grupoId: 'grupo-a' };
  const loader = createLoader(async () => [own, inherited, other, mismatched, global]);
  assert.deepEqual(await loader(options), [own, inherited]);
  assert.deepEqual(await loader({ ...options, includeGlobal: true }), [own, inherited, global]);
  const partial = createLoader(async scope => {
    if (!scope.empresa_id) throw new Error('consulta de grupo indisponível');
    return [own];
  });
  await assert.rejects(partial(options), /consulta de grupo indisponível/);
});

test('configuração exige uma autorização booleana explícita', () => {
  const source = readFileSync('src/components/lib/useToggleConfig.jsx', 'utf8');
  const policy = source.slice(source.indexOf('const CONFIG_PERMISSION_RULES'), source.indexOf('export async function loadScopedConfiguracaoSistema'));
  const canEdit = new Function(`${policy.replaceAll('export ', '')}\nreturn canEditConfigByPermission;`)();
  const canEditGeneral = (key) => key === 'Sistema.Configuracoes.editar';
  assert.equal(canEdit(canEditGeneral, 'qualquer_config', 'Segurança'), false);
  assert.equal(canEdit(key => key === 'Sistema.Seguranca.editar', 'qualquer_config', 'Segurança'), true);
  assert.equal(canEdit(() => 'true', 'fiscal_teste', 'Fiscal'), false);
  assert.equal(canEdit(() => true, 'fiscal_teste', 'Fiscal'), true);
  assert.equal(canEdit((module, section) => module === 'Sistema' && section === 'Fiscal', 'fiscal_teste', 'Fiscal'), true);
});
