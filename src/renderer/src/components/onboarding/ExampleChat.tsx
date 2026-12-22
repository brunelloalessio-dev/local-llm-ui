import { useState } from 'react'
import { useLanguage } from '../../language'
import { useCloseSheet } from '../common/closeSheet'
import { Modal } from '../common/Modal'
import { ExampleScene } from './ExampleScene'

/**
 * The example chat, for whoever has no model yet: a few ready-made questions with answers drawn like the real
 * ones. Nothing is sent and nothing is saved: it is only on screen. Closing comes from `useCloseSheet`.
 *
 * ! The class sheet-panel tells the chat that a sheet is open, so its find shortcut stays off.
 *
 * @returns the screen
 */
export function ExampleChat() {
  const words = useLanguage().testi.example
  const close = useCloseSheet()
  const [at, setAt] = useState(0)
  const { scenes } = words
  const last = at === scenes.length - 1
  return (
    <Modal label={words.title} onClose={close}>
      <div className="sheet-panel app-no-drag fixed inset-0 z-50 flex flex-col bg-surface pt-[env(safe-area-inset-top)]">
        <div className="flex items-center gap-2 px-4 pb-2 pt-10 md:pt-4">
          <h2 className="min-w-0 flex-1 truncate text-center text-ui font-semibold">{words.title}</h2>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[760px] px-4 pb-8">
            <ExampleScene key={at} scene={scenes[at]} />
          </div>
        </div>
        <div className="mx-auto grid w-full max-w-[760px] grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <button
            type="button"
            onClick={close}
            className={`btn btn-ghost justify-self-start ${last ? 'invisible' : ''}`}
          >
            {words.close}
          </button>
          <div className="flex justify-center gap-1.5" role="img" aria-label={words.place(at + 1, scenes.length)}>
            {scenes.map((scene, index) => (
              <i key={scene.question} className={`storia-punto ${index === at ? 'storia-punto-on' : ''}`} />
            ))}
          </div>
          <div className="flex justify-end gap-2">
            {at > 0 && (
              <button type="button" onClick={() => setAt(at - 1)} className="btn btn-outline">
                {words.back}
              </button>
            )}
            <button type="button" onClick={() => (last ? close() : setAt(at + 1))} className="btn btn-solid">
              {last ? words.close : words.next}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
