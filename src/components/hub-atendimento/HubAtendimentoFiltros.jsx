// Barra de filtros de conversas do Hub de Atendimento (recuperado do Base44: HubAtendimentoFiltros.jsx).
// Fail-closed em RBAC e contexto canônico (grupo/empresa).
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Search, RefreshCw } from 'lucide-react';

/**
 * Barra de filtros para conversas do Hub de Atendimento.
 *
 * @param {object} [props]
 * @param {boolean} [props.permitido=false]
 * @param {object|null} [props.empresaAtual]
 * @param {object|null} [props.grupoAtual]
 * @param {string} [props.buscaTexto='']
 * @param {(valor: string) => void} [props.setBuscaTexto]
 * @param {string} [props.filtroStatus='Todas']
 * @param {(valor: string) => void} [props.setFiltroStatus]
 * @param {string} [props.filtroCanal='Todos']
 * @param {(valor: string) => void} [props.setFiltroCanal]
 * @param {string} [props.filtroPrioridade='Todas']
 * @param {(valor: string) => void} [props.setFiltroPrioridade]
 * @param {() => void} [props.onRefresh]
 * @param {boolean} [props.carregando=false]
 */
export default function HubAtendimentoFiltros({
  permitido = false,
  empresaAtual = null,
  grupoAtual = null,
  buscaTexto = '',
  setBuscaTexto,
  filtroStatus = 'Todas',
  setFiltroStatus,
  filtroCanal = 'Todos',
  setFiltroCanal,
  filtroPrioridade = 'Todas',
  setFiltroPrioridade,
  onRefresh,
  carregando = false,
}) {
  if (permitido !== true) {
    return (
      <Card data-testid="hub-filtros-bloqueado" className="border-amber-200 bg-amber-50">
        <CardContent className="p-3 text-xs text-amber-800" role="status">
          Acesso restrito aos filtros do Hub de Atendimento.
        </CardContent>
      </Card>
    );
  }

  if (!empresaAtual?.id || !grupoAtual?.id) {
    return (
      <Card data-testid="hub-filtros-contexto-incompleto" className="border-amber-200 bg-amber-50">
        <CardContent className="p-3 text-xs text-amber-800" role="status">
          Selecione grupo e empresa vigentes para filtrar conversas.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="hub-atendimento-filtros" className="border-sky-200">
      <CardContent className="p-3 lg:p-4">
        <div className="flex flex-wrap items-center gap-2 lg:gap-3">
          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              aria-label="Buscar cliente ou assunto"
              data-testid="hub-filtro-busca"
              placeholder="Buscar cliente, assunto..."
              value={buscaTexto}
              onChange={(e) => typeof setBuscaTexto === 'function' && setBuscaTexto(e.target.value)}
              className="flex h-9 w-full rounded-md border border-sky-200 bg-white px-3 py-1 pl-9 text-sm text-slate-800 shadow-sm transition-colors placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            />
          </div>

          <select
            aria-label="Filtrar por status"
            data-testid="hub-filtro-status"
            value={filtroStatus}
            onChange={(e) => typeof setFiltroStatus === 'function' && setFiltroStatus(e.target.value)}
            className="rounded-md border border-sky-200 bg-white px-3 py-2 text-sm text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <option value="Todas">Todos Status</option>
            <option value="Em Progresso">Em Progresso</option>
            <option value="Aguardando">Aguardando</option>
            <option value="Não Atribuída">Não Atribuída</option>
            <option value="Resolvida">Resolvidas</option>
          </select>

          <select
            aria-label="Filtrar por canal"
            data-testid="hub-filtro-canal"
            value={filtroCanal}
            onChange={(e) => typeof setFiltroCanal === 'function' && setFiltroCanal(e.target.value)}
            className="rounded-md border border-sky-200 bg-white px-3 py-2 text-sm text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <option value="Todos">Todos Canais</option>
            <option value="WhatsApp">WhatsApp</option>
            <option value="Instagram">Instagram</option>
            <option value="Facebook">Facebook</option>
            <option value="Telegram">Telegram</option>
            <option value="Email">Email</option>
            <option value="WebChat">WebChat</option>
            <option value="Portal">Portal</option>
            <option value="SMS">SMS</option>
          </select>

          <select
            aria-label="Filtrar por prioridade"
            data-testid="hub-filtro-prioridade"
            value={filtroPrioridade}
            onChange={(e) =>
              typeof setFiltroPrioridade === 'function' && setFiltroPrioridade(e.target.value)
            }
            className="rounded-md border border-sky-200 bg-white px-3 py-2 text-sm text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <option value="Todas">Todas Prioridades</option>
            <option value="Urgente">Urgente</option>
            <option value="Alta">Alta</option>
            <option value="Normal">Normal</option>
            <option value="Baixa">Baixa</option>
          </select>

          <button
            type="button"
            data-testid="hub-filtro-refresh"
            aria-label="Atualizar conversas"
            title="Atualizar"
            disabled={carregando || typeof onRefresh !== 'function'}
            onClick={() => typeof onRefresh === 'function' && onRefresh()}
            className="inline-flex h-8 items-center justify-center rounded-md border border-sky-200 bg-white px-3 text-xs font-medium text-sky-700 shadow-sm transition-colors hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:pointer-events-none disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${carregando ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </CardContent>
    </Card>
  );
}
