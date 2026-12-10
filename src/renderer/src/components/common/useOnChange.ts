import { useState } from 'react'

/**
 * Runs `apply` on the first render and each time `key` changes, before the screen is drawn.
 * It is React's way to reset state when something else changes, without an effect and its extra paint.
 *
 * ! `apply` runs during the render: it may only set state of the component that calls the hook.
 *
 * @param key what is watched
 * @param apply sets the state that depends on it
 * @example useOnChange(chatId, () => setQuote(''))
 */
export function useOnChange(key: string, apply: () => void): void {
  const [last, setLast] = useState<string | null>(null)
  if (last === key) return
  setLast(key)
  apply()
}
