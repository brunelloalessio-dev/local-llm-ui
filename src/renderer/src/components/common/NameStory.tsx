import type { Testi } from '../../../../shared/lingue/index'

/**
 * Why the app is called Fioca: the motto, what the word means, and the wink to Ardente.
 *
 * @param props.texts the name texts in the chosen language
 * @returns a short centred block, with no frame of its own
 */
export function NameStory({ texts }: { texts: Testi['perche'] }) {
  return (
    <div className="text-center text-xs leading-5 text-white/60">
      <p className="text-sm text-white/90">{texts.motto}</p>
      <p className="mt-2">{texts.significato}</p>
      <p className="mt-2 text-white/50">{texts.ardente}</p>
    </div>
  )
}
