import { ChevronDown } from 'lucide-react'
import { useChatCommands, useOpenChat } from './conversation'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { TOOL } from './ToolbarMenu'
import { usePopover } from '../common/usePopover'

/**
 * The «Retry» button of the last answer, with an arrow that opens the models installed on the
 * computer: the answer is then redone with the one picked, and the chat keeps using it.
 * The arrow shows only when there is more than one model to pick from.
 */
export function RetryMenu() {
  const { onRetryLast } = useChatCommands()
  const { conversation, status } = useOpenChat()
  const labels = useLanguage().testi.chat
  const { open, setOpen, box } = usePopover()
  const models = status?.models ?? []
  const others = models.filter((name) => name !== conversation?.model)
  return (
    <div ref={box} className="relative flex">
      <button type="button" onClick={() => onRetryLast()} className={TOOL}>
        {labels.retry}
      </button>
      {others.length > 0 && (
        <Hint text={labels.retryWith}>
          <button
            type="button"
            aria-label={labels.retryWith}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
            className={`${TOOL} -ml-1.5 px-2`}
          >
            <ChevronDown size={14} />
          </button>
        </Hint>
      )}
      {open && (
        <div
          role="menu"
          className="absolute bottom-full left-0 z-20 mb-1 min-w-48 rounded-xl border border-white/10 bg-overlay p-1 shadow-xl"
        >
          <p className="px-2 py-1 text-micro text-white/70">{labels.retryWith}</p>
          {others.map((name) => (
            <button
              key={name}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                onRetryLast(name)
              }}
              className="block w-full truncate rounded-lg px-2 py-1.5 text-left text-sm text-white hover:bg-white/10"
            >
              {name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
