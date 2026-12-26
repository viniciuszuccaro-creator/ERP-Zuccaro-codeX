import React, { useMemo, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import {
  CATEGORIAS_RETORNO,
  ESTILOS_SITUACAO_RETORNO,
  formatarDataRetornoSegura,
  hojeCivilSaoPaulo,
  retornosPendentes,
  totaisRetornos,
} from '@/components/comercial/centralPainelRetornosPolicy';

const CHIP_BASE =
  'rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500';

/**
 * Painel lateral de Retornos da Central 360 (Base44).
 * Fail-closed em RBAC (`permitido !== true`) e exibe `—` quando a lista está indisponível.
 *
 * @param {object} [props]
 * @param {string|null} [props.clienteId]
 * @param {Array<object>|null} [props.registros]
 * @param {boolean} [props.permitido=false]
 * @param {boolean} [props.editarPermitido=false]
 * @param {boolean} [props.isLoading=false]
 * @param {string} [props.hojeReferencia]
 * @param {(registro: object) => void} [props.onRegistrarDesfecho]
 */
export default function PainelRetornos({
  clienteId = null,
  registros = null,
  permitido = false,
  editarPermitido = false,
  isLoading = false,
  hojeReferencia,
  onRegistrarDesfecho,
} = {}) {
  const [categoria, setCategoria] = useState('todos');

  const hojeRef = hojeReferencia || hojeCivilSaoPaulo();

  const retornos = useMemo(
    () => (permitido === true ? retornosPendentes(registros, hojeRef) : null),
    [permitido, registros, hojeRef]
  );

  const totais = useMemo(() => totaisRetornos(retornos), [retornos]);

  const listaFiltrada = useMemo(() => {
    if (!Array.isArray(retornos)) return null;
    if (categoria === 'todos') return retornos;
    return retornos.filter((item) => item.categoria === categoria);
  }, [retornos, categoria]);

  if (permitido !== true) {
    return (
      <section
        data-testid="painel-retornos-bloqueado"
        className="w-full rounded-md border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600"
      >
        Sem permissão de leitura no módulo CRM.
      </section>
    );
  }

  const temCliente = Boolean(clienteId);

  const opcoes = [
    { id: 'todos', label: 'Todos', total: totais ? totais.total : null },
    ...CATEGORIAS_RETORNO.map((cat) => ({
      id: cat,
      label: cat,
      total: totais ? totais.porCategoria[cat] || 0 : null,
    })),
  ];

  const linhasResumo = [
    { id: 'total', label: 'Retornos pendentes', valor: totais ? String(totais.total) : '—' },
    { id: 'atrasados', label: 'Atrasados', valor: totais ? String(totais.atrasados) : '—' },
    { id: 'hoje', label: 'Para hoje', valor: totais ? String(totais.hoje) : '—' },
    { id: 'agendados', label: 'Agendados', valor: totais ? String(totais.agendados) : '—' },
  ];

  return (
    <section
      data-testid="painel-retornos"
      aria-label="Retornos do cliente"
      className="w-full space-y-2 rounded-md border border-sky-200 bg-sky-50/40 p-2.5"
    >
      <div className="flex flex-wrap gap-1" role="group" aria-label="Filtrar retornos por categoria">
        {opcoes.map((opcao) => {
          const ativoChip = categoria === opcao.id;
          return (
            <button
              key={opcao.id}
              type="button"
              data-testid={`retornos-chip-${opcao.id}`}
              onClick={() => setCategoria(opcao.id)}
              aria-pressed={ativoChip}
              className={`${CHIP_BASE} ${
                ativoChip
                  ? 'border-sky-500 bg-sky-100 text-sky-900'
                  : 'border-sky-200 bg-white text-slate-600 hover:bg-sky-50'
              }`}
            >
              <span>{opcao.label}</span>
              <span className="ml-1 tabular-nums text-slate-500">
                {opcao.total === null ? '—' : opcao.total}
              </span>
            </button>
          );
        })}
      </div>

      <div
        data-testid="retornos-resumo"
        className="w-full rounded-md border border-sky-200/80 bg-white p-2"
      >
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
          {linhasResumo.map((linha) => (
            <div
              key={linha.id}
              data-testid={`retornos-resumo-${linha.id}`}
              className="flex items-center justify-between gap-2 border-b border-slate-100 py-0.5 last:border-b-0"
            >
              <dt className="text-slate-500">{linha.label}</dt>
              <dd className="font-semibold tabular-nums text-slate-800">{linha.valor}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div data-testid="retornos-lista" className="w-full space-y-2">
        {isLoading ? (
          <p className="text-[11px] text-slate-500">Carregando retornos…</p>
        ) : !temCliente ? (
          <p data-testid="retornos-sem-cliente" className="text-[11px] text-slate-500">
            Negociação sem cliente vinculado — sem retornos a cobrar.
          </p>
        ) : listaFiltrada === null ? (
          <p data-testid="retornos-indisponiveis" className="text-[11px] text-slate-500">
            Retornos indisponíveis no momento.
          </p>
        ) : listaFiltrada.length === 0 ? (
          <p data-testid="retornos-vazios" className="text-[11px] text-slate-500">
            Nenhum retorno pendente para este filtro.
          </p>
        ) : (
          listaFiltrada.map((registro, indice) => {
            const estiloSituacao =
              ESTILOS_SITUACAO_RETORNO[registro.situacao] || ESTILOS_SITUACAO_RETORNO['Sem data'];
            return (
              <article
                key={registro.id || `ret-${indice}`}
                data-testid={`retorno-card-${registro.id || indice}`}
                className="w-full rounded-md border border-sky-200/80 bg-white p-2.5 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold leading-snug text-slate-800">
                    {registro.titulo || 'Retorno agendado'}
                  </p>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${estiloSituacao}`}
                  >
                    {registro.situacao}
                  </span>
                </div>
                <dl className="mt-1 space-y-0.5 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-500">Tipo</dt>
                    <dd className="font-medium text-slate-700">{registro.categoria}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-500">Próxima ação</dt>
                    <dd className="truncate font-medium text-slate-700">
                      {registro.proxima_acao || '—'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-slate-500">Retorno</dt>
                    <dd className="font-medium tabular-nums text-slate-700">
                      {formatarDataRetornoSegura(registro.data_proxima_acao)}
                    </dd>
                  </div>
                </dl>
                <button
                  type="button"
                  data-testid={`retorno-registrar-${registro.id || indice}`}
                  onClick={() => onRegistrarDesfecho?.(registro)}
                  disabled={editarPermitido !== true}
                  title={
                    editarPermitido === true
                      ? 'Registrar desfecho do retorno'
                      : 'Sem permissão de edição no CRM'
                  }
                  className="mt-2 inline-flex items-center gap-1 rounded-md border border-sky-300 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-800 hover:bg-sky-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <CalendarClock className="h-3 w-3" aria-hidden="true" />
                  <span>Registrar desfecho</span>
                </button>
              </article>
            );
          })
        )}
      </div>

      <p className="text-[10px] leading-snug text-slate-500">
        Follow-ups reais do CRM (Interações) com próxima ação datada. O desfecho positivo ou
        negativo encerra o retorno; os demais são reagendados aqui mesmo.
      </p>
    </section>
  );
}
