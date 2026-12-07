/// <reference types="vite/client" />

import type { LumeApi } from '../../shared/types'

declare global {
  interface Window {
    lume: LumeApi
  }
}

export {}
