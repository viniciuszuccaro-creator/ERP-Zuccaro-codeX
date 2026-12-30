import React, { useLayoutEffect, useState } from "react";
import { subscribeErpHttpContext } from "@/api/erpHttpSession";
import { Switch } from "@/components/ui/switch";
import { Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useToggleConfig, loadScopedConfiguracaoSistema, canEditConfigByPermission } from "@/components/lib/useToggleConfig";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import usePermissions from "@/components/lib/usePermissions";

/**
 * ToggleConfigGlobal — toggle persistido via useToggleConfig.
 * Suporta dois modos:
 * 1) Gerenciado: recebe onToggle, getToggleValue, configs (usado pelo ConfigCenter)
 * 2) Auto-gerenciado: recebe configKey e gerencia seu próprio estado (usado pelo ParametrosGeraisPanel)
 */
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
  const isManaged = Boolean(onToggleProp && getToggleValueProp);

  const { user, hasPermission, isLoading: permissionsLoading } = usePermissions();
  const { contextoCanonico, contextoValido, isLoading: contextoCarregando } = useContextoVisual();
  const { empresaId: eId, groupId: gId, scopeType } = contextoCanonico || {};
  const [sessionRevision, setSessionRevision] = useState(0);
  const canLoadSelf = !onToggleProp && !getToggleValueProp
    && contextoValido && !contextoCarregando && Boolean(user?.id);

  useLayoutEffect(() => {
    if (isManaged) return;
    return subscribeErpHttpContext(() => setSessionRevision(revision => revision + 1));
  }, [isManaged]);
  const queryKeySelf = ['toggle-self', scopeType, eId ?? 'sem', gId ?? 'sem', user?.id ?? 'anon', sessionRevision];
  const { saving: savingSelf, handleToggle: handleToggleSelf, getToggleValue: getToggleValueSelf } = useToggleConfig(eId, gId, queryKeySelf);

  const { data: configsSelf = [], isFetching: isFetchingSelf, isSuccess: selfConfirmed, isError: selfFailed } = useQuery({
    queryKey: queryKeySelf,
    queryFn: () => loadScopedConfiguracaoSistema({ empresaId: eId, grupoId: gId, limit: 200, includeGlobal: true }),
    enabled: Boolean(canLoadSelf),
    staleTime: 30000,
    refetchOnMount: true,
    retry: 3,
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
    placeholderData: undefined,
    gcTime: 0,
  });

  const configs = isManaged ? configsProp : canLoadSelf && selfConfirmed ? configsSelf : [];
  const onToggle = isManaged ? onToggleProp : handleToggleSelf;
  const getToggleValue = isManaged ? getToggleValueProp : getToggleValueSelf;
  const saving = isManaged ? savingProp : savingSelf;
  const isFetching = isManaged ? isFetchingProp : isFetchingSelf;
  const podeEditar = !permissionsLoading && canEditConfigByPermission(hasPermission, chaveFinal, categoria);
  const bloqueado = disabled || !podeEditar || isFetching || (!isManaged && (!canLoadSelf || !selfConfirmed || selfFailed));

  const checked = getToggleValue ? getToggleValue(configs, chaveFinal) : defaultValue;
  const isSaving = saving && typeof saving === 'object' ? !!saving[chaveFinal] : !!saving;
  const accentMap = {
    blue: "text-blue-600",
    purple: "text-purple-600",
    green: "text-green-600",
    amber: "text-amber-600",
  };

  return (
    <div className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
      <div className="flex-1 pr-4">
        <p className={`text-sm font-medium ${accentMap[accentColor] || accentMap.blue}`}>{label}</p>
        {descFinal && <p className="text-xs text-slate-500 mt-0.5">{descFinal}</p>}
      </div>
      <div className="flex items-center gap-2">
        {(isSaving || isFetching) && <Loader2 className="w-3 h-3 animate-spin text-slate-400" aria-hidden />}
        {!isManaged && selfFailed && <span role="status" className="text-xs text-slate-600">Indisponível</span>}
        <Switch
          aria-label={label}
          checked={checked}
          onCheckedChange={value => !bloqueado && !isSaving && chaveFinal && onToggle?.(chaveFinal, categoria, value)}
          aria-busy={isSaving || isFetching}
          disabled={bloqueado || isSaving || !chaveFinal}
        />
      </div>
    </div>
  );
}
