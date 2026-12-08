import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import type { FotoChat } from './PrimaDiCambiare'

/**
 * The new chat: the previous conversation crumbles into embers that rise into the flame,
 * the candle lights up and the light spreads; then a lantern stays, follows the mouse
 * or the finger and brightens while you type.
 */

// The amber of the flame as "r,g,b", ready to receive an opacity.
const AMBRA = '231,163,58'
/** After a while with no gestures the drawing stops, so an app left open does not waste power. */
const RIPOSO = 10_000

// Scintilla: a free spark with position, speed, remaining life (1 to 0), decay and radius.
// Favilla: an ember of an old message, from (x0, y0) to the flame bending towards (mx, my).
type Scintilla = { x: number; y: number; vx: number; vy: number; vita: number; calo: number; r: number }
type Favilla = { x0: number; y0: number; mx: number; my: number; nata: number; durata: number; r: number }

/**
 * The two canvases behind the new chat: the darkness and the light drawn over it.
 * The flame itself belongs to the empty chat, found through data-fiamma and data-inclina.
 *
 * ! It writes the CSS variable --accensione on the parent, which delays the entrance of the texts.
 *
 * @param props.chat id of the open chat; a change starts the animation again
 * @param props.foto where the messages of the previous chat were on screen
 * @param props.scritto characters in the message box
 * @returns the two decorative canvases
 */
export function LuceNuovaChat({
  chat,
  foto,
  scritto
}: {
  chat: string
  foto: RefObject<FotoChat>
  /** Characters in the message box. */
  scritto: number
}) {
  const tela = useRef<HTMLCanvasElement>(null)
  const ombra = useRef<HTMLCanvasElement>(null)
  // Refs and not state: the drawing reads them at every frame without rendering React again.
  const battute = useRef(scritto)
  const spinta = useRef(0)
  const sveglia = useRef<() => void>(() => undefined)

  // Every keystroke gives the light a push and wakes the drawing if it was resting.
  useEffect(() => {
    if (scritto === battute.current) return
    battute.current = scritto
    spinta.current = 1
    sveglia.current()
  }, [scritto])

  useLayoutEffect(() => {
    const luceTela = tela.current
    // The parent is the chat area. On first start its ref is not set yet at this point.
    const riquadro = luceTela?.parentElement
    const ombraTela = ombra.current
    const x = luceTela?.getContext('2d')
    const o = ombraTela?.getContext('2d')
    if (!riquadro || !luceTela || !ombraTela || !x || !o) return
    // The snapshot counts only if it was just taken: never replay the one of an earlier switch.
    const fresca = foto.current.chat === chat && performance.now() - foto.current.quando < 1000
    const messaggi = fresca ? foto.current.messaggi : []
    const accensione = messaggi.length ? 750 : 200
    riquadro.style.setProperty('--accensione', `${accensione}ms`)
    // With reduced motion nothing is drawn, but --accensione above is still needed.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let W = 0
    let H = 0
    /** Resizes both canvases to the chat area; the pixel ratio is capped to keep drawing cheap. */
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

    /**
     * Finds where the flame is.
     *
     * @returns [x, y] inside the canvas, or a spot near the top when there is no flame
     */
    const centro = (): [number, number] => {
      const base = luceTela.getBoundingClientRect()
      const posto = riquadro.querySelector('[data-fiamma]')?.getBoundingClientRect()
      if (!posto) return [W / 2, H / 3]
      return [posto.left - base.left + posto.width / 2, posto.top - base.top + posto.height * 0.62]
    }

    let scintille: Scintilla[] = []
    let faville: Favilla[] = []
    /**
     * Throws a burst of sparks in every direction, slightly upwards.
     *
     * @param quante how many
     * @param cx starting x
     * @param cy starting y
     * @param forza starting speed
     */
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
    // A ceiling on the embers, lower on narrow screens, shared among the old messages.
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

    /**
     * Draws a round amber glow.
     *
     * @param px centre x
     * @param py centre y
     * @param raggio radius in pixels
     * @param forza opacity at the centre
     */
    const alone = (px: number, py: number, raggio: number, forza: number) => {
      if (raggio <= 0 || forza <= 0) return
      const g = x.createRadialGradient(px, py, 0, px, py, raggio)
      g.addColorStop(0, `rgba(${AMBRA},${forza})`)
      g.addColorStop(0.45, `rgba(${AMBRA},${forza * 0.32})`)
      g.addColorStop(1, `rgba(${AMBRA},0)`)
      x.fillStyle = g
      x.fillRect(0, 0, W, H)
    }
    /**
     * Draws one dot.
     *
     * @param px centre x
     * @param py centre y
     * @param r radius
     * @param forza opacity, clamped between 0 and 1
     * @param colore fill colour
     */
    const punto = (px: number, py: number, r: number, forza: number, colore: string) => {
      x.globalAlpha = Math.max(0, Math.min(1, forza))
      x.fillStyle = colore
      x.beginPath()
      x.arc(px, py, r, 0, Math.PI * 2)
      x.fill()
      x.globalAlpha = 1
    }

    /**
     * Draws one frame and asks for the next one, unless everything has come to rest.
     *
     * @param ora time given by requestAnimationFrame
     */
    const disegna = (ora: number) => {
      giro = 0
      const intro = ora - t0 < accensione + 2200
      // Once the lighting is over thirty frames a second are enough.
      if (!intro && ora - ultimo < 31) {
        giro = requestAnimationFrame(disegna)
        return
      }
      // Elapsed time in 60 fps frames, so speed does not depend on the frame rate.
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

        // The lantern: follows the mouse or the finger, otherwise sways on its own.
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

        // Darkens the whole area, then cuts holes in the dark around the lantern and below the flame.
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

    /** Notes a gesture and restarts the drawing if it had stopped. */
    const riparti = () => {
      gesto = performance.now()
      if (!giro) {
        ultimo = 0
        giro = requestAnimationFrame(disegna)
      }
    }
    sveglia.current = riparti
    /**
     * Moves the lantern to the pointer, or lets it sway again when the pointer leaves the chat.
     *
     * @param event the pointer event on the window
     */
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
