// Checks how a repository's own instructions (`AGENTS.md` and the like) are found and cut before they
// are offered as its notes. Folders made in a temporary folder, never a real repository.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { fitNotes, readRepoInstructions } from '../src/main/coding/instructions'
import { REPO_INSTRUCTIONS_FILE_MAX, REPO_NOTES_MAX } from '../src/shared/limits'

const root = realpathSync(mkdtempSync(join(tmpdir(), 'lume-instructions-')))
after(() => rmSync(root, { recursive: true, force: true }))

/**
 * An empty folder standing for a repository.
 *
 * @param name - its folder name
 * @returns its path
 */
function folder(name: string): string {
  const path = join(root, name)
  mkdirSync(path, { recursive: true })
  return path
}

test('AGENTS.md wins over CLAUDE.md, and Copilot’s file is found too', () => {
  const both = folder('both')
  writeFileSync(join(both, 'CLAUDE.md'), 'claude rules\n')
  writeFileSync(join(both, 'AGENTS.md'), '# Rules\r\n\r\nUse tabs.\r\n')
  assert.deepEqual(readRepoInstructions(both), { file: 'AGENTS.md', text: '# Rules\n\nUse tabs.', cut: false })
  const copilot = folder('copilot')
  mkdirSync(join(copilot, '.github'))
  writeFileSync(join(copilot, '.github', 'copilot-instructions.md'), 'Be short.')
  assert.equal(readRepoInstructions(copilot)?.file, '.github/copilot-instructions.md')
})

test('nothing to offer: no file, an empty one, a folder, one too big', () => {
  assert.equal(readRepoInstructions(folder('none')), null)
  const empty = folder('empty')
  writeFileSync(join(empty, 'AGENTS.md'), '  \n\n')
  assert.equal(readRepoInstructions(empty), null)
  const dir = folder('dir')
  mkdirSync(join(dir, 'AGENTS.md'))
  assert.equal(readRepoInstructions(dir), null)
  const big = folder('big')
  writeFileSync(join(big, 'AGENTS.md'), 'x'.repeat(REPO_INSTRUCTIONS_FILE_MAX + 1))
  writeFileSync(join(big, 'CLAUDE.md'), 'small')
  assert.equal(readRepoInstructions(big)?.file, 'CLAUDE.md')
  assert.equal(readRepoInstructions(join(root, 'not-there')), null)
})

test('a link that leads out of the repository is not followed', () => {
  const outside = folder('outside')
  writeFileSync(join(outside, 'secret.md'), 'secret')
  const linked = folder('linked')
  symlinkSync(join(outside, 'secret.md'), join(linked, 'AGENTS.md'))
  assert.equal(readRepoInstructions(linked), null)
})

test('a long file is cut to the notes at a paragraph, and says so', () => {
  const paragraph = `${'word '.repeat(150).trim()}\n\n`
  const long = paragraph.repeat(Math.ceil((REPO_NOTES_MAX * 2) / paragraph.length))
  const fitted = fitNotes(long)
  assert.equal(fitted.cut, true)
  assert.ok(fitted.text.length <= REPO_NOTES_MAX)
  assert.ok(fitted.text.endsWith('word'))
  assert.ok(fitted.text.length > REPO_NOTES_MAX / 2)
  // No break in the second half: a plain cut.
  assert.equal(fitNotes('y'.repeat(REPO_NOTES_MAX + 10)).text.length, REPO_NOTES_MAX)
  assert.deepEqual(fitNotes('a\n\nb', 2), { text: 'a', cut: true })
})
