// The chosen language reaches every part of the screen this way, without passing it hand to hand.
import { createContext, useContext } from 'react'
import { TESTI, type Lingua } from '../../shared/lingue/index'

/** Carries the language of the interface down the tree. Italian until the settings say otherwise. */
export const LinguaContext = createContext<Lingua>('it')

/**
 * The language of the screen and its texts, for any component.
 *
 * @returns `lingua`, the language code, and `testi`, the strings in that language.
 * @example const { testi } = useLingua()
 */
export function useLingua() {
  const lingua = useContext(LinguaContext)
  return { lingua, testi: TESTI[lingua] }
}
