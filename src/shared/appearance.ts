/*
 * Fioca. Copyright (C) 2026 Alessio Brunello.
 * SPDX-License-Identifier: AGPL-3.0-only
 * Software libero senza alcuna garanzia, con condizioni aggiuntive (articolo 7): vedi LICENSE e NOTICE.
 * Free software, no warranty; additional terms under section 7 apply: see LICENSE and NOTICE.
 */
import { isObject } from './validate'

/** How big the text is. The choice is per device: a phone and a Mac need not agree. */
export type TextSize = 'small' | 'normal' | 'large'
/** `auto` follows the system; `paper` is a warm light page, `contrast` a dark one with no faded text. */
export type ThemeChoice = 'auto' | 'dark' | 'light' | 'paper' | 'contrast'
/** `system` follows the "reduce motion" setting of the device; `less` always switches movement off. */
export type MotionChoice = 'system' | 'less'
/** `easy` is a plainer typeface with more air between letters and words, easier on tired eyes and for dyslexia. */
export type FontChoice = 'normal' | 'easy'
/** `on` plays a short chime on this device when a reply is finished. */
export type SoundChoice = 'off' | 'on'

/** What the person chose about the look of the page. */
export type Appearance = {
  text: TextSize
  theme: ThemeChoice
  motion: MotionChoice
  font: FontChoice
  sound: SoundChoice
}

/** Dark and system motion, as before this setting existed. */
export const DEFAULT_APPEARANCE: Appearance = {
  text: 'normal',
  theme: 'dark',
  motion: 'system',
  font: 'normal',
  sound: 'off'
}

/** Key under which the choice is kept in the browser of each device. */
export const APPEARANCE_KEY = 'lume-aspetto'

/**
 * Reads the saved choice, ignoring whatever is not valid.
 *
 * @param raw the saved text, if any
 * @returns a complete choice
 * @example parseAppearance('{"theme":"light"}') // { text: 'normal', theme: 'light', motion: 'system', font: 'normal', sound: 'off' }
 */
export function parseAppearance(raw: string | null): Appearance {
  let data: unknown
  try {
    data = raw ? JSON.parse(raw) : null
  } catch {
    data = null
  }
  const source = isObject(data) ? data : {}
  /** Takes the saved value only if it is one of the allowed ones. */
  const pick = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
    allowed.includes(value as T) ? (value as T) : fallback
  return {
    text: pick(source.text, ['small', 'normal', 'large'], DEFAULT_APPEARANCE.text),
    theme: pick(source.theme, ['auto', 'dark', 'light', 'paper', 'contrast'], DEFAULT_APPEARANCE.theme),
    motion: pick(source.motion, ['system', 'less'], DEFAULT_APPEARANCE.motion),
    font: pick(source.font, ['normal', 'easy'], DEFAULT_APPEARANCE.font),
    sound: pick(source.sound, ['off', 'on'], DEFAULT_APPEARANCE.sound)
  }
}

/**
 * Whether the page is light, once `auto` is settled.
 *
 * @param theme the choice
 * @param systemIsLight what the system prefers right now
 * @returns true for a light page: the light theme or paper
 */
export function isLight(theme: ThemeChoice, systemIsLight: boolean): boolean {
  return theme === 'auto' ? systemIsLight : theme === 'light' || theme === 'paper'
}

/**
 * The colour of the browser bar, the same as the page under it.
 *
 * @param theme the choice
 * @param light whether the page is light, as `isLight` says
 * @returns a CSS colour
 */
export function barColour(theme: ThemeChoice, light: boolean): string {
  if (theme === 'paper') return '#f2e8d5'
  if (theme === 'contrast') return '#000000'
  return light ? '#fbf9f4' : '#0a0a0a'
}
