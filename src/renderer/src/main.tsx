import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { Accesso } from './components/Accesso'
import { installRemote } from './remoteClient'
import './index.css'

installRemote()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {window.lume ? <App /> : <Accesso />}
  </StrictMode>
)
