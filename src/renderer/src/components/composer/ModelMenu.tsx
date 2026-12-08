import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { useLanguage } from '../../language'
import { useChatChoices, useOpenChat } from '../chat/conversation'
import { ChoiceItem } from './ChoiceItem'
import { ChoiceLabel } from './ChoiceLabel'
import { ChoiceList } from './ChoiceList'
import { CHOICE_TRIGGER } from './choiceStyles'
import { modelLabel } from './modelNames'

/**
 * Chooses the model that answers, among those the server offers. No props.
 *
 * @returns the button with the current model and its menu
 */
export function ModelMenu() {
  const { casella: labels } = useLanguage().testi
  const { conversation, status, busy } = useOpenChat()
  const { onModel } = useChatChoices()
  const model = conversation?.model ?? ''
  const models = status?.models ?? (model ? [model] : [])
  // The chat's model stays in the list even if the server no longer offers it.
  const options = models.includes(model) || !model ? models : [model, ...models]
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        disabled={busy || options.length === 0}
        aria-label={labels.modello}
        className={`${CHOICE_TRIGGER} max-w-[7.5rem]`}
      >
        <ChoiceLabel>{options.length === 0 ? labels.nessuno : modelLabel(model, options)}</ChoiceLabel>
      </DropdownMenu.Trigger>
      <ChoiceList title={labels.modello}>
        {options.length === 0 && <ChoiceItem entry={{ label: labels.nessunModello }} chosen={false} />}
        {options.map((name) => (
          <ChoiceItem
            key={name}
            entry={{ label: modelLabel(name, options), hint: name }}
            chosen={name === model}
            onPick={() => onModel(name)}
          />
        ))}
      </ChoiceList>
    </DropdownMenu.Root>
  )
}
