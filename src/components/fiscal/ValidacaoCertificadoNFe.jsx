// Validação de configuração de certificado A1 e API fiscal antes de habilitar emissão NF-e
// (recuperado do Base44: ValidacaoCertificadoNFe.jsx).
// Fail-closed em RBAC, escopo grupo/empresa, estado indisponível e isolamento por estabelecimento.
import React, { useEffect, useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle, CheckCircle2, Settings, X } from 'lucide-react';

function extrairConsistente(candidatos) {
  const valores = candidatos
    .filter((v) => v !== null && v !== undefined && String(v).trim() !== '')
    .map((v) => String(v));
  if (valores.length === 0) return { ok: false, valor: null };
  const primeiro = valores[0];
  if (valores.some((v) => v !== primeiro)) return { ok: false, valor: null };
  return { ok: true, valor: primeiro };
}

function registroPertenceAoEscopo(reg, { empresaId, groupId }) {
  if (!reg || typeof reg !== 'object' || !empresaId || !groupId) return false;
  const sub = reg.registro && typeof reg.registro === 'object' ? reg.registro : null;
  const emp = extrairConsistente([reg.empresa_id, reg.empresaId, sub?.empresa_id, sub?.empresaId]);
  const grp = extrairConsistente([
    reg.group_id,
    reg.groupId,
    reg.grupo_id,
    reg.grupoId,
    sub?.group_id,
    sub?.groupId,
    sub?.grupo_id,
    sub?.grupoId,
  ]);
  return emp.ok && emp.valor === String(empresaId) && grp.ok && grp.valor === String(groupId);
}

function temEscopoExplicitoObjeto(obj) {
  if (!obj || typeof obj !== 'object') return false;
  return (
    obj.empresa_id !== undefined ||
    obj.empresaId !== undefined ||
    obj.group_id !== undefined ||
    obj.groupId !== undefined ||
    obj.grupo_id !== undefined ||
    obj.grupoId !== undefined
  );
}

function certificadoA1Vigente(cert, { empresaId, groupId }) {
  if (!cert || typeof cert !== 'object') return false;
  const temEscopoExplicitado =
    temEscopoExplicitoObjeto(cert) || temEscopoExplicitoObjeto(cert.registro);
  if (temEscopoExplicitado && !registroPertenceAoEscopo(cert, { empresaId, groupId })) {
    return false;
  }
  if (cert.ativo === false || cert.revogado === true || cert.expirado === true) return false;
  if (cert.state !== undefined && String(cert.state).toUpperCase() !== 'ACTIVE') {
    return false;
  }
  const status = String(cert.status || '').toLowerCase();
  const stateUpper = String(cert.state || '').toUpperCase();
  const statusOk =
    stateUpper === 'ACTIVE' ||
    cert.valido === true ||
    cert.configurado === true ||
    status === 'ativo' ||
    status === 'active' ||
    status === 'valido' ||
    status === 'valid';
  if (!statusOk) return false;

  const agora = Date.now();
  if (cert.validFrom !== undefined) {
    const inicioMs = Date.parse(cert.validFrom);
    if (!Number.isFinite(inicioMs)) return false;
    if (cert.validTo !== undefined) {
      const fimMs = Date.parse(cert.validTo);
      if (!Number.isFinite(fimMs) || inicioMs >= fimMs) return false;
    }
  }
  const dataValidade =
    cert.validTo || cert.expires_at || cert.validade || cert.data_validade || cert.valido_ate;
  if (dataValidade) {
    const d = new Date(dataValidade);
    if (Number.isNaN(d.getTime()) || d.getTime() <= agora) return false;
  }
  return true;
}

/**
 * Banner bloqueante/informativo que valida configuração de certificado A1 e API NF-e no escopo ativo.
 *
 * @param {object} [props]
 * @param {boolean} [props.permitido=false]
 * @param {boolean} [props.podeConfigurar=false]
 * @param {object|null} [props.empresaAtual]
 * @param {object|null} [props.grupoAtual]
 * @param {object|null} [props.configFiscal]
 * @param {object|null} [props.configSistema]
 * @param {object|null} [props.certificadoA1]
 * @param {boolean} [props.isLoading=false]
 * @param {boolean} [props.erroCarregamento=false]
 * @param {(configurado: boolean, ctx: object) => void} [props.onConfigurado]
 * @param {(ctx: object) => void} [props.onConfigurar]
 */
