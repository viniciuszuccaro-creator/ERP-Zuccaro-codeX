import React from "react";
import { CheckSquare, ChevronDown, ChevronRight } from "lucide-react";
import { ESTRUTURA_SISTEMA, ACOES, COR_CLASS } from "./permissionsConfig";

export default function PermissoesAccordion({
  formPermissoes = {},
  onTogglePermissao,
  onToggleSecao,
  onToggleModulo,
  modulosExpandidos = [],
  onModulosExpandidosChange,
  disabled = false,
}) {
  const temPermissao = (modulo, secao, acao) =>
    formPermissoes?.[modulo]?.[secao]?.includes(acao) || false;

  const contarPermissoesModulo = (modulo) =>
    Object.values(formPermissoes?.[modulo] || {}).reduce(
      (t, s) => t + (s?.length || 0),
      0
    );

  const toggleExpandModulo = (modId) => {
    const isOpen = modulosExpandidos.includes(modId);
    const next = isOpen
      ? modulosExpandidos.filter((m) => m !== modId)
      : [...modulosExpandidos, modId];
    onModulosExpandidosChange?.(next);
  };

  return (
    <div className="border border-slate-200 rounded-lg bg-slate-50 max-h-[50vh] overflow-auto divide-y divide-slate-200">
      {Object.entries(ESTRUTURA_SISTEMA).map(([modId, mod]) => {
        const qtd = contarPermissoesModulo(modId);
        const isOpen = modulosExpandidos.includes(modId);

        return (
          <div key={modId}>
            <div className="flex items-center gap-2 px-3 py-2 hover:bg-white/60">
              <button
                type="button"
                onClick={() => toggleExpandModulo(modId)}
                className="flex items-center gap-2 flex-1 text-left"
              >
                {isOpen ? (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                )}
                <span
                  className={`text-sm ${COR_CLASS[mod.cor] || "text-gray-600"}`}
                  title={mod.icone}
                >
                  ⊙
                </span>
                <span className="text-sm font-medium text-slate-800">{mod.nome}</span>
                {qtd > 0 && (
                  <span className="rounded bg-blue-100 text-blue-700 text-xs font-medium px-2 py-0.5">
                    {qtd}
                  </span>
                )}
              </button>

              <button
                type="button"
                className="inline-flex items-center h-6 px-2 rounded text-xs text-slate-600 hover:bg-slate-200 disabled:opacity-50 shrink-0"
                disabled={disabled}
                data-action={`RBAC.Permissoes.modulo.${modId}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleModulo?.(modId);
                }}
              >
                <CheckSquare className="w-3 h-3 mr-1" />
                Tudo
              </button>
            </div>

            {isOpen && (
              <div className="px-3 pb-3 space-y-2">
                {Object.entries(mod.secoes).map(([secId, sec]) => {
                  const qtdSec = formPermissoes?.[modId]?.[secId]?.length || 0;

                  return (
                    <div
                      key={secId}
                      className="rounded-md border border-slate-200 bg-white overflow-hidden"
                    >
                      <div className="bg-slate-50 border-b border-slate-200 py-2 px-3 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-semibold text-slate-800">{sec.nome}</p>
                          {sec.abas?.length > 0 && (
                            <p className="text-xs text-slate-400">{sec.abas.join(", ")}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          {qtdSec > 0 && (
                            <span className="rounded bg-green-100 text-green-700 text-xs px-1.5 py-0.5">
                              {qtdSec}
                            </span>
                          )}
                          <button
                            type="button"
                            className="h-6 px-2 rounded text-xs text-slate-600 hover:bg-slate-200 disabled:opacity-50"
                            disabled={disabled}
                            data-action={`RBAC.Permissoes.secao.${modId}.${secId}`}
                            onClick={() => onToggleSecao?.(modId, secId)}
                          >
                            <CheckSquare className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      <div className="p-2 flex flex-wrap gap-1">
                        {ACOES.map((acao) => {
                          const marcado = temPermissao(modId, secId, acao.id);

                          return (
                            <label
                              key={acao.id}
                              className={`flex items-center gap-1 cursor-pointer px-2 py-1 rounded border text-xs transition-all ${
                                marcado
                                  ? "bg-blue-100 border-blue-300 text-blue-700 font-semibold"
                                  : "bg-white border-slate-200 hover:bg-slate-50"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={marcado}
                                disabled={disabled}
                                data-action={`RBAC.Permissao.${modId}.${secId}.${acao.id}`}
                                onChange={() => onTogglePermissao?.(modId, secId, acao.id)}
                              />
                              <span>{acao.nome}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
