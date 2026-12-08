import { howToKeep, expirySentence, expiryWhen, type Expiring } from '../../../../shared/retention'
import { Sheet } from '../common/Sheet'

/**
 * The sheet with the titles of the chats about to be deleted, to open or pin them.
 *
 * @param props.list chats about to be deleted, with the days left
 * @param props.pinnedCount how many chats are already pinned: no more than two
 * @param props.onOpen opens a chat
 * @param props.onPin pins a chat
 * @param props.onClose closes the sheet
 * @returns the sheet
 */
export function ExpiringChats({
  list,
  pinnedCount,
  onOpen,
  onPin,
  onClose
}: {
  list: Expiring[]
  pinnedCount: number
  onOpen: (id: string) => void
  onPin: (id: string) => void
  onClose: () => void
}) {
  return (
    <Sheet
      title="Chat in scadenza"
      subtitle={list.length ? expirySentence(list) : 'Nessuna chat sta per essere cancellata.'}
      onClose={onClose}
    >
      <ul>
        {list.map(({ chat, giorni }) => (
          <li key={chat.id} className="flex items-center gap-3 border-b border-white/10 py-2 last:border-0">
            <button type="button" onClick={() => onOpen(chat.id)} className="min-w-0 flex-1 text-left">
              <span className="block truncate text-sm text-white/90 underline decoration-white/20 underline-offset-2">
                {chat.title}
              </span>
              <span className="block text-xs text-white/50">Si cancella {expiryWhen(giorni)}</span>
            </button>
            <button
              type="button"
              disabled={pinnedCount >= 2}
              onClick={() => onPin(chat.id)}
              aria-label={`Fissa in cima ${chat.title}`}
              className="shrink-0 rounded-full border border-white/20 px-3 py-1.5 text-xs text-white/80 hover:bg-white/10 disabled:opacity-40"
            >
              Fissa in cima
            </button>
          </li>
        ))}
      </ul>
      {list.length > 0 && (
        // Opening it does not change its date: say so, or it looks like it has been saved.
        <p className="mt-3 text-xs leading-5 text-white/55">
          Aprirla non basta a tenerla. {howToKeep(list.length, pinnedCount)}
        </p>
      )}
    </Sheet>
  )
}
