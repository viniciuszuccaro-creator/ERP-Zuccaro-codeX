// Cabeçalho compacto da negociação na Central 360 (recuperado do Base44: HeaderNegociacao.jsx).
// Exibe empresa/grupo, número, cliente, vendedor, obra, canal, situação, edição inline de
// validade/condição/prazo quando permitido e status de salvamento, com tema azul-claro.
import React from 'react';
import { Building2, Hash, MapPin, Radio, User } from 'lucide-react';

const ESTILO_SITUACAO = Object.freeze({
  aberto: 'bg-slate-100 text-slate-700 border-slate-200',
  aguardando: 'bg-amber-100 text-amber-800 border-amber-200',
  aprovacao: 'bg-purple-100 text-purple-800 border-purple-200',
  producao: 'bg-orange-100 text-orange-800 border-orange-200',
  entrega: 'bg-sky-100 text-sky-800 border-sky-200',
  retira: 'bg-teal-100 text-teal-800 border-teal-200',
  acompanhamento: 'bg-blue-100 text-blue-800 border-blue-200',
  fechado: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  entregue: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  encerrado: 'bg-slate-100 text-slate-700 border-slate-200',
  cancelado: 'bg-red-100 text-red-800 border-red-200',
});

const SP_FMT = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' });

const dataCalendarioValida = (ano, mes, dia) => {
  const dt = new Date(Date.UTC(ano, mes - 1, dia));
  return dt.getUTCFullYear() === ano && dt.getUTCMonth() === mes - 1 && dt.getUTCDate() === dia;
};

const dataCurtaSP = (valor) => {
  if (!valor) return '—';
  if (typeof valor === 'string') {
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/.exec(valor.trim());
    if (m) {
      const [ano, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])];
      if (!dataCalendarioValida(ano, mes, dia)) return '—';
      if (/^\d{4}-\d{2}-\d{2}$/.test(valor.trim())) {
        return `${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}/${ano}`;
      }
    }
  }
  const d = valor instanceof Date ? valor : new Date(valor);
  return Number.isNaN(d.getTime()) ? '—' : SP_FMT.format(d);
};

function Chip({ icon: Icon, children, testId }) {
  return (
    <span
      data-testid={testId}
      className="inline-flex items-center gap-1.5 rounded-md bg-white border border-sky-200 px-2 py-1 text-xs text-slate-700"
    >
      <Icon className="w-3.5 h-3.5 text-sky-600 shrink-0" aria-hidden />
      {children}
    </span>
  );
}

export default function HeaderNegociacao({
  negociacao = {},
  empresa = null,
  grupo = null,
  sujo = false,
  salvando = false,
  dados = {},
  onAlterar = null,
}) {
  const nomeEmpresa = empresa?.nome_fantasia || empresa?.razao_social || empresa?.nome;
  const nomeGrupo = grupo?.nome_do_grupo || grupo?.nome;
  const contexto = nomeEmpresa || nomeGrupo || 'Grupo não selecionado';
  const estiloSituacao = ESTILO_SITUACAO[negociacao?.grupo] || ESTILO_SITUACAO.aberto;

  return (
    <div
      data-testid="header-negociacao"
      className="w-full rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 flex flex-wrap items-center gap-2"
    >
      <span
        data-testid="header-neg-contexto"
        className="inline-flex items-center gap-1.5 rounded-md bg-sky-600 px-2 py-1 text-xs font-semibold text-white"
      >
        <Building2 className="w-3.5 h-3.5" aria-hidden />
        {contexto}
      </span>

      <Chip icon={Hash} testId="header-neg-numero">{negociacao?.numero || 'Sem número'}</Chip>
      <Chip icon={User} testId="header-neg-cliente">{negociacao?.cliente_nome || 'Cliente não informado'}</Chip>
      <Chip icon={User} testId="header-neg-vendedor">Vendedor: {negociacao?.vendedor || '—'}</Chip>
      {Boolean(negociacao?.obra) && <Chip icon={MapPin} testId="header-neg-obra">{negociacao.obra}</Chip>}
      <Chip icon={Radio} testId="header-neg-canal">{negociacao?.canal || '—'}</Chip>

      <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-semibold ${estiloSituacao}`}>
        {negociacao?.situacao || 'Pendente'}
      </span>

      {typeof onAlterar === 'function' ? (
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <label className="inline-flex items-center gap-1">
            Validade
            <input
              aria-label="Validade da proposta"
              data-testid="header-neg-validade-input"
              type="date"
              className="rounded border border-sky-200 bg-white px-1.5 py-1 text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              value={dados?.data_validade || ''}
              onChange={(e) => onAlterar('data_validade', e.target.value)}
            />
          </label>
          <label className="inline-flex items-center gap-1">
            Condição
            <input
              aria-label="Condição de pagamento"
              data-testid="header-neg-condicao-input"
              className="w-28 rounded border border-sky-200 bg-white px-1.5 py-1 text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              value={dados?.condicoes_pagamento || ''}
              onChange={(e) => onAlterar('condicoes_pagamento', e.target.value)}
            />
          </label>
          <label className="inline-flex items-center gap-1">
            Prazo
            <input
              aria-label="Prazo de entrega"
              data-testid="header-neg-prazo-input"
              className="w-24 rounded border border-sky-200 bg-white px-1.5 py-1 text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              value={dados?.prazo_entrega || ''}
              onChange={(e) => onAlterar('prazo_entrega', e.target.value)}
            />
          </label>
        </div>
      ) : (
        <span data-testid="header-neg-validade-texto" className="text-xs text-slate-600">
          Validade: {dataCurtaSP(negociacao?.validade)}
        </span>
      )}

      <span data-testid="header-neg-status" role="status" className="ml-auto inline-flex items-center gap-1.5 text-xs">
        <span className={`w-2 h-2 rounded-full ${sujo ? 'bg-amber-500' : salvando ? 'bg-sky-500' : 'bg-emerald-500'}`} />
        <span className={sujo ? 'text-amber-800 font-medium' : 'text-slate-600'}>
          {sujo ? 'Alterações não salvas' : salvando ? 'Salvando…' : 'Salvo'}
        </span>
      </span>
    </div>
  );
}
