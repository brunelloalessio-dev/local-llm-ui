/**
 * «Cosa cucino con questo?»: a photo of the fridge, two or three recipes with what is in it, and the rest for the list.
 * What is missing is worked out here, from what the model said it saw: its word that all is there is not enough. Logic
 * only.
 */
import { FRIDGE_RECIPES_MAX, FRIDGE_SEEN_MAX, RECIPE_LINE_MAX, TICK_PROPOSAL_MAX } from './limits'
import { fold } from './memorySearch'
import { measuredFor, parseRecipe, type Recipe } from './recipe'
import { isObject, oneLine } from './validate'

/** A recipe with the things that are not in the photo. */
type FridgeRecipe = { recipe: Recipe; source: string; missing: string[] }
export type Fridge = { seen: string[]; recipes: FridgeRecipe[] }

/** The words that ask for it beside a photo. «Cosa preparo?» alone may be about anything: it wants the meal or «con questo». */
const ASKS =
  /(?<!\p{L})(?:cosa (?:(?:ci )?(?:posso|potrei) )?(?:cucin\w*|prepar\w* (?:da mangiare|di buono|(?:per|a) (?:cena|pranzo)|con (?:quest|quell)\w+))|(?:una |delle |due |tre )?ricett[ae] con (?:quest|quell)\w+|what (?:can|could|should) i (?:cook|make (?:with (?:this|these)|for (?:dinner|lunch))))(?!\p{L})/iu

/** @param text - what the person wrote @returns whether it asks what to cook with what is in the photo */
export const asksFridge = (text: string): boolean => ASKS.test(text)

/** One thing every kitchen has, with the words that do not change it. «Olio di sesamo» is not one. */
const STAPLE =
  /^(?:sale(?: (?:fino|grosso|marino))?|pepe(?: nero)?(?: macinato)?|olio(?: evo| extra ?vergine)?(?: (?:di |d['’] ?)oliva| evo)?|acqua(?: (?:calda|tiepida|fredda|di cottura))?|salt|(?:black )?pepper|(?:(?:extra[- ]virgin )?olive )?oil|(?:warm |cold |hot )?water)$/

/** Whether an ingredient is only things every kitchen has: never in the list, and said once under the recipes. */
const isStaple = (name: string): boolean =>
  fold(name)
    .split(/\s*(?:,|\s(?:e|and)\s)\s*/)
    .every((one) => STAPLE.test(one.trim()))

/** Words that do not make another thing of an ingredient: «latte intero» is milk, «latte condensato» is not. */
const HARMLESS =
  /^(?:del|della|dello|dei|delle|degli|con|per|the|and|for|fresh|fresc\w*|gross\w*|piccol\w*|grand\w*|medi\w*|matur\w*|inter[oaie]|scremat\w*|parzialmente|grattugiat\w*|tritat\w*|affettat\w*|tagliat\w*|ross[oaie]|bianc\w*|dorat\w*|avanzat\w*|cott[oaie]|crud[oaie]|large|small|medium|ripe|whole|grated|chopped|sliced)$/

/** The words of a thing that tell it from another, without endings: «zucchine» and «zucchina» are the same. */
const roots = (text: string): string[] =>
  (fold(text).match(/\p{L}{3,}/gu) ?? [])
    .filter((word) => !HARMLESS.test(word))
    .map((word) => word.slice(0, Math.max(4, word.length - 1)).replace(/[aeiou]$/, ''))

/** A cut, a piece or a jar: of «petto di pollo» it is the chicken that counts. */
const PIECE =
  /^(?:petto|petti|fett\w+|filett\w+|cosc\w+|fogli\w+|spicchi\w*|ciuff\w+|pezz\w+|cub\w+|scatol\w+|barattol\w+|lattin\w+|confezion\w+|cans?|jars?|breasts?|slices?|cloves?|leaves)$/

/**
 * Whether an ingredient is among the things seen. ! «Latte di cocco» and «latte condensato» are not there because there
 * is milk: every word that means something has to be on the same thing. Better one thing too many to buy.
 */
function isSeen(name: string, seen: string[][]): boolean {
  // How it is cut or kept comes after: «pomodori a cubetti», «tonno in scatola».
  const [thing] = fold(name).split(/\s*[,(]|\s(?:a|al|alla|in|q\.?b)\s/)
  const [head, tail = ''] = thing.split(/\s+(?:di|d['’]|of)\s*(?=\p{L})/u)
  const piece = PIECE.test(head.trim().split(/\s+/)[0])
  const wanted = roots(piece && tail ? tail : `${head} ${tail}`)
  return !wanted.length || seen.some((words) => wanted.every((word) => words.includes(word)))
}

/**
 * Reads what the model wrote about the photo.
 *
 * @param data - `visti` and `ricette`, each one as in a «ricetta» block
 * @param language - `it` or `en`, for the amounts
 * @returns what was seen and the recipes with what is missing, or null when there is nothing to eat
 */
export function fridgeRead(data: Record<string, unknown> | null, language: string): Fridge | null {
  const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])
  const seen = [...new Set(list(data?.visti).map((one) => oneLine(one, RECIPE_LINE_MAX)))]
    .filter(Boolean)
    .slice(0, FRIDGE_SEEN_MAX)
  const words = seen.map(roots)
  const recipes = list(data?.ricette)
    .filter(isObject)
    .flatMap((one): FridgeRecipe[] => {
      const { titolo, persone, ingredienti, passi } = one
      const source = JSON.stringify({ titolo, persone, ingredienti, passi })
      const recipe = parseRecipe(source)
      if (!recipe?.title || !recipe.steps.length) return []
      const names = recipe.ingredients.map((line) => measuredFor(line, 1, language).name)
      const missing = names.filter((name) => !isStaple(name) && !isSeen(name, words))
      return [{ recipe, source, missing: [...new Set(missing)] }]
    })
    // The one that asks for less shopping comes first.
    .sort((a, b) => a.missing.length - b.missing.length)
    .slice(0, FRIDGE_RECIPES_MAX)
  return seen.length && recipes.length ? { seen, recipes } : null
}

/** Everything to buy, each thing once. @param fridge - what was read */
export const toBuy = ({ recipes }: Fridge): string[] =>
  [...new Set(recipes.flatMap(({ missing }) => missing))].slice(0, TICK_PROPOSAL_MAX)

/** The words around the recipes. */
type FridgeWords = {
  seen: (things: string) => string
  all: string
  buy: (things: string) => string
  staples: string
}

/**
 * The answer: what was seen, then each recipe with what is missing under it.
 *
 * @param fridge - what was read
 * @param words - the texts of the language
 * @returns the markdown, with a «ricetta» block for each
 */
export const fridgeText = ({ seen, recipes }: Fridge, words: FridgeWords): string =>
  [
    words.seen(seen.join(', ')),
    ...recipes.flatMap(({ source, missing }) => [
      `\`\`\`ricetta\n${source}\n\`\`\``,
      missing.length ? words.buy(missing.join(', ')) : words.all
    ]),
    words.staples
  ].join('\n\n')
