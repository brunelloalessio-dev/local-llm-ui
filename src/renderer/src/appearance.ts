// Applies the look chosen on this device: text size, theme, movement and typeface. It runs before the first
// paint, so the page never flashes in the wrong colours.
import { useCallback, useEffect, useState } from 'react'
import { APPEARANCE_KEY, barColour, isLight, parseAppearance, type Appearance } from '../../shared/appearance'

/** The media query that tells whether the system prefers a light page. */
const LIGHT_QUERY = '(prefers-color-scheme: light)'

/**
 * Puts a choice on the page: classes on `<html>` and the colour of the browser bar.
 *
 * @param choice the look to show
 */
export function applyAppearance(choice: Appearance) {
  const root = document.documentElement
  const light = isLight(choice.theme, window.matchMedia(LIGHT_QUERY).matches)
  root.classList.toggle('light', light)
  root.classList.toggle('paper', choice.theme === 'paper')
  root.classList.toggle('contrast', choice.theme === 'contrast')
  root.classList.toggle('text-small', choice.text === 'small')
  root.classList.toggle('text-large', choice.text === 'large')
  root.classList.toggle('less-motion', choice.motion === 'less')
  // The menu bar flame is drawn by the computer: it has to be told.
  window.lume?.lessMotion?.(choice.motion === 'less')
  root.classList.toggle('easy-font', choice.font === 'easy')
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', barColour(choice.theme, light))
}

/** @returns the choice kept on this device */
export function readAppearance(): Appearance {
  return parseAppearance(localStorage.getItem(APPEARANCE_KEY))
}

/**
 * The choice of this device and a way to change it. While the theme is `auto`, the page follows
 * the system as it changes.
 *
 * @returns the current choice and `change`, which merges a partial choice, saves and applies it
 */
export function useAppearance() {
  const [choice, setChoice] = useState(readAppearance)
  useEffect(() => {
    if (choice.theme !== 'auto') return
    const query = window.matchMedia(LIGHT_QUERY)
    /** Redraws the page when the system switches between light and dark. */
    const onChange = () => applyAppearance(choice)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [choice])
  const change = useCallback(
    (part: Partial<Appearance>) => {
      const next = { ...choice, ...part }
      localStorage.setItem(APPEARANCE_KEY, JSON.stringify(next))
      applyAppearance(next)
      setChoice(next)
    },
    [choice]
  )
  return { choice, change }
}

/**
 * Whether the page asks for less motion, in Fioca's settings or in the system's.
 *
 * @returns true when animations should stay still
 */
export function lessMotion(): boolean {
  return (
    document.documentElement.classList.contains('less-motion') ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}
