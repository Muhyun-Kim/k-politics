interface ImportMetaEnv {
  readonly API_BASE?: string;
  readonly ALLOW_EMPTY_DATA?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
