// Registro do desfecho e reagendamento de um retorno (follow-up) na Central 360
// (recuperado do Base44: paineis/DesfechoRetornoDialog.jsx).
// Fail-closed por permissão (permitido === true), tema azul-claro e foco por teclado.
import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export const CATEGORIAS_RETORNO_360 = Object.freeze([
  'Negociação',
  'Cobrança',
  'Entrega',
  'Pós-venda',
  'Outro',
]);

export const RESULTADOS_RETORNO_360 = Object.freeze([
  { valor: 'Positivo', descricao: 'Cliente aprovou / respondeu' },
  { valor: 'Neutro', descricao: 'Respondeu, mas sem definição' },
  { valor: 'Negativo', descricao: 'Cliente recusou / perdeu interesse' },
  { valor: 'Sem Resposta', descricao: 'Sem contato — reagendar' },
]);

export default function DesfechoRetornoDialog({
  retorno = null,
  aberto = false,
  onFechar,
  onSalvar,
  salvando = false,
  permitido = false,
}) {
  const [resultado, setResultado] = useState('Positivo');
  const [categoria, setCategoria] = useState('Negociação');
  const [observacao, setObservacao] = useState('');
  const [novaData, setNovaData] = useState('');
  const [proximaAcao, setProximaAcao] = useState('');

  useEffect(() => {
    if (!aberto) return;
    setResultado('Positivo');
    setCategoria(retorno?.categoria || 'Negociação');
    setObservacao('');
    setNovaData('');
    setProximaAcao(retorno?.proxima_acao || '');
  }, [aberto, retorno]);

  const encerra = resultado === 'Positivo' || resultado === 'Negativo';
  const podeSalvar = Boolean(permitido && !salvando && (encerra || novaData));

  const salvar = async () => {
    if (!podeSalvar) return;
    const ok = await onSalvar?.(retorno, {
      resultado,
      categoria,
      observacao: observacao.trim(),
      novaData: encerra ? '' : novaData,
      proximaAcao: encerra ? '' : proximaAcao.trim(),
    });
    if (ok) onFechar?.();
  };

  return (
    <Dialog open={Boolean(aberto)} onOpenChange={(valor) => { if (!valor && !salvando) onFechar?.(); }}>
      <DialogContent
        className="w-full max-w-md border-sky-200 bg-white"
        data-testid="desfecho-retorno-dialog"
      >
        <DialogHeader>
          <DialogTitle className="text-base text-slate-900">Registrar desfecho do retorno</DialogTitle>
          <DialogDescription className="text-xs text-slate-600">
            {retorno?.titulo || 'Retorno'} · {retorno?.cliente_nome || 'Cliente'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1">
            <span className="block text-xs font-medium text-slate-700">Desfecho</span>
            <div className="grid grid-cols-2 gap-1.5">
              {RESULTADOS_RETORNO_360.map((opcao) => {
                const selecionado = resultado === opcao.valor;
                return (
                  <button
                    key={opcao.valor}
                    type="button"
                    data-resultado={opcao.valor}
                    aria-pressed={selecionado}
                    onClick={() => setResultado(opcao.valor)}
                    title={opcao.descricao}
                    className={`border rounded-md px-2.5 py-1.5 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                      selecionado
                        ? 'border-sky-600 bg-sky-50 text-sky-900 font-semibold'
                        : 'border-sky-200 text-slate-700 hover:bg-sky-50/50'
                    }`}
                  >
                    {opcao.valor}
                    <span className="block text-[10px] font-normal text-slate-500">{opcao.descricao}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="desfecho-categoria" className="block text-xs font-medium text-slate-700">
              Tipo de retorno
            </label>
            <select
              id="desfecho-categoria"
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
              className="w-full h-9 rounded-md border border-sky-200 bg-white px-2 text-sm text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {CATEGORIAS_RETORNO_360.map((opcao) => (
                <option key={opcao} value={opcao}>{opcao}</option>
              ))}
            </select>
          </div>

          {!encerra && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-md border border-sky-200 bg-sky-50/40 p-2">
              <div className="space-y-1">
                <label htmlFor="desfecho-nova-data" className="block text-xs font-medium text-slate-700">
                  Reagendar para *
                </label>
                <input
                  id="desfecho-nova-data"
                  data-testid="desfecho-nova-data"
                  type="date"
                  value={novaData}
                  onChange={(e) => setNovaData(e.target.value)}
                  className="w-full h-9 rounded-md border border-sky-200 bg-white px-2 text-xs text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="desfecho-proxima-acao" className="block text-xs font-medium text-slate-700">
                  Próxima ação
                </label>
                <input
                  id="desfecho-proxima-acao"
                  value={proximaAcao}
                  onChange={(e) => setProximaAcao(e.target.value)}
                  className="w-full h-9 rounded-md border border-sky-200 bg-white px-2 text-xs text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="desfecho-observacao" className="block text-xs font-medium text-slate-700">
              Observação
            </label>
            <textarea
              id="desfecho-observacao"
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
              rows={2}
              className="w-full rounded-md border border-sky-200 bg-white p-2 text-xs text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            />
          </div>

          {!permitido && (
            <p role="alert" data-testid="desfecho-sem-permissao" className="text-xs font-medium text-red-700">
              Sem permissão para registrar desfecho de retorno.
            </p>
          )}
        </div>

        <DialogFooter>
          <button
            type="button"
            disabled={Boolean(salvando)}
            onClick={() => onFechar?.()}
            className="inline-flex h-9 items-center justify-center rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            data-testid="desfecho-salvar"
            disabled={!podeSalvar}
            onClick={salvar}
            className="inline-flex h-9 items-center justify-center rounded-md bg-sky-600 px-3 text-xs font-medium text-white hover:bg-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {salvando && <Loader2 className="w-4 h-4 mr-1 animate-spin" aria-hidden />}
            Salvar desfecho
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
