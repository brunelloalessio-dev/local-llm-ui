/**
 * The «lettera» block of an answer: a letter for the post, to correct on its card and save as PDF or Word. The model
 * writes the words; Fioca takes away the addresses and numbers nobody gave it, puts the date and lays it out.
 * Logic only.
 */
import { LETTER_ADDRESS_MAX, LETTER_BODY_MAX, LETTER_LINE_MAX } from './limits'
import { boundedText, isObject, isText, oneLine } from './validate'

/** A letter. Sender and recipient are one line for the name and the others for the address. */
export type Letter = {
  sender: string
  recipient: string
  place: string
  date: string
  subject: string
  body: string
  closing: string
}

/** What the person still has to write. `unsure`: something is there that only the model knows the source of. */
export type LetterGaps = { sender: boolean; recipient: boolean; number: boolean; unsure: boolean }

/** What stands for a number to be written by hand. */
export const LETTER_BLANK = '________'

/** How many other words may stand between those of an address, where the person wrote it. */
const ADDRESS_SLACK = 6

/** Something between brackets that waits to be filled in: «[Indirizzo]». */
const PLACEHOLDER = /\[[^\]\n]{1,80}\]/g
/** The words that make a line an address. */
const STREET =
  /(?<!\p{L})(?:via|viale|piazza|piazzale|corso|largo|vicolo|strada|località|street|road|avenue|square)(?!\p{L})/iu
/** A code with at least five letters or figures, one of them a figure: a contract, a customer, a policy. */
const CODE = /(?<![\p{L}\d]|\d[.,/-])(?:nr?\.)?(?=[\p{L}./-]*\d)[A-Z0-9][A-Z0-9./-]{3,}[A-Z0-9](?![\p{L}\d])/giu
/** The same written in groups, as an IBAN or a phone number often is: «IT60 X054 2811 …», «02 1234 5678». */
const GROUPED = /(?<![\p{L}\d])(?:[A-Z]{2}\d{2}|\+?\d{2,4})(?: [A-Z\d]{2,4}){2,}(?![\p{L}\d])/gu
/** Dates, hours and sums look like codes and are not. */
const NOT_CODE =
  /^(?:\d{1,2}[./-]\d{1,2}|\d+\.\d{2}|\d{1,2}[./-]\d{1,2}[./-]\d{2,4}|\d{4}-\d{2}-\d{2}|\d{1,3}(?:\.\d{3})+|20\d\d[/-](?:20)?\d\d)$/

/** Before a law the figures are its number: «D.Lgs. 206/2005». */
const LAW =
  /(?:legge|decreto|d\.\s?lgs\.?|d\.\s?l\.|artt?\.|direttiva|regolamento|law|act|directive)(?:[^.\n]|(?<=\bnr?)\.){0,20}$/i

/** A last line of the text that is a greeting: the closing has its own place. */
const GREETING =
  /^(?:cordiali|distinti|cordialmente|cordialità|in fede|sincerely|yours|kind regards|best regards|regards).{0,40}$/i

/**
 * An address as written by the model: a text, or one line for each item. ! gemma4 writes it all on one line with
 * commas (22/12/2026): each piece gets its own, but for the number of the street after its comma.
 */
