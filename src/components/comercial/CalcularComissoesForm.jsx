import React, { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calculator, Calendar } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useToast } from '@/components/ui/use-toast';
import { useQueryClient } from '@tanstack/react-query';

function valorVenda(pedido) {
  const bruto = pedido.valor_total;
  if (typeof bruto !== 'number' && typeof bruto !== 'string') return 0;
  const valor = Number(bruto);
  return Number.isFinite(valor) ? valor : 0;
}

function agruparVendasPorVendedor(pedidos) {
  const grupos = new Map();
  for (const pedido of pedidos) {
    const vendedorId = pedido.vendedor_id;
    const vendedor = pedido.vendedor || 'Sem Vendedor';
    const chave = vendedorId ? `id:${vendedorId}` : `nome:${pedido.vendedor || ''}`;
    let grupo = grupos.get(chave);
    if (!grupo) {
      grupo = { chave, vendedor, vendedor_id: vendedorId, pedidos: [], totalVendas: 0 };
      grupos.set(chave, grupo);
    }
    grupo.pedidos.push(pedido);
    grupo.totalVendas += valorVenda(pedido);
  }
  return [...grupos.values()];
}

export default function CalcularComissoesForm({ onSubmit, onCancel, pedidos = [] }) {
  const emCalculoRef = useRef(false);
  const [emCalculo, setEmCalculo] = useState(false);
  const [periodo, setPeriodo] = useState('mes');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleCalcularComissoes = async () => {
    if (emCalculoRef.current) return;
    emCalculoRef.current = true;
    setEmCalculo(true);
    let contador = 0;
    try {
      const hoje = new Date();
      let dataInicioCalculo = new Date();
      let dataFimCalculo = hoje;

      if (periodo === 'mes') {
        dataInicioCalculo = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
      } else if (periodo === 'trimestre') {
        const trimestre = Math.floor(hoje.getMonth() / 3);
        dataInicioCalculo = new Date(hoje.getFullYear(), trimestre * 3, 1);
      } else if (periodo === 'ano') {
        dataInicioCalculo = new Date(hoje.getFullYear(), 0, 1);
      } else if (periodo === 'personalizado') {
        dataInicioCalculo = new Date(`${dataInicio}T00:00:00`);
        dataFimCalculo = new Date(`${dataFim}T23:59:59.999`);
        if (!Number.isFinite(dataInicioCalculo.getTime()) || !Number.isFinite(dataFimCalculo.getTime())
          || dataInicioCalculo > dataFimCalculo) {
          toast({ title: 'Informe um período válido para calcular comissões', variant: 'destructive' });
          return;
        }
      }

      const pedidosPeriodo = pedidos.filter(p => {
        if (p.status !== 'Aprovado' && p.status !== 'Faturado' && p.status !== 'Entregue') return false;
        const data = p.data_pedido;
        const dataPedido = new Date(typeof data === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data)
          ? `${data}T00:00:00`
          : data);
        return dataPedido >= dataInicioCalculo && dataPedido <= dataFimCalculo;
      });

      if (pedidosPeriodo.length === 0) {
        toast({ title: '⚠️ Nenhum pedido encontrado no período selecionado', variant: 'destructive' });
        return;
      }

      const comissoesPorVendedor = agruparVendasPorVendedor(pedidosPeriodo);
      for (const dados of comissoesPorVendedor) {
        const percentual = 5;
        const valorComissao = dados.totalVendas * (percentual / 100);

        await base44.entities.Comissao.create({
          vendedor: dados.vendedor,
          vendedor_id: dados.vendedor_id,
          pedido_id: dados.pedidos[0]?.id,
          numero_pedido: `Período: ${periodo}`,
          cliente: `${dados.pedidos.length} vendas`,
          data_venda: new Date().toISOString().split('T')[0],
          valor_venda: dados.totalVendas,
          percentual_comissao: percentual,
          valor_comissao: valorComissao,
          status: 'Pendente',
          observacoes: `Comissão calculada automaticamente para ${dados.pedidos.length} vendas no período.`
        });
        contador++;
      }

      toast({ title: `✅ ${contador} comissões calculadas com sucesso!` });
      queryClient.invalidateQueries({ queryKey: ['comissoes'] });
      onSubmit();
    } catch (error) {
      if (contador > 0) {
        queryClient.invalidateQueries({ queryKey: ['comissoes'] });
        toast({
          title: 'Geração de comissões interrompida',
          description: `Comissões gravadas antes da falha: ${contador}. Confira a lista antes de tentar novamente.`,
          variant: 'destructive',
        });
      } else {
        toast({ title: '❌ Erro ao calcular comissões', description: error.message, variant: 'destructive' });
      }
    } finally {
      emCalculoRef.current = false;
      setEmCalculo(false);
    }
  };

  const pedidosDisponiveis = pedidos?.filter(p => 
    p.status === 'Aprovado' || p.status === 'Faturado' || p.status === 'Entregue'
  ) || [];

  const totalVendasDisponiveis = pedidosDisponiveis.reduce((sum, p) => sum + valorVenda(p), 0);

  const breakdownVendedores = agruparVendasPorVendedor(pedidosDisponiveis)
    .filter(grupo => grupo.pedidos.some(pedido => pedido.vendedor))
    .map(grupo => ({
      ...grupo,
      qtdPedidos: grupo.pedidos.length,
      comissao: grupo.totalVendas * 0.05,
    }))
    .sort((a, b) => b.totalVendas - a.totalVendas);

  // Status dos pedidos
  const statusCount = pedidosDisponiveis.reduce((acc, p) => {
    acc[p.status] = (acc[p.status] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="p-6 space-y-6 w-full h-full flex flex-col">
      <h2 className="text-2xl font-bold flex items-center gap-2">
        <Calculator className="w-7 h-7 text-purple-600" />
        Calcular Comissões
      </h2>
      
      <div className="flex-1 space-y-4 overflow-y-auto">
        {/* INFORMAÇÕES GERAIS DO SISTEMA */}
        <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
          <CardContent className="p-4 space-y-3">
            <h4 className="font-bold text-blue-900 flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Dados Disponíveis no Sistema
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white p-3 rounded-lg border border-blue-100">
                <span className="text-xs text-slate-500 block mb-1">Total de Pedidos</span>
                <span className="font-bold text-2xl text-blue-600">{pedidos?.length || 0}</span>
              </div>
              <div className="bg-white p-3 rounded-lg border border-green-100">
                <span className="text-xs text-slate-500 block mb-1">Pedidos Aprovados/Faturados</span>
                <span className="font-bold text-2xl text-green-600">{pedidosDisponiveis.length}</span>
              </div>
              <div className="bg-white p-3 rounded-lg border border-purple-100">
                <span className="text-xs text-slate-500 block mb-1">Vendedores Ativos</span>
                <span className="font-bold text-2xl text-purple-600">{breakdownVendedores.length}</span>
              </div>
              <div className="bg-white p-3 rounded-lg border border-orange-100">
                <span className="text-xs text-slate-500 block mb-1">Total em Vendas</span>
                <span className="font-bold text-xl text-orange-600">
                  R$ {(totalVendasDisponiveis / 1000).toFixed(1)}k
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <div>
          <Label htmlFor="periodo">Período</Label>
          <Select value={periodo} onValueChange={setPeriodo}>
            <SelectTrigger id="periodo">
              <SelectValue placeholder="Selecione o período" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="mes">Mês Atual</SelectItem>
              <SelectItem value="trimestre">Trimestre Atual</SelectItem>
              <SelectItem value="ano">Ano Atual</SelectItem>
              <SelectItem value="personalizado">Personalizado</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {periodo === 'personalizado' && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="dataInicio">Data Início</Label>
              <Input
                id="dataInicio"
                type="date"
                value={dataInicio}
                onChange={(e) => setDataInicio(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="dataFim">Data Fim</Label>
              <Input
                id="dataFim"
                type="date"
                value={dataFim}
                onChange={(e) => setDataFim(e.target.value)}
              />
            </div>
          </div>
        )}

        <Card className="bg-slate-50 border-slate-200">
          <CardContent className="p-4 space-y-3">
            <h4 className="font-semibold text-slate-900">📊 Estimativa de Cálculo:</h4>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Pedidos Disponíveis:</span>
              <span className="font-bold text-lg text-blue-600">{pedidosDisponiveis.length}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Vendedores Únicos:</span>
              <span className="font-bold text-lg text-purple-600">{breakdownVendedores.length}</span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t">
              <span className="text-sm text-slate-600">Total em Vendas:</span>
              <span className="font-bold text-lg text-green-600">
                R$ {totalVendasDisponiveis.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Comissões Estimadas (5%):</span>
              <span className="font-bold text-xl text-orange-600">
                R$ {(totalVendasDisponiveis * 0.05).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="p-4">
            <h4 className="font-semibold mb-2 text-blue-900">O sistema irá:</h4>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• Buscar todos os pedidos aprovados/faturados no período</li>
              <li>• Agrupar por vendedor</li>
              <li>• Calcular comissão de 5% sobre o total</li>
              <li>• Criar registros pendentes de aprovação</li>
            </ul>
          </CardContent>
        </Card>

        {/* BREAKDOWN POR VENDEDOR */}
        {breakdownVendedores.length > 0 && (
          <Card className="bg-gradient-to-br from-purple-50 to-pink-50 border-purple-200">
            <CardContent className="p-4">
              <h4 className="font-bold text-purple-900 mb-3 flex items-center gap-2">
                👥 Breakdown por Vendedor
              </h4>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {breakdownVendedores.map(v => (
                  <div key={v.chave} className="bg-white p-3 rounded-lg border border-purple-100 hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-semibold text-slate-900">{v.vendedor}</span>
                      <Badge className="bg-purple-600">{v.qtdPedidos} pedidos</Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-slate-500">Total Vendas:</span>
                        <span className="font-bold text-green-600 ml-2">
                          R$ {v.totalVendas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Comissão:</span>
                        <span className="font-bold text-orange-600 ml-2">
                          R$ {v.comissao.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* STATUS DOS PEDIDOS */}
        {Object.keys(statusCount).length > 0 && (
          <Card className="bg-gradient-to-br from-green-50 to-emerald-50 border-green-200">
            <CardContent className="p-4">
              <h4 className="font-bold text-green-900 mb-3 flex items-center gap-2">
                📋 Status dos Pedidos Incluídos
              </h4>
              <div className="grid grid-cols-3 gap-2">
                {Object.entries(statusCount).map(([status, count]) => (
                  <div key={status} className="bg-white p-2 rounded-lg border border-green-100 text-center">
                    <div className="text-2xl font-bold text-green-600">{count}</div>
                    <div className="text-xs text-slate-500">{status}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* PEDIDOS INCLUÍDOS */}
        {pedidosDisponiveis.length > 0 && (
          <Card className="bg-gradient-to-br from-blue-50 to-cyan-50 border-blue-200">
            <CardContent className="p-4">
              <h4 className="font-bold text-blue-900 mb-3 flex items-center gap-2">
                📦 Últimos Pedidos a Serem Calculados
              </h4>
              <div className="space-y-1 max-h-48 overflow-y-auto text-xs">
                {pedidosDisponiveis.slice(0, 10).map((p, idx) => (
                  <div key={idx} className="bg-white p-2 rounded border border-blue-100 flex justify-between items-center">
                    <div className="flex gap-2 items-center">
                      <span className="font-mono font-semibold text-blue-600">#{p.numero_pedido}</span>
                      <span className="text-slate-600">{p.cliente_nome}</span>
                      <Badge variant="outline" className="text-xs">{p.status}</Badge>
                    </div>
                    <div className="flex gap-2 items-center">
                      <span className="text-slate-500">{p.vendedor}</span>
                      <span className="font-bold text-green-600">
                        R$ {(p.valor_total || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                ))}
                {pedidosDisponiveis.length > 10 && (
                  <div className="text-center text-slate-500 pt-2">
                    ... e mais {pedidosDisponiveis.length - 10} pedidos
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onCancel} disabled={emCalculo}>
          Cancelar
        </Button>
        <Button type="button" onClick={handleCalcularComissoes} disabled={emCalculo} aria-busy={emCalculo || undefined} className="bg-purple-600 hover:bg-purple-700">
          <Calculator className="w-4 h-4 mr-2" />
          Calcular Comissões Agora
        </Button>
      </div>
    </div>
  );
}