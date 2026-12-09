import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import type { ChatSnapshot } from './SnapshotBeforeSwitch'
import { mountNewChatLight } from './newChatCanvas'

/**
 * The new chat: the previous conversation crumbles into embers that rise into the flame,
 * the candle lights up and the light spreads; then a lantern stays, follows the mouse
 * or the finger and brightens while you type.
 *
 * The drawing lives in `newChatCanvas`. This only starts it and stops it.
 *
 * ! It writes the CSS variable --accensione on the parent, which delays the entrance of the texts.
 *
 * @param props.chat id of the open chat; a change starts the animation again
 * @param props.snapshot where the messages of the previous chat were on screen
 * @param props.typed characters in the message box
 * @returns the two decorative canvases
 */
export function NewChatLight({
  chat,
  snapshot,
  typed
}: {
  chat: string
  snapshot: RefObject<ChatSnapshot>
  /** Characters in the message box. */
  typed: number
}) {
  const lightRef = useRef<HTMLCanvasElement>(null)
  const shadeRef = useRef<HTMLCanvasElement>(null)
  // Refs and not state: the drawing reads them at every frame without rendering React again.
  const keystrokes = useRef(typed)
  const push = useRef(0)
  const wake = useRef<() => void>(() => undefined)

  // Every keystroke gives the light a push and wakes the drawing if it was resting.
  useEffect(() => {
    if (typed === keystrokes.current) return
    keystrokes.current = typed
    push.current = 1
    wake.current()
  }, [typed])

  useLayoutEffect(() => {
    const lightCanvas = lightRef.current
    // The parent is the chat area. On first start its ref is not set yet at this point.
    const area = lightCanvas?.parentElement
    const shadeCanvas = shadeRef.current
    const light = lightCanvas?.getContext('2d')
    const shade = shadeCanvas?.getContext('2d')
    if (!area || !lightCanvas || !shadeCanvas || !light || !shade) return
    // The snapshot counts only if it was just taken: never replay the one of an earlier switch.
    const fresh = snapshot.current.chat === chat && performance.now() - snapshot.current.takenAt < 1000
    const boxes = fresh ? snapshot.current.boxes : []
    const lightUpMs = boxes.length ? 750 : 200
    area.style.setProperty('--accensione', `${lightUpMs}ms`)
    // With reduced motion nothing is drawn, but --accensione above is still needed.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    return mountNewChatLight(area, lightCanvas, shadeCanvas, light, shade, boxes, lightUpMs, keystrokes, push, wake)
  }, [chat, snapshot])

  return (
    <>
      <canvas
        ref={shadeRef}
        aria-hidden="true"
        className="luce-sfumata pointer-events-none absolute inset-0 h-full w-full"
      />
      <canvas
        ref={lightRef}
        aria-hidden="true"
        className="luce-sfumata pointer-events-none absolute inset-0 h-full w-full mix-blend-screen"
      />
    </>
  )
}
