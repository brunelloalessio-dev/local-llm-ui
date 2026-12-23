/**
 * Listening to a document: its sentences in order, where each one is, and the place to start again from. Logic only:
 * the voice is in `renderer/src/readAloud.ts`.
 */
import { textPages } from './documentCitations'
import { LISTEN_LETTERS_A_SECOND, LISTEN_PLACES_MAX, LISTEN_SENTENCE_MAX } from './limits'
import type { Lingua } from './lingue/index'
import { isObject, isText } from './validate'

/**
 * A sentence of the document: the part it is in (its place among `textPages`), the page or chapter when the document
 * has them, and how many letters come before it in that part, spaces left out.
 */
export type Sentence = { text: string; part: number; page: number | null; before: number }

/** The speeds the button goes through. */
export const LISTEN_SPEEDS = [1, 1.2, 1.5, 2, 0.8] as const

/** Words that end with a full stop without ending the sentence. */
const SHORTENED =
  /(?:^|[\s(«"'’])(?:dott|dr|sig|sigg|sig\.ra|prof|avv|ing|geom|arch|art|artt|pag|pagg|cap|capp|vol|cfr|es|ecc|n|nr|tel|fig|tab|p|pp|mr|mrs|ms|st|vs|no|e\.g|i\.e|[A-Z])\.\s*$/i

/** The letters of a text without its spaces, which the page may write in another way. */
export const bare = (text: string): string => text.replace(/\s+/g, '')

/** Joins the lines a file broke at its margin; a short line, or one that ends a sentence, stays on its own. */
function unwrapped(paragraph: string): string {
  return paragraph.replace(/([^\n]+)\n(?=\S)/g, (whole, line: string) =>
    line.length > 45 && !/[.!?:;»”"]\s*$/.test(line) ? `${line} ` : whole
  )
}

/** Cuts a sentence too long to be said in one go, at a pause if there is one, otherwise between two words. */
function shortened(sentence: string): string[] {
  const out: string[] = []
  let rest = sentence
  while (rest.length > LISTEN_SENTENCE_MAX) {
    const head = rest.slice(0, LISTEN_SENTENCE_MAX)
    const pause = Math.max(...[', ', '; ', ': ', ') '].map((sign) => head.lastIndexOf(sign) + 1))
    const at = pause > LISTEN_SENTENCE_MAX / 3 ? pause : head.lastIndexOf(' ')
    const cut = at > 0 ? at : LISTEN_SENTENCE_MAX
    out.push(rest.slice(0, cut))
    rest = rest.slice(cut)
  }
  return [...out, rest]
}

/**
 * What cuts a line at its full stops. ! Some browsers have no `Intl.Segmenter`: there a plain rule does it, a full stop
 * before a space and a capital.
 */
function cutter(language: Lingua): (line: string) => string[] {
  if (!('Segmenter' in Intl)) return (line) => line.split(/(?<=[.!?…]["»”’)]*\s+)(?=[\p{Lu}\p{N}"«“‘(])/u)
  const segmenter = new Intl.Segmenter(language, { granularity: 'sentence' })
  return (line) => Array.from(segmenter.segment(line), ({ segment }) => segment)
}

/** The sentences of a piece of text, in order. */
function split(text: string, language: Lingua): string[] {
  const cut = cutter(language)
  return unwrapped(text)
    .split(/\n+/)
    .flatMap((line) => {
      const found: string[] = []
      for (const segment of cut(line)) {
        const last = found.length - 1
        // «Art. 5» and «dott. Rossi» are one sentence with what follows.
        if (last >= 0 && SHORTENED.test(found[last])) found[last] += segment
        else found.push(segment)
      }
      return found
    })
    .flatMap(shortened)
}

/**
 * The sentences of a document. A book starts from its first chapter: what comes before is the list of the chapters
 * Fioca wrote for the model.
 *
 * @param text - the text Fioca read, with its «[pagina N]» or «[capitolo N]»
 * @param language - of the document, for the rules of the full stops
 * @returns the sentences with something to say, in order
 */
export function sentencesOf(text: string, language: Lingua): Sentence[] {
  const parts = textPages(text)
  const book = /^\[capitolo \d/m.test(text)
  return parts.flatMap(({ page, text: words }, part) => {
    if (book && part === 0 && page === null) return []
    let before = 0
    return split(words, language).flatMap((piece) => {
      const start = before
      before += bare(piece).length
      // A row of signs or an empty line has nothing to say.
      return /[\p{L}\p{N}]/u.test(piece) ? [{ text: piece.trim(), part, page, before: start }] : []
    })
  })
}

/**
 * The language a document is written in, from its little words: a voice reads the wrong one very badly.
 *
 * @param text - the text of the document
 * @param otherwise - when the words do not tell
 * @returns the language
 */
export function languageOfText(text: string, otherwise: Lingua): Lingua {
  const words = text.slice(0, 20_000).toLowerCase()
  const count = (pattern: RegExp) => words.match(pattern)?.length ?? 0
  const italian = count(/(?<!\p{L})(?:il|di|che|la|della|è|per|una|sono|con)(?!\p{L})/gu)
  const english = count(/(?<!\p{L})(?:the|of|and|to|is|that|with|was|for|are)(?!\p{L})/gu)
  return Math.max(italian, english) < 5 || italian === english ? otherwise : italian > english ? 'it' : 'en'
}

/**
 * Where a sentence is among the letters of its part, spaces left out. The page on screen can hold a little more or
 * less than the text that was read, so the nearest place to the expected one is taken.
 *
 * @param letters - the letters of the part on screen, without spaces
 * @param sentence - the sentence
 * @returns where it starts and ends, or null when it is not there
 */
export function placeOfSentence(letters: string, sentence: Sentence): { start: number; end: number } | null {
  const wanted = bare(sentence.text)
  if (!wanted) return null
  let best = -1
  for (let at = letters.indexOf(wanted); at >= 0; at = letters.indexOf(wanted, at + 1)) {
    if (best < 0 || Math.abs(at - sentence.before) < Math.abs(best - sentence.before)) best = at
    if (at > sentence.before) break
  }
  return best < 0 ? null : { start: best, end: best + wanted.length }
}

/** Some words selected in a document: their page or chapter, and how many letters come before them in that part. */
export type SelectedWords = { text: string; page?: number; before?: number }

/**
 * The sentence a selection starts in, to listen from there: the place with the same words nearest to the selection, or
 * without them (a selection that runs over a line with only signs) the sentence at that place.
 *
 * @param sentences - of the document
 * @param from - the words selected
 * @returns its place, or -1 when nothing of that part can be read
 */
export function sentenceWith(sentences: Sentence[], from: SelectedWords): number {
  const here = sentences.flatMap((one, index) => (from.page === undefined || one.page === from.page ? [index] : []))
  if (!here.length) return -1
  // The letters of the whole part: a selection may run over the end of a sentence.
  const letters = here.map((index) => bare(sentences[index].text))
  const all = letters.join('')
  const starts: number[] = []
  letters.reduce((sum, { length }) => (starts.push(sum), sum + length), 0)
  const wanted = bare(from.text).slice(0, 40)
  const before = from.before ?? 0
  let best = -1
  for (let at = all.indexOf(wanted); wanted && at >= 0; at = all.indexOf(wanted, at + 1))
    if (best < 0 || Math.abs(at - before) < Math.abs(best - before)) best = at
  if (best >= 0) return here[starts.filter((start) => start <= best).length - 1]
  return here[Math.max(0, here.filter((index) => sentences[index].before <= before).length - 1)]
}

/** How many minutes are left from a sentence on, at least one. */
export function minutesLeft(sentences: Sentence[], at: number, speed: number): number {
  const letters = sentences.slice(at).reduce((sum, { text }) => sum + text.length, 0)
  return Math.max(1, Math.round(letters / LISTEN_LETTERS_A_SECOND / speed / 60))
}

/** Where a device got to in each document: the name with the length of the text, and the sentence. */
export type ListenPlaces = { key: string; at: number }[]

/** The same document wherever it is opened from: its name and how long its text is. */
export const listenKey = (name: string, text: string): string => `${name}·${text.length}`

/** The places kept by the browser, not trusted. @param saved - what was written @returns the good ones */
export function readPlaces(saved: string | null): ListenPlaces {
  try {
    const value: unknown = JSON.parse(saved ?? '[]')
    if (!Array.isArray(value)) return []
    return value
      .filter((item): item is ListenPlaces[number] => isObject(item) && isText(item.key) && Number.isInteger(item.at))
      .filter(({ at }) => at >= 0)
      .slice(0, LISTEN_PLACES_MAX)
  } catch {
    return []
  }
}

/**
 * Puts the place of a document first, or drops it when it was heard to the end.
 *
 * @param places - those kept
 * @param key - the document
 * @param at - the sentence, or null to forget it
 * @returns the new list
 */
export const withPlace = (places: ListenPlaces, key: string, at: number | null): ListenPlaces =>
  [...(at === null ? [] : [{ key, at }]), ...places.filter((place) => place.key !== key)].slice(0, LISTEN_PLACES_MAX)
