import { useEffect, useState } from 'react'

/**
 * Whether some function of an external program is switched on. Only the window knows: from another
 * device the answer is always no.
 *
 * @param asking - when it turns true, the computer is asked again
 * @returns the last answer, false while `asking` is false
 */
export function useExternalToolsOn(asking: boolean): boolean {
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (!asking) return
    let current = true
    window.lume.mcp
      ?.anyOn()
      .then((answer) => current && setOn(answer))
      .catch(console.error)
    return () => {
      current = false
    }
  }, [asking])
  return asking && on
}
