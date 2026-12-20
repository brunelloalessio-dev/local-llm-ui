import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'
// @ts-expect-error The script is plain JavaScript with JSDoc: it has no declaration file.
import { thirdPartyLicenses } from './scripts/thirdPartyLicenses.mjs'

// The render profiler (scripts/profileRenders.mjs) sets this so the measurement build uses
// react-dom/profiling and lands in out/profile/, leaving a normal build in out/ alone.
const profiling = process.env.FIOCA_PROFILE === '1'

/**
 * Output folder of one process: the profiling build stays beside the normal one.
 *
 * @param folder `main`, `preload` or `renderer`
 * @returns the folder, or undefined to keep electron-vite's default
 */
function outDir(folder: string): string | undefined {
  return profiling ? `out/profile/${folder}` : undefined
}

export default defineConfig({
  main: {
    // pdfjs is bundled: the packaged app ships `out/` only, and a folder's PDF is read here.
    // Whatever it bundles (pdf.js, QuickJS, QR code) travels with its license text.
    plugins: [
      externalizeDepsPlugin({ exclude: ['pdfjs-dist'] }),
      thirdPartyLicenses({
        fileName: 'third-party-licenses.txt',
        added: [],
        intro:
          'Libraries of others included in the computer side of Fioca (the part that runs on the computer that serves it), with their licenses.\n' +
          'Electron and Chromium bring their own license files.'
      })
    ],
    ...(outDir('main') ? { build: { outDir: outDir('main') } } : {})
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    ...(outDir('preload') ? { build: { outDir: outDir('preload') } } : {})
  },
  renderer: {
    plugins: [react()],
    resolve: {
      dedupe: ['react', 'react-dom'],
      // The profiling entry records which fibers rendered; the production one does not.
      ...(profiling ? { alias: { 'react-dom/client': 'react-dom/profiling' } } : {})
    },
    build: {
      // ! Fonts stay files: the page's rule (index.html) loads fonts only from the page itself, never as data:.
      assetsInlineLimit: (file) => (/\.(woff2?|ttf)$/.test(file) ? false : undefined),
      ...(profiling
        ? {
            outDir: outDir('renderer'),
            // Fiber names are the function names: minifying them would make the counts unreadable.
            minify: false
          }
        : {})
    }
  }
})
