import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Loader2,
  Sparkles,
  Target,
  TrendingDown,
  XCircle,
} from 'lucide-react';
import {
  formatarMoedaCopiloto,
  montarPromptCopiloto,
} from '@/components/comercial/centralPainelCopilotoPolicy';

const ESTILO_SEVERIDADE = {
  critico: { Icone: XCircle, cor: 'text-red-600' },
  alto: { Icone: AlertTriangle, cor: 'text-amber-600' },
  medio: { Icone: TrendingDown, cor: 'text-slate-500' },
};

/**
 * Painel lateral de Copiloto Comercial da Central 360 (Base44).
 * Fail-closed em RBAC (`permitido !== true` e `podeAnalisarIA !== true`),
 * com trava contra envio duplicado e proteção contra resposta tardia após troca de negociação.
 *
 * @param {object} [props]
 * @param {object|null} [props.negociacao]
 * @param {Array<object>|null} [props.alertas]
 * @param {object|null} [props.validacao]
 * @param {object|null} [props.empresaAtual]
 * @param {object|null} [props.grupoAtual]
 * @param {boolean} [props.permitido=false]
 * @param {boolean} [props.podeAnalisarIA=false]
 * @param {boolean} [props.analisando=false]
 * @param {(negociacao: object) => void} [props.onSelecionarNegociacao]
 * @param {(payload: { prompt: string, negociacao: object, empresa_id: string|null, group_id: string|null }) => Promise<string>} [props.onAnalisar]
 * @param {(audit: object) => (void|Promise<void>)} [props.onRegistrarAuditoria]
 */
