import { useLanguage } from '../../language'
import { useCloseSheet } from '../common/closeSheet'
import { ExampleInvite } from './ExampleInvite'
import { StatusIcon } from './StatusIcon'
import type { CheckRow } from './setupRows'

/**
 * The rows of the checklist, the button that checks again and the one that closes the sheet.
 * Only one button is cream (`btn-solid`): the first thing still to fix, or «Start writing» once
 * nothing is left.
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
  // The first row asking for an action is what to do next: closing the sheet waits behind it.
  const next = rows.find((row) => row.action?.primary)?.id
  return (
    <>
      <ul>
        {rows.map((row) => (
          <li key={row.id} className="border-b border-white/10 py-3 last:border-0">
            <div className="flex items-start gap-3">
              <StatusIcon status={row.status} />
              <div className="min-w-0 flex-1">
                <p className="text-sm text-white">{row.title}</p>
                <p className="selezionabile break-words text-xs leading-5 text-white/70">{row.text}</p>
              </div>
              {row.action && (
                <button
                  type="button"
                  className={`btn shrink-0 ${row.id === next ? 'btn-solid' : 'btn-outline'}`}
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
      {/* With the model ready there is the real chat to try. */}
      {rows.some((row) => row.id === 'modello' && row.status !== 'ok') && <ExampleInvite fromSetup />}
      <div className="mt-4 flex justify-between gap-2">
        <button type="button" disabled={checking} className="btn btn-outline btn-lg" onClick={onRecheck}>
          {checking ? labels.checking : labels.recheck}
        </button>
        <button type="button" onClick={onClose} className={`btn btn-lg ${next ? 'btn-outline' : 'btn-solid'}`}>
          {labels.start}
        </button>
      </div>
    </>
  )
}
