import { MEETING_MAX_MINUTES, MEETING_SAMPLE_RATE } from '../../shared/limits'
import { Downsampler, encodeWav } from '../../shared/wav'

/** A recording in progress. */
export type Recording = {
  /** Ends the recording and gives the sound as a WAV file. */
  stop: () => Blob
  /** Ends the recording and throws the sound away. */
  cancel: () => void
}

/**
 * Starts recording from the microphone. The sound is kept in memory at the rate of speech, so that
 * an hour is about 115 MB; it stops by itself after `MEETING_MAX_MINUTES`.
 *
 * ! Nothing is sent anywhere here: the file stays in the page until the person attaches it.
 *
 * @param onLimit - called when the recording reached the longest time
 * @returns the recording
 * @throws if the microphone is not allowed or does not exist
 */
export async function startRecording(onLimit: () => void): Promise<Recording> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true }
  })
  const context = new AudioContext()
  const source = context.createMediaStreamSource(stream)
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
  source.connect(processor)
  processor.connect(mute)
  mute.connect(context.destination)

  /** Switches the microphone off. */
  const release = () => {
    ended = true
    processor.disconnect()
    source.disconnect()
    stream.getTracks().forEach((track) => track.stop())
    void context.close()
  }
  return {
    stop: () => {
      release()
      return new Blob([encodeWav(chunks, MEETING_SAMPLE_RATE)], { type: 'audio/wav' })
    },
    cancel: release
  }
}
