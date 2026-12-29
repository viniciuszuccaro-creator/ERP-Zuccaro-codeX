import React from 'react';
import { useWindowManager } from './WindowManager';
import WindowModal from './WindowModal';
import ErrorBoundary from './ErrorBoundary';
import { AnimatePresence } from 'framer-motion';

/**
 * WINDOW RENDERER V21.0
 * Renderiza todas as janelas abertas
 */

export default function WindowRenderer() {
  const { windows, closeWindow } = useWindowManager();

  return (
    <AnimatePresence>
      {windows.map(window => {
        if (window.isMinimized) return null;
        
        const Component = window.component;
        
        return (
          <WindowModal key={window.id} window={window}>
            {(() => {
              const injectedProps = { ...window.props };
              for (const event of ['onSubmit', 'onSuccess']) {
                const handler = injectedProps[event];
                if (typeof handler !== 'function') continue;
                injectedProps[event] = (...args) => {
                  const result = handler(...args);
                  if (result && typeof result.then === 'function') {
                    Promise.resolve(result).then(
                      () => closeWindow(window.id),
                      () => {}, // A rejeição original continua disponível ao formulário.
                    );
                  } else {
                    closeWindow(window.id);
                  }
                  return result;
                };
              }
              return (
                <ErrorBoundary>
                  <Component
                    {...injectedProps}
                    windowId={window.id}
                    closeSelf={() => closeWindow(window.id)}
                  />
                </ErrorBoundary>
              );
            })()}
          </WindowModal>
        );
      })}
    </AnimatePresence>
  );
}