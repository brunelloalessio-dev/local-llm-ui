import { useEffect, useState } from 'react'
import { PencilLine } from 'lucide-react'
import { draftOf, onDraftsChange } from '../../chatDrafts'
import { useLanguage } from '../../language'

/**
 * A small pencil after the title of a chat that has unsent text in its message box on this device.
 *
 * @param props.chatId the chat of the row
 * @returns the pencil, or nothing
 */
export function DraftMark({ chatId }: { chatId: string }) {
  const label = useLanguage().testi.barra.bozza
  const [has, setHas] = useState(() => Boolean(draftOf(chatId)))
  useEffect(() => onDraftsChange(() => setHas(Boolean(draftOf(chatId)))), [chatId])
  if (!has) return null
  return <PencilLine size={12} className="shrink-0 text-white/50" role="img" aria-label={label} />
}
