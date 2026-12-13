import type { ReactNode } from 'react'
import { Minus, Plus } from 'lucide-react'
import { useLanguage } from '../../language'
import { useZoom } from './useZoom'
import { Hint } from '../common/Hint'

/**
 * The area of the viewer where a picture or a page can be pinched, dragged and double clicked.
 *
 * @param props.children what is looked at, fitted in the area
 * @returns the area with its two zoom buttons
 */
export function ZoomStage({ children }: { children: ReactNode }) {
  const { zoom, zoomBy, handlers } = useZoom()
  const labels = useLanguage().testi.chat.viewer
  return (
    <div className="relative min-h-0 flex-1">
      <div
        {...handlers}
        className={`flex h-full w-full touch-none select-none items-center justify-center overflow-hidden ${zoom.scale > 1 ? 'cursor-grab' : ''}`}
      >
        <div
          className="flex h-full w-full items-center justify-center"
          style={{ transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.scale})` }}
        >
          {children}
        </div>
      </div>
      <div className="absolute bottom-3 right-3 flex gap-1 rounded-xl border border-white/10 bg-overlay p-1">
        <Hint text={labels.out}>
          <button type="button" className="btn-icon" aria-label={labels.out} onClick={() => zoomBy(1 / 1.4)}>
            <Minus size={16} />
          </button>
        </Hint>
        <Hint text={labels.in}>
          <button type="button" className="btn-icon" aria-label={labels.in} onClick={() => zoomBy(1.4)}>
            <Plus size={16} />
          </button>
        </Hint>
      </div>
    </div>
  )
}
