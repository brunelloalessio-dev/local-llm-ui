import { SlidersHorizontal } from 'lucide-react'
import { useLanguage } from '../../language'
import { useOpenChat } from '../chat/conversation'
import { usePopover } from '../common/usePopover'
import { ChoicePair } from './ChoicePair'
import { MeetingButton } from './MeetingButton'
import { modelLabel } from './modelNames'
import { useAnswerFlags } from './useAnswerFlags'

/**
 * On the phone, one button in the composer's row for how the message goes: it names mode and model,
 * shows the switches that are on, and opens a small menu above the field with all of them. No props.
 *
 * @returns the button and, while open, its menu
 */
export function PhoneControls() {
  const { casella: labels } = useLanguage().testi
  const { conversation, status } = useOpenChat()
  const { flags, busy } = useAnswerFlags()
  const { open, setOpen, box } = usePopover()
  const model = conversation?.model ?? ''
  const on = flags.filter((flag) => flag.on)
  return (
    <div ref={box} className="min-w-0">
      <button
        type="button"
        aria-label={labels.controls}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex h-9 max-w-full items-center gap-2 rounded-full bg-white/[0.05] px-3 text-sm text-white"
      >
        <SlidersHorizontal size={15} className="shrink-0" aria-hidden="true" />
        <span className="truncate">
          {labels.modi[conversation?.mode ?? 'chat'].corto}
          {model && ` · ${modelLabel(model, status?.models ?? [model])}`}
        </span>
        {on.map(({ id, Icon }) => (
          <Icon key={id} size={14} strokeWidth={1.75} className="shrink-0 text-cream" aria-hidden="true" />
        ))}
      </button>
      {open && (
        <div
          role="dialog"
          aria-label={labels.controls}
          className="absolute inset-x-2 bottom-full z-30 mb-2 rounded-2xl border border-white/10 bg-overlay p-2 shadow-xl"
        >
          <div className="flex items-center justify-between gap-2 px-1 pb-1">
            <ChoicePair />
            <MeetingButton />
          </div>
          {flags.map(({ id, texts, Icon, on: active, set }) => (
            <button
              key={id}
              type="button"
              aria-label={texts.corto}
              aria-pressed={active}
              disabled={busy}
              onClick={() => set(!active)}
              className="flex min-h-11 w-full items-center gap-3 rounded-xl px-2 text-left text-sm text-white hover:bg-white/10 disabled:opacity-50"
            >
              <Icon size={16} strokeWidth={1.75} className="shrink-0" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block truncate">{texts.corto}</span>
                <span className="block text-xs leading-4 text-white/70">{texts.aiuto}</span>
              </span>
              <span
                aria-hidden="true"
                className={`h-5 w-9 shrink-0 rounded-full p-0.5 ${active ? 'bg-cream' : 'bg-white/20'}`}
              >
                <span className={`block size-4 rounded-full ${active ? 'ml-4 bg-cream-ink' : 'bg-white'}`} />
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
