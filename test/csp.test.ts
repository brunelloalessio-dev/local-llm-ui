// Checks that the page only runs its own files (Content Security Policy), in the source and in the
// built page.
// ! Whoever changes one of the scripts written in `index.html` updates its hash: this test prints it.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'

/**
 * The rules the page gives itself, directive by directive.
 *
 * @param html Text of the page.
 * @returns Sources allowed by each directive.
 */
function regole(html: string): Map<string, string[]> {
  const contenuto = /http-equiv="Content-Security-Policy"\s+content="([^"]*)"/.exec(html)?.[1]
  assert.ok(contenuto, 'manca la regola nella pagina')
  return new Map(
    contenuto
      .split(';')
      .map((direttiva) => direttiva.trim().split(/\s+/))
      .map(([nome, ...fonti]) => [nome, fonti])
  )
}

/** The hash of a script as written in the rule. */
const impronta = (codice: string) => `'sha256-${createHash('sha256').update(codice, 'utf8').digest('base64')}'`
// ! The browser computes the hash after removing the \r: on Windows the file may have them.
const leggi = (file: string) => readFileSync(file, 'utf8').replace(/\r\n?/g, '\n')
/** The page without HTML comments. */
const senzaCommenti = (html: string) => html.replace(/<!--[\s\S]*?-->/g, '')
/** Every script of the page, with its `src` or its code. */
const scriptDi = (html: string) =>
  [...senzaCommenti(html).matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].map(([, attributi, codice]) => ({
    src: /\bsrc="([^"]*)"/.exec(attributi)?.[1],
    codice
  }))

/** Fails on whatever the browser would block in a page, given its own rule. */
function controllaPagina(html: string): void {
  const ammessi = regole(html).get('script-src') ?? []
  for (const { src, codice } of scriptDi(html)) {
    if (src) assert.match(src, /^\.?\/(?!\/)/, `script da un altro indirizzo: ${src}`)
    else assert.ok(ammessi.includes(impronta(codice)), `in script-src manca ${impronta(codice)} per: ${codice.trim().slice(0, 80)}`)
  }
  const soloTag = senzaCommenti(html).replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '')
  assert.doesNotMatch(soloTag, /<[^>]*\son[a-z]+\s*=/i, 'un gestore scritto in un attributo non parte')
}

const sorgente = leggi('src/renderer/index.html')

test('gli script scritti nella pagina hanno la loro impronta, e non ce ne sono di avanzate', () => {
  const inLinea = scriptDi(sorgente).filter((script) => !script.src)
  const attese = inLinea.map((script) => impronta(script.codice))
  const scritte = regole(sorgente)
    .get('script-src')!
    .filter((fonte) => fonte.startsWith("'sha"))
  assert.deepEqual(scritte, attese, `in script-src vanno: ${attese.join(' ')}`)
  controllaPagina(sorgente)
})

test('si eseguono solo cose di Lume, e restano le aperture che servono', () => {
  const regola = regole(sorgente)
  assert.deepEqual(regola.get('default-src'), ["'self'"])
  assert.deepEqual(
    regola.get('script-src')!.filter((fonte) => !fonte.startsWith("'sha")),
    ["'self'"]
  )
  assert.deepEqual(regola.get('object-src'), ["'none'"])
  assert.deepEqual(regola.get('img-src'), ["'self'", 'data:', 'blob:'])
  // The public page towards the computer at home, and the PDF reader in the window.
  assert.ok(regola.get('connect-src')!.includes('http:'))
  assert.ok(regola.get('worker-src')!.includes('blob:'))
})

// Folder where the page is built, removed at the end.
const uscita = mkdtempSync(join(tmpdir(), 'lume-csp-'))
after(() => rmSync(uscita, { recursive: true, force: true }))

test('la pagina costruita non ha niente che la sua regola fermerebbe', () => {
  const esito = spawnSync(
    process.execPath,
    ['node_modules/vite/bin/vite.js', 'build', '--config', 'vite.web.config.ts', '--outDir', uscita, '--emptyOutDir', '--logLevel', 'error'],
    { encoding: 'utf8' }
  )
  assert.equal(esito.status, 0, esito.stderr)
  const pagina = leggi(join(uscita, 'index.html'))
  controllaPagina(pagina)
  assert.ok(scriptDi(pagina).some((script) => script.src?.startsWith('/assets/')))

  const file = readdirSync(join(uscita, 'assets'))
  for (const nome of file.filter((nome) => /\.m?js$/.test(nome))) {
    const codice = readFileSync(join(uscita, 'assets', nome), 'utf8')
    // Without 'unsafe-eval' text does not become a program: a library that tries would break.
    assert.doesNotMatch(codice, /(?<![\w$.])eval\(|\bnew Function\(/, `${nome} esegue del testo`)
  }
  for (const nome of file.filter((nome) => nome.endsWith('.css'))) {
    const css = readFileSync(join(uscita, 'assets', nome), 'utf8')
    // Fonts and backgrounds must be Lume's files: inside the sheet (data:) only images pass.
    for (const [, indirizzo] of css.matchAll(/url\(\s*["']?([^"')]+)/g)) {
      assert.match(indirizzo, /^(\.?\/(?!\/)|\.\.\/|#|data:image\/|[\w-]+[\w.-]*$)/, `${nome} chiede ${indirizzo.slice(0, 60)}`)
    }
    assert.doesNotMatch(css, /@import\s+(url\()?["']?(https?:)?\/\//, `${nome} importa da fuori`)
  }
})
