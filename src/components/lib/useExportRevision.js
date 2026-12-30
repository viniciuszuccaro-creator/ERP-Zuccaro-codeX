import { useLayoutEffect, useRef } from 'react';
import { subscribeErpHttpContext } from '@/api/erpHttpSession';

/** @param {string} scopeKey @param {boolean} blocked */
export function useExportRevision(scopeKey, blocked) {
  const revision = useRef(0);

  useLayoutEffect(() => {
    const invalidate = () => { revision.current += 1; };
    const unsubscribe = subscribeErpHttpContext(invalidate);
    return () => {
      invalidate();
      unsubscribe();
    };
  }, [scopeKey, blocked]);

  return revision;
}
