// Moving files and putting them back (`main/tidyMoves.ts`), in made-up folders only: nothing written over, nothing lost,
// also when the program is killed in the middle.
import assert from 'node:assert/strict'
import { fork } from 'node:child_process'
import {
  existsSync,
  linkSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync
} from 'node:fs'
import { link, unlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  forgetJournal,
  freeFile,
  moveOne,
  pendingMoves,
  planMove,
  readJournal,
  TwiceError,
  undoMoves,
  writeJournal,
  type MoveSteps
} from '../src/main/tidyMoves'

let root = ''
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'fioca-tidy-'))
  mkdirSync(join(root, 'in'))
  mkdirSync(join(root, 'out'))
})
afterEach(async () => {
  await forgetJournal()
  rmSync(root, { recursive: true, force: true })
})

/** Writes a file and plans its move. */
function planned(name: string, words: string, to = name) {
  writeFileSync(join(root, 'in', name), words)
  return planMove(join(root, 'in', name), join(root, 'out', to))!
}
/** Every file under the root, with what is in it. */
const everything = () =>
  (readdirSync(root, { recursive: true, withFileTypes: true }) as import('node:fs').Dirent[])
    .filter((entry) => entry.isFile())
    .map((entry) => readFileSync(join(entry.parentPath, entry.name), 'utf8'))
    .sort()
/** A disk without links, as an exFAT stick is, or as another disk answers. */
const noLinks: MoveSteps = {
  unlink,
  link: () => Promise.reject(Object.assign(new Error('no'), { code: 'EXDEV' }))
}

for (const [disk, steps] of [
  ['the same disk', undefined],
  ['another disk', noLinks]
] as const) {
  test(`on ${disk} a file moves with its bytes and its day, and comes back`, async () => {
    const move = planned('a.pdf', 'uno', 'Bolletta.pdf')
    const day = statSync(move.from).mtimeMs
    writeJournal({ at: 1, folders: [join(root, 'out')], moves: [move] })
    await moveOne(move, steps)
    assert.equal(existsSync(move.from), false)
    assert.equal(readFileSync(move.to, 'utf8'), 'uno')
    assert.ok(Math.abs(statSync(move.to).mtimeMs - day) < 2)
    assert.deepEqual(readdirSync(join(root, 'out')), ['Bolletta.pdf'])
    assert.deepEqual(await undoMoves(readJournal()!, steps), { back: 1, changed: 0, missing: 0, failed: 0 })
    assert.equal(readFileSync(move.from, 'utf8'), 'uno')
    // The folder made for it goes too, and there is nothing left to undo.
    assert.equal(existsSync(join(root, 'out')), false)
    assert.equal(readJournal(), null)
  })

  test(`on ${disk} a name already taken stops the move, and both files stay`, async () => {
    const move = planned('a.pdf', 'mio')
    writeFileSync(move.to, 'altro')
    await assert.rejects(moveOne(move, steps))
    assert.deepEqual(everything(), ['altro', 'mio'])
  })
}

test('what was changed after the move, or taken away, is left alone', async () => {
  const [one, two, three] = [planned('a', 'uno'), planned('b', 'due'), planned('c', 'tre')]
  for (const move of [one, two, three]) await moveOne(move)
  writeFileSync(`${one.to}.new`, 'uno cambiato')
  rmSync(one.to)
  writeFileSync(one.to, 'uno cambiato')
  rmSync(two.to)
  assert.deepEqual(await undoMoves({ at: 1, folders: [], moves: [one, two, three] }), {
    back: 1,
    changed: 1,
    missing: 1,
    failed: 0
  })
  assert.equal(readFileSync(one.to, 'utf8'), 'uno cambiato')
  assert.equal(readFileSync(three.from, 'utf8'), 'tre')
})

test('a file written over in place after the move is changed too, whatever its number on the disk', async () => {
  const move = planned('a.txt', 'uno')
  await moveOne(move)
  writeFileSync(move.to, 'uno, e poi altro')
  assert.equal((await undoMoves({ at: 1, folders: [], moves: [move] })).changed, 1)
  assert.equal(readFileSync(move.to, 'utf8'), 'uno, e poi altro')
})

test('a new file with the old name is not written over: the one that comes back gets a number', async () => {
  const move = planned('a.pdf', 'vecchio')
  await moveOne(move)
  writeFileSync(move.from, 'nuovo')
  await undoMoves({ at: 1, folders: [], moves: [move] })
  assert.equal(readFileSync(move.from, 'utf8'), 'nuovo')
  assert.equal(readFileSync(join(root, 'in', 'a (2).pdf'), 'utf8'), 'vecchio')
})

test('stopped halfway, a file with both names or with a copy ends with one, the old one', async () => {
  const [both, copied, reserved] = [planned('a', 'uno'), planned('b', 'due'), planned('c', 'tre')]
  linkSync(both.from, both.to)
  // Another disk: the copy was finished, the old one not yet removed.
  writeFileSync(copied.to, 'due')
  const { atime, mtime } = statSync(copied.from)
  ;(await import('node:fs')).utimesSync(copied.to, atime, mtime)
  // A disk without links: the name was kept by an empty file, and the copy still had its own.
  writeFileSync(reserved.to, '')
  writeFileSync(reserved.part, 'tr')
  const moves = [both, copied, reserved]
  assert.deepEqual(await undoMoves({ at: 1, folders: [], moves }), { back: 0, changed: 0, missing: 0, failed: 0 })
  assert.deepEqual(readdirSync(join(root, 'out')), [])
  assert.deepEqual(everything(), ['due', 'tre', 'uno'])
})

