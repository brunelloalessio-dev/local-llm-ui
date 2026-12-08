// Which language to use. A new language is a file next to this one and a row in TESTI.
import { en } from './en'
import { it, type Testi } from './it'

export type { Testi }

/** The texts of every language, by code. */
export const TESTI = { it, en }

/** Code of an available language. */
export type Lingua = keyof typeof TESTI

/** `auto` follows the device showing the page. */
export type SceltaLingua = Lingua | 'auto'

/** The available codes. */
export const LINGUE = Object.keys(TESTI) as Lingua[]

/** True if the value is a language choice that can be saved. */
export const linguaValida = (valore: unknown): valore is SceltaLingua =>
  valore === 'auto' || (typeof valore === 'string' && Object.hasOwn(TESTI, valore))

/**
 * The language to show.
 *
 * @param scelta What was picked in the Settings.
 * @param delSistema A system code such as `it-IT`. Whoever has no language of theirs reads English.
 * @example linguaDa('auto', 'de-DE') // 'en'
 */
export function linguaDa(scelta: SceltaLingua | undefined, delSistema: string): Lingua {
  if (scelta && scelta !== 'auto') return scelta
  const base = delSistema.toLowerCase().split('-')[0]
  return LINGUE.find((lingua) => lingua === base) ?? 'en'
}
