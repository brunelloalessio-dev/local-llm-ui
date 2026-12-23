import { Suspense, useEffect, useMemo, useState } from 'react'
import type { KeptThing } from '../../../../shared/kept'
import { useLanguage } from '../../language'
import { LazyWritingSheet } from './LazyWritingSheet'
import { openWriting, useOpenWriting } from './writingStore'

/**
 * «Write with Fioca» (proposal A of 23/12/2026): the text open beside the chat. On a narrow window it covers the chat,
 * to read and decide. No props: it reads which text is open from `writingStore`.
 *
 * @returns the panel, or nothing when no text is open
 */
export function WritingPanel() {
  const words = useLanguage().testi.writing
  const open = useOpenWriting()
  const sheet = open?.sheet
  // The id the sheet was opened with: when it goes on in a copy, the editor stays.
  const id = useMemo(() => open?.id, [sheet]) // oxlint-disable-line react-hooks/exhaustive-deps -- see above
  const [thing, setThing] = useState<KeptThing | null>(null)
  useEffect(() => {
    if (!id) return
    let gone = false
    window.lume.apriTenuta(id).then(
      (found) => {
        if (gone) return
        // Taken away from the collection meanwhile, perhaps from another device.
        if (found?.writing) setThing(found)
        else openWriting(null)
      },
      () => !gone && openWriting(null)
    )
    return () => {
      gone = true
      setThing(null)
    }
  }, [id, sheet])
  if (!id) return null
  return (
    <aside
      aria-label={words.title}
      data-over-chat
      className="fixed inset-x-0 bottom-0 top-12 z-40 flex min-h-0 flex-col border-white/10 bg-raised min-[900px]:static min-[900px]:z-auto min-[900px]:w-[min(42rem,48vw)] min-[900px]:shrink-0 min-[900px]:border-l"
    >
      {thing && (
        <Suspense fallback={null}>
          <LazyWritingSheet key={sheet} thing={thing} />
        </Suspense>
      )}
    </aside>
  )
}
