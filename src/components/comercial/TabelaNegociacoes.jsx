// Grade 1 da Central 360 v6 (recuperado do Base44: TabelaNegociacoes.jsx).
// 12 colunas, cabeçalho fixo, Nº/Cliente fixos, ordenação, redimensionamento,
// tema azul-claro e exibição segura (peso nulo = —, data inválida = —).
import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { formatCentral360Money } from './centralCliente360Money';

export const COLUNAS_TABELA_360 = Object.freeze([
  { id: 'numero', label: 'Nº Orçamento', largura: 112, min: 88, fixa: true },
  { id: 'data', label: 'Data', largura: 88, min: 72 },
  { id: 'codigo_cliente', label: 'Cod Cliente', largura: 96, min: 76 },
  { id: 'cliente', label: 'Nome Cliente', largura: 200, min: 140, fixa: true },
  { id: 'origem', label: 'Origem', largura: 100, min: 76 },
  { id: 'vendedor', label: 'Nome Vendedor', largura: 126, min: 90 },
  { id: 'peso', label: 'Peso', largura: 88, min: 70, alinhamento: 'text-right', titulo: 'Peso total em kg' },
  { id: 'valor', label: 'Valor', largura: 112, min: 88, alinhamento: 'text-right' },
  { id: 'cidade', label: 'Cidade', largura: 116, min: 84 },
  { id: 'condicao', label: 'Condição Pagamento', largura: 144, min: 108 },
  { id: 'situacao', label: 'Situação', largura: 118, min: 96 },
  { id: 'prazo', label: 'Prazo', largura: 120, min: 96 },
]);

const LARGURAS_PADRAO = COLUNAS_TABELA_360.reduce((acc, c) => {
  acc[c.id] = c.largura;
  return acc;
}, {});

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

function formatarDataSP(valor) {
  if (!valor) return '—';
  if (typeof valor === 'string') {
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/.exec(valor.trim());
    if (m) {
      const [ano, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])];
      const dt = new Date(Date.UTC(ano, mes - 1, dia));
      if (dt.getUTCFullYear() !== ano || dt.getUTCMonth() !== mes - 1 || dt.getUTCDate() !== dia) return '—';
      if (/^\d{4}-\d{2}-\d{2}$/.test(valor.trim())) {
        return `${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}/${ano}`;
      }
    }
  }
  const d = valor instanceof Date ? valor : new Date(valor);
  return Number.isNaN(d.getTime()) ? '—' : SP_FMT.format(d);
}

const valorOrdenacao = (negociacao, campo, clientesPorId, pesos = {}) => {
  const cliente = clientesPorId[negociacao?.cliente_id] || {};
  switch (campo) {
    case 'numero': return negociacao?.numero || '';
    case 'cliente': return negociacao?.cliente_nome || '';
    case 'data': return new Date(negociacao?.data || 0).getTime() || 0;
    case 'prazo': return negociacao?.prazo || '';
    case 'vendedor': return negociacao?.vendedor || '';
    case 'origem': return negociacao?.canal || '';
    case 'cidade': return cliente.cidade || cliente.endereco_cidade || '';
    case 'codigo_cliente': return cliente.codigo || '';
    case 'peso': {
      const kg = pesos[negociacao?.chave]?.kg ?? negociacao?.registro?.peso_total_kg ?? negociacao?.registro?.peso_total;
      return kg != null && Number.isFinite(Number(kg)) ? Number(kg) : -1;
    }
    case 'valor': return Number(negociacao?.totais?.total || 0);
    case 'condicao': return negociacao?.condicao_pagamento || '';
    case 'situacao': return negociacao?.situacao || '';
    default: return '';
  }
};

