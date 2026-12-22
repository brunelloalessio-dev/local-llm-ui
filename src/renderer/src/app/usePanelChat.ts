import { useState } from 'react'
import { panelChat, sideChatOf, type Beside } from '../../../shared/sideChat'
import type { PersistedState } from '../../../shared/types'
import { useWideScreen } from './useWideScreen'

/**
 * Which chat is in the panel beside the open one: a question asked on the side, or a chat opened there with
 * «Open to the side». The second stays while other chats are opened in the middle, until it is closed.
 *
 * @param state - the chats on screen
 * @param openId - the open chat
 * @returns the chat of the panel with its kind, and how to put one there or take it away
 */
export function usePanelChat(state: PersistedState | null, openId: string | null | undefined) {
  const [beside, setBeside] = useState<Beside | null>(null)
  // ! Only in a wide window: narrower there is no room for two chats, and a side question has its own sheet.
  const wide = useWideScreen()
  const shown = panelChat(state, openId, wide ? beside : null)
  return {
    chat: shown?.chat ?? null,
    kind: shown?.kind ?? ('aside' as const),
    openBeside: (id: string) => setBeside({ id, over: sideChatOf(state, openId)?.id }),
    closeBeside: () => setBeside(null)
  }
}
