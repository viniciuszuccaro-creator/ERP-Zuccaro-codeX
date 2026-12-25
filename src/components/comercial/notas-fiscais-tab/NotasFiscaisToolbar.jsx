import React from 'react';
import { Search, Plus } from 'lucide-react';
import usePermissions from '@/components/lib/usePermissions';

const CONTROL_CLS = 'rounded-md border border-slate-300 bg-white px-3 py-2 text-sm';

/**
 * Toolbar de filtros e criação de NF-e.
 * Fail-closed: enquanto permissões carregam ou sem permissão de criação Fiscal, Nova NF-e fica desabilitado.
 */
export default function NotasFiscaisToolbar({
  searchTerm = '',
  setSearchTerm,
  statusFilter = 'todas',
  setStatusFilter,
  tipoFilter = 'todas',
  setTipoFilter,
  onCreateNFe,
  podeCriar: podeCriarProp,
}) {
  const { hasPermission, canCreate, isLoading } = usePermissions();
  const podeCriarHook =
    !isLoading &&
    Boolean(
      hasPermission('Fiscal', 'nfe', 'criar') ||
        hasPermission('Fiscal', 'NotaFiscal', 'criar') ||
        canCreate('Fiscal', 'nfe')
    );
  const podeCriar = podeCriarProp !== undefined ? Boolean(podeCriarProp) : podeCriarHook;

  return (
    <section className="rounded-lg bg-white shadow-md p-6">
      <div className="flex flex-wrap gap-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input
            type="text"
            data-testid="input-nf-busca"
            placeholder="Buscar por cliente, número, série, chave, CPF/CNPJ, tipo, pedido..."
            value={searchTerm}
            onChange={(e) => setSearchTerm?.(e.target.value)}
            className={`${CONTROL_CLS} w-full pl-10`}
          />
        </div>

        <select
          data-testid="select-nf-status"
          value={statusFilter}
          onChange={(e) => setStatusFilter?.(e.target.value)}
          className={`${CONTROL_CLS} w-48`}
        >
          <option value="todas">Todos os Status</option>
          <option value="Autorizada">Autorizada</option>
          <option value="Cancelada">Cancelada</option>
          <option value="Denegada">Denegada</option>
          <option value="Pendente">Pendente</option>
          <option value="Erro">Erro</option>
        </select>

        <select
          data-testid="select-nf-tipo"
          value={tipoFilter}
          onChange={(e) => setTipoFilter?.(e.target.value)}
          className={`${CONTROL_CLS} w-48`}
        >
          <option value="todas">Todos os Tipos</option>
          <option value="NF-e (Saída)">NF-e (Saída)</option>
          <option value="NF-e (Entrada)">NF-e (Entrada)</option>
          <option value="NFS-e">NFS-e</option>
          <option value="CT-e">CT-e</option>
        </select>

        {onCreateNFe && (
          <button
            type="button"
            data-testid="btn-nova-nfe"
            disabled={!podeCriar}
            onClick={podeCriar ? onCreateNFe : undefined}
            className="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4 mr-2" /> Nova NF-e
          </button>
        )}
      </div>
    </section>
  );
}
