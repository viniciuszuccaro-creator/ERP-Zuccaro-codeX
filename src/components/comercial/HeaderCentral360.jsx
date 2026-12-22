// Cabeçalho da Central de Vendas 360 (recuperado do Base44: HeaderCentral360.jsx).
// Reutiliza CENTRAL_VENDAS360_SITUACOES / CENTRAL_VENDAS360_DEFAULT_SITUACAO de centralVendas360Layout,
// aplica tema azul-claro, RBAC fail-closed (podeCriar), foco por teclado e nunca exibe 0 para contador nulo.
import React from 'react';
import { AlertTriangle, Building2, Filter, List, Plus, Search, ShoppingCart } from 'lucide-react';
import {
  CENTRAL_VENDAS360_DEFAULT_SITUACAO,
  CENTRAL_VENDAS360_SITUACOES,
} from './centralVendas360Layout';

function formatarQtd(valor) {
  if (valor === null || valor === undefined || !Number.isFinite(Number(valor))) return '—';
  return String(Number(valor));
}

function FiltroSelect({ id, label, valor = 'todos', opcoes = [], onChange }) {
  return (
    <label htmlFor={id} className="inline-flex items-center gap-1 text-[11px] text-slate-600">
      {label}
      <select
        id={id}
        data-testid={id}
        value={valor}
        onChange={(evento) => onChange?.(evento.target.value)}
        className="rounded border border-sky-200 bg-white px-1.5 py-1 text-[11px] text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
      >
        <option value="todos">Todos</option>
        {(Array.isArray(opcoes) ? opcoes : []).map((opcao) => (
          <option key={opcao} value={opcao}>{opcao}</option>
        ))}
      </select>
    </label>
  );
}

export default function HeaderCentral360({
  empresa = null,
  grupo = null,
  busca = '',
  setBusca,
  situacaoAtiva = CENTRAL_VENDAS360_DEFAULT_SITUACAO,
  setSituacaoAtiva,
  contadores = {},
  onNovo,
  modo = 'central',
  setModo,
  filtros = {},
  onFiltro,
  onLimparFiltros,
  opcoes = {},
  alertas = [],
  podeCriar = false,
  faixaCompacta = null,
}) {
  const nomeEmpresa = empresa?.nome_fantasia || empresa?.razao_social || empresa?.nome;
  const nomeGrupo = grupo?.nome_do_grupo || grupo?.nome;
  const contexto = nomeEmpresa || nomeGrupo || 'Grupo não selecionado';
  const temFiltroAtivo = ['vendedor', 'cidade', 'origem'].some(
    (campo) => filtros?.[campo] && filtros[campo] !== 'todos'
  );

  return (
    <header
      data-testid="header-central-360"
      className="w-full rounded-lg border border-sky-200 bg-white overflow-hidden"
    >
      <div className="flex flex-wrap items-center gap-2 px-3 py-2 border-b border-sky-100 bg-sky-50/40">
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-sky-600 text-white shrink-0">
          <ShoppingCart className="w-4 h-4" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-bold text-slate-900 leading-tight">Central de Vendas 360°</h2>
          <span data-testid="header-360-contexto" className="inline-flex items-center gap-1 text-[11px] text-slate-600">
            <Building2 className="w-3 h-3" aria-hidden /> {contexto}
          </span>
        </div>

        <div className="relative flex-1 min-w-[220px] max-w-xl mx-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" aria-hidden />
          <input
            type="search"
            aria-label="Buscar na Central 360"
            data-testid="header-360-busca"
            value={busca}
            onChange={(e) => setBusca?.(e.target.value)}
            placeholder="Nº, CPF/CNPJ, cliente, telefone, vendedor, cidade ou produto"
            className="w-full rounded-md border border-sky-200 bg-white pl-8 pr-2 py-1.5 text-xs text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          />
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            data-testid="header-360-modo-lista"
            aria-pressed={modo === 'lista'}
            onClick={() => setModo?.(modo === 'lista' ? 'central' : 'lista')}
            className={`inline-flex items-center gap-1 rounded-md border px-2 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              modo === 'lista'
                ? 'border-sky-600 bg-sky-50 text-sky-800'
                : 'border-sky-200 bg-white text-slate-700 hover:bg-sky-50'
            }`}
            title="Lista completa de pedidos"
          >
            <List className="w-3.5 h-3.5" aria-hidden /> Lista completa
          </button>
          {podeCriar && (
            <button
              type="button"
              data-testid="header-360-novo"
              onClick={onNovo}
              className="inline-flex items-center gap-1 rounded-md bg-sky-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden /> Nova negociação
            </button>
          )}
        </div>
      </div>

      {faixaCompacta}

      <div
        role="tablist"
        aria-label="Situações da Central 360"
        className="flex items-center gap-1 px-3 py-1.5 border-b border-sky-100 overflow-x-auto"
      >
        {CENTRAL_VENDAS360_SITUACOES.map((situacao) => {
          const ativo = situacaoAtiva === situacao.id;
          const quantidade = contadores?.[situacao.id];
          return (
            <button
              key={situacao.id}
              type="button"
              role="tab"
              aria-selected={ativo}
              data-situacao-id={situacao.id}
              onClick={() => setSituacaoAtiva?.(situacao.id)}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                ativo
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-700 hover:bg-sky-50 hover:text-sky-900'
              }`}
            >
              <span>{situacao.label}</span>
              <span
                className={`rounded-full px-1.5 text-[10px] font-bold ${
                  ativo ? 'bg-sky-500 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {formatarQtd(quantidade)}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2 px-3 py-1.5 bg-slate-50/70">
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
          <Filter className="w-3 h-3" aria-hidden /> Filtros:
        </span>
        <FiltroSelect
          id="filtro-360-vendedor"
          label="Vendedor"
          valor={filtros?.vendedor || 'todos'}
          opcoes={opcoes?.vendedores}
          onChange={(v) => onFiltro?.('vendedor', v)}
        />
        <FiltroSelect
          id="filtro-360-cidade"
          label="Cidade"
          valor={filtros?.cidade || 'todos'}
          opcoes={opcoes?.cidades}
          onChange={(v) => onFiltro?.('cidade', v)}
        />
        <FiltroSelect
          id="filtro-360-origem"
          label="Origem"
          valor={filtros?.origem || 'todos'}
          opcoes={opcoes?.origens}
          onChange={(v) => onFiltro?.('origem', v)}
        />
        {temFiltroAtivo && (
          <button
            type="button"
            data-testid="header-360-limpar-filtros"
            onClick={onLimparFiltros}
            className="text-[11px] font-medium text-sky-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            Limpar filtros
          </button>
        )}
        {Array.isArray(alertas) && alertas.length > 0 && (
          <span
            role="status"
            data-testid="header-360-alertas"
            className="ml-auto inline-flex items-center gap-1 text-[11px] font-medium text-amber-800"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" aria-hidden />
            {alertas[0]}
          </span>
        )}
      </div>
    </header>
  );
}
