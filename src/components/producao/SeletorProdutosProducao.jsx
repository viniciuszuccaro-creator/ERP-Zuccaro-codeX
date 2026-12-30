import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Search, Factory, Package, AlertTriangle,
  CheckCircle2, Zap, Filter
} from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";
import { useUser } from "@/components/lib/UserContext";
import { isProdutoMateriaPrima } from "@/components/cadastros/produto/produtoTipoPolicy";

/**
 * V21.6 - SELETOR INTELIGENTE DE PRODUTOS PARA PRODUCAO
 * Usado em Ordens de Producao para selecionar materia-prima
 * Filtra apenas produtos do tipo "Materia-Prima Producao"
 * Mostra estoque disponivel em tempo real
 * Alerta de estoque insuficiente
 * Busca inteligente por descricao, codigo, bitola
 * Filtros por tipo de aco, diametro
 * @param {{onSelecionarProduto: (produto: Record<string, unknown>) => void, quantidadeNecessaria?: number}} props
 */
export default function SeletorProdutosProducao({ onSelecionarProduto, quantidadeNecessaria }) {
  const { contextoCanonico, contextoValido: contextoVisualValido, isLoading: carregandoContexto, filterInContext } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const { user } = useUser();
  const { groupId, empresaId, scopeType } = contextoCanonico;
  const contextoValido = contextoVisualValido && !carregandoContexto && Boolean(user?.id);
  const canViewProdutos = hasPermission('Estoque', 'Produtos', 'visualizar') ||
    hasPermission('Estoque', 'Produtos', 'ver') ||
    hasPermission('Producao', 'Produtos', 'visualizar') ||
    hasPermission('Producao', 'Ordens Producao', 'visualizar') ||
    hasPermission('Producao', 'Ordens Producao', 'criar') ||
    hasPermission('Producao', null, 'visualizar') ||
    hasPermission('Producao', null, 'criar') ||
    hasPermission('Produção', 'Produtos', 'visualizar') ||
    hasPermission('Produção', 'Ordens Produção', 'visualizar') ||
    hasPermission('Produção', 'Ordens Produção', 'criar');
  const canSelectProduto = hasPermission('Produção', 'Ordens Produção', 'criar') ||
    hasPermission('Produção', 'Ordens Produção', 'editar') ||
    hasPermission('Producao', 'Ordens Producao', 'criar') ||
    hasPermission('Producao', 'Ordens Producao', 'editar') ||
    hasPermission('Producao', null, 'criar') ||
    hasPermission('Producao', null, 'editar');
  const [busca, setBusca] = useState('');
  const [filtroBitola, setFiltroBitola] = useState('todos');
  const [filtroTipoAco, setFiltroTipoAco] = useState('todos');

  const { data: produtos = [], isLoading } = useQuery({
    queryKey: ['produtos-producao-ativas', groupId, empresaId, scopeType, user?.id],
    queryFn: async () => {
      const all = await filterInContext('Produto', {}, 'descricao', 1000);
      return all.filter(p =>
        isProdutoMateriaPrima(p.tipo_item) &&
        p.status === 'Ativo'
      );
    },
    enabled: contextoValido && canViewProdutos
  });
  const auditarSelecaoProduto = ({ produto, sucesso = true, descricao }) => {
    base44.entities.AuditLog.create({
      usuario: user?.full_name || user?.email || "Usuário local",
      usuario_id: user?.id || null,
      empresa_id: empresaId,
      group_id: groupId,
      grupo_id: groupId,
      acao: sucesso ? "Seleção" : "SeletorProdutoProducao.bloqueado",
      modulo: "Produção",
      entidade: "Produto",
      registro_id: produto?.id || null,
      tipo_auditoria: sucesso ? "ui" : "seguranca",
      descricao,
      dados_novos: {
        produto_id: produto?.id,
        codigo: produto?.codigo,
        descricao: produto?.descricao,
        quantidadeNecessaria
      },
      sucesso,
      data_hora: new Date().toISOString()
    }).catch((error) => console.warn("Falha ao auditar seletor de produto:", error));
  };

  const handleSelecionarProduto = (produto) => {
    if (!contextoValido || !canSelectProduto) {
      auditarSelecaoProduto({ produto, sucesso: false, descricao: "Tentativa de selecionar produto de produção sem contexto ou permissão." });
      return;
    }
    auditarSelecaoProduto({ produto, descricao: "Produto de produção selecionado para OP." });
    onSelecionarProduto && onSelecionarProduto(produto);
  };

  const produtosFiltrados = produtos.filter(p => {
    const matchBusca = !busca ||
      p.descricao?.toLowerCase().includes(busca.toLowerCase()) ||
      p.codigo?.toLowerCase().includes(busca.toLowerCase());

    const matchBitola = filtroBitola === 'todos' ||
      (filtroBitola === 'bitolas' && p.eh_bitola) ||
      (filtroBitola === 'outros' && !p.eh_bitola);

    const matchTipoAco = filtroTipoAco === 'todos' || p.tipo_aco === filtroTipoAco;

    return matchBusca && matchBitola && matchTipoAco;
  });

  // Estatísticas
  const totalProdutos = produtos.length;
  const totalBitolas = produtos.filter(p => p.eh_bitola).length;
  const produtosComEstoque = produtos.filter(p => (p.estoque_disponivel || p.estoque_atual || 0) > 0).length;

  return (
    <div className="w-full h-full space-y-4" data-permission="Producao.OrdensProducao.visualizar" data-context-required="true">
      {/* Header com Estatísticas */}
      <Alert className="border-orange-300 bg-orange-50">
        <Factory className="w-5 h-5 text-orange-600" />
        <AlertDescription>
          <p className="font-semibold text-orange-900 mb-2">
            ðŸ­ Produtos Disponíveis para Produção
          </p>
          <div className="flex gap-6 text-sm text-orange-800">
            <span>â€¢ Total: <strong>{totalProdutos}</strong></span>
            <span>â€¢ Bitolas: <strong>{totalBitolas}</strong></span>
            <span>â€¢ Com Estoque: <strong>{produtosComEstoque}</strong></span>
          </div>
        </AlertDescription>
      </Alert>

      {/* Filtros */}
      <div className="flex gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" aria-hidden />
          <Input
            type="search"
            autoComplete="off"
            spellCheck={false}
            aria-label="Buscar produto de produção por nome, código ou bitola"
            value={busca}
            disabled={!contextoValido || !canViewProdutos}
            data-permission="Estoque.Produtos.visualizar"
            data-context-required="true"
            data-action="producao-produtos-busca"
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar produto, código ou bitola…"
            className="pl-10"
          />
        </div>
        <Select value={filtroBitola} onValueChange={setFiltroBitola} disabled={!contextoValido || !canViewProdutos}>
          <SelectTrigger className="w-40" aria-label="Filtrar tipo de produto de produção">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos Tipos</SelectItem>
            <SelectItem value="bitolas">Apenas Bitolas</SelectItem>
            <SelectItem value="outros">Outros</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filtroTipoAco} onValueChange={setFiltroTipoAco} disabled={!contextoValido || !canViewProdutos}>
          <SelectTrigger className="w-32" aria-label="Selecionar produto de produção">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos Aços</SelectItem>
            <SelectItem value="CA-25">CA-25</SelectItem>
            <SelectItem value="CA-50">CA-50</SelectItem>
            <SelectItem value="CA-60">CA-60</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Lista de Produtos */}
      <Card className="border-slate-200">
        <CardHeader className="bg-slate-50 border-b">
          <CardTitle className="text-base">
            Produtos Encontrados ({produtosFiltrados.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="max-h-[400px] overflow-y-auto divide-y">
            {!contextoValido || !canViewProdutos ? (
              <div className="text-center py-12 text-slate-500">
                <AlertTriangle className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p>Selecione contexto válido e confirme permissão para consultar produtos de Estoque.</p>
              </div>
            ) : isLoading ? (
              <div className="text-center py-12">
                <p className="text-slate-500" role="status" aria-live="polite" aria-busy="true">Carregando produtos...</p>
              </div>
            ) : produtosFiltrados.length === 0 ? (
              <div className="text-center py-12">
                <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500 font-semibold mb-2" role="status" aria-live="polite">Nenhum produto encontrado</p>
                <p className="text-sm text-slate-400">
                  Ajuste os filtros ou cadastre novos produtos
                </p>
              </div>
            ) : (
              produtosFiltrados.map((produto) => {
                const estoqueDisponivel = produto.estoque_disponivel || produto.estoque_atual || 0;
                const estoqueInsuficiente = quantidadeNecessaria && estoqueDisponivel < quantidadeNecessaria;

                return (
                  <div
                    key={produto.id}
                    className="p-4 hover:bg-slate-50 transition-colors cursor-pointer"
                    onClick={() => handleSelecionarProduto(produto)}
                    data-permission="Producao.OrdensProducao.criar"
                    data-action="SeletorProdutosProducao.selecionar"
                    data-sensitive
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <p className="font-semibold text-slate-900">{produto.descricao}</p>
                          {produto.eh_bitola && (
                            <Badge className="bg-blue-600 text-white">
                              <Zap className="w-3 h-3 mr-1" />
                              {produto.tipo_aco} {produto.bitola_diametro_mm}mm
                            </Badge>
                          )}
                        </div>

                        <div className="flex gap-4 text-xs text-slate-600">
                          <span>SKU: {produto.codigo}</span>
                          <span>NCM: {produto.ncm || 'N/A'}</span>
                          {produto.peso_teorico_kg_m > 0 && (
                            <span>Peso: {produto.peso_teorico_kg_m} kg/m</span>
                          )}
                        </div>
                      </div>

                      <div className="text-right">
                        <p className={`text-lg font-bold ${
                          estoqueInsuficiente ? 'text-red-600' :
                          estoqueDisponivel > 0 ? 'text-green-600' :
                          'text-slate-400'
                        }`}>
                          {estoqueDisponivel} {produto.unidade_principal}
                        </p>
                        <p className="text-xs text-slate-500">
                          {estoqueInsuficiente ? 'âš ï¸ Insuficiente' :
                           estoqueDisponivel > 0 ? 'âœ… Disponível' :
                           'âŒ Sem estoque'}
                        </p>
                      </div>
                    </div>

                    {estoqueInsuficiente && (
                      <Alert className="border-red-300 bg-red-50 mt-3">
                        <AlertTriangle className="w-4 h-4 text-red-600" />
                        <AlertDescription className="text-xs text-red-800">
                          Necessário: {quantidadeNecessaria} {produto.unidade_principal} â€¢
                          Faltam: {(quantidadeNecessaria - estoqueDisponivel).toFixed(2)} {produto.unidade_principal}
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
