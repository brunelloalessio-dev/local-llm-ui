import { useRef, useState } from 'react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { AppWindow, FilePenLine, FileText, Image as ImageIcon, Languages, Mails, Plus, Smartphone } from 'lucide-react'
import { useLanguage } from '../../language'
import { useOpenChat } from '../chat/conversation'
import { useAttachments } from './useAttachments'
import { Hint } from '../common/Hint'
import { FillSheet } from '../fill/FillSheet'
import { TranslateSheet } from '../translate/TranslateSheet'
import { WindowPhotoSheet } from './WindowPhotoSheet'
import { newWriting } from '../writing/writingStore'
import { useWideScreen } from '../../app/useWideScreen'

/**
 * The plus button: attaches a photo or documents through the system's file picker, or a picture of an open window.
 * In the window it also translates a whole document, and fills in a Word template.
 *
 * @param props.onProblem shows why a file was refused
 * @returns the button, its menu and the two hidden file inputs
 */
export function AttachMenu({ onProblem }: { onProblem: (problem: string) => void }) {
  const { casella: labels, translate, writing, kept, fill } = useLanguage().testi
  const { busy, conversation } = useOpenChat()
  // On a narrow window a text is read, not written; a temporary chat leaves nothing behind.
  const canWrite = useWideScreen() && !conversation?.temporary
  const { addPhotos, addDocuments } = useAttachments(onProblem)
  // Only the Mac's window has the helper; the phone's page and Windows do not get the line.
  const canScan = Boolean(window.lume.scanFromIphone) && navigator.userAgent.includes('Mac')
  const [choosing, setChoosing] = useState(false)
  const [translating, setTranslating] = useState(false)
  const [filling, setFilling] = useState(false)
  const photoInput = useRef<HTMLInputElement>(null)
  const documentInput = useRef<HTMLInputElement>(null)
  /** Waits for the iPhone and attaches what it sends: pictures as photos, a scan as a document. */
  async function scanFromIphone() {
    try {
      const received = (await window.lume.scanFromIphone?.()) ?? []
      if (!received.length) return onProblem(labels.iphoneVuoto)
      const files = received.map((file) => new File([file.data as BlobPart], file.name, { type: file.type }))
      const photos = files.filter((file) => file.type.startsWith('image/'))
      if (photos.length) await addPhotos(photos)
      const others = files.filter((file) => !file.type.startsWith('image/'))
      if (others.length) await addDocuments(others)
    } catch {
      onProblem(labels.iphoneVuoto)
    }
  }
  return (
    <>
      <input
        ref={photoInput}
        type="file"
        accept="image/*"
        className="hidden"
        multiple
        onChange={(event) => {
          const chosen = [...(event.target.files ?? [])]
          // Cleared so that choosing the same file again fires the change.
          event.target.value = ''
          if (chosen.length) void addPhotos(chosen)
        }}
      />
      <input
        ref={documentInput}
        type="file"
        accept="audio/*,.m4a,.mp3,.wav,.aac,.opus,.ogg,.oga,.pdf,.docx,.xlsx,.epub,.doc,.xls,.txt,.md,.markdown,.csv,.json,.xml,.p7m,.eml,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/plain"
        className="hidden"
        multiple
        onChange={(event) => {
          const chosenFiles = [...(event.target.files || [])]
          event.target.value = ''
          if (chosenFiles.length) void addDocuments(chosenFiles)
        }}
      />
      <DropdownMenu.Root>
        <Hint text={labels.allega}>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              disabled={busy}
              aria-label={labels.allega}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white hover:bg-white/[0.06] disabled:opacity-40"
            >
              <Plus size={18} strokeWidth={1.75} />
            </button>
          </DropdownMenu.Trigger>
        </Hint>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            side="top"
            align="start"
            sideOffset={8}
            className="z-50 min-w-[180px] rounded-2xl border border-white/10 bg-overlay p-1 text-sm text-white shadow-xl"
          >
            <DropdownMenu.Item
              onSelect={() => photoInput.current?.click()}
              className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 outline-none data-[highlighted]:bg-white/10"
            >
              <ImageIcon size={15} />
              {labels.foto}
            </DropdownMenu.Item>
            <DropdownMenu.Item
              onSelect={() => documentInput.current?.click()}
              className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 outline-none data-[highlighted]:bg-white/10"
            >
              <FileText size={15} />
              {labels.documento}
            </DropdownMenu.Item>
            {canWrite && (
              <DropdownMenu.Item
                onSelect={() =>
                  void newWriting(conversation?.id)
                    .then((problem) => problem && onProblem(problem))
                    .catch(() => onProblem(kept.failed))
                }
                className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 outline-none data-[highlighted]:bg-white/10"
              >
                <FilePenLine size={15} />
                {writing.item}
              </DropdownMenu.Item>
            )}
            {window.lume.windowPhoto && (
              <DropdownMenu.Item
                onSelect={() => setChoosing(true)}
                className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 outline-none data-[highlighted]:bg-white/10"
              >
                <AppWindow size={15} />
                {labels.windowPhoto.item}
              </DropdownMenu.Item>
            )}
            {window.lume.translate && (
              <DropdownMenu.Item
                onSelect={() => setTranslating(true)}
                className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 outline-none data-[highlighted]:bg-white/10"
              >
                <Languages size={15} />
                {translate.item}
              </DropdownMenu.Item>
            )}
            {window.lume.fill && (
              <DropdownMenu.Item
                onSelect={() => setFilling(true)}
                className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 outline-none data-[highlighted]:bg-white/10"
              >
                <Mails size={15} />
                {fill.item}
              </DropdownMenu.Item>
            )}
            {canScan && (
              <DropdownMenu.Item
                onSelect={() => void scanFromIphone()}
                className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 outline-none data-[highlighted]:bg-white/10"
              >
                <Smartphone size={15} />
                {labels.daIphone}
              </DropdownMenu.Item>
            )}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      {translating && <TranslateSheet onClose={() => setTranslating(false)} />}
      {filling && <FillSheet onClose={() => setFilling(false)} />}
      {choosing && <WindowPhotoSheet onClose={() => setChoosing(false)} />}
    </>
  )
}
