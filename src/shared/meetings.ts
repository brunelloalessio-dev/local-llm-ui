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
 * The recordings no chat names any more, old enough that none is still waiting to be sent.
 *
 * @param files - the recordings on disk, with when each was written
 * @param named - the file names the chats and the bin still point to
 * @param before - only files written before this moment
 * @returns the names to delete
 */
export function orphanRecordings(
  files: { name: string; written: number }[],
  named: Set<string>,
  before: number
): string[] {
  return files.filter((file) => !named.has(file.name) && file.written < before).map((file) => file.name)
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

/**
 * Gives the chats coming back from a copy the recordings their messages had here: a copy never holds
 * where a file was, and without this the recording would be left with no message, then deleted.
 *
 * @param before - the chats now on this computer
 * @param after - the chats of the copy, changed in place
 */
export function keepRecordingLinks(before: Chat[], after: Chat[]): void {
  const paths = new Map<string, string>()
  /** Every meeting attachment of these chats, with what tells it apart from the others. */
  const each = (chats: Chat[], visit: (key: string, doc: Attachment) => void) => {
    for (const chat of chats)
      for (const message of chat.messages)
        for (const doc of attachmentsOf(message))
          if (isMeetingName(doc.nome)) visit(`${chat.id}/${message.id}/${doc.nome}`, doc)
  }
  each(before, (key, doc) => doc.originalPath && paths.set(key, doc.originalPath))
  each(after, (key, doc) => {
    const path = paths.get(key)
    if (path) doc.originalPath = path
  })
}