export default function PainelCopiloto({
  negociacao = null,
  alertas = [],
  validacao = null,
  empresaAtual = null,
  grupoAtual = null,
  permitido = false,
  podeAnalisarIA = false,
  analisando = false,
  onSelecionarNegociacao,
  onAnalisar,
  onRegistrarAuditoria,
} = {}) {
  const [analisePorChave, setAnalisePorChave] = useState({});
  const [analisandoLocal, setAnalisandoLocal] = useState(false);
  const [erroAnalise, setErroAnalise] = useState('');
  const analisandoRef = useRef(false);
  const chaveAtivaRef = useRef(null);

  const negociacaoChave =
    negociacao?.chave || negociacao?.id || negociacao?.numero || null;
  chaveAtivaRef.current = negociacaoChave;

  useEffect(() => {
    setErroAnalise('');
  }, [negociacaoChave]);

  if (permitido !== true) {
    return (
      <section
        data-testid="painel-copiloto-bloqueado"
        className="w-full rounded-md border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600"
      >
        Sem permissão de leitura no módulo Comercial.
      </section>
    );
  }

  const listaAlertas = Array.isArray(alertas) ? alertas : null;
  const emAnalise = Boolean(analisando) || analisandoLocal;
  const analiseAtual = negociacaoChave ? analisePorChave[negociacaoChave] || '' : '';

  const gerarAnalise = async () => {
    if (emAnalise || analisandoRef.current) return;
    setErroAnalise('');

    if (podeAnalisarIA !== true) {
      setErroAnalise('Sem permissão para executar análise com IA.');
      return;
    }
    if (!negociacao || !negociacaoChave) {
      setErroAnalise('Selecione uma negociação para analisar.');
      return;
    }
    if (typeof onAnalisar !== 'function') {
      setErroAnalise('Serviço de análise assistida indisponível no momento.');
      return;
    }

    const chaveSolicitada = negociacaoChave;
    const empresaIdSolicitada = empresaAtual?.id || null;
    const groupIdSolicitado = grupoAtual?.id || null;

    analisandoRef.current = true;
    setAnalisandoLocal(true);
    try {
      const prompt = montarPromptCopiloto({
        negociacao,
        validacao,
        alertas: listaAlertas || [],
        empresaAtual,
        grupoAtual,
      });
      const resposta = await onAnalisar({
        prompt,
        negociacao,
        empresa_id: empresaIdSolicitada,
        group_id: groupIdSolicitado,
      });
      const texto = String(resposta || '').trim();
      // Descarta resposta tardia se o usuário mudou de negociação durante a chamada
      if (chaveAtivaRef.current === chaveSolicitada && texto) {
        setAnalisePorChave((prev) => ({ ...prev, [chaveSolicitada]: texto }));
      }
      if (typeof onRegistrarAuditoria === 'function') {
        await onRegistrarAuditoria({
          acao: 'Análise',
          modulo: 'Comercial',
          tipo_auditoria: 'venda',
          entidade: negociacao.origem === 'orcamento' ? 'OrcamentoCliente' : 'Pedido',
          descricao: `Copiloto comercial analisou a negociação ${negociacao.numero || chaveSolicitada}`,
          empresa_id: empresaIdSolicitada,
          group_id: groupIdSolicitado,
        });
      }
    } catch (erro) {
      if (chaveAtivaRef.current === chaveSolicitada) {
        setErroAnalise(erro?.message || 'Não foi possível gerar a análise.');
      }
    } finally {
      analisandoRef.current = false;
      setAnalisandoLocal(false);
    }
  };

  return (
    <section
      data-testid="painel-copiloto"
      aria-label="Copiloto comercial e alertas proativos"
      className="flex w-full flex-col gap-2"
    >
      <div
        data-testid="copiloto-alertas-box"
        className="w-full rounded-md border border-sky-200 bg-sky-50/40 p-2.5"
      >
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
          Alertas proativos ({listaAlertas === null ? '—' : listaAlertas.length})
        </p>

        {listaAlertas === null ? (
          <p data-testid="copiloto-alertas-indisponivel" className="text-[11px] text-slate-500">
            Alertas indisponíveis no momento.
          </p>
        ) : listaAlertas.length === 0 ? (
          <p data-testid="copiloto-alertas-vazio" className="text-[11px] text-slate-500">
            Nenhum alerta nas negociações abertas.
          </p>
        ) : (
          <ul className="max-h-52 space-y-1 overflow-auto">
            {listaAlertas.map((alerta, indice) => {
              const estilo = ESTILO_SEVERIDADE[alerta?.severidade] || ESTILO_SEVERIDADE.medio;
              const Icone = estilo.Icone;
              const chaveItem = `${alerta?.chave || 'sem-chave'}-${alerta?.tipo || indice}`;
              return (
                <li key={chaveItem}>
                  <button
                    type="button"
                    data-testid={`copiloto-alerta-${indice}`}
                    onClick={() => onSelecionarNegociacao?.(alerta?.negociacao || alerta)}
                    className="flex w-full items-start gap-1.5 rounded px-1.5 py-1 text-left hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                    title="Abrir negociação"
                  >
                    <Icone className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${estilo.cor}`} aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block truncate text-[11px] font-semibold text-slate-700">
                        {alerta?.numero || '—'} · {alerta?.cliente || 'Cliente não informado'}
                      </span>
                      <span className="block text-[11px] text-slate-500">
                        {alerta?.titulo || 'Alerta'} — {alerta?.detalhe || '—'}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div
        data-testid="copiloto-ia-box"
        className="w-full rounded-md border border-sky-200 bg-sky-50/60 p-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-sky-800">
            <Sparkles className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
            <span>Copiloto</span>
          </p>
          <button
            type="button"
            data-testid="copiloto-analisar-btn"
            onClick={gerarAnalise}
            disabled={emAnalise || !negociacao || podeAnalisarIA !== true}
            title={
              podeAnalisarIA === true
                ? 'Gerar análise assistida da negociação'
                : 'Sem permissão para executar análise com IA'
            }
            className="inline-flex items-center gap-1 rounded-md border border-sky-600 bg-sky-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-sky-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {emAnalise ? (
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            ) : (
              <Target className="h-3 w-3" aria-hidden="true" />
            )}
            <span>{emAnalise ? 'Analisando…' : 'Analisar com IA'}</span>
          </button>
        </div>

        {negociacao ? (
          <p data-testid="copiloto-negociacao-resumo" className="mt-1 text-[11px] text-slate-600">
            {negociacao.numero || '—'} · {negociacao.cliente_nome || 'Cliente não informado'} ·{' '}
            {formatarMoedaCopiloto(negociacao?.totais?.total)}
          </p>
        ) : (
          <p data-testid="copiloto-sem-negociacao" className="mt-1 text-[11px] text-slate-600">
            Selecione uma negociação na tabela.
          </p>
        )}

        {erroAnalise && (
          <p role="alert" data-testid="copiloto-erro" className="mt-1.5 text-[10px] text-red-600">
            {erroAnalise}
          </p>
        )}

        {analiseAtual && (
          <pre
            data-testid="copiloto-analise-resultado"
            className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap break-words rounded border border-sky-200 bg-white p-2 text-[11px] leading-relaxed text-slate-700"
          >
            {analiseAtual}
          </pre>
        )}
      </div>
    </section>
  );
}
