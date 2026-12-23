/**
 * «Traduci quello che vedo»: a menu or a sign photographed, with the translation under each line. The program keeps the
 * pairs together and marks a translation with a number that is not on the line it is of. Logic only.
 */
import { SIGN_LINE_MAX, SIGN_LINES_MAX } from './limits'
import { numbersIn } from './photoTable'
import { isObject, oneLine } from './validate'

/** One line and its translation. `doubt`: the translation says a number that the line does not. */
export type SignLine = { original: string; translated: string; doubt?: true }

/** The words that ask for it beside a photo. */
const ASKS =
  /(?<!\p{L})(?:tradu(?:ci|cimi|rre|zione)|translate|translation|cosa c['’]?[eè]['’]? scritto|what does (?:it|this) say)(?!\p{L})/iu

/** «in francese», «into German»: another language than that of who reads is asked to the model as usual. */
const INTO: Record<string, RegExp> = {
  it: /(?<!\p{L})(?:in(?: lingua)?|into|to) (?!italian[oa]?(?!\p{L}))(?:\p{L}+(?:ese|esco|olo|eco|abo|usso|urco|eno|ano|uto|indi|ish|ench|erman|alian|inese|ino|ico|ax))(?!\p{L})/iu,
  en: /(?<!\p{L})(?:in(?: lingua)?|into|to) (?!(?:english|inglese)(?!\p{L}))(?:\p{L}+(?:ese|esco|olo|eco|abo|usso|urco|eno|ano|ish|ench|erman|alian|ussian|abic|reek))(?!\p{L})/iu
}

/**
 * Whether a message asks to translate the photo into the language of who reads.
 *
 * @param text - what the person wrote
 * @param language - that language, `it` or `en`
 * @returns false also when it names another language
 */
export const asksSign = (text: string, language: string): boolean => ASKS.test(text) && !INTO[language]?.test(text)

/** Without the signs that would become a link, a picture or a list in the answer. */
const plain = (value: unknown): string =>
  oneLine(value, SIGN_LINE_MAX)
    .replace(/[*_`[\]<>#|\\]/g, '')
    .trim()

/** The name of a language in its first letters, as the model may write it. */
const OWN: Record<string, RegExp> = { it: /^\s*(?:ital|it\b)/i, en: /^\s*(?:ingl|engl|en\b)/i }

/**
 * Reads what the model wrote about a sign.
 *
 * @param data - `lingua` and `righe`, each with `originale` and `traduzione`
 * @param language - the language of who reads, `it` or `en`
 * @returns the lines in order, or null when there is nothing to translate
 */
export function signRead(data: Record<string, unknown> | null, language: string): SignLine[] | null {
  if (!data || !Array.isArray(data.righe) || OWN[language]?.test(oneLine(data.lingua, 40))) return null
  const lines = data.righe
    .filter(isObject)
    .map(({ originale, traduzione }): SignLine => {
      const [original, translated] = [plain(originale), plain(traduzione)]
      const known = new Set(numbersIn(original))
      // «Two eggs» may become «2 uova»: a small number in digits is not a price made up.
      const made = numbersIn(translated).some((number) => !known.has(number) && !/^\d$/.test(number))
      return { original, translated, ...(made && { doubt: true as const }) }
    })
    .filter(({ original }) => original)
    .slice(0, SIGN_LINES_MAX)
  return lines.some(({ original, translated }) => translated && translated !== original) ? lines : null
}

/**
 * The answer: each line in bold with its translation right under it.
 *
 * @param lines - the lines
 * @param check - said beside a translation to look at again
 * @returns the markdown
 */
export const signText = (lines: SignLine[], check: string): string =>
  lines
    .map(({ original, translated, doubt }) =>
      translated && translated !== original
        ? `**${original}**  \n${translated}${doubt ? ` *(${check})*` : ''}`
        : `**${original}**`
    )
    .join('\n\n')
