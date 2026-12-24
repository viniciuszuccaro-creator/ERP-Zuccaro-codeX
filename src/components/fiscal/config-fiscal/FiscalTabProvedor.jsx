import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle, Lock, AlertTriangle, Server } from 'lucide-react';
import usePermissions from '@/components/lib/usePermissions';
import { useContextoVisual } from '@/components/lib/useContextoVisual';

const AMBIENTES_PERMITIDOS = new Set(['Homologação', 'Produção']);
const PROVEDORES_PERMITIDOS = new Set([
  'Nenhum',
  'eNotas',
  'Focus NFe',
  'NFe.io',
  'Bling',
  'WebMania',
  'Outro',
]);

function isHttpsUrlValida(url) {
  if (!url) return false;
  try {
    const parsed = new URL(String(url).trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Sub-componente: Aba Provedor NF-e (fail-closed RBAC + URL HTTPS + sem exposição de segredo) */
export default function FiscalTabProvedor({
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

  const [erroUrl, setErroUrl] = useState('');

  if (!permitido) {
    return (
      <Alert className="border-red-300 bg-red-50" data-testid="fiscal-tab-provedor-rbac-bloqueado">
        <Lock className="h-4 w-4 text-red-700" />
        <AlertDescription className="text-red-900">
          Acesso restrito: permissão fiscal necessária para configurar o provedor NF-e.
        </AlertDescription>
      </Alert>
    );
  }

  if (!contextoValido) {
    return (
      <Alert className="border-amber-300 bg-amber-50" data-testid="fiscal-tab-provedor-contexto-invalido">
        <AlertTriangle className="h-4 w-4 text-amber-700" />
        <AlertDescription className="text-amber-900">
          Selecione Grupo e Empresa válidos para configurar o provedor de NF-e.
        </AlertDescription>
      </Alert>
    );
  }

  const ambienteAtual = AMBIENTES_PERMITIDOS.has(formData.ambiente_nfe)
    ? formData.ambiente_nfe
    : 'Homologação';
  const provedorAtual = PROVEDORES_PERMITIDOS.has(formData.provedor_nf)
    ? formData.provedor_nf
    : 'Nenhum';

  const handleApiUrlChange = (valor) => {
    const trimmed = String(valor ?? '').trim();
    if (!trimmed) {
      setErroUrl('');
      setFormData?.({ ...formData, api_url: '' });
      return;
    }
    if (!isHttpsUrlValida(trimmed)) {
      setErroUrl('URL da API inválida: utilize obrigatoriamente protocolo https://.');
      return;
    }
    setErroUrl('');
    setFormData?.({ ...formData, api_url: trimmed });
  };

  return (
    <Card data-testid="fiscal-tab-provedor-card">
      <CardHeader className="bg-purple-50 border-b flex flex-row items-center justify-between">
        <CardTitle className="text-base flex items-center gap-2 text-purple-900">
          <Server className="w-5 h-5 text-purple-600" />
          Provedor de NF-e
        </CardTitle>
        <Badge className={ambienteAtual === 'Produção' ? 'bg-green-600 text-white' : 'bg-yellow-500 text-white'}>
          {ambienteAtual === 'Produção' ? 'Produção' : 'Homologação'}
        </Badge>
      </CardHeader>

      <CardContent className="p-6 space-y-4">
        <div>
          <label htmlFor="ambiente-nfe" className="block text-sm font-medium text-slate-700">
            Ambiente *
          </label>
          <select
            id="ambiente-nfe"
            data-testid="provedor-ambiente-select"
            value={ambienteAtual}
            onChange={(e) => {
              if (AMBIENTES_PERMITIDOS.has(e.target.value)) {
                setFormData?.({ ...formData, ambiente_nfe: e.target.value });
              }
            }}
            className="mt-2 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
          >
            <option value="Homologação">Homologação (Teste)</option>
            <option value="Produção">Produção (Real)</option>
          </select>
        </div>

        <div>
          <label htmlFor="provedor-nf" className="block text-sm font-medium text-slate-700">
            Provedor de NF-e *
          </label>
          <select
            id="provedor-nf"
            data-testid="provedor-nf-select"
            value={provedorAtual}
            onChange={(e) => {
              if (PROVEDORES_PERMITIDOS.has(e.target.value)) {
                setErroUrl('');
                setFormData?.({ ...formData, provedor_nf: e.target.value });
              }
            }}
            className="mt-2 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
          >
            <option value="Nenhum">Nenhum (Mock/Simulação)</option>
            <option value="eNotas">eNotas</option>
            <option value="Focus NFe">Focus NFe</option>
            <option value="NFe.io">NFe.io</option>
            <option value="Bling">Bling</option>
            <option value="WebMania">WebMania</option>
            <option value="Outro">Outro</option>
          </select>
        </div>

        {provedorAtual === 'Nenhum' ? (
          <Alert className="border-blue-200 bg-blue-50" data-testid="provedor-alerta-simulacao">
            <CheckCircle className="h-5 w-5 text-blue-600" />
            <AlertDescription className="text-blue-900">
              <strong>Modo Simulação:</strong> Enquanto o provedor estiver como &quot;Nenhum&quot;, o sistema gera XMLs locais mas não transmite para a SEFAZ.
            </AlertDescription>
          </Alert>
        ) : (
          <div className="space-y-4" data-testid="provedor-campos-api">
            <div>
              <label htmlFor="provedor-api-url" className="block text-sm font-medium text-slate-700">
                URL da API (HTTPS)
              </label>
              <input
                id="provedor-api-url"
                type="url"
                data-testid="provedor-api-url-input"
                defaultValue={formData.api_url || ''}
                onChange={(e) => handleApiUrlChange(e.target.value)}
                placeholder="https://api.focusnfe.com.br/..."
                className="mt-2 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
              />
            </div>

            {erroUrl && (
              <Alert className="border-red-300 bg-red-50" data-testid="provedor-erro-url">
                <AlertTriangle className="h-4 w-4 text-red-700" />
                <AlertDescription className="text-red-900">{erroUrl}</AlertDescription>
              </Alert>
            )}

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="provedor-api-key" className="block text-sm font-medium text-slate-700">
                  API Key / Token
                </label>
                {formData.tem_api_key && (
                  <Badge variant="outline" className="text-green-700 border-green-300" data-testid="provedor-chave-mascarada">
                    Credencial configurada
                  </Badge>
                )}
              </div>
              <input
                id="provedor-api-key"
                type="password"
                autoComplete="off"
                data-testid="provedor-api-key-input"
                value={formData.api_key || ''}
                onChange={(e) => setFormData?.({ ...formData, api_key: e.target.value })}
                placeholder={formData.tem_api_key ? '•••••••• (informe apenas para substituir)' : 'Sua chave de API'}
                className="mt-2 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-3 gap-4 pt-4 border-t">
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              id="emite-nfe"
              data-testid="provedor-emite-nfe"
              checked={Boolean(formData.emite_nfe)}
              onChange={(e) => setFormData?.({ ...formData, emite_nfe: e.target.checked })}
            />
            Emitir NF-e
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              id="emite-nfce"
              data-testid="provedor-emite-nfce"
              checked={Boolean(formData.emite_nfce)}
              onChange={(e) => setFormData?.({ ...formData, emite_nfce: e.target.checked })}
            />
            Emitir NFC-e
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              id="emite-nfse"
              data-testid="provedor-emite-nfse"
              checked={Boolean(formData.emite_nfse)}
              onChange={(e) => setFormData?.({ ...formData, emite_nfse: e.target.checked })}
            />
            Emitir NFS-e
          </label>
        </div>
      </CardContent>
    </Card>
  );
}
