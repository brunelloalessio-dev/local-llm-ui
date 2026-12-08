import react from '@vitejs/plugin-react'
import autoprefixer from 'autoprefixer'
import tailwindcss from 'tailwindcss'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import { thirdPartyLicenses } from './scripts/thirdPartyLicenses.mjs'

export default defineConfig({
  root: fileURLToPath(new URL('./src/renderer', import.meta.url)),
  publicDir: 'public',
  plugins: [react(), thirdPartyLicenses()],
  resolve: {
    dedupe: ['react', 'react-dom']
  },
  css: {
    postcss: {
      plugins: [
        tailwindcss({ config: fileURLToPath(new URL('./tailwind.config.cjs', import.meta.url)) }),
        autoprefixer()
      ]
    }
  },
  build: {
    outDir: fileURLToPath(new URL('./out/web', import.meta.url)),
    emptyOutDir: true
  }
})
