import { useEffect, useState } from 'react'
import type { WorkSave } from '../../../../shared/workSave'

/**
 * The state of «Save the work»: the proposal asked to the computer, the files ticked, the message as the
 * person edits it, and the commit made by the click.
 *
 * @param conversationId - the coding chat
 * @returns what the sheet shows and how its buttons act
 */
export function useSaveWork(conversationId: string) {
  const [save, setSave] = useState<WorkSave | null>(null)
  const [ticked, setTicked] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const [problem, setProblem] = useState('')
  const [state, setState] = useState<'reading' | 'ready' | 'busy' | 'done'>('reading')

  useEffect(() => {
    let live = true
    void window.lume.saveWork?.propose(conversationId).then((result) => {
      if (!live) return
      if (!result.ok) return setProblem(result.error)
      setSave(result.save)
      setTicked(result.save.files)
      setMessage(result.save.message)
      setState('ready')
    })
    return () => {
      live = false
    }
  }, [conversationId])

  /** Makes the commit with the files ticked and the message. */
  async function commit() {
    setState('busy')
    setProblem('')
    const result = await window.lume.saveWork?.commit(conversationId, ticked, message)
    if (result?.ok) return setState('done')
    setProblem(result?.error ?? '')
    setState('ready')
  }

  /**
   * Ticks or unticks a file.
   *
   * @param path - the file
   * @param on - true to put it in the commit
   */
  const tick = (path: string, on: boolean) =>
    setTicked((now) => (on ? [...now, path] : now.filter((item) => item !== path)))

  return { save, ticked, tick, message, setMessage, problem, state, commit }
}
