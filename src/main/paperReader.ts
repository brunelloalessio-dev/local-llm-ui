// Reads a photographed paper: first which one it is, then what it says. Two short requests with a schema to a model
// that stays on this computer, beside the reading of the Mac (Vision), which says where the date is and checks the sums.
import type { Doubts } from '../shared/doubleReading'
import { PAPER_TEXT_MAX, PAPER_TIMEOUT_MS, TABLE_TIMEOUT_MS } from '../shared/limits'
import { externalService } from '../shared/modelLocation'
import {
  letterFacts,
  NUMBERS_AGAIN,
  numbersRead,
  objectIn,
  PAPER_QUESTIONS,
  PAPER_SYSTEM,
  signQuestion,
  TABLE_AGAIN,
  WHICH_PAPER,
  whichPaper,
  type PaperCard,
  type PaperKind
} from '../shared/paper'
import { linesText, type PaperLine } from '../shared/paperLines'
import { checkedFacts, checkedReceipt, withNotice } from '../shared/paperReading'
import { checkedTable, tableRead, twiceTable, type PhotoTable } from '../shared/photoTable'
import { parseContact } from '../shared/contact'
import { exerciseRead, type Exercise } from '../shared/exercise'
import { fridgeRead, type Fridge } from '../shared/fridge'
import { signRead, type SignLine } from '../shared/signs'
import type { Settings } from '../shared/types'
import { computerLanguage, computerTexts } from './language'
import { modelSees } from './modelVision'
import { askPhotos } from './ollama'
import { readPhotoCodes, readPhotoLines } from './visionText'

/** What a paper turned out to be. `other` is any paper without a card of its own. */
export type PaperRead =
  | { kind: 'letter' | 'bill'; card: PaperCard }
  | { kind: 'receipt'; what: string; day: string; cents: number | null; doubts?: Doubts; text: string }
  | { kind: 'contact'; code: string; text: string }
  | { kind: 'table'; table: PhotoTable; text: string }
  | { kind: 'exercise'; exercise: Exercise; text: string }
  | { kind: 'fridge'; fridge: Fridge }
  | { kind: 'sign'; lines: SignLine[] }
  | { kind: 'other'; text: string }

/** What is not a paper to keep: an exercise, some food, a sign. */
type Thing = Extract<PaperRead, { kind: 'exercise' | 'fridge' | 'sign' }>

/** Asks one question about the photos. */
type Ask = (question: { user: string; schema: Record<string, unknown> }, wait?: number) => Promise<string>

/**
 * What asks the model about some photos, always with the same instructions and the photos first.
 *
 * @param settings - the server
 * @param model - the model of the chat
 * @param photos - the photos in base64
 * @param text - what the Mac read on them, for a model that sees no pictures; null when nothing did
 * @param signal - Stop
 * @returns the function, or null when this model cannot read them or is not on this computer
 */
export async function photoAsker(
  settings: Settings,
  model: string,
  photos: string[],
  text: string | null,
  signal: AbortSignal
): Promise<Ask | null> {
  // ! A photo of a letter never goes to a model somewhere else by this way: there it is an ordinary photo of the chat.
  if (settings.provider === 'openai' || externalService(settings, model) !== null) return null
  const sees = (await modelSees(settings, model)) !== false
  if (!sees && !text) return null
  return ({ user, schema }, wait = PAPER_TIMEOUT_MS) =>
    askPhotos(
      settings,
      model,
      {
        system: PAPER_SYSTEM,
        user: sees ? user : `Testo letto sulla carta:\n${text}\n\n${user}`,
        schema,
        ...(sees && { images: photos })
      },
      AbortSignal.any([signal, AbortSignal.timeout(wait)])
    ).catch(() => '')
}

/** The numbers of a paper looked at again by the model, only where the Mac does not read. */
const lookAgain = async (ask: Ask, pages: PaperLine[][] | null) =>
  pages ? null : numbersRead(await ask(NUMBERS_AGAIN))