export default function ValidacaoCertificadoNFe({
  permitido = false,
  podeConfigurar = false,
  empresaAtual = null,
  grupoAtual = null,
  configFiscal = null,
  configSistema = null,
  certificadoA1 = null,
  isLoading = false,
  erroCarregamento = false,
  onConfigurado,
  onConfigurar,
}) {
  const [dismissed, setDismissed] = useState(false);
  const onConfiguradoRef = useRef(onConfigurado);
  onConfiguradoRef.current = onConfigurado;

  const empresaId = empresaAtual?.id ? String(empresaAtual.id) : null;
  const groupId = grupoAtual?.id ? String(grupoAtual.id) : null;
  const contextoChave = `${groupId || ''}:${empresaId || ''}`;

  useEffect(() => {
    setDismissed(false);
  }, [contextoChave]);

  const fiscalValido =
    permitido === true &&
    empresaId &&
    groupId &&
    registroPertenceAoEscopo(configFiscal, { empresaId, groupId })
      ? configFiscal
      : null;

  const sistemaValido =
    permitido === true &&
    empresaId &&
    groupId &&
    registroPertenceAoEscopo(configSistema, { empresaId, groupId })
      ? configSistema
      : null;

  const temCNPJ = Boolean(fiscalValido?.cnpj_emitente && String(fiscalValido.cnpj_emitente).trim());
  const temSerie = Boolean(fiscalValido?.serie_nfe && String(fiscalValido.serie_nfe).trim());
  const integracaoNfe = sistemaValido?.integracao_nfe;
  const temIntegracaoAtiva = integracaoNfe?.ativo === true;
  const temCredencial = Boolean(
    integracaoNfe?.tem_api_key === true ||
      (integracaoNfe?.api_key && String(integracaoNfe.api_key).trim())
  );
  const temAPIKey = temIntegracaoAtiva && temCredencial;
  const temCertificadoA1 = Boolean(
    empresaId &&
      groupId &&
      certificadoA1Vigente(certificadoA1 || fiscalValido?.certificado_a1, { empresaId, groupId })
  );

  const configurado =
    permitido === true &&
    Boolean(empresaId && groupId) &&
    !isLoading &&
    !erroCarregamento &&
    temCNPJ &&
    temSerie &&
    temAPIKey &&
    temCertificadoA1;

  useEffect(() => {
    if (typeof onConfiguradoRef.current === 'function') {
      onConfiguradoRef.current(configurado, { empresa_id: empresaId, group_id: groupId });
    }
  }, [permitido, empresaId, groupId, isLoading, erroCarregamento, configurado]);

  if (permitido !== true) {
    return (
      <div
        data-testid="validacao-nfe-bloqueado"
        role="status"
        className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
      >
        Acesso restrito à validação fiscal de NF-e.
      </div>
    );
  }

  if (!empresaId || !groupId) {
    return (
      <div
        data-testid="validacao-nfe-contexto-incompleto"
        role="status"
        className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
      >
        Selecione grupo e empresa vigentes para validar certificado e API NF-e.
      </div>
    );
  }

  if (isLoading) {
    return (
      <div
        data-testid="validacao-nfe-carregando"
        role="status"
        className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-700"
      >
        Verificando certificado A1 e integração NF-e…
      </div>
    );
  }

  if (erroCarregamento) {
    return (
      <Alert data-testid="validacao-nfe-indisponivel" className="border-amber-300 bg-amber-50">
        <AlertTriangle className="h-4 w-4 text-amber-600" />
        <AlertDescription className="text-xs text-amber-900">
          Validação fiscal indisponível no momento — emissão NF-e bloqueada até confirmação.
        </AlertDescription>
      </Alert>
    );
  }

  if (dismissed) return null;

  if (configurado) {
    return (
      <div
        data-testid="validacao-nfe-ok"
        className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800"
      >
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
        <span>
          Certificado e API NF-e configurados para {empresaAtual?.nome_fantasia || empresaAtual?.razao_social || 'esta empresa'}.
        </span>
      </div>
    );
  }

  const pendentes = [
    !temCNPJ && 'CNPJ Emitente (Config Fiscal)',
    !temSerie && 'Série da NF-e',
    !temAPIKey && 'Integração NF-e ativa e credencial configurada',
    !temCertificadoA1 && 'Certificado Digital A1 vigente',
  ].filter(Boolean);

  return (
    <Alert data-testid="validacao-nfe-pendente" className="border-red-300 bg-red-50">
      <AlertTriangle className="h-4 w-4 text-red-600" />
      <AlertDescription>
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <p className="mb-1 text-xs font-semibold text-red-800">Configuração de NF-e incompleta</p>
            <p className="mb-2 text-xs text-red-700">Para emitir NF-e, configure:</p>
            <ul className="space-y-1">
              {pendentes.map((p) => (
                <li key={p} className="flex items-center gap-1.5 text-xs text-red-800">
                  <X className="h-3 w-3 shrink-0 text-red-500" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              data-testid="validacao-nfe-btn-configurar"
              disabled={podeConfigurar !== true || typeof onConfigurar !== 'function'}
              onClick={() => {
                if (podeConfigurar === true && typeof onConfigurar === 'function') {
                  onConfigurar({ empresa_id: empresaId, group_id: groupId });
                }
              }}
              className="mt-3 inline-flex h-8 items-center rounded-md bg-red-600 px-3 text-xs font-medium text-white hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Settings className="mr-1.5 h-3.5 w-3.5" />
              <span>Configurar agora</span>
            </button>
          </div>
          <button
            type="button"
            aria-label="Dispensar aviso"
            data-testid="validacao-nfe-btn-fechar"
            onClick={() => setDismissed(true)}
            className="mt-0.5 text-red-400 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </AlertDescription>
    </Alert>
  );
}
