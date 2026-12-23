import type { DossierDay } from '../../../../shared/dossier'
import { useLanguage } from '../../language'

/** @returns what gives a day of the dossier its name: the model's («Assicurazione»), or the one of the deadlines */
export function useDayName(): (day: DossierDay) => string {
  const { kinds } = useLanguage().testi.week.deadlines
  return ({ what, kind }) => (kind ? kinds[kind] : what)
}
