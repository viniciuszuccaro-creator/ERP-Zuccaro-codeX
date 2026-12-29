import React, { useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { explainAccessReview } from "@/api/accessMembershipHttp";
import { HTTP_CONTEXT_CHANGED } from "@/api/erpHttpSession";

export default function AccessReviewExplanation({ groupId, empresaId, actorId }) {
  const request = useRef(null);
  const [result, setResult] = useState(null);

  const cancel = () => {
    request.current?.abort();
    request.current = null;
    setResult(null);
  };

  useLayoutEffect(() => {
    window.addEventListener(HTTP_CONTEXT_CHANGED, cancel);
    setResult(null);
    return () => {
      window.removeEventListener(HTTP_CONTEXT_CHANGED, cancel);
      request.current?.abort();
      request.current = null;
    };
  }, [groupId, empresaId, actorId]);

  const explain = async () => {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setResult({ status: "loading" });
    try {
      const text = await explainAccessReview({ groupId, empresaId, actorId, signal: controller.signal });
      if (request.current === controller && !controller.signal.aborted) setResult({ status: "success", text });
    } catch {
      if (request.current === controller && !controller.signal.aborted) setResult({ status: "error" });
    } finally {
      if (request.current === controller) request.current = null;
    }
  };

  return (
    <section className="space-y-2">
      <Button type="button" variant="outline" size="sm" className="min-h-11 max-w-full whitespace-normal" onClick={explain} disabled={result?.status === "loading"}>
        {result?.status === "loading" ? "Gerando explicação…" : result?.status === "error" ? "Tentar explicação novamente" : "Explicar indicadores com IA"}
      </Button>
      {result?.status === "loading" && (
        <Button type="button" variant="ghost" size="sm" className="min-h-11" onClick={cancel}>
          Cancelar explicação
        </Button>
      )}
      <p role="status" className="sr-only">
        {result?.status === "loading" ? "Gerando explicação por IA…" : null}
      </p>
      {result?.status === "error" && <p role="alert">A explicação por IA está indisponível para este contexto.</p>}
      {result?.status === "success" && (
        <div className="space-y-1 rounded-lg border p-3 text-sm" role="status">
          <h4 className="font-medium">Sugestão de IA para revisão humana</h4>
          <p className="whitespace-pre-wrap break-words">{result.text}</p>
        </div>
      )}
    </section>
  );
}
