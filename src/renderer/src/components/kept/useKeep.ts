// The «Keep» button of the tables and charts of an answer.
import { useContext, useState } from 'react'
import type { ToKeep } from '../../../../shared/keptApi'
import { useLanguage } from '../../language'
import { OpenChatContext } from '../chat/conversation'

/**
 * Keeps something shown in the open chat.
 *
 * @returns whether it can be kept here, whether it has been, what went wrong, and what keeps it
 */
export function useKeep() {
  const words = useLanguage().testi.kept
  // ! No chat around: the example, or the collection itself, where there is nothing to keep.
  const chatId = useContext(OpenChatContext)?.conversation?.id
  const [kept, setKept] = useState(false)
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  return {
    can: Boolean(chatId),
    kept,
    /** Kept, or on its way: another tap would make a second copy. */
    closed: kept || busy,
    problem,
    keep: async (thing: Omit<ToKeep, 'chatId'>) => {
      setBusy(true)
      const result = await window.lume.tieni({ ...thing, chatId }).catch(() => ({ ok: false, errore: words.failed }))
      setBusy(false)
      setKept(result.ok)
      setProblem(result.ok ? '' : (result.errore ?? words.failed))
    }
  }
}
