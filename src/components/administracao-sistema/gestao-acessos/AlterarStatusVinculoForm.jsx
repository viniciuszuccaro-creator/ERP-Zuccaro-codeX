import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { inactivateAccessMembership, restoreAccessMembership } from "@/api/accessMembershipHttp";

export default function AlterarStatusVinculoForm({ vinculo, groupId, empresaId, actorId, onChanged }) {
  const restaurar = vinculo.ativo === false;
  const label = restaurar ? "Reativar vínculo" : "Inativar vínculo";
  const operacao = restaurar ? restoreAccessMembership : inactivateAccessMembership;
  const [expectedVersion, setExpectedVersion] = useState(null);
  const versionChanged = expectedVersion !== vinculo.version;
  const [reason, setReason] = useState("");
  const mutation = useMutation({
    mutationFn: () => operacao({ id: vinculo.id, groupId, empresaId, actorId, reason, expectedVersion }),
    onSuccess: () => {
      setExpectedVersion(null);
      setReason("");
      onChanged();
    },
    retry: false,
  });

  if (expectedVersion === null) {
    return <Button className="ml-2" size="sm" variant="outline" disabled={!vinculo.version} onClick={() => setExpectedVersion(vinculo.version)}>{label}</Button>;
  }

  return (
    <form className="mt-2 space-y-2" onSubmit={(event) => {
      event.preventDefault();
      if (!versionChanged && reason.trim() && !mutation.isPending) mutation.mutate();
    }}>
      <label className="block">
        Justificativa
        <Input required maxLength={500} value={reason} disabled={mutation.isPending}
          onChange={(event) => setReason(event.target.value)} />
      </label>
      {versionChanged && <p role="alert">O vínculo mudou. Cancele e revise a versão atual antes de confirmar.</p>}
      {mutation.isError && <p role="alert">Não foi possível confirmar a alteração. Atualize a lista antes de tentar novamente.</p>}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" type="submit" variant={restaurar ? "default" : "destructive"} disabled={versionChanged || !reason.trim() || mutation.isPending}>
          {mutation.isPending ? "Salvando…" : label}
        </Button>
        <Button size="sm" type="button" variant="outline" disabled={mutation.isPending} onClick={() => {
          mutation.reset();
          setReason("");
          setExpectedVersion(null);
        }}>Cancelar</Button>
      </div>
    </form>
  );
}
