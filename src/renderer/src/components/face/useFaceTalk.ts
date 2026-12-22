// The talk between two people: what each said and its translation. ! Only here, in memory: closing throws it away.
import { useRef, useState } from 'react'
import { languageOf } from '../../../../shared/faceToFace'
import { useLanguage } from '../../language'

/** The two sides of the screen: 0 is the one near the keyboard, 1 the one in front. */
export type Side = 0 | 1

/** Something said: by whom, and its words on each side. The translation is empty while it is being made. */
export type Turn = { id: number; by: Side; texts: [string, string]; problem?: string }

/** The languages the two sides used last, on this device: only their ids. */
const PAIR_KEY = 'lume-face-languages'

/** Reads the languages used last. */
function lastPair(own: string): [string, string] {
  try {
    const [near, far] = JSON.parse(localStorage.getItem(PAIR_KEY) ?? '[]') as unknown[]
    if (languageOf(near) && languageOf(far) && near !== far) return [String(near), String(far)]
  } catch {
    /* the usual pair */
  }
  return [own, own === 'en' ? 'it' : 'en']
}

/**
 * The state of the translator.
 *
 * @returns the languages of the two sides, what was said, whether a translation is being made, and what changes them
 */
export function useFaceTalk() {
  const { lingua, testi } = useLanguage()
  const [pair, setPair] = useState(() => lastPair(lingua))
  const [turns, setTurns] = useState<Turn[]>([])
  const [busy, setBusy] = useState(false)
  const count = useRef(0)

  /** Changes the language of a side; the one of the other side makes them swap. */
  const choose = (side: Side, id: string) => {
    const other = pair[1 - side]
    const next: [string, string] = side === 0 ? [id, other] : [other, id]
    if (id === other) next[1 - side] = pair[side]
    setPair(next)
    // What was said stays in the languages it was said in: under new ones it would make no sense.
    setTurns([])
    try {
      localStorage.setItem(PAIR_KEY, JSON.stringify(next))
    } catch {
      /* next time it starts from the usual pair */
    }
  }

  /**
   * Says something from a side.
   *
   * @param by - who speaks
   * @param text - what is said
   * @returns whether it was translated; when it was not, the words go back to the field
   */
  const say = async (by: Side, text: string): Promise<boolean> => {
    const id = (count.current += 1)
    const texts: [string, string] = by === 0 ? [text, ''] : ['', text]
    setTurns((all) => [...all, { id, by, texts }])
    setBusy(true)
    const result = await window.lume
      .traduciFrase(text, pair[by], pair[1 - by])
      .catch(() => ({ ok: false as const, reason: 'failed' as const }))
    setBusy(false)
    const change = (part: Partial<Turn>) =>
      setTurns((all) => all.map((turn) => (turn.id === id ? { ...turn, ...part } : turn)))
    if (result.ok) change({ texts: by === 0 ? [text, result.text] : [result.text, text] })
    else change({ problem: testi.face.problems[result.reason] })
    return result.ok
  }

  return { pair, choose, turns, say, busy }
}

export type FaceTalk = ReturnType<typeof useFaceTalk>
