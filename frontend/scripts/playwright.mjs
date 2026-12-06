// Runs the Playwright CLI with browsers stored inside node_modules (project-local)
// instead of the user-wide cache. Cross-platform alternative to `VAR=value cmd`.
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const cli = createRequire(import.meta.url).resolve('@playwright/test/cli');
const { status } = spawnSync(process.execPath, [cli, ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: process.env.PLAYWRIGHT_BROWSERS_PATH ?? '0' },
});
process.exit(status ?? 1);
