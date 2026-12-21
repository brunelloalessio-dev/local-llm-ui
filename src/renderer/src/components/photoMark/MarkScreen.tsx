import { useState } from 'react'
import { Circle, MoveUpRight, Square, Undo2 } from 'lucide-react'
import { MARK_TOOLS } from '../../../../shared/photoMarks'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { ViewerFrame } from '../viewer/ViewerFrame'
import { MarkLayer } from './MarkLayer'
import { markedPhoto, usePhotoMarks, type PhotoSize } from './usePhotoMarks'

const ICONS = { circle: Circle, arrow: MoveUpRight, cover: Square }

/**
 * The whole window for marking a photo (proposal A of 22/12/2026): the photo, and under it, within reach of a thumb,
 * circle, arrow, cover, undo and «Done».
 *
 * @param props.src the photo, as a data URL
 * @param props.onClose closes it, with the marked photo, or with nothing when it stays as it was
 * @returns the window
 */
export function MarkScreen({ src, onClose }: { src: string; onClose: (marked?: string, pointed?: boolean) => void }) {
  const words = useLanguage().testi.casella.photoMark
  const [size, setSize] = useState<PhotoSize | null>(null)
  const [failed, setFailed] = useState(false)
  const state = usePhotoMarks(size)

  /** Draws the marks into the photo and hands it back. */
  async function done() {
    if (!state.canUndo) return onClose()
    try {
      onClose(
        await markedPhoto(src, state.marks),
        state.marks.some((mark) => mark.tool !== 'cover')
      )
    } catch {
      setFailed(true)
    }
  }

  return (
    <ViewerFrame title={words.title} onClose={() => onClose()}>
      <div className="min-h-0 flex-1 p-4 [container-type:size]">
        <div className="grid h-full place-items-center">
          <div
            className="relative"
            style={
              size
                ? {
                    aspectRatio: size.width / size.height,
                    width: `min(100cqw, ${(size.width / size.height) * 100}cqh)`
                  }
                : undefined
            }
          >
            <img
              src={src}
              alt=""
              draggable={false}
              onLoad={(event) =>
                setSize({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })
              }
              className="block h-full w-full select-none"
            />
            {size && <MarkLayer size={size} state={state} />}
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 px-4 py-3">
        <p className="mb-2 text-center text-xs text-white/70" role="status">
          {failed ? <span className="text-red-300">{words.failed}</span> : words.hints[state.tool]}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {MARK_TOOLS.map((tool) => {
            const Icon = ICONS[tool]
            return (
              <button
                key={tool}
                type="button"
                aria-pressed={state.tool === tool}
                onClick={() => state.setTool(tool)}
                className={`btn btn-outline gap-1.5 ${state.tool === tool ? 'bg-white/10' : ''}`}
              >
                <Icon size={15} aria-hidden="true" />
                {words.tools[tool]}
              </button>
            )
          })}
          <Hint text={words.undo}>
            <button
              type="button"
              className="btn-icon"
              aria-label={words.undo}
              disabled={!state.canUndo}
              onClick={state.undo}
            >
              <Undo2 size={16} />
            </button>
          </Hint>
          <button type="button" className="btn btn-solid" onClick={() => void done()}>
            {words.done}
          </button>
        </div>
      </div>
    </ViewerFrame>
  )
}
