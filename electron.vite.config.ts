import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'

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
    plugins: [externalizeDepsPlugin({ exclude: ['pdfjs-dist'] })],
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
    ...(profiling
      ? {
          build: {
            outDir: outDir('renderer'),
            // Fiber names are the function names: minifying them would make the counts unreadable.
            minify: false
          }
        }
      : {})
  }
})
