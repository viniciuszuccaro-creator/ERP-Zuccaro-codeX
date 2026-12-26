import React from "react";
import { CardContent } from "@/components/ui/card";
import { Filter } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";

export default function RelatorioConfigPanel({
  config = { entidade: "", tipo_visualizacao: "tabela", agrupamento: "", data_inicio: "", data_fim: "", campos: [] },
  setConfig,
  entidadeAtual,
  entidadesDisponiveis = [],
  onGerar,
  podeGerar,
}) {
  const { hasPermission, isLoading: permLoading } = usePermissions();
  const allowGerar =
    typeof podeGerar === "boolean"
      ? podeGerar
      : !permLoading && Boolean(hasPermission?.("Relatórios", "Relatórios", "visualizar"));

  const visOptions = [
    { v: "tabela", l: "Tabela" },
    { v: "grafico_barras", l: "Gráfico de Barras" },
    { v: "grafico_pizza", l: "Gráfico de Pizza" },
    { v: "grafico_linha", l: "Gráfico de Linha" },
  ];

  const listaEntidades = Array.isArray(entidadesDisponiveis) ? entidadesDisponiveis : [];
  const camposEntidade = Array.isArray(entidadeAtual?.campos) ? entidadeAtual.campos : [];
  const camposSelecionados = Array.isArray(config?.campos) ? config.campos : [];

  return (
    <CardContent className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium mb-1">Entidade</label>
          <select
            value={config.entidade || ""}
            onChange={(e) =>
              setConfig?.({ ...config, entidade: e.target.value, campos: [], filtros: {} })
            }
            className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white"
          >
            {listaEntidades.map((ent) => (
              <option key={ent.value} value={ent.value}>
                {ent.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Tipo de Visualização</label>
          <select
            value={config.tipo_visualizacao || "tabela"}
            onChange={(e) => setConfig?.({ ...config, tipo_visualizacao: e.target.value })}
            className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white"
          >
            {visOptions.map((o) => (
              <option key={o.v} value={o.v}>
                {o.l}
              </option>
            ))}
          </select>
        </div>

        {config.tipo_visualizacao !== "tabela" && (
          <div>
            <label className="block text-xs font-medium mb-1">Agrupar por</label>
            <select
              value={config.agrupamento || ""}
              onChange={(e) => setConfig?.({ ...config, agrupamento: e.target.value })}
              className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white"
            >
              <option value="">Selecione...</option>
              {camposEntidade.map((campo) => (
                <option key={campo} value={campo}>
                  {campo.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium mb-1">Data Início</label>
          <input
            type="date"
            value={config.data_inicio || ""}
            onChange={(e) => setConfig?.({ ...config, data_inicio: e.target.value })}
            className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white"
          />
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Data Fim</label>
          <input
            type="date"
            value={config.data_fim || ""}
            onChange={(e) => setConfig?.({ ...config, data_fim: e.target.value })}
            className="w-full h-9 px-2 rounded-md border border-slate-300 text-sm bg-white"
          />
        </div>
      </div>

      {config.tipo_visualizacao === "tabela" && (
        <div>
          <span className="mb-3 block text-xs font-medium">Campos para Exibir</span>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {camposEntidade.map((campo) => (
              <label key={campo} className="flex items-center gap-2 text-sm capitalize cursor-pointer">
                <input
                  type="checkbox"
                  checked={camposSelecionados.includes(campo)}
                  onChange={() => {
                    setConfig?.((prev) => ({
                      ...prev,
                      campos: (prev.campos || []).includes(campo)
                        ? prev.campos.filter((c) => c !== campo)
                        : [...(prev.campos || []), campo],
                    }));
                  }}
                />
                {campo.replace(/_/g, " ")}
              </label>
            ))}
          </div>
        </div>
      )}

      <div className="flex justify-end pt-4">
        <button
          type="button"
          data-testid="btn-gerar-relatorio-personalizado"
          disabled={!allowGerar}
          onClick={onGerar}
          className="h-9 px-4 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium flex items-center disabled:opacity-50"
        >
          <Filter className="w-4 h-4 mr-2" />
          Gerar Relatório
        </button>
      </div>
    </CardContent>
  );
}
