import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { MODES } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { useChatChoices, useOpenChat } from '../chat/conversation'
import { ChoiceItem } from './ChoiceItem'
import { ChoiceLabel } from './ChoiceLabel'
import { ChoiceList } from './ChoiceList'
import { CHOICE_TRIGGER } from './choiceStyles'

/**
 * Chooses the mode of the chat: plain chat, news digest and so on. No props.
 *
 * @returns the button with the current mode and its menu
 */
export function ModeMenu() {
  const { casella: labels } = useLanguage().testi
  const { conversation, busy } = useOpenChat()
  const { onMode } = useChatChoices()
  const mode = conversation?.mode ?? 'chat'
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger disabled={busy} aria-label={labels.modalita} className={`${CHOICE_TRIGGER} shrink-0`}>
        <ChoiceLabel>{labels.modi[mode].corto}</ChoiceLabel>
      </DropdownMenu.Trigger>
      <ChoiceList title={labels.modalita}>
        {MODES.map(({ id }) => (
          <ChoiceItem
            key={id}
            entry={{ label: labels.modi[id].nome, hint: labels.modi[id].aiuto }}
            chosen={id === mode}
            onPick={() => onMode(id)}
          />
        ))}
      </ChoiceList>
    </DropdownMenu.Root>
  )
}
