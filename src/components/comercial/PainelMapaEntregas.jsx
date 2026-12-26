import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, MapPin, Navigation, Truck } from 'lucide-react';
import {
  filtrarEntregasNoContexto,
  ordenarPontosEntrega,
  resumirMapaEntregas,
} from '@/components/comercial/centralPainelMapaEntregasPolicy';

function formatarNumeroOuTraco(valor) {
  if (valor === null || valor === undefined || valor === '') return '—';
  const num = Number(valor);
  if (!Number.isFinite(num)) return '—';
  return String(Math.trunc(num));
}

function formatarMetricaRota(distanciaM, duracaoS) {
  const temDist =
    distanciaM !== null && distanciaM !== undefined && Number.isFinite(Number(distanciaM));
  const temDur =
    duracaoS !== null && duracaoS !== undefined && Number.isFinite(Number(duracaoS));
  if (!temDist && !temDur) return null;
  const km = temDist ? `${(Number(distanciaM) / 1000).toFixed(1)} km` : '—';
  const min = temDur ? `${Math.round(Number(duracaoS) / 60)} min` : '—';
  return `${km} • ${min}`;
}

/**
 * Painel lateral de Mapa de Entregas da Central 360 (Base44).
 * Fail-closed em RBAC (`permitido !== true`), vincula lista e resposta de rota
 * ao escopo (grupo/empresa/negociação) e descarta respostas tardias após troca A -> B.
 *
 * @param {object} [props]
 * @param {object|null} [props.negociacao]
 * @param {Array<object>|null} [props.entregas]
 * @param {object|null} [props.empresaAtual]
 * @param {object|null} [props.grupoAtual]
 * @param {boolean} [props.permitido=false]
 * @param {boolean} [props.editarPermitido=false]
 * @param {boolean} [props.isLoading=false]
 * @param {boolean} [props.otimizando=false]
 * @param {(payload: { empresa_id: string, group_id: string|null, entrega_ids: Array<string> }) => Promise<{ total_distance_m?: number, total_duration_s?: number, ordered?: Array<any> }>} [props.onOtimizarRota]
 * @param {(pontos: Array<any>, rota: object|null) => React.ReactNode} [props.renderMapa]
 */
