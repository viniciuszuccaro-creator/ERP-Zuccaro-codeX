import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { build } from 'esbuild';
import { renderChromeDom } from './helpers/adminChrome.js';

test('Dropdown abre submenu por teclado fora da área rolável e devolve o foco', async () => {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      loader: 'jsx',
      contents: `
        import React from 'react';
        import { createRoot } from 'react-dom/client';
        import {
          DropdownMenu, DropdownMenuTrigger, DropdownMenuContent,
          DropdownMenuSub, DropdownMenuSubTrigger, DropdownMenuSubContent, DropdownMenuItem,
        } from '@/components/ui/dropdown-menu';

        createRoot(document.getElementById('root')).render(
          <DropdownMenu defaultOpen>
            <DropdownMenuTrigger>Ações</DropdownMenuTrigger>
            <DropdownMenuContent id="main-menu" style={{ overflowY: 'auto', maxHeight: 100 }}>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger id="sub-trigger">Exportar</DropdownMenuSubTrigger>
                <DropdownMenuSubContent id="sub-menu">
                  <DropdownMenuItem id="sub-item">CSV</DropdownMenuItem>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            </DropdownMenuContent>
          </DropdownMenu>
        );

        function waitFor(id, callback) {
          const element = document.getElementById(id);
          if (element) callback(element);
          else requestAnimationFrame(() => waitFor(id, callback));
        }

        function press(element, key) {
          element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
        }

        waitFor('sub-trigger', trigger => {
          trigger.focus();
          press(trigger, 'ArrowRight');
          waitFor('sub-item', item => {
            requestAnimationFrame(() => {
              const mainMenu = document.getElementById('main-menu');
              const subMenu = document.getElementById('sub-menu');
              const outside = !mainMenu.contains(subMenu);
              press(item, 'ArrowLeft');
              requestAnimationFrame(() => {
                const result = document.createElement('output');
                result.id = 'dropdown-result';
                result.textContent = JSON.stringify({
                  outside,
                  closed: trigger.getAttribute('aria-expanded') === 'false',
                  focusReturned: document.activeElement === trigger,
                });
                document.body.append(result);
              });
            });
          });
        });
      `,
    },
    bundle: true,
    write: false,
    format: 'esm',
    jsx: 'automatic',
    alias: { '@': resolve('src') },
    define: { 'process.env.NODE_ENV': '"production"' },
  });

  const dom = await renderChromeDom({
    bundle: outputFiles[0].text,
    readySelector: '#dropdown-result',
    tmpDir: await mkdtemp(join(tmpdir(), 'erp-dropdown-chrome-')),
  });
  const result = dom.match(/<output id="dropdown-result">(.*?)<\/output>/)?.[1];
  assert.deepEqual(JSON.parse(result ?? 'null'), {
    outside: true,
    closed: true,
    focusReturned: true,
  });
});
