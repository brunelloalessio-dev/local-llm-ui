import { contextParts } from '../../../../shared/context'
import { useLanguage } from '../../language'
import { usePopover } from '../common/usePopover'
import { useChatChoices, useOpenChat } from './conversation'

/**
 * The «context 42%» figure under the composer: a click opens a small sheet saying where the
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
  const { open, setOpen, box } = usePopover()
  const parts = conversation ? contextParts(conversation, numCtx) : null
  const number = (value: number) => value.toLocaleString(language)
  return (
    <span ref={box} className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="underline decoration-white/30 underline-offset-2 hover:text-white"
      >
        {labels.contesto(percent)}
      </button>
      {open && parts && (
        <div
          role="dialog"
          aria-label={sheet.title}
          className="absolute bottom-full left-1/2 z-20 mb-2 w-72 -translate-x-1/2 rounded-xl border border-white/10 bg-overlay p-3 text-left text-xs leading-5 text-white shadow-xl"
        >
          <p className="text-sm">{sheet.title}</p>
          <dl className="mt-2 space-y-1">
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
          <p className="mt-2 text-white/70">{sheet.compact(parts.compactAt)}</p>
        </div>
      )}
    </span>
  )
}
