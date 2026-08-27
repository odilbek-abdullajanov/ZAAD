/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_CUSTOMER_BASE_URL?: string
  readonly VITE_API_BASE?: string
  readonly VITE_TELEGRAM_LINK?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
