import React, { useEffect, useState } from 'react';
import { HardHat, Plus, Pencil, RefreshCw, Search, Building2, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  listClienteObrasHttp,
  getClienteObraHttp,
  createClienteObraHttp,
  updateClienteObraHttp,
  linkObraEmpresaHttp,
  unlinkObraEmpresaHttp,
  restoreObraEmpresaHttp,
} from '@/api/obraHttp';
import {
  OBRA_STATUS,
  OBRA_USOS,
  buildObraCreatePayload,
  buildObraUpdatePayload,
} from './obraHttpPolicy';

/**
 * Painel de gestão HTTP de Obras no contexto do Cliente (contrato PR #666).
 * Pronto para acoplamento na Central do Cliente 360 após revisão/integração da PR #651.
 * Fail-closed: ações de criar, editar e vincular empresa exigem permissões explícitas.
 */
export default function ObraClienteHttpPanel({
  clienteId,
  groupId = '',
  empresaId = '',
  userId = '',
  locaisCliente = [],
  empresasDisponiveis = [],
  operacional = false,
  canCreate = false,
  canEdit = false,
  canLinkEmpresa = false,
  onChanged,
}) {
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const limit = 20;
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, hasMore: false });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [mode, setMode] = useState(null); // null | 'create' | 'edit'
  const [editingObra, setEditingObra] = useState(null);
  const [nome, setNome] = useState('');
  const [status, setStatus] = useState('ATIVA');
  const [observacao, setObservacao] = useState('');
  const [selectedLocalId, setSelectedLocalId] = useState('');
  const [selectedUso, setSelectedUso] = useState('FISICO');

  const contextKey = `${userId}|${groupId}|${empresaId}|${clienteId}|${operacional}`;

  const loadList = async (signal) => {
    if (!clienteId) {
      setRows([]);
      setMeta({ total: 0, hasMore: false });
      return;
    }
    setLoading(true);
    setError('');
    try {
      const page = await listClienteObrasHttp(
        clienteId,
        { search, limit, offset, operacional, signal },
      );
      setRows(page.data);
      setMeta(page.meta);
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setError(err?.message || 'Erro ao carregar obras do cliente.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setOffset(0);
    setMode(null);
    setEditingObra(null);
  }, [contextKey]);

  useEffect(() => {
    const controller = new AbortController();
    loadList(controller.signal);
    return () => controller.abort();
  }, [contextKey, search, offset]);

  const openCreate = () => {
    if (!canCreate) return;
    setMode('create');
    setEditingObra(null);
    setNome('');
    setStatus('ATIVA');
    setObservacao('');
    setSelectedLocalId(locaisCliente[0]?.id || '');
    setSelectedUso('FISICO');
    setError('');
  };

  const openEdit = (obra) => {
    if (!canEdit) return;
    setMode('edit');
    setEditingObra(obra);
    setNome(obra.nome || '');
    setStatus(obra.status || 'ATIVA');
    setObservacao(obra.observacao || '');
    setError('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving || !clienteId) return;
    setSaving(true);
    setError('');
    try {
      let savedId = null;
      if (mode === 'create') {
        if (!canCreate) throw new Error('Sem permissão para criar obra.');
        const payload = buildObraCreatePayload({
          nome,
          observacao,
          locais: [
            {
              cliente_local_id: selectedLocalId,
              uso_na_obra: selectedUso,
              principal: true,
            },
          ],
        });
        const created = await createClienteObraHttp(clienteId, payload);
        savedId = created.id;
      } else if (mode === 'edit' && editingObra?.id) {
        if (!canEdit) throw new Error('Sem permissão para editar obra.');
        const payload = buildObraUpdatePayload(editingObra, { nome, status, observacao });
        const updated = await updateClienteObraHttp(clienteId, editingObra.id, payload);
        savedId = updated.id;
      }

      if (savedId) {
        const reread = await getClienteObraHttp(clienteId, savedId);
        onChanged?.(reread);
      }
      setMode(null);
      setEditingObra(null);
      await loadList();
    } catch (err) {
      setError(err?.message || 'Erro ao salvar obra.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleEmpresa = async (obra, targetEmpresaId, linked) => {
    if (!canLinkEmpresa || saving || !clienteId) return;
    setSaving(true);
    setError('');
    try {
      const hasInactiveLink = (obra.empresas || []).some(
        (e) => e.empresa_id === targetEmpresaId && e.ativo === false,
      );
      if (linked) {
        await unlinkObraEmpresaHttp(clienteId, obra.id, targetEmpresaId);
      } else if (hasInactiveLink) {
        await restoreObraEmpresaHttp(clienteId, obra.id, targetEmpresaId);
      } else {
        await linkObraEmpresaHttp(clienteId, obra.id, targetEmpresaId);
      }
      let reread = null;
      try {
        reread = await getClienteObraHttp(clienteId, obra.id);
      } catch (rereadErr) {
        if (!(linked && rereadErr?.status === 404)) throw rereadErr;
      }
      onChanged?.(reread);
      await loadList();
    } catch (err) {
      setError(err?.message || 'Erro ao atualizar vínculo de empresa da obra.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full space-y-3 rounded-lg border border-slate-200 bg-white p-4" data-testid="obra-cliente-http-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <HardHat className="h-4 w-4 text-slate-600" />
          <h3 className="text-sm font-semibold text-slate-900">Obras do Cliente</h3>
          <Badge variant="outline" className="font-mono text-xs">{meta.total ?? rows.length}</Badge>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <Input
              aria-label="Buscar obra por nome ou código"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setOffset(0); }}
              placeholder="Buscar obra por nome ou código..."
              className="h-8 w-56 pl-8 text-xs"
              data-action="Cadastros.Obra.buscar"
            />
          </div>
          <Button type="button" size="sm" variant="outline" onClick={() => loadList()} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </Button>
          {canCreate && (
            <Button type="button" size="sm" onClick={openCreate} data-action="Cadastros.Obra.criar">
              <Plus className="mr-1 h-3.5 w-3.5" />
              Nova Obra
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      {mode && (
        <form onSubmit={handleSave} className="space-y-3 rounded-md border border-slate-200 bg-slate-50 p-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Nome da Obra *</label>
              <Input aria-label="Nome da Obra" value={nome} onChange={(e) => setNome(e.target.value)} required maxLength={160} className="h-8 bg-white text-xs" />
            </div>
            {mode === 'edit' && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Status</label>
                <select
                  aria-label="Status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs"
                >
                  {OBRA_STATUS.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {mode === 'create' && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Endereço Principal (cliente_locais) *</label>
                <select
                  aria-label="Endereço Principal (cliente_locais)"
                  value={selectedLocalId}
                  onChange={(e) => setSelectedLocalId(e.target.value)}
                  required
                  className="h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs"
                >
                  <option value="">Selecione um endereço persistido...</option>
                  {locaisCliente.map((local) => (
                    <option key={local.id} value={local.id}>
                      {local.nome_local || local.nome || local.logradouro || local.id} — {local.cidade}/{local.uf}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Uso na Obra *</label>
                <select
                  aria-label="Uso na Obra"
                  value={selectedUso}
                  onChange={(e) => setSelectedUso(e.target.value)}
                  className="h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs"
                >
                  {OBRA_USOS.map((uso) => (
                    <option key={uso} value={uso}>{uso}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Observação</label>
            <Input aria-label="Observação" value={observacao} onChange={(e) => setObservacao(e.target.value)} maxLength={500} className="h-8 bg-white text-xs" />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => setMode(null)} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? 'Salvando...' : 'Salvar Obra'}
            </Button>
          </div>
        </form>
      )}

      <div className="divide-y divide-slate-100">
        {rows.length === 0 && !loading && (
          <p role="status" className="py-4 text-center text-xs text-slate-500">Nenhuma obra encontrada para este cliente.</p>
        )}
        {rows.map((obra) => {
          const principalLocal = (obra.locais || []).find((l) => l.principal && l.ativo !== false);
          const linkedEmpresaIds = new Set(
            (obra.empresas || []).filter((e) => e.ativo !== false).map((e) => e.empresa_id),
          );
          return (
            <div key={obra.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-slate-500">{obra.codigo}</span>
                  <span className="font-medium text-slate-900">{obra.nome}</span>
                  <Badge variant="outline">{obra.status}</Badge>
                </div>
                {principalLocal && (
                  <div className="flex items-center gap-1 text-slate-500">
                    <MapPin className="h-3 w-3" />
                    <span>
                      {principalLocal.nome_local || principalLocal.cliente_local_id} ({principalLocal.uso_na_obra})
                      {principalLocal.cidade ? ` · ${principalLocal.cidade}/${principalLocal.uf}` : ''}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {canLinkEmpresa && empresasDisponiveis.map((emp) => {
                  const linked = linkedEmpresaIds.has(emp.id);
                  return (
                    <Button
                      key={emp.id}
                      type="button"
                      size="sm"
                      variant={linked ? 'default' : 'outline'}
                      className="h-7 px-2 text-[11px]"
                      disabled={saving}
                      onClick={() => handleToggleEmpresa(obra, emp.id, linked)}
                    >
                      <Building2 className="mr-1 h-3 w-3" />
                      {emp.nome_fantasia || emp.razao_social || emp.nome || emp.sigla || emp.id.slice(0, 6)}
                    </Button>
                  );
                })}
                {canEdit && (
                  <Button type="button" size="sm" variant="outline" className="h-7 px-2 text-[11px]" onClick={() => openEdit(obra)}>
                    <Pencil className="mr-1 h-3 w-3" />
                    Editar
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {(offset > 0 || meta.hasMore) && (
        <div className="flex items-center justify-between pt-2 text-xs">
          <Button type="button" size="sm" variant="outline" disabled={offset === 0 || loading} onClick={() => setOffset(Math.max(0, offset - limit))}>
            Anterior
          </Button>
          <span className="text-slate-500">Exibindo {offset + 1}–{offset + rows.length} de {meta.total}</span>
          <Button type="button" size="sm" variant="outline" disabled={!meta.hasMore || loading} onClick={() => setOffset(offset + limit)}>
            Próxima
          </Button>
        </div>
      )}
    </div>
  );
}
