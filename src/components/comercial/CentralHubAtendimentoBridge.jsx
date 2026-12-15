import React, { useState } from 'react';
import { Copy, Check, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import HubAtendimento from '@/pages/HubAtendimento';

/**
 * Ponte segura entre Central de Vendas 360 e HubAtendimento.
 * Ao receber um novo handoff (ex.: troca A -> B), altera a key de HubAtendimento
 * para desvincular a conversa anterior (conversaSelecionada = null), mantendo
 * Enter e envio bloqueados até o operador confirmar o cliente por ID e escopo.
 */
export default function CentralHubAtendimentoBridge({
  initialHandoff = null,
  groupId = null,
  empresaId = null,
}) {
  const [copiado, setCopiado] = useState(false);

  const effectiveGroupId = initialHandoff?.groupId || groupId || null;
  const effectiveEmpresaId = initialHandoff?.empresaId || empresaId || null;
  const handoffKey = initialHandoff
    ? [
        effectiveGroupId || '',
        effectiveEmpresaId || '',
        initialHandoff.clienteId || '',
        initialHandoff.documentoId || '',
        initialHandoff.origem || '',
        initialHandoff.textoRascunho || '',
      ].join('|')
    : 'hub-default';

  const handleCopiar = async () => {
    const texto = String(initialHandoff?.textoRascunho || '').trim();
    if (!texto) return;
    try {
      await navigator.clipboard?.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false);
    }
  };

  return (
    <div className="w-full h-full min-h-0 flex flex-col">
      {initialHandoff && (
        <div
          className="border-b border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-950 flex flex-wrap items-center justify-between gap-2 shrink-0"
          role="region"
          aria-label="Contexto aprovado da Central 360"
          data-block="central360-hub-handoff-banner"
          data-handoff-cliente-id={initialHandoff.clienteId || ''}
          data-handoff-documento={initialHandoff.documentoNumero || ''}
          data-handoff-escopo={`${effectiveGroupId || 'sem-grupo'}:${effectiveEmpresaId || 'todas'}`}
        >
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <ShieldAlert className="w-4 h-4 text-sky-700 shrink-0" aria-hidden />
            <span className="font-semibold">Repasse verificado:</span>
            <Badge variant="outline" className="bg-white border-sky-200 text-sky-900">
              Cliente ID: {initialHandoff.clienteId || 'não informado'}
            </Badge>
            {initialHandoff.clienteNome && (
              <span className="truncate font-medium">{initialHandoff.clienteNome}</span>
            )}
            {initialHandoff.documentoNumero && (
              <Badge variant="outline" className="bg-white border-sky-200 text-sky-900">
                Doc: #{initialHandoff.documentoNumero}
              </Badge>
            )}
            <span className="text-[11px] text-slate-600">
              Conversa anterior desvinculada — confirme o cliente pelo ID e escopo no Hub antes de enviar.
            </span>
          </div>
          {initialHandoff.textoRascunho && (
            <div className="flex items-center gap-2 max-w-full">
              <span
                className="text-[11px] bg-white border border-sky-200 rounded px-2 py-1 truncate max-w-[320px]"
                data-testid="hub-handoff-rascunho"
                title={initialHandoff.textoRascunho}
              >
                {initialHandoff.textoRascunho}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 text-[11px] border-sky-200 bg-white shrink-0"
                onClick={handleCopiar}
                data-action="hub-handoff-copiar"
              >
                {copiado ? <Check className="w-3 h-3 mr-1 text-emerald-600" /> : <Copy className="w-3 h-3 mr-1" />}
                {copiado ? 'Copiado' : 'Copiar rascunho'}
              </Button>
            </div>
          )}
        </div>
      )}
      <div className="flex-1 min-h-0 overflow-auto">
        <HubAtendimento key={handoffKey} />
      </div>
    </div>
  );
}
