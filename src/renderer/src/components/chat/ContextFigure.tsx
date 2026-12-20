import { useState } from 'react'
import { contextParts } from '../../../../shared/context'
import { useLanguage } from '../../language'
import { Modal } from '../common/Modal'
import { Hint } from '../common/Hint'
import { ContextRing } from './ContextRing'
import { useChatChoices, useOpenChat } from './conversation'

/**
 * The «context 42%» figure under the composer: a click opens a small sheet in the middle of the window saying where the
 * context goes (instructions and tools, chat and documents, room left) and when Fioca offers to
 * summarise. The sizes are estimates until the model has counted.
 *
 * @param props.percent how full the context is, from 0 to 100
 * @returns the figure as a button, with the sheet above it when open
 */
export function ContextFigure({ percent }: { percent: number }) {
  const { lingua: language, testi: all } = useLanguage()
  const labels = all.casella
  const sheet = labels.contestoFoglio
  const { conversation } = useOpenChat()
  const { numCtx } = useChatChoices()
  const [open, setOpen] = useState(false)
  const parts = conversation ? contextParts(conversation, numCtx) : null
  const number = (value: number) => value.toLocaleString(language, { useGrouping: 'always' })
  return (
    <>
      <Hint text={labels.contesto(percent)}>
        <button
          type="button"
          aria-label={labels.contesto(percent)}
          aria-expanded={open}
          onClick={() => setOpen(true)}
          className="inline-flex size-6 items-center justify-center rounded-full hover:text-white"
        >
          <ContextRing percent={percent} />
        </button>
      </Hint>
      {open && parts && (
        <div className="sheet-shade fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-6">
          <Modal label={sheet.title} onClose={() => setOpen(false)}>
            <div className="sheet-panel app-no-drag w-full max-w-xs rounded-2xl border border-white/10 bg-raised p-5 text-left text-xs leading-5 text-white shadow-2xl">
              <h2 className="text-lg font-semibold">{sheet.title}</h2>
              <dl className="mt-3 space-y-1">
                {(
                  [
                    [sheet.base, parts.base],
                    [sheet.chat, parts.chat],
                    [sheet.free, parts.free]
                  ] as const
                ).map(([name, tokens]) => (
                  <div key={name} className="flex justify-between gap-3">
                    <dt>{name}</dt>
                    <dd className="tabular-nums">{number(tokens)}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-white/70">{sheet.compact(parts.compactAt)}</p>
            </div>
          </Modal>
        </div>
      )}
    </>
  )
}
