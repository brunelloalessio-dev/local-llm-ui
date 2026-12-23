// How the list is being looked at right now: searched words, the title being changed, open folders.
// It belongs to the sidebar, not to a row, so a title being written survives a chat that changes place.
import { createContext, useCallback, useMemo, useState } from 'react'
import { tagsInUse, type ChatTag } from '../../../../shared/chatTag'
import { useProvided } from '../chat/conversation'
import { FOLDERS_KEY, rememberedFolders } from './chatList'
import { useChatList } from './sidebarState'

/** What the rows and the folders share. */
export type ListView = {
  /** The search field as written. */
  query: string
  setQuery: (value: string) => void
  /** The only colour shown, picked with a dot under the search; empty for all. */
  tag: ChatTag | ''
  setTag: (tag: ChatTag | '') => void
  /** The chat whose title is being changed and what is written so far; null if none. */
  renaming: { id: string; draft: string } | null
  setRenaming: (value: { id: string; draft: string } | null) => void
  /** Whether a project folder is open. */
  isOpen: (id: string) => boolean
  /** Opens or closes a folder and remembers it on this device. */
  setFolderOpen: (id: string, open: boolean) => void
}

export const ListViewContext = createContext<ListView | null>(null)
/** @returns how the list is being looked at */
export const useListView = () => useProvided(ListViewContext)

/**
 * Holds the view of the list, for the sidebar to provide.
 *
 * @returns the searched words, the renaming and the folders
 */
export function useListViewState(): ListView {
  const { conversations, activeId } = useChatList()
  const [query, setQuery] = useState('')
  const [picked, setTag] = useState<ChatTag | ''>('')
  // When its last chat loses the colour the dot is gone: the filter must not stay behind, with nothing to take it off.
  const tag = picked && tagsInUse(conversations.filter((chat) => !chat.repoId)).includes(picked) ? picked : ''
  const [renaming, setRenaming] = useState<ListView['renaming']>(null)
  const [openFolders, setOpenFolders] = useState(rememberedFolders)
  const activeFolder = conversations.find((conversation) => conversation.id === activeId)?.quadernoId
  // Never touched: open if you are inside it, or if it is empty and you need to see how to start.
  // Kept stable: a new function on every token would redraw every chat in the list.
  const isOpen = useCallback(
    (id: string) =>
      openFolders[id] ?? (id === activeFolder || !conversations.some((conversation) => conversation.quadernoId === id)),
    [openFolders, activeFolder, conversations]
  )
  const setFolderOpen = useCallback((id: string, open: boolean) => {
    setOpenFolders((current) => {
      const next = { ...current, [id]: open }
      localStorage.setItem(FOLDERS_KEY, JSON.stringify(next))
      return next
    })
  }, [])
  return useMemo(
    () => ({ query, setQuery, tag, setTag, renaming, setRenaming, isOpen, setFolderOpen }),
    [query, setQuery, tag, setTag, renaming, setRenaming, isOpen, setFolderOpen]
  )
}
