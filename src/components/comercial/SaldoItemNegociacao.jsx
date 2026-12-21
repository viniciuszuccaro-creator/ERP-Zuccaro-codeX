// Linha de saldos oficiais do item da Central 360 (recuperado do Base44: SaldoItemNegociacao.jsx).
// Somente leitura, fail-closed por domínio (separação, produção, entregas, fiscal, financeiro).
// Nunca exibe zero para vínculo nulo: mostra "Sem vínculo verificável".
import React from 'react';
import { formatCentral360Money } from './centralCliente360Money';

const PERMISSOES_PADRAO = Object.freeze({
  separacao: false,
  producao: false,
  entregas: false,
  fiscal: false,
  financeiro: false,
});

export default function SaldoItemNegociacao({
  saldo = null,
  permissoes = PERMISSOES_PADRAO,
  fabricacao = false,
}) {
  if (!saldo) {
    return (
      <p data-testid="saldo-item-indisponivel" className="px-3 py-1.5 text-[11px] text-slate-500">
        Saldo do item indisponível.
      </p>
    );
  }

  const p = Object.fromEntries(Object.keys(PERMISSOES_PADRAO).map((dominio) => [dominio, permissoes?.[dominio] === true]));
  const possuiDivergenciaVisivel = Object.keys(p).some((dominio) =>
    p[dominio] && (dominio !== 'producao' || fabricacao === true) && saldo.divergencias_por_dominio?.[dominio] === true
  );
  const unidade = saldo.unidade || 'UN';
  const numero = (valor) => {
    if (valor == null) return 'Sem vínculo verificável';
    const decimal = typeof valor === 'string' || typeof valor === 'number' ? String(valor).trim() : '';
    if (decimal.length > 128 || !/^\d+(?:\.\d{1,6})?$/.test(decimal)) return 'Quantidade indisponível';
    const [parteInteira, parteDecimal = ''] = decimal.split('.');
    const inteiro = BigInt(parteInteira);
    if (inteiro > 999_999_999_999n) return 'Quantidade indisponível';
    const fracao = parteDecimal.replace(/0+$/, '');
    return `${inteiro.toLocaleString('pt-BR')}${fracao ? `,${fracao}` : ''} ${unidade}`;
  };
  const moeda = (valor) => (valor == null ? 'Sem vínculo verificável' : formatCentral360Money(valor));

  const campos = [
    ...(p.separacao ? [['Separada', numero(saldo.separada)], ['Conferida', numero(saldo.conferida)]] : []),
    ...(p.producao && fabricacao === true ? [['Produzida', numero(saldo.produzida)]] : []),
    ...(p.entregas ? [
      ['Entregue', numero(saldo.entregue)],
      ['Retirada', numero(saldo.retirada)],
      ['Saldo a atender', numero(saldo.saldo_atender)],
    ] : []),
    ...(p.fiscal ? [['Faturada', numero(saldo.faturada)], ['Saldo a faturar', numero(saldo.saldo_faturar)]] : []),
    ...(p.financeiro ? [
      ['Valor faturado', moeda(saldo.valor_faturado)],
      ['Cobrado', moeda(saldo.cobrado)],
      ['Saldo a cobrar', moeda(saldo.saldo_cobrar)],
    ] : []),
  ];

  return (
    <div
      data-testid="saldo-item-negociacao"
      className="w-full h-full border-b border-sky-200 bg-sky-50/50 px-3 py-2 text-[11px]"
    >
      {campos.length > 0 ? (
        <dl className="flex flex-wrap gap-x-5 gap-y-1">
          {campos.map(([label, valor]) => (
            <div key={label} data-campo-saldo={label}>
              <dt className="inline text-slate-600">{label}: </dt>
              <dd className="inline font-medium text-slate-900">{valor}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p data-testid="saldo-item-sem-permissao" className="text-slate-600">
          Sem permissão para consultar saldos dos módulos proprietários.
        </p>
      )}
      {p.financeiro && saldo.cobrado != null && (
        <p className="mt-1 text-slate-600">
          Cobrança rateada pelos títulos do pedido, na proporção da quantidade faturada de cada item.
        </p>
      )}
      {possuiDivergenciaVisivel && (
        <p role="alert" data-testid="saldo-item-divergencia" className="mt-1 font-medium text-red-700">
          Divergência nas quantidades oficiais. Revise os vínculos no módulo responsável.
        </p>
      )}
    </div>
  );
}
