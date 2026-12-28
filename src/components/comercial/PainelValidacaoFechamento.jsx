// Painel explicativo da validação de fechamento da Central 360
// (recuperado do Base44: central-vendas-360/PainelValidacaoFechamento.jsx).
// Exibe status (bloqueio / atenção / pronto / validando) com expansão acessível por teclado.
import React, { useId, useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, Info, XCircle } from 'lucide-react';

const ESTILO_STATUS = {
  ok: { Icone: CheckCircle2, cor: 'text-emerald-600', rotulo: 'OK' },
  atencao: { Icone: AlertTriangle, cor: 'text-amber-600', rotulo: 'Atenção' },
  erro: { Icone: XCircle, cor: 'text-red-600', rotulo: 'Bloqueio' },
};

export default function PainelValidacaoFechamento({
  validacao,
  compacto = false,
  abertoInicial = false,
}) {
  const [aberto, setAberto] = useState(Boolean(abertoInicial));
  const listaId = useId();
  const { checagens = [], erros = [], avisos = [], carregando = false } = validacao || {};
  const bloqueado = erros.length > 0;

  const corResumo = carregando
    ? 'border-sky-200 bg-sky-50 text-sky-800'
    : bloqueado
      ? 'border-red-200 bg-red-50 text-red-800'
      : avisos.length
        ? 'border-amber-200 bg-amber-50 text-amber-800'
        : 'border-emerald-200 bg-emerald-50 text-emerald-800';

  const ResumoIcone = carregando
    ? Info
    : bloqueado
      ? XCircle
      : avisos.length
        ? AlertTriangle
        : CheckCircle2;

  const textoResumo = carregando
    ? 'validando…'
    : bloqueado
      ? `${erros.length} bloqueio(s)`
      : avisos.length
        ? `${avisos.length} atenção(ões)`
        : 'pronto';

  return (
    <div
      data-testid="painel-validacao-fechamento"
      className={`w-full rounded-lg border ${compacto ? '' : 'bg-white'} ${bloqueado ? 'border-red-200' : 'border-sky-200'}`}
    >
      <button
        type="button"
        aria-expanded={aberto}
        aria-controls={listaId}
        data-testid="painel-validacao-toggle"
        onClick={() => setAberto((v) => !v)}
        className={`w-full flex items-center gap-2 px-3 py-1.5 text-left rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${corResumo}`}
      >
        <ResumoIcone className="w-4 h-4 shrink-0" aria-hidden />
        <span className="text-xs font-semibold" role={bloqueado ? 'alert' : 'status'}>
          Fechamento: {textoResumo}
        </span>
        <span className="ml-auto text-[11px] font-medium inline-flex items-center gap-1">
          {aberto ? 'Ocultar' : 'Detalhar'}
          {aberto ? <ChevronUp className="w-3.5 h-3.5" aria-hidden /> : <ChevronDown className="w-3.5 h-3.5" aria-hidden />}
        </span>
      </button>

      {aberto && (
        <ul id={listaId} data-testid="painel-validacao-lista" className="divide-y divide-slate-100 max-h-48 overflow-auto">
          {checagens.length === 0 && (
            <li className="px-3 py-2 text-xs text-slate-500 inline-flex items-center gap-1">
              <Info className="w-3.5 h-3.5" aria-hidden /> Nenhuma regra aplicável a esta negociação.
            </li>
          )}
          {checagens.map((checagem) => {
            const estilo = ESTILO_STATUS[checagem.status] || ESTILO_STATUS.ok;
            const Icone = estilo.Icone;
            return (
              <li key={checagem.chave} data-status={checagem.status} className="px-3 py-1.5 flex items-start gap-2">
                <Icone className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${estilo.cor}`} aria-hidden />
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-slate-800">
                    {checagem.titulo} <span className="sr-only">({estilo.rotulo})</span>
                  </p>
                  <p className="text-[11px] text-slate-600 break-words">{checagem.detalhe}</p>
                  {checagem.acao && (
                    <p className="text-[11px] font-semibold text-slate-800">Ação necessária: {checagem.acao}</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
