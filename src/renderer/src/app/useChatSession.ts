import { useInsertionEffect } from 'react'
import { useChatDrafts } from './useChatDrafts'
import type { Settings } from '../../../shared/types'
import { useChatActions } from './useChatActions'
import { useModelActions } from './useModelActions'
import { useReconnected } from './useReconnected'
import { useSend } from './useSend'
import type { useAppCore } from './useAppCore'

/** What `useAppCore` returns. */
type Core = ReturnType<typeof useAppCore>

/**
 * Saves some settings and shows the result.
 *
 * @param patch - only the settings that change
 * @param mergeSnapshot - writes the state the computer sent back
 * @returns nothing
 */
export function applySettings(patch: Partial<Settings>, mergeSnapshot: Core['reply']['mergeSnapshot']): void {
  void window.lume.saveSettings(patch).then(mergeSnapshot)
}

/**
 * Opens the settings with fresh values: another device may have changed them.
 *
 * @param core - the menu, the sheet and where the fresh state is written
 * @returns nothing
 */
export function openSettings(core: Core): void {
  core.swipe.setMenu(false)
  core.overlays.setSheet(null)
  void window.lume
    .getState()
    .then(core.reply.mergeSnapshot)
    .finally(() => core.overlays.setSettingsOpen(true))
}

/**
 * The open chat's actions: send, compact, delete, and what happens when the computer is back.
 *
 * @param core - the shared state
 * @param revealSettings - opens the settings
 * @returns the actions the slices and the sheets call
 */
export function useChatSession(core: Core, revealSettings: () => void) {
  const { state, setState, status, setStatus, overlays, composer, reply, swipe, compactingRef } = core
  const handlersRef = core.handlers
  const active = state?.conversations.find((conversation) => conversation.id === state.activeId) ?? null
  useChatDrafts(composer, state?.activeId ?? null, !active?.temporary)
  const sent = useSend({
    state,
    setState,
    active,
    composer,
    reply,
    waitingRef: core.waitingRef,
    lastSent: core.lastSent
  })
  const model = useModelActions({
    state,
    active,
    streaming: reply.streaming,
    setStatus,
    setActivity: reply.setActivity,
    setDisconnected: core.setDisconnected,
    mergeSnapshot: reply.mergeSnapshot
  })
  const chats = useChatActions({
    state,
    active,
    streaming: reply.streaming,
    setMenu: swipe.setMenu,
    overlays,
    composer,
    openSettings: revealSettings,
    mergeSnapshot: reply.mergeSnapshot
  })
  // * Written after drawing, before any effect: the listeners set up once always find this render's actions.
  useInsertionEffect(() => {
    compactingRef.current = model.compacting
    handlersRef.current.newChat = () => {
      void chats.newChat()
    }
    handlersRef.current.askText = (text) => {
      void chats.askFromOutside(text)
    }
    // From a click on the notification of an automation.
    handlersRef.current.openChat = (id) => {
      swipe.setMenu(false)
      void chats.mutate(() => window.lume.setActive(id), true)
    }
  })
  useReconnected(handlersRef, {
    waitingRef: core.waitingRef,
    resent: core.resent,
    streamingRef: reply.streamingRef,
    setState,
    setWaiting: composer.setWaiting,
    send: sent.send,
    adoptReply: reply.adoptReply
  })
  return { active, status, sent, model, chats }
}
