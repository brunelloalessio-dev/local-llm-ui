// Fa girare i test con il solo Node: importazioni senza estensione e un Electron finto.
import { registerHooks } from 'node:module'

const finto = new URL('./finto-electron.mjs', import.meta.url).href

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'electron') return { url: finto, shortCircuit: true }
    const senzaEstensione = specifier.startsWith('.') && !/\.(m?[jt]s|json)$/.test(specifier)
    const trovato = nextResolve(senzaEstensione ? `${specifier}.ts` : specifier, context)
    // Il pacchetto non è "type": "module": per i sorgenti lo si dice qui.
    return trovato.url.endsWith('.ts') ? { ...trovato, format: 'module-typescript' } : trovato
  }
})
