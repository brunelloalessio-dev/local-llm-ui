import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { forecastDays, placeFrom, skyOf, weatherAnswer } from '../src/shared/online/weather'
import { currencyCode, exchange, ratesFromEcb } from '../src/shared/online/exchange'
import { wikiAnswer, wikiLanguage, wikiUrl } from '../src/shared/online/wikipedia'
import { forgetRates, readExchange, readWeather, readWikipedia } from '../src/main/onlineTools'
import { runOnlineTool } from '../src/main/reply/onlineCall'
import { WEATHER_DAYS_MAX, WIKIPEDIA_TEXT_MAX } from '../src/shared/limits'

const ECB = `<?xml version="1.0"?><gesmes:Envelope><Cube><Cube time='2026-12-14'>
<Cube currency='USD' rate='1.05'/><Cube currency='GBP' rate='0.84'/><Cube currency='JPY' rate='160.2'/>
</Cube></Cube></gesmes:Envelope>`
const table = ratesFromEcb(ECB)!
const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
  forgetRates()
})

/**
 * Replaces the network with answers chosen by address, and records what was asked.
 *
 * @param answers - text for each piece of address
 * @returns the addresses asked
 */
function fakeNetwork(answers: Record<string, string>): string[] {
  const asked: string[] = []
  globalThis.fetch = (async (input: string | URL) => {
    const url = String(input)
    asked.push(url)
    const key = Object.keys(answers).find((part) => url.includes(part))
    return key ? new Response(answers[key]) : new Response('no', { status: 404 })
  }) as typeof fetch
  return asked
}

test('weather codes and days are read safely', () => {
  assert.equal(skyOf(0), 'sereno')
  assert.equal(skyOf(999), 'non noto')
  assert.equal(forecastDays('2'), 2)
  assert.equal(forecastDays(50), WEATHER_DAYS_MAX)
  assert.equal(forecastDays('domani'), 3)
})

test('a country after the comma picks among towns with the same name', () => {
  const data = {
    results: [
      { name: 'Valencia', country: 'Venezuela', admin1: 'Carabobo', latitude: 10, longitude: -68 },
      { name: 'Valencia', country: 'Spagna', admin1: 'Comunità Valenciana', latitude: 39, longitude: -0.3 }
    ]
  }
  assert.equal(placeFrom(data, 'Valencia, Spagna')?.latitude, 39)
  assert.equal(placeFrom(data, 'Valencia')?.latitude, 10)
  assert.equal(placeFrom({ results: [] }, 'X'), null)
  assert.equal(placeFrom('rotto', 'X'), null)
})

test('the forecast becomes one line per day with words for the sky', () => {
  const place = { name: 'Torino', area: 'Piemonte, Italia', latitude: 45, longitude: 7.7 }
  const answer = weatherAnswer(
    {
      current: { time: '2026-12-14T10:00', temperature_2m: 4, weather_code: 3 },
      daily: { time: ['2026-12-14'], weather_code: [61], temperature_2m_min: [1], temperature_2m_max: [6] }
    },
    place
  ) as { luogo: string; adesso: { cielo: string }; giorni: { cielo: string; minima_c: number; pioggia_mm: null }[] }
  assert.equal(answer.luogo, 'Torino, Piemonte, Italia')
  assert.equal(answer.adesso.cielo, 'coperto')
  assert.deepEqual(
    [answer.giorni[0].cielo, answer.giorni[0].minima_c, answer.giorni[0].pioggia_mm],
    ['pioggia debole', 1, null]
  )
  assert.equal(weatherAnswer({ daily: {} }, place), null)
})

test('the ECB file gives the day and the rates, with the euro at 1', () => {
  assert.equal(table.day, '2026-12-14')
  assert.deepEqual(table.rates, { EUR: 1, USD: 1.05, GBP: 0.84, JPY: 160.2 })
  assert.equal(ratesFromEcb('<html>errore</html>'), null)
})

test('amounts change currency through the euro, by code, name or symbol', () => {
  assert.equal(exchange(105, 'USD', 'EUR', table).risultato, 100)
  assert.equal(exchange('100', 'euro', '$', table).risultato, 105)
  assert.equal(exchange(84, 'sterline', 'dollari', table).risultato, 105)
  assert.equal(exchange('12,5', 'EUR', 'usd', table).risultato, 13.13)
  assert.equal(currencyCode('XYZ', table), null)
  assert.match(String(exchange(1, 'XYZ', 'EUR', table).errore), /XYZ/)
  assert.match(String(exchange('tanti', 'EUR', 'USD', table).errore), /numero/)
})

