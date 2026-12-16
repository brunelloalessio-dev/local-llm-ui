import { convertUnit } from '../../shared/exact/units'
import { dateOrTimeTool } from '../../shared/exact/times'
import { checkFormat } from '../../shared/exact/formats'
import { oneLine } from '../../shared/validate'
import type { ToolTrace } from '../../shared/types'
import { computerTexts } from '../language'
import type { ToolDef } from '../ollama'

/** Names of the exact tools: the program computes, the model only asks. */
const EXACT_TOOLS = ['converti', 'calcola_data', 'controlla_formato'] as const

/** True for the name of an exact tool. */
export const isExactTool = (name: string): boolean => (EXACT_TOOLS as readonly string[]).includes(name)

/** The three exact tools. The model reads these Italian texts. */
export const EXACT_TOOL_DEFS: ToolDef[] = [
  {
    type: 'function',
    function: {
      name: 'converti',
      description:
        'Converte un valore da un’unità a un’altra in modo esatto: lunghezza, peso, volume, superficie, velocità, tempo, byte, energia, pressione, temperatura. ' +
        'Non fa il denaro. Usalo invece di convertire a mente.',
      parameters: {
        type: 'object',
        properties: {
          valore: { type: 'number', description: 'Il numero da convertire.' },
          da: { type: 'string', description: 'Unità di partenza, per esempio miglia, kg, °F, GB.' },
          a: { type: 'string', description: 'Unità di arrivo, per esempio km, lb, °C, MiB.' }
        },
        required: ['valore', 'da', 'a']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'calcola_data',
      description:
        'Calcoli esatti con le date, nel calendario italiano. operazione: differenza (da, a: giorni, mesi, giorni lavorativi), ' +
        'aggiungi (data più giorni, settimane, mesi, anni o giorni_lavorativi), giorno (che giorno della settimana è, settimana, festivo), ' +
        'prossimo (la prossima data di un giorno_settimana), festivita (feste nazionali di un anno, Pasqua compresa), ' +
        'fuso (che ora è in un altro fuso orario, con l’ora legale: da_fuso e a_fuso, ora; senza ora vale adesso, senza fuso vale questo computer), ' +
        'ore (le ore tra due orari da e a, meno pausa_minuti; oppure la somma di una lista di durate). ' +
        'Le date si scrivono 2026-12-25 oppure oggi, domani, ieri.',
      parameters: {
        type: 'object',
        properties: {
          operazione: {
            type: 'string',
            enum: ['differenza', 'aggiungi', 'giorno', 'prossimo', 'festivita', 'fuso', 'ore']
          },
          data: { type: 'string', description: 'Giorno di partenza. Se manca vale oggi.' },
          da: { type: 'string', description: 'Per differenza: primo giorno. Per ore: orario di inizio, 8:45.' },
          a: { type: 'string', description: 'Per differenza: secondo giorno. Per ore: orario di fine, 17:20.' },
          giorni: { type: 'integer', description: 'Per aggiungi: giorni, anche negativi.' },
          settimane: { type: 'integer' },
          mesi: { type: 'integer' },
          anni: { type: 'integer' },
          giorni_lavorativi: {
            type: 'integer',
            description: 'Per aggiungi: giorni lavorativi (senza sabato, domenica e feste).'
          },
          giorno_settimana: { type: 'string', description: 'Per prossimo: lunedì … domenica.' },
          anno: { type: 'integer', description: 'Per festivita.' },
          ora: { type: 'string', description: 'Per fuso: l’orario nel fuso da_fuso, 15:00.' },
          da_fuso: { type: 'string', description: 'Per fuso: il fuso di partenza, Europe/London o una città.' },
          a_fuso: { type: 'string', description: 'Per fuso: il fuso di arrivo, America/New_York o una città.' },
          pausa_minuti: { type: 'integer', description: 'Per ore: minuti di pausa da togliere.' },
          durate: { type: 'array', items: { type: 'string' }, description: 'Per ore: durate da sommare, 2:30.' }
        },
        required: ['operazione']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'controlla_formato',
      description:
        'Controlla che un testo sia JSON, CSV o tabella Markdown valido, e dice dove si rompe (un JSON valido lo restituisce formattato). ' +
        'Controlla anche che un IBAN, una partita IVA o un codice fiscale italiano siano scritti bene (cifre di controllo): dice solo se tornano, non se esistono; del codice fiscale dà data di nascita e sesso. ' +
        'Con tipo numero_in_lettere scrive un numero in lettere (lingua it o en; euro true per un importo con i centesimi, come sugli assegni); con tipo conta_testo conta parole, caratteri con e senza spazi e righe di un testo.',
      parameters: {
        type: 'object',
        properties: {
          tipo: {
            type: 'string',
            enum: [
              'json',
              'csv',
              'tabella_markdown',
              'iban',
              'partita_iva',
              'codice_fiscale',
              'numero_in_lettere',
              'conta_testo'
            ]
          },
          testo: { type: 'string', description: 'Il testo, il codice o il numero (1234.56), intero.' },
          lingua: { type: 'string', enum: ['it', 'en'], description: 'Per numero_in_lettere. Vale it.' },
          euro: { type: 'boolean', description: 'Per numero_in_lettere: un importo in euro.' }
        },
        required: ['tipo', 'testo']
      }
    }
  }
]

/**
 * Runs one exact tool for the model. The step is shown among the others, so the reader
 * can check what went in.
 *
 * @param name One of `EXACT_TOOLS`.
 * @param args What the model passed.
 * @param today The day «oggi» means.
 * @returns `risposta` for the model (JSON) and `trace` for the screen.
 */
export function runExactTool(
  name: string,
  args: Record<string, unknown>,
  today: Date = new Date()
): { risposta: string; trace: ToolTrace } {
  const texts = computerTexts().activity
  const answer: Record<string, unknown> =
    name === 'converti'
      ? convertUnit(args.valore, args.da, args.a)
      : name === 'calcola_data'
        ? dateOrTimeTool(args, today)
        : checkFormat(args.tipo, args.testo, { lingua: args.lingua, euro: args.euro, today })
  const failed = 'errore' in answer || answer.valido === false
  const asked =
    name === 'converti'
      ? `${oneLine(String(args.valore ?? ''), 30)} ${oneLine(args.da, 30)} → ${oneLine(args.a, 30)}`
      : name === 'calcola_data'
        ? oneLine(args.operazione, 20)
        : oneLine(args.tipo, 20)
  const label = name === 'converti' ? texts.converted : name === 'calcola_data' ? texts.dated : texts.checked
  return {
    risposta: JSON.stringify(answer),
    trace: {
      id: crypto.randomUUID(),
      name: name as ToolTrace['name'],
      label: `${label}: ${asked}`,
      detail: JSON.stringify(answer, null, 2).slice(0, 1500),
      ...(failed ? { failed: true } : {})
    }
  }
}
