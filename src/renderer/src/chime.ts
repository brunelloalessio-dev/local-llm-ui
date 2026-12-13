/*
 * Fioca. Copyright (C) 2026 Alessio Brunello.
 * SPDX-License-Identifier: AGPL-3.0-only
 * Software libero senza alcuna garanzia, con condizioni aggiuntive (articolo 7): vedi LICENSE e NOTICE.
 * Free software, no warranty; additional terms under section 7 apply: see LICENSE and NOTICE.
 */
// The short sound of a finished reply, drawn with the browser's own synthesiser: no file to ship.

import { readAppearance } from './appearance'

/** Kept for the whole session: a browser lets it play only if a click or a key woke it up. */
let audio: AudioContext | null = null

/**
 * Wakes the synthesiser up. To be called inside a click or a key press, or an iPhone stays silent.
 */
export function primeChime() {
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume()
}

/** Plays two soft notes, the second a little higher. */
export function chime() {
  primeChime()
  const context = audio
  if (!context) return
  for (const [frequency, delay] of [
    [660, 0],
    [880, 0.12]
  ]) {
    const start = context.currentTime + delay
    const tone = context.createOscillator()
    const volume = context.createGain()
    tone.frequency.value = frequency
    volume.gain.setValueAtTime(0.0001, start)
    volume.gain.exponentialRampToValueAtTime(0.08, start + 0.02)
    volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.3)
    tone.connect(volume).connect(context.destination)
    tone.start(start)
    tone.stop(start + 0.32)
  }
}

/** Wakes the synthesiser inside the click that sends a message, if this device asked for the sound. */
export function primeChimeIfOn() {
  if (readAppearance().sound === 'on') primeChime()
}

/** Plays the sound of a finished reply, if this device asked for it. */
export function chimeIfOn() {
  if (readAppearance().sound === 'on') chime()
}
