import React, { useEffect, useRef, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { getHttpProdutoApi } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import ProdutoCanalRascunhoSection from './ProdutoCanalRascunhoSection';
import ProdutoDamMidiaSection from './ProdutoDamMidiaSection';
import { getProdutoEquivalentApproveAction, getProdutoWorkflowActions, prepareProdutoMediaFile } from './produtoHttpPolicy';

function uploadSigned(url, file, requiredHeaders, onProgress, setCancel) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    setCancel(() => xhr.abort());
    xhr.open('PUT', url);
    for (const [name, value] of Object.entries(requiredHeaders || {})) xhr.setRequestHeader(name, value);
    if (!Object.keys(requiredHeaders || {}).some((name) => name.toLowerCase() === 'content-type')) {
      xhr.setRequestHeader('Content-Type', file.type);
    }
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onerror = () => reject(new Error('Falha no envio do arquivo'));
    xhr.onabort = () => reject(new Error('Envio cancelado'));
    xhr.onload = () => xhr.status >= 200 && xhr.status < 300
      ? resolve() : reject(new Error('Storage recusou o envio do arquivo'));
    xhr.send(file);
  });
}

const errorText = (error) => {
  if (error?.status === 503 && (error?.code === 'MALWARE_SCANNER_NOT_CONFIGURED'
    || /MALWARE_SCANNER_NOT_CONFIGURED|scanner is not configured/i.test(error?.message || ''))) {
    return 'Scanner de midia desligado (opt-in). Ative o scanner no servidor apos homologacao.';
  }
  if (error?.status === 503 && (error?.code === 'STORAGE_ADAPTER_NOT_CONFIGURED'
    || /STORAGE_ADAPTER_NOT_CONFIGURED|Storage is not configured/i.test(error?.message || ''))) {
    return 'Storage do ERP desligado (opt-in). Configure bucket/URLs no servidor apos homologacao.';
  }
  if (error?.status === 503) return 'Storage do ERP indisponivel';
  if (error?.code === 'PRODUTO_PUBLICACAO_REQUIRES_MEDIA_LIBERACAO'
    || /PRODUTO_PUBLICACAO_REQUIRES_MEDIA_LIBERACAO|media remains in quarantine/i.test(error?.message || '')) {
    return 'Libere ou rejeite midias em quarentena antes de publicar';
  }
  if (error?.code === 'MEDIA_LIBERACAO_REQUIRES_CLEAN_SCAN'
    || /MEDIA_LIBERACAO_REQUIRES_CLEAN_SCAN|CLEAN scan/i.test(error?.message || '')) {
    return 'Aprovacao exige varredura CLEAN';
  }
  return error?.message || 'Operacao nao concluida';
};

