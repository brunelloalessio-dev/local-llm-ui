// The language of what the computer itself shows: menu, notification area, dialogs, notifications.
import { app } from 'electron'
import { linguaDa, TESTI, type Lingua, type Testi } from '../shared/lingue/index'
import { getSettings } from './store'

/**
 * The texts in the language chosen in the Settings; with «Automatica», the one of the system.
 *
 * @returns all the texts of that language
 * @example computerTexts().computer.menu.quit
 */
export function computerTexts(): Testi {
  return TESTI[computerLanguage()]
}

/**
 * The code of that same language, for whoever needs more than the texts.
 *
 * @returns the language code
 * @example computerLanguage() // 'it'
 */
export function computerLanguage(): Lingua {
  const system = app.getPreferredSystemLanguages()[0] ?? app.getLocale()
  return linguaDa(getSettings().lingua, system)
}

/** Who redraws something when the language changes. */
let redraw = () => {}

/**
 * Says what to redraw when the language may have changed. Only one listener: the app itself.
 *
 * @param callback redraws menu and notification area
 */
export function onLanguageChange(callback: () => void): void {
  redraw = callback
}

/** Called after the settings are saved, from the window or from another device. */
export function languageMayHaveChanged(): void {
  redraw()
}
