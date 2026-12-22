import React, { useId, useRef, useState } from 'react';
import { CalendarClock, Target, Ticket, TrendingUp } from 'lucide-react';
import { formatCentral360Money } from '@/components/comercial/centralCliente360Money';

const formatarMoedaOuTraco = (valor) => {
  if (valor === null || valor === undefined || valor === '') return '—';
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return '—';
  return formatCentral360Money(numero);
};

const formatarInteiroOuTraco = (valor) => {
  if (valor === null || valor === undefined || valor === '') return '—';
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return '—';
  return String(Math.trunc(numero));
};

const formatarDataCurtaSegura = (valor) => {
  if (!valor) return '—';
  const texto = String(valor).trim();
  const match = texto.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T)/);
  if (match) {
    const ano = Number(match[1]);
    const mes = Number(match[2]);
    const dia = Number(match[3]);
    const dt = new Date(Date.UTC(ano, mes - 1, dia));
    if (
      dt.getUTCFullYear() === ano &&
      dt.getUTCMonth() === mes - 1 &&
      dt.getUTCDate() === dia
    ) {
      return `${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}/${ano}`;
    }
    return '—';
  }
  return '—';
};

const parseMetaNumero = (valor) => {
  if (valor === null || valor === undefined) return NaN;
  const limpo = String(valor).trim().replace(',', '.');
  if (!limpo) return NaN;
  return Number(limpo);
};

function CartaoIndicador({ titulo, valor, Icone, cor, testId }) {
  return (
    <div
      data-testid={testId}
      className="w-full rounded-md border border-sky-200/80 bg-white px-2.5 py-1.5 shadow-2xs"
    >
      <p className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide text-slate-500">
        <Icone className="h-3 w-3 text-sky-600" aria-hidden="true" />
        <span>{titulo}</span>
      </p>
      <p className={`mt-0.5 text-sm font-semibold tabular-nums ${cor}`}>{valor}</p>
    </div>
  );
}

/**
 * Painel lateral de indicadores do vendedor na Central de Vendas 360 (Base44).
 * Fail-closed em RBAC (`permitido !== true`) e exibe `—` quando o dado está indisponível.
 *
 * @param {object} [props]
 * @param {object|null} [props.resumo]
 * @param {Array<object>|null} [props.retornosVencidos]
 * @param {boolean} [props.permitido=false]
 * @param {boolean} [props.podeEditar=false]
 * @param {boolean} [props.isLoading=false]
 * @param {boolean} [props.salvando=false]
 * @param {(valor: number) => (void|Promise<void>)} [props.onSalvarMeta]
 * @param {(painelId: string) => void} [props.onIrParaPainel]
 */
