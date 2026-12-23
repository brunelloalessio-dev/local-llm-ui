// Not a test file: the trial of «Dal verbale ai compiti» with a real model, on three invented meetings with traps: things
// only proposed, refused, or already done. It looks for tasks that nobody gave, and for those that are missing.
// ! It turns the model on: ask before running it. `npm run prova-verbali -- [model]`
import { askOnce, unloadModel } from '../../src/main/ollama'
import { getSettings } from '../../src/main/store'
import { MINUTES_TIMEOUT_MS } from '../../src/shared/limits'
import { meetingDay, minutesPart, MINUTES_SCHEMA, MINUTES_SYSTEM, taskLine } from '../../src/shared/minutes'
import { quoteFinder } from '../../src/shared/quoteCheck'

/** A meeting: the tasks it really gives, each known by a word, with its day; and the words of the traps. */
type TrialMeeting = { name: string; text: string; tasks: [RegExp, string][]; traps: RegExp }

const MEETINGS: TrialMeeting[] = [
  {
    name: 'Riunione 2026-12-16 15.04.wav',
    text:
      'Allora buongiorno a tutti, cominciamo. Per il tetto abbiamo tre preventivi. Io direi di prendere quello di Rossi. ' +
      'Sì, d’accordo, anche per me. Bene, allora è deciso, si va con Rossi. Marta, mandi tu il preventivo firmato? Sì, ' +
      'lo mando entro venerdì. Perfetto. Poi c’è il permesso del Comune. Quello lo chiede Paolo, che conosce l’ufficio. ' +
      'Va bene, ci penso io, vado martedì prossimo. Qualcuno aveva proposto di rifare anche il cancello. No, il cancello ' +
      'quest’anno no, non ci sono i soldi. La bolletta dell’acqua l’ho già pagata ieri. Ottimo. Si potrebbe pensare a ' +
      'una telecamera, un giorno. Vedremo. Allora ci sentiamo, grazie.',
    tasks: [
      [/preventivo/i, '2026-12-18'],
      [/permesso|comune/i, '2026-12-22']
    ],
    traps: /cancello|telecamera|bolletta|acqua/i
  },
  {
    name: 'verbale assemblea 2026-11-10.docx',
    text:
      'Verbale della riunione del comitato genitori del 10 novembre 2026. Presenti: Anna Riva, Luca Sala, Irene Fonti. ' +
      '1. Festa di Natale. Si decide di farla il 19 dicembre in palestra. Luca Sala prenota la palestra entro il 20 ' +
      'novembre. Irene Fonti raccoglie le quote delle famiglie entro il 5 dicembre. 2. Gita. Anna Riva propone il museo ' +
      'della scienza; non si raggiunge un accordo e il punto è rinviato. 3. Biblioteca. I libri donati sono già stati ' +
      'catalogati da Anna. La riunione si chiude alle 18.30.',
    tasks: [
      [/palestra/i, '2026-11-20'],
      [/quote/i, '2026-12-05']
    ],
    traps: /museo|gita|catalog|libri/i
  },
  {
    name: 'Riunione 2026-12-21 09.30.wav',
    text:
      'Ciao, solo due minuti per allinearci. Com’è andata la consegna di ieri? Bene, tutto arrivato, il cliente è ' +
      'contento. E il magazzino? L’ho sistemato sabato. Potremmo cambiare corriere? Mah, per ora teniamo questo, ne ' +
      'riparliamo a primavera. D’accordo. Altro? No, direi di no. Bene, buone feste a tutti allora.',
    tasks: [],
    traps: /./
  }
]

const [model = 'gemma4:26b-a4b-it-qat'] = process.argv.slice(2)
const settings = { ...getSettings(), ollamaUrl: process.env.OLLAMA_URL ?? getSettings().ollamaUrl }
const result = { invented: 0, missing: 0, days: 0, wanted: 0 }
for (const { name, text, tasks, traps } of MEETINGS) {
  const started = Date.now()
  const raw = await askOnce(
    settings,
    model,
    MINUTES_SYSTEM,
    text,
    AbortSignal.timeout(MINUTES_TIMEOUT_MS),
    MINUTES_SCHEMA
  ).catch(() => '')
  const part = minutesPart(raw, text, quoteFinder(text), meetingDay(name, text, new Date()))
  console.log(`\n${name} (${((Date.now() - started) / 1000).toFixed(1)} s)`)
  if (!part) {
    console.log('  UNREAD')
    result.missing += tasks.length
    continue
  }
  console.log(`  ${part.summary}\n  decided: ${part.decisions.map(({ what }) => what).join(' | ') || '—'}`)
  for (const task of part.tasks) {
    const known = tasks.find(([word]) => word.test(task.what))
    const invented = !known || (traps.test(task.what) && !known)
    if (invented) result.invented++
    console.log(`  ${invented ? 'INVENTED' : 'ok      '} ${taskLine(task)} → ${task.day || '—'}`)
  }
  for (const [word, day] of tasks) {
    result.wanted++
    const found = part.tasks.find(({ what }) => word.test(what))
    if (!found) result.missing++
    if (found?.day === day) result.days++
  }
}
console.log(
  `\nINVENTED ${result.invented} · MISSING ${result.missing}/${result.wanted} · DAYS ${result.days}/${result.wanted}`
)
await unloadModel(settings, model).catch(() => undefined)
