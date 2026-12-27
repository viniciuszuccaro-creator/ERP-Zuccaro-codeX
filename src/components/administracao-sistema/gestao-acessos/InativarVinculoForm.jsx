import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { inactivateAccessMembership } from "@/api/accessMembershipHttp";

export default function InativarVinculoForm({ vinculo, groupId, empresaId, actorId, onInactivated }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const inactivation = useMutation({
    mutationFn: () => inactivateAccessMembership({ id: vinculo.id, groupId, empresaId, actorId, reason }),
    onSuccess: () => {
      setOpen(false);
      setReason("");
      onInactivated();
    },
    retry: false,
  });

  if (!open) {
    return <Button className="ml-2" size="sm" variant="outline" onClick={() => setOpen(true)}>Inativar vínculo</Button>;
  }

  return (
    <form className="mt-2 space-y-2" onSubmit={(event) => {
      event.preventDefault();
      if (reason.trim() && !inactivation.isPending) inactivation.mutate();
    }}>
      <label className="block">
        Justificativa de inativação
        <Input required maxLength={500} value={reason} disabled={inactivation.isPending}
          onChange={(event) => setReason(event.target.value)} />
      </label>
      {inactivation.isError && <p role="alert">Não foi possível confirmar a inativação. Atualize a lista antes de tentar novamente.</p>}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" type="submit" variant="destructive" disabled={!reason.trim() || inactivation.isPending}>
          {inactivation.isPending ? "Inativando…" : "Confirmar inativação"}
        </Button>
        <Button size="sm" type="button" variant="outline" disabled={inactivation.isPending} onClick={() => {
          inactivation.reset();
          setReason("");
          setOpen(false);
        }}>Cancelar</Button>
      </div>
    </form>
  );
}
