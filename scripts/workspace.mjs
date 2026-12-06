// Runs a frontend workspace script with the same npm CLI that invoked the root script.
// A bare nested `npm` resolves through PATH, which may be a different (older) npm; npm 8
// reports exit code 0 even when a workspace script fails, hiding real errors.
import { spawnSync } from 'node:child_process';

const [script, ...args] = process.argv.slice(2);
if (!script) {
  console.error('Usage: node scripts/workspace.mjs <script> [...args]');
  process.exit(2);
}

const npmCli = process.env.npm_execpath;
const npmArgs = ['run', script, '--workspace', 'frontend', ...(args.length ? ['--', ...args] : [])];
const { status } = npmCli
  ? spawnSync(process.execPath, [npmCli, ...npmArgs], { stdio: 'inherit' })
  : spawnSync('npm', npmArgs, { stdio: 'inherit', shell: true });
process.exit(status ?? 1);
