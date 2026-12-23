import { useLanguage } from '../../language'
import { useFilling } from './useFillTemplate'

/**
 * What to do with the rows, the first letter to look at, and the button that makes them all.
 *
 * @returns the choices, the buttons and how it ended
 */
export function FillEnd() {
  const words = useLanguage().testi.fill
  const { word, plan, holes, letters, preview, outcome, change, togglePreview, create } = useFilling()
  const creating = outcome === 'creating'
  const done = outcome && outcome !== 'creating' ? outcome : null
  return (
    <div className="space-y-3">
      {holes.length > 0 && (
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="size-4 shrink-0 accent-cream"
            checked={plan.skip}
            onChange={(event) => change({ skip: event.target.checked })}
          />
          {words.skip}
        </label>
      )}
      {word?.around ? (
        <p className="text-xs text-white/70">{words.notTogether}</p>
      ) : (
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="size-4 shrink-0 accent-cream"
            checked={plan.together}
            onChange={(event) => change({ together: event.target.checked })}
          />
          {words.together}
        </label>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-solid" disabled={creating || letters < 1} onClick={create}>
          {creating ? words.creating : words.create(letters)}
        </button>
        <button type="button" className="btn btn-ghost" disabled={letters < 1} onClick={togglePreview}>
          {preview === null ? words.preview : words.hidePreview}
        </button>
      </div>
      {done && (
        <p role="status" className={done.failed ? 'text-red-300' : 'text-emerald-400'}>
          {done.failed ? words.failed(done.made) : words.made(done.made, done.where)}
        </p>
      )}
      {preview !== null && (
        <div className="rounded-xl border border-white/10 bg-raised p-3">
          <p className="max-h-64 overflow-y-auto whitespace-pre-wrap">{preview}</p>
          <p className="mt-2 text-xs text-white/70">{words.previewNote}</p>
        </div>
      )}
    </div>
  )
}
