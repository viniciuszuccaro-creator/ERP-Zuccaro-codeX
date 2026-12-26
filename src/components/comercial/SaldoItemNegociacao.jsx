// Linha de saldos oficiais do item na Central 360 — somente leitura, cada domínio sujeito à sua permissão
// (recuperado do Base44: SaldoItemNegociacao.jsx).
// Fail-closed em RBAC granular e contexto canônico (grupo/empresa).
import React from 'react';
import { formatCentral360Money } from '@/components/comercial/centralCliente360Money';

function extrairConsistente(candidatos) {
  const valores = candidatos
    .filter((v) => v !== null && v !== undefined && String(v).trim() !== '')
    .map((v) => String(v));
  if (valores.length === 0) return { ok: true, vazio: true, valor: null };
  const primeiro = valores[0];
  if (valores.some((v) => v !== primeiro)) return { ok: false, vazio: false, valor: null };
  return { ok: true, vazio: false, valor: primeiro };
}

function parseNumeroEstrito(valor) {
  if (valor === null || valor === undefined || typeof valor === 'boolean') return null;
  if (typeof valor === 'string' && valor.trim() === '') return null;
  const num = Number(valor);
  return Number.isFinite(num) ? num : null;
}

/**
 * Exibe os saldos oficiais somente leitura de um item da Central 360 por domínio autorizado.
 *
 * @param {object} [props]
 * @param {object|null} [props.saldo]
 * @param {object} [props.permissoes]
 * @param {boolean} [props.fabricacao=false]
 * @param {object|null} [props.empresaAtual]
 * @param {object|null} [props.grupoAtual]
 */
export default function SaldoItemNegociacao({
  saldo = null,
  permissoes = {
    separacao: false,
    producao: false,
    entregas: false,
    fiscal: false,
    financeiro: false,
  },
  fabricacao = false,
  empresaAtual = null,
  grupoAtual = null,
} = {}) {
  const empresaId = empresaAtual?.id ? String(empresaAtual.id) : null;
  const groupId = grupoAtual?.id ? String(grupoAtual.id) : null;

  if (permissoes?.carregando) {
    return (
      <p data-testid="saldo-item-carregando" className="px-3 py-1 text-[11px] text-slate-500">
        Carregando permissões de saldo…
      </p>
    );
  }

  if (!empresaId || !groupId) {
    return (
      <p
        data-testid="saldo-item-contexto-incompleto"
        role="status"
        className="px-3 py-1 text-[11px] text-amber-800 bg-amber-50/70"
      >
        Selecione um grupo e uma empresa para consultar os saldos do item.
      </p>
    );
  }

  if (!saldo || typeof saldo !== 'object') {
    return (
      <p data-testid="saldo-item-indisponivel" className="px-3 py-1 text-[11px] text-slate-500">
        Saldo do item indisponível.
      </p>
    );
  }

  const empSaldo = extrairConsistente([saldo.empresa_id, saldo.empresaId]);
  const grpSaldo = extrairConsistente([saldo.group_id, saldo.groupId]);
  const divergente =
    !empSaldo.ok ||
    !grpSaldo.ok ||
    empSaldo.vazio ||
    grpSaldo.vazio ||
    empSaldo.valor !== empresaId ||
    grpSaldo.valor !== groupId;

  if (divergente) {
    return (
      <p
        data-testid="saldo-item-contexto-divergente"
        role="alert"
        className="px-3 py-1 text-[11px] text-amber-800 bg-amber-50"
      >
        O saldo informado não possui grupo e empresa comprovados para o contexto vigente.
      </p>
    );
  }

  const unidade = saldo.unidade ? ` ${saldo.unidade}` : '';
  const numero = (valor) => {
    const parsed = parseNumeroEstrito(valor);
    return parsed === null
      ? 'Sem vínculo verificável'
      : `${parsed.toLocaleString('pt-BR', { maximumFractionDigits: 6 })}${unidade}`;
  };
  const moeda = (valor) => {
    const parsed = parseNumeroEstrito(valor);
    return parsed === null ? 'Sem vínculo verificável' : formatCentral360Money(parsed);
  };

  const p = permissoes || {};
  const campos = [
    ...(p.separacao === true
      ? [
          ['Separada', numero(saldo.separada)],
          ['Conferida', numero(saldo.conferida)],
        ]
      : []),
    ...(p.producao === true && fabricacao
      ? [['Produzida', numero(saldo.produzida)]]
      : []),
    ...(p.entregas === true
      ? [
          ['Entregue', numero(saldo.entregue)],
          ['Retirada', numero(saldo.retirada)],
          ['Saldo a atender', numero(saldo.saldo_atender)],
        ]
      : []),
    ...(p.fiscal === true
      ? [
          ['Faturada', numero(saldo.faturada)],
          ['Saldo a faturar', numero(saldo.saldo_faturar)],
        ]
      : []),
    ...(p.financeiro === true
      ? [
          ['Valor faturado', moeda(saldo.valor_faturado)],
          ['Cobrado', moeda(saldo.cobrado)],
          ['Saldo a cobrar', moeda(saldo.saldo_cobrar)],
        ]
      : []),
  ];

  const cobradoValido = parseNumeroEstrito(saldo.cobrado) !== null;

  return (
    <div
      data-testid="saldo-item-negociacao"
      className="w-full h-full border-b border-sky-200 bg-sky-50/40 px-3 py-2 text-[11px]"
    >
      <dl className="flex flex-wrap gap-x-5 gap-y-1">
        {campos.map(([label, valor]) => (
          <div key={label}>
            <dt className="inline text-slate-500">{label}: </dt>
            <dd className="inline font-medium text-slate-800">{valor}</dd>
          </div>
        ))}
      </dl>
      {!campos.length && (
        <p data-testid="saldo-item-sem-permissao" className="text-slate-600">
          Sem permissão para consultar saldos dos módulos proprietários.
        </p>
      )}
      {p.financeiro === true && cobradoValido && (
        <p data-testid="saldo-item-nota-rateio" className="mt-1 text-slate-500">
          Cobrança rateada pelos títulos do pedido, na proporção da quantidade faturada de cada item.
        </p>
      )}
      {Boolean(saldo.divergencia) && (
        <p data-testid="saldo-item-divergencia" role="alert" className="mt-1 font-medium text-red-700">
          Divergência nas quantidades oficiais. Revise os vínculos no módulo responsável.
        </p>
      )}
    </div>
  );
}
