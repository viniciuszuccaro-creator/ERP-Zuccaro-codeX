import React from 'react';
import { useWindowManager } from './WindowManager';
import { Maximize2, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * BARRA DE JANELAS MINIMIZADAS V21.1 - APRIMORADA
 * Exibe janelas minimizadas com animações e controles
 */

export default function MinimizedWindowsBar() {
  const { windows, restoreWindow, closeWindow } = useWindowManager();
  
  const minimizedWindows = windows.filter(w => w.isMinimized);

  if (minimizedWindows.length === 0) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-gradient-to-r from-slate-800 to-slate-900 border-t-2 border-blue-500/50 p-3 flex gap-3 z-[999999999] shadow-2xl backdrop-blur-sm">
      <div className="flex items-center gap-2 px-3 text-slate-300 border-r border-slate-600">
        <Badge className="bg-blue-600 text-white">{minimizedWindows.length}</Badge>
        <span className="text-sm font-medium">Janela{minimizedWindows.length > 1 ? 's' : ''} minimizada{minimizedWindows.length > 1 ? 's' : ''}</span>
      </div>
      
      <div className="flex gap-2 overflow-x-auto flex-1">
        <AnimatePresence>
          {minimizedWindows.map(window => (
            <motion.div
              key={window.id}
              initial={{ opacity: 0, scale: 0.8, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: 20 }}
              transition={{ duration: 0.2 }}
              className="flex shrink-0 overflow-hidden rounded-lg border border-slate-600 bg-slate-700 text-white"
            >
              <button
                type="button"
                onClick={() => restoreWindow(window.id)}
                className="flex min-h-11 items-center gap-2 px-4 hover:bg-slate-600 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-400"
                aria-label={`Restaurar janela: ${window.title}`}
              >
                <Maximize2 className="h-4 w-4 shrink-0 text-blue-400" aria-hidden="true" />
                <span className="whitespace-nowrap text-sm font-medium">{window.title}</span>
              </button>
              <button
                type="button"
                onClick={() => closeWindow(window.id)}
                className="flex min-h-11 min-w-11 items-center justify-center border-l border-slate-600 hover:bg-red-600 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-400"
                title="Fechar janela"
                aria-label={`Fechar janela: ${window.title}`}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}