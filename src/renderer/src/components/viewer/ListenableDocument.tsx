import type { ReactNode } from 'react'
import { ListeningContext, useListening, type HeardDocument } from './useListening'

/** Files that are a table or data for a program: read aloud they mean nothing. */
const NOT_PROSE = /\.(xlsx?|csv|json|xml|p7m)$/i

/**
 * Lets the document inside be listened to: its window gets the button, and the bar with the voice.
 *
 * @param props.doc the document; null when it has its own sound, or nothing to say
 * @param props.children the window with the document
 * @returns the same window, with the voice around it
 */
export function ListenableDocument({ doc, children }: { doc: HeardDocument | null; children: ReactNode }) {
  const listening = useListening(doc && !NOT_PROSE.test(doc.name) && doc.text.trim() ? doc : null)
  return <ListeningContext.Provider value={listening}>{children}</ListeningContext.Provider>
}
