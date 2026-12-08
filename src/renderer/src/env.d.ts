/// <reference types="vite/client" />

import type { LumeApi } from '../../shared/types'

declare global {
  /** `window.lume` is the way to the computer: set by the preload in the window, by `remoteClient.ts` in a browser. */
  interface Window {
    lume: LumeApi
  }
}

export {}
