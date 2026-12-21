// Gathers what the palette looks through besides the chats, and says how each thing opens.
import { useEffect, useState } from 'react'
import type { KeptEntry } from '../../../../shared/kept'
import { meetingsFrom } from '../../../../shared/meetings'
import { projectsOf } from '../../../../shared/notebooks'
import { useLanguage } from '../../language'
import { showKept } from '../kept/keptStore'
import { showLists } from '../lists/listsSheetStore'
import { useTickLists } from '../lists/tickListsState'
import { usePrompts } from '../prompts/promptsState'
import { showProjectDocuments, useDocumentLists } from '../sidebar/projectDocsStore'
import { useChatList, useRowCommands } from '../sidebar/sidebarState'
import type { PaletteItem } from './paletteItems'
import { findThings } from './paletteThings'

/**
 * The search over lists, documents, meetings, instructions and kept things.
 *
 * @param open - whether the palette is open: the collection is read from the computer each time it opens
 * @returns the lines for what was typed
 */
export function useThings(open: boolean): (query: string) => PaletteItem[] {
  const { testi } = useLanguage()
  const { conversations, notebooks } = useChatList()
  const { onSelect } = useRowCommands()
  const { lists } = useTickLists()
  const { prompts, onUse } = usePrompts()
  const documents = useDocumentLists()
  const [kept, setKept] = useState<KeptEntry[]>([])
  useEffect(() => {
    if (!open) return
    let gone = false
    // A computer older than the collection, or out of reach: the rest is found all the same.
    void window.lume
      .leggiRaccolta()
      .then((entries) => !gone && setKept(Array.isArray(entries) ? entries : []))
      .catch(() => undefined)
    return () => {
      gone = true
    }
  }, [open])

  return (query) => {
    if (!query.trim()) return []
    const sources = {
      lists,
      projects: projectsOf(notebooks),
      documents,
      meetings: meetingsFrom(conversations),
      prompts,
      kept
    }
    const go = {
      list: (name: string) => showLists(true, name),
      documents: showProjectDocuments,
      chat: (id: string, words: string) => onSelect(id, words || undefined),
      prompt: onUse,
      kept: (id: string) => showKept(true, id)
    }
    return findThings(sources, query, { go, words: testi })
  }
}
