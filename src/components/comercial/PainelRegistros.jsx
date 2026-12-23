// Painel lateral da Central 360 — listagem de registros relacionados (dados reais do ERP)
// (recuperado do Base44: paineis/PainelRegistros.jsx).
// Fail-closed em RBAC, contexto canônico (grupo/empresa) e formatação America/Sao_Paulo.
import React, { useMemo } from 'react';
import { formatCentral360Money } from '@/components/comercial/centralCliente360Money';

const ESTILO_SITUACAO = {
  Pago: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Recebido: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Quitado: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Pendente: 'bg-amber-50 text-amber-800 border-amber-200',
  'Em Aberto': 'bg-amber-50 text-amber-800 border-amber-200',
  Atrasado: 'bg-red-50 text-red-700 border-red-200',
  Vencido: 'bg-red-50 text-red-700 border-red-200',
  Cancelado: 'bg-slate-100 text-slate-500 border-slate-200',
};

function extrairConsistente(candidatos) {
  const valores = candidatos
    .filter((v) => v !== null && v !== undefined && String(v).trim() !== '')
    .map((v) => String(v));
  if (valores.length === 0) return { ok: false, valor: null };
  const primeiro = valores[0];
  if (valores.some((v) => v !== primeiro)) return { ok: false, valor: null };
  return { ok: true, valor: primeiro };
}

function dataCivilValida(anoStr, mesStr, diaStr) {
  const ano = Number(anoStr);
  const mes = Number(mesStr);
  const dia = Number(diaStr);
  if (!Number.isInteger(ano) || !Number.isInteger(mes) || !Number.isInteger(dia)) return false;
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return false;
  const dt = new Date(Date.UTC(ano, mes - 1, dia));
  return dt.getUTCFullYear() === ano && dt.getUTCMonth() === mes - 1 && dt.getUTCDate() === dia;
}

function formatarDataSP(valor) {
  if (typeof valor !== 'string') return '—';
  const str = valor.trim();
  if (!str) return '—';
  const matchLiteral = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (matchLiteral) {
    if (!dataCivilValida(matchLiteral[1], matchLiteral[2], matchLiteral[3])) return '—';
    return `${matchLiteral[3]}/${matchLiteral[2]}/${matchLiteral[1]}`;
  }
  const matchIsoPrefix = str.match(/^(\d{4})-(\d{2})-(\d{2})T/);
  if (matchIsoPrefix && !dataCivilValida(matchIsoPrefix[1], matchIsoPrefix[2], matchIsoPrefix[3])) {
    return '—';
  }
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' }).format(d);
}

function formatarCampo(valor, tipo) {
  if (valor === null || valor === undefined || valor === '') return '—';
  if (tipo === 'moeda') {
    const formatado = formatCentral360Money(valor);
    return formatado === 'Valor não informado' ? '—' : formatado;
  }
  if (tipo === 'data') {
    return formatarDataSP(valor);
  }
  return String(valor);
}

function registroPertenceAoContexto(registro, { empresaId, groupId }) {
  if (!registro || typeof registro !== 'object' || !empresaId || !groupId) return false;
  const inner = registro.registro && typeof registro.registro === 'object' ? registro.registro : null;
  const emp = extrairConsistente([
    registro.empresa_id,
    registro.empresaId,
    inner?.empresa_id,
    inner?.empresaId,
  ]);
  const grp = extrairConsistente([
    registro.group_id,
    registro.groupId,
    inner?.group_id,
    inner?.groupId,
  ]);
  return emp.ok && emp.valor === String(empresaId) && grp.ok && grp.valor === String(groupId);
}

function ValorCampo({ registro, campo }) {
  const bruto = registro?.[campo.key];
  if (campo.tipo === 'situacao') {
    const rotulo = bruto || '—';
    const estilo = ESTILO_SITUACAO[rotulo] || 'bg-slate-100 text-slate-600 border-slate-200';
    return (
      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${estilo}`}>
        {rotulo}
      </span>
    );
  }
  return <>{formatarCampo(bruto, campo.tipo)}</>;
}

/**
 * Listagem lateral de registros relacionados (títulos, estoque, entregas) na Central 360.
 *
 * @param {object} [props]
 * @param {Array<object>} [props.campos=[]]
 * @param {string} [props.vazio='Nenhum registro encontrado.']
 * @param {Array<object>|null} [props.registros=null]
 * @param {boolean} [props.carregando=false]
 * @param {boolean} [props.permitido=false]
 * @param {object|null} [props.empresaAtual=null]
 * @param {object|null} [props.grupoAtual=null]
 * @param {(registro: object) => React.ReactNode} [props.renderAcao]
 */
export default function PainelRegistros({
  campos = [],
  vazio = 'Nenhum registro encontrado.',
  registros = null,
  carregando = false,
  permitido = false,
  empresaAtual = null,
  grupoAtual = null,
  renderAcao,
} = {}) {
  const empresaId = empresaAtual?.id ? String(empresaAtual.id) : null;
  const groupId = grupoAtual?.id ? String(grupoAtual.id) : null;
  const contextoCompleto = Boolean(empresaId && groupId);

  const listaFiltrada = useMemo(() => {
    if (permitido !== true || !contextoCompleto) return [];
    if (!Array.isArray(registros)) return null;
    return registros.filter((registro) =>
      registroPertenceAoContexto(registro, { empresaId, groupId })
    );
  }, [permitido, contextoCompleto, registros, empresaId, groupId]);

  if (permitido !== true) {
    return (
      <p data-testid="painel-registros-bloqueado" className="text-xs text-slate-600">
        Sem permissão para consultar estes registros.
      </p>
    );
  }

  if (!contextoCompleto) {
    return (
      <p data-testid="painel-registros-contexto-incompleto" role="status" className="text-xs text-amber-800">
        Selecione um grupo e uma empresa para exibir os registros.
      </p>
    );
  }

  if (carregando) {
    return (
      <p data-testid="painel-registros-carregando" className="text-xs text-slate-500">
        Carregando…
      </p>
    );
  }

  if (listaFiltrada === null) {
    return (
      <p data-testid="painel-registros-indisponivel" className="text-xs text-slate-500">
        Registros indisponíveis no momento.
      </p>
    );
  }

  if (!listaFiltrada.length) {
    return (
      <p data-testid="painel-registros-vazio" className="text-xs text-slate-500">
        {vazio}
      </p>
    );
  }

  const camposSeguros = Array.isArray(campos) ? campos : [];

  return (
    <div data-testid="painel-registros-lista" className="w-full space-y-2">
      {listaFiltrada.map((registro, idx) => (
        <div
          key={registro.id || String(idx)}
          data-testid={`painel-registro-${registro.id || idx}`}
          className="rounded-lg border border-sky-200 bg-white p-2.5"
        >
          {camposSeguros.map((campo) => (
            <div
              key={campo.key}
              className={
                campo.destaque
                  ? 'text-sm font-semibold text-slate-800 leading-snug'
                  : 'flex items-start justify-between gap-3 text-xs mt-0.5'
              }
            >
              {campo.destaque ? (
                <ValorCampo registro={registro} campo={campo} />
              ) : (
                <>
                  <span className="text-slate-500">{campo.label}</span>
                  <span className="font-medium text-slate-800 text-right tabular-nums">
                    <ValorCampo registro={registro} campo={campo} />
                  </span>
                </>
              )}
            </div>
          ))}
          {typeof renderAcao === 'function' ? renderAcao(registro) : null}
        </div>
      ))}
    </div>
  );
}
