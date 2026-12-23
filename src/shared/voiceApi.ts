// What the computer's window asks about Piper, the more natural voice for «Read aloud». Window only: never in operations.ts.
import type { Lingua } from './lingue/index'

/** Whether Piper is on this computer, being installed, and why the last installation failed. */
export type PiperState = { installed: boolean; installing: boolean; error?: string }

export type VoiceApi = {
  stato: () => Promise<PiperState>
  /** Downloads Piper and its voices: a few hundred MB, asked by a button. */
  installa: () => Promise<PiperState>
  /** Removes Piper and its voices from this computer. */
  togli: () => Promise<PiperState>
  /**
   * Reads the pieces aloud; false when Piper is not there and the screen must use its own voice. `speed` is 1 for the
   * voice as it is; `turn` names this reading in what `pezzo` hears.
   */
  leggi: (pieces: string[], language: Lingua, options?: { speed: number; turn: number }) => Promise<boolean>
  /** Hears which piece of which reading is about to be played. Returns what stops hearing. */
  pezzo: (listener: (turn: number, index: number) => void) => () => void
  ferma: () => Promise<void>
}
