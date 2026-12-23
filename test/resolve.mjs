// Not a test file: lets the tests run with Node alone, with imports without extension and a fake Electron.
import { registerHooks } from 'node:module'
import { fileURLToPath } from 'node:url'

// ! Started by a git hook, the tests would find the repository of the hook in these, and work on that one instead of the
// ! ones they make.
for (const name of Object.keys(process.env)) if (/^GIT_(?!CONFIG_GLOBAL)/.test(name)) delete process.env[name]

const fake = new URL('./fake-electron.mjs', import.meta.url).href

registerHooks({
  /** Sends `electron` to the fake one, gives threads their path, and adds `.ts` to relative imports without extension. */
  resolve(specifier, context, nextResolve) {
    if (specifier === 'electron') return { url: fake, shortCircuit: true }
    // electron-vite's `?modulePath` gives the path of a thread's file: here the source itself, run as it is.
    if (specifier.endsWith('?modulePath')) {
      const file = nextResolve(`${specifier.slice(0, -'?modulePath'.length)}.ts`, context).url
      return { url: `data:text/javascript,export default ${JSON.stringify(fileURLToPath(file))}`, shortCircuit: true }
    }
    // * Only the sources import without extension: a package's own `require('./x')` is left to Node.
    const fromPackage = context.parentURL?.includes('/node_modules/')
    const withoutExtension = !fromPackage && specifier.startsWith('.') && !/\.(m?[jt]s|json)$/.test(specifier)
    const found = nextResolve(withoutExtension ? `${specifier}.ts` : specifier, context)
    // The package is not "type": "module": for the sources it is said here.
    return found.url.endsWith('.ts') ? { ...found, format: 'module-typescript' } : found
  }
})
