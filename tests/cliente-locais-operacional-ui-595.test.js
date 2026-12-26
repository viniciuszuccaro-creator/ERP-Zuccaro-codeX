/**
 * Cursor pós-595 — mensagens operacional vs revisão; seletor exige id canônico.
 * Fixtures sintéticas; sem HML/dados reais.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { transformSync } from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { runInNewContext } from 'node:vm';

const require = createRequire(import.meta.url);
const completo = readFileSync('src/components/cadastros/CadastroClienteCompleto.jsx', 'utf8');
const gerenciar = readFileSync('src/components/cadastros/GerenciarEnderecosClienteForm.jsx', 'utf8');
const revisao = readFileSync('src/components/cadastros/ClienteLocaisRevisao.jsx', 'utf8');
const seletor = readFileSync('src/components/comercial/SeletorEnderecoEntregaPedido.jsx', 'utf8');

test('Completo: rascunho nao confirma catalogo HTTP ainda pendente', () => {
  const start = completo.indexOf('  const locaisOperacionalLoadStatus = (() => {');
  assert.ok(start > 0);
  const end = completo.indexOf('  })();', start);
  assert.ok(end > start);
  const expression = completo.slice(start, end + '  })();'.length)
    .replace('  const locaisOperacionalLoadStatus = ', '');
  const status = (overrides = {}) => runInNewContext(expression, {
    isHttpBackendMode: true, clienteBoundId: 'synthetic-A', cliente: null,
    formData: { locais_entrega: [{ id: 'synthetic-draft' }] },
    locaisDraftAssumed: true, locaisHttpView: undefined,
    locaisHttpBaselineRef: { current: undefined }, ...overrides,
  });
  assert.equal(status(), 'loading');
  assert.equal(status({ locaisHttpBaselineRef: { current: null } }), 'failed');
  assert.equal(status({ locaisHttpBaselineRef: { current: [] } }), 'loaded');
  assert.equal(status({ clienteBoundId: null, locaisHttpBaselineRef: { current: [] } }), 'loaded');
  assert.equal(status({ isHttpBackendMode: false }), 'loaded');
});

test('mensagens: não usa "Nenhum endereço cadastrado" ambíguo no Gerenciar', () => {
  assert.equal(gerenciar.includes('Nenhum endereço cadastrado'), false);
  assert.match(gerenciar, /Nenhum endereço operacional disponível/);
  assert.match(gerenciar, /Falha ao carregar endereços operacionais/);
  assert.match(gerenciar, /Leitura de endereços negada/);
  assert.match(gerenciar, /contagem não confirmada/);
  assert.match(gerenciar, /Cliente\.editar NÃO autoriza locais/);
});

test('Completo: ENTREGA onOpenDraft + FISCAL allowReviewEdit (sem MASTER)', () => {
  assert.match(completo, /openLocalDraftFromReview/);
  assert.match(completo, /onOpenDraft=\{openLocalDraftFromReview\}/);
  assert.match(completo, /finalidade="FISCAL" allowReviewEdit/);
  assert.doesNotMatch(completo, /finalidade="FISCAL"[^>]*onOpenDraft/);
  assert.match(completo, /reviewPendingHint=\{revisaoEntregaTotal\}/);
  assert.match(completo, /const reviewClienteId = clienteBoundId \|\| cliente\?\.id \|\| null/);
  assert.match(completo, /setRevisaoEntregaTotal\(null\);\s*\}, \[reviewClienteId\]/);
  assert.match(completo, /Fiscal não abre rascunho MASTER/);
  assert.match(completo, /canApplyClienteLocalReviewDraftToForm/);
  assert.match(completo, /Revisão de outro contexto/);
  assert.match(completo, /reviewDraftSurfaceAtRender/);
  assert.match(completo, /formClienteIdLiveRef\.current \|\| null/);
  assert.match(completo, /if \(!prevId \|\| String\(reviewClienteId\) !== prevId/);
  assert.match(completo, /reviewDraftSurfaceAtRender !== formSurfaceKeyRef\.current/);
  assert.match(completo, /locaisOperacionalLoadStatus/);
  assert.match(completo, /loadStatus=\{locaisOperacionalLoadStatus\}/);
  assert.match(completo, /Limpa visão anterior antes do fetch/);
  assert.match(completo, /assertClienteLocaisOperationalDraft\(locaisDraft, baselineIdsPlan\)/);
  assert.match(completo, /_omitInactiveId/);
  assert.match(completo, /withoutPriorReviewCopies/);
  assert.match(completo, /isUnsavedReviewCopy/);
  assert.match(completo, /!normalizeClienteLocalCanonicalId\(row\?\.id\)/);
  assert.match(completo, /draftOwnedBeforeOpen/);
  assert.match(completo, /draftList\.length > 0 \|\| draftOwnedBeforeOpen/);
  assert.match(completo, /principal: false/);
  assert.match(completo, /Cópia sem identidade\/principal do inativo/);
  assert.match(completo, /«Revisar entrega» \(activate:false\)/);
  assert.match(gerenciar, /loadStatus = "unknown"/);
  assert.match(revisao, /hasPermission\('Cadastros', 'cliente_local', 'visualizar'\)/);
});

test('Revisão: FISCAL/ENTREGA in-place e rascunho preservado; sem Ativar/Excluir', () => {
  assert.match(revisao, /allowReviewEdit/);
  assert.match(revisao, /Abrir rascunho de entrega/);
  assert.match(revisao, /nao grava nem ativa/i);
  assert.match(revisao, /reviewLabel = finalidade === 'FISCAL' \? 'fiscal' : 'entrega'/);
  assert.match(revisao, /Salvar revisao \{reviewLabel\} sem ativar/);
  assert.match(revisao, /!permissionsLoading && allowReviewEdit && \(finalidade === 'FISCAL' \|\| finalidade === 'ENTREGA'\)/);
  assert.match(revisao, /activate: false/);
  assert.match(revisao, /onReviewMeta\(\{ finalidade, total: null, error: false \}\)/);
  assert.match(revisao, /Leitura indisponivel neste contexto ou sem permissao/);
  // Casa #6882444389/#6882628864: openDraft congela binding + loaded/epoch/canDraft.
  assert.match(revisao, /Congela identidade da revisão visível/);
  // Rascunho: editar+criar (cópia sem UUID → create); coexiste com revisão in-place.
  assert.match(revisao, /!permissionsLoading && finalidade === 'ENTREGA'/);
  assert.match(revisao, /hasPermission\('Cadastros', 'cliente_local', 'editar'\) === true/);
  assert.match(revisao, /hasPermission\('Cadastros', 'cliente_local', 'criar'\) === true/);
  assert.match(revisao, /cliente_local\.editar\+criar/);
  assert.doesNotMatch(revisao, /!canEdit && finalidade === 'ENTREGA'/);
  assert.match(revisao, /canEdit, canDraft, formPersistBusy/);
  assert.match(revisao, /loaded\.current !== state \|\| epoch\.current !== state\.generation/);
  assert.match(revisao, /clienteId: snap\.clienteId/);
  assert.match(revisao, /session: snap\.session/);
  assert.match(revisao, /reviewGeneration: state\.generation/);
  assert.doesNotMatch(revisao, /\bAtivar\b|\bExcluir\b/);
});

test('Seletor: snapshotLocais + ENTREGA ativa + id canônico; sem zero falso', () => {
  assert.match(seletor, /snapshotLocais/);
  assert.match(seletor, /renderedSnapshot/);
  assert.match(seletor, /isClienteLocalCanonicalId/);
  assert.match(seletor, /fins\.includes\("ENTREGA"\)/);
  assert.match(seletor, /cliente_local_id/);
  assert.match(seletor, /Falha ao carregar locais\. Contagem não confirmada/);
  assert.match(seletor, /contextTick/);
  assert.match(seletor, /sessionActorId/);
  assert.match(seletor, /sessionGroupId/);
  assert.match(seletor, /endereco_incompleto === false/);
  assert.match(seletor, /bindingAllowsSelect/);
  assert.equal(seletor.includes('Nenhum endereço cadastrado para este cliente'), false);
});

test('Gerenciar empty states render with synthetic loadStatus', async () => {
  const source = gerenciar;
  const code = transformSync(source, { loader: 'jsx', format: 'cjs', jsx: 'transform' }).code;
  const module = { exports: {} };
  const ui = new Proxy({}, {
    get: (_t, key) => (props) => React.createElement('div', props, props.children),
  });
  runInNewContext(code, {
    module,
    exports: module.exports,
    require: (path) => {
      if (path === 'react') return require('react');
      if (path === 'sonner') return { toast: { error: () => {}, success: () => {} } };
      if (path.includes('usePermissions')) {
        return { __esModule: true, default: () => ({ hasPermission: () => true, canEdit: () => false }) };
      }
      if (path.includes('BuscaCEP')) return { __esModule: true, default: () => null };
      if (path.includes('react-router')) return { Link: (p) => React.createElement('a', p, p.children) };
      if (path.includes('@/utils') || path.endsWith('/utils')) return { createPageUrl: (p) => `/${p}` };
      if (path.includes('lucide-react')) return new Proxy({}, { get: () => () => null });
      return ui;
    },
  });
  const Form = module.exports.default;
  const htmlFailed = renderToStaticMarkup(React.createElement(Form, {
    enderecos: [], loadStatus: 'failed', onChange: () => {},
  }));
  assert.match(htmlFailed, /Falha ao carregar/);
  assert.equal(htmlFailed.includes('(0)'), false);
  const htmlReview = renderToStaticMarkup(React.createElement(Form, {
    enderecos: [], loadStatus: 'loaded', reviewPendingHint: 5, onChange: () => {},
  }));
  assert.match(htmlReview, /5 local\(is\) recuperado/);
  assert.match(htmlReview, /Endereços de Entrega \(0\)/);
});
