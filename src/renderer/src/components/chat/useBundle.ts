// The card of «Do it all»: which things are ticked, what was corrected on each, and what the click does.
import { useState } from 'react'
import { openActions, type Bundle, type BundleAction, type BundlePick } from '../../../../shared/bundle'
import { useReadyFrame } from '../../app/appFrame'
import { useLanguage } from '../../language'
import { useAnswer } from './answerView'
import { useOpenChat } from './conversation'
import { copyText } from './share'

/** What was corrected on a row, before the click. */
export type RowEdit = Omit<BundlePick, 'index'>

/**
 * @param bundle the card
 * @returns the things in sight, the ticked ones, the corrections, what went wrong, and `run` and `drop`
 */
export function useBundle(bundle: Bundle) {
  const words = useLanguage().testi.bundle
  const { mergeSnapshot } = useReadyFrame()
  const { message } = useAnswer()
  const { conversation } = useOpenChat()
  const [left, setLeft] = useState<ReadonlySet<number>>(new Set())
  const [edits, setEdits] = useState<Record<number, RowEdit>>({})
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const open = openActions(bundle)
  const chosen = open.filter((index) => !left.has(index))

  /** Sends the ticked things; an empty list drops the card. */
  async function decide(picks: BundlePick[]) {
    setBusy(true)
    const done = await window.lume.decidiTutto(conversation?.id ?? '', message.id, picks).catch(() => null)
    if (done?.state) mergeSnapshot(done.state)
    setBusy(false)
    setProblem(done ? '' : words.failed)
  }

  return {
    chosen,
    edits,
    busy,
    problem,
    /** Whether the click was already made once: what is left is only what failed. */
    tried: bundle.actions.some(({ state }) => state === 'done' || state === 'failed'),
    toggle: (index: number) =>
      setLeft((before) => new Set(before.has(index) ? [...before].filter((one) => one !== index) : [...before, index])),
    edit: (index: number, change: RowEdit) =>
      setEdits((before) => ({ ...before, [index]: { ...before[index], ...change } })),
    run: () => {
      // ! The copy is made inside the click: a browser refuses it a moment later.
      const uncopied = chosen.filter((index) => {
        const action: BundleAction = bundle.actions[index]
        return action.kind === 'message' && !copyText(edits[index]?.text ?? action.text)
      })
      const picks = chosen.filter((index) => !uncopied.includes(index)).map((index) => ({ index, ...edits[index] }))
      if (!picks.length) return setProblem(words.copyFailed)
      void decide(picks)
    },
    drop: () => void decide([])
  }
}

export type BundlePicks = ReturnType<typeof useBundle>
