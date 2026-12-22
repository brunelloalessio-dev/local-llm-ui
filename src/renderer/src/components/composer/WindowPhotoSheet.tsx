import { useLanguage } from '../../language'
import { useChatChoices } from '../chat/conversation'
import { CloseSheetContext } from '../common/closeSheet'
import { Sheet } from '../common/Sheet'
import { useWindowPhoto } from './useWindowPhoto'
import { WindowGrid } from './WindowGrid'

/**
 * «Photograph a window»: the windows open on the computer, to pick the one to ask about. It says that one picture
 * goes in the message, and where it goes when the model is online.
 *
 * @param props.onClose closes it
 * @returns the sheet
 */
export function WindowPhotoSheet({ onClose }: { onClose: () => void }) {
  const words = useLanguage().testi.casella.windowPhoto
  const { external } = useChatChoices()
  const { list, problem, again, take, openSettings } = useWindowPhoto(onClose)
  const trouble = list?.status === 'denied' ? words.denied : list?.status === 'failed' ? words.failed : problem
  const none = list?.status === 'ok' && list.windows.length === 0
  return (
    <CloseSheetContext.Provider value={onClose}>
      <Sheet title={words.title} subtitle={words.note}>
        {external && <p className="mb-3 text-sm text-amber-100/80">{words.online(external)}</p>}
        <div role="status">
          {!list && <p className="text-sm text-white/70">{words.looking}</p>}
          {none && <p className="text-sm text-white/70">{words.none}</p>}
          {trouble && <p className="mb-3 text-sm text-red-300">{trouble}</p>}
        </div>
        {list?.status === 'ok' && <WindowGrid windows={list.windows} onPick={(id) => void take(id)} />}
        {(none || (list && list.status !== 'ok')) && (
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={again} className="btn btn-outline">
              {words.again}
            </button>
            {list?.status === 'denied' && (
              <button type="button" onClick={openSettings} className="btn btn-solid">
                {words.settings}
              </button>
            )}
          </div>
        )}
      </Sheet>
    </CloseSheetContext.Provider>
  )
}
