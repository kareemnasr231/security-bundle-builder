// Builds the app and serves the fresh output for Playwright.
// Uses Vite's JS API rather than `npm run build && npm run preview`: on Windows, chaining
// .cmd shims with && does not reliably propagate failures, which can serve a stale build.
import { build, preview } from 'vite';

const port = Number(process.env.E2E_PORT ?? 4173);

// Standalone unless the caller sets the API URL explicitly (the API config does). An
// environment variable overrides .env files, so a developer's .env.local cannot leak in.
process.env.VITE_API_BASE_URL ??= '';

await build({ logLevel: 'warn' });
const server = await preview({ preview: { host: '127.0.0.1', port, strictPort: true } });
server.printUrls();
