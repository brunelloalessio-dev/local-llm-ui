import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { Accesso } from './components/Accesso'
import { registraPwa } from './components/Installa'
import './index.css'

registraPwa()

function Root() {
  const [pronto, setPronto] = useState(() => Boolean(window.lume))
  if (!pronto) return <Accesso onTrovato={() => setPronto(true)} />
  return <App />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>
)
