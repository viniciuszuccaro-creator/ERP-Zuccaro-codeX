import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';

function resolveChromeBinary() {
  const cache = path.join(os.homedir(), '.cache', 'ms-playwright');
  const installed = existsSync(cache)
    ? readdirSync(cache)
      .filter((n) => /^chromium-\d+$/.test(n))
      .flatMap((n) => ['chrome-linux/chrome', 'chrome-linux64/chrome'].map((f) => path.join(cache, n, f)))
    : [];
  return (
    process.env.CHROME_BIN
    || (process.platform === 'win32'
      ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
      : ['/usr/local/bin/google-chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', ...installed].find(existsSync))
  );
}

test('Chrome montado: Cliente importado editável (zeros à esquerda, ausentes, contatos c/ depto/ramal, somente leitura, erros de salvamento)', { timeout: 60000 }, async (t) => {
  const binary = resolveChromeBinary();
  if (!binary || !existsSync(binary)) {
    t.skip('Chromium/Chrome indisponível neste ambiente');
    return;
  }

  const entry = `
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import CadastroClienteCompleto from './src/components/cadastros/CadastroClienteCompleto.jsx';

window.IS_REACT_ACT_ENVIRONMENT = true;
window.__writes = [];
window.__locaisStore = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    cliente_id: 'cli-sint-000123',
    group_id: 'grp-sint-cpa',
    nome: 'Matriz Cadastral',
    ativo: true,
    cep: '01001-000',
    logradouro: 'Rua Matriz Cadastral',
    numero: '120',
    bairro: 'Sé',
    cidade: 'São Paulo',
    uf: 'SP',
    pais: 'Brasil',
    finalidades: [{ finalidade: 'CADASTRAL', principal: true }],
  },
  {
    id: '11111111-1111-4111-8111-111111111111',
    cliente_id: 'cli-sint-000123',
    group_id: 'grp-sint-cpa',
    nome: 'Obra Norte',
    ativo: true,
    cep: '02011-000',
    logradouro: 'Av. das Obras Norte',
    numero: '100',
    bairro: 'Santana',
    cidade: 'São Paulo',
    uf: 'SP',
    pais: 'Brasil',
    finalidades: [{ finalidade: 'ENTREGA', principal: true }],
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    cliente_id: 'cli-sint-000123',
    group_id: 'grp-sint-cpa',
    nome: 'Filial Cobrança',
    ativo: true,
    cep: '01310-100',
    logradouro: 'Av. Paulista Sintética',
    numero: '900',
    bairro: 'Bela Vista',
    cidade: 'São Paulo',
    uf: 'SP',
    pais: 'Brasil',
    finalidades: [
      { finalidade: 'COBRANCA', principal: true },
      { finalidade: 'ENTREGA', principal: false },
    ],
  },
];
window.__locaisWrites = [];
window.__nextError = null;
window.__canEdit = true;
window.__canCreate = true;

const rootEl = document.getElementById('root');
const root = createRoot(rootEl);
const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
const checks = [];
const check = (name, cond, detail = '') => {
  checks.push(name);
  if (!cond) throw new Error('FAIL:' + name + (detail ? ' -> ' + detail : ''));
};

const setInput = async (el, value) => {
  check('input_exists_' + (el?.id || el?.getAttribute?.('data-campo') || 'unknown'), Boolean(el));
  await act(async () => {
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
};

const clickBtn = async (predicate, label) => {
  const btn = [...document.querySelectorAll('button')].find(predicate);
  check('btn_exists_' + label, Boolean(btn));
  await act(async () => { btn.click(); });
};

const renderForm = async (record, keySuffix = '') => {
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <div className="min-h-screen bg-slate-50 p-4">
          <div className="max-w-5xl mx-auto bg-white border rounded-lg shadow-sm overflow-hidden">
            <CadastroClienteCompleto key={String(record.id || 'novo') + keySuffix} cliente={record} windowMode />
          </div>
        </div>
      </QueryClientProvider>
    );
  });
};

async function run() {
  // 1) Cliente PJ importado sintético com código legado com zeros à esquerda, campos ausentes e contatos/locais
  const importedPj = {
    id: 'cli-sint-000123',
    group_id: 'grp-sint-cpa',
    empresa_id: 'emp-sint-cpa',
    codigo: '00412',
    tipo: 'Pessoa Jurídica',
    status: 'Ativo',
    nome: 'DISTRIBUIDORA SINTETICA ALPHA LTDA',
    razao_social: 'DISTRIBUIDORA SINTETICA ALPHA LTDA',
    nome_fantasia: 'ALPHA ACO SINTETICA',
    nome_social: 'Alpha Comercial',
    documento: '04.252.011/0001-10',
    inscricao_estadual: '0012345678',
    inscricao_municipal: '009876',
    codigo_legado: '000123',
    origem: 'MIGRACAO',
    source_system: 'ERP_LEGADO_SINTETICO',
    legacy_id: 'LEG-000123',
    migration_batch: 'LOTE-2026-SINT',
    email: 'compras@alpha-sintetico.test',
    telefone: '(11) 3344-5566',
    celular: '(11) 98877-6655',
    inscricao_produtor_rural: 'PR-00456',
    numero_caixa_postal: 'CP-0089',
    cep_caixa_postal: '01001-000',
    // caixa_postal_cobranca propositalmente AUSENTE (não deve ser fabricado nem enviado)
    observacoes: 'Cliente importado para validacao sintetica.',
    contatos: [
      {
        id: 'ct-sint-1',
        nome: 'Mariana Costa',
        cargo: 'Compradora',
        departamento: 'Suprimentos',
        tipo: 'Telefone',
        valor: '(11) 3344-5500',
        ramal: '214',
        principal: true,
        observacao: 'Horario comercial',
      },
      {
        id: 'ct-sint-2',
        nome: 'Ricardo Alves',
        cargo: 'Analista Financeiro',
        departamento: 'Contas a Pagar',
        tipo: 'E-mail',
        valor: 'cobranca@alpha-sintetico.test',
        ramal: '',
        principal: false,
        observacao: 'Envio de boletos e NF-e',
      },
    ],
    contatos_version: 3,
    locais_entrega: [],
  };

  await renderForm(importedPj, '-v1');
  await act(async () => { await new Promise((r) => setTimeout(r, 80)); });

  // Endereço cadastral importado (cliente_locais CADASTRAL) espelhado nos campos oficiais
  check('cadastral_mirror_fonte', document.querySelector('[data-endereco-principal-fonte]')?.getAttribute('data-endereco-principal-fonte') === 'cliente_locais_cadastral_mirror');
  check('cadastral_mirror_cep', document.getElementById('cep')?.value === '01001-000');
  check('cadastral_mirror_logradouro', document.getElementById('logradouro')?.value === 'Rua Matriz Cadastral');
  check('cadastral_mirror_numero', document.getElementById('numero')?.value === '120');
  check('cadastral_mirror_cidade_uf', document.getElementById('cidade')?.value === 'São Paulo' && document.getElementById('estado')?.value === 'SP');
  check('cadastral_mirror_http_disabled', document.getElementById('cep')?.disabled === true && document.getElementById('logradouro')?.disabled === true);
  check('cadastral_mirror_not_entrega', document.getElementById('logradouro')?.value !== 'Av. das Obras Norte');

  // Troca de empresa/contexto: descarta catálogo/rascunho de locais (espelho Cadastral não fica stale)
  await act(async () => {
    window.dispatchEvent(new Event('erp-http-context-changed'));
    await new Promise((r) => setTimeout(r, 40));
  });
  check('context_change_clears_cadastral_mirror_cep', !document.getElementById('cep')?.value, document.getElementById('cep')?.value || '');
  check(
    'context_change_fonte_not_mirror',
    document.querySelector('[data-endereco-principal-fonte]')?.getAttribute('data-endereco-principal-fonte') !== 'cliente_locais_cadastral_mirror',
    document.querySelector('[data-endereco-principal-fonte]')?.getAttribute('data-endereco-principal-fonte') || '',
  );
  await clickBtn((b) => /Endereços/i.test(b.textContent || ''), 'tab_enderecos_after_ctx');
  await act(async () => { await new Promise((r) => setTimeout(r, 40)); });
  check('context_change_clears_endereco_cards', document.querySelectorAll('[data-endereco-card]').length === 0, 'count=' + document.querySelectorAll('[data-endereco-card]').length);

  // Reabrir no mesmo cliente para continuar o percurso oficial (abrir→editar→salvar)
  await renderForm(importedPj, '-after-ctx');
  await act(async () => { await new Promise((r) => setTimeout(r, 80)); });
  check('cadastral_mirror_restored_after_reopen', document.getElementById('cep')?.value === '01001-000');
  check('cadastral_mirror_fonte_restored', document.querySelector('[data-endereco-principal-fonte]')?.getAttribute('data-endereco-principal-fonte') === 'cliente_locais_cadastral_mirror');

  // Validar exibição nos campos próprios + zeros à esquerda preservados + procedência imutável
  check('pj_cnpj_leading_zero', document.getElementById('cnpj')?.value === '04.252.011/0001-10');
  check('pj_codigo_legado_leading_zero', document.getElementById('codigo_legado')?.value === '000123');
  check('pj_codigo_legado_locked_on_imported', document.getElementById('codigo_legado')?.disabled === true);
  check('pj_source_system_visible', document.getElementById('source_system')?.value === 'ERP_LEGADO_SINTETICO');
  check('pj_legacy_id_visible', document.getElementById('legacy_id')?.value === 'LEG-000123');
  check('pj_nome_social_visible', document.getElementById('nome_social')?.value === 'Alpha Comercial');
  check('pj_email_visible', document.getElementById('email')?.value === 'compras@alpha-sintetico.test');
  check('pj_telefone_visible', document.getElementById('telefone')?.value === '(11) 3344-5566');
  check('pj_celular_visible', document.getElementById('celular')?.value === '(11) 98877-6655');
  check('pj_produtor_rural_visible', document.getElementById('inscricao_produtor_rural')?.value === 'PR-00456');
  check('pj_caixa_postal_visible', document.getElementById('numero_caixa_postal')?.value === 'CP-0089');
  check('pj_cep_caixa_postal_visible', document.getElementById('cep_caixa_postal')?.value === '01001-000');
  check('pj_absent_extra_empty_not_fabricated', document.getElementById('caixa_postal_cobranca')?.value === '');
  check('pj_absent_extra_marked_nao_carregado', document.getElementById('caixa_postal_cobranca')?.getAttribute('data-persistencia') === 'nao-carregado');
  check('pj_editable_no_readonly_banner', !document.querySelector('[data-cliente-readonly="true"]'));

  // 2) Editar campos suportados em Dados Gerais
  await setInput(document.getElementById('nome_fantasia'), 'ALPHA ACO EDITADA');
  await setInput(document.getElementById('nome_social'), 'Alpha Comercial Revisado');
  await setInput(document.getElementById('email'), 'financeiro@alpha-sintetico.test');
  await setInput(document.getElementById('numero_caixa_postal'), 'CP-0099');
  await setInput(document.getElementById('observacoes'), 'Cadastro revisado no teste montado.');

  // 3) Trocar para aba Contatos e validar múltiplos contatos + edição de departamento/ramal + inclusão de 3º contato
  await clickBtn((b) => /Contatos/i.test(b.textContent || ''), 'tab_contatos');
  check('contato_card_shows_depto', (rootEl.textContent || '').includes('Compradora • Suprimentos'));
  check('contato_card_shows_ramal', (rootEl.textContent || '').includes('Ramal 214'));
  check('contato_card_shows_second_contact', (rootEl.textContent || '').includes('Ricardo Alves') && (rootEl.textContent || '').includes('Contas a Pagar'));
  await clickBtn((b) => b.getAttribute('data-action') === 'Cadastros.Cliente.contato.editar', 'edit_contato');
  await setInput(document.querySelector('[data-campo="contato-departamento"]'), 'Compras Corporativas');
  await setInput(document.querySelector('[data-campo="contato-ramal"]'), '305');
  await clickBtn((b) => b.getAttribute('data-action') === 'Cadastros.Cliente.contato.salvar', 'save_contato');
  check('contato_card_updated_depto_ramal', (rootEl.textContent || '').includes('Compras Corporativas') && (rootEl.textContent || '').includes('Ramal 305'));

  await clickBtn((b) => b.getAttribute('data-action') === 'Cadastros.Cliente.contato.adicionar', 'add_contato_3');
  const dialogInputsCt = [...document.querySelectorAll('[data-dialog="open"] input')];
  await setInput(dialogInputsCt[0], 'Fernanda Logistica');
  await setInput(dialogInputsCt[1], 'Coordenadora');
  await setInput(document.querySelector('[data-campo="contato-departamento"]'), 'Recebimento');
  await setInput(document.querySelector('[data-campo="contato-ramal"]'), '410');
  await setInput(dialogInputsCt.find((el) => /@|99999|contato/i.test(el.placeholder || '')), '(11) 97766-5544');
  await clickBtn((b) => b.getAttribute('data-action') === 'Cadastros.Cliente.contato.salvar', 'save_contato_3');
  check('contato_card_3_added', (rootEl.textContent || '').includes('Fernanda Logistica') && (rootEl.textContent || '').includes('Recebimento'));

  // 3B) Trocar para aba Endereços (componente real GerenciarEnderecosClienteForm) e validar finalidades + múltiplos endereços de entrega
  await clickBtn((b) => /Endereços/i.test(b.textContent || ''), 'tab_enderecos');
  await act(async () => { await new Promise((r) => setTimeout(r, 40)); });
  const endCardsInit = [...document.querySelectorAll('[data-endereco-card]')];
  check('enderecos_initial_three_loaded', endCardsInit.length === 3, 'count=' + endCardsInit.length);
  check('endereco_cadastral_finalidade', endCardsInit.some((c) => (c.getAttribute('data-endereco-finalidade') || '').includes('Cadastral')));
  check('endereco_entrega_finalidade', endCardsInit.some((c) => (c.getAttribute('data-endereco-finalidade') || '').includes('Entrega')));
  check('endereco_cobranca_finalidade', endCardsInit.some((c) => (c.getAttribute('data-endereco-finalidade') || '').includes('Cobrança')));
  check('endereco_badges_finalidade_visible', (rootEl.textContent || '').includes('Finalidade: Entrega') && (rootEl.textContent || '').includes('Finalidade: Cobrança') && (rootEl.textContent || '').includes('Finalidade: Cadastral'));

  // Editar o Cadastral (caminho canônico editável) e confirmar espelho + persistência
  const cadastralCard = endCardsInit.find((c) => (c.getAttribute('data-endereco-finalidade') || '').includes('Cadastral'));
  check('endereco_cadastral_card', Boolean(cadastralCard));
  const editCadBtn = [...(cadastralCard?.querySelectorAll('button') || [])].find((b) => b.getAttribute('data-action') === 'Cadastros.Cliente.endereco.editar');
  check('endereco_cadastral_edit_btn', Boolean(editCadBtn));
  await act(async () => { editCadBtn.click(); });
  const endDialogCad = document.querySelector('[data-dialog="open"]');
  check('endereco_cadastral_dialog', Boolean(endDialogCad));
  const cadLogradouro = [...endDialogCad.querySelectorAll('label')].find((l) => /Logradouro/i.test(l.textContent || ''))?.parentElement?.querySelector('input');
  await setInput(cadLogradouro, 'Rua Matriz Cadastral Editada');
  await clickBtn((b) => b.getAttribute('data-action') === 'Cadastros.Cliente.endereco.salvar', 'save_endereco_cadastral');
  await clickBtn((b) => /Dados Gerais/i.test(b.textContent || ''), 'tab_dados_apos_edit_cadastral');
  await act(async () => { await new Promise((r) => setTimeout(r, 40)); });
  check('cadastral_mirror_after_edit', document.getElementById('logradouro')?.value === 'Rua Matriz Cadastral Editada');
  await clickBtn((b) => /Endereços/i.test(b.textContent || ''), 'tab_enderecos_again');
  await act(async () => { await new Promise((r) => setTimeout(r, 40)); });

  await clickBtn((b) => b.getAttribute('data-action') === 'Cadastros.Cliente.endereco.adicionar', 'add_endereco_entrega_2');
  const endDialog = document.querySelector('[data-dialog="open"]');
  check('endereco_dialog_opened', Boolean(endDialog));
  const inputByLabel = (rx) => {
    const lbl = [...endDialog.querySelectorAll('label')].find((l) => rx.test(l.textContent || ''));
    return lbl?.parentElement?.querySelector('input') || null;
  };
  await setInput(inputByLabel(/Apelido/i), 'Galpão Sul Entrega');
  const finalidadeEntregaBtn = [...endDialog.querySelectorAll('button')].find((b) => (b.textContent || '').trim() === 'Entrega');
  check('endereco_dialog_select_finalidade_entrega', Boolean(finalidadeEntregaBtn));
  await act(async () => { finalidadeEntregaBtn.click(); });
  await setInput(endDialog.querySelector('[data-campo="endereco-cep"]'), '04011-000');
  await setInput(inputByLabel(/Logradouro/i), 'Rua das Indústrias Sintéticas');
  await setInput(inputByLabel(/Número/i), '450');
  await setInput(inputByLabel(/Bairro/i), 'Distrito Industrial');
  await setInput(inputByLabel(/Cidade/i), 'São Paulo');
  await setInput(inputByLabel(/Estado/i), 'SP');
  await setInput(endDialog.querySelector('[data-action="endereco-pais"]'), 'Brasil');
  await clickBtn((b) => b.getAttribute('data-action') === 'Cadastros.Cliente.endereco.salvar', 'save_endereco_entrega_2');
  const endCardsAfter = [...document.querySelectorAll('[data-endereco-card]')];
  check('enderecos_multiple_delivery_added', endCardsAfter.length === 4 && (rootEl.textContent || '').includes('Galpão Sul Entrega'), 'count=' + endCardsAfter.length);

  // Voltar a Dados Gerais para salvar e validar erros de salvamento
  await clickBtn((b) => /Dados Gerais/i.test(b.textContent || ''), 'tab_dados_gerais');
  check('endereco_principal_fiscal_visible', (rootEl.textContent || '').includes('Endereço Principal (Fiscal)'));

  // 4) Validar erros de salvamento (503 storage required + 409 documento duplicado) com preservação do rascunho
  window.__nextError = Object.assign(new Error('Colunas MASTER ainda não migradas'), { status: 503, code: 'CLIENTE_MASTER_STORAGE_REQUIRED' });
  await clickBtn((b) => /Salvar Cliente/i.test(b.textContent || ''), 'save_503');
  await act(async () => { await new Promise((r) => setTimeout(r, 30)); });
  const err503 = document.querySelector('[data-cliente-save-error="true"]');
  check('err_503_inline_alert_visible', Boolean(err503) && err503.getAttribute('data-error-code') === 'CLIENTE_MASTER_STORAGE_REQUIRED', err503?.outerHTML || document.querySelector('[role="alert"]')?.textContent || 'none');
  check('err_503_preserves_draft', document.getElementById('nome_fantasia')?.value === 'ALPHA ACO EDITADA' && document.getElementById('numero_caixa_postal')?.value === 'CP-0099');

  window.__nextError = Object.assign(new Error('Documento duplicado no grupo'), { status: 409, code: 'DUPLICATE_DOCUMENT' });
  await clickBtn((b) => /Salvar Cliente/i.test(b.textContent || ''), 'save_409');
  await act(async () => { await new Promise((r) => setTimeout(r, 30)); });
  const err409 = document.querySelector('[data-cliente-save-error="true"]');
  check('err_409_inline_alert_visible', Boolean(err409) && err409.getAttribute('data-error-code') === 'DUPLICATE_DOCUMENT', err409?.outerHTML || 'none');
  check('err_409_preserves_draft', document.getElementById('email')?.value === 'financeiro@alpha-sintetico.test');

  // 5) Salvar com sucesso e validar payload HTTP canônico
  window.__nextError = null;
  await clickBtn((b) => /Salvar Cliente/i.test(b.textContent || ''), 'save_ok');
  await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
  check('save_ok_clears_error_alert', !document.querySelector('[data-cliente-save-error="true"]'), document.querySelector('[data-cliente-save-error="true"]')?.textContent || '');
  const wirePj = window.__writes.at(-1)?.wire;
  check('save_wire_exists', Boolean(wirePj));
  check('save_wire_preserves_codigo_legado_zero', wirePj.codigo_legado === '000123', JSON.stringify(wirePj));
  check('save_wire_preserves_origem', wirePj.origem === 'MIGRACAO');
  check('save_wire_edited_fields', wirePj.nome_fantasia === 'ALPHA ACO EDITADA' && wirePj.nome_social === 'Alpha Comercial Revisado' && wirePj.email === 'financeiro@alpha-sintetico.test' && wirePj.numero_caixa_postal === 'CP-0099');
  check('save_wire_omits_absent_extra', !Object.prototype.hasOwnProperty.call(wirePj, 'caixa_postal_cobranca'), JSON.stringify(wirePj));
  check('save_wire_omits_endereco_principal', !Object.prototype.hasOwnProperty.call(wirePj, 'endereco_principal') || !wirePj.endereco_principal, JSON.stringify(wirePj.endereco_principal));
  check('save_wire_contatos_depto_ramal', Array.isArray(wirePj.contatos) && wirePj.contatos.length === 3 && wirePj.contatos[0]?.departamento === 'Compras Corporativas' && wirePj.contatos[0]?.ramal === '305' && wirePj.contatos[2]?.nome === 'Fernanda Logistica', JSON.stringify(wirePj.contatos));
  check('save_wire_contatos_omit_absent_optional_keys', wirePj.contatos[0]?.observacao === 'Horario comercial' && !Object.prototype.hasOwnProperty.call(wirePj.contatos[2], 'observacao') && !Object.prototype.hasOwnProperty.call(wirePj.contatos[2], 'principal'), JSON.stringify(wirePj.contatos));
  check('save_synced_multiple_locais', window.__locaisWrites.length >= 1 && window.__locaisStore.some((l) => l.nome === 'Galpão Sul Entrega'), JSON.stringify(window.__locaisWrites));
  check('save_synced_cadastral_edit', window.__locaisStore.some((l) => {
    const fins = Array.isArray(l.finalidades) ? l.finalidades.map((f) => String(f?.finalidade || '').toUpperCase()) : [];
    return fins.includes('CADASTRAL') && String(l.logradouro || '').includes('Matriz Cadastral Editada');
  }), JSON.stringify(window.__locaisStore.map((l) => ({ id: l.id, logradouro: l.logradouro, cep: l.cep, fins: l.finalidades }))));

  // 6) Reabrir com o registro persistido e confirmar reidratação fiel (incluindo múltiplos contatos e múltiplos endereços de entrega)
  const persistedPj = { ...importedPj, ...wirePj, id: importedPj.id };
  await act(async () => { root.render(null); });
  await renderForm(persistedPj, '-reopened');
  check('reopen_nome_fantasia', document.getElementById('nome_fantasia')?.value === 'ALPHA ACO EDITADA');
  check('reopen_nome_social', document.getElementById('nome_social')?.value === 'Alpha Comercial Revisado');
  check('reopen_codigo_legado_leading_zero', document.getElementById('codigo_legado')?.value === '000123');
  check('reopen_email', document.getElementById('email')?.value === 'financeiro@alpha-sintetico.test');
  check('reopen_caixa_postal', document.getElementById('numero_caixa_postal')?.value === 'CP-0099');
  check('reopen_absent_still_empty', document.getElementById('caixa_postal_cobranca')?.value === '');
  await act(async () => {
    for (let i = 0; i < 25; i += 1) {
      await new Promise((r) => setTimeout(r, 40));
      const fonte = document.querySelector('[data-endereco-principal-fonte]')?.getAttribute('data-endereco-principal-fonte');
      if (fonte === 'cliente_locais_cadastral_mirror' && document.getElementById('cep')?.value) break;
    }
  });
  check(
    'reopen_cadastral_mirror_cep',
    String(document.getElementById('cep')?.value || '').replace(/\\D/g, '') === '01001000',
    'cep=' + (document.getElementById('cep')?.value || '') + ' fonte=' + (document.querySelector('[data-endereco-principal-fonte]')?.getAttribute('data-endereco-principal-fonte') || ''),
  );
  check('reopen_cadastral_mirror_logradouro', document.getElementById('logradouro')?.value === 'Rua Matriz Cadastral Editada', document.getElementById('logradouro')?.value || '');
  check('reopen_cadastral_mirror_fonte', document.querySelector('[data-endereco-principal-fonte]')?.getAttribute('data-endereco-principal-fonte') === 'cliente_locais_cadastral_mirror');
  await clickBtn((b) => /Endereços/i.test(b.textContent || ''), 'reopen_tab_enderecos');
  await act(async () => { await new Promise((r) => setTimeout(r, 40)); });
  check('reopen_preserves_4_locais', document.querySelectorAll('[data-endereco-card]').length === 4 && (rootEl.textContent || '').includes('Galpão Sul Entrega'));
  check('reopen_preserves_cadastral_finalidade', (rootEl.textContent || '').includes('Finalidade: Cadastral'));
  await clickBtn((b) => /Contatos/i.test(b.textContent || ''), 'reopen_tab_contatos');
  check('reopen_preserves_3_contatos', (rootEl.textContent || '').includes('Mariana Costa') && (rootEl.textContent || '').includes('Ricardo Alves') && (rootEl.textContent || '').includes('Fernanda Logistica'));

  // 7) Cliente PF não-importado: codigo_legado editável preservando zeros à esquerda ("00987") + campos ausentes
  const nonImportedPf = {
    id: 'cli-sint-pf-1',
    group_id: 'grp-sint-cpa',
    empresa_id: 'emp-sint-cpa',
    codigo: '00413',
    tipo: 'Pessoa Física',
    status: 'Ativo',
    nome: 'Carlos Sintetico',
    documento: '012.345.678-90',
    rg: '00123456-7',
  };
  await renderForm(nonImportedPf, '-pf');
  check('pf_codigo_legado_editable_when_not_imported', document.getElementById('codigo_legado')?.disabled === false);
  const origemContainer = document.getElementById('origem')?.parentElement;
  const origemOptions = [...(origemContainer?.querySelectorAll('button') || [])].map((b) => (b.textContent || '').trim());
  check('pf_origem_no_unpersistable_clear_option', !origemOptions.includes('Não informada'), JSON.stringify(origemOptions));
  await clickBtn((b) => origemContainer?.contains(b) && (b.textContent || '').trim() === 'SITE_CPA', 'select_origem_site_cpa');
  await setInput(document.getElementById('codigo_legado'), '00987');
  await clickBtn((b) => /Salvar Cliente/i.test(b.textContent || ''), 'save_pf');
  const wirePf = window.__writes.at(-1)?.wire;
  check('pf_wire_codigo_legado_leading_zero', wirePf?.codigo_legado === '00987', JSON.stringify(wirePf));
  check('pf_wire_origem_persisted', wirePf?.origem === 'SITE_CPA', JSON.stringify(wirePf));
  check('pf_wire_rg_preserved', wirePf?.rg === '00123456-7', JSON.stringify(wirePf));
  check('pf_wire_absent_extras_omitted', !('numero_caixa_postal' in wirePf) && !('cep_caixa_postal' in wirePf));
  check(
    'pf_wire_absent_scalars_omitted',
    !('nome_social' in wirePf) && !('email' in wirePf) && !('telefone' in wirePf) && !('celular' in wirePf),
    JSON.stringify(wirePf),
  );

  // 8) Modo somente leitura: perfil sem permissão editar bloqueia campos e gravação em todas as abas
  window.__canEdit = false;
  window.__canCreate = false;
  const writesBeforeReadOnly = window.__writes.length;
  await renderForm(persistedPj, '-readonly');
  check('readonly_banner_visible', Boolean(document.querySelector('[data-cliente-readonly="true"]')));
  check('readonly_nome_fantasia_disabled', document.getElementById('nome_fantasia')?.matches(':disabled') === true);
  check('readonly_nome_social_disabled', document.getElementById('nome_social')?.disabled === true);
  check('readonly_email_disabled', document.getElementById('email')?.disabled === true);
  check('readonly_caixa_postal_disabled', document.getElementById('numero_caixa_postal')?.disabled === true);
  await clickBtn((b) => /Financeiro/i.test(b.textContent || ''), 'readonly_tab_financeiro');
  check('readonly_financeiro_limite_disabled', document.getElementById('limite_credito')?.matches(':disabled') === true);
  await clickBtn((b) => /Fiscal/i.test(b.textContent || ''), 'readonly_tab_fiscal');
  check('readonly_fiscal_cfop_disabled', document.getElementById('cfop_padrao_venda')?.matches(':disabled') === true);
  const saveBtnRo = [...document.querySelectorAll('button')].find((b) => /Salvar Cliente/i.test(b.textContent || ''));
  check('readonly_save_disabled', saveBtnRo?.disabled === true);
  await act(async () => { saveBtnRo?.click(); });
  check('readonly_zero_writes', window.__writes.length === writesBeforeReadOnly);

  // Deixar tela montada no registro importado editável caso o harness capture screenshot
  window.__canEdit = true;
  await renderForm(persistedPj, '-final-view');
  if (${JSON.stringify(process.env.SCREENSHOT_TAB || '')} === 'enderecos') {
    await clickBtn((b) => /Endereços/i.test(b.textContent || ''), 'final_tab_enderecos');
    await act(async () => { await new Promise((r) => setTimeout(r, 40)); });
  }
  return { checks, writesCount: window.__writes.length };
}

run()
  .then((r) => fetch('/result', { method: 'POST', body: JSON.stringify(r) }))
  .catch((e) => fetch('/result', { method: 'POST', body: JSON.stringify({ error: String(e), stack: e?.stack, checks }) }));
`;

  const plugin = {
    name: 'mounted-cliente-importado-boundaries',
    setup(b) {
      b.onResolve({ filter: /^@\/api\/base44Client$/ }, () => ({ path: 'api', namespace: 'boundary' }));
      b.onResolve({ filter: /^@\/api\/erpHttpSession$/ }, () => ({ path: 'session', namespace: 'boundary' }));
      b.onResolve({ filter: /^@\/api\/httpApiClient$/ }, () => ({ path: 'httpApi', namespace: 'boundary' }));
      b.onResolve({ filter: /^@\/components\/lib\/useContextoVisual$/ }, () => ({ path: 'context', namespace: 'boundary' }));
      b.onResolve({ filter: /^@\/components\/lib\/usePermissions$/ }, () => ({ path: 'permissions', namespace: 'boundary' }));
      b.onResolve({ filter: /BuscaCEP$/ }, () => ({ path: 'buscacep', namespace: 'boundary' }));
      b.onResolve({ filter: /^@\/utils$/ }, () => ({ path: 'utils', namespace: 'boundary' }));
      b.onResolve({ filter: /^react-router-dom$/ }, () => ({ path: 'router', namespace: 'boundary' }));
      b.onResolve({ filter: /^sonner$/ }, () => ({ path: 'sonner', namespace: 'boundary' }));
      b.onResolve({ filter: /(?:ClienteLocaisRevisao|HistoricoOrigemCliente|ClienteHistoricoPedidosSection|TimelineCliente|BuscaDadosPublicos)$/ }, () => ({ path: 'child', namespace: 'boundary' }));
      b.onResolve({ filter: /^@\/components\/ui\// }, (args) => ({ path: args.path.split('/').at(-1), namespace: 'boundary' }));
      b.onLoad({ filter: /.*/, namespace: 'boundary' }, (args) => {
        if (args.path === 'api') {
          return { loader: 'jsx', resolveDir: process.cwd(), contents: `export const isHttpBackendMode = true; export const base44 = { auth: { me: async () => ({ id: 'actor-sint', email: 'sint@erp.test' }) } };` };
        }
        if (args.path === 'session') {
          return { loader: 'jsx', resolveDir: process.cwd(), contents: `export const HTTP_CONTEXT_CHANGED = 'erp-http-context-changed'; export const readErpHttpSession = () => ({ actorId: 'actor-sint', groupId: 'grp-sint-cpa', empresaId: 'emp-sint-cpa', token: 'tok-sint' });` };
        }
        if (args.path === 'httpApi') {
          return {
            loader: 'jsx',
            resolveDir: process.cwd(),
            contents: `
              export const createHttpApiClient = () => ({
                clientes: {
                  listLocais: async (clienteId) => (window.__locaisStore || []).filter((l) => l.cliente_id === clienteId),
                  snapshotLocais: async (clienteId) => ({
                    version: 'a'.repeat(64),
                    data: (window.__locaisStore || []).filter((l) => l.cliente_id === clienteId),
                  }),
                  syncLocais: async (clienteId, { operations = [] } = {}) => {
                    const results = [];
                    let created = 0;
                    let updated = 0;
                    let deleted = 0;
                    for (const op of operations) {
                      if (op.op === 'create') {
                        const body = op.data || op.payload || {};
                        const row = {
                          id: '33333333-3333-4333-8333-33333333333' + (++created),
                          cliente_id: clienteId,
                          group_id: 'grp-sint-cpa',
                          ativo: true,
                          ...body,
                          finalidades: Array.isArray(op.finalidades) && op.finalidades.length
                            ? op.finalidades
                            : (Array.isArray(body?.finalidades) && body.finalidades.length
                                ? body.finalidades
                                : [{ finalidade: 'ENTREGA', principal: false }]),
                        };
                        window.__locaisStore = [...(window.__locaisStore || []), row];
                        window.__locaisWrites.push({ op: 'create', clienteId, row });
                        results.push({ op: 'create', id: row.id, status: 'ok', local: row });
                      } else if (op.op === 'update') {
                        updated += 1;
                        const body = op.data || op.payload || {};
                        window.__locaisStore = (window.__locaisStore || []).map((l) =>
                          l.id === op.id ? { ...l, ...body } : l,
                        );
                        window.__locaisWrites.push({ op: 'update', clienteId, id: op.id });
                        results.push({ op: 'update', id: op.id, status: 'ok' });
                      } else if (op.op === 'delete') {
                        deleted += 1;
                        window.__locaisStore = (window.__locaisStore || []).filter((l) => l.id !== op.id);
                        window.__locaisWrites.push({ op: 'delete', clienteId, id: op.id });
                        results.push({ op: 'delete', id: op.id, status: 'ok' });
                      } else if (op.op === 'set_finalidades' || op.op === 'purposes') {
                        window.__locaisStore = (window.__locaisStore || []).map((l) =>
                          l.id === op.id ? { ...l, finalidades: op.finalidades || l.finalidades } : l,
                        );
                        results.push({ op: op.op, id: op.id, status: 'ok' });
                      }
                    }
                    return { batchAtomic: true, created, updated, deleted, results };
                  },
                  createLocal: async (clienteId, body) => {
                    const created = {
                      id: '33333333-3333-4333-8333-333333333333',
                      cliente_id: clienteId,
                      group_id: 'grp-sint-cpa',
                      ativo: true,
                      ...body,
                      finalidades: Array.isArray(body?.finalidades) && body.finalidades.length
                        ? body.finalidades
                        : [{ finalidade: 'ENTREGA', principal: Boolean(body?.principal) }],
                    };
                    window.__locaisStore = [...(window.__locaisStore || []), created];
                    window.__locaisWrites.push({ op: 'create', clienteId, body });
                    return created;
                  },
                  updateLocal: async (clienteId, localId, body) => {
                    window.__locaisStore = (window.__locaisStore || []).map((l) => (l.id === localId ? { ...l, ...body } : l));
                    window.__locaisWrites.push({ op: 'update', clienteId, localId, body });
                    return window.__locaisStore.find((l) => l.id === localId);
                  },
                  deleteLocal: async (clienteId, localId) => {
                    window.__locaisStore = (window.__locaisStore || []).filter((l) => l.id !== localId);
                    window.__locaisWrites.push({ op: 'delete', clienteId, localId });
                    return { ok: true };
                  },
                  setLocalFinalidades: async (clienteId, localId, finalidades) => {
                    window.__locaisStore = (window.__locaisStore || []).map((l) => (l.id === localId ? { ...l, finalidades } : l));
                    window.__locaisWrites.push({ op: 'finalidades', clienteId, localId, finalidades });
                    return { ok: true };
                  },
                  sugestaoVinculo: async () => ({ data: { sugestao: false } }),
                },
              });
            `,
          };
        }
        if (args.path === 'buscacep') {
          return {
            loader: 'jsx',
            resolveDir: process.cwd(),
            contents: `
              import React from 'react';
              export default ({ enderecoAtual, onEnderecoEncontrado }) => (
                <div>
                  <label>CEP</label>
                  <input
                    data-campo="endereco-cep"
                    value={enderecoAtual?.cep || ''}
                    onChange={(e) => onEnderecoEncontrado?.({ cep: e.target.value })}
                  />
                </div>
              );
            `,
          };
        }
        if (args.path === 'utils') {
          return { loader: 'jsx', resolveDir: process.cwd(), contents: `export const createPageUrl = (name) => '/' + name;` };
        }
        if (args.path === 'router') {
          return { loader: 'jsx', resolveDir: process.cwd(), contents: `import React from 'react'; export const Link = ({ to, children, ...props }) => React.createElement('a', { href: String(to || '#'), ...props }, children);` };
        }
        if (args.path === 'context') {
          return {
            loader: 'jsx',
            resolveDir: process.cwd(),
            contents: `
              import { toClienteMasterHttpPayload } from '@/api/clienteHttpPayload';
              const empty = async () => [];
              export default () => ({
                grupoAtual: { id: 'grp-sint-cpa', nome_do_grupo: 'Grupo Sintético CPA' },
                empresaAtual: { id: 'emp-sint-cpa', nome_fantasia: 'CPA Sintética' },
                filterInContext: empty,
                createInContext: async (_entity, payload) => {
                  if (window.__nextError) throw window.__nextError;
                  const wire = toClienteMasterHttpPayload(payload, { mode: 'create' });
                  window.__writes.push({ mode: 'create', wire });
                  return { id: 'cli-new', ...wire };
                },
                updateInContext: async (_entity, id, payload) => {
                  if (window.__nextError) throw window.__nextError;
                  const wire = toClienteMasterHttpPayload(payload, { mode: 'update' });
                  window.__writes.push({ mode: 'update', id, wire });
                  return { id, ...wire };
                },
                deleteInContext: async () => ({ ok: true }),
              });
            `,
          };
        }
        if (args.path === 'permissions') {
          return {
            loader: 'jsx',
            resolveDir: process.cwd(),
            contents: `export default () => ({
              canCreate: () => Boolean(window.__canCreate),
              canEdit: () => Boolean(window.__canEdit),
              canDelete: () => false,
              hasPermission: (_m, _s, a) => a === 'visualizar' ? true : Boolean(window.__canEdit),
            });`,
          };
        }
        if (args.path === 'sonner') {
          return { loader: 'jsx', resolveDir: process.cwd(), contents: `export const toast = { error: () => {}, success: () => {}, info: () => {} };` };
        }
        if (args.path === 'child') {
          return { loader: 'jsx', resolveDir: process.cwd(), contents: `export default () => null; export const ResumoHistorico = () => null; export const BotaoBuscaAutomatica = () => null;` };
        }
        if (args.path === 'use-toast') {
          return { loader: 'jsx', resolveDir: process.cwd(), contents: `export const useToast = () => ({ toast: () => {} });` };
        }
        return {
          loader: 'jsx',
          resolveDir: process.cwd(),
          contents: `
            import React, { createContext, useContext } from 'react';
            const TabsCtx = createContext({ value: 'dados-gerais', onValueChange: () => {} });
            const SelectCtx = createContext({ value: '', onValueChange: () => {}, disabled: false });
            const Part = (tag) => React.forwardRef(({ children, ...props }, ref) => React.createElement(tag, { ...props, ref }, children));
            export const Input = Part('input');
            export const Textarea = Part('textarea');
            export const Label = Part('label');
            export const Button = React.forwardRef(({ children, type = 'button', ...props }, ref) => React.createElement('button', { type, ...props, ref }, children));
            export const Dialog = ({ open, children }) => (open ? React.createElement('div', { 'data-dialog': 'open' }, children) : null);
            export const DialogContent = Part('div');
            export const DialogHeader = Part('div');
            export const DialogTitle = Part('h3');
            export const ScrollArea = Part('div');
            export const Tabs = ({ value, onValueChange, children, className }) => (
              <TabsCtx.Provider value={{ value, onValueChange }}>
                <div className={className}>{children}</div>
              </TabsCtx.Provider>
            );
            export const TabsList = Part('div');
            export const TabsTrigger = ({ value, children, disabled, className }) => {
              const ctx = useContext(TabsCtx);
              return (
                <button type="button" disabled={disabled} className={className} data-tab-trigger={value} onClick={() => ctx.onValueChange?.(value)}>
                  {children}
                </button>
              );
            };
            export const TabsContent = ({ value, children, className }) => {
              const ctx = useContext(TabsCtx);
              return ctx.value === value ? <div className={className} data-tab-content={value}>{children}</div> : null;
            };
            export const Badge = Part('span');
            export const Card = Part('div');
            export const CardContent = Part('div');
            export const Alert = Part('div');
            export const AlertDescription = Part('div');
            export const Select = ({ value, onValueChange, disabled, children }) => (
              <SelectCtx.Provider value={{ value, onValueChange, disabled }}>
                <div>{children}</div>
              </SelectCtx.Provider>
            );
            export const SelectTrigger = ({ id, children, disabled, ...rest }) => {
              const ctx = useContext(SelectCtx);
              return <button type="button" id={id} disabled={disabled || ctx.disabled} {...rest}>{ctx.value || children}</button>;
            };
            export const SelectValue = ({ placeholder }) => <span>{placeholder || ''}</span>;
            export const SelectContent = ({ children }) => <div>{children}</div>;
            export const SelectItem = ({ value, children }) => {
              const ctx = useContext(SelectCtx);
              return <button type="button" disabled={ctx.disabled} onClick={() => ctx.onValueChange?.(value)}>{children}</button>;
            };
          `,
        };
      });
    },
  };

  const bundle = await build({
    stdin: { contents: entry, loader: 'jsx', resolveDir: process.cwd() },
    bundle: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    plugins: [plugin],
    logLevel: 'silent',
    define: { 'import.meta.env': '{}' },
  });

  // Carrega CSS compilado se existir em dist/assets para capturas limpas
  let cssText = '';
  const distAssets = path.join(process.cwd(), 'dist', 'assets');
  if (existsSync(distAssets)) {
    const cssFile = readdirSync(distAssets).find((f) => f.endsWith('.css'));
    if (cssFile) cssText = await readFile(path.join(distAssets, cssFile), 'utf8');
  }

  let finish;
  const result = new Promise((r) => { finish = r; });
  const server = createServer((req, res) => {
    if (req.url === '/result') {
      let body = '';
      req.on('data', (d) => { body += d; });
      req.on('end', () => { res.end('ok'); finish(JSON.parse(body)); });
    } else if (req.url === '/bundle.js') {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.end(bundle.outputFiles[0].contents);
    } else if (req.url === '/app.css') {
      res.setHeader('Content-Type', 'text/css; charset=utf-8');
      res.end(cssText);
    } else {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end('<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/app.css"></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>');
    }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}`;
  const profile = await mkdtemp(path.join(os.tmpdir(), 'erp-cliente-importado-'));
  const screenshotPath = process.env.SAVE_SCREENSHOT || '';
  const chromeArgs = [
    screenshotPath ? '--headless=new' : '--headless',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1440,1200',
    '--user-data-dir=' + profile,
    ...(screenshotPath ? [`--screenshot=${screenshotPath}`, '--virtual-time-budget=2000'] : []),
    url,
  ];
  const child = spawn(binary, chromeArgs, { stdio: 'ignore', windowsHide: true });
  const exitDone = new Promise((r) => child.on('exit', r));
  child.on('error', (e) => finish({ error: e.code }));
  const timer = setTimeout(() => finish({ error: 'CLIENTE_IMPORTADO_MOUNTED_TIMEOUT' }), 45000);
  try {
    const report = await result;
    if (screenshotPath) {
      await Promise.race([exitDone, new Promise((r) => setTimeout(r, 5000))]);
    }
    assert.equal(report.error, undefined, JSON.stringify(report));
    assert.ok(Array.isArray(report.checks) && report.checks.length >= 60, `Expected >= 60 checks, got ${report.checks?.length}`);
  } finally {
    clearTimeout(timer);
    child.kill();
    if (child.exitCode === null && child.signalCode === null) await new Promise((r) => child.once('exit', r));
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
});