export default function ProdutoRelationsDamSection({
  produtoId, groupId, empresaId, canView, canEdit, canApprove, canPublish, canReprocess, canDiscard, canDeactivate,
  workflowStatus, onWorkflowChanged,
}) {
  const api = getHttpProdutoApi();
  const workflowActions = getProdutoWorkflowActions(workflowStatus, { canEdit, canApprove, canPublish, canDeactivate });
  const [variants, setVariants] = useState([]);
  const [equivalents, setEquivalents] = useState([]);
  const [channels, setChannels] = useState([]);
  const [media, setMedia] = useState([]);
  const [mediaPage, setMediaPage] = useState(0);
  const [mediaHasMore, setMediaHasMore] = useState(false);
  const [damStatus, setDamStatus] = useState(null);
  const [outboxMetrics, setOutboxMetrics] = useState(null);
  const [deadLetters, setDeadLetters] = useState([]);
  const [variantDraft, setVariantDraft] = useState({ sku: '', nome: '' });
  const [variantEditing, setVariantEditing] = useState(null);
  const [equivalentDraft, setEquivalentDraft] = useState({ produto_equivalente_id: '', tipo: 'EQUIVALENTE', direcional: false });
  const [equivalentEditing, setEquivalentEditing] = useState(null);
  const [search, setSearch] = useState('');
  const [candidates, setCandidates] = useState([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const cancelUpload = useRef(null);
  const fileInput = useRef(null);

  const refreshOutbox = () => {
    if (!canView || !empresaId || typeof api.outboxMetrics !== 'function') {
      setOutboxMetrics(null); setDeadLetters([]); return Promise.resolve();
    }
    return Promise.all([
      api.outboxMetrics({ produtoId }),
      api.outboxList({ status: 'dead_letter', produtoId, limit: 5, offset: 0 }),
    ]).then(([metrics, page]) => {
      setOutboxMetrics(metrics);
      setDeadLetters(Array.isArray(page?.rows) ? page.rows : []);
    });
  };

  useEffect(() => {
    // Troca/ausência de Empresa: limpa métricas e listas (fail-closed; sem vazamento entre tenants).
    if (!canView || !produtoId || !empresaId) {
      setVariants([]);
      setEquivalents([]);
      setMedia([]);
      setMediaHasMore(false);
      setDamStatus(null);
      setOutboxMetrics(null);
      setDeadLetters([]);
      return;
    }
    let active = true;
    setError('');
    Promise.all([
      api.variantes.list(produtoId), api.equivalentes.list(produtoId), api.canais.list(produtoId),
      api.midias.list(produtoId, { limit: 20, offset: mediaPage * 20 }),
      api.midiaDamStatus().catch(() => null),
      typeof api.outboxMetrics === 'function'
        ? api.outboxMetrics({ produtoId }).catch(() => null)
        : Promise.resolve(null),
      typeof api.outboxList === 'function'
        ? api.outboxList({ status: 'dead_letter', produtoId, limit: 5, offset: 0 }).catch(() => ({ rows: [] }))
        : Promise.resolve({ rows: [] }),
    ]).then(([v, e, c, m, status, metrics, page]) => {
      if (!active) return;
      setVariants(v);
      setEquivalents(e);
      setChannels(c);
      setMedia(m);
      setMediaHasMore(m.length === 20);
      setDamStatus(status);
      setOutboxMetrics(metrics);
      setDeadLetters(Array.isArray(page?.rows) ? page.rows : []);
    }).catch((err) => { if (active) setError(errorText(err)); });
    return () => { active = false; };
  }, [api, produtoId, empresaId, canView, mediaPage]);

  useEffect(() => {
    if (!canEdit || !search.trim()) { setCandidates([]); return; }
    let active = true;
    const timer = setTimeout(() => {
      api.filter({ descricao: search.trim() }, undefined, 20).then((rows) => {
        if (active) setCandidates(rows.filter((row) => row.id !== produtoId && row.ativo !== false));
      }).catch((err) => { if (active) setError(errorText(err)); });
    }, 300);
    return () => { active = false; clearTimeout(timer); };
  }, [api, canEdit, produtoId, search]);

  const reload = async () => {
    const [v, e, c, m] = await Promise.all([
      api.variantes.list(produtoId), api.equivalentes.list(produtoId), api.canais.list(produtoId),
      api.midias.list(produtoId, { limit: 20, offset: mediaPage * 20 }),
    ]);
    setVariants(v); setEquivalents(e); setChannels(c); setMedia(m); setMediaHasMore(m.length === 20);
  };
  const run = async (action, success, { requireEdit = true } = {}) => {
    if ((requireEdit && !canEdit) || busy) return false;
    setBusy(true); setError(''); setNotice('');
    try { await action(); await reload(); setNotice(success); return true; }
    catch (err) { setError(errorText(err)); return false; }
    finally { setBusy(false); }
  };
  const saveVariant = () => run(async () => {
    const payload = { sku: variantDraft.sku.trim(), nome: variantDraft.nome.trim() || null };
    if (!payload.sku) throw new Error('SKU obrigatorio');
    if (variantEditing) await api.variantes.update(produtoId, variantEditing, payload);
    else await api.variantes.create(produtoId, payload);
    setVariantEditing(null); setVariantDraft({ sku: '', nome: '' });
  }, 'Variante salva');
  const saveChannel = (request) => {
    if (request?.error) {
      setError(errorText(request.error));
      return false;
    }
    return run(async () => {
      if (request.mode === 'update') await api.canais.update(produtoId, request.id, request.payload);
      else await api.canais.create(produtoId, request.payload);
    }, 'Rascunho de canal salvo');
  };
  const changeWorkflow = async (target) => {
    if (busy || !workflowActions.some((action) => action.target === target)) return;
    if (target === 'PUBLICADO') {
      if (media.some((row) => row.status === 'QUARENTENA')) {
        setError('Libere ou rejeite midias em quarentena antes de publicar');
        return;
      }
      if (!window.confirm('Publicar este produto nos canais autorizados?')) return;
    }
    setBusy(true); setError(''); setNotice('');
    try {
      const updated = await api.workflow(produtoId, target);
      if (updated?.workflow_status !== target) throw new Error('Estado do produto nao confirmado pelo ERP');
      onWorkflowChanged?.(updated.workflow_status);
      setNotice(`Produto: ${target}`);
    } catch (err) {
      setError(errorText(err));
      try {
        const current = await api.get(produtoId);
        if (current?.workflow_status) onWorkflowChanged?.(current.workflow_status);
      } catch {
        setError((message) => `${message}. Nao foi possivel atualizar o estado exibido; reabra o produto.`);
      }
    } finally { setBusy(false); }
  };

  const saveEquivalent = () => run(async () => {
    if (equivalentEditing) {
      await api.equivalentes.update(produtoId, equivalentEditing, {
        tipo: equivalentDraft.tipo,
        direcional: Boolean(equivalentDraft.direcional),
      });
    } else {
      if (!equivalentDraft.produto_equivalente_id) throw new Error('Selecione um produto do mesmo contexto');
      await api.equivalentes.create(produtoId, {
        produto_equivalente_id: equivalentDraft.produto_equivalente_id,
        tipo: equivalentDraft.tipo,
        direcional: Boolean(equivalentDraft.direcional),
        aprovado: false,
      });
    }
    setEquivalentEditing(null);
    setEquivalentDraft({ produto_equivalente_id: '', tipo: 'EQUIVALENTE', direcional: false });
    setSearch('');
  }, 'Relacao salva');
  const liberarMidia = (mediaId, action) => {
    if (!canApprove || busy) return;
    const labels = {
      scan: 'Varredura registrada',
      approve: 'Midia liberada internamente',
      reject: 'Conteudo rejeitado',
    };
    const confirmReject = action === 'reject'
      ? window.confirm('Rejeitar este conteudo em quarentena? A midia ficara inativa.')
      : true;
    if (!confirmReject) return;
    run(async () => {
      if (action === 'scan') {
        const result = await api.midiaScan(produtoId, mediaId);
        if (result?.status !== 'QUARENTENA') throw new Error('Varredura nao concluida');
      } else if (action === 'approve') {
        const result = await api.midiaApprove(produtoId, mediaId);
        if (result?.status !== 'APROVADO') throw new Error('Liberacao de midia nao concluida');
      } else if (action === 'reject') {
        const result = await api.midiaRejectContent(produtoId, mediaId);
        if (result?.status !== 'REJEITADO') throw new Error('Rejeicao de conteudo nao concluida');
      } else {
        throw new Error('Acao de midia invalida');
      }
    }, labels[action], { requireEdit: false });
  };
  const tornarPrincipal = (mediaId) => {
    if (!canEdit || busy) return;
    run(async () => {
      const result = await api.midiaSetPrincipal(produtoId, mediaId);
      if (result?.principal !== true || result?.status !== 'APROVADO') {
        throw new Error('Definicao de midia principal nao concluida');
      }
    }, 'Midia definida como principal');
  };
  const inativarMidia = (mediaId) => {
    if (!canEdit || busy) return;
    if (!window.confirm('Inativar esta midia? O arquivo historico permanece no Storage.')) return;
    run(async () => {
      const result = await api.midiaDeactivate(produtoId, mediaId);
      if (result?.ativo !== false && result?.status !== 'INATIVO') {
        throw new Error('Inativacao de midia nao concluida');
      }
    }, 'Midia inativada');
  };
  const baixarMidia = (mediaId) => {
    if (!canView || busy) return;
    run(async () => {
      const result = await api.midiaDownload(produtoId, mediaId);
      if (!result?.url || !result.expiresAt) throw new Error('Download nao confirmado pelo ERP');
      if (typeof window !== 'undefined' && typeof window.open === 'function') {
        window.open(result.url, '_blank', 'noopener,noreferrer');
      }
    }, 'Download autorizado', { requireEdit: false });
  };
  const reconciliarMidias = (kind) => {
    if (busy) return;
    if (kind === 'expired' && !canDeactivate) return;
    if (kind === 'infected' && !canApprove) return;
    const prompts = {
      expired: 'Rejeitar no tenant midias com reserva de upload vencida (ate 50)?',
      infected: 'Rejeitar no tenant midias em quarentena com varredura INFECTED (ate 50)?',
    };
    if (!window.confirm(prompts[kind])) return;
    run(async () => {
      const result = kind === 'expired'
        ? await api.midiaReconcileExpired({ limit: 50 })
        : await api.midiaReconcileInfected({ limit: 50 });
      if (!result || typeof result !== 'object'
        || !Number.isInteger(result.inspected)
        || !Number.isInteger(result.rejected)
        || !Number.isInteger(result.raced)) {
        throw new Error('Reconciliacao nao confirmada pelo ERP');
      }
    }, kind === 'expired' ? 'Reservas vencidas reconciliadas' : 'Midias infectadas rejeitadas', { requireEdit: false });
  };
  const upload = async (event) => {
    const file = event.target.files?.[0];
    if (!file || !canEdit || !groupId || !empresaId || busy) return;
    setBusy(true); setError(''); setNotice(''); setProgress(0);
    try {
      const payload = prepareProdutoMediaFile(file, { groupId, empresaId, produtoId });
      const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
      payload.sha256 = [...new Uint8Array(digest)].map((value) => value.toString(16).padStart(2, '0')).join('');
      const reserved = await api.midiaReserve(produtoId, payload);
      if (!reserved?.url || !reserved.mediaId || !reserved.attemptId) throw new Error('Reserva incompleta');
      await uploadSigned(reserved.url, file, reserved.requiredHeaders, setProgress, (cancel) => { cancelUpload.current = cancel; });
      cancelUpload.current = null;
      const confirmed = await api.midiaConfirm(produtoId, reserved.mediaId, reserved.attemptId);
      if (confirmed?.status !== 'QUARENTENA') throw new Error('Confirmacao de midia nao concluida');
      await reload();
      setNotice('Arquivo confirmado em quarentena');
    } catch (err) {
      setError(errorText(err));
    } finally {
      cancelUpload.current = null; setProgress(null); setBusy(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  if (!canView || !produtoId || !empresaId) return null;
  const damReadiness = damStatus
    ? [
      damStatus.storageConfigured ? 'Storage configurado' : 'Storage desligado (opt-in)',
      damStatus.malwareScannerConfigured ? 'Scanner opt-in ativo' : 'Scanner desligado (padrao)',
      damStatus.frontendHttp ? 'Produto HTTP ativo' : 'Produto HTTP desligado',
    ].join(' · ')
    : null;
  return <div className="w-full space-y-5 border-t pt-5" data-permission="Cadastros.Produto.visualizar">
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {notice && <p role="status" className="text-sm text-green-700">{notice}</p>}
    {damReadiness && <p role="status" className="text-xs text-muted-foreground" data-action="produto-dam-readiness">{damReadiness}</p>}
    <section className="space-y-2" data-permission="Cadastros.Produto.visualizar">
      <h3 className="text-sm font-semibold">Fluxo do produto</h3>
      <p className="text-sm">{workflowStatus || 'Estado indisponivel'}</p>
      <div className="flex flex-wrap gap-2">
        {workflowActions.map((action) => <Button key={action.target} type="button" variant="outline"
          onClick={() => changeWorkflow(action.target)} disabled={busy}
          data-action={`produto-workflow-${action.target.toLowerCase()}`} data-sensitive>{action.label}</Button>)}
      </div>
    </section>
    <section className="space-y-2" data-permission="Cadastros.Produto.visualizar" data-section="produto-outbox">
      <h3 className="text-sm font-semibold">Outbox de publicacao</h3>
      <p className="text-sm text-muted-foreground">Observabilidade local; sem envio a canal externo neste checkpoint.</p>
      {outboxMetrics?.byStatus ? (
        <p className="text-sm" data-testid="produto-outbox-metrics">
          pending {outboxMetrics.byStatus.pending ?? 0} · processing {outboxMetrics.byStatus.processing ?? 0} ·
          retry {outboxMetrics.byStatus.retry ?? 0} · dead_letter {outboxMetrics.byStatus.dead_letter ?? 0} ·
          published {outboxMetrics.byStatus.published ?? 0}
        </p>
      ) : <p className="text-sm text-muted-foreground">Metricas indisponiveis</p>}
      {deadLetters.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum dead-letter deste produto</p> : (
        <ul className="space-y-1 text-sm">
          {deadLetters.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center gap-2 border-b py-1">
              <span className="min-w-0 flex-1 break-all">{row.errorMessage || 'sem erro'}</span>
              {canReprocess && (
                <Button type="button" variant="outline" size="sm" disabled={busy}
                  data-action="produto-outbox-reprocess" data-permission="Cadastros.Produto.reprocessar"
                  onClick={() => run(
                    async () => {
                      await api.outboxReprocess(row.id, 'ui_operator_retry');
                      await refreshOutbox();
                    },
                    'Dead-letter reprocessado',
                  )}>Reprocessar</Button>
              )}
              {canDiscard && (
                <Button type="button" variant="outline" size="sm" disabled={busy}
                  data-action="produto-outbox-discard" data-permission="Cadastros.Produto.descartar"
                  onClick={() => run(
                    async () => {
                      await api.outboxDiscard(row.id, 'ui_operator_discard');
                      await refreshOutbox();
                    },
                    'Dead-letter descartado',
                  )}>Descartar</Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
    <section className="space-y-2">
      <h3 className="text-sm font-semibold">Variantes</h3>
      {variants.map((row) => <div key={row.id} className="flex items-center gap-2 border-b py-1 text-sm">
        <span className="flex-1 truncate">{row.sku} {row.nome ? `· ${row.nome}` : ''}</span>
        {canEdit && <><Button type="button" variant="ghost" size="icon" title="Editar variante" disabled={busy}
          onClick={() => { setVariantEditing(row.id); setVariantDraft({ sku: row.sku, nome: row.nome || '' }); }}><Save className="h-4 w-4" /></Button>
          <Button type="button" variant="ghost" size="icon" title="Inativar variante" disabled={busy}
            onClick={() => run(() => api.variantes.deactivate(produtoId, row.id), 'Variante inativada')}><Trash2 className="h-4 w-4" /></Button></>}
      </div>)}
      {canEdit && <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <Input aria-label="SKU da variante" value={variantDraft.sku} onChange={(e) => setVariantDraft((v) => ({ ...v, sku: e.target.value }))} />
        <Input aria-label="Nome da variante" value={variantDraft.nome} onChange={(e) => setVariantDraft((v) => ({ ...v, nome: e.target.value }))} />
        <Button type="button" onClick={saveVariant} disabled={busy || !variantDraft.sku.trim()} title={variantEditing ? 'Salvar variante' : 'Criar variante'}>
          {variantEditing ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}</Button>
      </div>}
    </section>
    <section className="space-y-2">
      <h3 className="text-sm font-semibold">Equivalentes e substitutos</h3>
      {equivalents.map((row) => {
        const approveAction = getProdutoEquivalentApproveAction(row, { canApprove });
        return <div key={row.id} className="flex flex-wrap items-center gap-2 border-b py-1 text-sm">
        <span className="min-w-0 flex-1 truncate">{row.produto_equivalente_id} · {row.tipo}{row.direcional ? ' · direcional' : ''} · {row.aprovado ? 'aprovado' : 'pendente'}</span>
        {approveAction && <Button type="button" variant="outline" size="sm" disabled={busy}
          data-action="produto-equivalente-aprovar"
          data-permission="Cadastros.Produto.aprovar-conteudo"
          data-sensitive
          onClick={() => run(async () => {
            const result = await api.equivalentes.update(produtoId, row.id, { aprovado: true });
            if (result?.aprovado !== true) throw new Error('Aprovacao da relacao nao concluida');
          }, 'Relacao aprovada', { requireEdit: false })}>{approveAction.label}</Button>}
        {canEdit && <><Button type="button" variant="ghost" size="icon" title="Editar relacao" disabled={busy}
          onClick={() => {
            setEquivalentEditing(row.id);
            setEquivalentDraft({
              produto_equivalente_id: row.produto_equivalente_id,
              tipo: row.tipo,
              direcional: Boolean(row.direcional),
            });
          }}><Save className="h-4 w-4" /></Button>
          <Button type="button" variant="ghost" size="icon" title="Inativar relacao" disabled={busy}
            onClick={() => run(() => api.equivalentes.deactivate(produtoId, row.id), 'Relacao inativada')}><Trash2 className="h-4 w-4" /></Button></>}
      </div>;
      })}
      {canEdit && <div className="space-y-2">
        {!equivalentEditing && <><Input aria-label="Buscar produto equivalente" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Select value={equivalentDraft.produto_equivalente_id} onValueChange={(id) => setEquivalentDraft((v) => ({ ...v, produto_equivalente_id: id }))}>
            <SelectTrigger><SelectValue placeholder="Selecione um produto" /></SelectTrigger>
            <SelectContent>{candidates.map((row) => <SelectItem key={row.id} value={row.id}>{row.codigo} · {row.descricao}</SelectItem>)}</SelectContent>
          </Select></>}
        <div className="flex flex-wrap gap-2">
          <Select value={equivalentDraft.tipo} onValueChange={(tipo) => setEquivalentDraft((v) => ({ ...v, tipo }))}>
            <SelectTrigger className="max-w-52"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="EQUIVALENTE">Equivalente</SelectItem><SelectItem value="SUBSTITUTO">Substituto</SelectItem></SelectContent>
          </Select>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={Boolean(equivalentDraft.direcional)}
              data-action="produto-equivalente-direcional"
              onChange={(e) => setEquivalentDraft((v) => ({ ...v, direcional: e.target.checked }))} />
            Direcional
          </label>
          <Button type="button" onClick={saveEquivalent} disabled={busy || (!equivalentEditing && !equivalentDraft.produto_equivalente_id)} title="Salvar relacao"><Save className="h-4 w-4" /></Button>
        </div>
      </div>}
    </section>
    <ProdutoCanalRascunhoSection
      channels={channels}
      canEdit={canEdit}
      busy={busy}
      onSave={saveChannel}
      onDeactivate={(id) => run(() => api.canais.deactivate(produtoId, id), 'Rascunho de canal inativado')}
    />
    <ProdutoDamMidiaSection
      media={media}
      mediaPage={mediaPage}
      mediaHasMore={mediaHasMore}
      canView={canView}
      canEdit={canEdit}
      canApprove={canApprove}
      canDeactivate={canDeactivate}
      busy={busy}
      progress={progress}
      fileInputRef={fileInput}
      onReconcileExpired={() => reconciliarMidias('expired')}
      onReconcileInfected={() => reconciliarMidias('infected')}
      onLiberar={liberarMidia}
      onDownload={baixarMidia}
      onPrincipal={tornarPrincipal}
      onDeactivate={inativarMidia}
      onPageChange={setMediaPage}
      onUpload={upload}
      onCancelUpload={() => cancelUpload.current?.()}
    />
  </div>;
}
