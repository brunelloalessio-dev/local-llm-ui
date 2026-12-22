/**
 * The «ricetta» block of an answer. The model writes only the recipe as it knows it; servings, amounts and times are
 * read and counted here, so a different number of people never goes through the model. Logic only.
 */
import { RECIPE_LINE_MAX, RECIPE_LINES_MAX, RECIPE_PEOPLE_MAX, TIMER_MAX_MINUTES } from './limits'
import { isObject, isText, oneLine } from './validate'

/** A recipe as written. `people` is null when nobody said for how many. */
export type Recipe = { title: string; people: number | null; ingredients: string[]; steps: string[] }

/** The lines of a list the model wrote. */
const linesOf = (value: unknown): string[] =>
  (Array.isArray(value) ? value : [])
    .filter(isText)
    .map((line) => oneLine(line, RECIPE_LINE_MAX))
    .filter(Boolean)
    .slice(0, RECIPE_LINES_MAX)

/**
 * A step as one line, with its minutes at the end when the text does not say them. ! Asked to write them in the text,
 * gemma4 forgets them, and no timer could start; in a field of their own it writes them (22/12/2026).
 *
 * @param step - a text, or `{testo, minuti}`
 * @returns the line, or the value as it is when it is not such an object
 * @example stepLine({ testo: 'Rosola il guanciale', minuti: 8 }) // 'Rosola il guanciale (8 min)'
 */
function stepLine(step: unknown): unknown {
  if (!isObject(step)) return step
  const text = oneLine(step.testo, RECIPE_LINE_MAX)
  const minutes = Math.round(Number(step.minuti))
  // Under three it is the work itself («mix, 2 minutes»), and a timer for it would only be in the way.
  if (!text || !(minutes >= 3 && minutes <= TIMER_MAX_MINUTES) || stepTimes(text).length) return text
  const [, words, end] = /^(.*?)([.!]?)$/.exec(text)!
  return `${words} (${minutes} min)${end}`
}

/**
 * Reads a «ricetta» block.
 *
 * @param source - the JSON the model wrote: `{"titolo", "persone", "ingredienti": [], "passi": []}`, a step being a text or `{"testo", "minuti"}`
 * @returns the recipe, or null when it has no ingredients
 */
export function parseRecipe(source: string): Recipe | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(source)
  } catch {
    return null
  }
  if (!isObject(parsed)) return null
  const ingredients = linesOf(parsed.ingredienti)
  if (!ingredients.length) return null
  // «6», or «6 persone».
  const people = Number.parseInt(String(parsed.persone ?? ''), 10)
  return {
    title: oneLine(parsed.titolo, RECIPE_LINE_MAX),
    people: people >= 1 && people <= RECIPE_PEOPLE_MAX ? people : null,
    ingredients,
    steps: linesOf(Array.isArray(parsed.passi) ? parsed.passi.map(stepLine) : [])
  }
}

const FRACTIONS: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 }

/** A number as recipes write it: 320, 1,2, 1.200, 1/2, ½, «1 e 1/2», «1 ½». Not the «00» of the flour. */
const ONE = String.raw`(?:\d+\s*(?:e|and)?\s*(?:\d\/\d|[½¼¾⅓⅔])|\d\/\d|[½¼¾⅓⅔]|(?!0\d)\d+(?:[.,]\d+)?)`
/** Weights and volumes, and the measures of a kitchen. */
const WEIGHED = String.raw`(?:kg|chil[oi]|ett[oi]|g|gr|grammi|mg|l|litr[oi]|ml|cl|dl|oz|lb|grams?)`
const SPOONED = String.raw`(?:cucchiai(?:o|ni|no)?|bicchier[ei]|tazz[ae]|tazzin[ae]|spicchi(?:o)?|foglie|foglia|fett[ae]|mazzett[oi]|ramett[oi]|pizzic(?:o|hi)|bustin[ae]|lattin[ae]|barattol[oi]|confezion[ei]|panett[oi]|nocc[ei]|tuorl[oi]|album[ei]|costa|coste|gambo|gambi|tablespoons?|teaspoons?|tbsp|tsp|cups?|cloves?|slices?|pinch(?:es)?|cans?|sprigs?|handfuls?)`
/**
 * An amount: a number or a span of two, with its measure when it has one, and «e mezzo» after it. Not a percentage,
 * not a part of a word, not the name of a flour («tipo 1», «0») and not the size of a piece («da 150 g»).
 */
const AMOUNT = new RegExp(
  String.raw`(?<![\w.,/])(?<!\b(?:tipo|da|n[.°])\s*)(?!0(?![.,]\d))(${ONE})(?:\s*[-–]\s*(${ONE}))?` +
    String.raw`(?:\s*(${WEIGHED}|${SPOONED})(?![\w%])\.?)?(\s+e\s+mezz[oa])?(?![\w%])(?![.,]\d|\s*%)`,
  'gi'
)
/** Numbers written in words at the start of a line, as digits. */
const WORDS: Record<string, string> = {
  un: '1',
  uno: '1',
  una: '1',
  mezzo: '½',
  mezza: '½',
  due: '2',
  tre: '3',
  quattro: '4',
  cinque: '5',
  sei: '6',
  one: '1',
  half: '½',
  two: '2',
  three: '3',
  four: '4'
}
const TO_TASTE = /\b(q\.?\s?b\.?|quanto basta|to taste)(?!\w)/i

