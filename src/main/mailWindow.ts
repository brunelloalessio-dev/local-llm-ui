/**
 * Opens a draft in the computer's mail program (decided on 22/12/2026). ! Only from the window and only with a click;
 * Fioca never sends: the person does, from there. The link is written here, so the page cannot open anything else.
 */
import { clipboard, ipcMain, shell } from 'electron'
import { MAIL_LINK_MAX } from '../shared/limits'
import { mailLink, mailRequest } from '../shared/mailDraft'

/** What became of a draft: `pasted` when its text was too long for the link and is on the clipboard instead. */
export type MailOutcome = 'opened' | 'pasted' | 'failed'

/**
 * Opens the mail program on a draft.
 *
 * @param value - the draft, not trusted
 * @param platform - the system: Windows cuts long links
 * @returns what happened
 */
export async function openMail(value: unknown, platform = process.platform): Promise<MailOutcome> {
  const draft = mailRequest(value)
  if (!draft) return 'failed'
  const whole = mailLink(draft)
  const fits = whole.length <= MAIL_LINK_MAX[platform === 'win32' ? 'windows' : 'others']
  try {
    if (!fits) clipboard.writeText(draft.body)
    await shell.openExternal(fits ? whole : mailLink({ ...draft, body: '' }))
    return fits ? 'opened' : 'pasted'
  } catch {
    // No mail program on this computer.
    return 'failed'
  }
}

ipcMain.handle('mail:open', (_event, draft: unknown) => openMail(draft))
