import { useState } from 'react'
import { KEPT_KINDS, type KeptKind } from '../../../../shared/kept'
import { useLanguage } from '../../language'
import { EmptyState } from '../common/EmptyState'
import { Sheet } from '../common/Sheet'
import { KeptRow } from './KeptRow'
import { KeptViewer } from './KeptViewer'
import { useCollection } from './useCollection'

/**
 * The collection (proposal A of 22/12/2026): kept sheets, tables and charts as rows, last changed first, with chips
 * on top to see one kind only. From any device.
 *
 * @returns the sheet
 */
export function CollectionSheet() {
  const words = useLanguage().testi.kept
  const collection = useCollection()
  const [kind, setKind] = useState<KeptKind | null>(null)
  const entries = collection.entries ?? []
  const count = (one: KeptKind) => entries.filter((entry) => entry.kind === one).length
  // Taking away the last of a kind takes its chip away too: then everything is shown.
  const chosen = kind && count(kind) ? kind : null
  const chips: [KeptKind | null, string, number][] = [
    [null, words.all, entries.length],
    ...KEPT_KINDS.filter(count).map((one): [KeptKind, string, number] => [one, words.kinds[one], count(one)])
  ]
  return (
    <>
      <Sheet title={words.title} subtitle={words.subtitle}>
        <div className="space-y-3">
          {entries.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {chips.map(([one, name, many]) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={chosen === one}
                  onClick={() => setKind(one)}
                  className={`btn btn-outline gap-1.5 ${chosen === one ? 'bg-white/10' : ''}`}
                >
                  {name}
                  <span className="text-xs tabular-nums text-white/70">{many}</span>
                </button>
              ))}
            </div>
          )}
          {collection.problem && <p className="text-xs text-red-300">{collection.problem}</p>}
          {collection.entries && !entries.length && <EmptyState title={words.none} line={words.noneHint} />}
          <ul>
            {entries
              .filter((entry) => !chosen || entry.kind === chosen)
              .map((entry) => (
                <KeptRow key={entry.id} entry={entry} collection={collection} />
              ))}
          </ul>
        </div>
      </Sheet>
      {collection.shown && <KeptViewer thing={collection.shown} onClose={collection.close} />}
    </>
  )
}
