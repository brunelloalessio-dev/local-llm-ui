/*
 * Fioca. Copyright (C) 2026 Alessio Brunello.
 * SPDX-License-Identifier: AGPL-3.0-only
 * Software libero senza alcuna garanzia, con condizioni aggiuntive (articolo 7): vedi LICENSE e NOTICE.
 * Free software, no warranty; additional terms under section 7 apply: see LICENSE and NOTICE.
 */
// How a picture moves while it is zoomed. Pure maths: the viewer only draws the result.

/** How far it is zoomed, and how far its centre is from the centre of the stage. */
export type Zoom = { scale: number; x: number; y: number }

/** The picture fitted in the stage. */
export const FITTED: Zoom = { scale: 1, x: 0, y: 0 }

/** Closest one can get. */
export const ZOOM_MAX = 6

/**
 * Zooms keeping the point under the fingers where it is.
 *
 * @param zoom where it was
 * @param factor how much closer, under 1 to move away
 * @param at the point, measured from the centre of the stage
 * @returns the new zoom; back to fitted it is centred again
 * @example zoomAt(FITTED, 2, { x: 10, y: 0 }) // { scale: 2, x: -10, y: 0 }
 */
export function zoomAt(zoom: Zoom, factor: number, at: { x: number; y: number }): Zoom {
  const scale = Math.min(ZOOM_MAX, Math.max(1, zoom.scale * factor))
  if (scale === 1) return FITTED
  const grown = scale / zoom.scale
  return { scale, x: at.x - (at.x - zoom.x) * grown, y: at.y - (at.y - zoom.y) * grown }
}

/**
 * Drags a zoomed picture, keeping it from leaving the stage altogether.
 *
 * @param zoom where it is
 * @param by how far the finger went
 * @param stage the size of the stage
 * @returns the new zoom, unchanged if the picture is fitted
 */
export function panBy(zoom: Zoom, by: { x: number; y: number }, stage: { width: number; height: number }): Zoom {
  if (zoom.scale === 1) return zoom
  /** Half of what sticks out of the stage is as far as the centre can go. */
  const clamp = (value: number, size: number) => {
    const most = (size * (zoom.scale - 1)) / 2
    return Math.min(most, Math.max(-most, value))
  }
  return { scale: zoom.scale, x: clamp(zoom.x + by.x, stage.width), y: clamp(zoom.y + by.y, stage.height) }
}
