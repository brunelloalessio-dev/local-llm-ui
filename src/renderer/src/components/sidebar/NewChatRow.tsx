import { Ghost, Plus } from 'lucide-react'
import { useLanguage } from '../../language'
import { useSidebarCommands } from './sidebarState'
import { Hint } from '../common/Hint'

/**
 * The «New chat» button with, beside it, the ghost that starts a temporary chat (one that is not
 * saved). No props.
 *
 * @returns the row
 */
export function NewChatRow() {
  const labels = useLanguage().testi.barra
  const { onNew, onNewTemporary } = useSidebarCommands()
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={onNew}
        className="press flex min-w-0 flex-1 items-center gap-2 rounded-2xl px-3 py-3 text-left text-base text-white hover:bg-white/10 md:rounded-xl md:px-2.5 md:py-2 md:text-sm"
      >
        <Plus size={16} strokeWidth={1.75} />
        {labels.nuovaChat}
      </button>
      <Hint text={labels.chatTemporanea}>
        <button
          type="button"
          onClick={onNewTemporary}
          aria-label={labels.chatTemporanea}

          className="press grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-ghost hover:bg-white/10 md:h-9 md:w-9 md:rounded-xl"
        >
          <Ghost size={17} strokeWidth={1.75} />
        </button>
      </Hint>
    </div>
  )
}
