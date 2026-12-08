// Checks reading the files of the computer written in a message (`main/computerFiles.ts`):
// how paths are recognised, and that nothing is read without permission.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { pathToFileURL } from 'node:url'
import { dialog, type BrowserWindow } from 'electron'
import { inspectPaths } from '../src/main/computerFiles'
import { loadStore, updateSettings } from '../src/main/store'
import { pathsInText } from '../src/shared/typedPaths'

loadStore()
// ! Before the permission Ollama is asked whether the model is remote: here nobody must answer.
updateSettings({ ollamaUrl: 'http://127.0.0.1:9' })

// A temporary folder with a text file, a hidden file and a binary one.
const folder = realpathSync(mkdtempSync(join(tmpdir(), 'lume-file-')))
mkdirSync(join(folder, 'La mia cartella'))
writeFileSync(join(folder, 'La mia cartella', 'nota spese.txt'), 'pane 3 euro')
writeFileSync(join(folder, 'La mia cartella', '.segreto'), 'x')
writeFileSync(join(folder, 'programma.bin'), Buffer.from([1, 0, 2]))
writeFileSync(join(folder, 'conti.xlsx'), Buffer.from([80, 75, 0, 3]))
const note = join(folder, 'La mia cartella', 'nota spese.txt')
after(() => rmSync(folder, { recursive: true, force: true }))

/** The fake permission box: what gets pressed is decided beforehand. */
let pressed = 0
let questions: { message: string; detail?: string }[] = []
Object.assign(dialog, {
  showMessageBox: async (_window: unknown, options: { message: string; detail?: string }) => {
    questions.push(options)
    return { response: pressed }
  }
})
const browserWindow = {} as BrowserWindow
/** Checks a message for paths, with these documents already attached. */
const inspect = (text: string, documents: string[] = []) => {
  questions = []
  return inspectPaths(browserWindow, text, { documenti: documents, foto: false })
}
/** Like `inspect`, expects the files to be read and returns pairs of name and content. */
const readFiles = async (text: string) => {
  const outcome = await inspect(text)
  assert.equal(outcome.esito, 'letti', text)
  return outcome.esito === 'letti' ? outcome.elementi.map((e) => [e.nome, Buffer.from(e.dati).toString()]) : []
}

test('recognises a path with spaces, in quotes, as a link or from the terminal', async () => {
  pressed = 0
  const expected = [['nota spese.txt', 'pane 3 euro']]
  for (const text of [
    note,
    `riassumi ${note} per favore`,
    `guarda "${note}".`,
    `ecco il file: ${pathToFileURL(note).href}`,
    process.platform === 'win32' ? note : note.replace(/ /g, '\\ ')
  ]) {
    assert.deepEqual(await readFiles(text), expected, text)
  }
})

test('does not take a site, a sentence or a network folder for a file', async () => {
  for (const text of [
    'leggi https://example.com/a/b',
    'pane e/o latte',
    'quanto fa 10 / 2?',
    '\\\\server\\cartella',
    '//server/cartella'
  ]) {
    assert.equal((await inspect(text)).esito, 'niente', text)
    assert.equal(questions.length, 0, text)
  }
  assert.deepEqual(pathsInText('file e //commento'), [])
})

test('Word and Excel are handed over as they are, for the page to read', async () => {
  pressed = 0
  const outcome = await inspect(join(folder, 'conti.xlsx'))
  assert.equal(outcome.esito, 'letti')
  if (outcome.esito !== 'letti') return
  assert.deepEqual([...outcome.elementi[0].dati], [80, 75, 0, 3])
  assert.match(outcome.elementi[0].mime, /spreadsheetml/)
})

test('without permission it reads nothing', async () => {
  pressed = 1
  assert.deepEqual(await inspect(note), { esito: 'niente' })
  assert.equal(questions.length, 1)
  assert.ok(questions[0].detail?.includes(note))
  pressed = 2
  assert.deepEqual(await inspect(note), { esito: 'annulla' })
  // Already attached: it is not asked again.
  assert.deepEqual(await inspect(note, ['nota spese.txt']), { esito: 'niente' })
  assert.equal(questions.length, 0)
})

test('of a folder it shows the names, not the hidden files', async () => {
  pressed = 0
  const [[name, text]] = await readFiles(`cosa c’è in ${join(folder, 'La mia cartella')} ?`)
  assert.equal(name, 'Elenco di La mia cartella.txt')
  assert.match(text, /nota spese\.txt \(1 KB\)/)
  assert.doesNotMatch(text, /segreto|pane 3 euro/)
})

test('a file it cannot read says so', async () => {
  pressed = 0
  const outcome = await inspect(join(folder, 'programma.bin'))
  assert.equal(outcome.esito, 'errore')
})
