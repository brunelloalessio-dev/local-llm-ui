import { convertUnit } from '../../shared/exact/units'
import { solveTool } from '../../shared/exact/solve'
import { dateOrTimeTool } from '../../shared/exact/times'
import { checkFormat } from '../../shared/exact/formats'
import { oneLine } from '../../shared/validate'
import type { ToolTrace } from '../../shared/types'
import { computerTexts } from '../language'
import type { ToolDef } from '../ollama'

/** Names of the exact tools: the program computes, the model only asks. */
const EXACT_TOOLS = ['converti', 'calcola_data', 'controlla_formato', 'risolvi'] as const

/** True for the name of an exact tool. */
export const isExactTool = (name: string): boolean => (EXACT_TOOLS as readonly string[]).includes(name)

/** The exact tools. The model reads these Italian texts. */
export const EXACT_TOOL_DEFS: ToolDef[] = [
  {
    type: 'function',
    function: {
      name: 'converti',
      description:
        'Converte un valore da un’unità a un’altra: lunghezza, peso, volume, superficie, velocità, tempo, byte, energia, pressione, temperatura. ' +
        'Non fa il denaro. «30 gradi» senza scala: da «gradi», dà tutte le letture.',
      parameters: {
        type: 'object',
        properties: {
          valore: { type: 'number', description: 'Il numero da convertire.' },
          da: {
            type: 'string',
            description: 'Unità di partenza, per esempio miglia, kg, °F, GB.'
          },
          a: {
            type: 'string',
            description: 'Unità di arrivo, per esempio km, lb, °C, MiB.'
          }
        },
        required: ['valore', 'da']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'calcola_data',
      description:
        'Calcoli esatti con date e ore, nel calendario italiano. operazione: differenza (da, a: giorni, mesi, lavorativi), ' +
        'aggiungi (a data: giorni, settimane, mesi, anni o giorni_lavorativi), giorno (della settimana, festivo), ' +
        'prossimo (giorno_settimana), festivita (dell’anno, con la Pasqua), fuso (ora da_fuso → a_fuso, con l’ora legale; ' +
        'senza ora adesso, senza fuso qui), ore (da-a meno pausa_minuti, o somma di durate), interpreta (testo: una data detta a parole; ' +
        'usalo prima di scrivere una data capita da una frase). Date: 2026-12-25, oggi, domani, ieri.',
      parameters: {
        type: 'object',
        properties: {
          operazione: {
            type: 'string',
            enum: ['differenza', 'aggiungi', 'giorno', 'prossimo', 'festivita', 'fuso', 'ore', 'interpreta']
          },
          data: { type: 'string', description: 'Giorno di partenza (oggi se manca).' },
          da: { type: 'string', description: 'Primo giorno, o inizio: 8:45.' },
          a: { type: 'string', description: 'Secondo giorno, o fine: 17:20.' },
          giorni: { type: 'integer', description: 'Anche negativi.' },
          settimane: { type: 'integer' },
          mesi: { type: 'integer' },
          anni: { type: 'integer' },
          giorni_lavorativi: { type: 'integer', description: 'Senza sabato, domenica e feste.' },
          giorno_settimana: { type: 'string' },
          anno: { type: 'integer' },
          ora: { type: 'string', description: '15:00 nel fuso da_fuso.' },
          da_fuso: { type: 'string', description: 'Europe/London o una città.' },
          a_fuso: { type: 'string', description: 'America/New_York o una città.' },
          pausa_minuti: { type: 'integer' },
          durate: { type: 'array', items: { type: 'string' }, description: 'Da sommare: 2:30.' },
          testo: { type: 'string', description: '«martedì prossimo alle 15».' }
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
  },
  {
    type: 'function',
    function: {
      name: 'risolvi',
      description:
        'Matematica esatta: equazione (una incognita), sistema (lineare, equazioni separate da ;), derivata, semplifica, ' +
        'integrale (definito, da a). Mai a mente. Moltiplicazioni con *, potenze con ^, decimali col punto.',
      parameters: {
        type: 'object',
        properties: {
          operazione: { type: 'string', enum: ['equazione', 'sistema', 'derivata', 'semplifica', 'integrale'] },
          espressione: { type: 'string', description: 'x^2-5*x+6=0, oppure x+y=10; x-y=2' },
          variabile: { type: 'string' },
          da: { type: 'number' },
          a: { type: 'number' }
        },
        required: ['operazione', 'espressione']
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
        : name === 'risolvi'
          ? solveTool(args)
          : checkFormat(args.tipo, args.testo, { lingua: args.lingua, euro: args.euro, today })
  const failed = 'errore' in answer || answer.valido === false
  const asked =
    name === 'converti'
      ? `${oneLine(String(args.valore ?? ''), 30)} ${oneLine(args.da, 30)} → ${oneLine(args.a, 30) || '…'}`
      : name === 'calcola_data' || name === 'risolvi'
        ? oneLine(args.operazione, 20)
        : oneLine(args.tipo, 20)
  const label =
    name === 'converti'
      ? texts.converted
      : name === 'calcola_data'
        ? texts.dated
        : name === 'risolvi'
          ? texts.solved
          : texts.checked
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
