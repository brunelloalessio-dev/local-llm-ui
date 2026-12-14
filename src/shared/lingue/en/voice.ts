// Piper, the more natural voice for «Read aloud»: its row in the Settings and what the computer says when it fails.
import type { Testi } from '../it'

export const voice: Testi['voice'] = {
  name: 'Natural voice for «Read aloud»',
  note: 'Piper reads the answers with a more natural voice than the computer’s, without the internet. It is downloaded once, about 300 MB.',
  install: 'Download',
  installing: 'Downloading Piper and the voices, it may take a few minutes…',
  ready: 'Ready: «Read aloud» uses this voice on the computer.',
  remove: 'Remove',
  noPython: 'Python 3.9 or newer is missing: Piper needs it to install.',
  failed: 'Piper did not install. Check the connection and try again.'
}
