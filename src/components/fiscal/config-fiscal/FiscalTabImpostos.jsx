import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Lock, AlertTriangle, Calculator } from 'lucide-react';
import usePermissions from '@/components/lib/usePermissions';
import { useContextoVisual } from '@/components/lib/useContextoVisual';

const REGIMES_PERMITIDOS = new Set([
  'Simples Nacional',
  'Lucro Presumido',
  'Lucro Real',
  'MEI',
]);

function parseAliquotaEstrita(valor) {
  if (typeof valor === 'number') {
    if (!Number.isFinite(valor) || valor < 0 || valor > 100) return null;
    return Math.round(valor * 100) / 100;
  }
  const trimmed = String(valor ?? '').trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(trimmed)) return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0 || num > 100) return null;
  return num;
}

function isCfopValido(valor) {
  return /^\d{4}$/.test(String(valor ?? '').trim());
}

/** Sub-componente: Aba Impostos Padrão (Regime, CFOP, Alíquotas, DIFAL) */
export default function FiscalTabImpostos({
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
      <Alert className="border-red-300 bg-red-50" data-testid="fiscal-tab-impostos-rbac-bloqueado">
        <Lock className="h-4 w-4 text-red-700" />
        <AlertDescription className="text-red-900">
          Acesso restrito: permissão fiscal necessária para editar parâmetros tributários.
        </AlertDescription>
      </Alert>
    );
  }

  if (!contextoValido) {
    return (
      <Alert className="border-amber-300 bg-amber-50" data-testid="fiscal-tab-impostos-contexto-invalido">
        <AlertTriangle className="h-4 w-4 text-amber-700" />
        <AlertDescription className="text-amber-900">
          Selecione Grupo e Empresa válidos para configurar os impostos padrão.
        </AlertDescription>
      </Alert>
    );
  }

  const handleRegimeChange = (regime) => {
    if (!REGIMES_PERMITIDOS.has(regime)) {
      setErroValidacao('Regime tributário fora do contrato permitido.');
      return;
    }
    setErroValidacao('');
    setFormData?.({ ...formData, regime_tributario: regime });
  };

  const handleCfopChange = (campo, valor) => {
    const trimmed = String(valor ?? '').trim();
    if (!isCfopValido(trimmed)) {
      setErroValidacao(`CFOP inválido em ${campo}: informe exatamente 4 dígitos numéricos.`);
      return;
    }
    setErroValidacao('');
    setFormData?.({ ...formData, [campo]: trimmed });
  };

  const handleAliquotaChange = (campo, valor) => {
    const parsed = parseAliquotaEstrita(valor);
    if (parsed === null) {
      setErroValidacao(`Alíquota inválida em ${campo}: informe um percentual entre 0 e 100 com até 2 casas decimais.`);
      return;
    }
    setErroValidacao('');
    setFormData?.({ ...formData, [campo]: parsed });
  };

  return (
    <Card data-testid="fiscal-tab-impostos-card">
      <CardHeader className="bg-emerald-50 border-b">
        <CardTitle className="text-base flex items-center gap-2 text-emerald-900">
          <Calculator className="w-5 h-5 text-emerald-600" />
          Parâmetros Fiscais e Impostos Padrão
        </CardTitle>
      </CardHeader>

      <CardContent className="p-6 space-y-4">
        {erroValidacao && (
          <Alert className="border-red-300 bg-red-50" data-testid="fiscal-impostos-erro-validacao">
            <AlertTriangle className="h-4 w-4 text-red-700" />
            <AlertDescription className="text-red-900">{erroValidacao}</AlertDescription>
          </Alert>
        )}

        <div>
          <label htmlFor="regime-tributario" className="block text-sm font-medium text-slate-700">
            Regime Tributário *
          </label>
          <select
            id="regime-tributario"
            data-testid="impostos-regime-select"
            value={formData.regime_tributario || 'Simples Nacional'}
            onChange={(e) => handleRegimeChange(e.target.value)}
            className="mt-2 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
          >
            <option value="Simples Nacional">Simples Nacional</option>
            <option value="Lucro Presumido">Lucro Presumido</option>
            <option value="Lucro Real">Lucro Real</option>
            <option value="MEI">MEI</option>
          </select>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="cfop-venda" className="block text-sm font-medium text-slate-700">
              CFOP Padrão Venda (4 dígitos)
            </label>
            <input
              id="cfop-venda"
              type="text"
              maxLength={4}
              data-testid="impostos-cfop-venda-input"
              defaultValue={formData.cfop_padrao_venda || '5102'}
              onBlur={(e) => handleCfopChange('cfop_padrao_venda', e.target.value)}
              onChange={(e) => {
                if (isCfopValido(e.target.value)) {
                  handleCfopChange('cfop_padrao_venda', e.target.value);
                }
              }}
              className="mt-2 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="cfop-devolucao" className="block text-sm font-medium text-slate-700">
              CFOP Padrão Devolução (4 dígitos)
            </label>
            <input
              id="cfop-devolucao"
              type="text"
              maxLength={4}
              data-testid="impostos-cfop-devolucao-input"
              defaultValue={formData.cfop_padrao_devolucao || '5202'}
              onBlur={(e) => handleCfopChange('cfop_padrao_devolucao', e.target.value)}
              onChange={(e) => {
                if (isCfopValido(e.target.value)) {
                  handleCfopChange('cfop_padrao_devolucao', e.target.value);
                }
              }}
              className="mt-2 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="aliquota-icms" className="block text-sm font-medium text-slate-700">
              Alíquota ICMS Padrão (%)
            </label>
            <input
              id="aliquota-icms"
              type="number"
              step="0.01"
              data-testid="impostos-aliquota-icms-input"
              defaultValue={formData.aliquota_icms_padrao ?? 18}
              onChange={(e) => handleAliquotaChange('aliquota_icms_padrao', e.target.value)}
              className="mt-2 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="aliquota-pis" className="block text-sm font-medium text-slate-700">
              Alíquota PIS Padrão (%)
            </label>
            <input
              id="aliquota-pis"
              type="number"
              step="0.01"
              data-testid="impostos-aliquota-pis-input"
              defaultValue={formData.aliquota_pis_padrao ?? 1.65}
              onChange={(e) => handleAliquotaChange('aliquota_pis_padrao', e.target.value)}
              className="mt-2 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="aliquota-cofins" className="block text-sm font-medium text-slate-700">
              Alíquota COFINS Padrão (%)
            </label>
            <input
              id="aliquota-cofins"
              type="number"
              step="0.01"
              data-testid="impostos-aliquota-cofins-input"
              defaultValue={formData.aliquota_cofins_padrao ?? 7.6}
              onChange={(e) => handleAliquotaChange('aliquota_cofins_padrao', e.target.value)}
              className="mt-2 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-4 pt-4 border-t">
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              data-testid="impostos-incluir-ipi-check"
              checked={Boolean(formData.incluir_ipi_padrao)}
              onChange={(e) => setFormData?.({ ...formData, incluir_ipi_padrao: e.target.checked })}
            />
            Incluir IPI por padrão
          </label>

          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              data-testid="impostos-difal-check"
              checked={Boolean(formData.calcular_difal_automatico)}
              onChange={(e) =>
                setFormData?.({ ...formData, calcular_difal_automatico: e.target.checked })
              }
            />
            Calcular DIFAL automaticamente
          </label>

          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              data-testid="impostos-reter-servicos-check"
              checked={Boolean(formData.reter_impostos_servicos)}
              onChange={(e) =>
                setFormData?.({ ...formData, reter_impostos_servicos: e.target.checked })
              }
            />
            Reter impostos em serviços
          </label>
        </div>
      </CardContent>
    </Card>
  );
}