export default function PainelMapaEntregas({
  negociacao = null,
  entregas = null,
  empresaAtual = null,
  grupoAtual = null,
  permitido = false,
  editarPermitido = false,
  isLoading = false,
  otimizando = false,
  onOtimizarRota,
  renderMapa,
} = {}) {
  const [otimizandoLocal, setOtimizandoLocal] = useState(false);
  const [rota, setRota] = useState(null);
  const [ordem, setOrdem] = useState([]);
  const [erroRota, setErroRota] = useState('');
  const [sucessoRota, setSucessoRota] = useState('');
  const otimizandoRef = useRef(false);
  const requestTokenRef = useRef(0);
  const contextoAtivoRef = useRef('');

  const pedidoId = negociacao?.pedido_id || negociacao?.id || null;
  const clienteId = negociacao?.cliente_id || null;
  const empresaId = empresaAtual?.id || null;
  const groupId = grupoAtual?.id || null;
  const contextoChave = `${groupId || ''}:${empresaId || ''}:${pedidoId || ''}:${clienteId || ''}`;

  const entregasContexto = useMemo(() => {
    if (permitido !== true) return null;
    return filtrarEntregasNoContexto(entregas, {
      empresaId,
      groupId,
      pedidoId,
      clienteId,
    });
  }, [permitido, entregas, empresaId, groupId, pedidoId, clienteId]);

  const entregasAssinatura = useMemo(() => {
    if (!Array.isArray(entregasContexto)) return '';
    return entregasContexto.map((e) => String(e?.id ?? '')).join('|');
  }, [entregasContexto]);

  const rotaChave = `${contextoChave}::${entregasAssinatura}`;
  contextoAtivoRef.current = rotaChave;

  useEffect(() => {
    requestTokenRef.current += 1;
    otimizandoRef.current = false;
    setOtimizandoLocal(false);
    setRota(null);
    setOrdem([]);
    setErroRota('');
    setSucessoRota('');
  }, [rotaChave]);

  const resumo = useMemo(
    () => (permitido === true ? resumirMapaEntregas(entregasContexto) : null),
    [permitido, entregasContexto]
  );

  const pontosOrdenados = useMemo(
    () => ordenarPontosEntrega(resumo?.pontos || [], ordem),
    [resumo, ordem]
  );

  if (permitido !== true) {
    return (
      <section
        data-testid="painel-mapa-entregas-bloqueado"
        className="w-full rounded-md border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600"
      >
        Sem permissão de leitura no módulo Expedição/Logística.
      </section>
    );
  }

  if (!pedidoId && !clienteId) {
    return (
      <section
        data-testid="painel-mapa-entregas-sem-negociacao"
        className="w-full rounded-md border border-sky-200 bg-sky-50/40 p-3 text-[11px] text-slate-600"
      >
        Selecione uma negociação para ver as entregas.
      </section>
    );
  }

  if (isLoading) {
    return (
      <section
        data-testid="painel-mapa-entregas-carregando"
        className="w-full rounded-md border border-sky-200 bg-sky-50/40 p-3 text-[11px] text-slate-600"
      >
        Carregando entregas…
      </section>
    );
  }

  const emOtimizacao = Boolean(otimizando) || otimizandoLocal;

  const handleOtimizarRota = async () => {
    if (emOtimizacao || otimizandoRef.current) return;
    setErroRota('');
    setSucessoRota('');

    if (editarPermitido !== true) {
      setErroRota('Sem permissão para otimizar rotas de entrega.');
      return;
    }
    if (!empresaId) {
      setErroRota('Selecione uma empresa para otimizar a rota.');
      return;
    }
    if (!Array.isArray(entregasContexto) || entregasContexto.length === 0) {
      setErroRota('Não há entregas disponíveis para otimizar.');
      return;
    }
    if (typeof onOtimizarRota !== 'function') {
      setErroRota('Serviço de otimização indisponível no momento.');
      return;
    }

    const meuToken = ++requestTokenRef.current;
    const rotaSolicitada = rotaChave;
    const entregaIdsSolicitados = entregasContexto.map((e) => e?.id).filter(Boolean);

    otimizandoRef.current = true;
    setOtimizandoLocal(true);
    try {
      const dados =
        (await onOtimizarRota({
          empresa_id: empresaId,
          group_id: groupId,
          entrega_ids: entregaIdsSolicitados,
        })) || {};
      if (
        requestTokenRef.current !== meuToken ||
        contextoAtivoRef.current !== rotaSolicitada
      ) {
        return;
      }
      if (dados.error) throw new Error(dados.error);
      setRota({
        distancia: dados.total_distance_m ?? null,
        duracao: dados.total_duration_s ?? null,
      });
      setOrdem(
        (dados.ordered || [])
          .map((item) => item?.entrega_id || item?.id || item)
          .filter(Boolean)
      );
      setSucessoRota('Rota otimizada para as entregas desta negociação.');
    } catch (erro) {
      if (
        requestTokenRef.current === meuToken &&
        contextoAtivoRef.current === rotaSolicitada
      ) {
        setErroRota(erro?.message || 'Otimização indisponível agora.');
      }
    } finally {
      if (requestTokenRef.current === meuToken) {
        otimizandoRef.current = false;
        setOtimizandoLocal(false);
      }
    }
  };

  const metricasRotaTexto = rota ? formatarMetricaRota(rota.distancia, rota.duracao) : null;

  return (
    <section
      data-testid="painel-mapa-entregas"
      aria-label="Mapa e janelas de entrega"
      className="w-full space-y-2 rounded-md border border-sky-200 bg-sky-50/40 p-2.5"
    >
      <div className="grid grid-cols-2 gap-1.5">
        <div
          data-testid="mapa-kpi-total"
          className="rounded-md border border-sky-200/80 bg-white px-2.5 py-1.5"
        >
          <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">Entregas</p>
          <p className="text-sm font-semibold tabular-nums text-slate-800">
            {resumo ? formatarNumeroOuTraco(resumo.total) : '—'}
          </p>
        </div>
        <div
          data-testid="mapa-kpi-em-rota"
          className="rounded-md border border-sky-200/80 bg-white px-2.5 py-1.5"
        >
          <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">Em rota</p>
          <p className="text-sm font-semibold tabular-nums text-sky-700">
            {resumo ? formatarNumeroOuTraco(resumo.emRota) : '—'}
          </p>
        </div>
        <div
          data-testid="mapa-kpi-entregues"
          className="rounded-md border border-sky-200/80 bg-white px-2.5 py-1.5"
        >
          <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">Entregues</p>
          <p className="text-sm font-semibold tabular-nums text-emerald-700">
            {resumo ? formatarNumeroOuTraco(resumo.entregues) : '—'}
          </p>
        </div>
        <div
          data-testid="mapa-kpi-frustradas"
          className="rounded-md border border-sky-200/80 bg-white px-2.5 py-1.5"
        >
          <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">Frustradas</p>
          <p className="text-sm font-semibold tabular-nums text-red-700">
            {resumo ? formatarNumeroOuTraco(resumo.frustradas) : '—'}
          </p>
        </div>
      </div>

      {!groupId || !empresaId ? (
        <p
          data-testid="mapa-contexto-incompleto"
          role="status"
          className="rounded border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-800"
        >
          Selecione um grupo e uma empresa para exibir as entregas e otimizar a rota.
        </p>
      ) : resumo === null ? (
        <p data-testid="mapa-entregas-indisponivel" className="text-[11px] text-slate-500">
          Entregas indisponíveis no momento.
        </p>
      ) : resumo.total === 0 ? (
        <p
          data-testid="mapa-entregas-vazio"
          className="inline-flex items-center gap-1 text-[11px] text-slate-500"
        >
          <Truck className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
          <span>Nenhuma entrega registrada para esta negociação/cliente.</span>
        </p>
      ) : (
        <>
          <div
            data-testid="mapa-janelas-box"
            className="w-full rounded-md border border-sky-200/80 bg-white p-2.5"
          >
            <p className="mb-1 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
              <Clock className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
              <span>Janelas de entrega</span>
            </p>
            <ul className="space-y-0.5">
              {Object.entries(resumo.janelas).map(([janela, quantidade]) => (
                <li
                  key={janela}
                  className="flex items-center justify-between text-[11px] text-slate-600"
                >
                  <span>{janela}</span>
                  <span className="font-semibold tabular-nums text-slate-800">{quantidade}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-1 rounded-md border border-sky-200/80 bg-white px-2.5 py-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="mapa-otimizar-btn"
                onClick={handleOtimizarRota}
                disabled={emOtimizacao || editarPermitido !== true}
                title={
                  editarPermitido === true
                    ? 'Ordenar as entregas pela rota otimizada'
                    : 'Sem permissão para otimizar rotas'
                }
                className="inline-flex items-center gap-1 rounded-md border border-sky-300 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-800 hover:bg-sky-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{emOtimizacao ? 'Otimizando…' : 'Otimizar rota'}</span>
              </button>
              {metricasRotaTexto && (
                <span data-testid="mapa-rota-metricas" className="text-[10px] font-medium text-slate-600">
                  {metricasRotaTexto}
                </span>
              )}
            </div>
            {erroRota && (
              <p role="alert" data-testid="mapa-rota-erro" className="text-[10px] text-red-600">
                {erroRota}
              </p>
            )}
            {sucessoRota && (
              <p role="status" data-testid="mapa-rota-sucesso" className="text-[10px] text-emerald-700">
                {sucessoRota}
              </p>
            )}
          </div>

          {pontosOrdenados.length > 0 ? (
            <div
              data-testid="mapa-pontos-lista"
              className="w-full space-y-1.5 rounded-md border border-sky-200/80 bg-white p-2.5"
            >
              {typeof renderMapa === 'function' ? renderMapa(pontosOrdenados, rota) : null}
              <ol className="space-y-1">
                {pontosOrdenados.map(({ entrega, coords }, indice) => (
                  <li
                    key={entrega.id || `pt-${indice}`}
                    data-testid={`mapa-ponto-${entrega.id || indice}`}
                    className="flex items-center justify-between gap-2 rounded border border-slate-100 bg-slate-50/70 px-2 py-1 text-[11px]"
                  >
                    <span className="truncate font-medium text-slate-800">
                      {indice + 1}. {entrega.cliente_nome || entrega.numero_pedido || 'Entrega'}
                    </span>
                    <span className="shrink-0 tabular-nums text-[10px] text-slate-500">
                      {entrega.status || '—'} • {coords[0].toFixed(4)}, {coords[1].toFixed(4)}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ) : (
            <p
              data-testid="mapa-sem-coordenadas"
              className="inline-flex items-center gap-1 text-[11px] text-slate-500"
            >
              <MapPin className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
              <span>Entregas sem coordenadas no endereço — mapa indisponível.</span>
            </p>
          )}
        </>
      )}
    </section>
  );
}
