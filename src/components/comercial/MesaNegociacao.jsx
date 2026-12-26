import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  montarAcoesRapidasMesa,
  negociacaoPertenceAoContexto,
  resolverAcaoMesaNegociacao,
  resumirConcorrentesCliente,
} from '@/components/comercial/centralMesaNegociacaoPolicy';
import { formatCentral360Money } from '@/components/comercial/centralCliente360Money';

const formatarMoedaMesa = (valor) => {
  if (valor === null || valor === undefined || typeof valor === 'boolean') return '—';
  if (typeof valor === 'string' && valor.trim() === '') return '—';
  const num = Number(valor);
  return Number.isFinite(num) ? formatCentral360Money(num) : '—';
};

/**
 * Mesa de Negociação da Central de Vendas 360 (Base44).
 * Fail-closed em RBAC e contexto canônico (grupo/empresa), gerencia rascunho pendente,
 * alertas de negociações concorrentes, checagens de fechamento e ações rápidas para o Cliente 360.
 *
 * @param {object} [props]
 * @param {object|null} [props.negociacao]
 * @param {object|null} [props.empresaAtual]
 * @param {object|null} [props.grupoAtual]
 * @param {Array<object>} [props.concorrentes]
 * @param {object|null} [props.validacao]
 * @param {object|null} [props.rascunho]
 * @param {object} [props.permissoes]
 * @param {boolean} [props.permitido=false]
 * @param {boolean} [props.sujo=false]
 * @param {boolean} [props.salvando=false]
 * @param {string} [props.erroFechamento]
 * @param {Array<object>} [props.checagensServidor]
 * @param {(acoes: Array<object>) => void} [props.onAcoesRapidas]
 * @param {() => void} [props.onImprimir]
 * @param {() => void} [props.onEnviar]
 * @param {() => void} [props.onAvancar]
 * @param {() => void} [props.onAjustar]
 * @param {() => void} [props.onSalvar]
 * @param {() => void} [props.onVoltar]
 * @param {() => void} [props.onRecuperarRascunho]
 * @param {() => void} [props.onDescartarRascunho]
 * @param {React.ReactNode} [props.renderHeader]
 * @param {React.ReactNode} [props.renderValidacao]
 * @param {React.ReactNode} [props.renderGrid]
 * @param {React.ReactNode} [props.renderRodape]
 */
