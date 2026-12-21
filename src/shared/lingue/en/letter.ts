// The card of a letter written by the model.
import type { Testi } from '../it'

export const letter: Testi['letter'] = {
  title: 'Letter',
  sender: 'From',
  senderHint: 'Your name\nStreet and number\nPostcode and town',
  recipient: 'To',
  recipientHint: 'Name or company\nStreet and number\nPostcode and town',
  place: 'Place',
  date: 'Date',
  subject: 'Subject',
  body: 'Text',
  closing: 'Closing',
  keepSender: 'Keep it on this computer',
  replaceSender: 'Keep this one instead of the one before',
  notKept: 'This computer can’t keep it safe: you’ll have to write it each time.',
  noSender: 'Your address is missing: write it in.',
  noRecipient: 'The address is missing: Fioca doesn’t make it up, write it in.',
  noNumber: 'Where you see ________ a number is missing, such as the contract’s: write it in.',
  unsure: 'Check addresses and numbers: they are not in what you wrote to me.',
  sign: 'Add my signature',
  unsign: 'Remove the signature',
  signed: 'With your signature, under the closing.',
  savePdf: 'Save PDF',
  saveWord: 'Save Word',
  sendBy: (by, notice, expiry) => `Send it by ${by}: the contract ends on ${expiry}, with ${notice} of notice.`,
  sendByPast: (by, notice, expiry) =>
    `The last day was ${by} (it ends on ${expiry}, ${notice} of notice): check what happens now.`,
  failed: 'The PDF could not be made. Try again.',
  fileName: 'letter'
}
