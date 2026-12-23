// Diálogo de desmembramento ou duplicação de orçamento na Central 360
// (recuperado do Base44: DesmembrarDialog.jsx).
// Exige conferência explícita (cliente, empresa e itens), suporta retomada segura
// sem reenviar criação já iniciada e reutiliza formatCentral360Money.
import React, { useEffect, useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatCentral360Money } from './centralCliente360Money';

const ITENS_VAZIOS = [];

export default function DesmembrarDialog({
  aberto = false,
  onOpenChange,
  itens = ITENS_VAZIOS,
  onConfirmar,
  executando = false,
  modo = 'desmembrar',
  erro = '',
  controle = null,
}) {
  const lista = useMemo(
    () => (Array.isArray(itens) && itens.length > 0 ? itens : ITENS_VAZIOS),
    [itens]
  );
  const [marcados, setMarcados] = useState([]);
  const [revisado, setRevisado] = useState(false);
  const duplicar = modo === 'duplicar';
  const retomando = Boolean(controle && controle.fase !== 'concluida');
  const acaoCorreta = !retomando || controle.acao === modo;
  const indicesChave =
    Array.isArray(controle?.indices) && controle.indices.length > 0
      ? JSON.stringify(controle.indices)
      : '';
  const indicesRetomada = useMemo(() => {
    if (!indicesChave) return ITENS_VAZIOS;
    try {
      const parsed = JSON.parse(indicesChave);
      return Array.isArray(parsed) ? parsed : ITENS_VAZIOS;
    } catch {
      return ITENS_VAZIOS;
    }
  }, [indicesChave]);

  useEffect(() => {
    if (aberto) {
      setMarcados(
        lista
          .filter((_, i) => duplicar || (retomando && indicesRetomada.includes(i)))
          .map((item) => item.id)
      );
      setRevisado(false);
    }
  }, [aberto, modo, controle?.operacao_id, duplicar, retomando, lista, indicesRetomada]);

  const selecionados = useMemo(() => new Set(marcados), [marcados]);
  const totalMover = lista
    .filter((item) => selecionados.has(item.id))
    .reduce((soma, item) => soma + Number(item?.valor_total || 0), 0);

  const alternar = (id) => {
    setMarcados((atual) => (atual.includes(id) ? atual.filter((valor) => valor !== id) : [...atual, id]));
  };

  const exigeItensMarcados = controle?.fase !== 'vinculada';
  const retomadaIndicesValidos =
    !retomando ||
    !exigeItensMarcados ||
    (indicesRetomada.length > 0 &&
      new Set(indicesRetomada).size === indicesRetomada.length &&
      indicesRetomada.every((idx) => Number.isInteger(idx) && idx >= 0 && idx < lista.length) &&
      marcados.length === indicesRetomada.length);
  const selecaoRetomadaInvalida =
    retomando && acaoCorreta && exigeItensMarcados && !retomadaIndicesValidos;
  const podeConfirmar =
    !executando &&
    (!exigeItensMarcados || marcados.length > 0) &&
    retomadaIndicesValidos &&
    revisado &&
    acaoCorreta;

  return (
    <Dialog open={Boolean(aberto)} onOpenChange={(valor) => { if (!executando) onOpenChange?.(valor); }}>
      <DialogContent
        className="w-full max-w-xl max-h-[90dvh] flex flex-col border-sky-200 bg-white"
        data-testid="desmembrar-dialog"
      >
        <DialogHeader>
          <DialogTitle className="text-slate-900">
            {duplicar ? 'Duplicar orçamento' : 'Desmembrar itens'}
          </DialogTitle>
          <DialogDescription className="text-slate-600">
            {duplicar
              ? 'Copia os itens salvos para uma nova proposta pendente, sem alterar a origem.'
              : 'Move os itens marcados para uma nova proposta pendente do mesmo cliente e empresa.'}
            {' '}Preços e descontos vêm da origem e serão revalidados no fechamento; aprovações e assinaturas não são copiadas.
          </DialogDescription>
        </DialogHeader>

        {controle?.fase === 'vinculada' && (
          <p className="text-xs text-slate-600">
            Os itens já foram transferidos. A confirmação abaixo apenas conclui os vínculos, sem mover novamente.
          </p>
        )}

        <div className="w-full max-h-72 overflow-auto rounded-md border border-sky-200 divide-y divide-slate-100">
          {lista.map((item) => {
            const itemCheckId = `desmembrar-item-${item.id}`;
            return (
              <div
                key={item.id}
                data-item-id={item.id}
                className="flex items-center gap-2 px-2.5 py-2 text-xs hover:bg-sky-50"
              >
                <input
                  id={itemCheckId}
                  type="checkbox"
                  data-item-checkbox={item.id}
                  checked={selecionados.has(item.id)}
                  disabled={Boolean(duplicar || retomando || executando)}
                  onChange={() => {
                    alternar(item.id);
                    setRevisado(false);
                  }}
                  className="h-4 w-4 rounded border-sky-300 text-sky-600 accent-sky-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-50"
                />
                <label htmlFor={itemCheckId} className="flex-1 min-w-0 truncate text-slate-700 cursor-pointer">
                  {item.descricao}
                </label>
                <span className="text-slate-500 whitespace-nowrap">{item.quantidade} {item.unidade || 'UN'}</span>
                <span className="font-semibold text-slate-800 whitespace-nowrap">{formatCentral360Money(item.valor_total || 0)}</span>
              </div>
            );
          })}
          {!lista.length && (
            <p className="px-2.5 py-4 text-center text-xs text-slate-500">Nenhum item para desmembrar.</p>
          )}
        </div>

        {retomando && (
          <p className="text-xs text-slate-600" role="status">
            {acaoCorreta
              ? 'Retomando a operação original, sem reenviar uma criação já iniciada.'
              : `Existe ${controle.acao} pendente. Feche e escolha a ação correspondente.`}
          </p>
        )}

        {selecaoRetomadaInvalida && (
          <p role="alert" data-testid="desmembrar-selecao-invalida" className="text-xs font-medium text-amber-800">
            Nenhum item correspondente encontrado para retomar a seleção original.
          </p>
        )}

        <div className="flex items-start gap-2 text-xs text-slate-700">
          <input
            id="desmembrar-revisado-check"
            type="checkbox"
            data-testid="desmembrar-revisado"
            checked={revisado}
            disabled={Boolean(executando || !acaoCorreta)}
            onChange={(e) => setRevisado(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-sky-300 text-sky-600 accent-sky-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-50"
          />
          <label htmlFor="desmembrar-revisado-check" className="cursor-pointer">
            Conferi os itens, o cliente e a empresa desta operação.
          </label>
        </div>

        {Boolean(erro) && (
          <p role="alert" data-testid="desmembrar-erro" className="text-xs font-medium text-red-700">
            {erro}
          </p>
        )}

        <DialogFooter className="items-center justify-between gap-2">
          <span data-testid="desmembrar-resumo" className="text-xs text-slate-600 mr-auto">
            {marcados.length} item(ns) · {formatCentral360Money(totalMover)}
          </span>
          <button
            type="button"
            disabled={Boolean(executando)}
            onClick={() => onOpenChange?.(false)}
            className="inline-flex h-8 items-center justify-center rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            data-testid="desmembrar-confirmar"
            disabled={!podeConfirmar}
            onClick={() => podeConfirmar && onConfirmar?.(marcados, revisado)}
            className="inline-flex h-8 items-center justify-center rounded-md bg-sky-600 px-3 text-xs font-medium text-white hover:bg-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {executando ? 'Processando…' : retomando ? 'Retomar operação' : duplicar ? 'Duplicar' : 'Desmembrar'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
