// Checks reading the files of the computer written in a message (`main/fileDelComputer.ts`):
// how paths are recognised, and that nothing is read without permission.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { pathToFileURL } from 'node:url'
import { dialog, type BrowserWindow } from 'electron'
import { guardaPercorsi } from '../src/main/fileDelComputer'
import { loadStore, updateSettings } from '../src/main/store'
import { percorsiNelTesto } from '../src/shared/fileScritti'

loadStore()
// ! Before the permission Ollama is asked whether the model is remote: here nobody must answer.
updateSettings({ ollamaUrl: 'http://127.0.0.1:9' })

// A temporary folder with a text file, a hidden file and a binary one.
const cartella = realpathSync(mkdtempSync(join(tmpdir(), 'lume-file-')))
mkdirSync(join(cartella, 'La mia cartella'))
writeFileSync(join(cartella, 'La mia cartella', 'nota spese.txt'), 'pane 3 euro')
writeFileSync(join(cartella, 'La mia cartella', '.segreto'), 'x')
writeFileSync(join(cartella, 'programma.bin'), Buffer.from([1, 0, 2]))
const nota = join(cartella, 'La mia cartella', 'nota spese.txt')
after(() => rmSync(cartella, { recursive: true, force: true }))

/** The fake permission box: what gets pressed is decided beforehand. */
let premuto = 0
let domande: { message: string; detail?: string }[] = []
Object.assign(dialog, {
  showMessageBox: async (_finestra: unknown, opzioni: { message: string; detail?: string }) => {
    domande.push(opzioni)
    return { response: premuto }
  }
})
const finestra = {} as BrowserWindow
/** Checks a message for paths, with these documents already attached. */
const guarda = (testo: string, documenti: string[] = []) => {
  domande = []
  return guardaPercorsi(finestra, testo, { documenti, foto: false })
}
/** Like `guarda`, expects the files to be read and returns pairs of name and content. */
const letto = async (testo: string) => {
  const esito = await guarda(testo)
  assert.equal(esito.esito, 'letti', testo)
  return esito.esito === 'letti' ? esito.elementi.map((e) => [e.nome, Buffer.from(e.dati).toString()]) : []
}

test('riconosce un percorso con gli spazi, tra virgolette, come collegamento o dal terminale', async () => {
  premuto = 0
  const atteso = [['nota spese.txt', 'pane 3 euro']]
  for (const testo of [
    nota,
    `riassumi ${nota} per favore`,
    `guarda "${nota}".`,
    `ecco il file: ${pathToFileURL(nota).href}`,
    process.platform === 'win32' ? nota : nota.replace(/ /g, '\\ ')
  ]) {
    assert.deepEqual(await letto(testo), atteso, testo)
  }
})

test('non scambia per file un sito, una frase o una cartella di rete', async () => {
  for (const testo of ['leggi https://example.com/a/b', 'pane e/o latte', 'quanto fa 10 / 2?', '\\\\server\\cartella', '//server/cartella']) {
    assert.equal((await guarda(testo)).esito, 'niente', testo)
    assert.equal(domande.length, 0, testo)
  }
  assert.deepEqual(percorsiNelTesto('file e //commento'), [])
})

test('senza permesso non legge niente', async () => {
  premuto = 1
  assert.deepEqual(await guarda(nota), { esito: 'niente' })
  assert.equal(domande.length, 1)
  assert.ok(domande[0].detail?.includes(nota))
  premuto = 2
  assert.deepEqual(await guarda(nota), { esito: 'annulla' })
  // Already attached: it is not asked again.
  assert.deepEqual(await guarda(nota, ['nota spese.txt']), { esito: 'niente' })
  assert.equal(domande.length, 0)
})

test('di una cartella mostra i nomi, non i file nascosti', async () => {
  premuto = 0
  const [[nome, testo]] = await letto(`cosa c’è in ${join(cartella, 'La mia cartella')} ?`)
  assert.equal(nome, 'Elenco di La mia cartella.txt')
  assert.match(testo, /nota spese\.txt \(1 KB\)/)
  assert.doesNotMatch(testo, /segreto|pane 3 euro/)
})

test('un file che non sa leggere lo dice', async () => {
  premuto = 0
  const esito = await guarda(join(cartella, 'programma.bin'))
  assert.equal(esito.esito, 'errore')
})
