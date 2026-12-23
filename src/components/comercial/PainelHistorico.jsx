import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, History, ShoppingBag } from 'lucide-react';
import {
  filtrarRegistrosHistorico,
  formatarDataHistoricoSegura,
  formatarMoedaHistorico,
} from '@/components/comercial/centralPainelHistoricoPolicy';

/**
 * Painel lateral de Histórico do Cliente 360 na Central 360 (Base44).
 * Fail-closed em RBAC (`permitido !== true`), valida contexto canônico (`groupId + empresaId + clienteId`),
 * exibe `—` quando dados estão indisponíveis (preservando zero numérico) e traz o accordion `Pedidos anteriores`.
 *
 * @param {object} [props]
 * @param {string|null} [props.clienteId]
 * @param {object|null} [props.empresaAtual]
 * @param {object|null} [props.grupoAtual]
 * @param {Array<object>|{ items: Array<object>, groupId?: string, empresaId?: string, clienteId?: string }|null} [props.eventos]
 * @param {Array<object>|{ items: Array<object>, groupId?: string, empresaId?: string, clienteId?: string }|null} [props.pedidosAnteriores]
 * @param {{ groupId?: string, empresaId?: string, clienteId?: string }|null} [props.origemEventos]
 * @param {{ groupId?: string, empresaId?: string, clienteId?: string }|null} [props.origemPedidos]
 * @param {boolean} [props.permitido=false]
 * @param {boolean} [props.isLoadingEventos=false]
 * @param {boolean} [props.isLoadingPedidos=false]
 * @param {(ctx: { clienteId: string, groupId: string, empresaId: string }) => React.ReactNode} [props.renderTimeline]
 */
