// Recording a meeting from the microphone: the button, the bar while it records and what can go wrong.
import type { Testi } from '../it'

export const meeting: Testi['meeting'] = {
  name: 'Record a meeting',
  help: 'Records from the microphone, then transcribes on this computer and prepares the summary.',
  recording: (time) => `Recording · ${time}`,
  only: 'Stays on this computer',
  stop: 'Stop and transcribe',
  cancel: 'Discard',
  transcribing: 'Transcribing the recording…',
  denied: 'The microphone is not allowed: switch it on in System Settings › Privacy & Security › Microphone.',
  failed: 'I cannot record.',
  tooLong: 'The recording stopped by itself: the limit is 90 minutes.',
  fileName: (stamp) => `Meeting ${stamp}.wav`
}
