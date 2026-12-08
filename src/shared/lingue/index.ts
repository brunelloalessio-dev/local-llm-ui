// Quale lingua usare. Una lingua nuova è un file qui accanto e una riga in TESTI.
import { en } from './en'
import { it, type Testi } from './it'

export type { Testi }

export const TESTI = { it, en }

export type Lingua = keyof typeof TESTI

/** `auto` segue il dispositivo che mostra la pagina. */
export type SceltaLingua = Lingua | 'auto'

export const LINGUE = Object.keys(TESTI) as Lingua[]

export const linguaValida = (valore: unknown): valore is SceltaLingua =>
  valore === 'auto' || (typeof valore === 'string' && Object.hasOwn(TESTI, valore))

/** `delSistema` è un codice come `it-IT`. Chi non ha la sua lingua legge l'inglese. */
export function linguaDa(scelta: SceltaLingua | undefined, delSistema: string): Lingua {
  if (scelta && scelta !== 'auto') return scelta
  const base = delSistema.toLowerCase().split('-')[0]
  return LINGUE.find((lingua) => lingua === base) ?? 'en'
}
