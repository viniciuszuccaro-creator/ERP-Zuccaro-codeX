import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync('src/pages/ChatbotAtendimento.jsx', 'utf8');
const layout = readFileSync('src/Layout.jsx', 'utf8');
const hub = readFileSync('src/pages/HubAtendimento.jsx', 'utf8');
const pagesConfig = readFileSync('src/pages.config.js', 'utf8');

test('recuperação: ChatbotAtendimento permanece rota registrada', () => {
  assert.match(pagesConfig, /import ChatbotAtendimento from '\.\/pages\/ChatbotAtendimento'/);
  assert.match(pagesConfig, /"ChatbotAtendimento": ChatbotAtendimento/);
});

test('menu e rota legada convergem para o Hub com a aba Bot & Intents', () => {
  assert.match(layout, /createPageUrl\("HubAtendimento"\)/);
  assert.doesNotMatch(layout, /createPageUrl\("ChatbotAtendimento"\)/);
  assert.match(page, /<HubAtendimento \{\.\.\.props\} initialTab="bot-intents"/);
  assert.match(hub, /abaAtiva === "bot-intents"[^\n]+<ChatbotIntentsSimulator\s*\/>/);
});

test('recuperação: página com ProtectedSection CRM/Atendimento', () => {
  assert.match(page, /ProtectedSection/);
  assert.match(page, /module="CRM"/);
  assert.match(page, /section="Atendimento"/);
  assert.match(page, /action="visualizar"/);
  assert.match(page, /buildEscalarParaHub/);
});

test('troca de grupo ou empresa desmonta o atendimento anterior e separa o histórico', () => {
  assert.match(page, /<ChatbotAtendimentoContent\s+key=\{JSON\.stringify\(\[groupId, empresaId\]\)\}/);
  assert.match(page, /const scopeId = empresaId \|\| groupId/);
  assert.match(page, /queryKey: \['chatbot-interacoes', sessaoAtual, scopeId, groupId\]/);
});
