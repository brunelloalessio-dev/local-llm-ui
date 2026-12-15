import { TESTI, type Lingua } from '../../../../shared/lingue/index'
import type { QuickKind } from '../../../../shared/quickPage'
import { oneLine } from '../../../../shared/validate'

/** How much of the copied text the row shows: enough to know which one it is. */
const PREVIEW_CHARS = 60

/**
 * The row under the empty line of the small window when some text was copied: its beginning, with
 * «Summarize» and «Translate». Typing hides it; nothing is sent without a click.
 *
 * @param props.text the copied text
 * @param props.language the language of the window
 * @param props.onPick which button was pressed
 * @returns the row
 */
export function CopiedRow({
  text,
  language,
  onPick
}: {
  text: string
  language: Lingua
  onPick: (kind: QuickKind) => void
}) {
  const words = TESTI[language].quick
  const start = oneLine(text, PREVIEW_CHARS)
  return (
    <div className="border-t border-white/[0.07] px-5 pb-3 pt-3">
      <p className="truncate text-xs text-white/70">{words.copied(text.length > start.length ? `${start}…` : start)}</p>
      <div className="mt-2 flex gap-2">
        {(['summarize', 'translate'] as const).map((kind) => (
          <button key={kind} type="button" onClick={() => onPick(kind)} className="btn btn-outline">
            {words.page[kind]}
          </button>
        ))}
      </div>
    </div>
  )
}