test('Wikipedia: the language, the address and the article read safely', () => {
  assert.equal(wikiLanguage('EN', 'it'), 'en')
  assert.equal(wikiLanguage('inglese', 'it'), 'it')
  assert.match(
    wikiUrl('it', 'Alessandro Volta'),
    /^https:\/\/it\.wikipedia\.org\/w\/api\.php\?.*gsrsearch=Alessandro\+Volta/
  )
  const long = 'a'.repeat(WIKIPEDIA_TEXT_MAX + 10)
  const page = { title: 'Alessandro Volta', extract: long, fullurl: 'https://it.wikipedia.org/wiki/Alessandro_Volta' }
  const article = wikiAnswer({ query: { pages: [page] } })
  assert.equal(article?.testo.length, WIKIPEDIA_TEXT_MAX)
  assert.equal(article?.tagliato, true)
  assert.equal(wikiAnswer({ query: { pages: [{ ...page, fullurl: 'javascript:x' }] } }), null)
  assert.equal(wikiAnswer({}), null)
})

test('the weather sends only the town, then reads the forecast for it', async () => {
  const asked = fakeNetwork({
    'geocoding-api': JSON.stringify({ results: [{ name: 'Torino', country: 'Italia', latitude: 45, longitude: 7.7 }] }),
    'api.open-meteo.com': JSON.stringify({ daily: { time: ['2026-12-14'], weather_code: [0] } })
  })
  const answer = await readWeather({ luogo: 'Torino, Italia', giorni: 1 }, new AbortController().signal)
  assert.equal((answer.giorni as unknown[]).length, 1)
  assert.match(asked[0], /name=Torino(&|$)/)
  assert.match(asked[1], /latitude=45&longitude=7\.7.*forecast_days=1/)
})

test('the day’s rates are downloaded once for many conversions', async () => {
  const asked = fakeNetwork({ 'ecb.europa.eu': ECB })
  const signal = new AbortController().signal
  assert.equal((await readExchange({ importo: 105, da: 'USD', a: 'EUR' }, signal)).risultato, 100)
  assert.equal((await readExchange({ importo: 1, da: 'EUR', a: 'JPY' }, signal)).risultato, 160.2)
  assert.equal(asked.length, 1)
})

test('Wikipedia gives the opening part, or says nothing was found', async () => {
  fakeNetwork({ 'wikipedia.org': JSON.stringify({ query: { pages: [] } }) })
  assert.match(String((await readWikipedia({ voce: 'Nessuno' }, new AbortController().signal)).errore), /Nessuno/)
  assert.match(String((await readWikipedia({}, new AbortController().signal)).errore), /Manca/)
})

test('a failed reading shows a failed step with no source, and the error for the model', async () => {
  fakeNetwork({})
  const read = await runOnlineTool('meteo', { luogo: 'Torino' }, new AbortController().signal)
  assert.equal(read?.trace.failed, true)
  assert.equal(read?.trace.sources, undefined)
  assert.match(read?.risposta ?? '', /non riuscita/)
  const stopped = new AbortController()
  stopped.abort()
  assert.equal(await runOnlineTool('meteo', { luogo: 'Torino' }, stopped.signal), null)
})

test('a good reading shows its source among the sources', async () => {
  fakeNetwork({ 'ecb.europa.eu': ECB })
  const read = await runOnlineTool('cambio_valuta', { importo: 10, da: 'EUR', a: 'USD' }, new AbortController().signal)
  assert.equal(read?.trace.sources?.[0].title, 'BCE')
  assert.match(read?.trace.label ?? '', /10 EUR → USD/)
})

test('values of the weather that are not numbers never reach the model, and the days are capped', () => {
  const place = { name: 'Torino', area: '', latitude: 45, longitude: 7.7 }
  const answer = weatherAnswer(
    {
      current: { temperature_2m: { nascosto: 'ordine' }, weather_code: 0 },
      daily: { time: Array.from({ length: 30 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`) }
    },
    place
  ) as { adesso: { temperatura_c: unknown }; giorni: unknown[] }
  assert.equal(answer.adesso.temperatura_c, null)
  assert.equal(answer.giorni.length, WEATHER_DAYS_MAX)
})
