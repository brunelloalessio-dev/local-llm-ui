// What the sidebar and the expiry notices receive from the app, sliced by topic so that no component
// has to pass it down. The app provides each slice; a component takes only the ones it needs.
import { createContext } from 'react'
import type { ChatTag, TagNames } from '../../../../shared/chatTag'
import type { Expiring } from '../../../../shared/retention'
import type { Conversation, Notebook, OllamaStatus } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { useProvided } from '../chat/conversation'

/** The chats and the folders they sit in. */
export type ChatList = {
  conversations: Conversation[]
  /** All notebooks: the base one and the projects. */
  notebooks: Notebook[]
  /** What the person calls the colours. */
  tagNames: TagNames
  /** Chat on screen. */
  activeId: string | null
  /** Chat that is being answered, if any. */
  answeringId: string | null
  /** How many automations wait to be looked at. */
  automationsWaiting: number
}

/** What can be done to one chat of the list. */
export type RowCommands = {
  /** Opens a chat, optionally on the searched words. */
  onSelect: (id: string, search?: string) => void
  /** Opens a chat in the panel beside the open one. */
  onBeside: (id: string) => void
  onRename: (id: string, title: string) => void
  onDelete: (id: string) => void
  /** Pins or unpins a chat. */
  onPin: (id: string, pinned: boolean) => void
  /** Marks a chat with a colour, or takes the colour away (undefined). */
  onTag: (id: string, tag: ChatTag | undefined) => void
  /** Moves a chat to another notebook. */
  onMove: (conversationId: string, quadernoId: string) => void
  /** Adds the chat `sourceId` at the end of another one. */
  onMerge: (conversationId: string, sourceId: string) => void
  /** Erases a chat everywhere, with the bin, the index and the copies. */
  onEraseAll: (conversationId: string) => void
}

/** What can be asked from the sidebar apart from the single chats. */
export type SidebarCommands = {
  /** Starts a chat. */
  onNew: () => void
  /** Starts a temporary chat: it is not saved. */
  onNewTemporary: () => void
  /** Starts a chat inside a project. */
  onNewIn: (projectId: string) => void
  /** Opens the instructions of a project; an empty id creates one. */
  onProject: (id: string) => void
  /** Gives a project a new name. */
  onRenameProject: (id: string, name: string) => void
  /** Deletes a project; with `withChats` its chats go to the bin too. */
  onDeleteProject: (id: string, withChats: boolean) => void
  /** Saves the order put by hand on the projects or on the pinned chats. */
  onOrder: (kind: 'projects' | 'pinned', ids: string[]) => Promise<unknown>
  /** Opens the automations; absent to hide the entry. */
  onAutomations?: () => void
  /** Closes the drawer on a phone. */
  onClose: () => void
}

/** What the bottom of the sidebar shows and does. */
export type FooterState = {
  /** State of the model server, null while checking. */
  status: OllamaStatus | null
  /** Model in use. */
  model: string
  /** True while its memory is being freed. */
  unloading: boolean
  onUnload: () => void
  onOpenSettings: () => void
  /** How many first steps are done. */
  triesDone: number
  onFirstTries: () => void
}

/** The chats about to be deleted for their age, for the notice and for its sheet. */
export type Expiry = {
  /** Those chats, with the days left. */
  list: Expiring[]
  /** How many chats are already pinned: no more than two. */
  pinnedCount: number
  /** Opens the sheet with the list. */
  onShow: () => void
  /** Dismisses the notice. */
  onDismiss: () => void
  /** Opens one of those chats. */
  onOpen: (id: string) => void
  /** Pins one of those chats. */
  onPin: (id: string) => void
  /** Closes the sheet. */
  onClose: () => void
}

export const ChatListContext = createContext<ChatList | null>(null)
export const RowCommandsContext = createContext<RowCommands | null>(null)
export const SidebarCommandsContext = createContext<SidebarCommands | null>(null)
export const FooterContext = createContext<FooterState | null>(null)
export const ExpiryContext = createContext<Expiry | null>(null)

/** @returns the chats and the folders they sit in */
export const useChatList = () => useProvided(ChatListContext)
/** @returns what a colour is called: the name the person gave it, or the colour itself */
export function useTagName(): (tag: ChatTag) => string {
  const { colori } = useLanguage().testi.barra
  const { tagNames } = useChatList()
  return (tag) => tagNames[tag] ?? colori[tag]
}
/** @returns what can be done to one chat */
export const useRowCommands = () => useProvided(RowCommandsContext)
/** @returns new chats, projects, automations and closing */
export const useSidebarCommands = () => useProvided(SidebarCommandsContext)
/** @returns model status, first steps and settings */
export const useFooter = () => useProvided(FooterContext)
/** @returns the chats about to be deleted and what to do with them */
export const useExpiry = () => useProvided(ExpiryContext)
