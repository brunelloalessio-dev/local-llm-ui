import { Component, type RefObject } from 'react'

// A box on screen, in pixels from the top left corner of the chat area.
// ChatSnapshot is the snapshot: the chat being opened, where the old messages were and when.
type Box = { x: number; y: number; w: number; h: number }
export type ChatSnapshot = { chat: string; boxes: Box[]; takenAt: number }

// What counts as a piece of a message: the user bubbles and the blocks of the answers.
const MESSAGE_PIECES = '[data-bolla], [data-risposta] :is(p, li, pre, h1, h2, h3, table)'

/**
 * Notes where the messages are on screen.
 *
 * @param area the chat area
 * @returns the visible boxes, at most the last 40
 */
function measureBoxes(area: HTMLElement | null): Box[] {
  if (!area) return []
  const base = area.getBoundingClientRect()
  const out: Box[] = []
  for (const element of area.querySelectorAll(MESSAGE_PIECES)) {
    const rect = element.getBoundingClientRect()
    const top = Math.max(rect.top, base.top)
    const bottom = Math.min(rect.bottom, base.bottom)
    if (bottom - top < 4 || rect.width < 4) continue
    out.push({ x: rect.left - base.left, y: top - base.top, w: rect.width, h: bottom - top })
  }
  return out.slice(-40)
}

/**
 * Reads the messages a moment before React switches chat: afterwards they are gone.
 * A class because only classes have getSnapshotBeforeUpdate. It shows nothing.
 *
 * @param props.chat id of the open chat
 * @param props.area the chat area to read
 * @param props.snapshot where the snapshot is left
 */
export class SnapshotBeforeSwitch extends Component<{
  chat: string
  area: RefObject<HTMLDivElement | null>
  snapshot: RefObject<ChatSnapshot>
}> {
  /**
   * Takes the snapshot when the chat changes, while the old one is still on screen.
   *
   * @param previous the props before the update
   * @returns null: the snapshot goes into props.snapshot
   */
  getSnapshotBeforeUpdate(previous: { chat: string }) {
    if (previous.chat !== this.props.chat) {
      this.props.snapshot.current = {
        chat: this.props.chat,
        boxes: measureBoxes(this.props.area.current),
        takenAt: performance.now()
      }
    }
    return null
  }

  // ! Empty on purpose: React warns if getSnapshotBeforeUpdate comes without it.
  componentDidUpdate() {}

  render() {
    return null
  }
}
