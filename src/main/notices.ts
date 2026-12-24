// The notices of the system: an automation that has finished, a timer that ran out, a long answer that is ready.
import { Notification, type BrowserWindow } from 'electron'
import { DIARY_ID, doneMessage, MORNING_ID } from '../shared/automations'
import type { ChatEvent, Command } from '../shared/types'
import type { Finished } from './automationRunner'
import { computerTexts } from './language'
import { longReplyChat } from './longReply'
import { getConversation, getState } from './store'
import type { Rang } from './timers'

/** Kept aside: a garbage-collected notification no longer responds to clicks. */
const kept = new Map<string, Notification>()

/**
 * The three notices. None is shown when what it says is already in front of the person.
 *
 * @param current - the window there is now, if any
 * @param showWindow - brings the window to the front
 * @param sendCommand - brings it to the front and asks the page for something
 * @returns what to call when an automation has finished, a timer rang, or something happened in a reply
 */
export function notices(
  current: () => BrowserWindow | null,
  showWindow: () => void,
  sendCommand: (name: Command) => void
) {
  const focused = () => Boolean(current()?.isFocused())
  /** Opens a chat, or only the window when the chat is gone, even if the click comes the next day. */
  const openChat = (chatId: string) => (getConversation(chatId) ? sendCommand(`apri:${chatId}`) : showWindow())

  /** Shows one and keeps it until it is replaced by another with the same key. */
  function show(key: string, body: string, onClick: () => void): Notification {
    const notification = new Notification({ title: 'Fioca', body })
    notification.on('click', onClick)
    kept.set(key, notification)
    notification.show()
    return notification
  }

  return {
    /** An automation has written its chat, or the morning sheet is ready. */
    finished({ automazione: automation, chatId }: Finished): void {
      // With the window in front, the new chat is already visible. ! Nothing appears by itself for the diary: its
      // notice is all there is.
      if (!Notification.isSupported() || (focused() && automation.id !== DIARY_ID)) return
      show(automation.id, doneMessage(automation, computerTexts().automations), () =>
        automation.id === MORNING_ID
          ? sendCommand('morning')
          : automation.id === DIARY_ID
            ? sendCommand('diary')
            : openChat(chatId)
      )
    },

    /** A timer set in a chat ran out. */
    timer({ chatId, text }: Rang): void {
      // Looking at another chat is not seeing this one: the notification is skipped only when it is already open.
      const seen = focused() && getState().activeId === chatId
      if (!Notification.isSupported() || seen) return
      const key = `timer:${chatId}:${Date.now()}`
      show(key, computerTexts().computer.timerRang(text), () => openChat(chatId)).on('close', () => kept.delete(key))
    },

    /** A long answer asked for from the window is ready. */
    longReply(event: ChatEvent): void {
      const chatId = longReplyChat(event, Date.now())
      if (!chatId || !Notification.isSupported() || focused()) return
      show(`reply:${chatId}`, computerTexts().computer.replyReady, () => sendCommand(`apri:${chatId}`))
    }
  }
}
