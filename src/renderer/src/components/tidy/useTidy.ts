import { useEffect, useState } from 'react'
import type { TidyItem, TidyState } from '../../../../shared/tidy'
import { useLanguage } from '../../language'

/** What is going on: files being read (how many of how many), or moving. */
type Work = { read: number; total: number } | 'moving' | null

/** Those that begin with a tick: a proposal without a doubt. */
const sure = (items: TidyItem[]) => new Set(items.filter(({ name, doubt }) => name && !doubt).map(({ id }) => id))

/**
 * The folder being tidied: what is proposed, which files have a tick, and the commands.
 *
 * @returns the state of the computer (null until it is known), and what the buttons do
 */
export function useTidy() {
  const api = window.lume.tidy
  const words = useLanguage().testi.tidy
  const [state, setState] = useState<TidyState | null>(null)
  const [ticked, setTicked] = useState<Set<number>>(new Set())
  const [work, setWork] = useState<Work>(null)
  const [said, setSaid] = useState('')

  useEffect(() => {
    void api?.state().then((next) => {
      setState(next)
      setTicked(sure(next.items))
    })
    const unhear = api?.onPart((read, total) => setWork((now) => (now && now !== 'moving' ? { read, total } : now)))
    return () => {
      unhear?.()
      // Closing the sheet stops the model: what it had read is still there when it opens again.
      api?.stop()
    }
  }, [api])

  /** Does something, and shows how the folder is afterwards. */
  const run = async (what: Work, call: Promise<TidyState> | undefined): Promise<TidyState | null> => {
    setWork(what)
    setSaid('')
    const next = (await call?.catch(() => null)) ?? null
    setWork(null)
    if (next) {
      setState(next)
      setTicked(sure(next.items))
    }
    return next
  }

  return {
    state,
    ticked,
    work,
    said,
    /** Gives a tick to some files together, or takes it away. */
    tick: (ids: number[], on: boolean) =>
      setTicked((now) => {
        const next = new Set(now)
        for (const id of ids)
          if (on) next.add(id)
          else next.delete(id)
        return next
      }),
    pick: (which: 'from' | 'to') => void run(null, api?.pick(which)),
    read: () => void run({ read: 0, total: state?.from?.files ?? 0 }, api?.read()),
    stop: () => api?.stop(),
    move: async () => {
      const call = api?.move([...ticked])
      await run('moving', call)
      const result = (await call?.catch(() => null))?.result
      if (result) setSaid(words.moved(result))
    },
    undo: async () => {
      const call = api?.undo()
      await run('moving', call)
      const result = (await call?.catch(() => null))?.result
      if (result) setSaid(words.undone(result))
    }
  }
}
