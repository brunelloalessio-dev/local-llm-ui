import { DRAG_OUT_BYTES_MAX } from './limits'
import { isText, oneLine } from './validate'

/** The kinds of file a card can hand to another program. */
const KINDS = ['csv', 'docx', 'pdf', 'pptx', 'vcf', 'xlsx']

/**
 * The name and content of a file dragged out of a card, checked before the computer writes it.
 *
 * @param name - the name proposed by the window
 * @param content - the text or the bytes of the file
 * @returns the safe name and the content, or null when the kind, the size or the shape is not accepted
 * @example dragFile('a/b.docx', 'x')?.name // 'a b.docx'
 */
export function dragFile(name: unknown, content: unknown): { name: string; content: string | Uint8Array } | null {
  if (!isText(content) && !(content instanceof Uint8Array)) return null
  if (content.length > DRAG_OUT_BYTES_MAX) return null
  const flat = oneLine(isText(name) ? name.replace(/[\\/:*?"<>|\p{Cc}]+/gu, ' ') : '', 200)
  const dot = flat.lastIndexOf('.')
  const kind = flat.slice(dot + 1).toLowerCase()
  if (dot < 0 || !KINDS.includes(kind)) return null
  // ! A name that starts with a dot would be a hidden file, or the folder above.
  const stem = flat
    .slice(0, dot)
    .replace(/^[.\s]+/, '')
    .slice(0, 80)
    .trim()
  return { name: `${stem || 'Fioca'}.${kind}`, content }
}
