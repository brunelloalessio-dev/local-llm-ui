import { useLanguage } from '../../language'
import type { useDossier } from './useDossier'

/**
 * The button that has the model read the new documents, what it is reading, and why it stopped.
 *
 * @param props.state the dossier and its reading
 * @returns the lines, or nothing when there is nothing to read
 */
export function DossierRead({ state }: { state: ReturnType<typeof useDossier> }) {
  const words = useLanguage().testi.dossier
  const { dossier, reading, problem, read, stop } = state
  if (!reading && !dossier.unread.length) return null
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {reading ? (
          <>
            <p className="min-w-0 flex-1 truncate" role="status">
              {words.reading(reading.name, reading.at, reading.total)}
            </p>
            <button type="button" className="btn btn-ghost" onClick={stop}>
              {words.stop}
            </button>
          </>
        ) : (
          <button type="button" className="btn btn-solid" onClick={() => void read()}>
            {words.read(dossier.unread.length)}
          </button>
        )}
      </div>
      {problem ? (
        <p className="mt-2 text-xs text-red-300" role="alert">
          {words.problems[problem]}
        </p>
      ) : (
        <p className="mt-2 text-xs text-white/70">{words.readNote}</p>
      )}
    </div>
  )
}
