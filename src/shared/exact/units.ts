/**
 * The unit converter the model calls instead of converting by memory.
 * Every unit has a factor to the base unit of its family; temperature is the only
 * family that needs formulas. Money is left out on purpose: rates change every day
 * and the program has none it can vouch for.
 */

/** Either the converted number, or what to fix. The model reads both. */
export type Conversion =
  | { risultato: string; da: string; a: string; nota?: string }
  | { nota: string; conversioni: { da: string; a: string; risultato: string }[] }
  | { errore: string }

type Family = 'length' | 'mass' | 'volume' | 'area' | 'speed' | 'time' | 'data' | 'energy' | 'pressure' | 'temperature'

type Unit = { id: string; family: Family; factor: number; names: string[] }

/** Units of the tool. Names are lower case, without accents; the first one is shown. */
const UNITS: Unit[] = [
  { id: 'mm', family: 'length', factor: 0.001, names: ['mm', 'millimetro', 'millimetri', 'millimeter', 'millimeters'] },
  { id: 'cm', family: 'length', factor: 0.01, names: ['cm', 'centimetro', 'centimetri', 'centimeter', 'centimeters'] },
  { id: 'm', family: 'length', factor: 1, names: ['m', 'metro', 'metri', 'meter', 'meters', 'metre', 'metres'] },
  { id: 'km', family: 'length', factor: 1000, names: ['km', 'chilometro', 'chilometri', 'kilometer', 'kilometers'] },
  { id: 'in', family: 'length', factor: 0.0254, names: ['in', 'pollice', 'pollici', 'inch', 'inches'] },
  { id: 'ft', family: 'length', factor: 0.3048, names: ['ft', 'piede', 'piedi', 'foot', 'feet'] },
  { id: 'yd', family: 'length', factor: 0.9144, names: ['yd', 'iarda', 'iarde', 'yard', 'yards'] },
  { id: 'mi', family: 'length', factor: 1609.344, names: ['mi', 'miglio', 'miglia', 'mile', 'miles'] },
  { id: 'nmi', family: 'length', factor: 1852, names: ['nmi', 'miglio nautico', 'miglia nautiche', 'nautical mile'] },
  {
    id: 'mg',
    family: 'mass',
    factor: 0.000001,
    names: ['mg', 'milligrammo', 'milligrammi', 'milligram', 'milligrams']
  },
  { id: 'g', family: 'mass', factor: 0.001, names: ['g', 'grammo', 'grammi', 'gram', 'grams'] },
  {
    id: 'kg',
    family: 'mass',
    factor: 1,
    names: ['kg', 'chilo', 'chili', 'chilogrammo', 'chilogrammi', 'kilogram', 'kilograms']
  },
  { id: 't', family: 'mass', factor: 1000, names: ['t', 'tonnellata', 'tonnellate', 'tonne', 'tonnes', 'metric ton'] },
  { id: 'oz', family: 'mass', factor: 0.028349523125, names: ['oz', 'oncia', 'once', 'ounce', 'ounces'] },
  { id: 'lb', family: 'mass', factor: 0.45359237, names: ['lb', 'lbs', 'libbra', 'libbre', 'pound', 'pounds'] },
  { id: 'ml', family: 'volume', factor: 0.001, names: ['ml', 'millilitro', 'millilitri', 'milliliter', 'milliliters'] },
  { id: 'cl', family: 'volume', factor: 0.01, names: ['cl', 'centilitro', 'centilitri', 'centiliter', 'centiliters'] },
  { id: 'dl', family: 'volume', factor: 0.1, names: ['dl', 'decilitro', 'decilitri', 'deciliter', 'deciliters'] },
  { id: 'l', family: 'volume', factor: 1, names: ['l', 'litro', 'litri', 'liter', 'liters', 'litre', 'litres'] },
  {
    id: 'm3',
    family: 'volume',
    factor: 1000,
    names: ['m3', 'm^3', 'metro cubo', 'metri cubi', 'cubic meter', 'cubic meters']
  },
  { id: 'gal', family: 'volume', factor: 3.785411784, names: ['gal', 'gallone', 'galloni', 'gallon', 'gallons'] },
  {
    id: 'fl oz',
    family: 'volume',
    factor: 0.0295735295625,
    names: ['fl oz', 'floz', 'oncia fluida', 'fluid ounce', 'fluid ounces']
  },
  { id: 'cup', family: 'volume', factor: 0.2365882365, names: ['cup', 'cups', 'tazza americana', 'tazze americane'] },
  {
    id: 'tbsp',
    family: 'volume',
    factor: 0.01478676478125,
    names: ['tbsp', 'cucchiaio', 'cucchiai', 'tablespoon', 'tablespoons']
  },
  {
    id: 'tsp',
    family: 'volume',
    factor: 0.00492892159375,
    names: ['tsp', 'cucchiaino', 'cucchiaini', 'teaspoon', 'teaspoons']
  },
  { id: 'cm2', family: 'area', factor: 0.0001, names: ['cm2', 'cm^2', 'centimetro quadrato', 'centimetri quadrati'] },
  {
    id: 'm2',
    family: 'area',
    factor: 1,
    names: ['m2', 'm^2', 'mq', 'metro quadrato', 'metri quadrati', 'square meter', 'square meters']
  },
  {
    id: 'km2',
    family: 'area',
    factor: 1000000,
    names: ['km2', 'km^2', 'kmq', 'chilometro quadrato', 'chilometri quadrati']
  },
  { id: 'ha', family: 'area', factor: 10000, names: ['ha', 'ettaro', 'ettari', 'hectare', 'hectares'] },
  {
    id: 'ft2',
    family: 'area',
    factor: 0.09290304,
    names: ['ft2', 'ft^2', 'sq ft', 'piede quadrato', 'piedi quadrati', 'square foot', 'square feet']
  },
  { id: 'acre', family: 'area', factor: 4046.8564224, names: ['acre', 'acri', 'acres'] },
  { id: 'm/s', family: 'speed', factor: 1, names: ['m/s', 'metri al secondo', 'meters per second'] },
  {
    id: 'km/h',
    family: 'speed',
    factor: 1 / 3.6,
    names: ['km/h', 'kmh', 'kph', 'chilometri orari', 'chilometri all ora']
  },
  { id: 'mph', family: 'speed', factor: 0.44704, names: ['mph', 'miglia orarie', 'miles per hour'] },
  { id: 'kn', family: 'speed', factor: 1852 / 3600, names: ['kn', 'kt', 'nodo', 'nodi', 'knot', 'knots'] },
  {
    id: 'ms',
    family: 'time',
    factor: 0.001,
    names: ['ms', 'millisecondo', 'millisecondi', 'millisecond', 'milliseconds']
  },
  { id: 's', family: 'time', factor: 1, names: ['s', 'sec', 'secondo', 'secondi', 'second', 'seconds'] },
  { id: 'min', family: 'time', factor: 60, names: ['min', 'minuto', 'minuti', 'minute', 'minutes'] },
  { id: 'h', family: 'time', factor: 3600, names: ['h', 'ora', 'ore', 'hour', 'hours'] },
  { id: 'd', family: 'time', factor: 86400, names: ['d', 'giorno', 'giorni', 'day', 'days'] },
  { id: 'settimane', family: 'time', factor: 604800, names: ['settimana', 'settimane', 'week', 'weeks'] },
  { id: 'bit', family: 'data', factor: 1 / 8, names: ['bit', 'bits'] },
  { id: 'B', family: 'data', factor: 1, names: ['b', 'byte', 'bytes'] },
  { id: 'kB', family: 'data', factor: 1e3, names: ['kb', 'kilobyte', 'kilobytes'] },
  { id: 'MB', family: 'data', factor: 1e6, names: ['mb', 'megabyte', 'megabytes'] },
  { id: 'GB', family: 'data', factor: 1e9, names: ['gb', 'gigabyte', 'gigabytes'] },
  { id: 'TB', family: 'data', factor: 1e12, names: ['tb', 'terabyte', 'terabytes'] },
  { id: 'KiB', family: 'data', factor: 1024, names: ['kib', 'kibibyte'] },
  { id: 'MiB', family: 'data', factor: 1024 ** 2, names: ['mib', 'mebibyte'] },
  { id: 'GiB', family: 'data', factor: 1024 ** 3, names: ['gib', 'gibibyte'] },
  { id: 'TiB', family: 'data', factor: 1024 ** 4, names: ['tib', 'tebibyte'] },
  { id: 'J', family: 'energy', factor: 1, names: ['j', 'joule'] },
  { id: 'kJ', family: 'energy', factor: 1000, names: ['kj', 'kilojoule', 'chilojoule'] },
  { id: 'cal', family: 'energy', factor: 4.184, names: ['cal', 'piccola caloria'] },
  {
    id: 'kcal',
    family: 'energy',
    factor: 4184,
    names: ['kcal', 'chilocaloria', 'chilocalorie', 'caloria', 'calorie', 'calories']
  },
  { id: 'Wh', family: 'energy', factor: 3600, names: ['wh', 'wattora', 'wattore', 'watt hour'] },
  { id: 'kWh', family: 'energy', factor: 3.6e6, names: ['kwh', 'chilowattora', 'chilowattore', 'kilowatt hour'] },
  { id: 'Pa', family: 'pressure', factor: 1, names: ['pa', 'pascal'] },
  { id: 'hPa', family: 'pressure', factor: 100, names: ['hpa', 'ettopascal', 'mbar', 'millibar'] },
  { id: 'kPa', family: 'pressure', factor: 1000, names: ['kpa', 'chilopascal', 'kilopascal'] },
  { id: 'bar', family: 'pressure', factor: 1e5, names: ['bar'] },
  { id: 'atm', family: 'pressure', factor: 101325, names: ['atm', 'atmosfera', 'atmosfere', 'atmosphere'] },
  { id: 'psi', family: 'pressure', factor: 6894.757293168, names: ['psi'] },
  { id: 'mmHg', family: 'pressure', factor: 133.322387415, names: ['mmhg', 'torr'] },
  {
    id: '°C',
    family: 'temperature',
    factor: 1,
    names: ['c', 'celsius', 'centigradi', 'gradi celsius', 'gradi c', 'degc']
  },
  { id: '°F', family: 'temperature', factor: 1, names: ['f', 'fahrenheit', 'gradi fahrenheit', 'gradi f', 'degf'] },
  { id: 'K', family: 'temperature', factor: 1, names: ['k', 'kelvin'] }
]

