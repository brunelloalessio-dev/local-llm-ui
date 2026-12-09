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
import { makeDocx } from './officeFiles'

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

/**
 * A one-page PDF whose only text is this word. Parentheses would break the content stream.
 *
 * @param word The word, without spaces or parentheses.
 * @returns The file.
 */
function miniPdf(word: string): Buffer {
  const stream = `BT /F1 18 Tf 40 100 Td (${word}) Tj ET`
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>`,
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
  ]
  let body = '%PDF-1.4\n'
  const offsets = [0]
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(body))
    body += `${index + 1} 0 obj\n${object}\nendobj\n`
  })
  const start = Buffer.byteLength(body)
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (let index = 1; index <= objects.length; index += 1) {
    body += `${String(offsets[index]).padStart(10, '0')} 00000 n \n`
  }
  body += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`
  return Buffer.from(body)
}

test('of a folder it reads this level, and leaves hidden files and subfolders as names', async () => {
  pressed = 0
  const inside = join(folder, 'La mia cartella')
  mkdirSync(join(inside, 'sotto'))
  writeFileSync(join(inside, 'sotto', 'annidata.txt'), 'non uscire')
  writeFileSync(join(inside, 'dati.bin'), Buffer.from([1, 0, 2]))
  writeFileSync(join(inside, 'pagina.pdf'), miniPdf('Cartellapdf'))
  writeFileSync(join(inside, 'nota.docx'), makeDocx('<w:p><w:r><w:t>Olio nella cartella.</w:t></w:r></w:p>'))
  const [[name, text]] = await readFiles(`cosa c’è in ${inside} ?`)
  assert.equal(name, 'Elenco di La mia cartella.txt')
  assert.match(text, /nota spese\.txt \(1 KB\)/)
  assert.match(text, /pane 3 euro/)
  assert.match(text, /Olio nella cartella/)
  assert.match(text, /Cartellapdf/)
  assert.match(text, /sotto[/\\]/)
  assert.match(text, /dati\.bin/)
  assert.match(text, /Le sottocartelle sono solo nomi/)
  assert.doesNotMatch(text, /segreto|non uscire/)
  assert.match(questions[0]?.detail ?? '', /legge i file di questo livello/)
})

test('a folder stops at the file count and at the character count', async () => {
  pressed = 0
  const many = join(folder, 'tanti')
  mkdirSync(many)
  for (let index = 1; index <= 21; index += 1) {
    writeFileSync(join(many, `n${String(index).padStart(2, '0')}.txt`), `voce ${index}`)
  }
  const [[, listed]] = await readFiles(many)
  assert.match(listed, /voce 20/)
  assert.doesNotMatch(listed, /voce 21/)
  assert.match(listed, /Altri 1 file non sono stati letti/)

  const longFolder = join(folder, 'lunga')
  mkdirSync(longFolder)
  writeFileSync(join(longFolder, 'a-prima.txt'), 'primavoce')
  writeFileSync(join(longFolder, 'm-lungo.txt'), 'a'.repeat(200_000))
  writeFileSync(join(longFolder, 'z-dopo.txt'), 'nondeve')
  const [[, cut]] = await readFiles(longFolder)
  assert.match(cut, /primavoce/)
  assert.match(cut, /«m-lungo.txt» è stato accorciato/)
  assert.doesNotMatch(cut, /nondeve/)
  assert.ok(cut.length < 200_000)
})

test('a message opens its documents and one photo, and no more paths', async () => {
  pressed = 0
  const paths = []
  for (let index = 1; index <= 6; index += 1) {
    const path = join(folder, `insieme-${index}.txt`)
    writeFileSync(path, `insieme ${index}`)
    paths.push(path)
  }
  const outcome = await inspect(paths.join('\n'))
  assert.equal(outcome.esito, 'letti')
  if (outcome.esito !== 'letti') return
  assert.deepEqual(
    outcome.elementi.map((item) => item.nome),
    ['insieme-1.txt', 'insieme-2.txt', 'insieme-3.txt', 'insieme-4.txt', 'insieme-5.txt']
  )
})

test('a file it cannot read says so', async () => {
  pressed = 0
  const outcome = await inspect(join(folder, 'programma.bin'))
  assert.equal(outcome.esito, 'errore')
})

test('an automation reads only the files of the folder that are newer than the last run', async () => {
  const { utimesSync } = await import('node:fs')
  const { newFilesReport } = await import('../src/main/folderRead')
  const watched = realpathSync(mkdtempSync(join(tmpdir(), 'lume-watch-')))
  writeFileSync(join(watched, 'vecchio.txt'), 'file vecchio')
  utimesSync(join(watched, 'vecchio.txt'), new Date(2020, 0, 1), new Date(2020, 0, 1))
  assert.equal(await newFilesReport(watched, Date.now() - 60_000), null)
  writeFileSync(join(watched, 'nuovo.txt'), 'file nuovo di oggi')
  mkdirSync(join(watched, 'sotto'))
  const report = (await newFilesReport(watched, Date.now() - 60_000))?.text ?? ''
  assert.match(report, /file nuovo di oggi/)
  assert.doesNotMatch(report, /file vecchio|\bsotto\//)
  await assert.rejects(newFilesReport(join(watched, 'non-esiste'), 0))
  rmSync(watched, { recursive: true, force: true })
})