/** The value of a number as recipes write it. */
function valueOf(text: string): number {
  const mixed = /^(\d+)\s*(?:e|and)?\s*(\d\/\d|[½¼¾⅓⅔])$/i.exec(text)
  if (mixed) return Number(mixed[1]) + valueOf(mixed[2])
  if (text in FRACTIONS) return FRACTIONS[text]
  if (/^\d\/\d$/.test(text)) return Number(text[0]) / Number(text[2])
  // «1.200» are thousands, «1.2» and «1,2» are not.
  return Number(/^\d{1,3}\.\d{3}$/.test(text) ? text.replace('.', '') : text.replace(',', '.'))
}

/** A weight or a volume that a scale can show. */
function weighed(value: number, unit: string, language: string): string {
  const large = /^(?:kg|chil|l|litr|lb)/i.test(unit)
  const step = large ? 0.05 : value >= 50 ? 5 : value >= 10 ? 1 : 0.5
  const rounded = Math.max(step, Math.round(value / step) * step)
  return rounded.toLocaleString(language, { maximumFractionDigits: 2, useGrouping: false })
}

/** Things counted by hand, in halves and quarters: nobody breaks 1.37 eggs. */
function counted(value: number): string {
  const quarters = Math.max(1, Math.round(value * 4))
  const whole = Math.floor(quarters / 4)
  const rest = ['', '¼', '½', '¾'][quarters % 4]
  return [whole || '', rest].filter(Boolean).join(' ')
}

/** One amount for another number of people. @param found - a match of `AMOUNT` */
function scaled(found: RegExpExecArray, times: number, language: string): string {
  const [, first, last, unit = '', half] = found
  const show = (text: string) => {
    const value = (valueOf(text) + (half ? 0.5 : 0)) * times
    return new RegExp(`^${WEIGHED}$`, 'i').test(unit) ? weighed(value, unit, language) : counted(value)
  }
  return `${show(first)}${last ? `-${show(last)}` : ''}${unit ? ` ${unit}` : ''}`
}

/** Every amount of a text. */
const amountsIn = (text: string): RegExpExecArray[] => [...text.matchAll(AMOUNT)]

/**
 * An ingredient for another number of people.
 *
 * @param written - the ingredient as written: «320 g di riso», «Riso: 320 g», «Sale q.b.»
 * @param times - how many times the recipe is made: 1.5 for six people instead of four
 * @param language - `it` or `en`, for the decimals
 * @returns the amount to show, empty when there is none or more than one, and the name; with more than one amount
 *   («4 tuorli e 1 uovo») they are all scaled where they stand, in the name
 * @example ingredientFor('320 g di riso', 1.5, 'it') // { amount: '480 g', name: 'riso' }
 */
