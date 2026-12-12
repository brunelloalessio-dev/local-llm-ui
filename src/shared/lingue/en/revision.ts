// A text revised by the model: the card under the answer and the panel beside the chat.
import type { Testi } from '../it'

export const revision: Testi['revision'] = {
  title: 'Revision',
  card: (count) => `${count} ${count === 1 ? 'change proposed' : 'changes proposed'}`,
  open: 'Open the revision',
  close: 'Close',
  progress: (decided, total) => `${decided} of ${total} decided`,
  acceptAll: 'Accept all',
  rejectAll: 'Reject all',
  accept: 'Accept this change',
  reject: 'Reject this change',
  reset: 'Put back on hold',
  copy: 'Copy the text',
  copied: 'Copied',
  save: 'Save as Word',
  saved: 'Saved',
  note: 'The text below has only the accepted changes: the ones on hold stay as they were.',
  failed: 'It did not work.'
}
