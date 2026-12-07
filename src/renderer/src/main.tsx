import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { Accesso } from './components/Accesso'
import { registraPwa } from './components/Installa'
import '@fontsource/nunito-sans/latin-400.css'
import '@fontsource/nunito-sans/latin-ext-400.css'
import '@fontsource/nunito-sans/latin-500.css'
import '@fontsource/nunito-sans/latin-ext-500.css'
import '@fontsource/nunito-sans/latin-600.css'
import '@fontsource/nunito-sans/latin-ext-600.css'
import '@fontsource/nunito-sans/latin-700.css'
import '@fontsource/nunito-sans/latin-ext-700.css'
import './index.css'

registraPwa()

// Nella finestra di Windows la barra è quella di sistema: lo spazio per i pallini del Mac non serve.
if (window.lume && !/Mac/.test(navigator.userAgent)) document.documentElement.classList.add('barra-di-sistema')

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
