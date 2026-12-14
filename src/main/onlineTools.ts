// Weather, exchange rates and Wikipedia: the three readings that go online, only with Web on.
// Each sends only what it needs (a place name, the words searched, nothing for the rates) and reads
// a bounded answer within a time limit.
import { app } from 'electron'
import { EXCHANGE_RATES_KEEP_MS, ONLINE_TOOL_MAX_BYTES, ONLINE_TOOL_TIMEOUT_MS } from '../shared/limits'
import { ECB_DAILY_URL, exchange, ratesFromEcb, type RateTable } from '../shared/online/exchange'
import { forecastDays, forecastUrl, geocodeUrl, placeFrom, placeQuery, weatherAnswer } from '../shared/online/weather'
import { wikiAnswer, wikiLanguage, wikiQuery, wikiUrl } from '../shared/online/wikipedia'
import { computerLanguage } from './language'
import { limitedText } from './limitedText'

/** The day's rates already read, so a chat with many conversions downloads them once. */
let kept: { table: RateTable; at: number } | null = null

/**
 * Reads an address within the time limit and up to the size limit.
 *
 * @param url - the address, built here, never written by the model
 * @param signal - Stop ends the reading
 * @returns the text
 * @throws when the address does not answer, answers with an error or sends too much
 */
async function readOnline(url: string, signal: AbortSignal): Promise<string> {
  const response = await fetch(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(ONLINE_TOOL_TIMEOUT_MS)]),
    // Wikipedia asks every program to say who it is.
    headers: { 'User-Agent': `Fioca/${app.getVersion()}`, Accept: 'application/json, application/xml' }
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const text = await limitedText(response, ONLINE_TOOL_MAX_BYTES)
  if (text === null) throw new Error('answer too large')
  return text
}

/**
 * The weather of a place: now and the next days.
 *
 * @param args - what the model asked: `luogo`, `giorni`
 * @param signal - Stop ends the reading
 * @returns the answer for the model, or an error it can tell the person
 */
export async function readWeather(
  args: Record<string, unknown>,
  signal: AbortSignal
): Promise<Record<string, unknown>> {
  const asked = placeQuery(args.luogo)
  if (!asked) return { errore: 'Manca il luogo.' }
  const place = placeFrom(JSON.parse(await readOnline(geocodeUrl(asked, computerLanguage()), signal)), asked)
  if (!place) return { errore: `Luogo non trovato: ${asked}.` }
  const forecast = weatherAnswer(
    JSON.parse(await readOnline(forecastUrl(place, forecastDays(args.giorni)), signal)),
    place
  )
  return forecast ?? { errore: 'Previsioni non leggibili.' }
}

/**
 * Converts an amount with the day's rates of the European Central Bank.
 *
 * @param args - what the model asked: `importo`, `da`, `a`
 * @param signal - Stop ends the reading
 * @returns the answer for the model, or an error it can tell the person
 */
export async function readExchange(
  args: Record<string, unknown>,
  signal: AbortSignal
): Promise<Record<string, unknown>> {
  if (!kept || Date.now() - kept.at > EXCHANGE_RATES_KEEP_MS) {
    const table = ratesFromEcb(await readOnline(ECB_DAILY_URL, signal))
    if (!table) return { errore: 'Tassi della BCE non leggibili.' }
    kept = { table, at: Date.now() }
  }
  return exchange(args.importo, args.da, args.a, kept.table)
}

/**
 * The opening part of the Wikipedia article that best matches the words.
 *
 * @param args - what the model asked: `voce`, `lingua`
 * @param signal - Stop ends the reading
 * @returns the answer for the model, or an error it can tell the person
 */
export async function readWikipedia(
  args: Record<string, unknown>,
  signal: AbortSignal
): Promise<Record<string, unknown>> {
  const query = wikiQuery(args.voce)
  if (!query) return { errore: 'Manca la voce da cercare.' }
  const language = wikiLanguage(args.lingua, computerLanguage())
  const article = wikiAnswer(JSON.parse(await readOnline(wikiUrl(language, query), signal)))
  return article ?? { errore: `Nessuna voce trovata su Wikipedia per: ${query}.` }
}

/** Forgets the rates read, for the tests. */
export const forgetRates = (): void => {
  kept = null
}