test('somebody else’s file at the new name is never touched by an undo', async () => {
  const move = planned('a.pdf', 'mio')
  writeFileSync(move.to, 'di un altro')
  await undoMoves({ at: 1, folders: [], moves: [move] })
  assert.deepEqual(everything(), ['di un altro', 'mio'])
  // Not even an empty one.
  writeFileSync(move.to, '')
  await undoMoves({ at: 1, folders: [], moves: [move] })
  assert.deepEqual(everything(), ['', 'mio'])
})

test('a file is given a free name, also among those about to be used', () => {
  writeFileSync(join(root, 'in', 'a.pdf'), '')
  const path = join(root, 'in', 'a.pdf')
  assert.equal(freeFile(path), join(root, 'in', 'a (2).pdf'))
  assert.equal(
    freeFile(path, (one) => one.endsWith('(2).pdf')),
    join(root, 'in', 'a (3).pdf')
  )
  assert.equal(planMove(join(root, 'in'), path), null)
})

for (const [disk, first] of [
  ['the same disk', link],
  ['another disk', noLinks.link]
] as const) {
  const busy = () => Promise.reject(Object.assign(new Error('busy'), { code: 'EBUSY' }))

  test(`on ${disk} a file that cannot lose its old name stays there alone`, async () => {
    const move = planned('a.pdf', 'uno')
    // Only the old name is held: the new one can be taken away again.
    const steps: MoveSteps = {
      link: first,
      unlink: (path) => (path === move.from ? busy() : unlink(path))
    }
    await assert.rejects(moveOne(move, steps), { code: 'EBUSY' })
    assert.deepEqual(readdirSync(join(root, 'out')), [])
    assert.deepEqual(everything(), ['uno'])
  })

  test(`on ${disk} a file held at both names is said to be in two places, and undo puts it right later`, async () => {
    const move = planned('a.pdf', 'uno')
    await assert.rejects(moveOne(move, { link: first, unlink: busy }), TwiceError)
    assert.deepEqual(everything(), ['uno', 'uno'])
    const journal = { at: 1, folders: [], moves: [move] }
    // It is what another tidying must not forget.
    assert.equal(pendingMoves(journal).length, 1)
    await undoMoves(journal)
    assert.deepEqual(readdirSync(join(root, 'out')), [])
    assert.deepEqual(everything(), ['uno'])
    assert.equal(pendingMoves(journal).length, 0)
  })
}

test('a folder turned into a link to the first one does not make undo take the only copy', async () => {
  const move = planned('a.pdf', 'uno')
  rmSync(join(root, 'out'), { recursive: true })
  symlinkSync(join(root, 'in'), join(root, 'out'), 'junction')
  await undoMoves({ at: 1, folders: [], moves: [move] })
  assert.equal(readFileSync(move.from, 'utf8'), 'uno')
  // Also when the file really has a second name somewhere else.
  linkSync(move.from, join(root, 'altrove.pdf'))
  await undoMoves({ at: 1, folders: [], moves: [move] })
  assert.equal(readFileSync(move.from, 'utf8'), 'uno')
})

/** Moves forty files in a process of its own, and kills it after a while. */
function killedAfter(milliseconds: number, folder: string, slow: boolean): Promise<void> {
  return new Promise((resolve) => {
    const child = fork(fileURLToPath(new URL('./tidyVictim.ts', import.meta.url)), [folder, slow ? 'copy' : 'link'], {
      execArgv: ['--import', new URL('./resolve.mjs', import.meta.url).href],
      stdio: 'ignore'
    })
    child.once('message', () => setTimeout(() => child.kill('SIGKILL'), milliseconds))
    child.once('exit', () => resolve())
  })
}

test(
  'killed in the middle, not one of forty files is lost, and undo puts all of them back',
  { timeout: 60_000 },
  async () => {
    const words = Array.from({ length: 40 }, (_, index) => `file ${index} `.repeat(4000))
    // Later kills find it further on; both kinds of disk.
    const rounds = [0, 2, 5, 9, 14].flatMap((wait) => [false, true].map((slow) => ({ wait, slow })))
    let halfway = 0
    for (const { wait, slow } of rounds) {
      const folder = mkdtempSync(join(root, 'round-'))
      mkdirSync(join(folder, 'in'))
      words.forEach((text, index) => writeFileSync(join(folder, 'in', `${index}.txt`), text))
      await killedAfter(wait, folder, slow)
      const names = readdirSync(join(folder, 'in'))
      if (names.length > 0 && names.length < 40) halfway += 1
      const journal = JSON.parse(readFileSync(join(folder, 'journal.json'), 'utf8'))
      // Every file is there, whole, at one name or the other.
      for (const [index, text] of words.entries()) {
        const { from, to } = journal.moves[index]
        const whole = [from, to].some((path: string) => existsSync(path) && readFileSync(path, 'utf8') === text)
        assert.ok(whole, `file ${index} after ${wait} ms`)
      }
      await undoMoves(journal)
      assert.deepEqual(readdirSync(join(folder, 'in')).sort(), words.map((_, index) => `${index}.txt`).sort())
      words.forEach((text, index) => assert.equal(readFileSync(join(folder, 'in', `${index}.txt`), 'utf8'), text))
      assert.equal(existsSync(join(folder, 'out')), false, `${wait} ms ${slow}: ${readdirSync(folder).join()}`)
    }
    assert.ok(halfway > 0, 'no round was stopped in the middle')
  }
)
