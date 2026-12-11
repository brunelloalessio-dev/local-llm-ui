import { useMemo, useReducer, useState } from 'react'
import type { Attachment, Mode, UiMessage } from '../../../shared/types'

/** The procedure chosen for the next message, if any. */
export type ChosenProcedure = NonNullable<UiMessage['procedure']>

/** Everything about the message being written, before it is sent. */
export type ComposerState = {
  draft: string
  photo: string[]
  documents: Attachment[]
  hint: string
  /** A message is waiting for the computer to come back. */
  waiting: boolean
  /** Words to search for when a chat opens. */
  pendingSearch: string
  /** The procedure the next message will follow, from the «/» menu. */
  procedure: ChosenProcedure | null
}

export type ComposerAction =
  | { type: 'draft'; value: string }
  | { type: 'photo'; value: string[] }
  | { type: 'documents'; value: Attachment[] }
  | { type: 'hint'; value: string }
  | { type: 'waiting'; value: boolean }
  | { type: 'search'; value: string }
  | { type: 'procedure'; value: ChosenProcedure | null }
  | { type: 'append'; text: string }
  | { type: 'fill'; draft: string; photo: string[]; documents: Attachment[]; procedure?: ChosenProcedure | null }

export const EMPTY: ComposerState = {
  draft: '',
  photo: [],
  documents: [],
  hint: '',
  waiting: false,
  pendingSearch: '',
  procedure: null
}

/**
 * Adds a line under what is already written, keeping it.
 *
 * @param draft What is in the message box.
 * @param text The line to add.
 * @returns The two joined by a line break, or just `text` if the box was empty.
 * @example appendLine('Ciao', 'Come stai?') // 'Ciao\nCome stai?'
 */
export function appendLine(draft: string, text: string): string {
  const kept = draft.trimEnd()
  return kept ? `${kept}\n${text}` : text
}

/** Applies one change to the message being written. */
export function composerReducer(state: ComposerState, action: ComposerAction): ComposerState {
  switch (action.type) {
    case 'draft':
      return { ...state, draft: action.value }
    case 'photo':
      return { ...state, photo: action.value }
    case 'documents':
      return { ...state, documents: action.value }
    case 'hint':
      return { ...state, hint: action.value }
    case 'waiting':
      return { ...state, waiting: action.value }
    case 'search':
      return { ...state, pendingSearch: action.value }
    case 'procedure':
      return { ...state, procedure: action.value }
    case 'append':
      return { ...state, draft: appendLine(state.draft, action.text) }
    case 'fill':
      return {
        ...state,
        draft: action.draft,
        photo: action.photo,
        documents: action.documents,
        procedure: action.procedure ?? null
      }
  }
}

/**
 * The state of the message box and of what goes with it, in one place instead of eight `useState`.
 * ! Every function it returns is stable, so a hook subscribed once may keep them; the values are not.
 *
 * @returns The values, one setter each, `fill` to set text and attachments together, `clear` to empty them,
 * and the mode and web search chosen before the chat exists.
 */
export function useComposer() {
  const [state, dispatch] = useReducer(composerReducer, EMPTY)
  const [idleMode, setIdleMode] = useState<Mode>('chat')
  const [idleSearch, setIdleSearch] = useState(true)
  const actions = useMemo(
    () => ({
      setDraft: (value: string) => dispatch({ type: 'draft', value }),
      setPhoto: (value: string[]) => dispatch({ type: 'photo', value }),
      setDocuments: (value: Attachment[]) => dispatch({ type: 'documents', value }),
      setHint: (value: string) => dispatch({ type: 'hint', value }),
      setWaiting: (value: boolean) => dispatch({ type: 'waiting', value }),
      setPendingSearch: (value: string) => dispatch({ type: 'search', value }),
      setProcedure: (value: ChosenProcedure | null) => dispatch({ type: 'procedure', value }),
      fill: (draft: string, photo: string[], documents: Attachment[], procedure: ChosenProcedure | null = null) =>
        dispatch({ type: 'fill', draft, photo, documents, procedure }),
      append: (text: string) => dispatch({ type: 'append', text }),
      clear: () => dispatch({ type: 'fill', draft: '', photo: [], documents: [], procedure: null })
    }),
    []
  )
  return { ...state, ...actions, idleMode, setIdleMode, idleSearch, setIdleSearch }
}

/** What `useComposer` returns. */
export type Composer = ReturnType<typeof useComposer>