const lines = (value: unknown): string =>
  (Array.isArray(value) ? value.filter(isText).join('\n') : isText(value) ? value : '')
    .replace(/,\s+(?!\d{1,4}(?!\d))/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n')
    .slice(0, LETTER_ADDRESS_MAX)

/** A text with only its letters and figures, to compare what is written in two ways. */
const bare = (text: string): string => text.toLowerCase().replace(/[^\p{L}\d]+/gu, '')

/** The parts of a letter written as «mittente: …», one to a line. */
const HEADING = /^\s*"?(mittente|destinatario|luogo|data|oggetto|chiusura|testo)"?\s*:\s*(.*)$/i

/**
 * A letter written as plain text: a heading for each part, then the words. ! gemma4 does it about half of the times,
 * even when told to write JSON (22/12/2026).
 *
 * @param source - the block
 * @returns the parts, or null when it does not start with a heading
 */
function plainLetter(source: string): Record<string, string> | null {
  const parts: Record<string, string> = {}
  const rows = source.trim().split('\n')
  if (!HEADING.test(rows[0])) return null
  let part = ''
  for (const row of rows) {
    const [, name, rest] = (part === 'testo' ? null : HEADING.exec(row)) ?? []
    if (name) {
      part = name.toLowerCase()
      parts[part] = rest
    } else if (!row.trim() && part !== 'testo') part = 'testo'
    else parts[part] = parts[part] === undefined ? row : `${parts[part]}\n${row}`
  }
  return parts
}

/** The JSON of a block, or null. */
function jsonOf(source: string): unknown {
  try {
    return JSON.parse(source)
  } catch {
    return null
  }
}

/**
 * Reads a «lettera» block. Place and date are left empty: Fioca puts them.
 *
 * @param source - the JSON the model wrote: `mittente`, `destinatario`, `oggetto`, `testo`, `chiusura`,
 * or the same as plain text
 * @returns the letter, or null when there is no text
 */
export function parseLetter(source: string): Letter | null {
  const parsed = jsonOf(source) ?? plainLetter(source)
  if (!isObject(parsed) || !isText(parsed.testo)) return null
  const sender = lines(parsed.mittente)
  const closing = isText(parsed.chiusura) ? oneLine(parsed.chiusura.trim().split('\n')[0], LETTER_LINE_MAX) : ''
  // The model often signs the text too: closing and name have their own place on the paper.
  const body = parsed.testo.trim().split('\n')
  const ends = [closing, sender.split('\n')[0]].map(bare).filter(Boolean)
  /** Whether the last line says what is printed under the text anyway. */
  const spare = (line: string) => !line || ends.includes(bare(line)) || GREETING.test(line)
  while (body.length > 1 && spare(body[body.length - 1].trim())) body.pop()
  const text = body.join('\n').slice(0, LETTER_BODY_MAX)
  if (!text) return null
  return {
    sender,
    recipient: lines(parsed.destinatario),
    place: '',
    date: '',
    subject: oneLine(parsed.oggetto, LETTER_LINE_MAX),
    body: text,
    closing
  }
}

/** Whether a sender or a recipient has somewhere to be reached: a street, or a postcode. */
const hasAddress = (text: string): boolean => STREET.test(text) || /\b\d{5}\b/.test(text)

/**
 * Takes away what the model made up: the lines of an address, and the codes in the text, that nobody wrote.
 *
 * @param letter - the letter as the model wrote it
 * @param known - everything the person wrote or attached in the chat, and their notes
 * @param loose - true when the model read something else (a photo, a search): then nothing goes, and a warning says so
 * @returns the letter, and what is left to write by hand
 */
export function checkLetter(letter: Letter, known: string, loose: boolean): { letter: Letter; missing: LetterGaps } {
  const words = known.toLowerCase().match(/\p{L}+|\d+/gu) ?? []
  const all = bare(known)
  let unsure = false
  /** Whether a doubtful piece stays: known, or from somewhere the card cannot see. */
  const stays = (isKnown: boolean): boolean => {
    if (isKnown) return true
    if (loose) unsure = true
    return loose
  }
  /** Whether the words of a line are near each other in what was written: «via Roma» here and «30» there are not it. */
  const together = (line: string): boolean => {
    const wanted: string[] = line.toLowerCase().match(/\p{L}{3,}|\d+/gu) ?? []
    return words.some((word, at) => {
      if (!wanted.includes(word)) return false
      const near = words.slice(at, at + wanted.length + ADDRESS_SLACK)
      return wanted.every((one) => near.includes(one))
    })
  }
  /** A text without the codes nobody wrote. */
  const withoutCodes = (text: string): string =>
    text
      .replace(PLACEHOLDER, LETTER_BLANK)
      .replace(GROUPED, (found) => (stays(all.includes(bare(found))) ? found : LETTER_BLANK))
      .replace(CODE, (found: string, at: number, whole: string) => {
        const [before] = /^(?:nr?\.)?/i.exec(found) ?? ['']
        const code = found.slice(before.length)
        const plain = NOT_CODE.test(code) || LAW.test(whole.slice(0, at))
        return plain || stays(all.includes(bare(code))) ? found : `${before}${LETTER_BLANK}`
      })
  /** An address without the lines nobody wrote. A name alone is left: it is what was asked. */
  const checked = (address: string): string =>
    address
      .replace(PLACEHOLDER, '')
      .split('\n')
      .map((line) => line.replace(/^[\s,;-]+|[\s,;-]+$/g, ''))
      .filter((line) => {
        if (!line) return false
        if (!/[\d@]/.test(line) && !STREET.test(line)) return true
        return stays(together(line))
      })
      .join('\n')
  const [subject, body] = [withoutCodes(letter.subject), withoutCodes(letter.body)]
  const [sender, recipient] = [checked(letter.sender), checked(letter.recipient)]
  return {
    letter: { ...letter, sender, recipient, subject, body },
    missing: {
      sender: !hasAddress(sender),
      recipient: !hasAddress(recipient),
      number: `${subject}${body}`.includes(LETTER_BLANK),
      unsure
    }
  }
}

/**
 * What is still to write after the person corrected the letter.
 *
 * @param letter - the letter as it is on the card
 * @param unsure - whether something in it had no known source
 * @returns the gaps
 */
export const letterGaps = (letter: Letter, unsure: boolean): LetterGaps => ({
  sender: !hasAddress(letter.sender),
  recipient: !hasAddress(letter.recipient),
  number: `${letter.subject}${letter.body}`.includes(LETTER_BLANK),
  unsure
})

/**
 * The town a letter is sent from: the one after the postcode of the sender.
 *
 * @param sender - name and address
 * @returns the town, or an empty text
 * @example placeOf('Mario Rossi\n20121 Milano (MI)') // 'Milano'
 */
export const placeOf = (sender: string): string =>
  /\b\d{5}\s+([\p{L}'’ -]+)/u
    .exec(sender)?.[1]
    .trim()
    // The province, also without its brackets: «Milano MI».
    .replace(/\s+[A-Z]{2}$/, '') ?? ''

/**
 * Whether a letter ends a contract, so that its last day matters.
 *
 * @param letter - the letter
 * @returns true when its subject or its text speaks of it
 */
export const isCancellation = ({ subject, body }: Letter): boolean =>
  /disdett|disdic|disdir|recess|recedere|cancel|terminat/i.test(`${subject}\n${body}`)

/**
 * Reads what a page asks to print, not trusted.
 *
 * @param value - the letter as corrected on the card
 * @returns it, or null when a part is missing or too long
 */
export function letterRequest(value: unknown): Letter | null {
  if (!isObject(value)) return null
  const most: Record<keyof Letter, number> = {
    sender: LETTER_ADDRESS_MAX,
    recipient: LETTER_ADDRESS_MAX,
    place: LETTER_LINE_MAX,
    date: LETTER_LINE_MAX,
    subject: LETTER_LINE_MAX,
    body: LETTER_BODY_MAX,
    closing: LETTER_LINE_MAX
  }
  const names = Object.keys(most) as (keyof Letter)[]
  if (names.some((name) => !isText(value[name]) || (value[name] as string).length > most[name])) return null
  return Object.fromEntries(names.map((name) => [name, boundedText(value[name], most[name])])) as Letter
}

/** The line above the subject: «Milano, 22 dicembre 2026». */
export const placeAndDate = ({ place, date }: Letter): string => [place, date].filter((part) => part.trim()).join(', ')

/**
 * The line of the subject, with its name in front: «Oggetto: Disdetta».
 *
 * @param letter - the letter
 * @param word - «Oggetto» in the language of the screen
 * @returns the line, or an empty text; a subject that already says it stays as it is
 */
export const subjectLine = ({ subject }: Letter, word: string): string =>
  !subject.trim() || /^(?:oggetto|subject|re)\s*:/i.test(subject.trim()) ? subject.trim() : `${word}: ${subject.trim()}`

/** The name under the closing: the first line of the sender. */
export const signerOf = ({ sender }: Letter): string => sender.split('\n')[0].trim()
