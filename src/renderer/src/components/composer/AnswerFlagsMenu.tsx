import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { SlidersHorizontal } from 'lucide-react'
import { useLanguage } from '../../language'
import { ChoiceItem } from './ChoiceItem'
import { ChoiceList } from './ChoiceList'
import { useAnswerFlags } from './useAnswerFlags'

/**
 * The switches on how to answer as one button, for the narrow screen of a phone. The button shows
 * the icons of those switched on, so nothing is on without being seen. No props.
 *
 * @returns the button and its menu
 */
export function AnswerFlagsMenu() {
  const { casella: labels } = useLanguage().testi
  const { flags, busy } = useAnswerFlags()
  const active = flags.filter((flag) => flag.on)
  const names = active.map((flag) => flag.texts.nome).join(', ')
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        disabled={busy}
        aria-label={names ? `${labels.howToAnswer}: ${names}` : labels.howToAnswer}
        className={`flex h-9 min-w-8 shrink-0 items-center justify-center gap-1 rounded-full px-2 disabled:opacity-50 md:hidden ${active.length ? 'tono' : 'text-white/60'}`}
      >
        <SlidersHorizontal size={16} strokeWidth={1.75} />
        {active.map(({ id, Icon }) => (
          <Icon key={id} size={14} strokeWidth={1.75} aria-hidden="true" />
        ))}
      </DropdownMenu.Trigger>
      <ChoiceList title={labels.howToAnswer}>
        {flags.map(({ id, texts, on, set }) => (
          <ChoiceItem key={id} entry={{ label: texts.nome }} chosen={on} onPick={() => set(!on)} />
        ))}
      </ChoiceList>
    </DropdownMenu.Root>
  )
}
