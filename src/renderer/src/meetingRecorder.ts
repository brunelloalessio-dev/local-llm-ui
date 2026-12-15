import { MEETING_MAX_MINUTES, MEETING_SAMPLE_RATE } from '../../shared/limits'
import { Downsampler, encodeWav } from '../../shared/wav'

/** A recording in progress. */
export type Recording = {
  /** Ends the recording and gives the sound as a WAV file. */
  stop: () => Blob
  /** Ends the recording and throws the sound away. */
  cancel: () => void
}

/** What came of the request for the computer's sound: `failed` when the system gave no sound. */
export type ComputerSound = 'ok' | 'denied' | 'unsupported' | 'failed' | 'off'

/**
 * Asks the window for the computer's own sound: a capture of the screen whose picture is dropped at once.
 *
 * @returns the sound alone, or why there is none
 */
async function computerSound(): Promise<{ stream: MediaStream } | { why: Exclude<ComputerSound, 'ok' | 'off'> }> {
  const status = (await window.lume.computerAudio?.()) ?? 'unsupported'
  if (status !== 'ok') return { why: status }
  try {
    const display = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
    // ! The picture of the screen is never kept or looked at: only the sound goes on.
    display.getVideoTracks().forEach((track) => track.stop())
    const sound = display.getAudioTracks()
    if (sound.length) return { stream: new MediaStream(sound) }
    display.getTracks().forEach((track) => track.stop())
    return { why: 'failed' }
  } catch (error) {
    const denied = error instanceof DOMException && error.name === 'NotAllowedError'
    return { why: denied ? 'denied' : 'failed' }
  }
}

/**
 * Starts recording from the microphone and, if asked, the computer's own sound too, mixed into one track.
 * The sound is kept in memory at the rate of speech, so that an hour is about 115 MB; it stops by itself
 * after `MEETING_MAX_MINUTES`.
 *
 * ! Nothing is sent anywhere here: the file stays in the page until the person attaches it.
 *
 * @param onLimit - called when the recording reached the longest time
 * @param withComputer - also record what the computer plays (a call), where the system allows it
 * @returns the recording, and what came of the computer's sound (`off` when not asked)
 * @throws if the microphone is not allowed or does not exist
 */
export async function startRecording(
  onLimit: () => void,
  withComputer = false
): Promise<{ recording: Recording; computer: ComputerSound }> {
  // ! The computer's sound first: the system grants a capture only right after the click.
  const extra = withComputer ? await computerSound() : null
  /** Switches off what was opened when something after it fails. */
  const stopExtra = () => {
    if (extra && 'stream' in extra) extra.stream.getTracks().forEach((track) => track.stop())
  }
  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      // Echo cancellation also keeps the speakers out of the microphone: the call is recorded once.
      audio: { echoCancellation: true, noiseSuppression: true }
    })
  } catch (error) {
    stopExtra()
    throw error
  }
  let context: AudioContext
  let sources: MediaStreamAudioSourceNode[]
  try {
    context = new AudioContext()
    const audio = context
    sources = [stream, ...(extra && 'stream' in extra ? [extra.stream] : [])].map((one) =>
      audio.createMediaStreamSource(one)
    )
  } catch (error) {
    stream.getTracks().forEach((track) => track.stop())
    stopExtra()
    throw error
  }
  // A script processor is old but needs no extra file, which the page's rules would not allow.
  const processor = context.createScriptProcessor(4096, 1, 1)
  const mute = context.createGain()
  mute.gain.value = 0
  const down = new Downsampler(context.sampleRate, MEETING_SAMPLE_RATE)
  const chunks: Int16Array[] = []
  let samples = 0
  const limit = MEETING_MAX_MINUTES * 60 * MEETING_SAMPLE_RATE
  let ended = false
  processor.onaudioprocess = (event) => {
    if (ended) return
    const block = down.push(event.inputBuffer.getChannelData(0))
    chunks.push(block)
    samples += block.length
    if (samples >= limit) onLimit()
  }
  // * Two sources on one input are added together: the microphone and the call become one voice track.
  for (const source of sources) source.connect(processor)
  processor.connect(mute)
  mute.connect(context.destination)

  /** Switches the microphone, and the computer's sound, off. */
  const release = () => {
    ended = true
    processor.disconnect()
    for (const source of sources) source.disconnect()
    stream.getTracks().forEach((track) => track.stop())
    stopExtra()
    void context.close()
  }
  return {
    recording: {
      stop: () => {
        release()
        return new Blob([encodeWav(chunks, MEETING_SAMPLE_RATE)], { type: 'audio/wav' })
      },
      cancel: release
    },
    computer: !extra ? 'off' : 'stream' in extra ? 'ok' : extra.why
  }
}
