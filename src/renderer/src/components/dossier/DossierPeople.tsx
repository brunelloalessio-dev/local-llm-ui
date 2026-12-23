import { useLanguage } from '../../language'
import { DossierSection } from './DossierSection'
import { DossierSource } from './DossierSource'
import { useDossierView } from './dossierView'

/**
 * Who to call, from the documents and from the contacts written in the chats. No props.
 *
 * @returns the section, or nothing without people
 */
export function DossierPeople() {
  const words = useLanguage().testi.dossier
  const { dossier } = useDossierView()
  if (!dossier.people.length) return null
  return (
    <DossierSection title={words.people}>
      {dossier.people.map((person, index) => (
        <li key={index} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
          <span className="min-w-0 flex-1">
            {person.name || person.phone || person.email}
            <span className="block text-xs text-white/70">
              {[person.name && person.phone, (person.name || person.phone) && person.email].filter(Boolean).join(' · ')}
            </span>
          </span>
          <span className="min-w-0 max-w-[50%]">
            <DossierSource source={person} />
          </span>
        </li>
      ))}
    </DossierSection>
  )
}
