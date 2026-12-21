// What the palette finds besides chats and commands: lists, documents, meetings, instructions and kept things.
import { AudioLines, BookMarked, FileText, Library, ListChecks } from 'lucide-react'
import type { KeptEntry } from '../../../../shared/kept'
import type { Testi } from '../../../../shared/lingue/index'
import type { MeetingLine } from '../../../../shared/meetings'
import { fold } from '../../../../shared/memorySearch'
import type { ProjectDocumentInfo } from '../../../../shared/projectDocuments'
import type { SavedPrompt } from '../../../../shared/prompts'
import type { TickList } from '../../../../shared/tickList'
import type { Notebook } from '../../../../shared/types'
import type { PaletteItem } from './paletteItems'

/** Everything that can be looked through. */
export type ThingSources = {
  lists: TickList[]
  projects: Pick<Notebook, 'id' | 'nome'>[]
  /** The documents by project id. */
  documents: Record<string, ProjectDocumentInfo[]>
  meetings: MeetingLine[]
  prompts: SavedPrompt[]
  kept: KeptEntry[]
}

/** Where each kind of thing opens. */
export type ThingOpeners = {
  list: (name: string) => void
  documents: (projectId: string) => void
  /** A meeting opens its chat, on the words that found it. */
  chat: (chatId: string, words: string) => void
  prompt: (prompt: SavedPrompt) => void
  kept: (id: string) => void
}

/** How many of a kind are shown at most: one full list must not hide the others. */
const EACH = 4

/**
 * Finds what holds every word typed, whatever its accents and capitals.
 *
 * @param sources - where to look
 * @param query - what was typed; nothing finds nothing
 * @param options.go - opens what is chosen
 * @param options.words - the texts in the language of the screen
 * @returns the lines, one kind after the other
 */
export function findThings(
  sources: ThingSources,
  query: string,
  options: { go: ThingOpeners; words: Testi }
): PaletteItem[] {
  const { go, words } = options
  const needles = fold(query).split(/\s+/).filter(Boolean)
  if (!needles.length) return []
  const holds = (...texts: (string | undefined)[]) => {
    const text = fold(texts.join(' '))
    return needles.every((needle) => text.includes(needle))
  }
  const line = (id: string, icon: PaletteItem['icon'], more: Pick<PaletteItem, 'label' | 'hint' | 'run'>) =>
    ({ id, kind: 'thing', icon, ...more }) as PaletteItem

  const lists = sources.lists.flatMap((list) => [
    ...(holds(list.name)
      ? [
          line(`list-${list.id}`, ListChecks, {
            label: list.name,
            hint: words.lists.menu,
            run: () => go.list(list.name)
          })
        ]
      : []),
    // Things already ticked are done with.
    ...list.items
      .filter((item) => !item.done && holds(item.text))
      .map((item) =>
        line(`item-${item.id}`, ListChecks, { label: item.text, hint: list.name, run: () => go.list(list.name) })
      )
  ])
  const documents = sources.projects.flatMap((project) =>
    (sources.documents[project.id] ?? [])
      .filter((document) => holds(document.name))
      .map((document) =>
        line(`document-${document.id}`, FileText, {
          label: document.name,
          hint: project.nome,
          run: () => go.documents(project.id)
        })
      )
  )
  const meetings = sources.meetings
    .filter((meeting) => holds(meeting.chat, meeting.at, meeting.text))
    .map((meeting) =>
      line(`meeting-${meeting.messageId}-${meeting.index}`, AudioLines, {
        label: meeting.chat || words.palette.senzaTitolo,
        hint: meeting.text,
        run: () => go.chat(meeting.chatId, holds(meeting.text) ? query.trim() : '')
      })
    )
  // By its name an instruction is already among the commands, which compare it this way.
  const typed = query.trim().toLocaleLowerCase('it')
  const prompts = sources.prompts
    .filter(
      (prompt) =>
        !prompt.nome.toLocaleLowerCase('it').includes(typed) && holds(prompt.nome, prompt.description, prompt.testo)
    )
    .map((prompt) =>
      line(`text-${prompt.id}`, BookMarked, {
        label: prompt.nome,
        hint: prompt.description || prompt.testo,
        run: () => go.prompt(prompt)
      })
    )
  const kept = sources.kept
    .filter((entry) => holds(entry.name, entry.chat))
    .map((entry) =>
      line(`kept-${entry.id}`, Library, {
        label: entry.name,
        hint: words.kept.one[entry.kind],
        run: () => go.kept(entry.id)
      })
    )
  return [lists, documents, meetings, prompts, kept].flatMap((group) => group.slice(0, EACH))
}
