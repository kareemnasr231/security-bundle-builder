// Backend tasks through the project-local virtual environment (backend/.venv).
// Nothing is installed globally. Python 3.12 is preferred and 3.13 is accepted (both verified
// with the pinned requirements); the interpreter is selected explicitly (`py -3.12` on Windows).
//
//   node scripts/backend.mjs setup             create backend/.venv and install requirements-dev.txt
//   node scripts/backend.mjs dev [--port N]    uvicorn with auto-reload (default port 8000)
//   node scripts/backend.mjs serve [--port N]  uvicorn without reload (used by Playwright)
//   node scripts/backend.mjs test              pytest
//   node scripts/backend.mjs lint              ruff check + ruff format --check
//   node scripts/backend.mjs format            ruff format + ruff check --fix
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const backendDir = join(root, 'backend');
const venvPython =
  process.platform === 'win32'
    ? join(backendDir, '.venv', 'Scripts', 'python.exe')
    : join(backendDir, '.venv', 'bin', 'python');

const [command, ...rest] = process.argv.slice(2);

function run(executable, args) {
  const { status, error } = spawnSync(executable, args, { cwd: backendDir, stdio: 'inherit' });
  if (error) console.error(error.message);
  return status ?? 1;
}

function requireVenv() {
  if (!existsSync(venvPython)) {
    console.error('backend/.venv not found. Run `npm run setup:api` first.');
    process.exit(1);
  }
}

/** Finds a supported interpreter: $PYTHON, then 3.12, then 3.13 (`py -3.x` on Windows). */
function findPython() {
  const candidates = process.env.PYTHON
    ? [[process.env.PYTHON]]
    : process.platform === 'win32'
      ? [['py', '-3.12'], ['py', '-3.13'], ['python']]
      : [['python3.12'], ['python3.13'], ['python3'], ['python']];
  const check = 'import sys; sys.exit(0 if sys.version_info[:2] in ((3, 12), (3, 13)) else 1)';
  return candidates.find(
    ([exe, ...args]) => spawnSync(exe, [...args, '-c', check], { stdio: 'ignore' }).status === 0,
  );
}

function port() {
  const index = rest.indexOf('--port');
  return (index >= 0 ? rest[index + 1] : undefined) ?? process.env.API_PORT ?? '8000';
}

function uvicorn(reload) {
  requireVenv();
  const args = ['-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', port()];
  if (reload) args.push('--reload');
  const child = spawn(venvPython, args, { cwd: backendDir, stdio: 'inherit' });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
      child.kill(signal);
    });
  }
  child.on('exit', (code) => process.exit(code ?? 0));
}

switch (command) {
  case 'setup': {
    if (!existsSync(venvPython)) {
      const python = findPython();
      if (!python) {
        console.error(
          'Python 3.12 or 3.13 not found. Install one or set PYTHON to a 3.12 or 3.13 interpreter.',
        );
        process.exit(1);
      }
      const [exe, ...args] = python;
      if (run(exe, [...args, '-m', 'venv', '.venv']) !== 0) process.exit(1);
    }
    process.exit(
      run(venvPython, [
        '-m',
        'pip',
        'install',
        '--disable-pip-version-check',
        '-r',
        'requirements-dev.txt',
      ]),
    );
    break;
  }
  case 'dev':
    uvicorn(true);
    break;
  case 'serve':
    uvicorn(false);
    break;
  case 'test':
    requireVenv();
    process.exit(run(venvPython, ['-m', 'pytest', ...rest]));
    break;
  case 'lint':
    requireVenv();
    process.exit(
      run(venvPython, ['-m', 'ruff', 'check', '.']) ||
        run(venvPython, ['-m', 'ruff', 'format', '--check', '.']),
    );
    break;
  case 'format':
    requireVenv();
    process.exit(
      run(venvPython, ['-m', 'ruff', 'format', '.']) ||
        run(venvPython, ['-m', 'ruff', 'check', '--fix', '.']),
    );
    break;
  default:
    console.error('Usage: node scripts/backend.mjs <setup|dev|serve|test|lint|format> [--port N]');
    process.exit(2);
}
