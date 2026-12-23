// Repetir pedido: importa itens de um pedido anterior como base, com preço revalidado no cadastro de Produto
// (recuperado do Base44: ImportarItensDialog.jsx).
// Fail-closed em RBAC, contexto canônico (grupo/empresa/cliente) e proteção contra duplo clique.
import React, { useMemo, useRef } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { formatCentral360Money } from '@/components/comercial/centralCliente360Money';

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

const totalItens = (pedido) =>
  (Array.isArray(pedido?.itens_revenda) ? pedido.itens_revenda.length : 0) +
  (Array.isArray(pedido?.itens_armado_padrao) ? pedido.itens_armado_padrao.length : 0) +
  (Array.isArray(pedido?.itens_corte_dobra) ? pedido.itens_corte_dobra.length : 0) +
  (Array.isArray(pedido?.itens) ? pedido.itens.length : 0);

function extrairIdEstavelPedido(pedido) {
  if (!pedido || typeof pedido !== 'object') return null;
  const reg = pedido.registro && typeof pedido.registro === 'object' ? pedido.registro : null;
  const res = extrairConsistente([pedido.id, reg?.id]);
  return res.ok ? res.valor : null;
}

function pedidoPertenceAoEscopo(pedido, { empresaId, groupId, clienteId }) {
  if (!pedido || typeof pedido !== 'object' || !empresaId || !groupId || !clienteId) return false;
  const reg = pedido.registro && typeof pedido.registro === 'object' ? pedido.registro : null;
  const emp = extrairConsistente([
    pedido.empresa_id,
    pedido.empresaId,
    reg?.empresa_id,
    reg?.empresaId,
  ]);
  const grp = extrairConsistente([
    pedido.group_id,
    pedido.groupId,
    reg?.group_id,
    reg?.groupId,
  ]);
  const cli = extrairConsistente([
    pedido.cliente_id,
    pedido.clienteId,
    reg?.cliente_id,
    reg?.clienteId,
  ]);
  return (
    emp.ok &&
    emp.valor === String(empresaId) &&
    grp.ok &&
    grp.valor === String(groupId) &&
    cli.ok &&
    cli.valor === String(clienteId)
  );
}

/**
 * Diálogo para importar itens de pedido anterior do mesmo cliente no escopo ativo.
 *
 * @param {object} [props]
 * @param {boolean} [props.aberto=false]
 * @param {(open: boolean) => void} [props.onOpenChange]
 * @param {string|null} [props.clienteId]
 * @param {object|null} [props.empresaAtual]
 * @param {object|null} [props.grupoAtual]
 * @param {Array<object>|null} [props.pedidos]
 * @param {boolean} [props.isLoading=false]
 * @param {boolean} [props.importando=false]
 * @param {boolean} [props.permitido=false]
 * @param {(pedido: object, contexto: { empresa_id: string, group_id: string, cliente_id: string }) => (void|Promise<void>)} [props.onImportar]
 */
