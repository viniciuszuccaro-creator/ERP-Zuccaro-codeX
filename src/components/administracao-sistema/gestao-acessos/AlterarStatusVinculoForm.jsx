import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { HTTP_CONTEXT_CHANGED } from "@/api/erpHttpSession";
import { inactivateAccessMembership, restoreAccessMembership, grantAccessMembershipRead, revokeAccessMembershipRead } from "@/api/accessMembershipHttp";

const actions = {
  inativar: { label: "Inativar vínculo", run: inactivateAccessMembership, variant: "destructive" },
  restaurar: { label: "Reativar vínculo", run: restoreAccessMembership, variant: "default" },
  conceder: { label: "Conceder leitura da Gestão de Acessos", run: grantAccessMembershipRead, variant: "default" },
  revogar: { label: "Revogar leitura da Gestão de Acessos", run: revokeAccessMembershipRead, variant: "destructive" },
};

export default function AlterarStatusVinculoForm({ action, vinculo, groupId, empresaId, actorId, onChanged }) {
  const { label, run, variant } = actions[action];
  const [expectedVersion, setExpectedVersion] = useState(null);
  const versionChanged = expectedVersion !== vinculo.version;
  const [reason, setReason] = useState("");
  const contextoAtivo = React.useRef(false);
  const enviando = React.useRef(false);
  React.useLayoutEffect(() => {
    contextoAtivo.current = true;
    const invalidar = () => { contextoAtivo.current = false; };
    window.addEventListener(HTTP_CONTEXT_CHANGED, invalidar);
    return () => {
      invalidar();
      window.removeEventListener(HTTP_CONTEXT_CHANGED, invalidar);
    };
  }, []);

  const mutation = useMutation({
    mutationFn: () => {
      if (!contextoAtivo.current) throw new Error("Contexto de acesso alterado.");
      return run({ id: vinculo.id, groupId, empresaId, actorId, reason, expectedVersion });
    },
    onSuccess: async () => {
      if (!contextoAtivo.current) return;
      await onChanged();
      if (!contextoAtivo.current) return;
      setExpectedVersion(null);
      setReason("");
    },
    onError: () => contextoAtivo.current ? onChanged() : undefined,
    onSettled: () => { enviando.current = false; },
    retry: false,
  });

  const podeConfirmar = !versionChanged && Boolean(reason.trim()) && !mutation.isPending && !mutation.isError;

  if (expectedVersion === null) {
    return <Button type="button" className="ml-2 min-h-11" size="sm" variant="outline" disabled={!vinculo.version} onClick={() => setExpectedVersion(vinculo.version)}>{label}</Button>;
  }

  return (
    <form className="mt-2 space-y-2" onSubmit={(event) => {
      event.preventDefault();
      if (!podeConfirmar || !contextoAtivo.current || enviando.current) return;
      enviando.current = true;
      mutation.mutate();
    }}>
      <label className="block">
        Justificativa
        <Input required maxLength={500} value={reason} disabled={mutation.isPending}
          onChange={(event) => setReason(event.target.value)} />
      </label>
      {versionChanged && <p role="alert">O vínculo mudou. Cancele e revise a versão atual antes de confirmar.</p>}
      {mutation.isError && <p role="alert">Não foi possível confirmar a alteração. Cancele e confira o estado atual na lista antes de tentar novamente.</p>}
      <div className="flex flex-wrap gap-2">
        <Button className="min-h-11" size="sm" type="submit" variant={variant} disabled={!podeConfirmar}>
          {mutation.isPending ? "Salvando…" : label}
        </Button>
        <Button className="min-h-11" size="sm" type="button" variant="outline" disabled={mutation.isPending} onClick={() => {
          mutation.reset();
          setReason("");
          setExpectedVersion(null);
        }}>Cancelar</Button>
      </div>
    </form>
  );
}
