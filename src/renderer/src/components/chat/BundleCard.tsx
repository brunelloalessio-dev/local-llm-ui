import { ListChecks } from 'lucide-react'
import type { Bundle } from '../../../../shared/bundle'
import { useLanguage } from '../../language'
import { BundleRow } from './BundleRow'
import { useBundle } from './useBundle'

/**
 * «Do it all» (proposal A of 23/12/2026): a row for each thing, with its tick; the button says how many it does. Done
 * things stay ticked off, and one that failed says why and is tried again alone.
 *
 * @param props.bundle the card
 * @returns the card
 */
export function BundleCard({ bundle }: { bundle: Bundle }) {
  const words = useLanguage().testi.bundle
  const picks = useBundle(bundle)
  const { chosen, tried, busy, problem, run, drop } = picks
  const shown = bundle.actions.flatMap(({ state }, index) => (state === 'dropped' ? [] : [index]))
  const many = (state: string) => bundle.actions.filter((action) => action.state === state).length
  const finished = !bundle.actions.some(({ state }) => state === 'proposed' || state === 'failed')
  return (
    <div className="answer-card">
      <p className="card-head">
        <ListChecks size={14} aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate">{bundle.title}</span>
        {shown.length > 0 && (
          <span role="status">
            {tried ? words.result(many('done'), many('failed')) : words.chosen(chosen.length, shown.length)}
          </span>
        )}
      </p>
      {shown.length ? (
        <ul className="mt-2">
          {shown.map((index) => (
            <BundleRow key={index} action={bundle.actions[index]} index={index} picks={picks} />
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm">{words.dropped}</p>
      )}
      {!finished && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy || !chosen.length}
            onClick={run}
            className={`btn ${tried ? 'btn-outline' : 'btn-solid'}`}
          >
            {busy ? words.running : tried ? words.retry(chosen.length) : words.run(chosen.length)}
          </button>
          {!tried && (
            <button type="button" disabled={busy} onClick={drop} className="btn btn-ghost">
              {words.no}
            </button>
          )}
        </div>
      )}
      {problem && (
        <p role="alert" className="mt-2 text-xs text-red-300">
          {problem}
        </p>
      )}
    </div>
  )
}
