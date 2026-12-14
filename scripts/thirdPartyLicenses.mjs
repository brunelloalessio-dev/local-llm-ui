// Gathers the license texts of the libraries that end up in the interface, so they travel with it.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const LICENSES_FILE = 'third-party-licenses.txt'

const WEB_INTRO =
  'Libraries and fonts of others included in the interface of Fioca, with their licenses.\n' +
  'Electron and Chromium bring their own license files.'

// * Their code or CSS reaches the output without being imported, so the module graph does not show them.
const ADDED_BY_THE_BUILD = ['tailwindcss', '@tailwindcss/typography', 'vite', 'rolldown']

const LICENSE_NAME = /^(licen[sc]e|copying|notice)/i

// For the libraries that publish no license file: `<name>.txt`, written from what their package declares.
const MISSING_TEXTS = fileURLToPath(new URL('../resources/licenses/', import.meta.url))

/**
 * Finds the folder of the library a module comes from.
 *
 * @param {string} id Module id as the bundler gives it.
 * @returns {string | null} The folder of the package, or null for the files of Fioca.
 * @example packageDir('/app/node_modules/react/index.js') // '/app/node_modules/react'
 */
export function packageDir(id) {
  const path = id.replaceAll('\\', '/').replace(/^\0/, '').split('?')[0]
  return /^(.*\/node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(path)?.[1] ?? null
}

/**
 * Reads name, version and license texts of one library.
 *
 * @param {string} dir Folder of the package.
 * @returns {{ title: string, text: string }}
 * @throws {Error} When the package has no license file: it must not be left out in silence.
 */
function readLicense(dir) {
  const { name, version, license } = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
  const files = readdirSync(dir)
    .filter((file) => LICENSE_NAME.test(file))
    .sort()
    .map((file) => join(dir, file))
  const ours = join(MISSING_TEXTS, `${name}.txt`)
  if (files.length === 0 && existsSync(ours)) files.push(ours)
  if (files.length === 0) throw new Error(`Nessun file di licenza in ${name}: aggiungi resources/licenses/${name}.txt`)
  const text = files
    .map((file) => readFileSync(file, 'utf8'))
    // Vite appends the licenses of what its own tool bundles: none of that reaches Fioca.
    .map((content) => content.split('# Licenses of bundled dependencies')[0])
    .map((content) => content.replaceAll('\r\n', '\n').trim())
    .join('\n\n')
  return { title: `${name} ${version} (${license})`, text }
}

/**
 * Writes the text of the file with every license, one library after the other in alphabetical order.
 *
 * @param {Iterable<string>} dirs Folders of the packages; the same one may come twice.
 * @param {string} [intro] First lines of the file.
 * @returns {string}
 */
export function licensesText(dirs, intro = WEB_INTRO) {
  const entries = new Map([...dirs].map(readLicense).map((entry) => [entry.title, entry.text]))
  const line = '='.repeat(73)
  const parts = [...entries.keys()].sort().map((title) => `${line}\n${title}\n${line}\n\n${entries.get(title)}`)
  return `${intro}\n\n\n${parts.join('\n\n\n')}\n`
}

// * Vite builds a worker in a build of its own, with its own plugin instances: what it bundles is
// * recorded here, per output file, so the build that writes the file also sees it.
const seenByFile = new Map()

/**
 * Vite plugin that puts the license file next to what it builds.
 *
 * @param {{ fileName?: string, intro?: string, added?: string[] }} [options] Name of the file, its first lines and the libraries the build adds without importing them; by default those of the interface.
 * @returns {import('vite').Plugin}
 * @example thirdPartyLicenses({ fileName: 'main-licenses.txt', intro: 'Libraries of the main process.', added: [] })
 */
export function thirdPartyLicenses({ fileName = LICENSES_FILE, intro = WEB_INTRO, added = ADDED_BY_THE_BUILD } = {}) {
  const modules = fileURLToPath(new URL('../node_modules/', import.meta.url))
  const seen = seenByFile.get(fileName) ?? new Set()
  seenByFile.set(fileName, seen)
  return {
    name: 'third-party-licenses',
    apply: 'build',
    transform(_code, id) {
      const dir = packageDir(id)
      if (dir) seen.add(dir)
    },
    generateBundle() {
      const imported = [...this.getModuleIds()].map(packageDir).filter(Boolean)
      const extra = added.map((name) => join(modules, name)).filter(existsSync)
      this.emitFile({ type: 'asset', fileName, source: licensesText([...imported, ...seen, ...extra], intro) })
    }
  }
}
