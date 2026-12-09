import { useState } from 'react'
import { errorLogText, type ErrorEntry } from '../../../../shared/errorLog'
import { useLanguage } from '../../language'

/**
 * The «error log» block of the data tab: a button that shows the latest errors, with
 * Copy and Save. The texts are already cleaned by the computer. No props.
 *
 * @returns the block
 */
export function ErrorLog() {
  const t = useLanguage().testi.impostazioni.dati
  const [entries, setEntries] = useState<ErrorEntry[] | null>(null)
  const [done, setDone] = useState('')
  const text = () => errorLogText(entries ?? [])

  /** Copies the log to the clipboard. */
  async function copy() {
    await navigator.clipboard.writeText(text())
    setDone(t.erroriCopiato)
  }

  /** Saves the log to a file; a closed dialog says nothing. */
  async function save() {
    const result = await window.lume.salvaFile('fioca-errori', text())
    setDone(result.canceled ? '' : t.erroriSalvato)
  }

  return (
    <div className="px-4 py-3">
      <span className="block">{t.errori}</span>
      <p className="mb-2 text-xs leading-5 text-white/45">{t.erroriNota}</p>
      <button
        type="button"
        onClick={() => void window.lume.leggiRegistroErrori().then(setEntries)}
        className="rounded-full border border-white/15 px-3 py-1.5 text-xs hover:bg-white/10"
      >
        {t.erroriMostra}
      </button>
      {entries && (
        <div className="mt-3">
          {entries.length === 0 ? (
            <p className="text-xs text-white/55">{t.erroriVuoto}</p>
          ) : (
            <ul className="selezionabile max-h-48 space-y-1 overflow-y-auto text-xs leading-5 text-white/70">
              {entries.map((entry, index) => (
                <li key={`${entry.quando}-${index}`}>
                  <span className="text-white/45">
                    {new Date(entry.quando).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ·{' '}
                    {t.erroriFonti[entry.fonte]}
                  </span>
                  <br />
                  {entry.testo}
                </li>
              ))}
            </ul>
          )}
          {entries.length > 0 && (
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => void copy()}
                className="rounded-full border border-white/15 px-3 py-1.5 text-xs hover:bg-white/10"
              >
                {t.erroriCopia}
              </button>
              <button
                type="button"
                onClick={() => void save()}
                className="rounded-full border border-white/15 px-3 py-1.5 text-xs hover:bg-white/10"
              >
                {t.erroriSalva}
              </button>
            </div>
          )}
          {done && <p className="mt-1 text-xs text-white/55">{done}</p>}
        </div>
      )}
    </div>
  )
}