export function ingredientFor(written: string, times: number, language: string): { amount: string; name: string } {
  const line = written.replace(/^\p{L}+(?=\s)/u, (word) => WORDS[word.toLowerCase()] ?? word)
  /** What is left of the line once the amount is taken out. */
  const nameWithout = (found: RegExpExecArray) =>
    `${line.slice(0, found.index)} ${line.slice(found.index + found[0].length)}`
      .replace(/^\s*(?:di\s+|d['’]\s*|of\s+)/i, '')
      .replace(/\(\s*\)/, '')
      .replace(/\s*[:,–-]\s*$/, '')
      .replace(/\s+/g, ' ')
      .trim()
  // What is in brackets is the size of one thing, or a remark: it counts only when there is no amount outside.
  const outside = line.replace(/\([^)]*\)/g, (inside) => ' '.repeat(inside.length))
  const taste = TO_TASTE.exec(outside)
  const plain = amountsIn(outside)
  if (!plain.length && taste) return { amount: taste[1], name: nameWithout(taste) }
  const amounts = plain.length ? plain : amountsIn(line).filter(([, , , unit]) => unit)
  if (!amounts.length) return { amount: '', name: written }
  if (amounts.length === 1) {
    const [only] = amounts
    return { amount: times === 1 ? only[0].trim() : scaled(only, times, language), name: nameWithout(only) }
  }
  if (times === 1) return { amount: '', name: written }
  // From the last one back, so that the places of the others stay good.
  const name = amounts.reduceRight(
    (text, found) =>
      text.slice(0, found.index) + scaled(found, times, language) + text.slice(found.index + found[0].length),
    line
  )
  return { amount: '', name }
}

/** Weights and volumes in one unit each, so that «1 kg» and «200 g» add up. */
const BASE_UNITS: Record<string, [string, number]> = {
  kg: ['g', 1000],
  chilo: ['g', 1000],
  chili: ['g', 1000],
  etto: ['g', 100],
  etti: ['g', 100],
  g: ['g', 1],
  gr: ['g', 1],
  grammi: ['g', 1],
  gram: ['g', 1],
  grams: ['g', 1],
  mg: ['g', 0.001],
  l: ['ml', 1000],
  litro: ['ml', 1000],
  litri: ['ml', 1000],
  dl: ['ml', 100],
  cl: ['ml', 10],
  ml: ['ml', 1]
}

/** The measures of a kitchen, one and more than one. */
const MEASURES = (
  'cucchiaio/cucchiai cucchiaino/cucchiaini bicchiere/bicchieri tazza/tazze tazzina/tazzine spicchio/spicchi ' +
  'foglia/foglie fetta/fette mazzetto/mazzetti rametto/rametti pizzico/pizzichi bustina/bustine lattina/lattine ' +
  'barattolo/barattoli confezione/confezioni panetto/panetti noce/noci tuorlo/tuorli albume/albumi costa/coste ' +
  'gambo/gambi tablespoon/tablespoons teaspoon/teaspoons cup/cups clove/cloves slice/slices pinch/pinches can/cans ' +
  'sprig/sprigs handful/handfuls'
)
  .split(' ')
  .map((pair) => pair.split('/'))

/** Something to buy: how much, in what, and its name. `value` is null when no amount is written. */
export type Measured = { value: number | null; unit: string; name: string }

/**
 * An ingredient as a number that can be added to others.
 *
 * @param written - the ingredient as written
 * @param times - how many times it is made
 * @param language - `it` or `en`, for the decimals of a line that stays whole
 * @returns its amount in grams, millilitres, a kitchen measure in the singular or pieces (an empty unit); no value for
 * «q.b.», and for a line with more than one amount, which stays whole in the name
 * @example measuredFor('1 kg di patate', 0.5, 'it') // { value: 500, unit: 'g', name: 'patate' }
 */
export function measuredFor(written: string, times: number, language: string): Measured {
  const { amount, name } = ingredientFor(written, 1, 'en')
  const [found, more] = amountsIn(amount)
  // «2 uova e 1 tuorlo»: the amounts are in the name, made as many times.
  if (!found || more)
    return { value: null, unit: '', name: amount ? name : ingredientFor(written, times, language).name }
  const [, first, last, unit = '', half] = found
  // Of «2-3 cloves» the larger: better one more than one short.
  const value = (valueOf(last ?? first) + (half ? 0.5 : 0)) * times
  const small = unit.toLowerCase()
  const one = MEASURES.find((forms) => forms.includes(small))?.[0] ?? small
  const [base, by] = BASE_UNITS[small] ?? [one, 1]
  return { value: value * by, unit: base, name }
}

/**
 * Writes an amount for the shopping list: kilos and litres from a thousand up, pieces in halves and quarters.
 *
 * @param value - how much
 * @param unit - in what, as `measuredFor` gives it
 * @param language - `it` or `en`, for the decimals
 * @returns for example «1,2 kg», «3», «2 cucchiai»
 */
export function amountText(value: number, unit: string, language: string): string {
  if (unit !== 'g' && unit !== 'ml') {
    const forms = MEASURES.find(([one]) => one === unit) ?? [unit, unit]
    return `${counted(value)}${unit ? ` ${forms[value > 1 ? 1 : 0]}` : ''}`
  }
  if (value >= 1000) return `${weighed(value / 1000, 'kg', language)} ${unit === 'g' ? 'kg' : 'l'}`
  return `${weighed(value, unit, language)} ${unit}`
}

/** The lengths of time a step can say, the longest forms first. */
const TIME =
  /(?:(\d+|un['’a]?|one|an)(?:\s*[-–]\s*\d+)?\s*(?:or[ae]|hours?|h)\b(?:\s*(?:e|and)?\s*(?:(\d+)\s*(?:minuti|minutes|min)\b|(mezz[ao]|a half)))?)|(mezz(?:a|['’])?\s*ora|half an hour)|(\d+)(?:\s*[-–]\s*\d+)?\s*(?:minut[oi]|minutes?|min)\b/gi

/**
 * The times a step asks to wait, for its timers.
 *
 * @param step - the text of the step
 * @returns the minutes, each once, in the order written; of «18-20 minutes» the first, when to go and look
 * @example stepTimes('Cuoci per 1 ora e 30 minuti') // [90]
 */
export function stepTimes(step: string): number[] {
  const minutes = [...step.matchAll(TIME)].map(([, hours, more, half, halfHour, plain]) => {
    if (plain) return Number(plain)
    if (halfHour) return 30
    return (Number(hours) || 1) * 60 + (half ? 30 : Number(more ?? 0))
  })
  return [...new Set(minutes)].filter((time) => time >= 1 && time <= TIMER_MAX_MINUTES)
}
