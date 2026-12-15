// Small scripts the model proposes: the card under the answer and the switch in the Settings.
import type { Testi } from '../it'

export const code: Testi['code'] = {
  gone: 'This card is gone.',
  off: 'Programs proposed by the model are switched off in the Settings.',
  busy: 'Another program is still running: wait for it to finish.',
  noSandbox: 'The program that isolates scripts on the Mac is missing: nothing is run.',
  noPython: 'Python cannot be found: check the path in the Settings.',
  cardTitle: 'Run this program?',
  run: 'Run',
  no: 'Not now',
  running: 'Running…',
  dropped: 'Not run.',
  safeMac: 'It runs on your computer, with no network and no writing outside a temporary folder.',
  safeOther: 'It runs on your computer, in a temporary folder, and stops after a few seconds. Read the code carefully.',
  safeJs: 'It runs inside Fioca, with no network, no files and no other programs, and stops after a few seconds.',
  output: 'Output',
  errors: 'Errors',
  nothing: '(nothing)',
  stopped: 'Stopped: it ran out of time.',
  took: (seconds) => `${seconds} s`,
  failed: (code) => `Finished with an error (code ${code ?? '?'}).`,
  settings: {
    title: 'Programs proposed by the model',
    text: 'The model may propose a small Python or JavaScript program for an exact calculation. You see it and start it with «Run»: it never starts by itself. Python on the Mac uses no network and writes nowhere but a temporary folder; on Windows it only has the temporary folder and a time limit. JavaScript runs inside Fioca, with no network and no files, on every computer. Only with a model that stays on the computer, and only from the window.'
  }
}
