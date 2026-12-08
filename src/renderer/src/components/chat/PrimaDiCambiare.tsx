import { Component, type RefObject } from 'react'

type Rettangolo = { x: number; y: number; w: number; h: number }
export type FotoChat = { chat: string; messaggi: Rettangolo[]; quando: number }

const BOLLE = '[data-bolla], [data-risposta] :is(p, li, pre, h1, h2, h3, table)'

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

/** Legge i messaggi un attimo prima che React cambi chat: dopo non ci sono più. */
export class PrimaDiCambiare extends Component<{
  chat: string
  area: RefObject<HTMLDivElement | null>
  foto: RefObject<FotoChat>
}> {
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

  componentDidUpdate() {}

  render() {
    return null
  }
}
