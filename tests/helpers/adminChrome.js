import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { findTestBrowser } from '../../scripts/run-tests.mjs';

const execFileAsync = promisify(execFile);

export function readAdminPageInChrome(port, tmpDir) {
  const browser = findTestBrowser();
  if (!browser) throw new Error('Chrome/Chromium binary not found; set CHROME_BIN to run browser test');
  return execFileAsync(browser, [
    '--headless',
    '--no-sandbox',
    '--disable-gpu',
    `--user-data-dir=${join(tmpDir, 'chrome-profile')}`,
    '--virtual-time-budget=3000',
    '--dump-dom',
    `http://127.0.0.1:${port}/`,
  ], { timeout: 30000 });
}
