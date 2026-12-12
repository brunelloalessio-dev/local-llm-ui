// The recovery phrase of the encrypted chats: twelve words that bring back the key on another computer.
import { RECOVERY_WORDS } from './recoveryWords'

/** How many words a phrase has, and how many of them carry the random part (the last one is a check). */
export const PHRASE_WORDS = 12
export const SEED_BYTES = PHRASE_WORDS - 1

/**
 * A CRC-8 of some bytes: one wrong or swapped word changes it, so a typo is caught before trying the key.
 *
 * @param bytes - the random part of the phrase
 * @returns one byte
 */
function checkByte(bytes: Uint8Array): number {
  let crc = 0
  for (const byte of bytes) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit += 1) crc = crc & 0x80 ? ((crc << 1) ^ 0x07) & 0xff : (crc << 1) & 0xff
  }
  return crc
}

/**
 * The words of a seed.
 *
 * @param seed - the random part, `SEED_BYTES` long
 * @returns the twelve words, the last one being the check
 * @throws if the seed has the wrong length
 */
export function phraseFromSeed(seed: Uint8Array): string[] {
  if (seed.length !== SEED_BYTES) throw new Error('Wrong seed length')
  return [...seed, checkByte(seed)].map((byte) => RECOVERY_WORDS[byte])
}

/**
 * One word as typed: lower case, no accents, no spaces or punctuation around it.
 *
 * @param word - what was typed
 * @returns the word in the form of the list
 * @example normalWord(' Caffè. ') // 'caffe'
 */
export function normalWord(word: string): string {
  return word
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z]/g, '')
}

/**
 * Splits a phrase pasted or typed in one field: spaces, commas, new lines and numbers like «1.» are ignored.
 *
 * @param text - the phrase as written
 * @returns the words found
 */
export function splitPhrase(text: string): string[] {
  return text
    .split(/[\s,;]+/)
    .map(normalWord)
    .filter(Boolean)
}

/**
 * The seed of a phrase, if the phrase is right.
 *
 * @param words - the twelve words, in any case and with or without accents
 * @returns the seed, or why it is not valid: a word not in the list (with its place, from 1), a wrong
 *   count, or a check word that does not match (a word mistyped into another one of the list)
 */
export function seedFromPhrase(
  words: string[]
): { ok: true; seed: Uint8Array } | { ok: false; why: 'count' | 'check' } | { ok: false; why: 'word'; at: number } {
  if (words.length !== PHRASE_WORDS) return { ok: false, why: 'count' }
  const bytes: number[] = []
  for (const [at, word] of words.entries()) {
    const byte = RECOVERY_WORDS.indexOf(normalWord(word))
    if (byte < 0) return { ok: false, why: 'word', at: at + 1 }
    bytes.push(byte)
  }
  const seed = Uint8Array.from(bytes.slice(0, SEED_BYTES))
  return checkByte(seed) === bytes[SEED_BYTES] ? { ok: true, seed } : { ok: false, why: 'check' }
}

/**
 * The two words to write again before encrypting: one in the first half, one in the second.
 *
 * @param random - a number from 0 to 1, `Math.random` by default
 * @returns two places, counted from 1
 */
export function wordsToCheck(random: () => number = Math.random): [number, number] {
  const half = PHRASE_WORDS / 2
  return [1 + Math.floor(random() * half), half + 1 + Math.floor(random() * half)]
}
