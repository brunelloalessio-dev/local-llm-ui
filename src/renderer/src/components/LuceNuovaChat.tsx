import { Component, useEffect, useLayoutEffect, useRef, type RefObject } from 'react'

/**
 * La nuova chat: la conversazione di prima si sbriciola in faville che salgono
 * nella fiamma, la candela si accende e la luce si allarga, poi resta una
 * lanterna che segue il mouse o il dito e si ravviva mentre si scrive.
 */

type Rettangolo = { x: number; y: number; w: number; h: number }
export type FotoChat = { chat: string; messaggi: Rettangolo[]; quando: number }

const BOLLE = '[data-bolla], [data-risposta] :is(p, li, pre, h1, h2, h3, table)'
const AMBRA = '231,163,58'
/** Dopo un po' senza gesti il disegno si ferma, per non consumare con l'app lasciata aperta. */
const RIPOSO = 10_000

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

type Scintilla = { x: number; y: number; vx: number; vy: number; vita: number; calo: number; r: number }
type Favilla = { x0: number; y0: number; mx: number; my: number; nata: number; durata: number; r: number }

export function LuceNuovaChat({
  chat,
  foto,
  scritto
}: {
  chat: string
  foto: RefObject<FotoChat>
  /** Caratteri nel riquadro del messaggio. */
  scritto: number
}) {
  const tela = useRef<HTMLCanvasElement>(null)
  const ombra = useRef<HTMLCanvasElement>(null)
  const battute = useRef(scritto)
  const spinta = useRef(0)
  const sveglia = useRef<() => void>(() => undefined)

  useEffect(() => {
    if (scritto === battute.current) return
    battute.current = scritto
    spinta.current = 1
    sveglia.current()
  }, [scritto])

  useLayoutEffect(() => {
    const luceTela = tela.current
    // Il genitore è il riquadro della chat. Il suo ref, al primo avvio, qui non c'è ancora.
    const riquadro = luceTela?.parentElement
    const ombraTela = ombra.current
    const x = luceTela?.getContext('2d')
    const o = ombraTela?.getContext('2d')
    if (!riquadro || !luceTela || !ombraTela || !x || !o) return
    // La foto vale solo se è di adesso: non si rifà con quella di un cambio passato.
    const fresca = foto.current.chat === chat && performance.now() - foto.current.quando < 1000
    const messaggi = fresca ? foto.current.messaggi : []
    const accensione = messaggi.length ? 750 : 200
    riquadro.style.setProperty('--accensione', `${accensione}ms`)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let W = 0
    let H = 0
    const misura = () => {
      const scala = Math.min(1.5, window.devicePixelRatio || 1)
      W = riquadro.clientWidth
      H = riquadro.clientHeight
      for (const [elemento, penna] of [[luceTela, x], [ombraTela, o]] as const) {
        elemento.width = W * scala
        elemento.height = H * scala
        penna.setTransform(scala, 0, 0, scala, 0, 0)
      }
    }

    const centro = (): [number, number] => {
      const base = luceTela.getBoundingClientRect()
      const posto = riquadro.querySelector('[data-fiamma]')?.getBoundingClientRect()
      if (!posto) return [W / 2, H / 3]
      return [posto.left - base.left + posto.width / 2, posto.top - base.top + posto.height * 0.62]
    }

    let scintille: Scintilla[] = []
    let faville: Favilla[] = []
    const lancia = (quante: number, cx: number, cy: number, forza: number) => {
      for (let i = 0; i < quante; i += 1) {
        const angolo = Math.random() * Math.PI * 2
        const v = (0.3 + Math.random()) * forza
        scintille.push({
          x: cx,
          y: cy,
          vx: Math.cos(angolo) * v,
          vy: Math.sin(angolo) * v - forza * 0.6,
          vita: 1,
          calo: 0.014 + Math.random() * 0.02,
          r: 0.6 + Math.random() * 1.6
        })
      }
    }

    misura()
    const t0 = performance.now()
    const tetto = W < 600 ? 220 : 380
    const perBolla = Math.min(90, Math.max(8, Math.floor(tetto / Math.max(1, messaggi.length))))
    for (const r of messaggi) {
      for (let i = 0; i < perBolla && faville.length < tetto; i += 1) {
        const px = r.x + Math.random() * r.w
        const py = r.y + Math.random() * r.h
        faville.push({
          x0: px,
          y0: py,
          mx: px + (Math.random() - 0.5) * 190,
          my: py - 40 - Math.random() * 130,
          nata: t0 + Math.random() * 180 + (px / Math.max(1, W)) * 100,
          durata: 480 + Math.random() * 320,
          r: 0.7 + Math.random() * 1.7
        })
      }
    }

    let topo: [number, number] | null = null
    let luce: [number, number] | null = null
    let accesa = false
    let gesto = t0
    let ultimo = 0
    let giro = 0

    const alone = (px: number, py: number, raggio: number, forza: number) => {
      if (raggio <= 0 || forza <= 0) return
      const g = x.createRadialGradient(px, py, 0, px, py, raggio)
      g.addColorStop(0, `rgba(${AMBRA},${forza})`)
      g.addColorStop(0.45, `rgba(${AMBRA},${forza * 0.32})`)
      g.addColorStop(1, `rgba(${AMBRA},0)`)
      x.fillStyle = g
      x.fillRect(0, 0, W, H)
    }
    const punto = (px: number, py: number, r: number, forza: number, colore: string) => {
      x.globalAlpha = Math.max(0, Math.min(1, forza))
      x.fillStyle = colore
      x.beginPath()
      x.arc(px, py, r, 0, Math.PI * 2)
      x.fill()
      x.globalAlpha = 1
    }

    const disegna = (ora: number) => {
      giro = 0
      const intro = ora - t0 < accensione + 2200
      // Finita l'accensione bastano trenta quadri al secondo.
      if (!intro && ora - ultimo < 31) {
        giro = requestAnimationFrame(disegna)
        return
      }
      const passo = Math.min(3, ultimo ? (ora - ultimo) / 16.7 : 1)
      ultimo = ora
      const t = (ora - t0) / 1000
      const [cx, cy] = centro()
      const tremo = 1 + 0.04 * Math.sin(t * 9) + 0.025 * Math.sin(t * 23)
      const inRiposo = ora - gesto > RIPOSO
      x.clearRect(0, 0, W, H)
      o.clearRect(0, 0, W, H)

      if (ora - t0 >= accensione) {
        if (!accesa) {
          accesa = true
          lancia(34, cx, cy, 3.4)
        }
        const s = (ora - t0 - accensione) / 1000
        const p = Math.min(1, s / 1.2)
        const e = 1 - Math.pow(1 - p, 3)
        const poi = Math.min(1, Math.max(0, (s - 0.9) / 1.1))
        alone(cx, cy, (60 + e * 420) * tremo, 0.44 - 0.29 * e)
        if (p < 1) {
          x.strokeStyle = `rgba(242,201,138,${(1 - p) * 0.38})`
          x.lineWidth = 1.5
          x.beginPath()
          x.arc(cx, cy, e * 580, 0, Math.PI * 2)
          x.stroke()
        }

        // La lanterna: segue il mouse o il dito, altrimenti ondeggia da sola.
        const meta: [number, number] = topo ?? [cx + Math.sin(t * 0.7) * 90, cy + 90 + Math.sin(t * 1.1) * 36]
        luce ??= [cx, cy]
        const avvicina = 1 - Math.pow(0.92, passo)
        luce[0] += (meta[0] - luce[0]) * avvicina
        luce[1] += (meta[1] - luce[1]) * avvicina
        spinta.current *= Math.pow(0.93, passo)
        const viva = spinta.current
        const lungo = Math.min(battute.current, 60)
        const raggio = (220 + lungo * 2.6 + viva * 60) * tremo
        alone(luce[0], luce[1], raggio, (0.13 + viva * 0.1) * poi)
        alone(cx, cy, 100 + lungo * 2 + viva * 50, (0.1 + viva * 0.18) * poi)

        const fiamma = riquadro.querySelector<HTMLElement>('[data-inclina]')
        if (fiamma) {
          fiamma.style.rotate = `${Math.max(-12, Math.min(12, ((luce[0] - cx) / W) * 34)) * poi}deg`
          fiamma.style.scale = String(1 + viva * 0.12)
        }

        const buio = 0.38 * poi
        if (buio > 0) {
          o.fillStyle = `rgba(0,0,0,${buio})`
          o.fillRect(0, 0, W, H)
          o.globalCompositeOperation = 'destination-out'
          for (const [px, py, r] of [
            [luce[0], luce[1], raggio * 1.15],
            [cx, cy + 130, Math.min(360, W * 0.7) + lungo * 3]
          ]) {
            const g = o.createRadialGradient(px, py, 0, px, py, r)
            g.addColorStop(0, 'rgba(0,0,0,1)')
            g.addColorStop(0.55, 'rgba(0,0,0,0.8)')
            g.addColorStop(1, 'rgba(0,0,0,0)')
            o.fillStyle = g
            o.fillRect(0, 0, W, H)
          }
          o.globalCompositeOperation = 'source-over'
        }

        if (s > 1.2 && !inRiposo && Math.random() < 0.09 * passo) {
          scintille.push({
            x: Math.random() * W,
            y: H + 4,
            vx: (Math.random() - 0.5) * 0.35,
            vy: -0.45 - Math.random() * 0.6,
            vita: 1,
            calo: 0.0035,
            r: 0.6 + Math.random() * 1.4
          })
        }
      }

      scintille = scintille.filter((q) => {
        q.x += q.vx * passo
        q.y += q.vy * passo
        q.vx *= Math.pow(0.98, passo)
        q.vy = q.vy * Math.pow(0.98, passo) - 0.006 * passo
        q.vita -= q.calo * passo
        if (q.vita <= 0) return false
        punto(q.x, q.y, q.r, q.vita, '#f2c98a')
        return true
      })
      faville = faville.filter((q) => {
        const p = (ora - q.nata) / q.durata
        if (p >= 1) return false
        const e = p < 0 ? 0 : p * p * (3 - 2 * p)
        const u = 1 - e
        punto(
          u * u * q.x0 + 2 * u * e * q.mx + e * e * cx,
          u * u * q.y0 + 2 * u * e * q.my + e * e * cy,
          q.r * (1 - e * 0.5),
          p < 0 ? 0.5 : (1 - e) * 2.4,
          e < 0.35 ? '#f4efe6' : '#e7a33a'
        )
        return true
      })

      if (!inRiposo || intro || scintille.length) giro = requestAnimationFrame(disegna)
    }

    const riparti = () => {
      gesto = performance.now()
      if (!giro) {
        ultimo = 0
        giro = requestAnimationFrame(disegna)
      }
    }
    sveglia.current = riparti
    const muovi = (event: PointerEvent) => {
      const base = luceTela.getBoundingClientRect()
      const px = event.clientX - base.left
      const py = event.clientY - base.top
      topo = px >= 0 && px <= base.width && py >= 0 && py <= base.height ? [px, py] : null
      riparti()
    }
    const misure = new ResizeObserver(() => {
      misura()
      riparti()
    })
    misure.observe(riquadro)
    window.addEventListener('pointermove', muovi, { passive: true })
    window.addEventListener('pointerdown', muovi, { passive: true })
    window.addEventListener('focus', riparti)
    riparti()

    return () => {
      if (giro) cancelAnimationFrame(giro)
      giro = 0
      sveglia.current = () => undefined
      misure.disconnect()
      window.removeEventListener('pointermove', muovi)
      window.removeEventListener('pointerdown', muovi)
      window.removeEventListener('focus', riparti)
    }
  }, [chat, foto])

  return (
    <>
      <canvas ref={ombra} aria-hidden="true" className="luce-sfumata pointer-events-none absolute inset-0 h-full w-full" />
      <canvas ref={tela} aria-hidden="true" className="luce-sfumata pointer-events-none absolute inset-0 h-full w-full mix-blend-screen" />
    </>
  )
}
