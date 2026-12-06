interface ImportMetaEnv {
  readonly API_BASE?: string;
  readonly ALLOW_EMPTY_DATA?: string;
  readonly BUILD_API_TOKEN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
