import { useLanguage } from '../../language'
import { useChatChoices, useOpenChat } from '../chat/conversation'
import type { Writing } from './useWriting'

/**
 * Under the text: how many changes wait, with «Reject all» and «Accept all»; with none, who reads the text.
 *
 * @param props.writing the open text
 * @returns the row
 */
export function WritingFoot({ writing }: { writing: Writing }) {
  const words = useLanguage().testi.writing
  const { external } = useChatChoices()
  const { waiting, notice, wide, decideAll } = writing
  const { conversation } = useOpenChat()
  // Where the text does not go with the messages (`prepareTurn`) it must not say that it does.
  const unread = conversation?.temporary || conversation?.automatic || (conversation && conversation.mode !== 'chat')
  const rest = unread ? words.unread : external ? words.readOnline(external) : words.read
  return (
    <div className="flex min-h-14 flex-wrap items-center gap-2 border-t border-white/10 px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      <p role="status" className="min-w-0 flex-1 text-xs text-white/70">
        {[notice, waiting ? words.waiting(waiting) : wide ? rest : words.onlyDecide].filter(Boolean).join(' · ')}
      </p>
      {waiting > 0 && (
        <>
          <button type="button" onClick={() => decideAll(false)} className="btn btn-ghost">
            {words.rejectAll}
          </button>
          <button type="button" onClick={() => decideAll(true)} className="btn btn-outline">
            {words.acceptAll}
          </button>
        </>
      )}
    </div>
  )
}
