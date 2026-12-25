import React from "react";
import { Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useToggleConfig, loadScopedConfiguracaoSistema } from "@/components/lib/useToggleConfig";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";

export default function ToggleConfigGlobal({
  chave,
  configKey,
  label,
  desc,
  description,
  categoria = "Geral",
  saving: savingProp = false,
  isFetching: isFetchingProp = false,
  onToggle: onToggleProp,
  getToggleValue: getToggleValueProp,
  configs: configsProp = [],
  accentColor = "blue",
  disabled = false,
  defaultValue = false,
}) {
  const chaveFinal = chave || configKey;
  const descFinal = desc || description;

  const { empresaAtual, grupoAtual } = useContextoVisual();
  const { hasPermission, canEdit, isLoading: permLoading, user } = usePermissions();
  const eId = empresaAtual?.id || null;
  const gId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const queryKeySelf = ["toggle-self", user?.id ?? "anon", eId ?? "sem", gId ?? "sem"];
  const {
    saving: savingSelf,
    handleToggle: handleToggleSelf,
    getToggleValue: getToggleValueSelf,
  } = useToggleConfig(eId, gId, queryKeySelf);

  const { data: configsSelf = [], isFetching: isFetchingSelf } = useQuery({
    queryKey: queryKeySelf,
    queryFn: () =>
      loadScopedConfiguracaoSistema({
        empresaId: eId,
        grupoId: gId,
        limit: 200,
        includeGlobal: true,
      }),
    enabled: !onToggleProp && !getToggleValueProp && Boolean(eId || gId),
    staleTime: 30000,
    refetchOnMount: true,
    retry: 3,
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
    placeholderData: (prev) => prev,
  });

  const isManaged = Boolean(onToggleProp && getToggleValueProp);
  const configs = isManaged ? configsProp : configsSelf;
  const onToggle = isManaged ? onToggleProp : handleToggleSelf;
  const getToggleValue = isManaged ? getToggleValueProp : getToggleValueSelf;
  const saving = isManaged ? savingProp : savingSelf;
  const isFetching = isManaged ? isFetchingProp : isFetchingSelf;

  const canEditConfig =
    !permLoading &&
    (hasPermission?.("Administracao.Configuracoes.editar") ||
      canEdit?.("Administracao", "Configuracoes"));

  const checked = getToggleValue ? getToggleValue(configs, chaveFinal) : defaultValue;
  const isSaving =
    saving && typeof saving === "object" ? Boolean(saving[chaveFinal]) : Boolean(saving);
  const accentMap = {
    blue: "text-blue-600",
    purple: "text-purple-600",
    green: "text-green-600",
    amber: "text-amber-600",
  };

  return (
    <div className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
      <div className="flex-1 pr-4">
        <label
          htmlFor={`cfg-${chaveFinal}`}
          className={`text-sm font-medium cursor-pointer ${
            accentMap[accentColor] || accentMap.blue
          }`}
        >
          {label}
        </label>
        {descFinal && <p className="text-xs text-slate-500 mt-0.5">{descFinal}</p>}
      </div>
      <div className="flex items-center gap-2">
        {(isSaving || isFetching) && (
          <Loader2 className="w-3 h-3 animate-spin text-slate-400" />
        )}
        <input
          id={`cfg-${chaveFinal}`}
          type="checkbox"
          checked={Boolean(checked)}
          onChange={() => onToggle?.(chaveFinal, categoria, !checked)}
          disabled={disabled || isSaving || (!isManaged && !canEditConfig)}
        />
      </div>
    </div>
  );
}