export default function MesaNegociacao({
  negociacao = null,
  empresaAtual = null,
  grupoAtual = null,
  concorrentes = [],
  validacao = null,
  rascunho = null,
  permissoes = {},
  permitido = false,
  sujo = false,
  salvando = false,
  erroFechamento = '',
  checagensServidor = [],
  onAcoesRapidas,
  onImprimir,
  onEnviar,
  onAvancar,
  onAjustar,
  onSalvar,
  onVoltar,
  onRecuperarRascunho,
  onDescartarRascunho,
  renderHeader,
  renderValidacao,
  renderGrid,
  renderRodape,
} = {}) {
  const [erroLocal, setErroLocal] = useState('');

  const contextoValido = useMemo(
    () => negociacaoPertenceAoContexto(negociacao, { empresaAtual, grupoAtual }),
    [negociacao, empresaAtual, grupoAtual]
  );

  const concorrentesFiltrados = useMemo(
    () =>
      contextoValido
        ? resumirConcorrentesCliente(concorrentes, {
            negociacaoAtual: negociacao,
            empresaId: empresaAtual?.id || null,
            groupId: grupoAtual?.id || null,
          })
        : [],
    [contextoValido, concorrentes, negociacao, empresaAtual, grupoAtual]
  );

  const podeEditar = permissoes?.podeEditar === true;
  const podeAprovar = permissoes?.podeAprovar === true;
  const podeCriar = permissoes?.podeCriar === true;
  const podeExportar = permissoes?.podeExportar === true;
  const carregandoPermissao = Boolean(permissoes?.carregando);
  const negOrigem = negociacao?.origem || 'orcamento';
  const negGrupo = negociacao?.grupo || '';
  const negStatus = negociacao?.registro?.status || negociacao?.situacao || '';
  const qtdErrosValidacao = Array.isArray(validacao?.erros) ? validacao.erros.length : 0;
  const validacaoCarregando = Boolean(validacao?.carregando);
  const rascunhoCarregando = Boolean(rascunho?.carregando);
  const rascunhoPendente = Boolean(rascunho?.pendente);

  const acaoEstado = useMemo(
    () =>
      resolverAcaoMesaNegociacao({
        negociacao: { origem: negOrigem, grupo: negGrupo, situacao: negStatus, registro: { status: negStatus } },
        permissoes: { podeEditar, podeAprovar, podeCriar, podeExportar, carregando: carregandoPermissao },
        validacao: { erros: Array.from({ length: qtdErrosValidacao }), carregando: validacaoCarregando },
        sujo,
        salvando,
        rascunho: { carregando: rascunhoCarregando, pendente: rascunhoPendente },
        contextoValido,
      }),
    [
      negOrigem,
      negGrupo,
      negStatus,
      podeEditar,
      podeAprovar,
      podeCriar,
      podeExportar,
      carregandoPermissao,
      qtdErrosValidacao,
      validacaoCarregando,
      sujo,
      salvando,
      rascunhoCarregando,
      rascunhoPendente,
      contextoValido,
    ]
  );

  const executarRef = useRef({});
  executarRef.current = {
    imprimir: () => {
      if (!contextoValido || !podeExportar) {
        setErroLocal('Sem permissão ou contexto inválido para imprimir.');
        return;
      }
      setErroLocal('');
      onImprimir?.();
    },
    enviar: () => {
      if (!contextoValido || !podeEditar) {
        setErroLocal('Sem permissão ou contexto inválido para enviar propostas.');
        return;
      }
      if (sujo) {
        setErroLocal('Salve as alterações antes de enviar.');
        return;
      }
      setErroLocal('');
      onEnviar?.();
    },
    avancar: () => {
      if (acaoEstado.acaoDesabilitada) return;
      setErroLocal('');
      onAvancar?.();
    },
    ajustar: () => {
      if (!contextoValido || !podeEditar) {
        setErroLocal('Sem permissão ou contexto inválido para ajustar o pedido.');
        return;
      }
      setErroLocal('');
      onAjustar?.();
    },
  };

  const acoesRapidas = useMemo(
    () =>
      permitido === true && negociacao?.chave && contextoValido
        ? montarAcoesRapidasMesa({
            negociacao: { origem: negOrigem, grupo: negGrupo },
            permissoes: { podeEditar, podeExportar },
            acaoEstado,
            sujo,
            salvando,
            contextoValido,
            handlers: {
              imprimir: () => executarRef.current.imprimir(),
              enviar: () => executarRef.current.enviar(),
              avancar: () => executarRef.current.avancar(),
              ajustar: () => executarRef.current.ajustar(),
            },
          })
        : [],
    [
      permitido,
      negociacao?.chave,
      negOrigem,
      negGrupo,
      contextoValido,
      podeEditar,
      podeExportar,
      acaoEstado,
      sujo,
      salvando,
    ]
  );

  const onAcoesRapidasRef = useRef(onAcoesRapidas);
  onAcoesRapidasRef.current = onAcoesRapidas;

  useEffect(() => {
    setErroLocal('');
  }, [negociacao?.chave, empresaAtual?.id, grupoAtual?.id]);

  useEffect(() => {
    onAcoesRapidasRef.current?.(acoesRapidas);
  }, [acoesRapidas]);

  if (permitido !== true) {
    return (
      <section
        data-testid="mesa-negociacao-bloqueada"
        className="w-full rounded-md border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600"
      >
        Sem permissão de leitura no módulo Comercial.
      </section>
    );
  }

  if (!negociacao) {
    return (
      <section
        data-testid="mesa-negociacao-vazia"
        className="w-full rounded-md border border-sky-200 bg-sky-50/40 p-4 text-xs text-slate-600"
      >
        Selecione uma negociação na grade para abrir a mesa.
      </section>
    );
  }

  if (!contextoValido) {
    return (
      <section
        data-testid="mesa-negociacao-contexto-divergente"
        role="alert"
        className="w-full rounded-md border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800"
      >
        A negociação selecionada não pertence ao grupo e empresa vigentes. Ações bloqueadas até
        confirmar o contexto.
      </section>
    );
  }

  const itens = Array.isArray(negociacao.itens) ? negociacao.itens : null;
  const versao = negociacao.registro?.updated_date || null;

  return (
    <section
      data-testid="mesa-negociacao"
      aria-label={`Mesa de negociação ${negociacao.numero || ''}`}
      className="flex h-full min-h-0 w-full flex-col gap-2 overflow-auto rounded-md border border-sky-200 bg-sky-50/30 p-2.5"
    >
      {renderHeader || (
        <div
          data-testid="mesa-header-resumo"
          className="flex w-full flex-wrap items-center justify-between gap-2 rounded-md border border-sky-200 bg-white px-3 py-2"
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-800">
              {negociacao.numero || '—'} · {negociacao.cliente_nome || 'Cliente não informado'}
            </p>
            <p className="text-[11px] text-slate-500">
              {negociacao.situacao || negociacao.registro?.status || '—'} · Total:{' '}
              {formatarMoedaMesa(negociacao.totais?.total)}
            </p>
          </div>
          {onVoltar && (
            <button
              type="button"
              data-testid="mesa-btn-voltar"
              onClick={onVoltar}
              className="rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-800 hover:bg-sky-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              Voltar
            </button>
          )}
        </div>
      )}

      {concorrentesFiltrados.length > 0 && (
        <div
          data-testid="mesa-concorrentes-alerta"
          className="w-full rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] text-amber-800"
        >
          <span className="font-semibold">Negociação ativa para este cliente:</span>{' '}
          {concorrentesFiltrados
            .map((outra) => `${outra.numero || '—'} (${outra.situacao || '—'})`)
            .join(' · ')}{' '}
          — alinhe o atendimento antes de fechar uma nova proposta.
        </div>
      )}

      {rascunho?.pendente && (
        <div
          data-testid="mesa-rascunho-pendente"
          role="status"
          className="w-full rounded-md border border-sky-300 bg-sky-50 px-3 py-2 text-xs text-slate-700"
        >
          <p>
            Rascunho local disponível.{' '}
            {rascunho.pendente.versao !== versao
              ? 'A versão no servidor mudou. Revise todos os dados antes de salvar.'
              : 'Ainda não enviado ao servidor.'}
          </p>
          <div className="mt-1.5 flex gap-3">
            <button
              type="button"
              data-testid="mesa-recuperar-rascunho"
              onClick={() => onRecuperarRascunho?.(rascunho.pendente)}
              className="font-semibold text-sky-700 underline focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              Recuperar rascunho
            </button>
            <button
              type="button"
              data-testid="mesa-descartar-rascunho"
              onClick={() => onDescartarRascunho?.()}
              className="text-slate-600 underline focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              Descartar rascunho local
            </button>
          </div>
        </div>
      )}

      {renderValidacao || null}

      {(erroFechamento || erroLocal) && (
        <div
          role="alert"
          data-testid="mesa-erro-alerta"
          className="w-full rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
        >
          <p>{erroFechamento || erroLocal}</p>
          {Array.isArray(checagensServidor) &&
            checagensServidor
              .filter((c) => c?.status === 'erro')
              .map((c, idx) => (
                <p key={c?.chave || `srv-${idx}`}>
                  {c?.titulo}: {c?.detalhe}
                </p>
              ))}
        </div>
      )}

      <div className="flex min-h-[200px] flex-1 flex-col">
        {renderGrid || (
          <div
            data-testid="mesa-grid-resumo"
            className="w-full flex-1 rounded-md border border-sky-200/80 bg-white p-2.5 text-xs"
          >
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Itens ({itens === null ? '—' : itens.length})
            </p>
            {itens === null ? (
              <p className="text-slate-500">Itens indisponíveis no momento.</p>
            ) : itens.length === 0 ? (
              <p className="text-slate-500">Nenhum item na negociação.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {itens.map((item, idx) => (
                  <li
                    key={item?.id || `it-${idx}`}
                    className="flex items-center justify-between gap-2 py-1 text-[11px]"
                  >
                    <span className="truncate text-slate-700">
                      {item?.descricao || 'Item'}
                    </span>
                    <span className="shrink-0 font-medium tabular-nums text-slate-800">
                      {formatarMoedaMesa(item?.valor_total)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {renderRodape || (
        <div
          data-testid="mesa-rodape-acoes"
          className="flex w-full flex-wrap items-center justify-end gap-2 rounded-md border border-sky-200 bg-white px-3 py-2"
        >
          {onSalvar && (
            <button
              type="button"
              data-testid="mesa-btn-salvar"
              disabled={
                permissoes?.podeEditar !== true ||
                Boolean(salvando) ||
                Boolean(acaoEstado.rascunhoBloqueado)
              }
              onClick={onSalvar}
              className="rounded-md border border-sky-300 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Salvar
            </button>
          )}
          <button
            type="button"
            data-testid="mesa-btn-avancar"
            disabled={acaoEstado.acaoDesabilitada}
            title={acaoEstado.acaoDescricao}
            onClick={() => executarRef.current.avancar()}
            className="rounded-md bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {salvando ? 'Processando…' : acaoEstado.acaoLabel}
          </button>
        </div>
      )}
    </section>
  );
}