export default function PainelVendedor({
  resumo = null,
  retornosVencidos = null,
  permitido = false,
  podeEditar = false,
  isLoading = false,
  salvando = false,
  onSalvarMeta,
  onIrParaPainel,
} = {}) {
  const inputMetaId = useId();
  const [metaTexto, setMetaTexto] = useState('');
  const [erroMeta, setErroMeta] = useState('');
  const [sucessoMeta, setSucessoMeta] = useState('');
  const [salvandoLocal, setSalvandoLocal] = useState(false);
  const salvandoRef = useRef(false);

  if (permitido !== true) {
    return (
      <section
        data-testid="painel-vendedor-bloqueado"
        className="w-full rounded-md border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600"
      >
        Sem permissão de leitura no módulo Comercial.
      </section>
    );
  }

  if (isLoading) {
    return (
      <section
        data-testid="painel-vendedor-carregando"
        className="w-full rounded-md border border-sky-200 bg-sky-50/40 p-3 text-[11px] text-slate-600"
      >
        Carregando indicadores do vendedor…
      </section>
    );
  }

  const dadosResumo = resumo && typeof resumo === 'object' ? resumo : {};
  const metaDisponivel =
    dadosResumo.meta !== null && dadosResumo.meta !== undefined && dadosResumo.meta !== '';
  const metaAtual = metaDisponivel ? Number(dadosResumo.meta) : NaN;
  const temMeta = Number.isFinite(metaAtual) && metaAtual > 0;

  const totalMesDisponivel =
    dadosResumo.totalMes !== null && dadosResumo.totalMes !== undefined && dadosResumo.totalMes !== '';
  const totalMesNum = totalMesDisponivel ? Number(dadosResumo.totalMes) : NaN;

  const atingimentoDisponivel =
    dadosResumo.atingimento !== null &&
    dadosResumo.atingimento !== undefined &&
    dadosResumo.atingimento !== '';
  const atingimentoCalculado =
    temMeta && atingimentoDisponivel && Number.isFinite(Number(dadosResumo.atingimento))
      ? Number(dadosResumo.atingimento)
      : temMeta && Number.isFinite(totalMesNum)
        ? (totalMesNum / metaAtual) * 100
        : null;

  const aFaltarDisponivel =
    dadosResumo.aFaltar !== null &&
    dadosResumo.aFaltar !== undefined &&
    dadosResumo.aFaltar !== '';
  const aFaltarCalculado =
    temMeta && aFaltarDisponivel && Number.isFinite(Number(dadosResumo.aFaltar))
      ? Number(dadosResumo.aFaltar)
      : temMeta && Number.isFinite(totalMesNum)
        ? Math.max(metaAtual - totalMesNum, 0)
        : null;

  const listaRetornos = Array.isArray(retornosVencidos) ? retornosVencidos : null;
  const emSalvamento = Boolean(salvando) || salvandoLocal;

  const gravarMeta = async () => {
    if (emSalvamento || salvandoRef.current) return;
    setErroMeta('');
    setSucessoMeta('');
    if (podeEditar !== true) {
      setErroMeta('Sem permissão para editar a meta mensal.');
      return;
    }
    const candidato = metaTexto.trim() !== '' ? metaTexto : temMeta ? String(metaAtual) : '';
    const numero = parseMetaNumero(candidato);
    if (!Number.isFinite(numero) || numero <= 0) {
      setErroMeta('Informe um valor de meta maior que zero.');
      return;
    }
    if (typeof onSalvarMeta !== 'function') {
      setErroMeta('Canal de gravação de meta indisponível no momento.');
      return;
    }
    salvandoRef.current = true;
    setSalvandoLocal(true);
    try {
      await onSalvarMeta(numero);
      setMetaTexto('');
      setSucessoMeta('Meta mensal registrada para o seu usuário.');
    } catch (erro) {
      setErroMeta(erro?.message || 'Não foi possível salvar a meta.');
    } finally {
      salvandoRef.current = false;
      setSalvandoLocal(false);
    }
  };

  return (
    <section
      data-testid="painel-vendedor"
      aria-label="Indicadores do vendedor"
      className="w-full space-y-2 rounded-md border border-sky-200 bg-sky-50/40 p-2.5"
    >
      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        <CartaoIndicador
          testId="vendedor-kpi-hoje"
          titulo="Hoje"
          valor={formatarMoedaOuTraco(dadosResumo.totalHoje)}
          Icone={TrendingUp}
          cor="text-emerald-700"
        />
        <CartaoIndicador
          testId="vendedor-kpi-mes"
          titulo="Mês"
          valor={formatarMoedaOuTraco(dadosResumo.totalMes)}
          Icone={TrendingUp}
          cor="text-slate-800"
        />
        <CartaoIndicador
          testId="vendedor-kpi-qtd-mes"
          titulo="Pedidos no mês"
          valor={formatarInteiroOuTraco(dadosResumo.qtdMes)}
          Icone={CalendarClock}
          cor="text-slate-800"
        />
        <CartaoIndicador
          testId="vendedor-kpi-ticket"
          titulo="Ticket médio"
          valor={formatarMoedaOuTraco(dadosResumo.ticket)}
          Icone={Ticket}
          cor="text-slate-800"
        />
      </div>

      <div
        data-testid="vendedor-meta-box"
        className="w-full space-y-1.5 rounded-md border border-sky-200/80 bg-white p-2.5"
      >
        <p className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
          <Target className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
          <span>Meta do mês</span>
        </p>

        {temMeta ? (
          <>
            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600">
              <span>
                {formatarMoedaOuTraco(dadosResumo.totalMes)} de {formatarMoedaOuTraco(metaAtual)}
              </span>
              <span
                data-testid="vendedor-meta-atingimento"
                className="font-semibold tabular-nums text-slate-800"
              >
                {atingimentoCalculado !== null ? `${atingimentoCalculado.toFixed(1)}%` : '—'}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded bg-slate-100">
              <div
                className={`h-full ${
                  atingimentoCalculado !== null && atingimentoCalculado >= 100
                    ? 'bg-emerald-500'
                    : 'bg-sky-500'
                }`}
                style={{
                  width: `${
                    atingimentoCalculado !== null
                      ? Math.max(0, Math.min(atingimentoCalculado, 100))
                      : 0
                  }%`,
                }}
              />
            </div>
            <p className="text-[10px] text-slate-500">
              {atingimentoCalculado === null
                ? 'Aguardando total do mês para calcular atingimento.'
                : atingimentoCalculado >= 100
                  ? 'Meta atingida no mês.'
                  : `Faltam ${formatarMoedaOuTraco(aFaltarCalculado)} para a meta.`}
            </p>
          </>
        ) : (
          <p className="text-[11px] text-slate-500">
            Meta ainda não configurada para o seu usuário.
          </p>
        )}

        {podeEditar === true && (
          <div className="space-y-1 pt-0.5">
            <label htmlFor={inputMetaId} className="sr-only">
              Meta mensal (R$)
            </label>
            <div className="flex w-full items-center gap-1.5">
              <input
                id={inputMetaId}
                data-testid="vendedor-meta-input"
                type="number"
                min="0"
                step="100"
                value={metaTexto}
                onChange={(evento) => {
                  setMetaTexto(evento.target.value);
                  if (erroMeta) setErroMeta('');
                  if (sucessoMeta) setSucessoMeta('');
                }}
                onKeyDown={(evento) => {
                  if (evento.key === 'Enter') {
                    evento.preventDefault();
                    if (!emSalvamento && !salvandoRef.current) {
                      gravarMeta();
                    }
                  }
                }}
                readOnly={emSalvamento}
                placeholder={temMeta ? String(metaAtual) : 'Meta mensal (R$)'}
                className="h-7 w-full rounded border border-sky-200 bg-white px-2 text-[11px] text-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              />
              <button
                type="button"
                data-testid="vendedor-meta-salvar"
                onClick={gravarMeta}
                disabled={emSalvamento}
                className="h-7 shrink-0 rounded-md border border-sky-300 bg-sky-50 px-2.5 text-[11px] font-semibold text-sky-800 hover:bg-sky-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-60"
              >
                {emSalvamento ? 'Salvando…' : 'Salvar'}
              </button>
            </div>
            {erroMeta && (
              <p role="alert" data-testid="vendedor-meta-erro" className="text-[10px] text-red-600">
                {erroMeta}
              </p>
            )}
            {sucessoMeta && (
              <p
                role="status"
                data-testid="vendedor-meta-sucesso"
                className="text-[10px] text-emerald-700"
              >
                {sucessoMeta}
              </p>
            )}
          </div>
        )}
      </div>

      <div
        data-testid="vendedor-retornos-box"
        className="w-full rounded-md border border-sky-200/80 bg-white p-2.5"
      >
        <p className="mb-1 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
          <CalendarClock className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
          <span>
            Clientes para retornar ({listaRetornos === null ? '—' : listaRetornos.length})
          </span>
        </p>

        {listaRetornos === null ? (
          <p className="text-[11px] text-slate-500">Retornos indisponíveis no momento.</p>
        ) : listaRetornos.length === 0 ? (
          <p className="text-[11px] text-slate-500">Nenhum retorno vencido para o seu usuário.</p>
        ) : (
          <ul className="space-y-1">
            {listaRetornos.slice(0, 4).map((interacao, indice) => (
              <li
                key={interacao?.id || `ret-${indice}`}
                className="flex items-center justify-between gap-2 text-[11px] text-slate-700"
              >
                <span className="truncate">
                  {interacao?.cliente_nome || interacao?.titulo || '—'}
                </span>
                <span className="shrink-0 tabular-nums text-slate-500">
                  {formatarDataCurtaSegura(interacao?.data_proxima_acao)}
                </span>
              </li>
            ))}
          </ul>
        )}

        {listaRetornos !== null && listaRetornos.length > 0 && (
          <button
            type="button"
            data-testid="vendedor-ver-retornos"
            onClick={() => onIrParaPainel?.('retornos')}
            className="mt-1.5 inline-flex items-center rounded-md border border-sky-300 bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-800 hover:bg-sky-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            Ver todos os retornos
          </button>
        )}
      </div>
    </section>
  );
}
