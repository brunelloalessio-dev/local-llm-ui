/**
 * The phone check for the model: whether a number can exist, of which country and kind, and how it is written
 * the international way. With libphonenumber-js and its metadata, on the computer: nothing is called or sent.
 */
import { parsePhoneNumberFromString } from 'libphonenumber-js/max'
import type { FormatAnswer } from './formats'

/** The kinds of line the model reads, in Italian. */
const KINDS: Record<string, string> = {
  MOBILE: 'cellulare',
  FIXED_LINE: 'fisso',
  FIXED_LINE_OR_MOBILE: 'fisso o cellulare',
  TOLL_FREE: 'numero verde',
  PREMIUM_RATE: 'a pagamento',
  VOIP: 'VoIP'
}

/**
 * Checks a phone number. Without a prefix it is read as Italian.
 *
 * @param text - the number as written
 * @returns whether it is valid, its country, its kind and its international form
 * @example checkPhone('333 123 4567') // { valido: true, internazionale: '+39 333 123 4567', paese: 'IT', tipo: 'cellulare' }
 */
export function checkPhone(text: string): FormatAnswer {
  const number = parsePhoneNumberFromString(text, 'IT')
  if (!number?.isValid())
    return {
      valido: false,
      nota: 'Non è un numero che può esistere. Senza prefisso è letto come italiano: per un altro paese scrivi +prefisso.'
    }
  const kind = number.getType()
  return {
    valido: true,
    internazionale: number.formatInternational(),
    paese: number.country ?? '',
    ...(kind && KINDS[kind] ? { tipo: KINDS[kind] } : {}),
    nota: 'Dice solo che il numero è scritto bene e può esistere, non che sia attivo o di chi sia.'
  }
}
