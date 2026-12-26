import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PREFERENCIAS_PADRAO_360,
  chavePreferencias360,
  lerPreferencias360,
  normalizarPreferencias360,
  salvarPreferencias360,
} from '../src/components/comercial/centralPreferencias360.js';

function memStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
}

test('preferencias360: isola storage entre empresas e usuários e bloqueia escopo incompleto', () => {
  assert.equal(chavePreferencias360({ userId: '', groupId: 'g1', empresaId: 'e1' }), null);
  assert.equal(chavePreferencias360({ userId: 'u1', groupId: 'g1', empresaId: null }), 'central360:pref:u1:g1:grupo');

  const st = memStorage();
  const s1 = salvarPreferencias360(
    { userId: 'u1', groupId: 'g1', empresaId: 'e1' },
    { filtros: { vendedor: 'Ana', cidade: 'SP', origem: 'Balcão' }, larguraPainel: 420 },
    { storage: st }
  );
  assert.equal(s1.ok, true);

  const lidoE1 = lerPreferencias360({ userId: 'u1', groupId: 'g1', empresaId: 'e1' }, { storage: st });
  const lidoE2 = lerPreferencias360({ userId: 'u1', groupId: 'g1', empresaId: 'e2' }, { storage: st });
  assert.equal(lidoE1.filtros.vendedor, 'Ana');
  assert.equal(lidoE1.larguraPainel, 420);
  assert.equal(lidoE2.filtros.vendedor, PREFERENCIAS_PADRAO_360.filtros.vendedor);
  assert.equal(lidoE2.larguraPainel, PREFERENCIAS_PADRAO_360.larguraPainel);
});

test('preferencias360: normaliza larguras inválidas, limites de painel e prioriza remoto do escopo', () => {
  const norm = normalizarPreferencias360({
    larguras: { cliente: 220, invalida: -50, gigante: 9999 },
    ordenacao: { campo: 'valor', direcao: 'asc' },
    larguraPainel: 1200,
  });
  assert.deepEqual(norm.larguras, { cliente: 220 });
  assert.equal(norm.larguraPainel, 720);
  assert.deepEqual(norm.ordenacao, { campo: 'valor', direcao: 'asc' });

  const st = memStorage();
  const escopo = { userId: 'u1', groupId: 'g1', empresaId: 'e1' };
  const chave = chavePreferencias360(escopo);
  salvarPreferencias360(escopo, { larguraPainel: 300 }, { storage: st });
  const lido = lerPreferencias360(escopo, {
    storage: st,
    remoto: { [chave]: { larguraPainel: 480, filtros: { vendedor: 'Carlos' } } },
  });
  assert.equal(lido.larguraPainel, 480);
  assert.equal(lido.filtros.vendedor, 'Carlos');
});
