/*
 * Fioca. Copyright (C) 2026 Alessio Brunello.
 * SPDX-License-Identifier: AGPL-3.0-only
 * Software libero senza alcuna garanzia, con condizioni aggiuntive (articolo 7): vedi LICENSE e NOTICE.
 * Free software, no warranty; additional terms under section 7 apply: see LICENSE and NOTICE.
 */
// Where the main window's size and position are kept between runs.
import { app, screen, type BrowserWindow } from 'electron'
import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import { windowToRestore, type WindowBounds } from '../shared/windowBounds'

/** Where the window's size and position are kept. */
const windowFile = () => join(app.getPath('userData'), 'finestra.json')

/**
 * The saved window geometry.
 *
 * @returns it, or null if missing or no longer on any screen
 */
export function savedBounds(): WindowBounds | null {
  try {
    const saved = JSON.parse(readFileSync(windowFile(), 'utf8')) as unknown
    return windowToRestore(
      saved,
      screen.getAllDisplays().map((display) => display.workArea)
    )
  } catch {
    return null
  }
}

/**
 * Remembers the window geometry; failures are ignored.
 *
 * @param window - the window being closed
 */
export function saveBounds(window: BrowserWindow): void {
  try {
    const bounds: WindowBounds = { ...window.getNormalBounds(), massimizzata: window.isMaximized() }
    writeFileSync(windowFile(), JSON.stringify(bounds), 'utf8')
  } catch {
    /* next time it opens at the default size */
  }
}
