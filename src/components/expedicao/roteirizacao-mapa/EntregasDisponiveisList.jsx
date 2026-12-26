import React from 'react';

export function filtrarEntregasEscopo(entregas = [], { groupId, empresaId } = {}) {
  const lista = Array.isArray(entregas) ? entregas : [];
  return lista.filter((e) => {
    if (!e) return false;
    if (groupId && (e.group_id ?? e.groupId) !== groupId) return false;
    if (empresaId && (e.empresa_id ?? e.empresaId) !== empresaId) return false;
    return true;
  });
}

export default function EntregasDisponiveisList({
  entregasPendentes = [],
  entregasSelecionadas = [],
  rotaOtimizada = null,
  onSelecionar,
  groupId,
  empresaId,
}) {
  const noEscopo = filtrarEntregasEscopo(entregasPendentes, { groupId, empresaId });

  return (
    <section className="rounded-lg border bg-white shadow-md lg:col-span-1">
      <header className="bg-slate-50 border-b p-4">
        <h3 className="text-base font-semibold">
          Entregas Disponíveis (<span data-testid="entregas-disponiveis-count">{noEscopo.length}</span>)
        </h3>
      </header>
      <div className="p-4 space-y-2 max-h-[600px] overflow-y-auto">
        {noEscopo.length === 0 ? (
          <p className="text-sm text-slate-500 text-center">
            Nenhuma entrega disponível para roteirização.
          </p>
        ) : (
          noEscopo.map((entrega) => {
            const selecionada = entregasSelecionadas.some((e) => e.id === entrega.id);
            const seq =
              rotaOtimizada?.pontos?.find((p) => p.id === entrega.id)?.sequencia ||
              entregasSelecionadas.findIndex((e) => e.id === entrega.id) + 1;

            return (
              <div
                key={entrega.id}
                role="button"
                tabIndex={0}
                data-testid={`entrega-item-${entrega.id}`}
                onClick={() => onSelecionar?.(entrega)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelecionar?.(entrega);
                  }
                }}
                className={`rounded-lg p-3 cursor-pointer transition-all ${
                  selecionada ? 'border-2 border-blue-500 bg-blue-50' : 'border hover:border-blue-300'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="font-semibold text-sm">{entrega.cliente_nome || '—'}</p>
                    <p className="text-xs text-slate-600 mt-1">
                      {entrega.endereco_entrega_completo?.logradouro || ''},{' '}
                      {entrega.endereco_entrega_completo?.numero || ''} -{' '}
                      {entrega.endereco_entrega_completo?.cidade || 'Endereço incompleto'}
                    </p>
                    {selecionada && (
                      <span className="mt-2 inline-flex items-center rounded bg-blue-600 px-2 py-0.5 text-xs text-white">
                        #{seq}
                      </span>
                    )}
                  </div>
                  {selecionada && (
                    <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center">
                      <span className="text-white text-xs">✓</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
