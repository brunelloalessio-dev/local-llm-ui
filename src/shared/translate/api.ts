/** The translation of a whole document, as the window sees it. One at a time, and only from the window. */
import type { TranslationDoubt } from './units'

/** A paragraph to look at. */
export type DoubtfulPiece = { source: string; translated: string; why: TranslationDoubt }

/** Why it does not go on: the file has no text or cannot be read, the model is online or does not answer. */
export type TranslateProblem = 'unreadable' | 'noText' | 'tooLong' | 'locked' | 'online' | 'model'

export type TranslateState = {
  /** `ready`: a file was picked. `stopped`: halfway, to be taken up again. */
  phase: 'none' | 'ready' | 'running' | 'stopped' | 'done'
  name: string
  /** The language it is translated into, by its id; empty until it starts. */
  language: string
  /** Paragraphs, and how many are translated. */
  total: number
  done: number
  /** The first ones to look at, and how many there are. */
  doubts: DoubtfulPiece[]
  doubtful: number
  /** Pages of a PDF with no text that could be read: they are not in the translation. */
  unread: number
  problem?: TranslateProblem
}

/** Only the window: the file is picked with the dialog of the system, and saved with it. */
export type TranslateApi = {
  state: () => Promise<TranslateState>
  pick: () => Promise<TranslateState>
  start: (language: string) => Promise<TranslateState>
  stop: () => Promise<TranslateState>
  /** Writes the Word file where the person says. */
  save: () => Promise<{ ok: boolean; path?: string; canceled?: boolean }>
  onState: (listener: (state: TranslateState) => void) => () => void
}
