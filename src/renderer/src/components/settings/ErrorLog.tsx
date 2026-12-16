import { useState } from 'react'
import { errorKind } from '../../../../shared/errorAdvice'
import { errorLogText, type ErrorEntry } from '../../../../shared/errorLog'
import { useLanguage } from '../../language'

/**
 * When an error happened: the time for today, the day and the time before.
 *
 * @param iso - the moment, as stored
 * @returns for example «22:14» or «15 dic, 22:14»
 */
function whenLabel(iso: string): string {
  const when = new Date(iso)
  const time = when.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  if (when.toDateString() === new Date().toDateString()) return time
  return `${when.toLocaleDateString([], { day: 'numeric', month: 'short' })}, ${time}`
}

/**
 * The «error log» block of the data tab: a button that shows the latest errors, with
 * Copy and Save. The texts are already cleaned by the computer. No props.
 *
 * @returns the block
 */
export function ErrorLog() {
  const { impostazioni, reliability } = useLanguage().testi
  const t = impostazioni.dati
  const [entries, setEntries] = useState<ErrorEntry[] | null>(null)
  const [done, setDone] = useState('')
  /** The error log as plain text, to copy. */
  const text = () => errorLogText(entries ?? [])

  /** Copies the log to the clipboard. */
  async function copy() {
    await navigator.clipboard.writeText(text())
    setDone(t.erroriCopiato)
  }

  /** Forgets the errors kept on the computer and shows the empty log. */
  async function clear() {
    setEntries(await window.lume.svuotaRegistroErrori())
    setDone(t.erroriSvuotato)
  }

  /** Saves the log to a file; a closed dialog says nothing. */
  async function save() {
    const result = await window.lume.salvaFile('fioca-errori', text())
    setDone(result.canceled ? '' : t.erroriSalvato)
  }

  return (
    <div className="px-4 py-3">
      <span className="block">{t.errori}</span>
      <p className="mb-2 text-xs leading-5 text-white/70">{t.erroriNota}</p>
      <button
        type="button"
        onClick={() => void window.lume.leggiRegistroErrori().then(setEntries)}
        className="btn btn-outline"
      >
        {t.erroriMostra}
      </button>
      {entries && (
        <div className="mt-3">
          {entries.length === 0 ? (
            <p className="text-xs text-white/70">{t.erroriVuoto}</p>
          ) : (
            <ul className="selezionabile max-h-48 space-y-1 overflow-y-auto text-xs leading-5 text-white/70">
              {entries.map((entry, index) => (
                <li key={`${entry.quando}-${index}`}>
                  <span className="text-white/70">
                    {whenLabel(entry.quando)} · {t.erroriFonti[entry.fonte]}
                  </span>
                  <br />
                  {entry.testo}
                  {errorKind(entry.testo) !== 'other' && (
                    <span className="block text-white/70">
                      {reliability.whatToDo}: {reliability.advice[errorKind(entry.testo)]}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
          {entries.length > 0 && (
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={() => void copy()} className="btn btn-outline">
                {t.erroriCopia}
              </button>
              <button type="button" onClick={() => void save()} className="btn btn-outline">
                {t.erroriSalva}
              </button>
              {/* Only the window forgets them, like the numbers of the models. */}
              {window.lume.kind !== 'remote' && (
                <button type="button" onClick={() => void clear()} className="btn btn-ghost">
                  {t.erroriSvuota}
                </button>
              )}
            </div>
          )}
          {done && <p className="mt-1 text-xs text-white/70">{done}</p>}
        </div>
      )}
    </div>
  )
}
