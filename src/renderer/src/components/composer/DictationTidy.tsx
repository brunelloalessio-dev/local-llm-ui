import { useState } from 'react'
import { canTidy, tidyPrompt, tidyResult } from '../../../../shared/dictationTidy'
import { useLanguage } from '../../language'
import { useMessageBox, useOpenChat } from '../chat/conversation'

/**
 * Under the box, after a dictation: the «Tidy up» chip. It asks the everyday model to take out hesitations and
 * add punctuation, then shows the text as it was said and as it is tidied, to take or to leave. Nothing changes
 * in the box until «Use the tidied text». The helper chat the question makes is deleted at once.
 *
 * @param props.heard what was dictated in the last go
 * @param props.onDone forgets it: the chip goes away
 * @returns the chip or the comparison, or nothing
 */
export function DictationTidy({ heard, onDone }: { heard: string; onDone: () => void }) {
  const words = useLanguage().testi.dettatura
  const { draft, onDraft } = useMessageBox()
  const { busy } = useOpenChat()
  const [state, setState] = useState<'idle' | 'working' | 'failed'>('idle')
  const [after, setAfter] = useState('')
  // The piece must still be in the box as it was heard: if it was edited, the chip has nothing to replace.
  if (!heard || busy || !canTidy(heard) || !draft.includes(heard)) return null

  /** Asks the model, then forgets the chat the question made. */
  async function tidy() {
    setState('working')
    let text = ''
    try {
      const result = await window.lume.chiedi(tidyPrompt(heard))
      if (result.chatId)
        void window.lume.deleteConversation(result.chatId).then(() => window.lume.eliminaDalCestino(result.chatId!))
      text = result.ok ? tidyResult(result.answer) : ''
    } catch {
      text = ''
    }
    if (!text) {
      setState('failed')
      return
    }
    setAfter(text)
    setState('idle')
  }

  /** Puts the tidied piece where the dictated one was. */
  function use() {
    onDraft(draft.replace(heard, () => after))
    reset()
  }

  /** Leaves the text as it is. */
  function reset() {
    setAfter('')
    setState('idle')
    onDone()
  }

  if (after)
    return (
      <div className="space-y-2 px-3 pt-2 text-sm" role="status">
        <p className="text-xs text-white/70">{words.tidyBefore}</p>
        <p className="whitespace-pre-wrap break-words">{heard}</p>
        <p className="text-xs text-white/70">{words.tidyAfter}</p>
        <p className="whitespace-pre-wrap break-words">{after}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-solid" onClick={use}>
            {words.tidyUse}
          </button>
          <button type="button" className="btn btn-outline" onClick={reset}>
            {words.tidyKeep}
          </button>
        </div>
      </div>
    )
  return (
    <div className="px-3 pt-2">
      <button type="button" className="btn btn-outline" disabled={state === 'working'} onClick={() => void tidy()}>
        {state === 'working' ? words.tidying : words.tidy}
      </button>
      {state === 'failed' && <p className="pt-1 text-xs text-red-300">{words.tidyFailed}</p>}
    </div>
  )
}
