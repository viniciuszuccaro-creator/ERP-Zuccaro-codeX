import { useLayoutEffect, useRef } from "react";
import { subscribeErpHttpContext } from "@/api/erpHttpSession";

/** @param {string} scopeKey @param {() => void} clearResult */
export default function useCobrancaOperationVersion(scopeKey, clearResult) {
  const version = useRef(0);
  useLayoutEffect(() => {
    clearResult();
    const unsubscribe = subscribeErpHttpContext(() => {
      version.current += 1;
      clearResult();
    });
    return () => {
      version.current += 1;
      unsubscribe();
    };
  }, [scopeKey, clearResult]);
  return version;
}
