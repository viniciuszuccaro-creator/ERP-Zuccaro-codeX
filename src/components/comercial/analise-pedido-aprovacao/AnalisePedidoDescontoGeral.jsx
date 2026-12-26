import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { TrendingDown, AlertTriangle } from 'lucide-react';
import { parseValorNaoNegativoEstrito } from './useAnalisePedidoCalculo';

function formatarMoedaBRL(valor) {
  const num = Number(valor);
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
    Number.isFinite(num) ? num : 0
  );
}

export default function AnalisePedidoDescontoGeral({
  descontoGeralPercentual = 0,
  setDescontoGeralPercentual,
  descontoGeralValor = 0,
  setDescontoGeralValor,
  descontoGeralCalculado = 0,
}) {
  const [erro, setErro] = useState('');

  const handlePercentual = (val) => {
    const parsed = parseValorNaoNegativoEstrito(val);
    if (parsed === null || parsed > 100) {
      setErro('Informe um percentual de desconto válido entre 0% e 100%.');
      return;
    }
    setErro('');
    setDescontoGeralPercentual?.(parsed);
    setDescontoGeralValor?.(0);
  };

  const handleValor = (val) => {
    const parsed = parseValorNaoNegativoEstrito(val);
    if (parsed === null) {
      setErro('Informe um valor de desconto não negativo com até 2 casas decimais.');
      return;
    }
    setErro('');
    setDescontoGeralValor?.(parsed);
    setDescontoGeralPercentual?.(0);
  };

  return (
    <Card className="border-purple-200 bg-purple-50 w-full" data-testid="analise-desconto-geral-card">
      <CardContent className="p-4">
        <h3 className="font-semibold text-purple-900 mb-3 flex items-center gap-2">
          <TrendingDown className="w-5 h-5" />
          Desconto Geral do Pedido
        </h3>
        {erro && (
          <Alert className="mb-3 border-red-300 bg-red-50" data-testid="desconto-geral-erro">
            <AlertTriangle className="h-4 w-4 text-red-700" />
            <AlertDescription className="text-red-900">{erro}</AlertDescription>
          </Alert>
        )}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="desc-geral-perc" className="block text-sm font-medium text-slate-700">
              Desconto % (percentual)
            </label>
            <input
              id="desc-geral-perc"
              type="number"
              min="0"
              max="100"
              step="0.01"
              data-testid="input-desc-geral-perc"
              defaultValue={descontoGeralPercentual}
              onChange={(e) => handlePercentual(e.target.value)}
              placeholder="0.00"
              className="mt-1 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="desc-geral-val" className="block text-sm font-medium text-slate-700">
              Desconto R$ (valor)
            </label>
            <input
              id="desc-geral-val"
              type="number"
              min="0"
              step="0.01"
              data-testid="input-desc-geral-valor"
              defaultValue={descontoGeralValor}
              onChange={(e) => handleValor(e.target.value)}
              placeholder="0.00"
              className="mt-1 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
            />
          </div>
        </div>
        <div className="mt-3 p-2 bg-purple-100 rounded">
          <p className="text-sm text-purple-800" data-testid="desconto-geral-aplicado">
            <strong>Desconto Geral Aplicado:</strong> {formatarMoedaBRL(descontoGeralCalculado)}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
