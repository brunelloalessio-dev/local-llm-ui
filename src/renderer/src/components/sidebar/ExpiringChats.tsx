import { howToKeep, expirySentence, expiryWhen } from '../../../../shared/retention'
import { useLanguage } from '../../language'
import { computerLine } from '../chat/computerLine'
import { CloseSheetContext } from '../common/closeSheet'
import { Sheet } from '../common/Sheet'
import { useExpiry } from './sidebarState'

/**
 * The sheet with the titles of the chats about to be deleted, to open or pin them.
 * With no props: it reads `useExpiry`.
 *
 * @returns the sheet
 */
export function ExpiringChats() {
  const { list, pinnedCount, onOpen, onPin, onClose } = useExpiry()
  const { testi: all } = useLanguage()
  const texts = all.expiry
  return (
    <CloseSheetContext.Provider value={onClose}>
      <Sheet title={texts.title} subtitle={list.length ? expirySentence(list, texts) : texts.none}>
        <ul>
          {list.map(({ chat, giorni }) => (
            <li key={chat.id} className="flex items-center gap-3 border-b border-white/10 py-2 last:border-0">
              <button type="button" onClick={() => onOpen(chat.id)} className="min-w-0 flex-1 text-left">
                <span className="block truncate text-sm text-white/90 underline decoration-white/20 underline-offset-2">
                  {computerLine(chat.title, all.chat)}
                </span>
                <span className="block text-xs text-white/50">{texts.goes(expiryWhen(giorni, texts))}</span>
              </button>
              <button
                type="button"
                disabled={pinnedCount >= 2}
                onClick={() => onPin(chat.id)}
                aria-label={texts.pinNamed(chat.title)}
                className="shrink-0 rounded-full border border-white/20 px-3 py-1.5 text-xs text-white/80 hover:bg-white/10 disabled:opacity-40"
              >
                {texts.pin}
              </button>
            </li>
          ))}
        </ul>
        {list.length > 0 && (
          // Opening it does not change its date: say so, or it looks like it has been saved.
          <p className="mt-3 text-xs leading-5 text-white/55">
            {texts.openingIsNotEnough} {howToKeep(list.length, pinnedCount, texts)}
          </p>
        )}
      </Sheet>
    </CloseSheetContext.Provider>
  )
}