export default function TabelaNegociacoes({
  negociacoes = [],
  clientes = [],
  selecionada = null,
  onSelect,
  onAbrir,
  carregando = false,
  erro = '',
  larguras = {},
  onLargura,
  ordenacao = null,
  onOrdenacao,
  pesos = {},
}) {
  const [rascunho, setRascunho] = useState(null);
  const [ordenacaoLocal, setOrdenacaoLocal] = useState({ campo: 'data', direcao: 'desc' });

  const largurasEfetivas = { ...LARGURAS_PADRAO, ...larguras, ...(rascunho || {}) };
  const larguraDe = (id) => largurasEfetivas[id] || LARGURAS_PADRAO[id];
  const larguraTotal = COLUNAS_TABELA_360.reduce((soma, c) => soma + larguraDe(c.id), 0);
  const deslocamentoCliente = larguraDe('numero');
  const ordenacaoAtual = ordenacao || ordenacaoLocal;

  const clientesPorId = useMemo(
    () => (Array.isArray(clientes) ? clientes : []).reduce((acc, c) => {
      if (c?.id) acc[c.id] = c;
      return acc;
    }, {}),
    [clientes]
  );

  const ordenadas = useMemo(() => {
    const lista = Array.isArray(negociacoes) ? [...negociacoes] : [];
    lista.sort((a, b) => {
      const va = valorOrdenacao(a, ordenacaoAtual.campo, clientesPorId, pesos);
      const vb = valorOrdenacao(b, ordenacaoAtual.campo, clientesPorId, pesos);
      const cmp = typeof va === 'number' && typeof vb === 'number'
        ? va - vb
        : String(va).localeCompare(String(vb), 'pt-BR');
      return ordenacaoAtual.direcao === 'asc' ? cmp : -cmp;
    });
    return lista;
  }, [negociacoes, ordenacaoAtual, clientesPorId, pesos]);

  const ordenar = (campo) => {
    const proxima = ordenacaoAtual.campo === campo
      ? { campo, direcao: ordenacaoAtual.direcao === 'asc' ? 'desc' : 'asc' }
      : { campo, direcao: 'asc' };
    if (onOrdenacao) onOrdenacao(proxima);
    else setOrdenacaoLocal(proxima);
  };

  const redimensionar = (evento, coluna) => {
    evento.preventDefault();
    evento.stopPropagation();
    const inicioX = evento.clientX;
    const larguraInicial = larguraDe(coluna.id);
    let ultima = larguraInicial;
    const mover = (mov) => {
      ultima = Math.round(Math.max(coluna.min || 64, larguraInicial + (mov.clientX - inicioX)));
      setRascunho((atual) => ({ ...(atual || {}), [coluna.id]: ultima }));
    };
    const soltar = () => {
      document.removeEventListener('mousemove', mover);
      document.removeEventListener('mouseup', soltar);
      setRascunho(null);
      onLargura?.(coluna.id, ultima);
    };
    document.addEventListener('mousemove', mover);
    document.addEventListener('mouseup', soltar);
  };

  return (
    <div
      data-testid="tabela-negociacoes-360"
      className="w-full h-full min-h-0 flex-1 overflow-auto rounded-lg border border-sky-200 bg-white"
    >
      <table className="border-collapse text-xs" style={{ width: `${larguraTotal}px`, minWidth: '100%' }}>
        <thead className="sticky top-0 z-20 bg-sky-50 border-b border-sky-200">
          <tr>
            {COLUNAS_TABELA_360.map((col) => {
              const w = larguraDe(col.id);
              const stickyLeft = col.id === 'numero' ? 0 : col.id === 'cliente' ? deslocamentoCliente : undefined;
              const ativo = ordenacaoAtual.campo === col.id;
              const SortIcon = ativo ? (ordenacaoAtual.direcao === 'asc' ? ArrowUp : ArrowDown) : ChevronsUpDown;
              return (
                <th
                  key={col.id}
                  scope="col"
                  title={col.titulo || col.label}
                  style={{
                    width: `${w}px`,
                    minWidth: `${w}px`,
                    ...(stickyLeft !== undefined ? { position: 'sticky', left: `${stickyLeft}px`, zIndex: 30 } : {}),
                  }}
                  className={`relative px-2 py-2 font-semibold text-slate-700 bg-sky-50 border-r border-sky-100 select-none ${col.alinhamento || 'text-left'}`}
                >
                  <button
                    type="button"
                    data-sort-col={col.id}
                    onClick={() => ordenar(col.id)}
                    className="inline-flex items-center gap-1 hover:text-sky-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded"
                  >
                    <span>{col.label}</span>
                    <SortIcon className="w-3 h-3 text-slate-400" aria-hidden />
                  </button>
                  <span
                    role="separator"
                    aria-orientation="vertical"
                    onMouseDown={(e) => redimensionar(e, col)}
                    className="absolute right-0 top-0 h-full w-1 cursor-col-resize hover:bg-sky-400"
                  />
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-sky-100">
          {carregando && (
            <tr>
              <td colSpan={COLUNAS_TABELA_360.length} className="px-3 py-6 text-center text-slate-500">
                Carregando negociações…
              </td>
            </tr>
          )}
          {!carregando && Boolean(erro) && (
            <tr>
              <td colSpan={COLUNAS_TABELA_360.length} role="alert" className="px-3 py-6 text-center font-medium text-red-700 bg-red-50">
                {erro}
              </td>
            </tr>
          )}
          {!carregando && !erro && !ordenadas.length && (
            <tr>
              <td colSpan={COLUNAS_TABELA_360.length} className="px-3 py-6 text-center text-slate-500">
                Nenhuma negociação encontrada neste filtro.
              </td>
            </tr>
          )}
          {!carregando && !erro && ordenadas.map((neg) => {
            const cli = clientesPorId[neg.cliente_id] || {};
            const sel = selecionada?.chave === neg.chave;
            const kgBruto = pesos[neg.chave]?.kg ?? neg.registro?.peso_total_kg ?? neg.registro?.peso_total;
            const temKg = kgBruto != null && Number.isFinite(Number(kgBruto)) && Number(kgBruto) > 0;
            const rowBg = sel ? 'bg-sky-100/80' : 'bg-white hover:bg-sky-50/50';
            const estiloSit = ESTILO_SITUACAO[neg.grupo] || ESTILO_SITUACAO.aberto;

            return (
              <tr
                key={neg.chave}
                data-neg-chave={neg.chave}
                aria-selected={sel}
                onClick={() => onSelect?.(neg)}
                onDoubleClick={() => onAbrir?.(neg)}
                className={`cursor-pointer transition-colors ${rowBg}`}
              >
                <td
                  className={`px-2 py-1.5 font-semibold text-sky-800 border-r border-sky-100 ${rowBg}`}
                  style={{ position: 'sticky', left: 0, zIndex: 10 }}
                >
                  {neg.numero || '—'}
                </td>
                <td className="px-2 py-1.5 text-slate-600 border-r border-sky-100">{formatarDataSP(neg.data)}</td>
                <td className="px-2 py-1.5 text-slate-600 border-r border-sky-100">{cli.codigo || '—'}</td>
                <td
                  className={`px-2 py-1.5 font-medium text-slate-900 border-r border-sky-100 truncate max-w-[220px] ${rowBg}`}
                  style={{ position: 'sticky', left: `${deslocamentoCliente}px`, zIndex: 10 }}
                  title={neg.cliente_nome}
                >
                  {neg.cliente_nome || '—'}
                </td>
                <td className="px-2 py-1.5 text-slate-600 border-r border-sky-100">{neg.canal || '—'}</td>
                <td className="px-2 py-1.5 text-slate-600 border-r border-sky-100">{neg.vendedor || '—'}</td>
                <td className="px-2 py-1.5 text-right text-slate-700 border-r border-sky-100">
                  {temKg ? `${Number(kgBruto).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg` : '—'}
                </td>
                <td className="px-2 py-1.5 text-right font-semibold text-slate-900 border-r border-sky-100">
                  {formatCentral360Money(neg.totais?.total || 0)}
                </td>
                <td className="px-2 py-1.5 text-slate-600 border-r border-sky-100">{cli.cidade || cli.endereco_cidade || '—'}</td>
                <td className="px-2 py-1.5 text-slate-600 border-r border-sky-100">{neg.condicao_pagamento || '—'}</td>
                <td className="px-2 py-1.5 border-r border-sky-100">
                  <span className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold ${estiloSit}`}>
                    {neg.situacao || '—'}
                  </span>
                </td>
                <td className="px-2 py-1.5 text-slate-600">{neg.prazo || '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
