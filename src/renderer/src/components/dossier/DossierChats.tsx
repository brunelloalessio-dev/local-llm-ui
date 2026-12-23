import { useSheetActions } from '../../app/sheetState'
import { useLanguage } from '../../language'
import { useCloseSheet } from '../common/closeSheet'
import { DossierSection } from './DossierSection'
import { useDossierView } from './dossierView'

/**
 * The letters written in the chats of the project, and its latest chats: a click opens the chat. No props.
 *
 * @returns the two sections, those that have something
 */
export function DossierChats() {
  const words = useLanguage().testi.dossier
  const { dossier } = useDossierView()
  const { mutate } = useSheetActions()
  const close = useCloseSheet()

  /** One line that opens a chat. */
  const line = (key: string, chatId: string, text: string) => (
    <li key={key}>
      <button
        type="button"
        className="block w-full truncate rounded-md py-2 text-left hover:bg-white/5"
        onClick={() => {
          close()
          void mutate(() => window.lume.setActive(chatId), true)
        }}
      >
        {text}
      </button>
    </li>
  )

  return (
    <>
      {dossier.letters.length > 0 && (
        <DossierSection title={words.letters}>
          {dossier.letters.map(({ chatId, subject, to }, index) =>
            line(`${chatId}-${index}`, chatId, [subject, to].filter(Boolean).join(' · '))
          )}
        </DossierSection>
      )}
      {dossier.chats.length > 0 && (
        <DossierSection title={words.chats}>{dossier.chats.map(({ id, title }) => line(id, id, title))}</DossierSection>
      )}
    </>
  )
}
