import { DOCUMENT_PLACE_MAX } from '../../../../shared/limits'
import { useLanguage } from '../../language'

/**
 * The field for where the paper of a document is. Enter or the button keeps it, Escape leaves it as it was.
 *
 * @param props.place what is written now
 * @param props.onDone the new words, empty to take them away, or null when nothing changes
 * @returns the field with its button
 */
export function ProjectDocumentPlace({ place, onDone }: { place: string; onDone: (place: string | null) => void }) {
  const words = useLanguage().testi.projectDocuments
  return (
    <form
      // ! Escape is for the field: without this the sheet around it closes and what was typed is lost.
      data-escape-keeps=""
      className="flex w-full gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        onDone(new FormData(event.currentTarget).get('place') as string)
      }}
    >
      <input
        name="place"
        autoFocus
        defaultValue={place}
        maxLength={DOCUMENT_PLACE_MAX}
        aria-label={words.place}
        placeholder={words.placeExample}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onDone(null)
        }}
        className="field min-w-0 flex-1"
      />
      <button type="submit" className="btn btn-solid shrink-0">
        {words.keepPlace}
      </button>
    </form>
  )
}
