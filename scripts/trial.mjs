// Opens a copy of Fioca with made-up chats, next to the real app and without touching it.
// npm run prova -- [--porta 8795] [--dati <folder>] [--debug 9335] [--senza-build] [--senza-modello]
// porta: port · dati: data folder · debug: remote debugging port · senza-build: skip the build ·
// senza-modello: no model is reached
import { execFileSync, spawn } from 'node:child_process'
import { createDecipheriv, scryptSync } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const root = fileURLToPath(new URL('..', import.meta.url))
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

const dataDir = values.dati ? resolve(values.dati) : mkdtempSync(join(tmpdir(), 'lume-prova-'))
mkdirSync(dataDir, { recursive: true })
const dataFile = join(dataDir, 'dati.json')
// ! An address where nobody answers: with --senza-modello the copy cannot wake the model.
const UNREACHABLE = 'http://127.0.0.1:9'

/**
 * A made-up chat, in the shape the app saves on disk.
 *
 * @param {string} id Id of the chat, also the prefix of its message ids.
 * @param {string} title Title in the sidebar.
 * @param {[string, string][]} turns Pairs of question and answer.
 * @param {number} minutesAgo How many minutes ago it was written.
 * @returns {object} The chat.
 * @example chat('faro', 'Il faro', [['E di giorno?', 'Si riconosce dai colori.']], 5)
 */
function chat(id, title, turns, minutesAgo) {
  const time = Date.now() - minutesAgo * 60_000
  const messages = []
  const transcript = []
  turns.forEach(([question, answer], i) => {
    messages.push({ id: `${id}-d${i}`, role: 'user', content: question })
    messages.push({ id: `${id}-r${i}`, role: 'assistant', content: answer })
    transcript.push({ role: 'user', content: question, ora: '09:00' }, { role: 'assistant', content: answer })
  })
  return {
    id,
    title,
    mode: 'chat',
    model: 'gemma4:26b-a4b-it-qat',
    webSearch: false,
    createdAt: time,
    updatedAt: time,
    quadernoId: 'personale',
    messages,
    transcript
  }
}

if (!existsSync(dataFile)) {
  const conversations = [
    chat(
      'faro',
      'Il faro',
      [
        [
          'Raccontami in breve come funziona un faro.',
          'Un faro ha una lampada al centro di una lente che ne raccoglie la luce in un fascio.\n\n- La lente di Fresnel concentra la luce.\n- La rotazione dà il ritmo di lampeggi.\n- Ogni faro ha il suo ritmo, così le navi lo riconoscono.'
        ],
        [
          'E di giorno?',
          'Di giorno si riconosce dalla forma e dai colori della torre, che le carte nautiche descrivono.'
        ]
      ],
      5
    ),
    chat(
      'codice',
      'Un pezzo di codice',
      [
        [
          'Come si sommano i numeri di una lista in Python?',
          'Con `sum`:\n\n```python\nnumeri = [3, 5, 8]\nprint(sum(numeri))\n```\n\n| lista | somma |\n| --- | --- |\n| 3, 5, 8 | 16 |\n\nDi più nella [documentazione](https://docs.python.org/3/library/functions.html#sum).'
        ]
      ],
      60
    ),
    {
      ...chat(
        'piastrelle',
        'Piastrelle del bagno',
        [
          [
            'Quante piastrelle servono per 6 metri quadri?',
            'Con piastrelle da 20 × 20 cm ne servono 150, più un 10% di scorta: 165.'
          ]
        ],
        90
      ),
      quadernoId: 'casa'
    }
  ]
  // A sample project, to see the folders.
  const settings = {
    quaderni: [
      { id: 'personale', nome: 'Personale', nota: '' },
      {
        id: 'casa',
        nome: 'Casa',
        nota: 'Il bagno è di 6 metri quadri.',
        consegna: 'Rispondi in poche righe, con i prezzi in euro.'
      }
    ],
    quadernoId: 'personale',
    ...(values['senza-modello'] ? { ollamaUrl: UNREACHABLE } : {})
  }
  writeFileSync(dataFile, JSON.stringify({ settings, conversations, activeId: 'faro' }, null, 2))
}
/**
 * The data of a test folder, opened if encrypted with the fake key of a test copy (`chiave.bin` in «prova»
 * mode). Same format as `src/main/storage/sealing.ts`.
 *
 * @returns the parsed state, or null when it is encrypted with a key this folder does not hold
 */
function readTrialData() {
  const raw = JSON.parse(readFileSync(dataFile, 'utf8'))
  if (raw.cifrato !== 'fioca-aes-256-gcm') return raw
  try {
    const saved = JSON.parse(readFileSync(join(dataDir, 'chiave.bin'), 'utf8'))
    if (saved.modo !== 'prova') return null
    const salt = Buffer.from('fioca-frase-1')
    const key = scryptSync(Buffer.from(saved.seme, 'base64'), salt, 32, { N: 1 << 14, r: 8, p: 1, maxmem: 64 << 20 })
    const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(raw.nonce, 'base64'))
    decipher.setAAD(Buffer.from('fioca-dati-v2'))
    decipher.setAuthTag(Buffer.from(raw.tag, 'base64'))
    return JSON.parse(Buffer.concat([decipher.update(Buffer.from(raw.dati, 'base64')), decipher.final()]).toString())
  } catch {
    return null
  }
}

// Data already there is not rewritten: if it talks to a real model, better to stop.
const existing = values['senza-modello'] ? readTrialData() : undefined
if (existing === null) {
  // * Locked chats: the window shows only the page of the phrase, which reaches no model.
  console.log('Le chat di quella cartella sono cifrate con un’altra chiave: si apre la pagina della frase.')
} else if (existing && existing.settings?.ollamaUrl !== UNREACHABLE) {
  throw new Error('Quella cartella parla già con un modello: togli --dati o --senza-modello.')
}

// On Windows npm and npx are .cmd files: they are launched through the shell.
const shell = process.platform === 'win32'
/**
 * Runs a command from the root of the repository, showing its output. Throws if it fails.
 *
 * @param {string} command Program to run.
 * @param {string[]} args Its arguments.
 */
function run(command, args) {
  execFileSync(command, args, { cwd: root, stdio: 'inherit', shell })
}
if (!values['senza-build']) {
  run('npm', ['run', 'build:web'])
  run('npm', ['run', 'build'])
}

console.log(`\nCopia di prova\n  dati:     ${dataDir}\n  browser:  http://127.0.0.1:${values.porta}\n`)
const args = ['--no-install', 'electron', '.']
if (values.debug) args.push(`--remote-debugging-port=${values.debug}`)
const app = spawn('npx', args, {
  cwd: root,
  stdio: 'inherit',
  shell,
  env: { ...process.env, LUME_DATI: dataDir, LUME_PORTA: values.porta }
})
// Closing this script closes the copy too.
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => app.kill(signal))
app.on('exit', (code) => process.exit(code ?? 0))
