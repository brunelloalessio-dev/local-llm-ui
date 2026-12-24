import type { MorningLine } from '../../../../shared/morning'
import { useOpenOverlays, useSheetActions } from '../../app/sheetState'
import { WishesDraft } from '../common/WishesDraft'
import { useCloseSheet } from '../common/closeSheet'
import { useMorningPage } from './morningContext'

/**
 * One line of the page, with where it comes from. The source of a document, an answer or a piece of news
 * opens it; that of a run that was missed or went wrong opens the automations.
 *
 * @param props.line the line
 * @returns the row of the list
 */
export function MorningRow({ line }: { line: MorningLine }) {
  const { open } = useMorningPage()
  const { mutate } = useSheetActions()
  const { setSheet } = useOpenOverlays()
  const close = useCloseSheet()
  const { at, text, from, warm, document, chatId, url, automations, wishes } = line
  const link = 'break-words text-left underline decoration-white/30 underline-offset-2 hover:decoration-white'
  return (
    <li className="flex gap-3 py-1.5">
      {at !== undefined && <span className="w-14 shrink-0 tabular-nums text-white/70">{at || '–'}</span>}
      <span className="min-w-0 flex-1">
        <span className={`block break-words ${warm ? 'text-amber-100/80' : ''}`}>{text}</span>
        <span className="block text-xs text-white/70">
          {document ? (
            <button type="button" className={link} onClick={() => open(document)}>
              {from}
            </button>
          ) : chatId ? (
            <button
              type="button"
              className={link}
              onClick={() => {
                close()
                void mutate(() => window.lume.setActive(chatId), true)
              }}
            >
              {from}
            </button>
          ) : automations ? (
            <button
              type="button"
              className={link}
              onClick={() => {
                close()
                setSheet('automazioni')
              }}
            >
              {from}
            </button>
          ) : url ? (
            <a href={url} target="_blank" rel="noreferrer" className={link}>
              {from}
            </a>
          ) : (
            from
          )}
        </span>
        {wishes && <WishesDraft person={wishes} />}
      </span>
    </li>
  )
}
