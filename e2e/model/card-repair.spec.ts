// Twenty requests for cards with the real model: how many are read at once, how many are asked again with the
// schema, what that costs, and whether the next message of the chat is read all over again.
import { createServer, request as forward } from 'node:http'
import { brokenCard } from '../../src/shared/cardRepair'
import { expect, test } from '../app'
import { ask, newChat, realSettings } from './real'

const PORT = 11501
const ASKS = [
  'Fammi un grafico a barre: gennaio 120, febbraio 95, marzo 140',
  'Fammi un grafico a torta: affitto 600, spesa 250, bollette 130, svago 90',
  'Disegna un grafico a linee delle temperature: lun 3, mar 5, mer 8, gio 6, ven 9',
  'Segna queste spese: ieri benzina 50, oggi pane 3,20 e farmacia 12',
  'Metti in tabella le spese: luce 80, gas 62,50, internet 27,90',
  'Spese della gita: treno 36, museo 18, pranzo 41',
  'Salvami il contatto: Anna Verdi, Tende Srl, 333 1234567, anna@tendeverdi.it',
  'Salva questo numero: idraulico Mario Neri 347 7654321',
  'Aggiungi in rubrica: Studio Rossi, segreteria@studiorossi.it, via Roma 12 Milano',
  'Scrivi una mail a info@palestra.it per disdire l’abbonamento dal mese prossimo',
  'Scrivi una mail al mio capo per chiedere due giorni di ferie a marzo',
  'La ricetta del pesto per 4 persone',
  'Una ricetta veloce con uova e zucchine per 2',
  'La ricetta dei pancake',
  'Fammi tre diapositive sul risparmio di acqua in casa',
  'Prepara una presentazione di quattro diapositive sulle api',
  'Scrivi una lettera al condominio per segnalare una perdita in cantina',
  'Scrivi una lettera di disdetta al fornitore del gas',
  'Fammi il menu della settimana per due persone, solo le cene da lunedì a mercoledì',
  'Confronta questi preventivi: Bianchi 1200 euro più IVA al 22%, Gialli 1450 euro IVA compresa, per imbiancare'
]

type Call = { repair: boolean; ms: number; read: number; readMs: number }

/** A way through to Ollama that notes what each request took. @param calls where it is written */
function proxy(calls: Call[]) {
  return createServer((incoming, outgoing) => {
    const parts: Buffer[] = []
    incoming.on('data', (part) => parts.push(part))
    incoming.on('end', () => {
      const body = Buffer.concat(parts)
      const chat = incoming.url === '/api/chat'
      // Titles and suggestions follow a schema too: only the words of `cardPrompt` tell this request apart.
      const repair = chat && body.includes('Ricevi i dati di una scheda')
      const started = Date.now()
      const onward = forward(
        { host: '127.0.0.1', port: 11434, path: incoming.url, method: incoming.method, headers: incoming.headers },
        (answer) => {
          let tail = ''
          outgoing.writeHead(answer.statusCode ?? 502, answer.headers)
          answer.on('data', (part) => {
            tail = (tail + part).slice(-4000)
            outgoing.write(part)
          })
          answer.on('end', () => {
            outgoing.end()
            const last = tail.trim().split('\n').at(-1) ?? ''
            const done = chat && last.startsWith('{') ? JSON.parse(last) : null
            if (done)
              calls.push({
                repair,
                ms: Date.now() - started,
                read: done.prompt_eval_count ?? 0,
                readMs: (done.prompt_eval_duration ?? 0) / 1e6
              })
          })
        }
      )
      incoming.on('aborted', () => onward.destroy())
      onward.end(body)
    })
  })
}

test.use({ extra: { settings: { ...realSettings(), ollamaUrl: `http://127.0.0.1:${PORT}` } } })

test('82: cards are read at once, and asking again costs little', async ({ fioca }) => {
  test.setTimeout(3_600_000)
  const { window } = fioca
  const calls: Call[] = []
  const server = proxy(calls).listen(PORT, '127.0.0.1')
  let good = 0
  for (const [index, text] of ASKS.entries()) {
    await newChat(window)
    const before = calls.length
    const answer = await ask(window, text)
    const repair = calls.slice(before).find((call) => call.repair)
    const broken = brokenCard(answer.content)
    const card = /^```[a-z]+/m.test(answer.content)
    if (card && !broken) good++
    console.log(
      `CARD ${index + 1} ${card ? (broken ? 'BROKEN' : 'ok') : 'NO CARD'} ${repair ? `asked again, ${repair.ms} ms` : ''}`
    )
    if (!repair) continue
    // The message after a second request: how much of the chat Ollama had to read again.
    const at = calls.length
    await ask(window, 'Grazie, va bene così.')
    console.log(`NEXT ${JSON.stringify(calls.slice(at))}`)
  }
  console.log(`CARDS ${good}/${ASKS.length}`)
  server.close()
  expect(good).toBeGreaterThanOrEqual(19)
})
