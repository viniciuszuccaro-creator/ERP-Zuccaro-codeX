import React from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Trash2, Plus, Truck, Store, ShoppingCart } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";

function formatBRL(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default function CaixaPDVVendaTab({
  carrinho = [],
  setCarrinho,
  clienteSelecionado,
  setClienteSelecionado,
  buscaProduto = "",
  setBuscaProduto,
  buscaCliente = "",
  setBuscaCliente,
  produtosFiltrados = [],
  clientesFiltrados = [],
  desconto = 0,
  setDesconto,
  tipoDesconto = "valor",
  setTipoDesconto,
  acrescimo = 0,
  setAcrescimo,
  tipoAcrescimo = "valor",
  setTipoAcrescimo,
  emitirNFe = false,
  setEmitirNFe,
  emitirRecibo = false,
  setEmitirRecibo,
  emitirBoleto = false,
  setEmitirBoleto,
  tipoEntrega = "Retirada",
  setTipoEntrega,
  formasPagamentoVenda = [],
  setFormasPagamentoVenda,
  formasPDV = [],
  obterConfiguracao,
  subtotal = 0,
  totalVenda = 0,
  totalPago = 0,
  troco = 0,
  finalizarVenda,
  controlesDesabilitados = false,
  podeCriar,
  podeEditar,
}) {
  const { hasPermission, isLoading: permLoading } = usePermissions();
  const allowCriar =
    typeof podeCriar === "boolean"
      ? podeCriar
      : !permLoading && Boolean(hasPermission?.("Financeiro", "CaixaPDV", "criar"));
  const allowEditar =
    typeof podeEditar === "boolean"
      ? podeEditar
      : !permLoading && Boolean(hasPermission?.("Financeiro", "CaixaPDV", "editar"));

  const blockedGeral = Boolean(controlesDesabilitados);
  const blockedCriar = blockedGeral || !allowCriar;
  const blockedEditar = blockedGeral || !allowEditar;

  const listaCarrinho = Array.isArray(carrinho) ? carrinho : [];
  const listaProdutos = Array.isArray(produtosFiltrados) ? produtosFiltrados : [];
  const listaClientes = Array.isArray(clientesFiltrados) ? clientesFiltrados : [];
  const listaFormasVenda = Array.isArray(formasPagamentoVenda) ? formasPagamentoVenda : [];
  const listaFormasPDV = Array.isArray(formasPDV) ? formasPDV : [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* PRODUTOS */}
      <Card>
        <CardHeader className="pb-3">
          <input
            type="text"
            placeholder="Buscar produto..."
            value={buscaProduto}
            onChange={(e) => setBuscaProduto?.(e.target.value)}
            disabled={blockedGeral}
            className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
          />
        </CardHeader>
        <CardContent className="max-h-[500px] overflow-auto">
          <div className="grid grid-cols-2 gap-2">
            {listaProdutos.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  if (blockedCriar) return;
                  const existe = listaCarrinho.find((i) => i.id === p.id);
                  if (existe) {
                    setCarrinho?.(
                      listaCarrinho.map((i) =>
                        i.id === p.id ? { ...i, quantidade: Number(i.quantidade || 0) + 1 } : i
                      )
                    );
                  } else {
                    setCarrinho?.([...listaCarrinho, { ...p, quantidade: 1 }]);
                  }
                }}
                disabled={blockedCriar}
                className="p-3 border-2 rounded-lg hover:border-blue-500 hover:bg-blue-50 bg-white text-left disabled:opacity-50"
              >
                <p className="font-semibold text-sm truncate">{p.descricao}</p>
                <p className="font-bold text-blue-600 text-lg">{formatBRL(p.preco_venda || 0)}</p>
                <p className="text-xs text-slate-500">Estoque: {p.estoque_atual || 0}</p>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* CARRINHO */}
      <Card>
        <CardHeader className="pb-3">
          <p className="font-bold">Carrinho ({listaCarrinho.length})</p>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="max-h-[280px] overflow-auto space-y-2">
            {listaCarrinho.length === 0 ? (
              <div className="text-center py-8 text-slate-400">
                <ShoppingCart className="w-12 h-12 mx-auto mb-2" />
                <p className="text-sm">Carrinho vazio</p>
              </div>
            ) : (
              listaCarrinho.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg border">
                  <div className="flex-1 mr-2">
                    <p className="text-sm font-medium truncate">{item.descricao}</p>
                    <div className="flex gap-2 mt-1 items-center">
                      <button
                        type="button"
                        disabled={blockedEditar}
                        onClick={() =>
                          setCarrinho?.(
                            listaCarrinho
                              .map((i) =>
                                i.id === item.id ? { ...i, quantidade: Number(i.quantidade || 0) - 1 } : i
                              )
                              .filter((i) => i.quantidade > 0)
                          )
                        }
                        className="h-7 w-7 rounded border border-slate-300 bg-white text-sm font-semibold disabled:opacity-50"
                      >
                        -
                      </button>
                      <span className="font-bold w-8 text-center">{item.quantidade}</span>
                      <button
                        type="button"
                        disabled={blockedEditar}
                        onClick={() =>
                          setCarrinho?.(
                            listaCarrinho.map((i) =>
                              i.id === item.id ? { ...i, quantidade: Number(i.quantidade || 0) + 1 } : i
                            )
                          )
                        }
                        className="h-7 w-7 rounded border border-slate-300 bg-white text-sm font-semibold disabled:opacity-50"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">{formatBRL(item.preco_venda || 0)}</p>
                    <p className="font-bold text-blue-600">
                      {formatBRL(Number(item.preco_venda || 0) * Number(item.quantidade || 0))}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="border-t pt-3 space-y-3">
            {/* CLIENTE */}
            <div>
              <label className="block text-xs font-medium mb-1">Cliente</label>
              <input
                type="text"
                placeholder="Buscar cliente..."
                value={buscaCliente}
                onChange={(e) => setBuscaCliente?.(e.target.value)}
                disabled={blockedGeral}
                className="w-full h-8 px-2.5 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
              />
              {buscaCliente && listaClientes.length > 0 && (
                <div className="max-h-24 overflow-auto border rounded mt-1 bg-white">
                  {listaClientes.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      disabled={blockedGeral}
                      onClick={() => {
                        setClienteSelecionado?.(c);
                        setBuscaCliente?.("");
                      }}
                      className="w-full p-2 hover:bg-blue-50 text-left text-sm"
                    >
                      {c.nome}
                    </button>
                  ))}
                </div>
              )}
              {clienteSelecionado && <Badge className="mt-1">{clienteSelecionado.nome}</Badge>}
            </div>

            <div className="flex justify-between border-b pb-2">
              <span className="text-sm">Subtotal:</span>
              <span className="font-bold">{formatBRL(subtotal)}</span>
            </div>

            {/* DESCONTO / ACRÉSCIMO */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium mb-1">Desconto</label>
                <div className="flex gap-1">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={desconto}
                    disabled={blockedEditar}
                    onChange={(e) => setDesconto?.(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="h-8 w-full px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
                  />
                  <select
                    value={tipoDesconto}
                    disabled={blockedEditar}
                    onChange={(e) => setTipoDesconto?.(e.target.value)}
                    className="h-8 w-14 px-1 rounded-md border border-slate-300 text-xs bg-white disabled:opacity-50"
                  >
                    <option value="valor">R$</option>
                    <option value="percentual">%</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Acréscimo</label>
                <div className="flex gap-1">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={acrescimo}
                    disabled={blockedEditar}
                    onChange={(e) => setAcrescimo?.(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="h-8 w-full px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
                  />
                  <select
                    value={tipoAcrescimo}
                    disabled={blockedEditar}
                    onChange={(e) => setTipoAcrescimo?.(e.target.value)}
                    className="h-8 w-14 px-1 rounded-md border border-slate-300 text-xs bg-white disabled:opacity-50"
                  >
                    <option value="valor">R$</option>
                    <option value="percentual">%</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-between border-t pt-2">
              <span className="font-semibold">TOTAL:</span>
              <span className="text-2xl font-bold text-blue-600">{formatBRL(totalVenda)}</span>
            </div>

            {/* TIPO ENTREGA */}
            <Card className="bg-gradient-to-r from-blue-50 to-cyan-50 border-2 border-blue-300">
              <CardContent className="p-3 space-y-2">
                <span className="text-sm font-semibold text-blue-900 flex items-center gap-2">
                  <Truck className="w-4 h-4" /> Tipo de Entrega
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={blockedCriar}
                    onClick={() => setTipoEntrega?.("Retirada")}
                    className={`h-16 rounded-md border flex flex-col items-center justify-center gap-1 disabled:opacity-50 ${
                      tipoEntrega === "Retirada"
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-white text-slate-700 border-slate-300"
                    }`}
                  >
                    <Store className="w-6 h-6" />
                    <span className="text-xs font-semibold">RETIRADA</span>
                  </button>
                  <button
                    type="button"
                    disabled={blockedCriar}
                    onClick={() => setTipoEntrega?.("Entrega")}
                    className={`h-16 rounded-md border flex flex-col items-center justify-center gap-1 disabled:opacity-50 ${
                      tipoEntrega === "Entrega"
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-white text-slate-700 border-slate-300"
                    }`}
                  >
                    <Truck className="w-6 h-6" />
                    <span className="text-xs font-semibold">ENTREGA</span>
                  </button>
                </div>
                {tipoEntrega === "Entrega" && !clienteSelecionado && (
                  <div className="bg-yellow-100 border border-yellow-300 rounded p-2 text-xs text-yellow-900">
                    Selecione um cliente para criar a entrega automaticamente
                  </div>
                )}
                {tipoEntrega === "Entrega" && clienteSelecionado && (
                  <div className="bg-green-100 border border-green-300 rounded p-2 text-xs text-green-900">
                    Entrega criada automaticamente
                  </div>
                )}
              </CardContent>
            </Card>

            {/* OPÇÕES */}
            <div className="space-y-1 p-2 bg-slate-50 rounded">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(emitirRecibo)}
                  disabled={blockedCriar}
                  onChange={(e) => setEmitirRecibo?.(e.target.checked)}
                />
                Emitir Recibo
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(emitirNFe)}
                  disabled={blockedCriar}
                  onChange={(e) => setEmitirNFe?.(e.target.checked)}
                />
                Emitir NF-e
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(emitirBoleto)}
                  disabled={blockedCriar}
                  onChange={(e) => setEmitirBoleto?.(e.target.checked)}
                />
                Gerar Boleto
              </label>
            </div>

            {/* FORMAS DE PAGAMENTO */}
            <div className="space-y-2">
              {listaFormasVenda.map((fp, idx) => {
                const configForma = fp.forma_id ? obterConfiguracao?.(fp.forma_id) : null;
                return (
                  <div key={idx} className="flex gap-1 items-center">
                    <select
                      value={fp.forma_id || ""}
                      disabled={blockedEditar}
                      onChange={(e) => {
                        const formaId = e.target.value;
                        const forma = listaFormasPDV.find((f) => f.id === formaId);
                        const novas = listaFormasVenda.map((item, i) =>
                          i === idx
                            ? {
                                ...item,
                                forma_id: formaId,
                                forma_descricao: forma?.descricao || "",
                                parcelas: 1,
                              }
                            : item
                        );
                        setFormasPagamentoVenda?.(novas);
                      }}
                      className="h-8 flex-1 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
                    >
                      <option value="">Forma</option>
                      {listaFormasPDV.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.icone ? `${f.icone} ` : ""}
                          {f.descricao}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={fp.valor}
                      disabled={blockedEditar}
                      onChange={(e) => {
                        const val = Math.max(0, parseFloat(e.target.value) || 0);
                        const novas = listaFormasVenda.map((item, i) =>
                          i === idx ? { ...item, valor: val } : item
                        );
                        setFormasPagamentoVenda?.(novas);
                      }}
                      placeholder="Valor"
                      className="h-8 w-24 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
                    />
                    {configForma?.permite_parcelar && (
                      <input
                        type="number"
                        min="1"
                        max={configForma?.max_parcelas || 12}
                        value={fp.parcelas || 1}
                        disabled={blockedEditar}
                        onChange={(e) => {
                          const parc = Math.max(1, parseInt(e.target.value, 10) || 1);
                          const novas = listaFormasVenda.map((item, i) =>
                            i === idx ? { ...item, parcelas: parc } : item
                          );
                          setFormasPagamentoVenda?.(novas);
                        }}
                        placeholder="Parc"
                        className="h-8 w-16 px-2 rounded-md border border-slate-300 text-sm bg-white disabled:opacity-50"
                      />
                    )}
                    {listaFormasVenda.length > 1 && (
                      <button
                        type="button"
                        disabled={blockedEditar}
                        onClick={() => setFormasPagamentoVenda?.(listaFormasVenda.filter((_, i) => i !== idx))}
                        className="h-8 w-8 flex items-center justify-center rounded border border-slate-200 hover:bg-red-50 disabled:opacity-50"
                      >
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </button>
                    )}
                  </div>
                );
              })}
              <button
                type="button"
                disabled={blockedEditar}
                onClick={() =>
                  setFormasPagamentoVenda?.([
                    ...listaFormasVenda,
                    { forma_id: null, forma_descricao: "Selecione", valor: 0, parcelas: 1 },
                  ])
                }
                className="w-full h-8 px-3 rounded-md border border-slate-300 bg-white text-sm font-medium flex items-center justify-center disabled:opacity-50"
              >
                <Plus className="w-4 h-4 mr-1" /> Adicionar Forma
              </button>
            </div>

            {totalPago !== totalVenda && (
              <div className="bg-slate-100 rounded p-2">
                {totalPago > totalVenda ? (
                  <p className="text-green-600 font-bold text-lg">TROCO: {formatBRL(troco)}</p>
                ) : (
                  <p className="text-red-600 font-bold text-lg">FALTA: {formatBRL(totalVenda - totalPago)}</p>
                )}
              </div>
            )}

            <button
              type="button"
              data-testid="finalizar-venda-btn"
              onClick={() => finalizarVenda?.mutate?.()}
              disabled={blockedCriar || Boolean(finalizarVenda?.isPending) || listaCarrinho.length === 0 || totalPago < totalVenda}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white h-10 rounded-md font-semibold flex items-center justify-center disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4 mr-2" /> Finalizar Venda
            </button>
            <button
              type="button"
              disabled={blockedEditar}
              onClick={() => {
                setCarrinho?.([]);
                setClienteSelecionado?.(null);
                setFormasPagamentoVenda?.([{ forma_id: null, forma_descricao: "Selecione", valor: 0, parcelas: 1 }]);
                setDesconto?.(0);
                setAcrescimo?.(0);
              }}
              className="w-full h-9 rounded-md border border-slate-300 bg-white text-sm font-medium flex items-center justify-center disabled:opacity-50"
            >
              <Trash2 className="w-4 h-4 mr-2" /> Limpar
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
