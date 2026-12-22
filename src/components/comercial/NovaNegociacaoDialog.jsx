// Diálogo de abertura de negociação da Central 360 (recuperado do Base44: NovaNegociacaoDialog.jsx).
// Usa exclusivamente clientes e condições de pagamento oficiais do escopo atual (condicao_pagamento_id),
// sem rótulos fixos inventados, e revalida cliente + condição quando a empresa/lista muda.
import React, { useEffect, useMemo, useState } from 'react';
import { FileText, Loader2, Search, ShoppingCart } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const rotuloCliente = (cliente) =>
  cliente?.nome_fantasia || cliente?.razao_social || cliente?.nome || cliente?.nome_completo || 'Cliente sem nome';

const documentoCliente = (cliente) =>
  cliente?.cpf_cnpj || cliente?.cnpj || cliente?.cpf || '';

const rotuloCondicao = (condicao) =>
  condicao?.nome || condicao?.descricao || condicao?.codigo || String(condicao?.id || '');

function pertenceAoEscopo(registro, groupId, empresaId) {
  if (!registro || typeof registro !== 'object') return false;
  if (groupId && registro.group_id && registro.group_id !== groupId) return false;
  if (empresaId && registro.empresa_id && registro.empresa_id !== empresaId) {
    const comp = Array.isArray(registro.empresas_compartilhadas_ids)
      && registro.empresas_compartilhadas_ids.includes(empresaId);
    if (!comp) return false;
  }
  return true;
}

export default function NovaNegociacaoDialog({
  aberto = false,
  onOpenChange,
  groupId = null,
  empresaId = null,
  clientes = [],
  condicoesPagamento = [],
  onConfirmar,
  salvando = false,
  validadePadrao = '',
}) {
  const [tipo, setTipo] = useState('orcamento');
  const [busca, setBusca] = useState('');
  const [clienteId, setClienteId] = useState(null);
  const [condicaoId, setCondicaoId] = useState('');
  const [validade, setValidade] = useState(validadePadrao);
  const [prazo, setPrazo] = useState('7 dias úteis');
  const [observacoes, setObservacoes] = useState('');

  const clientesEscopo = useMemo(() => (
    (Array.isArray(clientes) ? clientes : []).filter((item) => (
      item?.id
      && item.ativo !== false
      && item.status !== 'Inativo'
      && pertenceAoEscopo(item, groupId, empresaId)
    ))
  ), [clientes, groupId, empresaId]);

  const condicoesEscopo = useMemo(() => (
    (Array.isArray(condicoesPagamento) ? condicoesPagamento : []).filter((item) => (
      item?.id
      && item.ativo !== false
      && item.status !== 'Inativo'
      && pertenceAoEscopo(item, groupId, empresaId)
    ))
  ), [condicoesPagamento, groupId, empresaId]);

  const clienteAtual = useMemo(
    () => clientesEscopo.find((c) => c.id === clienteId) || null,
    [clientesEscopo, clienteId]
  );

  const condicaoAtual = useMemo(
    () => condicoesEscopo.find((c) => c.id === condicaoId) || null,
    [condicoesEscopo, condicaoId]
  );

  // Ao trocar de empresa ou atualizar listas, limpa seleção anterior que saiu do escopo
  useEffect(() => {
    if (clienteId && !clienteAtual) setClienteId(null);
  }, [clienteId, clienteAtual]);

  useEffect(() => {
    if (condicaoId && !condicaoAtual) setCondicaoId('');
  }, [condicaoId, condicaoAtual]);

  const encontrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const filtrados = termo
      ? clientesEscopo.filter((item) => [rotuloCliente(item), documentoCliente(item), item.cidade, item.telefone, item.celular]
        .filter(Boolean)
        .some((valor) => String(valor).toLowerCase().includes(termo)))
      : clientesEscopo;
    return filtrados.slice(0, 8);
  }, [clientesEscopo, busca]);

  const limpar = () => {
    setTipo('orcamento');
    setBusca('');
    setClienteId(null);
    setCondicaoId('');
    setValidade(validadePadrao);
    setPrazo('7 dias úteis');
    setObservacoes('');
  };

  const fechar = (valor) => {
    if (salvando) return;
    onOpenChange?.(valor);
    if (!valor) limpar();
  };

  const podeConfirmar = Boolean(!salvando && clienteAtual?.id && condicaoAtual?.id);

  const confirmar = () => {
    // Revalida contra o escopo atual no momento da confirmação
    const cliValido = clientesEscopo.find((c) => c.id === clienteId) || null;
    const condValida = condicoesEscopo.find((c) => c.id === condicaoId) || null;
    if (!cliValido || !condValida || salvando) return;
    onConfirmar?.({
      tipo,
      groupId,
      empresaId,
      cliente: cliValido,
      condicao_pagamento_id: condValida.id,
      condicaoPagamento: rotuloCondicao(condValida),
      validade,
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
            Selecione um cliente e uma condição de pagamento oficial do estabelecimento atual.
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
              const selecionado = clienteAtual?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-cliente-id={item.id}
                  aria-pressed={selecionado}
                  onClick={() => setClienteId(item.id)}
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
              <p className="px-2.5 py-3 text-center text-xs text-slate-500">Nenhum cliente ativo encontrado neste escopo.</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div className="space-y-1.5">
            <label htmlFor="nova-neg-condicao" className="block text-xs font-medium text-slate-700">
              Condição de pagamento *
            </label>
            <select
              id="nova-neg-condicao"
              data-testid="nova-neg-condicao"
              value={condicaoAtual?.id || ''}
              onChange={(e) => setCondicaoId(e.target.value)}
              className="w-full h-9 rounded-md border border-sky-200 bg-white px-2 text-xs text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <option value="">
                {condicoesEscopo.length ? 'Selecione a condição oficial…' : 'Nenhuma condição ativa no escopo'}
              </option>
              {condicoesEscopo.map((c) => (
                <option key={c.id} value={c.id}>{rotuloCondicao(c)}</option>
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
            disabled={!podeConfirmar}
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
