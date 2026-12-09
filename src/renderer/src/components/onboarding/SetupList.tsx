import { useLanguage } from '../../language'
import { useCloseSheet } from '../common/closeSheet'
import { StatusIcon } from './StatusIcon'
import type { CheckRow } from './setupRows'

// Button looks: shared shape, highlighted, outlined.
const button = 'shrink-0 rounded-full px-3 py-1.5 text-xs'
const primaryButton = `${button} tono font-medium`
const outlineButton = `${button} border border-white/20 text-white/80 hover:bg-white/10`

/**
 * The rows of the checklist, the button that checks again and the one that closes the sheet.
 *
 * @param props.rows the rows to show
 * @param props.checking true while a full check is running
 * @param props.onRecheck starts that check
 * @returns the list and the two buttons
 */
export function SetupList({
  rows,
  checking,
  onRecheck
}: {
  rows: CheckRow[]
  checking: boolean
  onRecheck: () => void
}) {
  const { testi } = useLanguage()
  const onClose = useCloseSheet()
  const labels = testi.setup
  return (
    <>
      <ul>
        {rows.map((row) => (
          <li key={row.id} className="border-b border-white/10 py-3 last:border-0">
            <div className="flex items-start gap-3">
              <StatusIcon status={row.status} />
              <div className="min-w-0 flex-1">
                <p className="text-sm text-white/90">{row.title}</p>
                <p className="selezionabile break-words text-xs leading-5 text-white/55">{row.text}</p>
              </div>
              {row.action && (
                <button
                  type="button"
                  className={row.action.primary ? primaryButton : outlineButton}
                  onClick={row.action.run}
                >
                  {row.action.label}
                </button>
              )}
            </div>
            {row.extra && <div className="mt-2 space-y-2 pl-8">{row.extra}</div>}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex justify-between gap-2">
        <button
          type="button"
          disabled={checking}
          className="rounded-full border border-white/20 px-4 py-2 text-sm text-white/80 hover:bg-white/10 disabled:opacity-40"
          onClick={onRecheck}
        >
          {checking ? labels.checking : labels.recheck}
        </button>
        <button type="button" onClick={onClose} className="tono rounded-full px-4 py-2 text-sm font-medium">
          {labels.start}
        </button>
      </div>
    </>
  )
}