export default function PainelHistorico({
  clienteId = null,
  empresaAtual = null,
  grupoAtual = null,
  eventos = null,
  pedidosAnteriores = null,
  origemEventos = null,
  origemPedidos = null,
  permitido = false,
  isLoadingEventos = false,
  isLoadingPedidos = false,
  renderTimeline,
} = {}) {
  const [verPedidos, setVerPedidos] = useState(false);

  const groupId = grupoAtual?.id || null;
  const empresaId = empresaAtual?.id || null;

  const listaEventos = useMemo(() => {
    if (permitido !== true || !groupId || !empresaId || !clienteId) return null;
    return filtrarRegistrosHistorico(eventos, {
      groupId,
      empresaId,
      clienteId,
      origemContexto: origemEventos,
    });
  }, [permitido, groupId, empresaId, clienteId, eventos, origemEventos]);

  const listaPedidos = useMemo(() => {
    if (permitido !== true || !groupId || !empresaId || !clienteId) return null;
    return filtrarRegistrosHistorico(pedidosAnteriores, {
      groupId,
      empresaId,
      clienteId,
      origemContexto: origemPedidos,
    });
  }, [permitido, groupId, empresaId, clienteId, pedidosAnteriores, origemPedidos]);

  if (permitido !== true) {
    return (
      <section
        data-testid="painel-historico-bloqueado"
        className="w-full rounded-md border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600"
      >
        Sem permissão de leitura no módulo Comercial/Clientes.
      </section>
    );
  }

  if (!groupId || !empresaId) {
    return (
      <section
        data-testid="painel-historico-contexto-incompleto"
        className="w-full rounded-md border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-800"
      >
        Contexto incompleto (grupo e empresa) — selecione uma empresa para exibir o histórico.
      </section>
    );
  }

  if (!clienteId) {
    return (
      <section
        data-testid="painel-historico-sem-cliente"
        className="w-full rounded-md border border-sky-200 bg-sky-50/40 p-3 text-[11px] text-slate-600"
      >
        Negociação sem cliente vinculado para montar o histórico.
      </section>
    );
  }

  return (
    <section
      data-testid="painel-historico"
      aria-label="Histórico do cliente e pedidos anteriores"
      className="w-full space-y-2 rounded-md border border-sky-200 bg-sky-50/40 p-2.5"
    >
      <div
        data-testid="historico-timeline-box"
        className="w-full rounded-md border border-sky-200/80 bg-white p-2.5"
      >
        <p className="mb-1.5 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
          <History className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
          <span>
            Linha do tempo ({listaEventos === null ? '—' : listaEventos.length})
          </span>
        </p>

        {typeof renderTimeline === 'function' ? (
          renderTimeline({ clienteId, groupId, empresaId })
        ) : isLoadingEventos ? (
          <p className="text-[11px] text-slate-500">Carregando linha do tempo…</p>
        ) : listaEventos === null ? (
          <p data-testid="historico-eventos-indisponivel" className="text-[11px] text-slate-500">
            Histórico indisponível no momento.
          </p>
        ) : listaEventos.length === 0 ? (
          <p data-testid="historico-eventos-vazio" className="text-[11px] text-slate-500">
            Nenhum evento registrado para este cliente.
          </p>
        ) : (
          <ul data-testid="historico-eventos-lista" className="space-y-1.5">
            {listaEventos.slice(0, 6).map((evento, indice) => (
              <li
                key={evento.id || `evt-${indice}`}
                data-testid={`historico-evento-${evento.id || indice}`}
                className="rounded border border-slate-100 bg-slate-50/70 px-2 py-1.5 text-[11px]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800">
                    {evento.titulo_evento || evento.titulo || 'Evento'}
                  </span>
                  <span className="shrink-0 tabular-nums text-[10px] text-slate-500">
                    {formatarDataHistoricoSegura(evento.data_evento || evento.created_date)}
                  </span>
                </div>
                {evento.descricao_detalhada ? (
                  <p className="mt-0.5 text-[10px] text-slate-600">
                    {evento.descricao_detalhada}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="w-full rounded-md border border-sky-200/80 bg-white">
        <button
          type="button"
          data-testid="historico-toggle-pedidos"
          onClick={() => setVerPedidos((v) => !v)}
          aria-expanded={verPedidos}
          className="flex w-full items-center gap-1.5 px-2.5 py-2 text-left hover:bg-sky-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <ShoppingBag className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
          <span className="text-xs font-semibold text-slate-700">
            Pedidos anteriores ({listaPedidos === null ? '—' : listaPedidos.length})
          </span>
          {verPedidos ? (
            <ChevronUp className="ml-auto h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          ) : (
            <ChevronDown className="ml-auto h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          )}
        </button>

        {verPedidos && (
          <div data-testid="historico-pedidos-conteudo" className="border-t border-slate-100 p-2">
            {isLoadingPedidos ? (
              <p className="text-[11px] text-slate-500">Carregando pedidos anteriores…</p>
            ) : listaPedidos === null ? (
              <p data-testid="historico-pedidos-indisponivel" className="text-[11px] text-slate-500">
                Pedidos indisponíveis no momento.
              </p>
            ) : listaPedidos.length === 0 ? (
              <p data-testid="historico-pedidos-vazio" className="text-[11px] text-slate-500">
                Nenhum pedido anterior localizado para este cliente.
              </p>
            ) : (
              <ul data-testid="historico-pedidos-lista" className="space-y-1.5">
                {listaPedidos.map((pedido, indice) => (
                  <li
                    key={pedido.id || `ped-${indice}`}
                    data-testid={`historico-pedido-${pedido.id || indice}`}
                    className="rounded border border-sky-100 bg-sky-50/30 p-2 text-[11px]"
                  >
                    <p className="font-semibold text-slate-800">
                      {String(pedido.numero_pedido ?? pedido.numero ?? '').trim() || 'Pedido'}
                    </p>
                    <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px] text-slate-600">
                      <span>Situação: {pedido.status || pedido.situacao || '—'}</span>
                      <span className="font-medium tabular-nums text-slate-800">
                        {formatarMoedaHistorico(
                          pedido.valor_total ?? pedido.total ?? pedido.totais?.total
                        )}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
