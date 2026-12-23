// What the interface asks of the computer for the collection of kept things. Part of `LumeApi`.
import type { KeptEntry, KeptKind, KeptThing } from './kept'

/** A text being written: see `saveWriting` in `main/writing.ts`. */
export type WritingToSave = {
  id: string
  text: string
  /** The version this editor started from, and the editor. */
  rev: number
  by: string
  /** The proposal this editor has seen, and the text with what is left of it. */
  known?: string
  revised?: string
}

/** The answer to a text saved: `elsewhere` when another screen wrote in it meanwhile. */
export type SavedWriting = { ok: boolean; rev?: number; name?: string; elsewhere?: true; errore?: string }

/** Something to keep: cells for a sheet or a table, the source for a chart, a text. An empty name takes the chat's title. */
export type ToKeep = {
  kind: KeptKind
  name: string
  grid?: string[][]
  doubts?: [number, number][]
  chart?: string
  writing?: { text: string; named?: true }
  chatId?: string
}

/** The collection, from any device. Those that change the list give the new one back. */
export type KeptApi = {
  leggiRaccolta: () => Promise<KeptEntry[]>
  /** One thing with its contents; null when it is gone. */
  apriTenuta: (id: string) => Promise<KeptThing | null>
  tieni: (thing: ToKeep) => Promise<{ ok: boolean; id?: string; errore?: string }>
  /** Writes the cells of a kept sheet again, with the places of those still to check. */
  salvaTenuta: (id: string, grid: string[][], doubts?: [number, number][]) => Promise<{ ok: boolean; errore?: string }>
  /** Writes a text again, with the changes still to decide. */
  salvaTesto: (writing: WritingToSave) => Promise<SavedWriting>
  rinominaTenuta: (id: string, name: string) => Promise<KeptEntry[]>
  togliTenuta: (id: string) => Promise<KeptEntry[]>
}
