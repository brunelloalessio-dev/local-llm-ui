import { useLanguage } from '../../language'
import { DossierSection } from './DossierSection'
import { DossierSource } from './DossierSource'
import { useDossierView } from './dossierView'

/**
 * The documents of a dossier by what they are. No props.
 *
 * @returns the section, or nothing without documents
 */
export function DossierDocuments() {
  const words = useLanguage().testi.dossier
  const { dossier, open } = useDossierView()
  if (!dossier.documents.length) return null
  return (
    <DossierSection title={words.documents}>
      {dossier.documents.map(({ kind, names }) => (
        <li key={kind} className="py-2">
          {/* On another device the documents are never read for this: «to read» would be a job for nobody. */}
          {open && <p className="mb-1 text-xs text-white/70">{words.kinds[kind]}</p>}
          <div className="flex flex-wrap gap-1.5">
            {names.map((name) => (
              <span key={name} className="inline-flex items-center gap-1.5">
                <DossierSource source={{ document: name, page: null }} />
                {dossier.places[name] && <span className="text-xs text-white/70">{dossier.places[name]}</span>}
              </span>
            ))}
          </div>
        </li>
      ))}
    </DossierSection>
  )
}
