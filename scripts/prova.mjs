// Opens a copy of Fioca with made-up chats, next to the real app and without touching it.
// npm run prova -- [--porta 8795] [--dati <folder>] [--debug 9335] [--senza-build] [--senza-modello]
// porta: port · dati: data folder · debug: remote debugging port · senza-build: skip the build ·
// senza-modello: no model is reached
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const radice = fileURLToPath(new URL('..', import.meta.url))
const { values } = parseArgs({
  options: {
    porta: { type: 'string', default: '8795' },
    dati: { type: 'string' },
    debug: { type: 'string' },
    'senza-build': { type: 'boolean' },
    'senza-modello': { type: 'boolean' }
  }
})
if (values.porta === '8787') throw new Error('La 8787 è dell’app installata: scegli un’altra porta.')

const dati = values.dati ? resolve(values.dati) : mkdtempSync(join(tmpdir(), 'lume-prova-'))
mkdirSync(dati, { recursive: true })
const archivio = join(dati, 'dati.json')
// ! An address where nobody answers: with --senza-modello the copy cannot wake the model.
const SPENTO = 'http://127.0.0.1:9'

/**
 * A made-up chat, in the shape the app saves on disk.
 *
 * @param {string} id Id of the chat, also the prefix of its message ids.
 * @param {string} title Title in the sidebar.
 * @param {[string, string][]} turni Pairs of question and answer.
 * @param {number} minutiFa How many minutes ago it was written.
 * @returns {object} The chat.
 * @example chat('faro', 'Il faro', [['E di giorno?', 'Si riconosce dai colori.']], 5)
 */
function chat(id, title, turni, minutiFa) {
  const quando = Date.now() - minutiFa * 60_000
  const messages = []
  const transcript = []
  turni.forEach(([domanda, risposta], i) => {
    messages.push({ id: `${id}-d${i}`, role: 'user', content: domanda })
    messages.push({ id: `${id}-r${i}`, role: 'assistant', content: risposta })
    transcript.push({ role: 'user', content: domanda, ora: '09:00' }, { role: 'assistant', content: risposta })
  })
  return {
    id,
    title,
    mode: 'chat',
    model: 'gemma4:26b-a4b-it-qat',
    webSearch: false,
    createdAt: quando,
    updatedAt: quando,
    quadernoId: 'personale',
    messages,
    transcript
  }
}

if (!existsSync(archivio)) {
  const conversations = [
    chat('faro', 'Il faro', [
      ['Raccontami in breve come funziona un faro.', 'Un faro ha una lampada al centro di una lente che ne raccoglie la luce in un fascio.\n\n- La lente di Fresnel concentra la luce.\n- La rotazione dà il ritmo di lampeggi.\n- Ogni faro ha il suo ritmo, così le navi lo riconoscono.'],
      ['E di giorno?', 'Di giorno si riconosce dalla forma e dai colori della torre, che le carte nautiche descrivono.']
    ], 5),
    chat('codice', 'Un pezzo di codice', [
      ['Come si sommano i numeri di una lista in Python?', 'Con `sum`:\n\n```python\nnumeri = [3, 5, 8]\nprint(sum(numeri))\n```\n\n| lista | somma |\n| --- | --- |\n| 3, 5, 8 | 16 |\n\nDi più nella [documentazione](https://docs.python.org/3/library/functions.html#sum).']
    ], 60),
    { ...chat('piastrelle', 'Piastrelle del bagno', [['Quante piastrelle servono per 6 metri quadri?', 'Con piastrelle da 20 × 20 cm ne servono 150, più un 10% di scorta: 165.']], 90), quadernoId: 'casa' }
  ]
  // A sample project, to see the folders.
  const settings = {
    quaderni: [
      { id: 'personale', nome: 'Personale', nota: '' },
      { id: 'casa', nome: 'Casa', nota: 'Il bagno è di 6 metri quadri.', consegna: 'Rispondi in poche righe, con i prezzi in euro.' }
    ],
    quadernoId: 'personale',
    ...(values['senza-modello'] ? { ollamaUrl: SPENTO } : {})
  }
  writeFileSync(archivio, JSON.stringify({ settings, conversations, activeId: 'faro' }, null, 2))
}
// Data already there is not rewritten: if it talks to a real model, better to stop.
if (values['senza-modello'] && JSON.parse(readFileSync(archivio, 'utf8')).settings?.ollamaUrl !== SPENTO) {
  throw new Error('Quella cartella parla già con un modello: togli --dati o --senza-modello.')
}

// On Windows npm and npx are .cmd files: they are launched through the shell.
const shell = process.platform === 'win32'
/**
 * Runs a command from the root of the repository, showing its output. Throws if it fails.
 *
 * @param {string} comando Program to run.
 * @param {string[]} argomenti Its arguments.
 */
function esegui(comando, argomenti) {
  execFileSync(comando, argomenti, { cwd: radice, stdio: 'inherit', shell })
}
if (!values['senza-build']) {
  esegui('npm', ['run', 'build:web'])
  esegui('npm', ['run', 'build'])
}

console.log(`\nCopia di prova\n  dati:     ${dati}\n  browser:  http://127.0.0.1:${values.porta}\n`)
const argomenti = ['--no-install', 'electron', '.']
if (values.debug) argomenti.push(`--remote-debugging-port=${values.debug}`)
const app = spawn('npx', argomenti, {
  cwd: radice,
  stdio: 'inherit',
  shell,
  env: { ...process.env, LUME_DATI: dati, LUME_PORTA: values.porta }
})
// Closing this script closes the copy too.
for (const segnale of ['SIGINT', 'SIGTERM']) process.on(segnale, () => app.kill(segnale))
app.on('exit', (codice) => process.exit(codice ?? 0))