export default function ImportarItensDialog({
  aberto = false,
  onOpenChange,
  clienteId = null,
  empresaAtual = null,
  grupoAtual = null,
  pedidos = null,
  isLoading = false,
  importando = false,
  permitido = false,
  onImportar,
} = {}) {
  const operacoesPendentesRef = useRef(new Set());
  const empresaId = empresaAtual?.id ? String(empresaAtual.id) : null;
  const groupId = grupoAtual?.id ? String(grupoAtual.id) : null;
  const clienteChave = clienteId ? String(clienteId) : null;

  const contextoCompleto = Boolean(empresaId && groupId);

  const pedidosFiltrados = useMemo(() => {
    if (permitido !== true || !contextoCompleto || !clienteChave) return [];
    if (!Array.isArray(pedidos)) return null;
    return pedidos.filter((pedido) =>
      pedidoPertenceAoEscopo(pedido, { empresaId, groupId, clienteId: clienteChave })
    );
  }, [permitido, contextoCompleto, clienteChave, pedidos, empresaId, groupId]);

  const handleImportar = async (pedido) => {
    if (
      permitido !== true ||
      !contextoCompleto ||
      !clienteChave ||
      importando ||
      typeof onImportar !== 'function'
    ) {
      return;
    }
    if (!pedidoPertenceAoEscopo(pedido, { empresaId, groupId, clienteId: clienteChave })) {
      return;
    }
    const pedidoChave = extrairIdEstavelPedido(pedido);
    if (!pedidoChave) {
      return;
    }
    const opKey = `${groupId}:${empresaId}:${clienteChave}:${pedidoChave}`;
    if (operacoesPendentesRef.current.has(opKey)) {
      return;
    }
    operacoesPendentesRef.current.add(opKey);
    try {
      await onImportar(pedido, {
        empresa_id: empresaId,
        group_id: groupId,
        cliente_id: clienteChave,
      });
    } finally {
      operacoesPendentesRef.current.delete(opKey);
    }
  };

  return (
    <Dialog open={Boolean(aberto)} onOpenChange={onOpenChange}>
      <DialogContent data-testid="importar-itens-dialog" className="max-w-2xl border-sky-200">
        <DialogHeader>
          <DialogTitle>Importar itens de pedido anterior</DialogTitle>
          <DialogDescription>
            Os itens entram como base da negociação e o preço é recalculado pelo cadastro oficial de Produto.
            Desconto, estoque, limite e condição são revalidados no fechamento.
          </DialogDescription>
        </DialogHeader>

        {permitido !== true && (
          <p
            data-testid="importar-itens-bloqueado"
            role="alert"
            className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700"
          >
            Sem permissão para importar itens de pedidos anteriores.
          </p>
        )}

        {permitido === true && !contextoCompleto && (
          <p
            data-testid="importar-itens-contexto-incompleto"
            role="status"
            className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
          >
            Selecione um grupo e uma empresa para listar os pedidos anteriores.
          </p>
        )}

        {permitido === true && contextoCompleto && !clienteChave && (
          <p
            data-testid="importar-itens-sem-cliente"
            role="status"
            className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
          >
            Selecione um cliente para consultar os pedidos anteriores.
          </p>
        )}

        {permitido === true && contextoCompleto && clienteChave && (
          <div className="max-h-80 overflow-auto rounded-md border border-sky-200 divide-y divide-slate-100">
            {isLoading && (
              <p data-testid="importar-itens-carregando" className="px-3 py-4 text-center text-xs text-slate-500">
                Carregando pedidos…
              </p>
            )}
            {!isLoading && pedidosFiltrados === null && (
              <p data-testid="importar-itens-indisponivel" className="px-3 py-4 text-center text-xs text-slate-500">
                Pedidos anteriores indisponíveis no momento.
              </p>
            )}
            {!isLoading && Array.isArray(pedidosFiltrados) && !pedidosFiltrados.length && (
              <p data-testid="importar-itens-vazio" className="px-3 py-4 text-center text-xs text-slate-500">
                Nenhum pedido anterior deste cliente no contexto vigente.
              </p>
            )}
            {!isLoading &&
              Array.isArray(pedidosFiltrados) &&
              pedidosFiltrados.map((pedido, idx) => {

                const valorFormatado = formatCentral360Money(pedido.valor_total);
                const pedidoIdEstavel = extrairIdEstavelPedido(pedido);
                return (
                  <button
                    key={pedidoIdEstavel || pedido.numero_pedido || String(idx)}
                    type="button"
                    data-testid={`importar-pedido-item-${pedidoIdEstavel || idx}`}
                    disabled={importando || typeof onImportar !== 'function' || !pedidoIdEstavel}
                    onClick={() => handleImportar(pedido)}
                    className="w-full flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-left text-xs hover:bg-sky-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span className="font-semibold text-sky-700">
                      {pedido.numero_pedido || 'Sem número'}
                    </span>
                    <span className="text-slate-500">
                      {formatarDataSP(pedido.data_pedido || pedido.created_date)}
                    </span>
                    <span className="text-slate-500">{totalItens(pedido)} item(ns)</span>
                    <span className="text-slate-500">{pedido.status || '—'}</span>
                    <span className="ml-auto font-semibold tabular-nums text-slate-800">
                      {valorFormatado === 'Valor não informado' ? '—' : valorFormatado}
                    </span>
                  </button>
                );
              })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
