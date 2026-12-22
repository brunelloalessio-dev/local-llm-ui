// The card of a mail drafted by the model.
import type { Testi } from '../it'

export const mail: Testi['mail'] = {
  title: 'Mail draft',
  to: 'To',
  subject: 'Subject',
  body: 'Text',
  toHint: 'name@example.com',
  open: 'Open in Mail',
  openOther: 'Open in the mail program',
  copy: 'Copy',
  copied: 'Copied',
  note: 'Fioca does not send it: you do, from the mail program.',
  wrongTo: 'This address does not look right.',
  opened: 'Opened in the mail program: check it and send it from there.',
  pasted: 'The text is long: it has been copied, paste it in the mail that opened.',
  failed: 'There is no mail program to be found: copy the text.'
}
