/**
 * What the on/off buttons of the composer share: how they look and how they say whether they are on.
 *
 * @param pressed whether the button is on
 * @param iconOnly whether it stays a 36 px circle on a computer too (no word beside the icon)
 * @returns attributes to spread on the button
 * @example <button {...flagLook(think)} aria-label="Ragionamento">
 */
export function flagLook(pressed: boolean, iconOnly = false) {
  const colours = pressed ? 'tono' : 'text-white/60 hover:bg-white/[0.06] hover:text-white'
  return {
    type: 'button' as const,
    'aria-pressed': pressed,
    className: `flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 rounded-full text-xs disabled:opacity-50 ${iconOnly ? '' : 'md:w-auto md:px-3'} ${colours}`
  }
}
