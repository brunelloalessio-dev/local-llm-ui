// Recording a meeting from the microphone, and the computer's sound if chosen: the button, its menu, the bar
// while it records and what can go wrong.
import type { Testi } from '../it'

export const meeting: Testi['meeting'] = {
  name: 'Record a meeting',
  help: 'Records the meeting, then transcribes on this computer and prepares the summary.',
  microphoneOnly: 'Microphone only',
  withComputer: 'Microphone and computer sound',
  sources: { microphone: 'From the microphone', both: 'From the microphone and the computer sound' },
  computerDenied:
    'For the computer sound the Mac wants permission to record the screen and audio, in System Settings › Privacy & Security: Fioca keeps only the sound. Meanwhile I record the microphone.',
  computerMissing: 'The computer sound is not coming through: I record the microphone only.',
  recording: (time) => `Recording · ${time}`,
  only: 'Stays on this computer',
  stop: 'Stop and transcribe',
  cancel: 'Discard',
  transcribing: 'Transcribing the recording…',
  denied: 'The microphone is not allowed: switch it on in System Settings › Privacy & Security › Microphone.',
  failed: 'I cannot record.',
  tooLong: 'The recording stopped by itself: the limit is 90 minutes.',
  fileName: (stamp) => `Meeting ${stamp}.wav`,
  list: 'Meetings',
  listTitle: 'Meetings',
  listSubtitle: 'The ones recorded from here. The file stays the one on the message.',
  loading: 'Reading the meetings…',
  empty: 'No meetings. Record from the meeting button in the message box.',
  play: 'Play again',
  playing: 'Playing',
  hearHint: 'Click a sentence to hear it again from there; another click stops it.',
  hearFrom: (at) => `Hear again from ${at}`,
  player: 'The recording',
  missing: 'The recording is gone.',
  replayFailed: 'I cannot play it again.'
}
