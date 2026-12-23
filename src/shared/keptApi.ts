// What the interface asks of the computer for the collection of kept things. Part of `LumeApi`.
import type { KeptEntry, KeptKind, KeptThing } from './kept'

/** Something to keep: cells for a sheet or a table, the source for a chart. An empty name takes the chat's title. */
export type ToKeep = {
  kind: KeptKind
  name: string
  grid?: string[][]
  doubts?: [number, number][]
  chart?: string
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
  rinominaTenuta: (id: string, name: string) => Promise<KeptEntry[]>
  togliTenuta: (id: string) => Promise<KeptEntry[]>
}
