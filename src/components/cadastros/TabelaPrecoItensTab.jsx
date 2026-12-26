import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Plus, Package, Search, X, Factory, Award, Boxes, Sparkles } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";

function formatBRL(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export default function TabelaPrecoItensTab({
  modoInclusao = "lote",
  setModoInclusao,
  searchProduto = "",
  setSearchProduto,
  produtosFiltrados = [],
  handleAdicionarProdutoIndividual,
  filtroLote = { setor_id: "", grupo_id: "", marca_id: "", ncm: "", curva_abc: "", eh_bitola: "" },
  setFiltroLote,
  setoresAtividade = [],
  gruposProduto = [],
  marcas = [],
  handleAdicionarProdutosLote,
  produtosDisponiveis = [],
  produtos = [],
  itensTabela = [],
  handleRemoverItem,
  podeEditar,
}) {
  const { canEdit, isLoading: permLoading } = usePermissions();
  const allowEditar =
    typeof podeEditar === "boolean" ? podeEditar : !permLoading && Boolean(canEdit?.("Cadastros"));

  const listaFiltrados = Array.isArray(produtosFiltrados) ? produtosFiltrados : [];
  const listaSetores = Array.isArray(setoresAtividade) ? setoresAtividade : [];
  const listaGrupos = Array.isArray(gruposProduto) ? gruposProduto : [];
  const listaMarcas = Array.isArray(marcas) ? marcas : [];
  const listaDisponiveis = Array.isArray(produtosDisponiveis) ? produtosDisponiveis : [];
  const listaProdutos = Array.isArray(produtos) ? produtos : [];
  const listaItens = Array.isArray(itensTabela) ? itensTabela : [];

  return (
    <>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setModoInclusao?.("individual")}
          className={`h-8 px-3 rounded-md text-xs font-medium flex items-center ${
            modoInclusao === "individual"
              ? "bg-slate-900 text-white"
              : "border border-slate-300 bg-white text-slate-800"
          }`}
        >
          <Plus className="w-4 h-4 mr-2" />
          Individual
        </button>
        <button
          type="button"
          onClick={() => setModoInclusao?.("lote")}
          className={`h-8 px-3 rounded-md text-xs font-medium flex items-center ${
            modoInclusao === "lote"
              ? "bg-slate-900 text-white"
              : "border border-slate-300 bg-white text-slate-800"
          }`}
        >
          <Package className="w-4 h-4 mr-2" />
          Em Lote
        </button>
      </div>

      {modoInclusao === "individual" && (
        <Card>
          <CardHeader className="bg-slate-50 border-b pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Search className="w-4 h-4" />
              Buscar Produto
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            <input
              type="text"
              placeholder="Digite para buscar..."
              value={searchProduto}
              onChange={(e) => setSearchProduto?.(e.target.value)}
              className="w-full h-9 px-3 rounded-md border border-slate-300 text-sm bg-white"
            />
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {listaFiltrados.slice(0, 20).map((produto) => (
                <div
                  key={produto.id}
                  className="flex items-center justify-between p-3 border rounded hover:bg-slate-50 transition-colors"
                >
                  <div className="flex-1">
                    <p className="font-semibold text-sm">{produto.descricao}</p>
                    <div className="flex gap-3 text-xs text-slate-600 mt-1">
                      <span>Código: {produto.codigo || "-"}</span>
                      <span>Custo: {formatBRL(produto.custo_medio)}</span>
                      {produto.setor_atividade_nome && (
                        <Badge variant="outline" className="text-xs">
                          {produto.setor_atividade_nome}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!allowEditar}
                    onClick={() => handleAdicionarProdutoIndividual?.(produto)}
                    className="h-8 px-2.5 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-50"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
            {listaFiltrados.length === 0 && (
              <p className="text-center text-slate-500 py-4 text-sm">
                {searchProduto ? "Nenhum produto encontrado" : "Todos os produtos já foram adicionados"}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {modoInclusao === "lote" && (
        <Card>
          <CardHeader className="bg-purple-50 border-b pb-3">
            <CardTitle className="text-base">Filtros por Dupla Classificação</CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-4">
            <Alert className="border-indigo-200 bg-indigo-50">
              <AlertDescription className="text-xs text-indigo-900">
                Combine Setor + Grupo + Marca para inclusão cirúrgica de produtos
              </AlertDescription>
            </Alert>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Setor de Atividade</label>
                <select
                  value={filtroLote.setor_id || ""}
                  onChange={(e) => setFiltroLote?.({ ...filtroLote, setor_id: e.target.value })}
                  className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white"
                >
                  <option value="">Todos</option>
                  {listaSetores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.icone ? `${s.icone} ` : ""}
                      {s.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Grupo/Linha</label>
                <select
                  value={filtroLote.grupo_id || ""}
                  onChange={(e) => setFiltroLote?.({ ...filtroLote, grupo_id: e.target.value })}
                  className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white"
                >
                  <option value="">Todos</option>
                  {listaGrupos.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.nome_grupo || g.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Marca</label>
                <select
                  value={filtroLote.marca_id || ""}
                  onChange={(e) => setFiltroLote?.({ ...filtroLote, marca_id: e.target.value })}
                  className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white"
                >
                  <option value="">Todas</option>
                  {listaMarcas.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nome_marca || m.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">NCM (Início)</label>
                <input
                  type="text"
                  value={filtroLote.ncm || ""}
                  onChange={(e) => setFiltroLote?.({ ...filtroLote, ncm: e.target.value })}
                  placeholder="Ex: 7214"
                  className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Curva ABC</label>
                <select
                  value={filtroLote.curva_abc || ""}
                  onChange={(e) => setFiltroLote?.({ ...filtroLote, curva_abc: e.target.value })}
                  className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white"
                >
                  <option value="">Todos</option>
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Tipo</label>
                <select
                  value={filtroLote.eh_bitola || ""}
                  onChange={(e) => setFiltroLote?.({ ...filtroLote, eh_bitola: e.target.value })}
                  className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white"
                >
                  <option value="">Todos</option>
                  <option value="true">Bitolas</option>
                  <option value="false">Não-Bitolas</option>
                </select>
              </div>
            </div>
            <button
              type="button"
              data-testid="btn-adicionar-lote-tabela"
              onClick={handleAdicionarProdutosLote}
              disabled={!allowEditar || listaDisponiveis.length === 0}
              className="w-full h-9 px-4 rounded-md bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium flex items-center justify-center disabled:opacity-50"
            >
              <Package className="w-4 h-4 mr-2" />
              Adicionar {listaDisponiveis.length} Produtos Filtrados
            </button>
            <div className="grid grid-cols-3 gap-2 text-xs text-center">
              <div className="p-2 bg-indigo-50 rounded">
                <p className="font-semibold text-indigo-900">{listaDisponiveis.length}</p>
                <p className="text-indigo-600">Disponíveis</p>
              </div>
              <div className="p-2 bg-green-50 rounded">
                <p className="font-semibold text-green-900">{listaItens.length}</p>
                <p className="text-green-600">Na Tabela</p>
              </div>
              <div className="p-2 bg-slate-50 rounded">
                <p className="font-semibold text-slate-900">{listaProdutos.length}</p>
                <p className="text-slate-600">Total</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {listaItens.length > 0 && (
        <Card>
          <CardHeader className="bg-green-50 border-b pb-3">
            <CardTitle className="text-base">Itens da Tabela ({listaItens.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {listaItens.map((item, idx) => (
                <div
                  key={item.produto_id || idx}
                  className="flex items-center justify-between p-3 border rounded hover:bg-slate-50"
                >
                  <div className="flex-1">
                    <p className="font-semibold text-sm">{item.produto_descricao}</p>
                    <div className="flex gap-3 mt-1 text-xs flex-wrap">
                      {item.setor_atividade_nome && (
                        <Badge className="bg-indigo-100 text-indigo-700 text-xs">
                          <Factory className="w-3 h-3 mr-1" />
                          {item.setor_atividade_nome}
                        </Badge>
                      )}
                      {item.grupo_produto_nome && (
                        <Badge className="bg-cyan-100 text-cyan-700 text-xs">
                          <Boxes className="w-3 h-3 mr-1" />
                          {item.grupo_produto_nome}
                        </Badge>
                      )}
                      {item.marca_nome && (
                        <Badge className="bg-orange-100 text-orange-700 text-xs">
                          <Award className="w-3 h-3 mr-1" />
                          {item.marca_nome}
                        </Badge>
                      )}
                    </div>
                    <div className="flex gap-4 mt-2 text-xs text-slate-600">
                      <span>
                        Custo: <strong>{formatBRL(item.custo_base)}</strong>
                      </span>
                      <span>
                        Preço: <strong className="text-green-700">{formatBRL(item.preco)}</strong>
                      </span>
                      <span>
                        Margem: <strong>{Number(item.margem_percentual || 0).toFixed(1)}%</strong>
                      </span>
                      {item.markup_aplicado_ia && (
                        <Badge className="bg-purple-100 text-purple-700 text-xs">
                          <Sparkles className="w-3 h-3 mr-1" />
                          Markup IA: {Number(item.markup_aplicado_ia).toFixed(1)}%
                        </Badge>
                      )}
                    </div>
                    {item.sugestao_ia && (
                      <Badge className="mt-2 bg-orange-100 text-orange-700 text-xs">{item.sugestao_ia}</Badge>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={!allowEditar}
                    onClick={() => handleRemoverItem?.(idx)}
                    className="p-1.5 rounded hover:bg-red-50 disabled:opacity-50"
                  >
                    <X className="w-4 h-4 text-red-600" />
                  </button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </>
  );
}
