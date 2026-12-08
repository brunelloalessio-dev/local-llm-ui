// Not a test file: lets the tests run with Node alone, with imports without extension and a fake Electron.
import { registerHooks } from 'node:module'

const finto = new URL('./finto-electron.mjs', import.meta.url).href

registerHooks({
  /** Sends `electron` to the fake one and adds `.ts` to relative imports that have no extension. */
  resolve(specifier, context, nextResolve) {
    if (specifier === 'electron') return { url: finto, shortCircuit: true }
    const senzaEstensione = specifier.startsWith('.') && !/\.(m?[jt]s|json)$/.test(specifier)
    const trovato = nextResolve(senzaEstensione ? `${specifier}.ts` : specifier, context)
    // The package is not "type": "module": for the sources it is said here.
    return trovato.url.endsWith('.ts') ? { ...trovato, format: 'module-typescript' } : trovato
  }
})
