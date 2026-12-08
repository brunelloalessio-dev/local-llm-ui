// What the computer says while preparing itself: the checklist of the first start.
import type { Testi } from '../it'

export const checklist: Testi['checklist'] = {
  cannotCreatePython: 'I cannot create the Python folder.',
  libraryFailed: 'The library did not install.',
  downloadInterrupted: 'The download stopped. Try again: it resumes where it was.',
  cannotDownload: (status) => `Ollama cannot download it (${status}).`,
  downloadFailed: (reason) => `Download failed: ${reason}`,
  ollamaSilent: 'Ollama does not answer.',
  alreadyWriting: 'The computer is already writing an answer.',
  saidNothing: 'The model answered nothing.',
  fiveMinutes: 'After five minutes it has not answered yet.',
  trialSystem: 'You are an assistant. Answer in English with one short sentence.',
  trialQuestion: 'Introduce yourself.'
}
