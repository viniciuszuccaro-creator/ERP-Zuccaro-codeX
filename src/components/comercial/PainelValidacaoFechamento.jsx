// Resultado explicativo do motor de validação de fechamento — visível na própria mesa
// (recuperado do Base44: PainelValidacaoFechamento.jsx).
// Fail-closed em RBAC e contexto canônico (grupo/empresa).
import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, Info, XCircle } from 'lucide-react';

const ESTILO_STATUS = {
  ok: { Icone: CheckCircle2, cor: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200', rotulo: 'OK' },
  atencao: { Icone: AlertTriangle, cor: 'text-amber-600', bg: 'bg-amber-50 border-amber-200', rotulo: 'Atenção' },
  erro: { Icone: XCircle, cor: 'text-red-600', bg: 'bg-red-50 border-red-200', rotulo: 'Bloqueio' },
};

const EXTRAIR_ESCOPO = (obj) => {
  if (!obj || typeof obj !== 'object') return { emp: null, grp: null };
  const reg = obj.registro && typeof obj.registro === 'object' ? obj.registro : null;
  const emp = obj.empresa_id ?? obj.empresaId ?? reg?.empresa_id ?? reg?.empresaId ?? null;
  const grp = obj.group_id ?? obj.groupId ?? reg?.group_id ?? reg?.groupId ?? null;
  return { emp, grp };
};

/**
 * Painel explicativo do motor de validação de fechamento da Central de Vendas 360.
 *
 * @param {object} [props]
 * @param {object|null} [props.validacao]
 * @param {object|null} [props.negociacao]
 * @param {object|null} [props.empresaAtual]
 * @param {object|null} [props.grupoAtual]
 * @param {boolean} [props.permitido=false]
 * @param {boolean} [props.compacto=false]
 */
export default function PainelValidacaoFechamento({
  validacao = null,
  negociacao = null,
  empresaAtual = null,
  grupoAtual = null,
  permitido = false,
  compacto = false,
} = {}) {
  const [aberto, setAberto] = useState(false);

  const empresaId = empresaAtual?.id || null;
  const groupId = grupoAtual?.id || null;
  const negId = negociacao?.chave || negociacao?.id || '';
  const contextoChave = `${groupId || ''}:${empresaId || ''}:${negId}`;

  useEffect(() => {
    setAberto(false);
  }, [contextoChave]);

  if (permitido !== true) {
    return (
      <div
        data-testid="painel-validacao-fechamento-bloqueado"
        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600"
      >
        Sem permissão para visualizar validações de fechamento.
      </div>
    );
  }

  if (!empresaId || !groupId) {
    return (
      <div
        data-testid="painel-validacao-fechamento-contexto-incompleto"
        role="status"
        className="w-full rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
      >
        Selecione um grupo e uma empresa para validar o fechamento.
      </div>
    );
  }

  const escopoNeg = EXTRAIR_ESCOPO(negociacao);
  const escopoVal = EXTRAIR_ESCOPO(validacao);
  const divergente =
    (escopoNeg.emp && String(escopoNeg.emp) !== String(empresaId)) ||
    (escopoNeg.grp && String(escopoNeg.grp) !== String(groupId)) ||
    (escopoVal.emp && String(escopoVal.emp) !== String(empresaId)) ||
    (escopoVal.grp && String(escopoVal.grp) !== String(groupId));

  if (divergente) {
    return (
      <div
        data-testid="painel-validacao-fechamento-contexto-divergente"
        role="alert"
        className="w-full rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
      >
        As regras de fechamento não pertencem ao grupo e empresa vigentes.
      </div>
    );
  }

  const checagens = Array.isArray(validacao?.checagens) ? validacao.checagens : [];
  const erros = Array.isArray(validacao?.erros) ? validacao.erros : [];
  const avisos = Array.isArray(validacao?.avisos) ? validacao.avisos : [];
  const carregando = Boolean(validacao?.carregando);
  const bloqueado = erros.length > 0;

  const corResumo = bloqueado
    ? 'border-red-200 bg-red-50 text-red-700'
    : avisos.length
      ? 'border-amber-200 bg-amber-50 text-amber-700'
      : 'border-sky-200 bg-sky-50/70 text-sky-800';

  const ResumoIcone = bloqueado ? XCircle : avisos.length ? AlertTriangle : CheckCircle2;

  return (
    <div
      data-testid="painel-validacao-fechamento"
      className={`w-full rounded-lg border ${compacto ? '' : 'bg-white'} ${bloqueado ? 'border-red-200' : 'border-sky-200'}`}
    >
      <button
        type="button"
        data-testid="validacao-fechamento-toggle"
        aria-expanded={aberto}
        onClick={() => setAberto((v) => !v)}
        className={`w-full flex items-center gap-2 px-3 py-1.5 text-left rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${corResumo}`}
      >
        <ResumoIcone className="w-4 h-4 shrink-0" />
        <span data-testid="validacao-fechamento-resumo" className="text-xs font-semibold">
          Fechamento:{' '}
          {carregando
            ? 'validando…'
            : bloqueado
              ? `${erros.length} bloqueio(s)`
              : avisos.length
                ? `${avisos.length} atenção(ões)`
                : 'pronto'}
        </span>
        <span className="ml-auto text-[11px] font-medium inline-flex items-center gap-1">
          {aberto ? 'Ocultar' : 'Detalhar'}
          {aberto ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </span>
      </button>

      {aberto && (
        <ul data-testid="validacao-fechamento-lista" className="divide-y divide-slate-100 max-h-48 overflow-auto">
          {checagens.length === 0 && (
            <li
              data-testid="validacao-fechamento-vazio"
              className="px-3 py-2 text-xs text-slate-500 inline-flex items-center gap-1"
            >
              <Info className="w-3.5 h-3.5" /> Nenhuma regra aplicável a esta negociação.
            </li>
          )}
          {checagens.map((checagem, idx) => {
            const estilo = ESTILO_STATUS[checagem?.status] || ESTILO_STATUS.ok;
            const Icone = estilo.Icone;
            const chave = checagem?.chave || String(idx);
            return (
              <li
                key={chave}
                data-testid={`validacao-checagem-${chave}`}
                className="px-3 py-1.5 flex items-start gap-2"
              >
                <Icone className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${estilo.cor}`} />
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-slate-700">{checagem?.titulo || '—'}</p>
                  <p className="text-[11px] text-slate-500 break-words">{checagem?.detalhe || ''}</p>
                  {checagem?.acao && (
                    <p className="text-[11px] font-semibold text-slate-700">
                      Ação necessária: {checagem.acao}
                    </p>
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
