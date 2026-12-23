import type { Testi } from '../it'

export const sent: Testi['sent'] = {
  voice: 'Voice note sent from the phone',
  file: 'File sent from the phone',
  voiceTitle: (at) =>
    [
      'Voice note',
      new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }),
      new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    ].join(', '),
  documentName: (extension) => `From the phone.${extension}`,
  askDocument: 'Summarise this document.',
  later: 'I am working on it: you will soon find the answer in Fioca.',
  laterVoice: 'I am still listening: you will soon find the words in Fioca.',
  empty: 'No file arrived.',
  unknown: 'I cannot read this kind of file: photo, voice note, PDF, Word, Excel or text.',
  tooBig: 'The file is too big.',
  noText: 'I found no text to read in that file.',
  badPhoto: 'This photo does not open.',
  heic: 'On Windows the photos of an iPhone must be converted first: add “Convert Image” to JPEG in the shortcut.',
  silence: 'I heard no words in this voice note.',
  notHere: 'The chosen model does not stay on the computer: so your things do not go elsewhere, I do not answer here.',
  voiceProblems: {
    unsupported: 'This computer cannot turn voice notes into text yet.',
    'model-missing': 'The dictation language is missing: download it in the Mac settings.',
    failed: 'I could not read this voice note.',
    busy: 'I am already reading another voice note. Try again in a moment.'
  }
}
