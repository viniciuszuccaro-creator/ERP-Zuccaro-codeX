import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Send, AlertCircle, Award } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useContextoVisual } from "@/components/lib/useContextoVisual";

const selectClassName =
  "w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500";

export default function CotacaoFormDialog({
  dialogOpen,
  setDialogOpen,
  formCotacao,
  setFormCotacao,
  handleSubmit,
  adicionarItem,
  removerItem,
  toggleFornecedor,
  produtos = [],
  fornecedores = [],
  criarCotacaoMutation,
}) {
  const { filterInContext, empresaAtual, grupoAtual } = useContextoVisual();
  const groupId = grupoAtual?.id ?? null;
  const empresaId = empresaAtual?.id ?? null;

  const { data: unidadesMedida = [], isLoading: loadingUnidades } = useQuery({
    queryKey: ["unidades-medida-cotacao", groupId, empresaId],
    queryFn: () => filterInContext("UnidadeMedida", {}, "sigla", 100),
    enabled: Boolean(groupId || empresaId),
    staleTime: 60000,
  });

  return (
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto w-full">
        <DialogHeader>
          <DialogTitle>Nova Cotação de Compras</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label htmlFor="cot-descricao">Descrição da Cotação *</Label>
            <Input
              id="cot-descricao"
              value={formCotacao.descricao}
              onChange={(e) => setFormCotacao({ ...formCotacao, descricao: e.target.value })}
              placeholder="Ex: Cotação de Bitolas - Lote Fevereiro"
              required
            />
          </div>

          <div>
            <Label htmlFor="cot-data-limite">Data Limite para Respostas *</Label>
            <Input
              id="cot-data-limite"
              type="date"
              value={formCotacao.data_limite_resposta}
              onChange={(e) =>
                setFormCotacao({ ...formCotacao, data_limite_resposta: e.target.value })
              }
              required
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-3">
              <Label>Itens para Cotação *</Label>
              <Button type="button" size="sm" variant="outline" onClick={adicionarItem}>
                <Plus className="w-4 h-4 mr-2" />
                Adicionar Item
              </Button>
            </div>
            <div className="space-y-3">
              {(formCotacao.itens || []).map((item, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start p-3 bg-slate-50 rounded-lg"
                >
                  <div className="md:col-span-5">
                    <select
                      aria-label={`Produto do item ${idx + 1}`}
                      className={selectClassName}
                      value={item.produto_descricao}
                      onChange={(e) => {
                        const novosItens = [...formCotacao.itens];
                        novosItens[idx] = { ...novosItens[idx], produto_descricao: e.target.value };
                        setFormCotacao({ ...formCotacao, itens: novosItens });
                      }}
                    >
                      <option value="">Selecione o produto</option>
                      {produtos.map((p) => (
                        <option key={p.id} value={p.descricao}>
                          {p.codigo} - {p.descricao}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <Input
                      aria-label={`Quantidade do item ${idx + 1}`}
                      type="number"
                      value={item.quantidade}
                      onChange={(e) => {
                        const novosItens = [...formCotacao.itens];
                        novosItens[idx] = {
                          ...novosItens[idx],
                          quantidade: parseFloat(e.target.value) || 0,
                        };
                        setFormCotacao({ ...formCotacao, itens: novosItens });
                      }}
                      placeholder="Qtd"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <select
                      aria-label={`Unidade do item ${idx + 1}`}
                      className={selectClassName}
                      value={item.unidade}
                      onChange={(e) => {
                        const novosItens = [...formCotacao.itens];
                        novosItens[idx] = { ...novosItens[idx], unidade: e.target.value };
                        setFormCotacao({ ...formCotacao, itens: novosItens });
                      }}
                    >
                      <option value={item.unidade || "UN"}>{item.unidade || "UN"}</option>
                      {loadingUnidades && (
                        <option value="_loading" disabled>
                          Carregando...
                        </option>
                      )}
                      {unidadesMedida.map((u) => (
                        <option key={u.id} value={u.sigla || u.nome}>
                          {u.sigla ? `${u.sigla}${u.nome ? ` - ${u.nome}` : ""}` : u.nome}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <Input
                      aria-label={`Observações do item ${idx + 1}`}
                      value={item.observacoes}
                      onChange={(e) => {
                        const novosItens = [...formCotacao.itens];
                        novosItens[idx] = { ...novosItens[idx], observacoes: e.target.value };
                        setFormCotacao({ ...formCotacao, itens: novosItens });
                      }}
                      placeholder="Obs"
                    />
                  </div>

                  <div className="md:col-span-1 flex items-center justify-center">
                    {formCotacao.itens.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removerItem(idx)}
                        className="text-red-600"
                      >
                        ×
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <Label className="mb-3 block">
              Fornecedores Convidados * (selecione ao menos 2)
            </Label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-60 overflow-y-auto border rounded-lg p-3">
              {fornecedores
                .filter((f) => f.status === "Ativo")
                .map((fornecedor) => (
                  <label
                    key={fornecedor.id}
                    className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg hover:bg-slate-100 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={(formCotacao.fornecedores_selecionados || []).includes(
                        fornecedor.id
                      )}
                      onChange={() => toggleFornecedor(fornecedor.id)}
                      className="h-4 w-4 accent-blue-600"
                    />
                    <div className="flex-1">
                      <p className="font-medium text-sm">{fornecedor.nome}</p>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Badge variant="outline" className="text-xs">
                          {fornecedor.categoria}
                        </Badge>
                        {fornecedor.nota_media > 0 && (
                          <span className="flex items-center gap-1">
                            <Award className="w-3 h-3 text-amber-500" />
                            {fornecedor.nota_media.toFixed(1)}
                          </span>
                        )}
                      </div>
                    </div>
                  </label>
                ))}
            </div>
            {(formCotacao.fornecedores_selecionados || []).length < 2 && (
              <p className="text-xs text-orange-600 mt-2">
                <AlertCircle className="w-3 h-3 inline mr-1" />
                Selecione ao menos 2 fornecedores para cotação
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="cot-obs">Observações Gerais</Label>
            <Textarea
              id="cot-obs"
              value={formCotacao.observacoes_gerais}
              onChange={(e) =>
                setFormCotacao({ ...formCotacao, observacoes_gerais: e.target.value })
              }
              placeholder="Condições especiais, prazos, formas de pagamento..."
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={
                criarCotacaoMutation?.isPending ||
                (formCotacao.fornecedores_selecionados || []).length < 2
              }
              className="bg-cyan-600 hover:bg-cyan-700"
            >
              <Send className="w-4 h-4 mr-2" />
              {criarCotacaoMutation?.isPending ? "Enviando..." : "Criar e Enviar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
