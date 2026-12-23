// Reads a photographed paper: first which one it is, then what it says. Two short requests with a schema to a model
// that stays on this computer, beside the reading of the Mac (Vision), which says where the date is and checks the sums.
import type { Doubts } from '../shared/doubleReading'
import { PAPER_TEXT_MAX, PAPER_TIMEOUT_MS } from '../shared/limits'
import { externalService } from '../shared/modelLocation'
import {
  letterFacts,
  NUMBERS_AGAIN,
  numbersRead,
  PAPER_QUESTIONS,
  PAPER_SYSTEM,
  WHICH_PAPER,
  whichPaper,
  type PaperCard,
  type PaperKind
} from '../shared/paper'
import { linesText, type PaperLine } from '../shared/paperLines'
import { checkedFacts, checkedReceipt } from '../shared/paperReading'
import { parseContact } from '../shared/contact'
import type { Settings } from '../shared/types'
import { modelSees } from './modelVision'
import { askPhotos } from './ollama'
import { readPhotoLines } from './visionText'

/** What a paper turned out to be. `other` is any paper without a card of its own. */
export type PaperRead =
  | { kind: 'letter' | 'bill'; card: PaperCard }
  | { kind: 'receipt'; what: string; day: string; cents: number | null; doubts?: Doubts; text: string }
  | { kind: 'contact'; code: string; text: string }
  | { kind: 'other'; text: string }

/** Asks one question about the photos. */
type Ask = (question: { user: string; schema: Record<string, unknown> }) => Promise<string>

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
  return ({ user, schema }) =>
    askPhotos(
      settings,
      model,
      {
        system: PAPER_SYSTEM,
        user: sees ? user : `Testo letto sulla carta:\n${text}\n\n${user}`,
        schema,
        ...(sees && { images: photos })
      },
      AbortSignal.any([signal, AbortSignal.timeout(PAPER_TIMEOUT_MS)])
    ).catch(() => '')
}

/** The numbers of a paper looked at again by the model, only where the Mac does not read. */
const lookAgain = async (ask: Ask, pages: PaperLine[][] | null) =>
  pages ? null : numbersRead(await ask(NUMBERS_AGAIN))

/**
 * Reads a photographed paper.
 *
 * @param settings - the server
 * @param model - the model of the chat
 * @param photos - the photos in base64
 * @param signal - Stop
 * @param readLines - the reader of this computer; null from it when there is none (Windows)
 * @returns what it is and what it says, or null when nothing could read it
 */
export async function readPaper(
  settings: Settings,
  model: string,
  photos: string[],
  signal: AbortSignal,
  readLines: (photos: string[]) => Promise<PaperLine[][] | null> = readPhotoLines
): Promise<PaperRead | null> {
  const lines = await readLines(photos)
  // Nothing read on the photo is like no reader: the numbers are looked at twice by the model.
  const pages = lines?.some((page) => page.length) ? lines : null
  const text = pages ? linesText(pages).slice(0, PAPER_TEXT_MAX) : ''
  const ask = signal.aborted ? null : await photoAsker(settings, model, photos, text || null, signal)
  const kind: PaperKind | null = ask && whichPaper(await ask(WHICH_PAPER))
  if (!ask || !kind || signal.aborted) return null
  if (kind === 'other') return { kind, text }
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
  return { kind, card: { kind, ...checkedFacts(facts, pages, await lookAgain(ask, pages)), text } }
}
