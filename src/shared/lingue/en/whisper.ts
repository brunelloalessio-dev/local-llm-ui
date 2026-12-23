// The reading of voice notes and meetings on Windows.
import type { Testi } from '../it'

export const whisper: Testi['whisper'] = {
  name: 'Voice notes and meetings to text',
  note: 'Windows needs one more program, whisper.cpp, with its model: 200 MB, only once. Then it reads voice notes, WhatsApp ones too, and meetings without the internet.',
  install: 'Download',
  installing: (percent) => `Downloading… ${percent}%`,
  ready: 'Ready: voice notes and meetings become text on this computer.',
  remove: 'Remove',
  busy: 'It is reading a recording: try again when it is done.',
  wontStart:
    'Downloaded, but it does not start on this computer. Usually “Microsoft Visual C++ Redistributable” (x64) is missing: it is on Microsoft’s site.',
  failed:
    'It could not be downloaded, or the file that arrived is not the right one. Check the connection and try again.'
}
