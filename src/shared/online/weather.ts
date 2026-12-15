// The weather tool's logic: the addresses of Open-Meteo (no key, no account) and how its answers
// become a short text for the model. Logic only, with no Electron and no DOM: only the place name leaves.
import { ONLINE_QUERY_MAX, WEATHER_DAYS_MAX } from '../limits'
import { isObject, oneLine } from '../validate'

/** A place found by the geocoding of Open-Meteo. */
export type Place = { name: string; area: string; latitude: number; longitude: number }

/** What the WMO weather codes of Open-Meteo mean, in the words the model reads. */
const SKY: Record<number, string> = {
  0: 'sereno',
  1: 'quasi sereno',
  2: 'parzialmente nuvoloso',
  3: 'coperto',
  45: 'nebbia',
  48: 'nebbia con brina',
  51: 'pioviggine debole',
  53: 'pioviggine',
  55: 'pioviggine forte',
  56: 'pioviggine gelata',
  57: 'pioviggine gelata forte',
  61: 'pioggia debole',
  63: 'pioggia',
  65: 'pioggia forte',
  66: 'pioggia gelata',
  67: 'pioggia gelata forte',
  71: 'neve debole',
  73: 'neve',
  75: 'neve forte',
  77: 'granelli di neve',
  80: 'rovesci deboli',
  81: 'rovesci',
  82: 'rovesci violenti',
  85: 'rovesci di neve',
  86: 'rovesci di neve forti',
  95: 'temporale',
  96: 'temporale con grandine',
  99: 'temporale con grandine forte'
}

/**
 * The words for a WMO weather code.
 *
 * @param code - the code Open-Meteo gives
 * @returns the words, or «non noto»
 * @example skyOf(61) // 'pioggia debole'
 */
export const skyOf = (code: unknown): string => (typeof code === 'number' && SKY[code]) || 'non noto'

/**
 * The place name the model asked for, on one line and not too long.
 *
 * @param value - what the model wrote
 * @returns the name, or empty
 */
export const placeQuery = (value: unknown): string => oneLine(value, ONLINE_QUERY_MAX)

/**
 * How many days of forecast: 1 to the limit, 3 when the model says nothing usable.
 *
 * @param value - what the model wrote
 * @returns the days
 */
export function forecastDays(value: unknown): number {
  const days = Math.round(Number(value))
  return Number.isFinite(days) && days >= 1 ? Math.min(days, WEATHER_DAYS_MAX) : 3
}

/**
 * The address that finds a place by name.
 *
 * @param place - the name, already checked
 * @param language - two letters, for the names of the places
 * @returns the address
 */
export function geocodeUrl(place: string, language: string): string {
  // «Torino, Italia» is not found: only the town goes in the search, the rest narrows the results.
  const town = place.split(',')[0].trim()
  return `https://geocoding-api.open-meteo.com/v1/search?count=5&format=json&language=${language}&name=${encodeURIComponent(town)}`
}

/**
 * Picks the place from the geocoding answer. A country or region after a comma chooses among towns
 * with the same name («Valencia, Venezuela»).
 *
 * @param data - the JSON of Open-Meteo, not trusted
 * @param asked - the name the model asked for
 * @returns the place, or null when there is none
 */
export function placeFrom(data: unknown, asked: string): Place | null {
  const results = isObject(data) && Array.isArray(data.results) ? data.results.filter(isObject) : []
  const hint = asked.split(',').slice(1).join(' ').trim().toLowerCase()
  /** The place name of a geocoding result. */
  const areaOf = (item: Record<string, unknown>) =>
    [oneLine(item.admin1, 80), oneLine(item.country, 80)].filter(Boolean).join(', ')
  const chosen = (hint && results.find((item) => areaOf(item).toLowerCase().includes(hint))) || results[0]
  if (!chosen || typeof chosen.latitude !== 'number' || typeof chosen.longitude !== 'number') return null
  return {
    name: oneLine(chosen.name, 80) || asked,
    area: areaOf(chosen),
    latitude: chosen.latitude,
    longitude: chosen.longitude
  }
}

/**
 * The address of the forecast for a place.
 *
 * @param place - where
 * @param days - how many days
 * @returns the address
 */
export function forecastUrl(place: Place, days: number): string {
  const daily =
    'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max'
  const current = 'temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m'
  return `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&timezone=auto&forecast_days=${days}&daily=${daily}&current=${current}`
}

/**
 * A number of the answer, or null when Open-Meteo has none.
 *
 * @param list - one of the daily lists
 * @param index - which day
 * @returns the number
 */
const at = (list: unknown, index: number): number | null =>
  Array.isArray(list) && typeof list[index] === 'number' ? list[index] : null

/**
 * Turns the forecast into what the model reads: now, then one line per day, with units in the names.
 *
 * @param data - the JSON of Open-Meteo, not trusted
 * @param place - where it is for
 * @returns the answer for the model, or null when the forecast cannot be read
 */
export function weatherAnswer(data: unknown, place: Place): Record<string, unknown> | null {
  if (!isObject(data) || !isObject(data.daily) || !Array.isArray(data.daily.time)) return null
  const daily = data.daily
  const days = data.daily.time.slice(0, WEATHER_DAYS_MAX).map((day) => oneLine(day, 20))
  const now = isObject(data.current) ? data.current : null
  return {
    luogo: [place.name, place.area].filter(Boolean).join(', '),
    ...(now
      ? {
          adesso: {
            ora_locale: oneLine(now.time, 20),
            cielo: skyOf(now.weather_code),
            temperatura_c: at([now.temperature_2m], 0),
            percepita_c: at([now.apparent_temperature], 0),
            umidita_percento: at([now.relative_humidity_2m], 0),
            vento_kmh: at([now.wind_speed_10m], 0)
          }
        }
      : {}),
    giorni: days.map((day, index) => ({
      data: day,
      cielo: skyOf(at(daily.weather_code, index)),
      minima_c: at(daily.temperature_2m_min, index),
      massima_c: at(daily.temperature_2m_max, index),
      pioggia_probabilita_percento: at(daily.precipitation_probability_max, index),
      pioggia_mm: at(daily.precipitation_sum, index),
      vento_max_kmh: at(daily.wind_speed_10m_max, index)
    })),
    fonte: 'Open-Meteo (open-meteo.com)'
  }
}
