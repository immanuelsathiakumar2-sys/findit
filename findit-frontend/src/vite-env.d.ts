/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_LIVE_DATA?: string;
  readonly VITE_API_BASE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
