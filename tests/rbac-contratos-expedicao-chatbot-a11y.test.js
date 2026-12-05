/**
 * Recorte 42 — RBAC/Sistema, Contratos, Entregas listagem, Chatbot buscas a11y.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('Sistema RBAC: acessos, perfis, matriz e usuários tipados', () => {
  const acessos = readFileSync('src/components/sistema/GerenciamentoAcessosCompleto.jsx', 'utf8');
  const perfis = readFileSync('src/components/sistema/CentralPerfisAcesso.jsx', 'utf8');
  const matriz = readFileSync('src/components/sistema/MatrizPermissoesVisual.jsx', 'utf8');
  const users = readFileSync('src/components/administracao-sistema/gestao-acessos/UsuariosTab.jsx', 'utf8');
  assert.match(acessos, /type="search"/);
  assert.match(acessos, /aria-label="Buscar perfis e usuários de acesso"/);
  assert.match(acessos, /placeholder="Buscar perfis, usuários…"/);
  assert.match(perfis, /aria-label="Buscar perfis de acesso"/);
  assert.match(perfis, /placeholder="Buscar perfis…"/);
  assert.match(matriz, /aria-label="Buscar módulos na matriz de permissões"/);
  assert.match(users, /aria-label="Buscar usuários de acesso"/);
  assert.match(users, /placeholder="Buscar usuário…"/);
  assert.doesNotMatch(users, /Buscar usuario\.\.\./);
});

test('Contratos + EntregasListagem: busca tipada', () => {
  const contratos = readFileSync('src/components/contratos/ContratosOverview.jsx', 'utf8');
  const entregas = readFileSync('src/components/expedicao/EntregasListagem.jsx', 'utf8');
  assert.match(contratos, /type="search"/);
  assert.match(contratos, /aria-label="Buscar contratos por número, contratante, objeto, tipo, status ou responsável"/);
  assert.match(entregas, /type="search"/);
  assert.match(entregas, /aria-label="Buscar entregas por pedido, cliente, rastreio, motorista ou local"/);
  assert.match(entregas, /placeholder="Buscar por pedido, cliente, rastreio, motorista, cidade, bairro, região…"/);
  assert.match(entregas, /aria-label="Filtrar status das entregas"/);
});

test('Chatbot: templates, base, respostas e pedido tipados', () => {
  const templates = readFileSync('src/components/chatbot/TemplatesMensagens.jsx', 'utf8');
  const base = readFileSync('src/components/chatbot/BaseConhecimento.jsx', 'utf8');
  const resp = readFileSync('src/components/chatbot/RespostasRapidas.jsx', 'utf8');
  const pedido = readFileSync('src/components/chatbot/CriarPedidoChat.jsx', 'utf8');
  assert.match(templates, /type="search"/);
  assert.match(templates, /aria-label="Buscar templates de mensagens"/);
  assert.match(base, /aria-label="Buscar na base de conhecimento"/);
  assert.match(base, /placeholder="Buscar na base de conhecimento…"/);
  assert.match(resp, /aria-label="Buscar respostas rápidas"/);
  assert.match(pedido, /aria-label="Buscar produto por nome ou código no chat"/);
  assert.match(pedido, /placeholder="Buscar produto por nome ou código…"/);
});
