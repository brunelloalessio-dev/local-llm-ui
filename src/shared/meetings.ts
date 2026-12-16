/**
 * The list of meetings already recorded. A meeting is a message attachment whose name is the one
 * the record button writes (`Riunione …` or `Meeting …`). The list points at that message: it does
 * not keep a second copy of the recording.
 */
import { attachmentsOf } from './attachments'
import { MEETING_PREVIEW, MEETINGS_LIST_MAX } from './limits'
import type { Attachment } from './types'
import { cutText } from './validate'

/** `Riunione 2026-12-16 15.04.wav` or the English `Meeting …`. The time uses a dot, as the file name does. */
const MEETING_NAME = /^(?:Riunione|Meeting) (\d{4}-\d{2}-\d{2}) (\d{2})\.(\d{2})\.wav$/

/** One meeting in the list: where it sits, when it was recorded, and the start of its text. */
export type MeetingLine = {
  chatId: string
  messageId: string
  index: number
  /** `yyyy-MM-dd HH:mm`, taken from the file name. */
  at: string
  chat: string
  text: string
}

/** A chat the list can look through. Only the fields it reads. */
type Chat = {
  id: string
  title: string
  messages: { id: string; documento?: Attachment | null; documenti?: Attachment[] | null }[]
}

/**
 * The date and time written into a meeting file name, from the local clock.
 * UTC would put the list an hour behind in Italy, and on the previous day after midnight.
 *
 * @param now - when the recording stopped
 * @returns `yyyy-MM-dd HH.mm`, the form the file name uses
 * @example meetingStamp(new Date(2026, 11, 16, 15, 4)) // '2026-12-16 15.04'
 */
export function meetingStamp(now: Date): string {
  const pad = (value: number): string => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}.${pad(now.getMinutes())}`
}

/**
 * Whether a file name is a meeting recorded from the button, in either language.
 *
 * @param name - the attachment name
 * @returns true for `Riunione …wav` and `Meeting …wav`
 * @example isMeetingName('Riunione 2026-12-16 15.04.wav') // true
 */
export function isMeetingName(name: string): boolean {
  return MEETING_NAME.test(name)
}

/**
 * The meetings in these chats, newest first. Anything that is not a meeting recording is left out.
 *
 * @param chats - the chats to look through
 * @returns at most `MEETINGS_LIST_MAX` lines
 */
export function meetingsFrom(chats: Chat[]): MeetingLine[] {
  const lines: MeetingLine[] = []
  for (const chat of chats) {
    for (const message of chat.messages) {
      attachmentsOf(message).forEach((doc, index) => {
        const found = MEETING_NAME.exec(doc.nome)
        if (!found) return
        lines.push({
          chatId: chat.id,
          messageId: message.id,
          index,
          at: `${found[1]} ${found[2]}:${found[3]}`,
          chat: chat.title,
          text: cutText(doc.testo, MEETING_PREVIEW)
        })
      })
    }
  }
  return lines.sort((a, b) => b.at.localeCompare(a.at) || a.chat.localeCompare(b.chat)).slice(0, MEETINGS_LIST_MAX)
}
