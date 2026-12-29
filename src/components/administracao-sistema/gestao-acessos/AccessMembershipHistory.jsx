import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { readAccessMembershipHistory } from "@/api/accessMembershipHttp";

export default function AccessMembershipHistory({ id, version, groupId, empresaId, actorId }) {
  const [open, setOpen] = useState(false);
  return (
    <details className="mt-2" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="min-h-11 cursor-pointer py-3 font-medium">Histórico de acesso</summary>
      {open && <AccessMembershipHistoryContent {...{ id, version, groupId, empresaId, actorId }} />}
    </details>
  );
}

function AccessMembershipHistoryContent({ id, version, groupId, empresaId, actorId }) {
  const history = useQuery({
    queryKey: ["historico-vinculo-http", groupId, empresaId, actorId, id, version],
    queryFn: ({ signal }) => readAccessMembershipHistory({ id, groupId, empresaId, actorId, signal }),
    refetchOnMount: "always",
    refetchInterval: 30_000,
    gcTime: 0,
    retry: false,
  });

  return (
    <>
      {(history.isLoading || (history.isFetching && !history.isFetchedAfterMount)) && <p role="status">Carregando histórico…</p>}
      {history.isError && (
        <div className="flex flex-wrap items-center gap-3">
          <p role="alert">Não foi possível consultar o histórico neste contexto.</p>
          <Button type="button" variant="outline" className="min-h-11" disabled={history.isFetching} onClick={() => void history.refetch()}>
            Tentar novamente
          </Button>
        </div>
      )}
      {history.isSuccess && history.isFetchedAfterMount && (
        <>
          {!history.data.data.length && <p role="status">Nenhuma alteração registrada neste contexto.</p>}
          <ul className="space-y-2">
            {history.data.data.map((entry) => (
              <li key={entry.id}>
                <p>
                  {({ create: "Criação de vínculo", inactivate: "Inativação", restore: "Reativação", link: "Concessão de leitura", update: "Revogação de leitura" })[entry.action] || entry.action} ·{" "}
                  <time dateTime={entry.created_at}>{new Date(entry.created_at).toLocaleString("pt-BR")}</time>
                </p>
                <p>Operador {entry.actor_id}</p>
                {entry.reason && <p className="break-words">Justificativa: {entry.reason}</p>}
              </li>
            ))}
          </ul>
          {history.data.meta.hasMore && <p>Exibindo as 50 alterações mais recentes.</p>}
        </>
      )}
    </>
  );
}
