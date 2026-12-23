import { useState } from 'react'
import type { PhotoBox } from '../../../../shared/paperLines'
import { useLanguage } from '../../language'
import { Hint } from '../common/Hint'
import { PhotoViewer } from '../viewer/PhotoViewer'

/** How much of the photo is shown around the line, as parts of its height: the words before and after it help. */
const MARGIN = 0.9

/**
 * The part of a photographed paper where something is written, cut out by the page itself: nothing more is saved. A
 * click opens the whole photo.
 *
 * @param props.src the photo, as a data URL
 * @param props.box where the line is; without it the top of the paper is shown
 * @returns the picture
 */
export function PhotoCrop({ src, box }: { src: string; box?: PhotoBox }) {
  const words = useLanguage().testi.paper
  const [size, setSize] = useState<{ width: number; height: number } | null>(null)
  const [open, setOpen] = useState(false)
  const [left, top, width, height] = box ?? [0, 0, 1, 0.35]
  const spare = box ? height * MARGIN : 0
  const from = { x: Math.max(0, left - 0.02), y: Math.max(0, top - spare) }
  const shown = { width: Math.min(1 - from.x, width + 0.04), height: Math.min(1 - from.y, height + spare * 2) }
  const parts = (value: number) => `${value * 100}%`
  return (
    <>
      <Hint text={words.openPhoto}>
        <button
          type="button"
          aria-label={words.crop}
          onClick={() => setOpen(true)}
          className="relative block w-full overflow-hidden rounded-xl border border-white/10"
          style={{
            aspectRatio: size ? `${shown.width * size.width} / ${shown.height * size.height}` : '6 / 1'
          }}
        >
          <img
            src={src}
            alt=""
            draggable={false}
            onLoad={({ currentTarget }) =>
              setSize({ width: currentTarget.naturalWidth, height: currentTarget.naturalHeight })
            }
            className="absolute max-w-none"
            style={{
              width: parts(1 / shown.width),
              left: parts(-from.x / shown.width),
              top: parts(-from.y / shown.height)
            }}
          />
          {box && (
            <span
              aria-hidden="true"
              className="absolute rounded-md border-2 border-accent"
              style={{
                // A little wider than the line, so that the frame does not touch the letters.
                left: parts((left - 0.01 - from.x) / shown.width),
                top: parts((top - height * 0.15 - from.y) / shown.height),
                width: parts((width + 0.02) / shown.width),
                height: parts((height * 1.4) / shown.height)
              }}
            />
          )}
        </button>
      </Hint>
      {open && <PhotoViewer src={src} onClose={() => setOpen(false)} />}
    </>
  )
}
