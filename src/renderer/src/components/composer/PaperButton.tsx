import { useRef, useState } from 'react'
import { Camera } from 'lucide-react'
import { MAX_PHOTOS, PAPER_PHOTO_SIDE } from '../../../../shared/limits'
import { useLatest } from '../../app/useLatest'
import { useLanguage } from '../../language'
import { preparePhoto } from '../../photo'
import { useOpenChat } from '../chat/conversation'
import { useSendWithPhotos } from '../chat/useSendWithPhotos'
import { Hint } from '../common/Hint'

/**
 * The camera beside the plus (proposal A of 23/12/2026): photographs a paper and sends it at once, and Fioca says what
 * it is. On the phone it opens the camera; in the window it picks a photo already taken. What was being written stays.
 *
 * @param props.onProblem shows why a photo was refused
 * @returns the button and its hidden input
 */
export function PaperButton({ onProblem }: { onProblem: (problem: string) => void }) {
  const { paper: words, allegati } = useLanguage().testi
  const { busy, status, conversation } = useOpenChat()
  const send = useSendWithPhotos()
  const input = useRef<HTMLInputElement>(null)
  const [preparing, setPreparing] = useState(false)
  const openId = useLatest(conversation?.id)
  const phone = window.lume.kind === 'remote'

  /** Shrinks the photos, less than the others so that small print stays readable, and sends them. */
  async function sendPaper(files: File[]) {
    const askedIn = conversation?.id
    setPreparing(true)
    try {
      const photos: string[] = []
      for (const file of files.slice(0, MAX_PHOTOS)) photos.push(await preparePhoto(file, allegati, PAPER_PHOTO_SIDE))
      onProblem(files.length > MAX_PHOTOS ? allegati.unaFoto : '')
      // ! Another chat was opened meanwhile: a letter must not end up there.
      if (openId.current === askedIn) send(words.request, photos)
    } catch (error) {
      onProblem(error instanceof Error ? error.message : allegati.fotoIlleggibile)
    } finally {
      setPreparing(false)
    }
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/*"
        // One at a time from the camera: several big photos would not fit in one message from the phone.
        {...(phone ? { capture: 'environment' } : { multiple: true })}
        className="hidden"
        data-paper=""
        onChange={(event) => {
          const chosen = [...(event.target.files ?? [])]
          // Cleared so that choosing the same file again fires the change.
          event.target.value = ''
          if (chosen.length) void sendPaper(chosen)
        }}
      />
      <Hint text={words.button}>
        <button
          type="button"
          aria-label={words.button}
          disabled={busy || preparing || status?.online === false || !conversation?.model}
          onClick={() => input.current?.click()}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white hover:bg-white/[0.06] disabled:opacity-40"
        >
          <Camera size={18} strokeWidth={1.75} />
        </button>
      </Hint>
    </>
  )
}
