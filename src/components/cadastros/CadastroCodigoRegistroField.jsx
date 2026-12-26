import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/**
 * Campo readonly do código numérico reservado no backend (MASTER_CODE).
 * Extraído do padrão já usado em Marca/GrupoProduto/Setor/UM — sem inventar fluxo novo.
 * Quando `entityId` é informado na edição, expõe também o ID técnico (≠ código).
 * `idOnly`: entidades sem MASTER_CODE (ex.: ContatoB2B) — só ID técnico, sem fingir código.
 *
 * @param {{ value?: string|number|null, hasId?: boolean, action: string, entityId?: string|number|null, idOnly?: boolean }} props
 */
export default function CadastroCodigoRegistroField({ value, hasId, action, entityId, idOnly = false }) {
  const instanceId = React.useId();
  const codeId = `${instanceId}-codigo-de-registro`;
  const technicalId = `${instanceId}-id-tecnico`;
  const idAction = typeof action === 'string' && action.startsWith('codigo-registro-')
    ? action.replace('codigo-registro-', 'id-tecnico-')
    : (typeof action === 'string' && action.startsWith('id-tecnico-')
      ? action
      : `id-tecnico-${action || 'cadastro'}`);

  if (idOnly) {
    if (!hasId || entityId == null || String(entityId).trim() === '') {
      return (
        <p className="text-xs text-slate-500">
          ID técnico será exibido após salvar o registro.
        </p>
      );
    }
    return (
      <div>
        <Label htmlFor={technicalId}>ID técnico</Label>
        <Input id={technicalId}
          value={String(entityId)}
          readOnly
          disabled
          className="bg-slate-50 font-mono text-xs"
          data-action={idAction}
          title="Identificador técnico imutável"
        />
      </div>
    );
  }

  if (hasId) {
    return (
      <div className="space-y-3">
        <div>
          <Label htmlFor={codeId}>Código de registro</Label>
          <Input id={codeId}
            value={value != null && value !== '' ? String(value) : ''}
            readOnly
            disabled
            className="bg-slate-50 font-mono tabular-nums"
            data-action={action}
            title="Gerado automaticamente no backend; ID técnico permanece separado"
          />
        </div>
        {entityId != null && String(entityId).trim() !== '' ? (
          <div>
            <Label htmlFor={technicalId}>ID técnico</Label>
            <Input id={technicalId}
              value={String(entityId)}
              readOnly
              disabled
              className="bg-slate-50 font-mono text-xs"
              data-action={idAction}
              title="Identificador técnico imutável; distinto do código de registro"
            />
          </div>
        ) : null}
      </div>
    );
  }
  return (
    <p className="text-xs text-slate-500">
      Código de registro numérico será gerado automaticamente ao salvar.
    </p>
  );
}
