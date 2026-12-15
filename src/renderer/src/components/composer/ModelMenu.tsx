import { useState } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { useLanguage } from '../../language'
import { useChatChoices, useOpenChat } from '../chat/conversation'
import { ChoiceItem } from './ChoiceItem'
import { ChoiceLabel } from './ChoiceLabel'
import { ChoiceList } from './ChoiceList'
import { CHOICE_TRIGGER } from './choiceStyles'
import { modelLabel } from './modelNames'
import { ModelDownloadSheet } from './ModelDownloadSheet'

/**
 * Chooses the model that answers, among those the server offers. In the computer's window, with Ollama,
 * the last line opens «Download a model». No props.
 *
 * @returns the button with the current model, its menu and the download sheet when open
 */
export function ModelMenu() {
  const { casella: labels, modelDownload: download } = useLanguage().testi
  const { conversation, status, busy } = useOpenChat()
  const { onModel } = useChatChoices()
  const model = conversation?.model ?? ''
  const models = status?.models ?? (model ? [model] : [])
  // The chat's model stays in the list even if the server no longer offers it.
  const options = models.includes(model) || !model ? models : [model, ...models]
  const [downloading, setDownloading] = useState(false)
  // Only the window downloads, and only from Ollama: an OpenAI server does not hold models here.
  const canDownload = Boolean(window.lume.preparazione) && status?.online === true && status.gestisceMemoria !== false
  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger
          disabled={busy || (options.length === 0 && !canDownload)}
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
          {canDownload && (
            <>
              <DropdownMenu.Separator className="my-1 h-px bg-white/10" />
              <ChoiceItem entry={{ label: download.menu }} chosen={false} onPick={() => setDownloading(true)} />
            </>
          )}
        </ChoiceList>
      </DropdownMenu.Root>
      {downloading && <ModelDownloadSheet onClose={() => setDownloading(false)} />}
    </>
  )
}
