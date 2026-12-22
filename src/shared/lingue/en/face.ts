// The translator for two people in front of the same screen.
import type { Testi } from '../it'

export const face: Testi['face'] = {
  title: 'Translator for two',
  half: (language) => `Half in ${language}`,
  language: 'Language',
  turn: 'Turn the half in front',
  close: 'Close',
  note: 'It stays on the computer and is not saved.',
  problems: {
    online: 'The model in use is online: the translator needs one that stays on the computer.',
    busy: 'The computer is answering another question: try again in a moment.',
    failed: 'It did not work: try again.'
  }
}
