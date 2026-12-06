// Runs every quality gate in sequence and stops at the first failure.
// Replaces an `npm run a && npm run b` chain: on Windows, chaining npm's .cmd shims with &&
// can swallow a failing exit code and report success.
import { spawnSync } from 'node:child_process';

// Re-use the npm CLI that launched this script (e.g. the bundled npm 10), not whatever is on PATH.
const npmCli = process.env.npm_execpath;
const steps = ['format:check', 'lint', 'typecheck', 'test', 'build'];

for (const step of steps) {
  console.log(`\n▶ ${step}`);
  const { status } = npmCli
    ? spawnSync(process.execPath, [npmCli, 'run', step], { stdio: 'inherit' })
    : spawnSync('npm', ['run', step], { stdio: 'inherit', shell: true });
  if (status !== 0) {
    console.error(`\n✖ ${step} failed (exit ${status})`);
    process.exit(status ?? 1);
  }
}
console.log('\n✔ All checks passed');
