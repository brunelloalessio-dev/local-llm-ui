/**
 * What the on/off buttons of the composer share: how they look and how they say whether they are on.
 *
 * @param pressed whether the button is on
 * @returns attributes to spread on the button
 * @example <button {...flagLook(think)} aria-label="Ragionamento">
 */
export function flagLook(pressed: boolean) {
  const colours = pressed ? 'tono' : 'text-white/60 hover:bg-white/[0.06] hover:text-white'
  return {
    type: 'button' as const,
    'aria-pressed': pressed,
    className: `flex h-9 w-8 shrink-0 items-center justify-center gap-1.5 rounded-full text-xs disabled:opacity-50 md:h-auto md:w-auto md:px-2.5 md:py-1.5 ${colours}`
  }
}
