import test from 'node:test';
import assert from 'node:assert/strict';
import { avaliarNecessidadeOnboarding } from '../src/components/sistema/onboardingGuardPolicy.js';

test('instalação nova comprovada (admin + Empresa=[] + GrupoEmpresarial=[]) redireciona', () => {
  const res = avaliarNecessidadeOnboarding({
    user: { id: 'u1' },
    isAdmin: true,
    empresas: [],
    grupos: [],
    erroApi: false,
  });
  assert.deepEqual(res, { deveRedirecionar: true, motivo: 'instalacao_nova_comprovada' });
});

test('perfil restrito (não-admin) nunca redireciona mesmo com listas vazias', () => {
  const res = avaliarNecessidadeOnboarding({
    user: { id: 'u2' },
    isAdmin: false,
    empresas: [],
    grupos: [],
    erroApi: false,
  });
  assert.deepEqual(res, { deveRedirecionar: false, motivo: 'perfil_restrito' });
});

test('resposta vazia não autoritativa (null/undefined) não redireciona', () => {
  for (const empresas of [null, undefined]) {
    const res = avaliarNecessidadeOnboarding({
      user: { id: 'u1' },
      isAdmin: true,
      empresas,
      grupos: [],
      erroApi: false,
    });
    assert.deepEqual(res, { deveRedirecionar: false, motivo: 'resposta_nao_autoritativa' });
  }
});

test('falha da API não redireciona', () => {
  const res = avaliarNecessidadeOnboarding({
    user: { id: 'u1' },
    isAdmin: true,
    empresas: [],
    grupos: [],
    erroApi: true,
  });
  assert.deepEqual(res, { deveRedirecionar: false, motivo: 'erro_api' });
});

test('quando já existe empresa ou grupo cadastrado, não redireciona', () => {
  const comEmpresa = avaliarNecessidadeOnboarding({
    user: { id: 'u1' },
    isAdmin: true,
    empresas: [{ id: 'e1' }],
    grupos: [],
    erroApi: false,
  });
  const comGrupo = avaliarNecessidadeOnboarding({
    user: { id: 'u1' },
    isAdmin: true,
    empresas: [],
    grupos: [{ id: 'g1' }],
    erroApi: false,
  });
  assert.deepEqual(comEmpresa, { deveRedirecionar: false, motivo: 'contexto_existente' });
  assert.deepEqual(comGrupo, { deveRedirecionar: false, motivo: 'contexto_existente' });
});
