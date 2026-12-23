import { useLanguage } from '../../language'
import { Sheet } from '../common/Sheet'
import { TidyFolder } from './TidyFolder'
import { TidyList } from './TidyList'
import { useTidy } from './useTidy'

/**
 * «Smista i Download» (proposal A of 23/12/2026): the folders, the list with its ticks, and the buttons that move the
 * files and put them back. No props.
 *
 * @returns the sheet
 */
export function TidySheet() {
  const { testi, lingua } = useLanguage()
  const words = testi.tidy
  const tidying = useTidy()
  const { state, ticked, work, said, pick, read, stop, move, undo } = tidying
  if (!state) return null
  const { from, to, items, problem } = state
  const free = work === null
  const day = state.undo && new Date(state.undo.at).toLocaleString(lingua, { dateStyle: 'medium', timeStyle: 'short' })
  return (
    <Sheet title={words.title} subtitle={words.subtitle}>
      <div className="space-y-3 text-sm">
        {!from && (
          <button type="button" className="btn btn-solid" onClick={() => pick('from')}>
            {words.from}
          </button>
        )}
        {from && (
          <>
            <TidyFolder
              label={words.fromLabel}
              name={words.folder(from.name, from.files, from.more)}
              onChange={free ? () => pick('from') : undefined}
            />
            <TidyFolder label={words.toLabel} name={to ?? ''} onChange={free ? () => pick('to') : undefined} />
            {from.files === 0 && <p className="text-white/70">{words.empty}</p>}
          </>
        )}
        {problem && (
          <p role="alert" className={problem === 'stopped' ? 'text-white/70' : 'text-red-300'}>
            {words.problems[problem]}
          </p>
        )}
        {work && work !== 'moving' && (
          <div className="flex items-center gap-2">
            <p role="status" className="min-w-0 flex-1 tabular-nums">
              {words.reading(work.read, work.total)}
            </p>
            <button type="button" className="btn btn-ghost" onClick={stop}>
              {words.stop}
            </button>
          </div>
        )}
        {from && from.files > 0 && items.length === 0 && free && (
          <>
            <button type="button" className="btn btn-solid" onClick={read}>
              {words.read}
            </button>
            <p className="text-xs text-white/70">{words.readNote}</p>
          </>
        )}
        {(!work || work === 'moving') && <TidyList tidying={tidying} />}
        {said && <p role="status">{said}</p>}
        <div className="flex flex-wrap items-center gap-2">
          {items.length > 0 && (!work || work === 'moving') && (
            <button
              type="button"
              className="btn btn-solid"
              disabled={!free || ticked.size === 0}
              onClick={() => void move()}
            >
              {work === 'moving' ? words.moving : words.move(ticked.size)}
            </button>
          )}
          {state.undo && (
            <button type="button" className="btn btn-ghost" disabled={!free} onClick={() => void undo()}>
              {words.undo}
            </button>
          )}
        </div>
        {state.undo && <p className="text-xs text-white/70">{words.undoNote(state.undo.files, day ?? '')}</p>}
      </div>
    </Sheet>
  )
}
