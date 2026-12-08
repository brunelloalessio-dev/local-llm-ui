// The license file that travels with the interface.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { licensesText, packageDir } from '../scripts/thirdPartyLicenses.mjs'

/**
 * Makes a pretend installed library.
 *
 * @param {string} root Folder that holds it.
 * @param {string} name Name of the package.
 * @param {Record<string, string>} files Files next to its package.json.
 * @returns {string} Its folder.
 */
function library(root, name, files) {
  const dir = join(root, name)
  mkdirSync(dir)
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name, version: '1.0.0', license: 'MIT' }))
  for (const [file, content] of Object.entries(files)) writeFileSync(join(dir, file), content)
  return dir
}

test('finds the library a module comes from, scoped, nested or with a query', () => {
  assert.equal(packageDir('/a/node_modules/react/index.js'), '/a/node_modules/react')
  assert.equal(packageDir('/a/node_modules/@scope/lib/x.css?url'), '/a/node_modules/@scope/lib')
  assert.equal(packageDir('\0C:\\a\\node_modules\\b\\node_modules\\c\\i.js'), 'C:/a/node_modules/b/node_modules/c')
  assert.equal(packageDir('/a/src/renderer/src/App.tsx'), null)
})

test('puts every license once, and refuses a library without one', () => {
  const root = mkdtempSync(join(tmpdir(), 'licenses-'))
  try {
    const second = library(root, 'second', { LICENSE: 'Text of the second\r\n' })
    const first = library(root, 'first', { 'license.md': 'Text of the first', NOTICE: 'Notice of the first' })
    const text = licensesText([second, first, second])
    assert.ok(text.indexOf('first 1.0.0 (MIT)') < text.indexOf('second 1.0.0 (MIT)'))
    assert.match(text, /Notice of the first\n\nText of the first/)
    assert.equal(text.split('Text of the second').length, 2)
    assert.ok(!text.includes('\r'))
    assert.throws(() => licensesText([library(root, 'bare', {})]), /bare/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
