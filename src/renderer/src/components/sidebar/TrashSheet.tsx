import { useState } from 'react'
import { daysLeftInTrash } from '../../../../shared/trash'
import type { TrashLine } from '../../../../shared/trash'
import { useLanguage } from '../../language'
import { Sheet } from '../common/Sheet'
import { useNow } from '../common/useNow'

/**
 * The bin of the deleted chats: each can be brought back or deleted for good, or all at once.
 *
 * @param props.lines the chats in the bin, newest first
 * @param props.onChange receives the bin after a change
 * @returns the sheet
 */
export function TrashSheet({ lines, onChange }: { lines: TrashLine[]; onChange: (lines: TrashLine[]) => void }) {
  const words = useLanguage().testi.barra.trash
  // The «Elimina» that asked «Sicuro?»: «all» for the whole bin.
  const [asking, setAsking] = useState<string | null>(null)
  const now = useNow(60_000)

  /** Brings one chat back; the app reloads by itself. */
  const restore = (id: string) =>
    void window.lume
      .ripristinaConversazione(id)
      .then(() => window.lume.leggiCestino())
      .then(onChange)

  /** Deletes for good what was asked about, after the second click. */
  const erase = (id: string) => {
    if (asking !== id) return setAsking(id)
    setAsking(null)
    void (id === 'all' ? window.lume.svuotaCestino() : window.lume.eliminaDalCestino(id)).then(onChange)
  }

  return (
    <Sheet title={words.title} subtitle={words.note}>
      {lines.length === 0 ? (
        <p className="py-4 text-sm text-white/60">{words.empty}</p>
      ) : (
        <ul className="mt-2 divide-y divide-white/[0.06]">
          {lines.map((line) => (
            <li key={line.id} className="py-3">
              <p className="truncate text-sm">{line.title}</p>
              <p className="text-xs text-white/50">
                {words.messages(line.messages)} · {words.daysLeft(daysLeftInTrash(line.at, now))}
              </p>
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={() => restore(line.id)} className="btn btn-outline">
                  {words.restore}
                </button>
                <button type="button" onClick={() => erase(line.id)} className="btn btn-outline">
                  {asking === line.id ? words.sure : words.erase}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {lines.length > 1 && (
        <button type="button" onClick={() => erase('all')} className="btn btn-outline mt-3">
          {asking === 'all' ? words.sure : words.eraseAll}
        </button>
      )}
    </Sheet>
  )
}
