import { Component, type RefObject } from 'react'

// A box on screen, in pixels from the top left corner of the chat area.
// FotoChat is the snapshot: the chat being opened, where the old messages were and when.
type Rettangolo = { x: number; y: number; w: number; h: number }
export type FotoChat = { chat: string; messaggi: Rettangolo[]; quando: number }

// What counts as a piece of a message: the user bubbles and the blocks of the answers.
const BOLLE = '[data-bolla], [data-risposta] :is(p, li, pre, h1, h2, h3, table)'

/**
 * Notes where the messages are on screen.
 *
 * @param area the chat area
 * @returns the visible boxes, at most the last 40
 */
function fotografa(area: HTMLElement | null): Rettangolo[] {
  if (!area) return []
  const base = area.getBoundingClientRect()
  const out: Rettangolo[] = []
  for (const elemento of area.querySelectorAll(BOLLE)) {
    const r = elemento.getBoundingClientRect()
    const alto = Math.max(r.top, base.top)
    const basso = Math.min(r.bottom, base.bottom)
    if (basso - alto < 4 || r.width < 4) continue
    out.push({ x: r.left - base.left, y: alto - base.top, w: r.width, h: basso - alto })
  }
  return out.slice(-40)
}

/**
 * Reads the messages a moment before React switches chat: afterwards they are gone.
 * A class because only classes have getSnapshotBeforeUpdate. It shows nothing.
 *
 * @param props.chat id of the open chat
 * @param props.area the chat area to read
 * @param props.foto where the snapshot is left
 */
export class PrimaDiCambiare extends Component<{
  chat: string
  area: RefObject<HTMLDivElement | null>
  foto: RefObject<FotoChat>
}> {
  /**
   * Takes the snapshot when the chat changes, while the old one is still on screen.
   *
   * @param prima the props before the update
   * @returns null: the snapshot goes into props.foto
   */
  getSnapshotBeforeUpdate(prima: { chat: string }) {
    if (prima.chat !== this.props.chat) {
      this.props.foto.current = {
        chat: this.props.chat,
        messaggi: fotografa(this.props.area.current),
        quando: performance.now()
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