/** Lower case, no accents, no degree sign, one space between words. */
function normalise(name: string): string {
  return name.toLowerCase().normalize('NFD').replace(/[̀-ͯ°º]/g, '').replace(/[’']/g, ' ').replace(/\s+/g, ' ').trim()
}

/** The unit written by the model, or undefined. */
function findUnit(name: unknown): Unit | undefined {
  if (typeof name !== 'string') return undefined
  const wanted = normalise(name)
  return UNITS.find((unit) => unit.names.includes(wanted))
}

/** A temperature in kelvin from one in the unit `id`. */
const toKelvin = (value: number, id: string): number =>
  id === '°C' ? value + 273.15 : id === '°F' ? ((value - 32) * 5) / 9 + 273.15 : value

/** A temperature in the unit `id` from one in kelvin. */
const fromKelvin = (value: number, id: string): number =>
  id === '°C' ? value - 273.15 : id === '°F' ? ((value - 273.15) * 9) / 5 + 32 : value

/** Twelve significant digits, so that 0.1 + 0.2 style tails do not reach the model. */
function show(value: number): string {
  const rounded = Number(value.toPrecision(12))
  return String(Object.is(rounded, -0) ? 0 : rounded)
}

/** «Degrees» with no scale: the person did not say Celsius or Fahrenheit. */
const BARE_DEGREES = ['gradi', 'grado', 'degree', 'degrees', 'deg']

/** Temperature units a bare «gradi» can mean. Kelvin is never said as «gradi». */
const DEGREE_SOURCES = ['°C', '°F']

/**
 * Every temperature conversion that fits when the unit of the value, or the target, was not said.
 * The program answers all of them, so the result never depends on how the model asked.
 *
 * @param number The value.
 * @param sources Units the value may be in (ids).
 * @param wanted The target if the model gave a temperature one, else undefined (every other unit).
 * @param note What the model should tell the reader.
 */
function temperatureOptions(number: number, sources: string[], wanted: Unit | undefined, note: string): Conversion {
  const targets = ['°C', '°F', 'K']
  const conversioni = sources.flatMap((source) =>
    targets
      .filter((target) => target !== source && (!wanted || wanted.id === target))
      .map((target) => ({
        da: `${show(number)} ${source}`,
        a: target,
        risultato: show(fromKelvin(toKelvin(number, source), target))
      }))
  )
  return conversioni.length ? { nota: note, conversioni } : { errore: 'Unità di partenza e di arrivo sono la stessa.' }
}

/**
 * Converts a value between two units of the same family.
 *
 * @param value A number, or text with the number (decimal point, no thousands separator).
 * @param from Unit written by the model, in Italian or English.
 * @param to Unit to convert into.
 * @returns The result or what to fix, never an exception for bad input.
 * @example convertUnit(5, 'miglia', 'km') // { risultato: '8.04672', da: '5 mi', a: 'km' }
 */
export function convertUnit(value: unknown, from: unknown, to: unknown): Conversion {
  const number =
    typeof value === 'string'
      ? /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(value.trim())
        ? Number(value.trim())
        : NaN
      : value
  if (typeof number !== 'number' || !Number.isFinite(number) || (typeof value === 'string' && value.includes(','))) {
    return { errore: 'Il valore deve essere un numero con il punto per i decimali, per esempio 12.5.' }
  }
  const source = findUnit(from)
  const target = findUnit(to)
  // A bare «gradi», or a temperature with no target: answer every reading at once instead of failing.
  if (!source && BARE_DEGREES.includes(normalise(String(from ?? '')))) {
    const wanted = target?.family === 'temperature' ? target : undefined
    return temperatureOptions(
      number,
      DEGREE_SOURCES,
      wanted,
      'Non è detto se i gradi sono Celsius o Fahrenheit: riporta le due letture e di’ quale hai usato.'
    )
  }
  if (
    source?.family === 'temperature' &&
    !target &&
    (to === undefined || to === null || normalise(String(to)) === '')
  ) {
    return temperatureOptions(
      number,
      [source.id],
      undefined,
      'Non è stata detta l’unità di arrivo: ecco le altre scale.'
    )
  }
  if (!source) return { errore: `Unità di partenza sconosciuta: «${String(from)}». ${KNOWN}` }
  if (!target) return { errore: `Unità di arrivo sconosciuta: «${String(to)}». ${KNOWN}` }
  if (source.family !== target.family) {
    return { errore: `Non si convertono: «${source.id}» e «${target.id}» misurano cose diverse.` }
  }
  const converted =
    source.family === 'temperature'
      ? fromKelvin(toKelvin(number, source.id), target.id)
      : (number * source.factor) / target.factor
  const result = show(converted)
  if (source.family === 'temperature' && toKelvin(number, source.id) < 0) {
    return {
      risultato: result,
      da: `${show(number)} ${source.id}`,
      a: target.id,
      nota: 'Sotto lo zero assoluto: il valore non può esistere.'
    }
  }
  return { risultato: result, da: `${show(number)} ${source.id}`, a: target.id }
}

const KNOWN =
  'Si convertono lunghezza, peso, volume, superficie, velocità, tempo, dati (byte), energia, pressione e temperatura. Il denaro no: i cambi cambiano ogni giorno.'
