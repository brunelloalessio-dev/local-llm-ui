import { useLanguage } from '../../language'
import { NameStory } from '../common/NameStory'

/**
 * The name of the app explained, at the bottom of Settings above the credits.
 *
 * @returns a titled block with the flame mark
 */
export function NameNote() {
  const { testi } = useLanguage()
  return (
    <section className="mt-6 border-t border-white/10 pt-4">
      <h3 className="mb-2 text-center text-xs font-medium text-white/60">{testi.perche.titolo}</h3>
      <NameStory texts={testi.perche} />
    </section>
  )
}
