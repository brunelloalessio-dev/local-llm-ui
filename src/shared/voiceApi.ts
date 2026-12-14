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
  /** Reads the pieces aloud; false when Piper is not there and the screen must use its own voice. */
  leggi: (pieces: string[], language: Lingua) => Promise<boolean>
  ferma: () => Promise<void>
}
