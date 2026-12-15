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
function rules(html: string): Map<string, string[]> {
  const content = /http-equiv="Content-Security-Policy"\s+content="([^"]*)"/.exec(html)?.[1]
  assert.ok(content, 'manca la regola nella pagina')
  return new Map(
    content
      .split(';')
      .map((directive) => directive.trim().split(/\s+/))
      .map(([name, ...sources]) => [name, sources])
  )
}

/** The hash of a script as written in the rule. */
const hashOf = (code: string) => `'sha256-${createHash('sha256').update(code, 'utf8').digest('base64')}'`
// ! The browser computes the hash after removing the \r: on Windows the file may have them.
const read = (file: string) => readFileSync(file, 'utf8').replace(/\r\n?/g, '\n')
/** The page without HTML comments. */
const withoutComments = (html: string) => html.replace(/<!--[\s\S]*?-->/g, '')
/** Every script of the page, with its `src` or its code. */
const scriptsOf = (html: string) =>
  [...withoutComments(html).matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].map(([, attributes, code]) => ({
    src: /\bsrc="([^"]*)"/.exec(attributes)?.[1],
    code
  }))

/** Fails on whatever the browser would block in a page, given its own rule. */
function checkPage(html: string): void {
  const allowed = rules(html).get('script-src') ?? []
  for (const { src, code } of scriptsOf(html)) {
    if (src) assert.match(src, /^\.?\/(?!\/)/, `script da un altro indirizzo: ${src}`)
    else
      assert.ok(allowed.includes(hashOf(code)), `in script-src manca ${hashOf(code)} per: ${code.trim().slice(0, 80)}`)
  }
  const tagsOnly = withoutComments(html).replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '')
  assert.doesNotMatch(tagsOnly, /<[^>]*\son[a-z]+\s*=/i, 'un gestore scritto in un attributo non parte')
}

const source = read('src/renderer/index.html')

test('the scripts written in the page have their hash, and there are none left over', () => {
  const inline = scriptsOf(source).filter((script) => !script.src)
  const expected = inline.map((script) => hashOf(script.code))
  const written = rules(source)
    .get('script-src')!
    .filter((entry) => entry.startsWith("'sha"))
  assert.deepEqual(written, expected, `in script-src vanno: ${expected.join(' ')}`)
  checkPage(source)
})

test('only Lume’s things run, and the openings that are needed stay', () => {
  const rule = rules(source)
  assert.deepEqual(rule.get('default-src'), ["'self'"])
  assert.deepEqual(
    rule.get('script-src')!.filter((entry) => !entry.startsWith("'sha")),
    ["'self'"]
  )
  assert.deepEqual(rule.get('object-src'), ["'none'"])
  assert.deepEqual(rule.get('img-src'), ["'self'", 'data:', 'blob:'])
  // The public page towards the computer at home, and the PDF reader in the window.
  assert.ok(rule.get('connect-src')!.includes('http:'))
  assert.ok(rule.get('worker-src')!.includes('blob:'))
  assert.deepEqual(rule.get('media-src'), ["'self'", 'blob:'])
})

// Folder where the page is built, removed at the end.
const output = mkdtempSync(join(tmpdir(), 'lume-csp-'))
after(() => rmSync(output, { recursive: true, force: true }))

test('the built page has nothing its rule would stop', () => {
  const result = spawnSync(
    process.execPath,
    [
      'node_modules/vite/bin/vite.js',
      'build',
      '--config',
      'vite.web.config.ts',
      '--outDir',
      output,
      '--emptyOutDir',
      '--logLevel',
      'error'
    ],
    { encoding: 'utf8' }
  )
  assert.equal(result.status, 0, result.stderr)
  const page = read(join(output, 'index.html'))
  checkPage(page)
  assert.ok(scriptsOf(page).some((script) => script.src?.startsWith('/assets/')))

  const file = readdirSync(join(output, 'assets'))
  for (const name of file.filter((name) => /\.m?js$/.test(name))) {
    const code = readFileSync(join(output, 'assets', name), 'utf8')
    // Without 'unsafe-eval' text does not become a program: a library that tries would break.
    assert.doesNotMatch(code, /(?<![\w$.])eval\(|\bnew Function\(/, `${name} esegue del testo`)
  }
  for (const name of file.filter((name) => name.endsWith('.css'))) {
    const css = readFileSync(join(output, 'assets', name), 'utf8')
    // Fonts and backgrounds must be Lume's files: inside the sheet (data:) only images pass.
    for (const [, address] of css.matchAll(/url\(\s*["']?([^"')]+)/g)) {
      assert.match(
        address,
        /^(\.?\/(?!\/)|\.\.\/|#|data:image\/|[\w-]+[\w.-]*$)/,
        `${name} chiede ${address.slice(0, 60)}`
      )
    }
    assert.doesNotMatch(css, /@import\s+(url\()?["']?(https?:)?\/\//, `${name} importa da fuori`)
  }
})
