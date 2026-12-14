// Weather, exchange rates and Wikipedia for the model: offered only with Web on, like the search,
// because they go online. Each call shows its step above the answer with its source.
import { oneLine } from '../../shared/validate'
import type { ToolTrace } from '../../shared/types'
import { WEATHER_DAYS_MAX } from '../../shared/limits'
import { computerTexts } from '../language'
import { readExchange, readWeather, readWikipedia } from '../onlineTools'
import type { ToolDef } from '../ollama'

/** Names of the tools that read online facts. */
export const ONLINE_TOOLS = ['meteo', 'cambio_valuta', 'wikipedia'] as const
type OnlineTool = (typeof ONLINE_TOOLS)[number]

/** True for the name of one of these tools. */
export const isOnlineTool = (name: string): name is OnlineTool => (ONLINE_TOOLS as readonly string[]).includes(name)

/** The three tools. The model reads these Italian texts. */
export const ONLINE_TOOL_DEFS: ToolDef[] = [
  {
    type: 'function',
    function: {
      name: 'meteo',
      description:
        'Il meteo di un luogo: adesso e i prossimi giorni (cielo, minima e massima, pioggia, vento), da Open-Meteo. ' +
        'Usalo per ogni domanda sul tempo che fa o che farà, invece di web_search.',
      parameters: {
        type: 'object',
        properties: {
          luogo: { type: 'string', description: 'Città o paese, per esempio Torino oppure Valencia, Spagna.' },
          giorni: {
            type: 'integer',
            description: `Giorni di previsione da oggi, da 1 a ${WEATHER_DAYS_MAX}. Predefinito: 3.`
          }
        },
        required: ['luogo']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'cambio_valuta',
      description:
        'Converte denaro da una valuta a un’altra con i tassi di riferimento del giorno della Banca centrale europea. ' +
        'Usalo invece di andare a memoria sui cambi.',
      parameters: {
        type: 'object',
        properties: {
          importo: { type: 'number', description: 'Quanto denaro.' },
          da: { type: 'string', description: 'Valuta di partenza: codice di tre lettere (USD, GBP, CHF…) o nome.' },
          a: { type: 'string', description: 'Valuta di arrivo, come sopra. Per esempio EUR.' }
        },
        required: ['importo', 'da', 'a']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'wikipedia',
      description:
        'Legge l’inizio della voce di Wikipedia più adatta: per persone, luoghi, opere, concetti e fatti storici. ' +
        'Testo breve e affidabile; per notizie e cose recenti usa web_search.',
      parameters: {
        type: 'object',
        properties: {
          voce: { type: 'string', description: 'Il nome della voce o poche parole, per esempio Alessandro Volta.' },
          lingua: {
            type: 'string',
            description: 'Lingua di Wikipedia, due lettere: it, en, fr… Predefinita quella dell’utente.'
          }
        },
        required: ['voce']
      }
    }
  }
]

/** Where each tool takes its facts from, shown among the sources. */
const SOURCE: Record<OnlineTool, { title: string; url: string }> = {
  meteo: { title: 'Open-Meteo', url: 'https://open-meteo.com/' },
  cambio_valuta: {
    title: 'BCE',
    url: 'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html'
  },
  wikipedia: { title: 'Wikipedia', url: 'https://www.wikipedia.org/' }
}

/**
 * The line of the step: what was asked, in the person's language.
 *
 * @param name - which tool
 * @param args - what the model passed
 * @returns the label
 */
function labelOf(name: OnlineTool, args: Record<string, unknown>): string {
  const texts = computerTexts().activity
  if (name === 'meteo') return texts.weather(oneLine(args.luogo, 60))
  if (name === 'wikipedia') return texts.wikipedia(oneLine(args.voce, 60))
  return texts.exchanged(`${oneLine(String(args.importo ?? ''), 20)} ${oneLine(args.da, 20)} → ${oneLine(args.a, 20)}`)
}

/**
 * What the computer says it is doing while the tool reads.
 *
 * @param name - which tool
 * @param args - what the model passed
 * @returns the line
 */
export function onlineActivity(name: OnlineTool, args: Record<string, unknown>): string {
  return name === 'cambio_valuta' ? computerTexts().activity.exchangeRates : labelOf(name, args)
}

/**
 * Runs one of the three tools. Only called with Web on: the caller checks it.
 *
 * @param name - which tool
 * @param args - what the model passed, not trusted
 * @param signal - Stop ends the reading
 * @returns `risposta` for the model (JSON) and `trace` for the screen, or null after Stop
 */
export async function runOnlineTool(
  name: OnlineTool,
  args: Record<string, unknown>,
  signal: AbortSignal
): Promise<{ risposta: string; trace: ToolTrace } | null> {
  let answer: Record<string, unknown>
  try {
    answer =
      name === 'meteo'
        ? await readWeather(args, signal)
        : name === 'cambio_valuta'
          ? await readExchange(args, signal)
          : await readWikipedia(args, signal)
  } catch (error) {
    if (signal.aborted) return null
    answer = {
      errore: `Lettura non riuscita (${error instanceof Error ? error.message : 'errore'}). Dillo all’utente.`
    }
  }
  if (signal.aborted) return null
  const failed = 'errore' in answer
  const label = labelOf(name, args)
  const source =
    name === 'wikipedia' && typeof answer.url === 'string'
      ? { title: String(answer.titolo), url: answer.url }
      : SOURCE[name]
  return {
    risposta: JSON.stringify(answer),
    trace: {
      id: crypto.randomUUID(),
      name,
      label: failed ? computerTexts().activity.onlineFailed(label) : label,
      detail: JSON.stringify(answer, null, 2).slice(0, 1500),
      ...(failed ? { failed: true } : { sources: [source] })
    }
  }
}
