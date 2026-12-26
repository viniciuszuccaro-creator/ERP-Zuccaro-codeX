import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Lock, AlertTriangle } from 'lucide-react';
import usePermissions from '@/components/lib/usePermissions';
import { useContextoVisual } from '@/components/lib/useContextoVisual';

function parseSerieEstrita(valor) {
  const trimmed = String(valor ?? '').trim();
  if (!/^\d{1,3}$/.test(trimmed)) return null;
  const num = Number(trimmed);
  if (!Number.isSafeInteger(num) || num < 1 || num > 999) return null;
  return trimmed;
}

function parseNumeroEstrito(valor) {
  if (typeof valor === 'number') {
    return Number.isSafeInteger(valor) && valor >= 1 ? valor : null;
  }
  const trimmed = String(valor ?? '').trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const num = Number(trimmed);
  return Number.isSafeInteger(num) && num >= 1 ? num : null;
}

function SerieCard({ titulo, cor, serieField, numField, formData, onSerieChange, onNumeroChange }) {
  return (
    <Card data-testid={`serie-card-${serieField}`}>
      <CardHeader className={`${cor} border-b`}>
        <CardTitle className="text-sm">{titulo}</CardTitle>
      </CardHeader>
      <CardContent className="p-6 space-y-4">
        <div>
          <label htmlFor={`input-${serieField}`} className="block text-sm font-medium text-slate-700">
            Série (1 a 999)
          </label>
          <input
            id={`input-${serieField}`}
            type="text"
            maxLength={3}
            data-testid={`input-${serieField}`}
            defaultValue={formData[serieField] ?? '1'}
            onChange={(e) => onSerieChange(serieField, e.target.value)}
            className="mt-2 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
          />
        </div>
        <div>
          <label htmlFor={`input-${numField}`} className="block text-sm font-medium text-slate-700">
            Próximo Número (inteiro &ge; 1)
          </label>
          <input
            id={`input-${numField}`}
            type="number"
            min="1"
            step="1"
            data-testid={`input-${numField}`}
            defaultValue={formData[numField] ?? 1}
            onChange={(e) => onNumeroChange(numField, e.target.value)}
            className="mt-2 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
          />
        </div>
      </CardContent>
    </Card>
  );
}

/** Sub-componente: Aba Séries e Numeração (NF-e, NFC-e, NFS-e) */
export default function FiscalTabSeries({
  formData = {},
  setFormData,
  hasPermissionOverride,
  contextoOverride,
}) {
  const { hasPermission, isLoading: loadingPerm } = usePermissions();
  const contextoHook = useContextoVisual();
  const contexto = contextoOverride || contextoHook;

  const empresaId = contexto?.empresaAtual?.id || null;
  const groupId = contexto?.grupoAtual?.id || null;
  const contextoValido = Boolean(empresaId && groupId);

  const permitido =
    typeof hasPermissionOverride === 'boolean'
      ? hasPermissionOverride
      : !loadingPerm && hasPermission('Fiscal', 'configuracoes', 'editar');

  const [erroValidacao, setErroValidacao] = useState('');

  if (!permitido) {
    return (
      <Alert className="border-red-300 bg-red-50" data-testid="fiscal-tab-series-rbac-bloqueado">
        <Lock className="h-4 w-4 text-red-700" />
        <AlertDescription className="text-red-900">
          Acesso restrito: permissão fiscal necessária para configurar séries e numeração.
        </AlertDescription>
      </Alert>
    );
  }

  if (!contextoValido) {
    return (
      <Alert className="border-amber-300 bg-amber-50" data-testid="fiscal-tab-series-contexto-invalido">
        <AlertTriangle className="h-4 w-4 text-amber-700" />
        <AlertDescription className="text-amber-900">
          Selecione Grupo e Empresa válidos para configurar séries e numeração fiscal.
        </AlertDescription>
      </Alert>
    );
  }

  const handleSerieChange = (campo, valor) => {
    const parsed = parseSerieEstrita(valor);
    if (parsed === null) {
      setErroValidacao(`Série inválida em ${campo}: informe um inteiro entre 1 e 999.`);
      return;
    }
    setErroValidacao('');
    setFormData?.({ ...formData, [campo]: parsed });
  };

  const handleNumeroChange = (campo, valor) => {
    const parsed = parseNumeroEstrito(valor);
    if (parsed === null) {
      setErroValidacao(`Número inicial inválido em ${campo}: informe um inteiro positivo (>= 1).`);
      return;
    }
    setErroValidacao('');
    setFormData?.({ ...formData, [campo]: parsed });
  };

  return (
    <div className="space-y-4" data-testid="fiscal-tab-series-container">
      {erroValidacao && (
        <Alert className="border-red-300 bg-red-50" data-testid="fiscal-series-erro-validacao">
          <AlertTriangle className="h-4 w-4 text-red-700" />
          <AlertDescription className="text-red-900">{erroValidacao}</AlertDescription>
        </Alert>
      )}
      <div className="grid md:grid-cols-3 gap-6">
        <SerieCard
          titulo="NF-e (Modelo 55)"
          cor="bg-blue-50"
          serieField="serie_nfe"
          numField="proximo_numero_nfe"
          formData={formData}
          onSerieChange={handleSerieChange}
          onNumeroChange={handleNumeroChange}
        />
        <SerieCard
          titulo="NFC-e (Modelo 65)"
          cor="bg-purple-50"
          serieField="serie_nfce"
          numField="proximo_numero_nfce"
          formData={formData}
          onSerieChange={handleSerieChange}
          onNumeroChange={handleNumeroChange}
        />
        <SerieCard
          titulo="NFS-e"
          cor="bg-green-50"
          serieField="serie_nfse"
          numField="proximo_numero_nfse"
          formData={formData}
          onSerieChange={handleSerieChange}
          onNumeroChange={handleNumeroChange}
        />
      </div>
    </div>
  );
}
