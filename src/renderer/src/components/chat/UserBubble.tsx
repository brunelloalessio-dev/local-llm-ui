import { attachmentsOf, photosOf } from '../../../../shared/attachments'
import type { UiMessage } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { useChatCommands } from './conversation'

/**
 * The bubble of a message written by the person, with its photos, documents and the edit button.
 *
 * @param props.message the message
 * @param props.canEdit whether it can be edited
 * @returns the bubble
 */
export function UserBubble({ message, canEdit }: { message: UiMessage; canEdit: boolean }) {
  const { onEditLast: onEdit } = useChatCommands()
  const { testi } = useLanguage()
  const labels = testi.chat
  const photos = photosOf(message)
  const documents = attachmentsOf(message)
  return (
    <div className="msg-in flex flex-col items-end gap-1">
      <div
        data-bolla
        className="selezionabile max-w-[88%] whitespace-pre-wrap rounded-[22px] bg-[#1c1c1c] px-4 py-3 text-[16px] leading-7 md:text-[15px]"
      >
        {photos.length > 0 && (
          <div className={`flex flex-wrap gap-2 ${message.content || documents.length ? 'mb-2' : ''}`}>
            {photos.map((src, index) => (
              <img
                key={`${index}-${src.length}`}
                src={src}
                alt=""
                className={`rounded-xl object-cover ${photos.length > 1 ? 'h-32 w-32' : 'max-h-64'}`}
              />
            ))}
          </div>
        )}
        {documents.map((doc, index) => (
          <details key={`${doc.nome}-${index}`} className="mb-2">
            <summary className="cursor-pointer text-sm text-white/70">
              {doc.nome}
              {doc.tagliato ? ` · ${labels.shortened}` : ''}
            </summary>
            <p className="selezionabile mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap text-xs leading-5 text-white/60">
              {doc.testo}
            </p>
          </details>
        ))}
        {message.procedure && (
          <p className="mb-1 text-xs text-white/50">{testi.prompts.chosen(message.procedure.nome)}</p>
        )}
        {message.content}
      </div>
      {canEdit && (
        <button
          type="button"
          onClick={onEdit}
          className="rounded-lg px-2 py-1 text-xs text-white/55 hover:bg-white/10 hover:text-white"
        >
          {labels.edit}
        </button>
      )}
    </div>
  )
}
