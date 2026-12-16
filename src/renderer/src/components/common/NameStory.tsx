import { useState } from 'react'
import type { Testi } from '../../../../shared/lingue/index'

/**
 * Why the app is called Fioca: the motto and one short line, with the meaning of the word and the
 * wink to Ardente behind a «Why?» button.
 *
 * @param props.texts the name texts in the chosen language
 * @returns a short centred block, with no frame of its own
 */
export function NameStory({ texts }: { texts: Testi['perche'] }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="text-center text-xs leading-5 text-white/70">
      <p className="text-sm text-white">{texts.motto}</p>
      <p className="mt-2">{texts.breve}</p>
      {open ? (
        <>
          <p className="mt-2">{texts.significato}</p>
          <p className="mt-2 text-white/70">{texts.ardente}</p>
        </>
      ) : (
        <button type="button" aria-expanded={false} onClick={() => setOpen(true)} className="btn btn-ghost mt-1">
          {texts.apri}
        </button>
      )}
    </div>
  )
}
