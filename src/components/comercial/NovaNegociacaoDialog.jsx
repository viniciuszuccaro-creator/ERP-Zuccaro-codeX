// Diálogo de abertura de negociação da Central 360 (recuperado do Base44: NovaNegociacaoDialog.jsx).
// Começa pelo cliente (exibindo documento/cidade contra homônimos) e permite escolher
// Orçamento (proposta) ou Pedido direto, com tema azul-claro e foco por teclado.
import React, { useMemo, useState } from 'react';
import { FileText, Loader2, Search, ShoppingCart } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const CONDICOES_PAGAMENTO = Object.freeze([
  'À Vista',
  '30 dias',
  '30/60 dias',
  '30/60/90 dias',
  'Cartão de Crédito',
  'Boleto',
  'Entrada + Saldo na Entrega',
]);

const rotuloCliente = (cliente) =>
  cliente?.nome_fantasia || cliente?.razao_social || cliente?.nome || cliente?.nome_completo || 'Cliente sem nome';

const documentoCliente = (cliente) =>
  cliente?.cpf_cnpj || cliente?.cnpj || cliente?.cpf || '';

export default function NovaNegociacaoDialog({
  aberto = false,
  onOpenChange,
  clientes = [],
  onConfirmar,
  salvando = false,
  validadePadrao = '',
}) {
  const [tipo, setTipo] = useState('orcamento');
  const [busca, setBusca] = useState('');
  const [cliente, setCliente] = useState(null);
  const [validade, setValidade] = useState(validadePadrao);
  const [condicao, setCondicao] = useState('À Vista');
  const [prazo, setPrazo] = useState('7 dias úteis');
  const [observacoes, setObservacoes] = useState('');

  const encontrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const lista = (Array.isArray(clientes) ? clientes : []).filter((item) => item?.ativo !== false && item?.status !== 'Inativo');
    const filtrados = termo
      ? lista.filter((item) => [rotuloCliente(item), documentoCliente(item), item.cidade, item.telefone, item.celular]
        .filter(Boolean)
        .some((valor) => String(valor).toLowerCase().includes(termo)))
      : lista;
    return filtrados.slice(0, 8);
  }, [clientes, busca]);

  const limpar = () => {
    setTipo('orcamento');
    setBusca('');
    setCliente(null);
    setValidade(validadePadrao);
    setCondicao('À Vista');
    setPrazo('7 dias úteis');
    setObservacoes('');
  };

  const fechar = (valor) => {
    if (salvando) return;
    onOpenChange?.(valor);
    if (!valor) limpar();
  };

  const confirmar = () => {
    if (!cliente?.id || salvando) return;
    onConfirmar?.({
      tipo,
      cliente,
      validade,
      condicaoPagamento: condicao,
      prazo,
      observacoes: observacoes.trim() || null,
    });
  };

  return (
    <Dialog open={Boolean(aberto)} onOpenChange={fechar}>
      <DialogContent
        className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto border-sky-200 bg-white"
        data-testid="nova-negociacao-dialog"
      >
        <DialogHeader>
          <DialogTitle className="text-slate-900">Nova negociação</DialogTitle>
          <DialogDescription className="text-slate-600">
            Comece pelo cliente e escolha se a negociação nasce como proposta (orçamento) ou como pedido direto.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            data-testid="nova-neg-tipo-orcamento"
            aria-pressed={tipo === 'orcamento'}
            onClick={() => setTipo('orcamento')}
            className={`flex items-start gap-2 rounded-lg border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              tipo === 'orcamento' ? 'border-sky-600 bg-sky-50' : 'border-sky-200 hover:bg-sky-50/50'
            }`}
          >
            <FileText className="w-4 h-4 mt-0.5 text-sky-600 shrink-0" aria-hidden />
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-slate-800">Orçamento (proposta)</span>
              <span className="block text-[11px] text-slate-600">Abre na mesa da Central para montar itens e enviar ao cliente.</span>
            </span>
          </button>
          <button
            type="button"
            data-testid="nova-neg-tipo-pedido"
            aria-pressed={tipo === 'pedido'}
            onClick={() => setTipo('pedido')}
            className={`flex items-start gap-2 rounded-lg border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              tipo === 'pedido' ? 'border-sky-600 bg-sky-50' : 'border-sky-200 hover:bg-sky-50/50'
            }`}
          >
            <ShoppingCart className="w-4 h-4 mt-0.5 text-sky-600 shrink-0" aria-hidden />
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-slate-800">Pedido direto</span>
              <span className="block text-[11px] text-slate-600">Abre o formulário oficial completo de pedido.</span>
            </span>
          </button>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="nova-neg-busca-cliente" className="block text-xs font-medium text-slate-700">
            Cliente *
          </label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" aria-hidden />
            <input
              id="nova-neg-busca-cliente"
              data-testid="nova-neg-busca"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por nome, CPF/CNPJ, cidade ou telefone..."
              className="w-full h-9 rounded-md border border-sky-200 bg-white pl-8 pr-2.5 text-sm text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            />
          </div>
          <div className="max-h-40 overflow-auto rounded-md border border-sky-200 divide-y divide-slate-100">
            {encontrados.map((item) => {
              const selecionado = cliente?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-cliente-id={item.id}
                  aria-pressed={selecionado}
                  onClick={() => setCliente(item)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                    selecionado ? 'bg-sky-100 text-sky-950 font-semibold' : 'hover:bg-sky-50 text-slate-700'
                  }`}
                >
                  <span className="truncate">{rotuloCliente(item)}</span>
                  <span className="text-[11px] text-slate-500 shrink-0">
                    {[documentoCliente(item), item.cidade].filter(Boolean).join(' · ') || item.id}
                  </span>
                </button>
              );
            })}
            {!encontrados.length && (
              <p className="px-2.5 py-3 text-center text-xs text-slate-500">Nenhum cliente ativo encontrado.</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div className="space-y-1.5">
            <label htmlFor="nova-neg-condicao" className="block text-xs font-medium text-slate-700">
              Condição de pagamento
            </label>
            <select
              id="nova-neg-condicao"
              data-testid="nova-neg-condicao"
              value={condicao}
              onChange={(e) => setCondicao(e.target.value)}
              className="w-full h-9 rounded-md border border-sky-200 bg-white px-2 text-xs text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {CONDICOES_PAGAMENTO.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="nova-neg-validade" className="block text-xs font-medium text-slate-700">
              Validade
            </label>
            <input
              id="nova-neg-validade"
              type="date"
              value={validade}
              onChange={(e) => setValidade(e.target.value)}
              className="w-full h-9 rounded-md border border-sky-200 bg-white px-2 text-xs text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="nova-neg-prazo" className="block text-xs font-medium text-slate-700">
              Prazo de entrega
            </label>
            <input
              id="nova-neg-prazo"
              value={prazo}
              onChange={(e) => setPrazo(e.target.value)}
              className="w-full h-9 rounded-md border border-sky-200 bg-white px-2 text-xs text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="nova-neg-obs" className="block text-xs font-medium text-slate-700">
            Observações iniciais
          </label>
          <textarea
            id="nova-neg-obs"
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value)}
            rows={2}
            className="w-full rounded-md border border-sky-200 bg-white p-2 text-xs text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          />
        </div>

        <DialogFooter>
          <button
            type="button"
            disabled={Boolean(salvando)}
            onClick={() => fechar(false)}
            className="inline-flex h-9 items-center justify-center rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            data-testid="nova-neg-confirmar"
            disabled={Boolean(salvando || !cliente?.id)}
            onClick={confirmar}
            className="inline-flex h-9 items-center justify-center rounded-md bg-sky-600 px-3 text-xs font-medium text-white hover:bg-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {salvando && <Loader2 className="w-4 h-4 mr-1 animate-spin" aria-hidden />}
            {tipo === 'orcamento' ? 'Abrir orçamento' : 'Abrir pedido'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
