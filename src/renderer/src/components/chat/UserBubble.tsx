import { useState } from 'react'
import { FileText } from 'lucide-react'
import { attachmentsOf, photosOf } from '../../../../shared/attachments'
import type { UiMessage } from '../../../../shared/types'
import { useLanguage } from '../../language'
import { useChatCommands } from './conversation'
import { DocumentViewer, type AttachmentPlace } from '../viewer/DocumentViewer'
import { PhotoViewer } from '../viewer/PhotoViewer'
import { MessageTime } from './MessageTime'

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
  const [photo, setPhoto] = useState('')
  const [opened, setOpened] = useState<AttachmentPlace | null>(null)
  return (
    <div className="msg-in group/user flex flex-col items-end gap-1">
      <div
        data-bolla
        className="selezionabile max-w-[88%] whitespace-pre-wrap rounded-[22px] bg-overlay px-4 py-3 text-base leading-7 md:text-ui"
      >
        {photos.length > 0 && (
          <div className={`flex flex-wrap gap-2 ${message.content || documents.length ? 'mb-2' : ''}`}>
            {photos.map((src, index) => (
              <button
                key={`${index}-${src.length}`}
                type="button"
                onClick={() => setPhoto(src)}
                aria-label={labels.viewer.open}
              >
                <img
                  src={src}
                  alt=""
                  className={`rounded-xl object-cover ${photos.length > 1 ? 'h-32 w-32' : 'max-h-64'}`}
                />
              </button>
            ))}
          </div>
        )}
        {documents.map((doc, index) => (
          <button
            key={`${doc.nome}-${index}`}
            type="button"
            onClick={() => setOpened({ messageId: message.id, index, doc })}
            className="mb-2 flex max-w-full items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-white hover:bg-white/10"
          >
            <FileText size={15} className="shrink-0" />
            <span className="truncate">
              {doc.nome}
              {doc.tagliato ? ` · ${labels.shortened}` : ''}
            </span>
          </button>
        ))}
        {message.procedure && (
          <p className="mb-1 text-xs text-white/70">{testi.prompts.chosen(message.procedure.nome)}</p>
        )}
        {message.content}
      </div>
      <MessageTime
        at={message.at}
        className="px-2 transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/user:opacity-100"
      />
      {canEdit && (
        <button
          type="button"
          onClick={onEdit}
          className="min-h-9 py-1 rounded-lg px-2 text-sm text-white hover:bg-white/10"
        >
          {labels.edit}
        </button>
      )}
      {photo && <PhotoViewer src={photo} onClose={() => setPhoto('')} />}
      {opened && <DocumentViewer place={opened} onClose={() => setOpened(null)} />}
    </div>
  )
}
