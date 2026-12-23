/**
 * Turns a recording into the plain WAV whisper.cpp reads. A voice note of WhatsApp is Opus: the engine of the window
 * knows it already, so nothing else has to be installed.
 *
 * ! The sound may come from a phone or from a bot: it is opened in a window of its own that is never shown, without Node,
 * without a page of Fioca and without the network, thrown away right after.
 */
import { BrowserWindow, session } from 'electron'
import { VOICE_DECODE_MS, WHISPER_RATE } from '../shared/limits'
import { encodeWav } from '../shared/wav'

/** What runs in the hidden window: the samples of the sound in one channel, as 16-bit numbers in base64. */
const DECODE = `async (encoded, rate) => {
  const letters = atob(encoded)
  const bytes = new Uint8Array(letters.length)
  for (let at = 0; at < bytes.length; at += 1) bytes[at] = letters.charCodeAt(at)
  const sound = await new OfflineAudioContext(1, 1, rate).decodeAudioData(bytes.buffer)
  const channels = Array.from({ length: sound.numberOfChannels }, (_, index) => sound.getChannelData(index))
  const samples = new Int16Array(sound.length)
  for (let at = 0; at < samples.length; at += 1) {
    let sum = 0
    for (const channel of channels) sum += channel[at]
    samples[at] = Math.round(Math.max(-1, Math.min(1, sum / channels.length)) * 0x7fff)
  }
  const out = new Uint8Array(samples.buffer)
  let text = ''
  for (let at = 0; at < out.length; at += 0x8000) text += String.fromCharCode(...out.subarray(at, at + 0x8000))
  return btoa(text)
}`

/**
 * The recording as WAV at the rate of speech.
 *
 * @param bytes - the recording, in any format the window can play
 * @returns the WAV file, or null when it cannot be played
 */
export async function wavOf(bytes: Uint8Array): Promise<Uint8Array | null> {
  // One name for all: Electron keeps every session until it closes.
  const apart = session.fromPartition('sound', { cache: false })
  apart.webRequest.onBeforeRequest((details, answer) => answer({ cancel: !details.url.startsWith('data:') }))
  const window = new BrowserWindow({
    show: false,
    webPreferences: { session: apart, sandbox: true, contextIsolation: true, nodeIntegration: false }
  })
  let timer: NodeJS.Timeout | undefined
  try {
    await window.loadURL('data:text/html,')
    const encoded = JSON.stringify(Buffer.from(bytes).toString('base64'))
    const late = new Promise<never>((_, fail) => {
      timer = setTimeout(() => fail(new Error('Too slow')), VOICE_DECODE_MS)
    })
    const samples: unknown = await Promise.race([
      window.webContents.executeJavaScript(`(${DECODE})(${encoded}, ${WHISPER_RATE})`),
      late
    ])
    const heard = Buffer.from(String(samples), 'base64')
    if (heard.length < 2) return null
    // A copy: the numbers must start at an even place in memory.
    return encodeWav([new Int16Array(new Uint8Array(heard).buffer, 0, heard.length >> 1)], WHISPER_RATE)
  } catch {
    return null
  } finally {
    clearTimeout(timer)
    window.destroy()
  }
}
