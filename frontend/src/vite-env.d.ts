/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Optional catalog API origin, e.g. http://127.0.0.1:8000. Unset: standalone mode. */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
