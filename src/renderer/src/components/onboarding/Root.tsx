import { useState } from 'react'
import App from '../../App'
import { Accesso } from './Accesso'

export function Root() {
  const [pronto, setPronto] = useState(() => Boolean(window.lume))
  if (!pronto) return <Accesso onTrovato={() => setPronto(true)} />
  return <App />
}
