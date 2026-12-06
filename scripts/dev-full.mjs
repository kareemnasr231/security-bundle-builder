// Runs the catalog API (port 8000) and the Vite dev server together, with the frontend
// pointed at the API. Stopping either process (or Ctrl+C) stops both.
import { spawn, spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const apiPort = process.env.API_PORT ?? '8000';
const apiBaseUrl = process.env.VITE_API_BASE_URL ?? `http://127.0.0.1:${apiPort}`;

// On POSIX each child leads its own process group so the whole tree can be signalled.
const posix = process.platform !== 'win32';
const children = [
  spawn(process.execPath, [join(root, 'scripts', 'backend.mjs'), 'dev', '--port', apiPort], {
    cwd: root,
    stdio: 'inherit',
    detached: posix,
  }),
  spawn(process.execPath, [join(root, 'scripts', 'workspace.mjs'), 'dev'], {
    cwd: root,
    stdio: 'inherit',
    detached: posix,
    env: { ...process.env, VITE_API_BASE_URL: apiBaseUrl },
  }),
];

let stopping = false;
function stopAll(code) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode !== null || child.pid === undefined) continue;
    // Kill the whole tree (npm → vite, uvicorn reloader → worker).
    if (posix) {
      try {
        process.kill(-child.pid, 'SIGTERM');
      } catch {
        // The group has already exited.
      }
    } else {
      spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    }
  }
  process.exit(code);
}

for (const child of children) child.on('exit', (code) => stopAll(code ?? 0));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => stopAll(0));
