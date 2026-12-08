import { useState } from 'react'
import App from '../../App'
import { Connect } from './Connect'

/**
 * The top of the interface: the app, or the search for the computer when there is no bridge yet.
 *
 * @returns Connect until connected, then App
 */
export function Root() {
  const [ready, setReady] = useState(() => Boolean(window.lume))
  if (!ready) return <Connect onFound={() => setReady(true)} />
  return <App />
}
