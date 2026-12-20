// The menu bar flame on the Mac: it breathes while Fioca writes an answer.
import { join } from 'node:path'
import { app, nativeImage, Tray, type NativeImage } from 'electron'
import type { ChatEvent } from '../shared/chatEvent'
import { FLAME_BREATH, shortenFlame, trackWriting } from '../shared/trayFlame'

/** Time between two steps of a breath, in milliseconds. */
const STEP_MS = 450

/** What the caller uses: say whether an answer is being written. */
export interface TrayBreath {
  /** Starts or stops the breathing; the still icon comes back when it stops. */
  setWriting: (writing: boolean) => void
}

/**
 * Prepares the frames of one breath from the template icon.
 *
 * @param folder - where `trayTemplate@2x.png` is
 * @returns the frames, one per step of `FLAME_BREATH`, or null if the icon cannot be read
 */
function flameFrames(folder: string): NativeImage[] | null {
  const big = nativeImage.createFromPath(join(folder, 'trayTemplate@2x.png'))
  if (big.isEmpty()) return null
  // ! The file is marked as 2x: ask for the real pixels, or the frames come out half as big.
  const width = big.getSize(2).width
  const bitmap = big.toBitmap({ scaleFactor: 2 })
  return FLAME_BREATH.map((rows) => {
    const frame = nativeImage.createFromBitmap(Buffer.from(shortenFlame(bitmap, width, rows)), {
      width,
      height: width,
      scaleFactor: 2
    })
    // Template images are drawn dark or light by macOS: every frame must stay one.
    frame.setTemplateImage(true)
    return frame
  })
}

/**
 * Lets the menu bar icon breathe while an answer is written.
 *
 * @param tray - the menu bar icon
 * @param still - the icon at rest, put back when the answer ends
 * @param folder - where the icon files are
 * @returns the switch, which does nothing if the frames cannot be made
 */
export function createTrayBreath(tray: Tray, still: NativeImage, folder: string): TrayBreath {
  const frames = flameFrames(folder)
  let timer: ReturnType<typeof setInterval> | null = null
  let step = 0
  return {
    setWriting(writing) {
      if (!frames || writing === (timer !== null)) return
      if (!writing) {
        if (timer) clearInterval(timer)
        timer = null
        if (!tray.isDestroyed()) tray.setImage(still)
        return
      }
      step = 0
      timer = setInterval(() => {
        if (tray.isDestroyed()) {
          if (timer) clearInterval(timer)
          timer = null
          return
        }
        tray.setImage(frames[step % frames.length])
        step += 1
      }, STEP_MS)
    }
  }
}

/** The breathing, once the menu bar icon exists (Mac only), and the chats being answered now. */
let breath: TrayBreath | null = null
const writingChats = new Set<string>()

/**
 * Makes the menu bar icon (a template image, so macOS draws it dark or light by itself) with its breathing flame.
 *
 * @returns the icon, or null if its file cannot be read
 */
export function createMacTray(): Tray | null {
  const folder = app.isPackaged ? process.resourcesPath : join(app.getAppPath(), 'build')
  const still = nativeImage.createFromPath(join(folder, 'trayTemplate.png'))
  if (still.isEmpty()) return null
  still.setTemplateImage(true)
  const tray = new Tray(still)
  breath = createTrayBreath(tray, still, folder)
  return tray
}

/**
 * Tells the flame what the computer announced: it breathes from the start of an answer to its end.
 *
 * @param event - what happened in a chat
 */
export function followWriting(event: ChatEvent): void {
  if (trackWriting(writingChats, event)) breath?.setWriting(writingChats.size > 0)
}
