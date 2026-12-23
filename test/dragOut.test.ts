import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { dragFile } from '../src/shared/dragOut'

describe('dragFile', () => {
  it('keeps a plain name and its content', () => {
    assert.deepEqual(dragFile('Lettera al fornitore.docx', 'x'), { name: 'Lettera al fornitore.docx', content: 'x' })
  })

  it('never lets the name leave the folder or hide the file', () => {
    assert.equal(dragFile('../../.zshrc/a.csv', 'x')?.name, 'zshrc a.csv')
    assert.equal(dragFile('.pdf', 'x')?.name, 'Fioca.pdf')
  })

  it('refuses other kinds, other shapes and files too large', () => {
    assert.equal(dragFile('run.command', 'x'), null)
    assert.equal(dragFile('pdf', 'x'), null)
    assert.equal(dragFile('a.pdf', { length: 1 }), null)
    assert.equal(dragFile('a.pdf', new Uint8Array(25_000_001)), null)
  })
})
