// Sends the result of an automation to the bot's allowed ids, when the person turned it on.
import { externalDestination } from '../computerFiles'
import { recordError } from '../errorLog'
import { computerTexts } from '../language'
import { getConversation, getSettings, sortedConversations } from '../store'
import { isPrivateReading } from '../../shared/calendar'
import { splitReply, telegramIds } from '../../shared/telegram'
import type { Automation } from '../../shared/automations'
import type { Finished } from '../automationRunner'
import { telegramApi, type TelegramApi } from './telegram'

// The app starts the bot from here too, so its two halves come in one line.
export { startTelegram } from './telegram'

/**
 * Sends an automation's answer to Telegram. An answer built on private data (Calendar, reminders,
 * project documents, a watched folder, external programs) goes as a notice with its title only.
 * ! Nothing is sent with the bot or this switch off, or when the chat's model is not on this computer.
 *
 * @param automation - which one ran
 * @param chatId - the chat it wrote
 * @param api - how to send; the real one unless a test replaces it
 * @returns resolves when sent; a failure is only recorded
 */
export async function sendAutomationResult(automation: Automation, chatId: string, api?: TelegramApi): Promise<void> {
  const settings = getSettings()
  if (!settings.telegramOn || !settings.telegramAutomations || !settings.telegramToken) return
  const ids = telegramIds(settings.telegramUsers)
  const chat = getConversation(chatId)
  const answer = chat?.messages.at(-1)
  if (!ids.length || !chat || answer?.role !== 'assistant' || !answer.content.trim()) return
  if (await externalDestination(chat.model)) return
  // ! The earlier runs count too: their answers and notes travel into the next one.
  const hidden =
    Boolean(automation.folder) ||
    [chat, ...sortedConversations().filter((other) => other.automationId && other.automationId === chat.automationId)]
      .flatMap((run) => run.transcript)
      .some((message) => isPrivateReading(message.tool_name))
  const words = computerTexts().telegram
  const text = hidden ? words.ready(chat.title) : `${chat.title}\n\n${answer.content}`
  const bot = api ?? telegramApi(settings.telegramToken)
  try {
    for (const id of ids) for (const piece of splitReply(text)) await bot.send(Number(id), piece)
  } catch (error) {
    recordError('telegram', error instanceof Error ? error.message : String(error))
  }
}

/**
 * What happens when an automation finishes: the computer's notification, and the bot when asked.
 *
 * @param notify - shows the notification
 * @returns the callback for the automations
 */
export function alsoToTelegram(notify: (finished: Finished) => void): (finished: Finished) => void {
  return (finished) => {
    void sendAutomationResult(finished.automazione, finished.chatId)
    notify(finished)
  }
}
