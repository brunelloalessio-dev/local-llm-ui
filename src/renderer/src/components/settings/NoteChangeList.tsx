import type { NoteChange } from '../../../../shared/noteCleanup'
import { useLanguage } from '../../language'

/**
 * The changes the model suggested for the note. Each one is accepted or refused.
 *
 * @param props.changes the suggestions still open
 * @param props.onDecide accepts or refuses one suggestion
 * @returns the list
 */
export function NoteChangeList({
  changes,
  onDecide
}: {
  changes: NoteChange[]
  onDecide: (change: NoteChange, accept: boolean) => void
}) {
  const t = useLanguage().testi.impostazioni.memoria
  return (
    <ul className="mt-2 space-y-2">
      {changes.map((change, index) => (
        <li
          key={`${index}-${change.remove.join('|')}`}
          className="rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5"
        >
          <p className="text-xs text-white/45">{change.write ? t.unisci : t.togli}</p>
          {change.write && <p className="text-sm text-white/80">{change.write}</p>}
          <ul className="mt-1 space-y-0.5 text-xs text-white/50 line-through">
            {change.remove.map((line, at) => (
              <li key={`${at}-${line}`}>{line}</li>
            ))}
          </ul>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => onDecide(change, true)}
              className="tono rounded-full px-3 py-1 text-xs font-medium"
            >
              {t.accetta}
            </button>
            <button
              type="button"
              onClick={() => onDecide(change, false)}
              className="rounded-full px-3 py-1 text-xs text-white/60 hover:bg-white/10"
            >
              {t.rifiuta}
            </button>
          </div>
        </li>
      ))}
    </ul>
  )
}
