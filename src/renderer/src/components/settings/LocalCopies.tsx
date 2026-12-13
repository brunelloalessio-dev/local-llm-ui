import { useEffect, useState } from 'react'
import type { LocalCopy } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { SettingsGroup } from './SettingsGroup'

/**
 * The copies kept on this computer, made before an update or once a day, each with «Restore».
 * Only in the computer's window. With no props.
 *
 * @returns the block, or nothing on another device or with no copy
 */
export function LocalCopies() {
  const { lingua, testi } = useLanguage()
  const labels = testi.impostazioni.dati
  const [copies, setCopies] = useState<LocalCopy[]>([])
  const [notice, setNotice] = useState('')

  useEffect(() => {
    void window.lume.copies?.list().then(setCopies)
  }, [])

  if (!copies.length) return null

  /** Replaces the chats with those of a copy, after asking. */
  async function restore(name: string, title: string) {
    if (!window.confirm(labels.copieConferma(title))) return
    const result = await window.lume.copies!.restore(name)
    setNotice(result.ok ? labels.copieFatto : result.errore || labels.nonRimessa)
  }

  return (
    <SettingsGroup>
      <div className="px-4 py-3">
        <span className="block">{labels.copie}</span>
        <p className="mb-2 text-xs leading-5 text-white/70">{labels.copieNota}</p>
        <ul className="max-h-48 overflow-y-auto">
          {copies.map((copy) => {
            const title = copy.version
              ? labels.copiePrima(copy.version)
              : new Date(`${copy.day}T12:00`).toLocaleDateString(lingua, { day: 'numeric', month: 'long' })
            return (
              <li key={copy.name} className="flex items-center justify-between gap-3 py-1">
                <span className="text-xs text-white/70">{title}</span>
                <button type="button" className="btn btn-ghost" onClick={() => void restore(copy.name, title)}>
                  {labels.copieRipristina}
                </button>
              </li>
            )
          })}
        </ul>
        {notice && <p className="mt-1 text-xs text-white/70">{notice}</p>}
      </div>
    </SettingsGroup>
  )
}
