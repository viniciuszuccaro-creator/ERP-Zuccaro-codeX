import React, { useMemo, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Shield, Lock, AlertTriangle, CheckCircle2 } from 'lucide-react';
import usePermissions from '@/components/lib/usePermissions';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import CertificadoA1Panel from '../CertificadoA1Panel';

function isValidCalendarDate(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

/** Sub-componente: Aba Certificado Digital A1 (fail-closed RBAC + contexto Grupo/Empresa) */
export default function FiscalTabCertificado({
  formData = {},
  setFormData,
  scope,
  metadata,
  ready = false,
  onUploaded,
  hasPermissionOverride,
  contextoOverride,
}) {
  const { hasPermission, isLoading: loadingPerm } = usePermissions();
  const contextoHook = useContextoVisual();
  const contexto = contextoOverride || contextoHook;

  const empresaId = scope?.empresaId || contexto?.empresaAtual?.id || null;
  const groupId = scope?.groupId || contexto?.grupoAtual?.id || null;
  const contextoValido = Boolean(empresaId && groupId);

  const permitido =
    typeof hasPermissionOverride === 'boolean'
      ? hasPermissionOverride
      : !loadingPerm &&
        (hasPermission('Fiscal', 'configuracoes', 'editar') ||
          hasPermission('Fiscal', 'certificado', 'importar'));

  const senhaRef = useRef(null);
  const [erroValidade, setErroValidade] = useState('');

  const validadeAtual = formData.certificado_validade || '';
  const validadeExpirada = useMemo(() => {
    if (!isValidCalendarDate(validadeAtual)) return false;
    const hojeIso = new Date().toISOString().slice(0, 10);
    return validadeAtual < hojeIso;
  }, [validadeAtual]);

  if (!permitido) {
    return (
      <Alert className="border-red-300 bg-red-50" data-testid="fiscal-tab-certificado-rbac-bloqueado">
        <Lock className="h-4 w-4 text-red-700" />
        <AlertDescription className="text-red-900">
          Acesso restrito: permissão fiscal necessária para visualizar ou gerenciar o certificado digital.
        </AlertDescription>
      </Alert>
    );
  }

  if (!contextoValido) {
    return (
      <Alert className="border-amber-300 bg-amber-50" data-testid="fiscal-tab-certificado-contexto-invalido">
        <AlertTriangle className="h-4 w-4 text-amber-700" />
        <AlertDescription className="text-amber-900">
          Selecione Grupo e Empresa válidos para configurar o certificado digital A1.
        </AlertDescription>
      </Alert>
    );
  }

  const handleValidadeChange = (valor) => {
    if (!valor) {
      setErroValidade('');
      setFormData?.({ ...formData, certificado_validade: '' });
      return;
    }
    if (!isValidCalendarDate(valor)) {
      setErroValidade('Data de validade inválida. Informe uma data civil válida (AAAA-MM-DD).');
      return;
    }
    setErroValidade('');
    setFormData?.({ ...formData, certificado_validade: valor });
  };

  return (
    <Card data-testid="fiscal-tab-certificado-card">
      <CardHeader className="bg-blue-50 border-b flex flex-row items-center justify-between">
        <CardTitle className="text-base flex items-center gap-2 text-blue-900">
          <Shield className="w-5 h-5 text-blue-600" />
          Certificado Digital A1 (e-CNPJ)
        </CardTitle>
        <div className="flex items-center gap-2">
          {formData.certificado_configurado || metadata?.configurado ? (
            <Badge className="bg-green-600 text-white flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              Configurado
            </Badge>
          ) : (
            <Badge variant="outline" className="text-slate-600">
              Pendente
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="certificado-tipo" className="block text-sm font-medium text-slate-700">
              Tipo de Certificado
            </label>
            <select
              id="certificado-tipo"
              data-testid="certificado-tipo-select"
              value={formData.certificado_tipo || 'A1'}
              onChange={(e) => setFormData?.({ ...formData, certificado_tipo: e.target.value })}
              className="mt-2 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
            >
              <option value="A1">A1 (Arquivo .pfx / .p12)</option>
              <option value="A3">A3 (Token / Smartcard)</option>
            </select>
          </div>

          <div>
            <label htmlFor="certificado-validade" className="block text-sm font-medium text-slate-700">
              Validade do Certificado
            </label>
            <input
              id="certificado-validade"
              type="date"
              data-testid="certificado-validade-input"
              value={validadeAtual}
              onChange={(e) => handleValidadeChange(e.target.value)}
              className="mt-2 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
            />
          </div>
        </div>

        {erroValidade && (
          <Alert className="border-red-300 bg-red-50" data-testid="certificado-erro-validade">
            <AlertTriangle className="h-4 w-4 text-red-700" />
            <AlertDescription className="text-red-900">{erroValidade}</AlertDescription>
          </Alert>
        )}

        {validadeExpirada && (
          <Alert className="border-red-300 bg-red-50" data-testid="certificado-alerta-expirado">
            <AlertTriangle className="h-4 w-4 text-red-700" />
            <AlertDescription className="text-red-900">
              Certificado vencido em {validadeAtual}. Renove o arquivo A1 antes de emitir notas fiscais.
            </AlertDescription>
          </Alert>
        )}

        {scope && onUploaded ? (
          <CertificadoA1Panel
            scope={scope}
            metadata={metadata}
            ready={ready}
            onUploaded={onUploaded}
          />
        ) : (
          <div className="space-y-3 pt-2 border-t">
            <div>
              <label htmlFor="certificado-arquivo-nome" className="block text-sm font-medium text-slate-700">
                Identificação / Arquivo A1
              </label>
              <input
                id="certificado-arquivo-nome"
                type="text"
                data-testid="certificado-arquivo-input"
                value={formData.certificado_arquivo_nome || ''}
                onChange={(e) =>
                  setFormData?.({ ...formData, certificado_arquivo_nome: e.target.value.trim() })
                }
                placeholder="ex: e-cnpj-empresa.pfx"
                className="mt-2 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
              />
            </div>

            <div>
              <label htmlFor="certificado-senha-ref" className="block text-sm font-medium text-slate-700">
                Senha do Certificado (somente envio seguro, não armazenada em estado)
              </label>
              <input
                id="certificado-senha-ref"
                ref={senhaRef}
                type="password"
                autoComplete="off"
                data-testid="certificado-senha-input"
                placeholder="••••••••"
                className="mt-2 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
              />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