/** Copies a table and checks its cells. @returns it, or null when there is no table to copy */
async function readTable(ask: Ask, pages: PaperLine[][] | null): Promise<PhotoTable | null> {
  const copied = tableRead(objectIn(await ask(PAPER_QUESTIONS.table, TABLE_TIMEOUT_MS)))
  if (!copied) return null
  if (pages) return checkedTable(copied, pages)
  return twiceTable(copied, tableRead(objectIn(await ask(TABLE_AGAIN, TABLE_TIMEOUT_MS))))
}

/**
 * Reads an exercise, a fridge or a sign.
 *
 * @param kind - which one
 * @param ask - asks the model about the photo
 * @param text - what the Mac read
 * @returns it, or null when there is nothing of the kind: the model then answers as for any photo
 */
async function readThing(kind: Thing['kind'], ask: Ask, text: string): Promise<Thing | null> {
  const language = computerLanguage()
  if (kind === 'exercise') {
    const start = computerTexts().paper.exercise.start
    const exercise = exerciseRead(objectIn(await ask(PAPER_QUESTIONS.exercise)), start)
    return exercise && { kind, exercise, text }
  }
  if (kind === 'fridge') {
    const fridge = fridgeRead(objectIn(await ask(PAPER_QUESTIONS.fridge, TABLE_TIMEOUT_MS)), language)
    return fridge && { kind, fridge }
  }
  const lines = signRead(objectIn(await ask(signQuestion(language), TABLE_TIMEOUT_MS)), language)
  return lines && { kind, lines }
}

/** What reads the lines of some photos; null from it where this computer has none (Windows). */
type ReadLines = (photos: string[]) => Promise<PaperLine[][] | null>

/**
 * Reads a photographed paper.
 *
 * @param settings - the server
 * @param model - the model of the chat
 * @param photos - the photos in base64
 * @param signal - Stop
 * @param options - `known`, the kind when the person already said it; `readLines`, the reader of this computer
 * @returns what it is and what it says, or null when nothing could read it
 */
export async function readPaper(
  settings: Settings,
  model: string,
  photos: string[],
  signal: AbortSignal,
  { known, readLines = readPhotoLines }: { known?: PaperKind; readLines?: ReadLines } = {}
): Promise<PaperRead | null> {
  const lines = await readLines(photos)
  // Nothing read on the photo is like no reader: the numbers are looked at twice by the model.
  const pages = lines?.some((page) => page.length) ? lines : null
  const text = pages ? linesText(pages).slice(0, PAPER_TEXT_MAX) : ''
  const ask = signal.aborted ? null : await photoAsker(settings, model, photos, text || null, signal)
  const kind: PaperKind | null = ask && (known ?? whichPaper(await ask(WHICH_PAPER)))
  if (!ask || !kind || signal.aborted) return null
  if (kind === 'other') return { kind, text }
  if (kind === 'exercise' || kind === 'fridge' || kind === 'sign')
    return (await readThing(kind, ask, text)) ?? { kind: 'other', text }
  if (kind === 'table') {
    const table = await readTable(ask, pages)
    // A list in one column, or notes: the model answers as for any other photo.
    return table ? { kind, table, text } : { kind: 'other', text }
  }
  const raw = await ask(PAPER_QUESTIONS[kind])
  if (kind === 'contact') return parseContact(raw) ? { kind, code: raw.trim(), text } : null
  if (kind === 'receipt') {
    const seen = numbersRead(raw)
    if (!seen && !pages) return null
    const checked = checkedReceipt(pages && text, seen, new Date(), await lookAgain(ask, pages))
    return { kind, what: seen?.what ?? '', ...checked, text }
  }
  const facts = letterFacts(raw)
  if (!facts) return null
  const checked = checkedFacts(facts, pages, await lookAgain(ask, pages))
  return { kind, card: { kind, ...withNotice(checked, await readPhotoCodes(photos), text), text } }
}
