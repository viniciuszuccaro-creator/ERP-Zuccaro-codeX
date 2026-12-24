import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Truck, Calculator, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

const TIPOS_FRETE_PERMITIDOS = new Set(['CIF', 'FOB', 'Retirada']);

function parseFreteEstrito(valor) {
  const trimmed = String(valor ?? '').trim();
  if (trimmed === '') return 0;
  if (!/^\d+(?:\.\d{1,2})?$/.test(trimmed)) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

export function calcularDataEntregaSugeridaSP(formData = {}, baseDate = new Date()) {
  const diasProducao =
    (formData?.itens_armado_padrao?.length || 0) > 0 ||
    (formData?.itens_corte_dobra?.length || 0) > 0
      ? 7
      : 2;
  const diasFrete = 3;
  const alvo = new Date(baseDate.getTime() + (diasProducao + diasFrete) * 24 * 60 * 60 * 1000);
  const dataIsoSP = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(alvo);
  return { dataIsoSP, diasProducao, diasFrete };
}

export default function FreteCard({
  formData = {},
  setFormData,
  freteGratis = false,
  onCalcularFrete,
}) {
  const [erroValidacao, setErroValidacao] = useState('');

  const tipoAtual = TIPOS_FRETE_PERMITIDOS.has(formData?.tipo_frete)
    ? formData.tipo_frete
    : 'CIF';

  const handleValorFrete = (raw) => {
    if (freteGratis) return;
    const parsed = parseFreteEstrito(raw);
    if (parsed === null) {
      setErroValidacao('Valor do frete inválido: informe um valor não negativo com até 2 casas decimais.');
      return;
    }
    setErroValidacao('');
    setFormData?.((prev) => ({ ...prev, valor_frete: parsed }));
  };

  const handleHorario = (campo, valor) => {
    const atual = formData?.endereco_entrega_principal || {};
    const inicio = campo === 'horario_inicio' ? valor : atual.horario_inicio || '';
    const fim = campo === 'horario_fim' ? valor : atual.horario_fim || '';
    if (inicio && fim && fim < inicio) {
      setErroValidacao('Janela de entrega inválida: o horário final deve ser posterior ao inicial.');
      return;
    }
    setErroValidacao('');
    setFormData?.((prev) => ({
      ...prev,
      endereco_entrega_principal: {
        ...(prev?.endereco_entrega_principal || {}),
        [campo]: valor,
      },
    }));
  };

  return (
    <Card className="w-full" data-testid="frete-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Truck className="w-5 h-5 text-orange-600" />
            Informações de Frete
          </CardTitle>
          <button
            type="button"
            data-testid="btn-calcular-frete"
            onClick={() => onCalcularFrete?.()}
            className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Calculator className="w-4 h-4" />
            Calcular Frete
          </button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {erroValidacao && (
          <Alert className="border-red-300 bg-red-50" data-testid="frete-erro-validacao">
            <AlertTriangle className="h-4 w-4 text-red-700" />
            <AlertDescription className="text-red-900">{erroValidacao}</AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="frete-tipo" className="block text-sm font-medium text-slate-700">
              Tipo de Logística *
            </label>
            <select
              id="frete-tipo"
              data-testid="frete-tipo-select"
              value={tipoAtual}
              onChange={(e) => {
                const novoTipo = e.target.value;
                if (!TIPOS_FRETE_PERMITIDOS.has(novoTipo)) return;
                setErroValidacao('');
                setFormData?.((prev) => ({
                  ...prev,
                  tipo_frete: novoTipo,
                  ...(novoTipo === 'Retirada' ? { valor_frete: 0 } : {}),
                }));
                if (novoTipo === 'Retirada') {
                  toast.info('💡 RETIRADA - cliente buscará no local');
                } else {
                  toast.info('💡 ENTREGA - será enviado ao cliente');
                }
              }}
              className="mt-1 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
            >
              <option value="CIF">🚚 ENTREGA - CIF (Por nossa conta)</option>
              <option value="FOB">🚚 ENTREGA - FOB (Por conta do cliente)</option>
              <option value="Retirada">📦 RETIRADA no local</option>
            </select>
            <p className="text-xs text-slate-500 mt-1" data-testid="frete-tipo-hint">
              {tipoAtual === 'Retirada'
                ? '📦 Cliente retirará o pedido na empresa'
                : '🚚 Pedido será entregue no endereço'}
            </p>
          </div>

          <div>
            <label htmlFor="frete-valor" className="block text-sm font-medium text-slate-700">
              Valor do Frete
            </label>
            <input
              id="frete-valor"
              type="number"
              min="0"
              step="0.01"
              data-testid="frete-valor-input"
              defaultValue={freteGratis ? 0 : formData?.valor_frete ?? 0}
              onChange={(e) => handleValorFrete(e.target.value)}
              disabled={freteGratis}
              className={`mt-1 w-full h-10 rounded-md border border-slate-300 px-3 text-sm ${
                freteGratis ? 'bg-green-50 font-bold text-green-600' : 'bg-white'
              }`}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="frete-previsao" className="block text-sm font-medium text-slate-700">
                Previsão Entrega
              </label>
              <button
                type="button"
                data-testid="btn-sugerir-previsao"
                onClick={() => {
                  const { dataIsoSP, diasProducao, diasFrete } =
                    calcularDataEntregaSugeridaSP(formData);
                  setFormData?.((prev) => ({
                    ...prev,
                    data_prevista_entrega: dataIsoSP,
                  }));
                  toast.success(
                    `📅 Data sugerida: +${diasProducao} dias produção + ${diasFrete} dias frete`
                  );
                }}
                className="text-xs text-blue-600 hover:underline font-medium"
              >
                Sugerir
              </button>
            </div>
            <input
              id="frete-previsao"
              type="date"
              data-testid="frete-previsao-input"
              value={formData?.data_prevista_entrega || ''}
              onChange={(e) =>
                setFormData?.((prev) => ({ ...prev, data_prevista_entrega: e.target.value }))
              }
              className="w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="frete-janela-inicio" className="block text-sm font-medium text-slate-700">
              Janela de Entrega - Início
            </label>
            <input
              id="frete-janela-inicio"
              type="time"
              data-testid="frete-horario-inicio"
              value={formData?.endereco_entrega_principal?.horario_inicio || ''}
              onChange={(e) => handleHorario('horario_inicio', e.target.value)}
              className="mt-1 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="frete-janela-fim" className="block text-sm font-medium text-slate-700">
              Janela de Entrega - Fim
            </label>
            <input
              id="frete-janela-fim"
              type="time"
              data-testid="frete-horario-fim"
              value={formData?.endereco_entrega_principal?.horario_fim || ''}
              onChange={(e) => handleHorario('horario_fim', e.target.value)}
              className="mt-1 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
