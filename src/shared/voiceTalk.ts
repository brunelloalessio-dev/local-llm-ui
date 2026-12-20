// The pure parts of «Parla con Fioca»: the hands-free loop of listening, thinking and speaking.
import type { UiMessage } from './messageTypes'

/** How long the voice must stay quiet, in milliseconds, before what was said is sent. */
export const TALK_SILENCE_MS = 1800
/** How long to wait for the model to start working after the message is sent, before listening again. */
export const TALK_START_WAIT_MS = 10_000

/** What the loop is doing now. */
export type TalkPhase = 'listening' | 'thinking' | 'speaking'

/**
 * The answer to read aloud after a message was sent: the last message, if it is the model's, written after
 * the chat had `sentCount` messages and not empty.
 *
 * @param messages - the open chat
 * @param sentCount - how many messages the chat had when the spoken one was sent
 * @returns the answer, or null when there is nothing to read
 * @example lastAnswer([user, assistant], 0) // the assistant message
 */
export function lastAnswer(messages: UiMessage[], sentCount: number): UiMessage | null {
  const last = messages[messages.length - 1]
  if (!last || last.role !== 'assistant' || messages.length <= sentCount) return null
  return last.content.trim() ? last : null
}

/**
 * A voice-like movement for the flame while Fioca speaks: the speech engine gives no sound level, so the
 * level follows the rhythm of words, with short pauses.
 *
 * @param seconds - time, in seconds
 * @returns a level from 0 to 1
 */
export function speakingLevel(seconds: number): number {
  const words = Math.max(
    0,
    Math.sin(seconds * 2.3) * 0.5 + Math.sin(seconds * 5.9) * 0.3 + Math.sin(seconds * 11.3) * 0.2
  )
  const breath = Math.sin(seconds * 0.8) > -0.75 ? 1 : 0.15
  return Math.min(1, 0.2 + words * 0.8 * breath)
}

/**
 * The level of a microphone from its samples.
 *
 * @param samples - bytes of the time-domain data of an analyser (128 is silence)
 * @returns a level from 0 to 1
 */
export function micLevel(samples: ArrayLike<number>): number {
  if (samples.length === 0) return 0
  let sum = 0
  for (let i = 0; i < samples.length; i += 1) {
    const centred = (samples[i] - 128) / 128
    sum += centred * centred
  }
  return Math.min(1, Math.sqrt(sum / samples.length) * 5)
}
