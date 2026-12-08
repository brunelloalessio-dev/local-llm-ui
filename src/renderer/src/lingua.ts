// La lingua scelta arriva così a ogni pezzo della schermata, senza passarla di mano in mano.
import { createContext, useContext } from 'react'
import { TESTI, type Lingua } from '../../shared/lingue/index'

export const LinguaContext = createContext<Lingua>('it')

export function useLingua() {
  const lingua = useContext(LinguaContext)
  return { lingua, testi: TESTI[lingua] }
}
