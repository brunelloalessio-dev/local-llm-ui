import { useState } from 'react'
import App from '../../App'
import { Accesso } from './Accesso'

/**
 * The top of the interface: the app, or the search for the computer when there is no bridge yet.
 *
 * @returns Accesso until connected, then App
 */
export function Root() {
  const [pronto, setPronto] = useState(() => Boolean(window.lume))
  if (!pronto) return <Accesso onTrovato={() => setPronto(true)} />
  return <App />
}
