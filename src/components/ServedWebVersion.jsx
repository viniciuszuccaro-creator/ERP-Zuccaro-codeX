import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { parseServedWebVersion } from "@/lib/served-web-version";

async function readServedWebVersion({ signal }) {
  const response = await fetch("/.well-known/erp-version.json", {
    signal,
    cache: "no-store",
    credentials: "omit",
  });
  if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) {
    return null;
  }
  return parseServedWebVersion(await response.json());
}

export default function ServedWebVersion() {
  const { data: servedSha } = useQuery({
    queryKey: ["served-web-version"],
    queryFn: readServedWebVersion,
    refetchInterval: query => query.state.data ? 60_000 : false,
    retry: false,
  });
  const [initialSha, setInitialSha] = useState(null);

  useEffect(() => {
    if (servedSha) setInitialSha(previous => previous ?? servedSha);
  }, [servedSha]);

  if (!initialSha) return null;
  const changed = Boolean(servedSha && servedSha !== initialSha);

  return (
    <p className="bg-slate-50 px-3 py-1 text-right text-xs text-slate-600" role="status">
      {changed ? (
        <>Nova versão web <code title={servedSha}>{servedSha.slice(0, 8)}</code> disponível. Atualize após salvar seu trabalho.</>
      ) : (
        <>Versão web HML <code title={initialSha}>{initialSha.slice(0, 8)}</code></>
      )}
    </p>
  );
}
