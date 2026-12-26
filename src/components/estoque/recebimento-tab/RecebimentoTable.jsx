import React from 'react';
import { Search, Eye, PackageCheck } from 'lucide-react';

const spDateFmt = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' });

export function formatarDataRecebimento(valor) {
  if (!valor) return '—';
  const txt = String(valor).trim();
  const civil = txt.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (civil) return `${civil[3]}/${civil[2]}/${civil[1]}`;
  const dt = new Date(txt);
  if (Number.isNaN(dt.getTime())) return '—';
  return spDateFmt.format(dt);
}

export default function RecebimentoTable({
  searchTerm = '',
  setSearchTerm,
  filteredRecebimentos = [],
  statusColors = {},
  setViewingRecebimento,
}) {
  const lista = Array.isArray(filteredRecebimentos) ? filteredRecebimentos : [];

  return (
    <>
      <div className="relative flex-1 max-w-md mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
        <input
          type="text"
          data-testid="input-busca-recebimento"
          placeholder="Buscar por nº recebimento, fornecedor, NF, responsável, produto, status..."
          value={searchTerm}
          onChange={(e) => setSearchTerm?.(e.target.value)}
          className="w-full rounded-md border border-slate-300 bg-white pl-10 pr-3 py-2 text-sm"
        />
      </div>

      <section className="rounded-lg border bg-white shadow-md w-full">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left border-b">
                <th className="p-3">Nº Recebimento</th>
                <th className="p-3">Data</th>
                <th className="p-3">Fornecedor</th>
                <th className="p-3">NF</th>
                <th className="p-3">Itens</th>
                <th className="p-3">Responsável</th>
                <th className="p-3">Status</th>
                <th className="p-3">Ações</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((rec) => (
                <tr key={rec.id} data-testid={`recebimento-row-${rec.id}`} className="border-b hover:bg-slate-50">
                  <td className="p-3 font-medium font-mono text-sm">{rec.numero_recebimento || '—'}</td>
                  <td className="p-3">{formatarDataRecebimento(rec.data_recebimento)}</td>
                  <td className="p-3">{rec.fornecedor || '—'}</td>
                  <td className="p-3 font-mono text-sm">{rec.numero_nf || '-'}</td>
                  <td className="p-3">{Array.isArray(rec.itens) ? rec.itens.length : 0}</td>
                  <td className="p-3">{rec.responsavel_recebimento || '-'}</td>
                  <td className="p-3">
                    <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${statusColors[rec.status] || 'bg-slate-100'}`}>
                      {rec.status || '—'}
                    </span>
                  </td>
                  <td className="p-3">
                    <button
                      type="button"
                      data-testid={`btn-ver-recebimento-${rec.id}`}
                      onClick={() => setViewingRecebimento?.(rec)}
                      className="inline-flex items-center rounded p-1.5 hover:bg-slate-100"
                      title="Visualizar Recebimento"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {lista.length === 0 && (
          <div className="text-center py-12">
            <PackageCheck className="w-16 h-16 mx-auto mb-4 opacity-30 text-slate-400" />
            <p className="text-slate-500">Nenhum recebimento registrado</p>
          </div>
        )}
      </section>
    </>
  );
}
